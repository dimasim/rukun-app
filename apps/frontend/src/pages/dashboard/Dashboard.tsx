import { useAuthStore } from '@/stores/auth.store'

const roleLabel: Record<string, string> = {
  KETUA_RT: 'Ketua RT',
  SEKRETARIS: 'Sekretaris',
  BENDAHARA: 'Bendahara',
  SEKSI: 'Seksi/Koordinator',
  WARGA: 'Warga',
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Selamat datang, {user?.nama} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {roleLabel[user?.role ?? 'WARGA']} — Rukun App RT
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DashCard title="Data Penduduk" desc="Kelola data KK & anggota keluarga" href="/penduduk" emoji="👥" />
        <DashCard title="Kas RT" desc="Iuran, pemasukan & pengeluaran" href="/kas" emoji="💰" />
        <DashCard title="Kegiatan" desc="Kalender & agenda kegiatan RT" href="/kegiatan" emoji="📅" />
        <DashCard title="Pengajuan" desc="Lihat & kelola pengajuan warga" href="/pengajuan" emoji="📋" />
        <DashCard title="Direktori Usaha" desc="Jasa & dagang warga sekitar" href="/direktori" emoji="🏪" />
        <DashCard title="Pengumuman" desc="Info & pengumuman dari pengurus" href="/pengumuman" emoji="📢" />
      </div>
    </div>
  )
}

function DashCard({ title, desc, href, emoji }: { title: string; desc: string; href: string; emoji: string }) {
  return (
    <a
      href={href}
      className="block bg-white border rounded-xl p-5 hover:shadow-md hover:border-primary transition group"
    >
      <div className="text-3xl mb-3">{emoji}</div>
      <h3 className="font-semibold text-gray-900 group-hover:text-primary transition">{title}</h3>
      <p className="text-gray-500 text-sm mt-1">{desc}</p>
    </a>
  )
}
