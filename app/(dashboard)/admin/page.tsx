import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminWorkspace from './AdminWorkspace'
import { Calendar, Users, Database, Activity, Download } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()

  // 1. Get authenticated user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 2. Fetch admin profile details
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // 3. Fetch count of total profiles/users
  const { data: profilesList } = await supabase
    .from('profiles')
    .select('*')

  const profiles = profilesList || []

  // 4. Fetch cycles details
  const { data: cyclesList } = await supabase
    .from('cycles')
    .select('*')
    .order('year', { ascending: false })

  const cycles = cyclesList || []
  const activeCycle = cycles.find(c => c.is_active)

  // 5. Fetch locked/submitted goals to manage exceptions
  const { data: goalsList } = await supabase
    .from('goals')
    .select('*, profiles:employee_id(name)')
    .in('status', ['pending', 'approved', 'locked'])

  const goals = (goalsList || []).map((g: any) => ({
    id: g.id,
    title: g.title,
    status: g.status,
    employee_id: g.employee_id,
    profiles: g.profiles,
    weightage: g.weightage
  }))

  // 6. Fetch systems audit trail joined with profile change actors
  const { data: auditLogList } = await supabase
    .from('audit_log')
    .select('*, profiles:changed_by(name)')
    .order('created_at', { ascending: false })
    .limit(100)

  const logs = (auditLogList || []).map((log: any) => ({
    id: log.id,
    action: log.action,
    created_at: log.created_at,
    changed_by: log.changed_by,
    new_value: log.new_value,
    profiles: log.profiles
  }))

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-6 sm:p-8">
        <div className="absolute top-[-30%] right-[-10%] w-[300px] h-[300px] rounded-full bg-amber-500/5 blur-[80px] pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400 font-sans">Admin Workspace</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Welcome back, {profile?.name}!</h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Create performance cycles, manage roles/assignments, track active reviews, and download audit logs.
            </p>
          </div>
          
          <a
            href="/api/export"
            download
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-semibold text-xs tracking-wide transition-all shadow-[0_4px_15px_rgba(245,158,11,0.15)] hover:scale-[1.01] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Excel Report
          </a>
        </div>
      </div>

      {/* Main Admin Workspace component */}
      <AdminWorkspace 
        initialCycles={cycles} 
        initialLogs={logs} 
        initialProfiles={profiles}
        initialGoals={goals}
      />
    </div>
  )
}
