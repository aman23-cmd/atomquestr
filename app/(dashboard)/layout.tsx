import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import SignOutButton from './SignOutButton'
import { Shield } from 'lucide-react'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // 1. Get authenticated user
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Fetch profile data
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    redirect('/login?error=profile_missing')
  }

  // Generate initials for avatar
  const initials = profile.name
    ? profile.name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
    : 'U'

  // Map roles to stylish color badges
  const roleBadges: Record<string, string> = {
    admin: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    manager: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
    employee: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  }

  const roleLabels: Record<string, string> = {
    admin: 'HR Admin',
    manager: 'Manager',
    employee: 'Employee',
  }

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold tracking-tight text-sm text-white">AtomQuest</span>
              <span className="text-[10px] text-zinc-500 font-medium">Performance Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* User Profile Summary */}
            <div className="hidden sm:flex items-center gap-3 pr-2 border-r border-zinc-800/80">
              <div className="flex flex-col text-right">
                <span className="text-xs font-semibold text-zinc-200">{profile.name}</span>
                <span className="text-[10px] text-zinc-500">{profile.department || 'General'} Department</span>
              </div>
              
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-indigo-500/30 text-indigo-400 text-xs font-bold">
                {initials}
              </div>

              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${roleBadges[profile.role] || roleBadges.employee}`}>
                {roleLabels[profile.role] || profile.role}
              </span>
            </div>

            {/* Sign Out Button */}
            <SignOutButton />
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
        {children}
      </main>

      {/* Modern minimal footer */}
      <footer className="py-6 border-t border-zinc-900 bg-zinc-950/20 text-center">
        <p className="text-[10px] text-zinc-600">
          AtomQuest &copy; 2026. All rights reserved. Secure Role-Based Goal setting environment.
        </p>
      </footer>
    </div>
  )
}
