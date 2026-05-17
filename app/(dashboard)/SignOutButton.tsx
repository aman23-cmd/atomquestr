'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LogOut, Loader2 } from 'lucide-react'

export default function SignOutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    setIsLoggingOut(true)
    try {
      await supabase.auth.signOut()
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error('Error logging out:', err)
      setIsLoggingOut(false)
    }
  }

  return (
    <button
      onClick={handleSignOut}
      disabled={isLoggingOut}
      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-red-400 border border-zinc-800 hover:border-red-500/20 bg-zinc-900/40 hover:bg-red-500/10 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
    >
      {isLoggingOut ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <LogOut className="w-3.5 h-3.5" />
      )}
      <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
    </button>
  )
}
