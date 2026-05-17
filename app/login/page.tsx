'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Shield, Mail, Lock, Loader2, Sparkles, UserCheck, ChevronRight } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setErrorMsg(error.message)
      setIsLoading(false)
    } else {
      router.push('/dashboard')
      router.refresh()
    }
  }

  const fillCredentials = (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('Demo1234!')
    setErrorMsg(null)
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#0a0a0c] font-sans">
      {/* Decorative background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-violet-600/10 blur-[120px] pointer-events-none animate-pulse duration-[8000ms]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none animate-pulse duration-[6000ms]" />

      <div className="w-full max-w-[480px] p-6 z-10">
        {/* Logo and title */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-[0_0_30px_rgba(99,102,241,0.3)] mb-4 group transition-all duration-300 hover:scale-105">
            <Shield className="w-8 h-8 group-hover:rotate-12 transition-transform duration-300" />
            <div className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
            AtomQuest Portal
          </h1>
          <p className="text-sm mt-2 text-zinc-400 max-w-sm">
            Interactive goal setting and check-in system. Log in to manage your performance cycles.
          </p>
        </div>

        {/* Login Card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950/40 p-8 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />
          
          <form onSubmit={handleLogin} className="space-y-5">
            {errorMsg && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs font-medium text-red-400 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                  {errorMsg}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-3 top-3.5 h-5 w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-11 pr-4 py-3 bg-zinc-900/60 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-3 top-3.5 h-5 w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 bg-zinc-900/60 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="relative w-full py-3.5 px-4 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_0_20px_rgba(99,102,241,0.3)] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  Enter Dashboard
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Logins Section */}
          <div className="mt-8 pt-6 border-t border-zinc-800/80">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Quick demo logins
              </span>
              <span className="text-[10px] text-zinc-500 italic">Password: Demo1234!</span>
            </div>
            
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => fillCredentials('admin@demo.com')}
                className="flex items-center justify-between w-full p-3 rounded-xl border border-zinc-800 bg-zinc-900/40 text-left text-xs text-zinc-300 hover:bg-zinc-800/50 hover:border-zinc-700 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 font-bold">
                    A
                  </div>
                  <div>
                    <div className="font-semibold text-white group-hover:text-amber-400 transition-colors">HR Admin</div>
                    <div className="text-[10px] text-zinc-500">admin@demo.com</div>
                  </div>
                </div>
                <UserCheck className="w-4 h-4 text-zinc-600 group-hover:text-amber-400 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('manager@demo.com')}
                className="flex items-center justify-between w-full p-3 rounded-xl border border-zinc-800 bg-zinc-900/40 text-left text-xs text-zinc-300 hover:bg-zinc-800/50 hover:border-zinc-700 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-6 h-6 rounded-md bg-sky-500/10 text-sky-400 font-bold">
                    M
                  </div>
                  <div>
                    <div className="font-semibold text-white group-hover:text-sky-400 transition-colors">Priya Manager</div>
                    <div className="text-[10px] text-zinc-500">manager@demo.com</div>
                  </div>
                </div>
                <UserCheck className="w-4 h-4 text-zinc-600 group-hover:text-sky-400 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('employee@demo.com')}
                className="flex items-center justify-between w-full p-3 rounded-xl border border-zinc-800 bg-zinc-900/40 text-left text-xs text-zinc-300 hover:bg-zinc-800/50 hover:border-zinc-700 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-400 font-bold">
                    E
                  </div>
                  <div>
                    <div className="font-semibold text-white group-hover:text-emerald-400 transition-colors">Rahul Employee</div>
                    <div className="text-[10px] text-zinc-500">employee@demo.com</div>
                  </div>
                </div>
                <UserCheck className="w-4 h-4 text-zinc-600 group-hover:text-emerald-400 transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
