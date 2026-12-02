import type { Config } from '@netlify/functions'
import { getDatabase } from '@netlify/database'
import { getStore } from '@netlify/blobs'
import nodemailer from 'nodemailer'

// One-off "project update" campaign for people ALREADY registered to TOGETHER TOGETHER.
//
// - Completely independent from the welcome email (welcome-email.mts is untouched and
//   still the only email triggered by a new registration).
// - Never runs automatically: nothing calls it on registration, deploy or schedule.
//   Every action requires the CAMPAIGN_ADMIN_TOKEN environment variable (server-side
//   secret) and the real send also requires an explicit confirmation word.
// - Recipients are frozen in a snapshot the first time the campaign is prepared, so
//   people who register afterwards only receive the usual welcome email.
// - Every address is "claimed" with a create-only write before sending: no duplicates,
//   even if the send button is pressed twice or from two devices.
//
// GET  /api/progress-campaign?preview=html|text      → public preview of the email (no personal data)
// POST /api/progress-campaign  { action, ... } + header "x-admin-token"
//      action: "status" | "test" (to) | "prepare" | "send" (confirm: "ENVOYER")

const SITE_URL = 'https://togethertogether1707.netlify.app'
const CONTACT_EMAIL = '1queenfreddie1@gmail.com'
const SUBJECT = 'TOGETHER TOGETHER avance : le tifo final est validé ✨'
const STORE = 'progress-campaign-2027'
const SNAPSHOT_KEY = 'snapshot'
const BATCH_SIZE = 8
const CONFIRM_WORD = 'ENVOYER'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function buildText(): string {
  return `Coucou 💚

Grande nouvelle : le projet TOGETHER TOGETHER avance à grands pas ! La version finale du tifo lumineux a été validée avec LEDSUP pour le concert du 17 juillet 2027 à la Plenitude Arena. 🥹✨

Grâce à toi et à tous les fans déjà inscrits, ce rêve collectif prend vraiment forme. Chaque inscription compte, et la tienne en fait partie !

Reviens vite sur le site pour découvrir :
• le visuel final du tifo,
• la nouvelle vidéo de démonstration,
• les explications mises à jour pour savoir exactement comment participer le soir du concert.

👉 Découvrir la démonstration : ${SITE_URL}/#demo
👉 Le site du projet : ${SITE_URL}/

N’hésite pas à partager le projet autour de toi : plus nous serons nombreux, plus le message brillera fort dans la salle. 🫶🏻

Merci du fond du cœur de faire partie de cette aventure collective. On a hâte de vivre ce moment avec toi !

TOGETHER TOGETHER — Make it a night to remember. ✨

Avec tout mon amour et ma gratitude,

L’organisatrice du projet 💚
Imzia&marine
${CONTACT_EMAIL}

—

Hi there 💚
Big news: TOGETHER TOGETHER is moving forward! The final version of the light tifo has been approved with LEDSUP for the 17 July 2027 concert at the Plenitude Arena. ✨
Come back to the website to discover the final tifo visual, the new demonstration video and the updated explanations: ${SITE_URL}/#demo
Thank you for being part of this collective adventure. See you there! 💚

You are receiving this email because you registered for the TOGETHER TOGETHER fan project.`
}

