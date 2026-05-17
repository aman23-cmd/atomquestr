import * as XLSX from 'xlsx'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  try {
    const supabase = await createClient()

    // 1. Fetch the active performance cycle to get its ID dynamically
    const { data: activeCycle } = await supabase
      .from('cycles')
      .select('id')
      .eq('is_active', true)
      .maybeSingle()

    if (!activeCycle) {
      return NextResponse.json({ error: 'No active performance cycle found.' }, { status: 400 })
    }

    // 2. Fetch goals joined with profiles (employee name & department) and quarterly checkins
    const { data, error } = await supabase
      .from('goals')
      .select(`
        profiles!employee_id(name, department),
        title, thrust_area, uom, target, weightage, status,
        checkins(quarter, actual, score, progress_status)
      `)
      .eq('cycle_id', activeCycle.id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 3. Format goals and checkins into Excel rows
    const rows = data?.flatMap(goal => {
      const empProfile = (goal.profiles as any) || { name: 'Unknown', department: 'General' }
      const checkinList = goal.checkins && goal.checkins.length > 0
        ? goal.checkins
        : [{ quarter: '-', actual: null, score: null, progress_status: null }]

      return checkinList.map((ci: any) => ({
        'Employee': empProfile.name,
        'Department': empProfile.department || 'General',
        'Thrust Area': goal.thrust_area,
        'Goal Title': goal.title,
        'UoM': goal.uom,
        'Target': goal.target ?? '-',
        'Weightage (%)': goal.weightage,
        'Quarter': ci.quarter,
        'Actual Achievement': ci.actual ?? 'Not entered',
        'Score (%)': ci.score != null ? Math.round(ci.score) + '%' : '-',
        'Status': ci.progress_status ?? 'not_started',
      }))
    }) || []

    // 4. Generate worksheet and workbook using XLSX
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Achievement Report')
    
    // Write buffer in XLSX format
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

    // 5. Return XLSX download stream with correct mime types
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="achievement-report.xlsx"'
      }
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error occurred during export.' }, { status: 500 })
  }
}
