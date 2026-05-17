import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import EmployeeWorkspace from './EmployeeWorkspace'
import { Calendar, Target, Award, ListChecks } from 'lucide-react'

export default async function EmployeeDashboard() {
  const supabase = await createClient()

  // 1. Get authenticated user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 2. Fetch profile and manager details
  const { data: profile } = await supabase
    .from('profiles')
    .select('*, manager:manager_id(name, email)')
    .eq('id', user.id)
    .single()

  // 3. Fetch active cycle
  const { data: activeCycle } = await supabase
    .from('cycles')
    .select('*')
    .eq('is_active', true)
    .maybeSingle()

  // 4. Fetch goals for this cycle
  let goals: any[] = []
  if (activeCycle) {
    const { data } = await supabase
      .from('goals')
      .select('*')
      .eq('employee_id', user.id)
      .eq('cycle_id', activeCycle.id)
      .order('created_at', { ascending: true })
    
    goals = data || []
  }

  // Calculate stats
  const totalWeightage = goals.reduce((sum, g) => sum + (g.weightage || 0), 0)
  const pendingReviewCount = goals.filter(g => g.status === 'pending').length
  const approvedCount = goals.filter(g => g.status === 'approved').length

  let displayStatus = 'Goal Drafting'
  if (goals.some(g => g.status === 'pending')) {
    displayStatus = 'Pending Approval'
  } else if (goals.length > 0 && goals.every(g => g.status === 'approved')) {
    displayStatus = 'Approved'
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-6 sm:p-8">
        <div className="absolute top-[-30%] right-[-10%] w-[300px] h-[300px] rounded-full bg-emerald-500/5 blur-[80px] pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">Employee Workspace</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Welcome back, {profile?.name}!</h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Track your OKRs, thrust areas, and weightages. {profile?.manager ? `Your direct manager is ${profile.manager.name}.` : 'No manager assigned yet.'}
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Cycle */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Goal Setting Cycle</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {activeCycle ? `${activeCycle.year} - ${activeCycle.phase.replace('_', ' ')}` : 'No Active Cycle'}
            </span>
          </div>
        </div>

        {/* Goals Submitted */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">My Goals</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {goals.length} Goals | {approvedCount} Approved
            </span>
          </div>
        </div>

        {/* Total Weightage */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Total Weightage</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {totalWeightage}% / 100%
            </span>
          </div>
        </div>

        {/* Status Tracker */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
            <ListChecks className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Setup Status</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {displayStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Main Workspace component */}
      <EmployeeWorkspace 
        initialGoals={goals} 
        activeCycle={activeCycle ? { id: activeCycle.id, year: activeCycle.year, phase: activeCycle.phase } : null} 
      />
    </div>
  )
}
