import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // KK Ketua RT
  const kkKetua = await prisma.kK.upsert({
    where: { noKK: '3201010101010001' },
    update: {},
    create: {
      noKK: '3201010101010001',
      alamat: 'Jl. Mawar No. 1, RT 001',
    },
  })

  // Anggota KK Ketua RT
  const anggotaKetua = await prisma.anggota.upsert({
    where: { nik: '3201010101010001' },
    update: {},
    create: {
      nik: '3201010101010001',
      nama: 'Budi Santoso',
      statusKeluarga: 'Kepala Keluarga',
      tanggalLahir: new Date('1975-01-01'),
      kkId: kkKetua.id,
    },
  })

  // User Ketua RT
  await prisma.user.upsert({
    where: { nik: anggotaKetua.nik },
    update: {},
    create: {
      nik: anggotaKetua.nik,
      password: await bcrypt.hash('password123', 12),
      role: Role.KETUA_RT,
    },
  })

  // KK Sekretaris
  const kkSekretaris = await prisma.kK.upsert({
    where: { noKK: '3201010101010002' },
    update: {},
    create: {
      noKK: '3201010101010002',
      alamat: 'Jl. Melati No. 2, RT 001',
    },
  })

  const anggotaSekretaris = await prisma.anggota.upsert({
    where: { nik: '3201010101010002' },
    update: {},
    create: {
      nik: '3201010101010002',
      nama: 'Siti Rahayu',
      statusKeluarga: 'Kepala Keluarga',
      tanggalLahir: new Date('1980-05-15'),
      kkId: kkSekretaris.id,
    },
  })

  await prisma.user.upsert({
    where: { nik: anggotaSekretaris.nik },
    update: {},
    create: {
      nik: anggotaSekretaris.nik,
      password: await bcrypt.hash('password123', 12),
      role: Role.SEKRETARIS,
    },
  })

  // KK Warga biasa (anggota keluarga yang belum punya akun)
  const kkWarga = await prisma.kK.upsert({
    where: { noKK: '3201010101010003' },
    update: {},
    create: {
      noKK: '3201010101010003',
      alamat: 'Jl. Kenanga No. 3, RT 001',
    },
  })

  await prisma.anggota.upsert({
    where: { nik: '3201010101010003' },
    update: {},
    create: {
      nik: '3201010101010003',
      nama: 'Ahmad Fauzi',
      statusKeluarga: 'Kepala Keluarga',
      tanggalLahir: new Date('1990-08-20'),
      kkId: kkWarga.id,
    },
  })

  // Anggota keluarga tanpa akun
  await prisma.anggota.upsert({
    where: { nik: '3201010101010004' },
    update: {},
    create: {
      nik: '3201010101010004',
      nama: 'Dewi Fauzi',
      statusKeluarga: 'Istri',
      tanggalLahir: new Date('1993-03-10'),
      kkId: kkWarga.id,
    },
  })

  console.log('✅ Seed selesai!')
  console.log('')
  console.log('Akun tersedia:')
  console.log('  Ketua RT  — NIK: 3201010101010001 | password: password123')
  console.log('  Sekretaris — NIK: 3201010101010002 | password: password123')
  console.log('')
  console.log('Warga yang bisa daftar akun (NIK terdaftar, belum punya akun):')
  console.log('  Ahmad Fauzi — NIK: 3201010101010003')
  console.log('  Dewi Fauzi  — NIK: 3201010101010004')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