function buildHtml(): string {
  const p = (s: string) => `<p style="margin:0 0 16px;line-height:1.6;">${s}</p>`
  const li = (s: string) => `<li style="margin:0 0 6px;">${s}</li>`
  const btn = (href: string, label: string) =>
    `<a href="${href}" style="display:inline-block;padding:13px 26px;border-radius:999px;background:#ff2d95;background-image:linear-gradient(135deg,#ff2d95,#c084fc);color:#ffffff;text-decoration:none;font-weight:bold;letter-spacing:0.04em;">${label}</a>`
  return `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#0f0a1f;">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#f5f3ff;background:#1a1033;">
<p style="margin:0 0 6px;text-align:center;font-size:12px;letter-spacing:0.3em;color:#f9a8d4;">PARIS • 17 JUILLET 2027</p>
<p style="margin:0 0 28px;text-align:center;font-size:26px;font-weight:bold;letter-spacing:0.08em;color:#ffffff;">TOGETHER TOGETHER</p>
${p('Coucou 💚')}
${p('Grande nouvelle : le projet <strong>TOGETHER TOGETHER</strong> avance à grands pas ! La <strong>version finale du tifo lumineux a été validée avec LEDSUP</strong> pour le concert du 17 juillet 2027 à la Plenitude Arena. 🥹✨')}
${p('Grâce à toi et à tous les fans déjà inscrits, ce rêve collectif prend vraiment forme. Chaque inscription compte, et la tienne en fait partie !')}
${p('Reviens vite sur le site pour découvrir :')}
<ul style="margin:0 0 20px;padding-left:20px;line-height:1.6;">
${li('le <strong>visuel final</strong> du tifo,')}
${li('la <strong>nouvelle vidéo de démonstration</strong>,')}
${li('les <strong>explications mises à jour</strong> pour savoir exactement comment participer le soir du concert.')}
</ul>
<p style="margin:0 0 24px;text-align:center;">${btn(`${SITE_URL}/#demo`, 'DÉCOUVRIR LA DÉMONSTRATION')}</p>
${p('N’hésite pas à partager le projet autour de toi : plus nous serons nombreux, plus le message brillera fort dans la salle. 🫶🏻')}
${p('Merci du fond du cœur de faire partie de cette aventure collective. On a hâte de vivre ce moment avec toi !')}
${p('<strong style="color:#f472b6;">TOGETHER TOGETHER — Make it a night to remember. ✨</strong>')}
${p('Avec tout mon amour et ma gratitude,')}
<p style="margin:0 0 28px;line-height:1.6;">L’organisatrice du projet 💚<br/>Imzia&amp;marine<br/>
<a href="mailto:${CONTACT_EMAIL}" style="color:#f9a8d4;">${CONTACT_EMAIL}</a></p>
<div style="border-top:1px solid rgba(255,255,255,0.15);padding-top:20px;color:#d8d0ef;font-size:13px;">
<p style="margin:0 0 10px;line-height:1.6;"><strong>Hi there 💚</strong> Big news: TOGETHER TOGETHER is moving forward! The final version of the light tifo has been approved with LEDSUP for the 17 July 2027 concert at the Plenitude Arena. ✨</p>
<p style="margin:0 0 10px;line-height:1.6;">Come back to the website to discover the final tifo visual, the new demonstration video and the updated explanations: <a href="${SITE_URL}/#demo" style="color:#f9a8d4;">${SITE_URL.replace('https://', '')}</a></p>
<p style="margin:0 0 18px;line-height:1.6;">Thank you for being part of this collective adventure. See you there! 💚</p>
<p style="margin:0;font-size:11px;color:#9d93b8;line-height:1.5;">Tu reçois cet e-mail car tu t’es inscrit·e au fan project TOGETHER TOGETHER. / You are receiving this email because you registered for the TOGETHER TOGETHER fan project.</p>
</div>
</div></body></html>`
}

// Same source as the public counter: participants table + welcome-email log
async function currentRegisteredEmails(): Promise<string[]> {
  const db = getDatabase()
  const rows = await db.sql`SELECT email FROM participants`
  const emails = new Set<string>()
  for (const r of rows as any[]) emails.add(String(r.email).trim().toLowerCase())
  const { blobs } = await getStore('welcome-emails').list()
  for (const b of blobs) emails.add(b.key.trim().toLowerCase())
  return [...emails].filter(e => EMAIL_RE.test(e)).sort()
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

type Snapshot = { createdAt: string; emails: string[] }

async function sentKeys(store: ReturnType<typeof getStore>) {
  const { blobs } = await store.list({ prefix: 'sent/' })
  return new Set(blobs.map(b => b.key))
}

function transport() {
  const user = Netlify.env.get('GMAIL_USER')
  const pass = Netlify.env.get('GMAIL_APP_PASSWORD')
  if (!user || !pass) return null
  return { user, mailer: nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }) }
}

export default async (req: Request) => {
  const url = new URL(req.url)

  // Public preview: the email content only, never any recipient data
  if (req.method === 'GET') {
    const kind = url.searchParams.get('preview')
    if (kind === 'text') {
      return new Response(`Objet : ${SUBJECT}\n\n${buildText()}`, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
    }
    return new Response(buildHtml(), { headers: { 'content-type': 'text/html; charset=utf-8' } })
  }

  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 })

  const expected = Netlify.env.get('CAMPAIGN_ADMIN_TOKEN')
  if (!expected) return Response.json({ ok: false, error: 'not_configured' }, { status: 503 })
  const token = req.headers.get('x-admin-token') || ''
  if (!safeEqual(token, expected)) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 })

  let body: any
  try { body = await req.json() } catch { return Response.json({ ok: false, error: 'invalid_body' }, { status: 400 }) }
  const action = String(body?.action || '')
  const store = getStore({ name: STORE, consistency: 'strong' })
  const snapshot = (await store.get(SNAPSHOT_KEY, { type: 'json' })) as Snapshot | null

  if (action === 'status') {
    const registered = await currentRegisteredEmails()
    const sent = await sentKeys(store)
    return Response.json({
      ok: true,
      subject: SUBJECT,
      mailConfigured: !!transport(),
      registeredNow: registered.length,
      snapshot: snapshot ? { createdAt: snapshot.createdAt, total: snapshot.emails.length } : null,
      sent: sent.size,
      remaining: snapshot ? snapshot.emails.filter(e => !sent.has(`sent/${e}`)).length : null,
    })
  }

  if (action === 'test') {
    const to = String(body?.to || '').trim().toLowerCase()
    if (!EMAIL_RE.test(to) || to.length > 120) return Response.json({ ok: false, error: 'invalid_email' }, { status: 400 })
    const t = transport()
    if (!t) return Response.json({ ok: false, error: 'mail_not_configured' }, { status: 503 })
    try {
      await t.mailer.sendMail({
        from: `"TOGETHER TOGETHER" <${t.user}>`, to, replyTo: CONTACT_EMAIL,
        subject: `[TEST] ${SUBJECT}`, text: buildText(), html: buildHtml(),
      })
    } catch (err) {
      console.error('progress-campaign: test send failed', err)
      return Response.json({ ok: false, error: 'send_failed' }, { status: 502 })
    }
    return Response.json({ ok: true })
  }

  if (action === 'prepare') {
    if (snapshot) return Response.json({ ok: true, alreadyPrepared: true, createdAt: snapshot.createdAt, total: snapshot.emails.length })
    const next: Snapshot = { createdAt: new Date().toISOString(), emails: await currentRegisteredEmails() }
    const res = await store.setJSON(SNAPSHOT_KEY, next, { onlyIfNew: true })
    const saved = res.modified ? next : ((await store.get(SNAPSHOT_KEY, { type: 'json' })) as Snapshot)
    return Response.json({ ok: true, createdAt: saved.createdAt, total: saved.emails.length })
  }

  if (action === 'send') {
    if (body?.confirm !== CONFIRM_WORD) return Response.json({ ok: false, error: 'confirmation_required' }, { status: 400 })
    if (!snapshot) return Response.json({ ok: false, error: 'not_prepared' }, { status: 409 })
    const t = transport()
    if (!t) return Response.json({ ok: false, error: 'mail_not_configured' }, { status: 503 })

    const sent = await sentKeys(store)
    const pending = snapshot.emails.filter(e => !sent.has(`sent/${e}`))
    let delivered = 0
    const failed: string[] = []
    for (const email of pending) {
      if (delivered + failed.length >= BATCH_SIZE) break
      // Create-only claim: if another request already took this address, skip it
      const claim = await store.set(`sent/${email}`, `sending:${new Date().toISOString()}`, { onlyIfNew: true })
      if (!claim.modified) continue
      try {
        await t.mailer.sendMail({
          from: `"TOGETHER TOGETHER" <${t.user}>`, to: email, replyTo: CONTACT_EMAIL,
          subject: SUBJECT, text: buildText(), html: buildHtml(),
        })
        await store.set(`sent/${email}`, new Date().toISOString())
        delivered++
      } catch (err) {
        console.error('progress-campaign: send failed for one recipient', err)
        await store.delete(`sent/${email}`) // release the claim so it can be retried later
        failed.push(email)
      }
    }
    const after = await sentKeys(store)
    const remaining = snapshot.emails.filter(e => !after.has(`sent/${e}`)).length
    return Response.json({ ok: true, delivered, failed: failed.length, sent: after.size, remaining, total: snapshot.emails.length })
  }

  return Response.json({ ok: false, error: 'unknown_action' }, { status: 400 })
}

export const config: Config = { path: '/api/progress-campaign' }
