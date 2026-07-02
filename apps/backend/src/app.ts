import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'
import authRoutes from './routes/auth'

const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport:
      process.env.NODE_ENV === 'development'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
  },
})

// Rate limiting
app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
})

// CORS
app.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
})

// JWT
app.register(jwt, {
  secret: process.env.JWT_SECRET || 'dev-secret-change-in-production-min-32-chars',
})

// Health check
app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))

// Routes
app.register(authRoutes, { prefix: '/auth' })

// Handler untuk route tidak ditemukan
app.setNotFoundHandler((request, reply) => {
  reply.status(404).send({ error: 'Route tidak ditemukan', path: request.url })
})

// Handler error global
app.setErrorHandler((error, request, reply) => {
  app.log.error(error)
  reply.status(error.statusCode || 500).send({
    error: error.message || 'Internal Server Error',
  })
})

export default app
