import type { Config } from '@netlify/functions'
import { getDatabase } from '@netlify/database'

// Fan wall: public messages shared by every visitor
export default async (req: Request) => {
  const db = getDatabase()

  if (req.method === 'GET') {
    const rows = await db.sql`
      SELECT id, pseudonyme, message, created_at FROM fan_messages
      ORDER BY created_at DESC LIMIT 100`
    return Response.json({ messages: rows })
  }

  if (req.method === 'POST') {
    let body: any
    try { body = await req.json() } catch { return Response.json({ ok: false }, { status: 400 }) }
    if (body?.website) return Response.json({ ok: true }) // honeypot
    const pseudonyme = String(body?.pseudonyme || '').trim().slice(0, 40)
    const message = String(body?.message || '').trim().slice(0, 280)
    if (!pseudonyme || !message) return Response.json({ ok: false, error: 'invalid' }, { status: 400 })
    const [row] = await db.sql`
      INSERT INTO fan_messages (pseudonyme, message) VALUES (${pseudonyme}, ${message})
      RETURNING id, pseudonyme, message, created_at`
    return Response.json({ ok: true, message: row })
  }

  return new Response('Method Not Allowed', { status: 405 })
}

export const config: Config = { path: '/api/fan-wall' }
