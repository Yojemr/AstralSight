import { readFile } from 'node:fs/promises'
import { catalogIds } from './catalogIds.js'
import { sql } from '../src/db.js'

const schema = await readFile(new URL('./001_initial.sql', import.meta.url), 'utf8')
const objectIds = await catalogIds()

await sql.transaction([
  sql`SELECT pg_advisory_xact_lock(61731984)`,
  ...schema.split(';').map((command) => command.trim()).filter(Boolean).map((command) => sql.query(command)),
  sql`INSERT INTO astralsight.celestial_objects (id)
      SELECT unnest(${objectIds}::text[]) ON CONFLICT (id) DO NOTHING`,
])
const [check] = await sql`SELECT count(*)::int AS objects FROM astralsight.celestial_objects`
console.log(`Esquema astralsight preparado. ${check.objects} objetos vinculables.`)
