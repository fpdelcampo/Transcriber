// lib/prisma.ts
import { PrismaClient } from '../generated/prisma/client'

declare global {
  // prevent multiple instances in dev 
  var prisma: PrismaClient | undefined
}

const prisma =
  global.prisma ??
  new PrismaClient({
    log: ['query'], // optional: logs all SQL queries
  })

if (process.env.NODE_ENV !== 'production') global.prisma = prisma

export default prisma