'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/src/utils/supabase/client'
import { Button } from '@/components/ui/button'
import { Anchor } from 'lucide-react'

const NAV_LINKS = [
  { href: '/admin', label: 'Contenedores' },
  { href: '/admin/users', label: 'Usuarios' },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-[#002147] px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Anchor className="h-5 w-5 text-white/80" />
            <div>
              <p className="text-xs font-bold tracking-widest text-white uppercase leading-none">
                Rich Marine Containers
              </p>
              <p className="text-[10px] text-white/50 tracking-wider uppercase">
                Panel Admin
              </p>
            </div>
          </div>
          <nav className="flex items-center gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                  pathname === href
                    ? 'bg-white/15 text-white'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          className="border-white/30 text-white hover:bg-white/10 hover:text-white bg-transparent"
        >
          Cerrar Sesión
        </Button>
      </header>
      <main className="flex-1 p-4">{children}</main>
    </div>
  )
}
