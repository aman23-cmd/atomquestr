import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ManagerWorkspace from './ManagerWorkspace'
import { Calendar, Users, Clock, CheckSquare } from 'lucide-react'

export default async function ManagerDashboard() {
  const supabase = await createClient()

  // 1. Get authenticated user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 2. Fetch manager profile details
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // 3. Fetch direct reports (employees under this manager) alongside their goals
  const { data: teamData } = await supabase
    .from('profiles')
    .select('*, goals(*)')
    .eq('manager_id', user.id)

  const directReports = teamData || []

  // 4. Calculate total pending goals count for all reports
  let pendingGoalsCount = 0
  directReports.forEach(emp => {
    const empPending = emp.goals?.filter((g: any) => g.status === 'pending').length || 0
    pendingGoalsCount += empPending
  })

  // 5. Fetch active cycle
  const { data: activeCycle } = await supabase
    .from('cycles')
    .select('*')
    .eq('is_active', true)
    .maybeSingle()

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-6 sm:p-8">
        <div className="absolute top-[-30%] right-[-10%] w-[300px] h-[300px] rounded-full bg-sky-500/5 blur-[80px] pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 font-sans">Manager Workspace</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Welcome back, {profile?.name}!</h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Approve OKRs, check team progress, leave feedback, and grade quarterly outcomes.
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
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Active Cycle</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {activeCycle ? `${activeCycle.year} - ${activeCycle.phase.replace('_', ' ')}` : 'No Active Cycle'}
            </span>
          </div>
        </div>

        {/* Team Members */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Team Size</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {directReports.length} Direct Reports
            </span>
          </div>
        </div>

        {/* Pending Goal Approvals */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Pending Approvals</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              {pendingGoalsCount} Pending Review
            </span>
          </div>
        </div>

        {/* Action Required */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Check-ins Status</span>
            <span className="text-sm font-semibold text-zinc-200 mt-0.5 block">
              All Up to Date
            </span>
          </div>
        </div>
      </div>

      {/* Main Review Workspace */}
      <ManagerWorkspace initialMembers={directReports} />
    </div>
  )
}
