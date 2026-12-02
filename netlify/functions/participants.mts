import type { Config } from '@netlify/functions'
import { getDatabase } from '@netlify/database'
import { getStore } from '@netlify/blobs'

// Real total: unique emails across the database and the welcome-email log
async function realCount(db: ReturnType<typeof getDatabase>) {
  const rows = await db.sql`SELECT email FROM participants`
  const emails = new Set<string>(rows.map((r: any) => String(r.email).toLowerCase()))
  const { blobs } = await getStore('welcome-emails').list()
  for (const b of blobs) emails.add(b.key.toLowerCase())
  return emails.size
}

// Shared participant registry: every visitor sees the same total.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default async (req: Request) => {
  const db = getDatabase()

  if (req.method === 'GET') {
    return Response.json({ count: await realCount(db) })
  }

  if (req.method === 'POST') {
    let body: any
    try {
      body = await req.json()
    } catch {
      return Response.json({ ok: false, error: 'invalid_body' }, { status: 400 })
    }
    const email = String(body?.email || '').trim().toLowerCase()
    const pseudonyme = String(body?.pseudonyme || '').trim().slice(0, 40)
    const zone = String(body?.zone || '').trim().slice(0, 40)
    if (!pseudonyme || !email || email.length > 120 || !EMAIL_RE.test(email)) {
      return Response.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    const inserted = await db.sql`
      INSERT INTO participants (email, pseudonyme, zone)
      VALUES (${email}, ${pseudonyme}, ${zone})
      ON CONFLICT (email) DO NOTHING
      RETURNING id`
    return Response.json({ ok: true, duplicate: inserted.length === 0, count: await realCount(db) })
  }

  return new Response('Method Not Allowed', { status: 405 })
}

export const config: Config = {
  path: '/api/participants',
}
