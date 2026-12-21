import { enviarAlCRM } from './_crm.js';
// Mrs. Pink Agency · crear reserva de El Desayuno en Google Calendar (con Meet)
const TZ = 'Europe/Madrid';
const SLOT_MIN = 15;

const MSG = {
  es: {
    noConfig: 'Reservas no configuradas todavía.',
    faltan: 'Faltan datos de la reserva.',
    fecha: 'Fecha inválida.',
    antelacion: 'Ese hueco ya no cumple las 48 h de antelación.',
    ventana: 'Ese hueco está fuera de la ventana de reservas.',
    ocupado: 'Vaya, ese hueco se acaba de ocupar. Elige otro, porfa.',
    crear: 'No se pudo crear la reserva.',
    inesperado: 'Error inesperado al reservar.',
  },
  en: {
    noConfig: 'Online booking is not set up yet.',
    faltan: 'Some booking details are missing.',
    fecha: 'Invalid date.',
    antelacion: 'That slot is now less than 48 hours away. Please pick another one.',
    ventana: 'That slot is outside the booking window.',
    ocupado: 'Oh no, someone just took that slot. Please pick another one.',
    crear: 'We couldn’t create the booking.',
    inesperado: 'Something went wrong with the booking.',
  },
};

async function getAccessToken() {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  if (!r.ok) throw new Error('token ' + r.status + ' ' + (await r.text()));
  return (await r.json()).access_token;
}

// Google no avisa a la organizadora de los eventos que crea la API en su propio calendario,
// así que mandamos un email a Alba con Resend (las mismas claves que /api/lead).
function escH(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
async function avisarAlba(r) {
  const key = process.env.RESEND_API_KEY, to = process.env.LEAD_TO_EMAIL;
  if (!key || !to) return;
  const from = process.env.LEAD_FROM_EMAIL || 'Mrs. Pink Agency <onboarding@resend.dev>';
  const html = '<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#30150E">' +
    '<p style="font-size:13px;color:#EEABC5;font-weight:600;letter-spacing:.04em;margin:0 0 4px">MRS. PINK AGENCY</p>' +
    '<h2 style="font-size:22px;color:#530F0E;margin:0 0 6px">Nueva reserva de El Desayuno</h2>' +
    '<p style="font-size:17px;margin:0 0 16px"><strong>' + escH(r.cuando) + '</strong></p>' +
    (r.meet ? '<p style="margin:0 0 8px">Meet: <a href="' + escH(r.meet) + '">' + escH(r.meet) + '</a></p>' : '') +
    (r.htmlLink ? '<p style="margin:0 0 16px"><a href="' + escH(r.htmlLink) + '">Ver en Google Calendar</a></p>' : '') +
    '<pre style="font-family:inherit;white-space:pre-wrap;font-size:15px;line-height:1.5;margin:0;border-top:1px solid #30150E20;padding-top:12px">' + escH(r.descripcion) + '</pre></div>';
  try {
    const x = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, reply_to: r.email, subject: 'Nueva reserva · ' + r.cuando + ' · ' + r.nombre, html }),
    });
    if (!x.ok) console.error('aviso reserva', x.status, await x.text());
  } catch (e) { console.error('aviso reserva', e); }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
  const d = (req.body && typeof req.body === 'object') ? req.body : {};
  const en = d.idioma === 'en';
  const M = en ? MSG.en : MSG.es;
  const DUR = String(d.duracion || '') === '30' ? 30 : SLOT_MIN;
  try {
    if (!process.env.GOOGLE_REFRESH_TOKEN) { res.status(503).json({ error: M.noConfig }); return; }
    if (d._gotcha) { res.status(200).json({ ok: true }); return; }

    const nombre = (d.nombre || '').toString().trim();
    const email = (d.email || '').toString().trim();
    const startISO = (d.start || '').toString().trim();
    if (!nombre || !/.+@.+\..+/.test(email) || !startISO) { res.status(400).json({ error: M.faltan }); return; }

    const start = new Date(startISO);
    if (isNaN(start.getTime())) { res.status(400).json({ error: M.fecha }); return; }
    const now = Date.now();
    if (start.getTime() < now + 48 * 3600 * 1000 - 60000) { res.status(409).json({ error: M.antelacion }); return; }
    if (start.getTime() > now + 7 * 24 * 3600 * 1000 + 60000) { res.status(409).json({ error: M.ventana }); return; }
    const end = new Date(start.getTime() + DUR * 60000);

    const token = await getAccessToken();
    const calId = process.env.GOOGLE_CALENDAR_ID || 'primary';

    // Re-chequeo de que el hueco sigue libre
    const fbRes = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ timeMin: start.toISOString(), timeMax: end.toISOString(), items: [{ id: calId }] }),
    });
    if (fbRes.ok) {
      const fbj = await fbRes.json();
      const busy = (((fbj.calendars || {})[calId] || {}).busy || []);
      if (busy.length) { res.status(409).json({ error: M.ocupado }); return; }
    }

    const body = {
      summary: (en ? 'The Breakfast · ' + DUR + ' min with ' : 'El Desayuno · ' + DUR + ' min con ') + nombre,
      description: [
        'Reserva desde mrspinkagency.com' + (en ? ' (versión en inglés: la llamada es en inglés)' : ''),
        '',
        'Nombre: ' + nombre,
        'Email: ' + email,
        'Web / Instagram: ' + (d.web || '—'),
        ...(d.rrss ? ['Redes sociales: ' + d.rrss] : []),
        ...(d.negocio ? ['Negocio: ' + d.negocio] : []),
        ...(d.inversion ? ['Presupuesto para marketing: ' + d.inversion] : []),
        ...(d.reto ? ['Qué le preocupa: ' + d.reto] : []),
        ...(d.telefono ? ['Móvil: ' + d.telefono] : []),
        ...(d.empresa ? ['Empresa: ' + d.empresa] : []),
        ...(d.fuente ? ['Viene de: ' + d.fuente] : []),
        ...(d.respuestas ? ['', 'Respuestas del formulario:', String(d.respuestas).slice(0, 3000)] : []),
      ].join('\n'),
      start: { dateTime: start.toISOString(), timeZone: TZ },
      end: { dateTime: end.toISOString(), timeZone: TZ },
      attendees: [{ email: email, displayName: nombre }],
      conferenceData: { createRequest: { requestId: 'mp-' + start.getTime(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
      reminders: { useDefault: true },
    };
    const evRes = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(calId) + '/events?conferenceDataVersion=1&sendUpdates=all',
      { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    );
    if (!evRes.ok) { const t = await evRes.text(); console.error('event error', evRes.status, t); res.status(502).json({ error: M.crear }); return; }
    const ev = await evRes.json();
    const fechaLabel = new Intl.DateTimeFormat(en ? 'en-GB' : 'es-ES', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(start);
    await enviarAlCRM(req, d, start.toISOString());
    await avisarAlba({ titulo: body.summary, cuando: fechaLabel, descripcion: body.description, meet: ev.hangoutLink, htmlLink: ev.htmlLink, email, nombre });
    res.status(200).json({ ok: true, meet: ev.hangoutLink || null, htmlLink: ev.htmlLink || null, cuando: fechaLabel });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: M.inesperado });
  }
}
