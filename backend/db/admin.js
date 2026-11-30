import { sql } from '../src/db.js'

const email = process.argv[2]?.trim().toLowerCase()
if (!email) throw new Error('Indica el correo de una cuenta registrada.')
const [account] = await sql`UPDATE astralsight.users SET role = 'admin'
  WHERE email = ${email} RETURNING id`
if (!account) throw new Error('No se encontró la cuenta indicada.')
console.log('Rol de administrador asignado.')
