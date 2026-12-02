import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import nodemailer from 'nodemailer'

// Sends the welcome email to a new participant right after registration.
// Configure in Netlify environment variables:
//   GMAIL_USER          → sender Gmail address (e.g. the organiser's address)
//   GMAIL_APP_PASSWORD  → Google "app password" (requires 2-step verification)

const CONTACT_EMAIL = '1queenfreddie1@gmail.com'
const SUBJECT = 'Merci d’avoir rejoint TOGETHER TOGETHER 💚'

function buildText(): string {
  return `Coucou 💚

Un immense merci d’avoir rejoint le projet TOGETHER TOGETHER pour le concert du 17 juillet 2027 à Paris ! 🥹✨

Chaque inscription compte et nous rapproche pour créer ensemble un moment magique, rempli d’émotion, qui restera gravé dans nos mémoires. 🫶🏻

Ce projet n’existerait pas sans vous, alors merci du fond du cœur de prendre le temps d’y participer et de faire partie de cette belle aventure. Même si nous ne nous connaissons pas encore, nous partageons déjà quelque chose de spécial : l’envie de rendre cette soirée inoubliable. 💚

Si tu as la moindre question, une suggestion ou simplement besoin d’un renseignement concernant le projet, n’hésite surtout pas à me contacter ! Je reste à ta disposition avec grand plaisir. 📨

En attendant, n’hésite pas à partager le projet autour de toi pour que nous soyons encore plus nombreux à vivre ce moment ensemble !

TOGETHER TOGETHER — Make it a night to remember. ✨

Avec tout mon amour et ma gratitude,

L’organisatrice du projet 💚
Imzia&marine
${CONTACT_EMAIL}`
}

function buildHtml(): string {
  const p = (s: string) => `<p style="margin:0 0 16px;line-height:1.6;">${s}</p>`
  return `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#0f0a1f;">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#f5f3ff;background:#1a1033;">
${p('Coucou 💚')}
${p('Un immense merci d’avoir rejoint le projet <strong>TOGETHER TOGETHER</strong> pour le concert du 17 juillet 2027 à Paris ! 🥹✨')}
${p('Chaque inscription compte et nous rapproche pour créer ensemble un moment magique, rempli d’émotion, qui restera gravé dans nos mémoires. 🫶🏻')}
${p('Ce projet n’existerait pas sans vous, alors merci du fond du cœur de prendre le temps d’y participer et de faire partie de cette belle aventure. Même si nous ne nous connaissons pas encore, nous partageons déjà quelque chose de spécial : l’envie de rendre cette soirée inoubliable. 💚')}
${p(`Si tu as la moindre question, une suggestion ou simplement besoin d’un renseignement concernant le projet, n’hésite surtout pas à me contacter ! Je reste à ta disposition avec grand plaisir. 📨`)}
${p('En attendant, n’hésite pas à partager le projet autour de toi pour que nous soyons encore plus nombreux à vivre ce moment ensemble !')}
${p('<strong style="color:#f472b6;">TOGETHER TOGETHER — Make it a night to remember. ✨</strong>')}
${p('Avec tout mon amour et ma gratitude,')}
<p style="margin:0;line-height:1.6;">L’organisatrice du projet 💚<br/>Imzia&amp;marine<br/>
<a href="mailto:${CONTACT_EMAIL}" style="color:#f9a8d4;">${CONTACT_EMAIL}</a></p>
</div></body></html>`
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  let email = ''
  try {
    const body = await req.json()
    email = String(body?.email || '').trim().toLowerCase()
  } catch {
    return Response.json({ ok: false, error: 'invalid_body' }, { status: 400 })
  }

  if (!email || email.length > 120 || !EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: 'invalid_email' }, { status: 400 })
  }

  const user = Netlify.env.get('GMAIL_USER')
  const pass = Netlify.env.get('GMAIL_APP_PASSWORD')
  if (!user || !pass) {
    console.error('welcome-email: GMAIL_USER / GMAIL_APP_PASSWORD not configured')
    return Response.json({ ok: false, error: 'not_configured' }, { status: 503 })
  }

  // Only one welcome email per address, so the endpoint can't be used to spam someone.
  const sent = getStore('welcome-emails')
  if (await sent.get(email)) {
    return Response.json({ ok: true, alreadySent: true })
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  })

  try {
    await transporter.sendMail({
      from: `"TOGETHER TOGETHER" <${user}>`,
      to: email,
      replyTo: CONTACT_EMAIL,
      subject: SUBJECT,
      text: buildText(),
      html: buildHtml(),
    })
  } catch (err) {
    console.error('welcome-email: send failed', err)
    return Response.json({ ok: false, error: 'send_failed' }, { status: 502 })
  }

  await sent.set(email, new Date().toISOString())
  return Response.json({ ok: true })
}

export const config: Config = {
  path: '/api/welcome-email',
}
