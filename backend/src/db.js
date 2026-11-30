import { neon } from '@neondatabase/serverless'

const connection = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL
if (!connection) throw new Error('Configura DATABASE_URL en el entorno del backend.')

export const sql = neon(connection)

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
