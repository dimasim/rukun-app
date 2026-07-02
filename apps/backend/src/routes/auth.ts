import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import prisma from '../lib/prisma'

const RegisterSchema = z.object({
  nik: z.string().length(16, 'NIK harus 16 digit'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
})

const LoginSchema = z.object({
  nik: z.string().length(16, 'NIK harus 16 digit'),
  password: z.string().min(1, 'Password wajib diisi'),
})

export default async function authRoutes(fastify: FastifyInstance) {
  // POST /auth/register
  fastify.post('/register', async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validasi gagal', issues: parsed.error.issues })
    }

    const { nik, password } = parsed.data

    // Cek NIK ada di data anggota
    const anggota = await prisma.anggota.findUnique({ where: { nik } })
    if (!anggota) {
      return reply.status(404).send({
        error: 'NIK tidak ditemukan',
        message: 'NIK belum terdaftar di data warga RT. Silakan hubungi Sekretaris.',
      })
    }

    // Cek sudah punya akun
    const existingUser = await prisma.user.findUnique({ where: { nik } })
    if (existingUser) {
      return reply.status(409).send({
        error: 'Akun sudah ada',
        message: 'NIK ini sudah memiliki akun. Silakan login.',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: { nik, password: hashedPassword },
      select: { id: true, nik: true, role: true, createdAt: true },
    })

    return reply.status(201).send({
      message: 'Akun berhasil dibuat',
      user,
    })
  })

  // POST /auth/login
  fastify.post('/login', async (request, reply) => {
    const parsed = LoginSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validasi gagal', issues: parsed.error.issues })
    }

    const { nik, password } = parsed.data

    const user = await prisma.user.findUnique({
      where: { nik },
      include: { anggota: { include: { kk: true } } },
    })

    if (!user) {
      return reply.status(401).send({ error: 'NIK atau password salah' })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return reply.status(401).send({ error: 'NIK atau password salah' })
    }

    const token = fastify.jwt.sign(
      { id: user.id, nik: user.nik, role: user.role },
      { expiresIn: '7d' }
    )

    return reply.send({
      token,
      user: {
        id: user.id,
        nik: user.nik,
        role: user.role,
        nama: user.anggota.nama,
        kkId: user.anggota.kkId,
      },
    })
  })

  // GET /auth/me
  fastify.get('/me', {
    preHandler: [async (req, rep) => {
      try { await req.jwtVerify() }
      catch { return rep.status(401).send({ error: 'Unauthorized' }) }
    }],
  }, async (request, reply) => {
    const payload = request.user
    const user = await prisma.user.findUnique({
      where: { id: payload.id },      select: {
        id: true,
        nik: true,
        role: true,
        createdAt: true,
        anggota: {
          select: {
            nama: true,
            statusKeluarga: true,
            kk: { select: { id: true, noKK: true, alamat: true } },
          },
        },
      },
    })

    if (!user) return reply.status(404).send({ error: 'User tidak ditemukan' })

    return reply.send({ user })
  })
}
