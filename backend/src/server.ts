import { createApp } from './app.js'
import { prisma } from './config/database.js'
import { env } from './config/env.js'

const app = createApp()

const server = app.listen(env.PORT, () => {
  console.log(`Tasklyn API server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`)
})

// Align keep-alive timeouts above standard reverse-proxy idle timeouts (60s) to prevent 502s
server.keepAliveTimeout = 65_000
server.headersTimeout = 66_000

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down gracefully...`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
