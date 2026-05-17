import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const isLoginRoute = request.nextUrl.pathname === '/login'
  const isApiRoute = request.nextUrl.pathname.startsWith('/api')
  const isPublicRoute = isLoginRoute || isApiRoute

  // 1. Force redirect unauthenticated users to login
  if (!user && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // 2. Enforce role-based access for authenticated users
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const role = profile?.role
    const path = request.nextUrl.pathname

    // Auto-redirect from login or root path to correct dashboard
    if (path === '/' || isLoginRoute) {
      const dest = role === 'admin' ? '/admin'
        : role === 'manager' ? '/manager' : '/employee'
      return NextResponse.redirect(new URL(dest, request.url))
    }

    // Role-based protection: block incorrect role accesses
    if (path.startsWith('/admin') && role !== 'admin') {
      const dest = role === 'manager' ? '/manager' : '/employee'
      return NextResponse.redirect(new URL(dest, request.url))
    }
    if (path.startsWith('/manager') && role !== 'manager') {
      const dest = role === 'admin' ? '/admin' : '/employee'
      return NextResponse.redirect(new URL(dest, request.url))
    }
    if (path.startsWith('/employee') && role !== 'employee') {
      const dest = role === 'admin' ? '/admin' : '/manager'
      return NextResponse.redirect(new URL(dest, request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images, icons, etc.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
