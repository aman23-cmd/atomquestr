'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// ==========================================
// PHASE 1: GOAL SETTING ACTIONS
// ==========================================

/**
 * Creates a new draft goal for the authenticated employee
 */
export async function createGoal(prevState: any, formData: FormData) {
  try {
    const supabase = await createClient()

    // 1. Get authenticated user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Unauthorized user.' }

    // 2. Fetch active cycle
    const { data: activeCycle } = await supabase
      .from('cycles')
      .select('id')
      .eq('is_active', true)
      .maybeSingle()

    if (!activeCycle) {
      return { success: false, error: 'There is no active goal setting cycle currently.' }
    }

    // 3. Check existing goals count for "Max 8 goals" validation
    const { data: existingGoals } = await supabase
      .from('goals')
      .select('weightage, status')
      .eq('employee_id', user.id)
      .eq('cycle_id', activeCycle.id)
      .neq('status', 'rejected') // Do not count rejected goals

    if (existingGoals && existingGoals.length >= 8) {
      return { success: false, error: 'Max 8 goals allowed per employee for this cycle.' }
    }

    // 4. Extract inputs
    const thrustArea = formData.get('thrustArea') as string
    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const uom = formData.get('uom') as string
    const targetVal = formData.get('target') ? Number(formData.get('target')) : null
    const targetDate = formData.get('targetDate') as string || null
    const weightage = Number(formData.get('weightage'))

    // 5. Server-side validations
    if (!thrustArea || !title || !uom || !weightage) {
      return { success: false, error: 'Please fill in all required fields.' }
    }

    if (weightage < 10 || weightage > 100) {
      return { success: false, error: 'Weightage must be between 10% and 100% per goal.' }
    }

    // Check sum of existing weightages + new weightage
    const currentTotalWeight = (existingGoals || []).reduce((sum, g) => sum + Number(g.weightage || 0), 0)
    if (currentTotalWeight + weightage > 100) {
      return { 
        success: false, 
        error: `Total cycle weightage cannot exceed 100%. Currently at ${currentTotalWeight}%, adding ${weightage}% would make it ${currentTotalWeight + weightage}%.` 
      }
    }

    // 6. Insert to Supabase
    const { error: insertError } = await supabase
      .from('goals')
      .insert({
        employee_id: user.id,
        cycle_id: activeCycle.id,
        thrust_area: thrustArea,
        title,
        description: description || null,
        uom,
        target: targetVal,
        target_date: targetDate,
        weightage,
        status: 'draft'
      })

    if (insertError) {
      return { success: false, error: insertError.message }
    }

    revalidatePath('/employee')
    return { success: true, error: null }
  } catch (err: any) {
    return { success: false, error: err.message || 'An unexpected server error occurred.' }
  }
}

/**
 * Deletes a draft goal
 */
