import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'

const navItems = [
  { label: 'Dashboard', href: '/', emoji: '🏠' },
  { label: 'Penduduk', href: '/penduduk', emoji: '👥' },
  { label: 'Kas', href: '/kas', emoji: '💰' },
  { label: 'Kegiatan', href: '/kegiatan', emoji: '📅' },
  { label: 'Pengajuan', href: '/pengajuan', emoji: '📋' },
  { label: 'Direktori', href: '/direktori', emoji: '🏪' },
  { label: 'Pengumuman', href: '/pengumuman', emoji: '📢' },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <h1 className="font-bold text-primary text-lg">Rukun App</h1>
          <p className="text-xs text-gray-400 mt-0.5">Manajemen RT</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition"
            >
              <span>{item.emoji}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t">
          <div className="px-3 py-2 text-xs text-gray-400">
            <div className="font-medium text-gray-600 truncate">{user?.nama}</div>
            <div>{user?.role}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full mt-1 text-left px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-50 transition"
          >
            Keluar
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
