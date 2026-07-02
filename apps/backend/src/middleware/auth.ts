import { FastifyRequest, FastifyReply } from 'fastify'

export type Role = 'WARGA' | 'SEKRETARIS' | 'BENDAHARA' | 'KETUA_RT' | 'SEKSI'

export interface JwtPayload {
  id: string
  nik: string
  role: Role
}

// Augment @fastify/jwt UserType
declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload
    user: JwtPayload
  }
}

export function requireAuth(roles?: Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify()
      const user = request.user

      if (roles && !roles.includes(user.role)) {
        return reply.status(403).send({
          error: 'Akses ditolak',
          message: `Role ${user.role} tidak memiliki akses ke resource ini`,
        })
      }
    } catch {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Token tidak valid atau sudah kadaluarsa',
      })
    }
  }
}