export async function deleteGoal(goalId: string) {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('goals')
      .delete()
      .eq('id', goalId)
      .eq('status', 'draft') // Safety check: can only delete draft goals

    if (error) return { success: false, error: error.message }

    revalidatePath('/employee')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * Submits all draft goals for the current active cycle to the manager
 */
export async function submitGoalsForReview() {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Unauthorized.' }

    // 1. Get active cycle
    const { data: activeCycle } = await supabase
      .from('cycles')
      .select('id')
      .eq('is_active', true)
      .maybeSingle()

    if (!activeCycle) return { success: false, error: 'No active cycle.' }

    // 2. Fetch goals
    const { data: goals } = await supabase
      .from('goals')
      .select('weightage, status')
      .eq('employee_id', user.id)
      .eq('cycle_id', activeCycle.id)
      .neq('status', 'rejected') // Do not count rejected goals

    const drafts = (goals || []).filter(g => g.status === 'draft')
    if (drafts.length === 0) {
      return { success: false, error: 'No draft goals found to submit.' }
    }

    // 3. Enforce Max 8 goals validation on submission
    if (goals && goals.length > 8) {
      return { success: false, error: 'Max 8 goals allowed per employee.' }
    }

    // 4. Validate total weightage is exactly 100% before submission
    const totalWeight = (goals || []).reduce((sum, g) => sum + Number(g.weightage || 0), 0)
    if (totalWeight !== 100) {
      return { 
        success: false, 
        error: `Total cycle weightage must be exactly 100% to submit. Currently at ${totalWeight}%. Please adjust your goals.` 
      }
    }

    // 5. Update status to pending
    const { error: updateError } = await supabase
      .from('goals')
      .update({ status: 'pending' })
      .eq('employee_id', user.id)
      .eq('cycle_id', activeCycle.id)
      .eq('status', 'draft')

    if (updateError) return { success: false, error: updateError.message }

    revalidatePath('/employee')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * Manager approves or rejects a goal with review comments
 */
export async function reviewGoal(goalId: string, action: 'approve' | 'reject', comment: string) {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Unauthorized.' }

    const newStatus = action === 'approve' ? 'approved' : 'rejected'

    // Update goal status
    const { error: updateError } = await supabase
      .from('goals')
      .update({
        status: newStatus
      })
      .eq('id', goalId)

    if (updateError) return { success: false, error: updateError.message }

    // Log this action to audit log
    await supabase.from('audit_log').insert({
      goal_id: goalId,
      changed_by: user.id,
      action: `goal_${action}`,
      new_value: { status: newStatus, comment }
    })

    revalidatePath('/manager')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

// ==========================================
// PHASE 2: QUARTERLY CHECK-INS & SCORING ACTIONS
// ==========================================

/**
 * Employee logs/submits check-in metrics for a specific quarter boundary
 */
export async function submitCheckIn(goalId: string, quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4', actual: number, progressStatus: 'not_started' | 'on_track' | 'completed', actualDate: string) {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Unauthorized.' }

    // Upsert check-in
    const { error } = await supabase
      .from('checkins')
      .upsert({
        goal_id: goalId,
        quarter,
        actual,
        progress_status: progressStatus,
        actual_date: actualDate || new Date().toISOString().split('T')[0]
      }, {
        onConflict: 'goal_id,quarter'
      })

    if (error) return { success: false, error: error.message }

    revalidatePath('/employee')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * Manager grades/scores a quarterly check-in
 */
export async function gradeCheckIn(checkinId: string, score: number, managerComment: string) {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Unauthorized.' }

    if (score < 0 || score > 100) {
      return { success: false, error: 'Scores must be within 0 and 100.' }
    }

    const { error } = await supabase
      .from('checkins')
      .update({
        score,
        manager_comment: managerComment || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', checkinId)

    if (error) return { success: false, error: error.message }

    revalidatePath('/manager')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

// ==========================================
// PHASE 2: CYCLE & SYSTEM ADMINISTRATION ACTIONS
// ==========================================

/**
 * HR Admin creates a new performance cycle
 */
export async function createCycle(year: number, phase: string, opensAt: string, closesAt: string, isActive: boolean) {
  try {
    const supabase = await createClient()

    // Enforce active single cycle uniqueness if toggled active
    if (isActive) {
      await supabase
        .from('cycles')
        .update({ is_active: false })
        .eq('is_active', true)
    }

    const { error } = await supabase
      .from('cycles')
      .insert({
        year,
        phase,
        opens_at: opensAt,
        closes_at: closesAt,
        is_active: isActive
      })

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * HR Admin changes a cycle's phase or sets active
 */
export async function updateCyclePhase(cycleId: string, phase: string) {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('cycles')
      .update({ phase })
      .eq('id', cycleId)

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin')
    revalidatePath('/employee')
    revalidatePath('/manager')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * HR Admin updates an employee profile metadata (manager, role, department)
 */
export async function updateUserProfile(profileId: string, name: string, role: 'employee' | 'manager' | 'admin', managerId: string | null, department: string | null) {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('profiles')
      .update({
        name,
        role,
        manager_id: managerId || null,
        department: department || null
      })
      .eq('id', profileId)

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin')
    revalidatePath('/manager')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

// ==========================================
// PHASE 3: GOAL SHARING ACTIONS
// ==========================================

/**
 * Employee shares a goal with another recipient profile
 */
export async function shareGoalWithRecipient(goalId: string, recipientId: string, customWeightage: number | null) {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: 'Unauthorized.' }

    const { error } = await supabase
      .from('shared_goals')
      .insert({
        goal_id: goalId,
        recipient_id: recipientId,
        custom_weightage: customWeightage || null
      })

    if (error) return { success: false, error: error.message }

    // Toggle is_shared on the goals table
    await supabase
      .from('goals')
      .update({
        is_shared: true,
        shared_by: user.id
      })
      .eq('id', goalId)

    revalidatePath('/employee')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

/**
 * Removes a goal sharing link
 */
export async function removeGoalShare(sharedGoalLinkId: string, goalId: string) {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('shared_goals')
      .delete()
      .eq('id', sharedGoalLinkId)

    if (error) return { success: false, error: error.message }

    // Check if goal is shared with other recipients
    const { data: otherShares } = await supabase
      .from('shared_goals')
      .select('id')
      .eq('goal_id', goalId)

    if (!otherShares || otherShares.length === 0) {
      await supabase
        .from('goals')
        .update({
          is_shared: false,
          shared_by: null
        })
        .eq('id', goalId)
    }

    revalidatePath('/employee')
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}
