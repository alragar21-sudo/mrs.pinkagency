// Mrs. Pink Agency · manda cada lead de los formularios al software de gestión (CRM y Oficina).
// Variables de entorno en Vercel: CRM_WEBHOOK_URL y CRM_WEBHOOK_TOKEN (igual que WEBHOOK_SECRET del proyecto mrs-pink-crm).
// Nunca rompe el formulario: si el CRM no responde, el lead sigue llegando por email y al calendario.

const ETIQ = {
  negocio: '¿Negocio o marca personal?', inversion: 'Presupuesto para marketing', plazo: '¿Cuándo quiere empezar?', quien: '¿Quién lleva su marketing?', reto: '¿Qué le preocupa?',
  servicio: '¿Qué necesita?', mensaje: 'Mensaje', rrss: 'Redes sociales', resultado: 'Resultado del formulario', idioma: 'Idioma',
};

function citaMadrid(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

function landingDe(req, d) {
  let ref = '';
  try { ref = new URL(req.headers.referer || req.headers.referrer || '').pathname; } catch (e) { /* sin referer */ }
  return String(ref || d.pagina || d.fuente || '').replace(/\.html$/, '').slice(0, 120);
}

export async function enviarAlCRM(req, d, startISO) {
  const url = process.env.CRM_WEBHOOK_URL, token = process.env.CRM_WEBHOOK_TOKEN;
  if (!url || !token) return;
  const respuestas = {};
  for (const [k, lab] of Object.entries(ETIQ)) if (d[k]) respuestas[lab] = String(d[k]).slice(0, 500);
  if (d.respuestas) {
    let r = d.respuestas;
    if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { /* texto */ } }
    if (r && typeof r === 'object') for (const [k, v] of Object.entries(r).slice(0, 14)) respuestas[String(k).slice(0, 200)] = String(v).slice(0, 500);
    else String(r).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 14).forEach((l, i) => {
      const m = l.match(/^(.{2,160}?)\s*[:：]\s*(.+)$/);
      if (m) respuestas[m[1]] = m[2].slice(0, 500); else respuestas['Respuesta ' + (i + 1)] = l.slice(0, 500);
    });
  }
  const body = {
    sub: 's-mrspink-agency',
    nombre: d.nombre, email: d.email, tel: d.telefono || d.tel || '', empresa: d.empresa || '', web: d.web || d.rrss || '',
    landing: landingDe(req, d), respuestas, cita: citaMadrid(startISO),
    notas: d.mensaje ? String(d.mensaje).slice(0, 2000) : '',
    // De qué anuncio viene (utm del enlace): el CRM lo guarda como campaña, conjunto y anuncio.
    utm_campaign: String(d.utm_campaign || '').slice(0, 200),
    utm_term: String(d.utm_term || '').slice(0, 200),
    utm_content: String(d.utm_content || '').slice(0, 200),
  };
  try {
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-webhook-token': token },
      body: JSON.stringify(body), signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) console.error('crm lead', r.status, (await r.text()).slice(0, 300));
  } catch (e) { console.error('crm lead', e && e.message); }
}
