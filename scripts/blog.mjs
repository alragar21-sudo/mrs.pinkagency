// Genera el blog y el sitemap a partir de contenido/blog/*.md
//   node scripts/blog.mjs
// Cada artículo es un .md con cabecera:
//   ---
//   titulo: Título del artículo
//   descripcion: Resumen de 140-160 caracteres para Google
//   fecha: 2026-11-18            (no se publica hasta ese día)
//   categoria: Estrategia
//   mano: plan                   (palabra del título que va en manuscrita, opcional)
//   borrador: true               (opcional: no se publica)
//   resumen: Respuesta rápida de 40-70 palabras que sale arriba del artículo (GEO)
//   actualizado: 2026-12-23      (opcional: fecha de la última revisión)
//   redirige: /pagina           (opcional: el artículo se fusionó con esa página; no se publica.
//                                Pon también la redirección 301 en vercel.json)
//   ---
// Una línea {{calculadora}} en el cuerpo pinta la calculadora de coste por cliente (js/calculadora.js).
// Al final del cuerpo, «## Preguntas frecuentes» con cada pregunta en «### ¿…?» y su respuesta
// en un párrafo: se pintan visibles y además salen como FAQPage en los datos estructurados.
// Con dos o más «##» se pone arriba un índice «En este artículo».
// El nombre del archivo es la URL: contenido/blog/mi-articulo.md → /blog/mi-articulo
// Inglés (23 dic 2026): contenido/blog-en/<slug-en>.md → /en/blog/<slug-en>, con la misma
// cabecera en inglés más «es: <slug-es>» (el artículo español del que es traducción). Las FAQ
// van en «## Frequently asked questions». Se enlazan entre sí con hreflang y el selector ES/EN.
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DOMINIO = 'https://mrspinkagency.com';
const FUENTES = path.join(RAIZ, 'contenido/blog');
const SALIDA = path.join(RAIZ, 'blog');
const FUENTES_EN = path.join(RAIZ, 'contenido/blog-en');
const SALIDA_EN = path.join(RAIZ, 'en/blog');
const hoy = process.env.HOY || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// Textos de cada idioma
const IDIOMAS = {
  es: { lang: 'es', base: '', locale: 'es_ES', inLanguage: 'es-ES', blogName: 'Blog de Mrs. Pink Agency', faq: 'Preguntas frecuentes',
    resumen: 'Respuesta rápida', indice: 'En este artículo', actualizado: 'Actualizado el', lectura: 'min de lectura', por: 'Por', autora: 'Alba, fundadora de Mrs. Pink Agency',
    cargo: 'Fundadora de Mrs. Pink Agency', sobre: '/sobre-mi', sigue: 'Sigue <span class="mano" style="color:var(--granate)">leyendo</span>', leer: 'Leer artículo',
    lema: 'CABEZA FRÍA · MARCAS QUE ARDEN', portadaAria: 'Portada' },
  en: { lang: 'en', base: '/en', locale: 'en_GB', inLanguage: 'en-GB', blogName: 'Mrs. Pink Agency blog', faq: 'Frequently asked questions',
    resumen: 'Quick answer', indice: 'In this article', actualizado: 'Updated on', lectura: 'min read', por: 'By', autora: 'Alba, founder of Mrs. Pink Agency',
    cargo: 'Founder of Mrs. Pink Agency', sobre: '/en/about', sigue: 'Keep <span class="mano" style="color:var(--granate)">reading</span>', leer: 'Read article',
    lema: 'COOL HEADS · BRANDS ON FIRE', portadaAria: 'Cover' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fechaLarga = (f, L = IDIOMAS.es) => { const [a, m, d] = f.split('-').map(Number); return L.lang === 'en' ? `${d} ${MONTHS[m - 1]} ${a}` : `${d} de ${MESES[m - 1]} de ${a}`; };

function enLinea(t) {
  return esc(t)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, url) => {
      const fuera = /^https?:\/\//.test(url) && !url.startsWith(DOMINIO);
      return `<a href="${url}"${fuera ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
}

const ancla = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Calculadora de coste por cliente. Las cuentas las hace js/calculadora.js en el navegador; no se envía nada.
function calculadora(L = IDIOMAS.es) {
  const T = L.lang === 'en'
    ? { gasto: 'Ad spend (€)', leads: 'Contacts', clientes: 'New customers', margen: 'Margin per customer (€)', cpl: 'Cost per lead', cpc: 'Cost per customer', cierre: 'Contacts who buy', nota: 'Example figures. Change them for yours: nothing is sent or saved.' }
    : { gasto: 'Inversión en anuncios (€)', leads: 'Contactos', clientes: 'Clientes nuevos', margen: 'Margen por cliente (€)', cpl: 'Coste por lead', cpc: 'Coste por cliente', cierre: 'Contactos que compran', nota: 'Cifras de ejemplo. Cámbialas por las tuyas: no se envía ni se guarda nada.' };
  const campo = (k, v) => `<label>${T[k]}<input type="number" inputmode="decimal" min="0" step="any" name="${k}" value="${v}"></label>`;
  return `<form class="calc" data-calculadora><div class="calc-campos">${campo('gasto', 1000)}${campo('leads', 100)}${campo('clientes', 5)}${campo('margen', 600)}</div>`
    + `<div class="calc-res" aria-live="polite"><p><span>${T.cpl}</span><strong data-r="cpl">10 €</strong></p><p><span>${T.cpc}</span><strong data-r="cpc">200 €</strong></p><p><span>${T.cierre}</span><strong data-r="cierre">5 %</strong></p><p class="calc-frase" data-r="frase"></p></div><p class="calc-nota">${T.nota}</p></form>\n<script src="/js/calculadora.js" defer></script>`;
}

function markdown(md, L = IDIOMAS.es) {
  const out = []; let lista = null, parrafo = [];
  const cierraP = () => { if (parrafo.length) { out.push(`<p>${enLinea(parrafo.join(' '))}</p>`); parrafo = []; } };
  const cierraL = () => { if (lista) { out.push(`<${lista.tipo}>${lista.items.map((i) => `<li>${enLinea(i)}</li>`).join('')}</${lista.tipo}>`); lista = null; } };
  for (const linea of md.split('\n')) {
    const l = linea.trimEnd();
    let m;
    if (!l.trim()) { cierraP(); cierraL(); continue; }
    if (l.trim() === '{{calculadora}}') { cierraP(); cierraL(); out.push(calculadora(L)); continue; }
    if ((m = l.match(/^(#{2,3})\s+(.*)/))) { cierraP(); cierraL(); const n = m[1].length; out.push(`<h${n} class="${n === 2 ? 't-m' : 't-s'}"${n === 2 ? ` id="${ancla(m[2])}"` : ''}>${enLinea(m[2])}</h${n}>`); continue; }
    if ((m = l.match(/^>\s?(.*)/))) { cierraP(); cierraL(); out.push(`<blockquote>${enLinea(m[1])}</blockquote>`); continue; }
    if ((m = l.match(/^[-*]\s+(.*)/))) { cierraP(); if (lista && lista.tipo !== 'ul') cierraL(); lista = lista || { tipo: 'ul', items: [] }; lista.items.push(m[1]); continue; }
    if ((m = l.match(/^\d+\.\s+(.*)/))) { cierraP(); if (lista && lista.tipo !== 'ol') cierraL(); lista = lista || { tipo: 'ol', items: [] }; lista.items.push(m[1]); continue; }
    cierraL(); parrafo.push(l.trim());
  }
  cierraP(); cierraL();
  return out.join('\n');
}

function lee(archivo, carpeta = FUENTES) {
  const txt = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
  const m = txt.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${archivo}: falta la cabecera ---`);
  const meta = {};
  for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  for (const k of ['titulo', 'descripcion', 'fecha']) if (!meta[k]) throw new Error(`${archivo}: falta «${k}»`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.fecha)) throw new Error(`${archivo}: la fecha debe ser AAAA-MM-DD`);
  const cuerpo = m[2].trim();
  const palabras = cuerpo.split(/\s+/).length;
  return { ...meta, slug: archivo.replace(/\.md$/, ''), cuerpo, minutos: Math.max(1, Math.round(palabras / 220)) };
}

function tituloConMano(p) {
  const t = esc(p.titulo);
  if (!p.mano) return t;
  const i = t.toLowerCase().lastIndexOf(p.mano.toLowerCase());
  if (i < 0) return t;
  return t.slice(0, i) + `<span class="mano" style="color:var(--acento)">${t.slice(i, i + p.mano.length)}</span>` + t.slice(i + p.mano.length);
}


// Portada de cada artículo. Si la cabecera trae «imagen: /img/blog/archivo.webp» se usa esa
// imagen (p. ej. generada con Midjourney). Si no, se dibuja una portada de marca en SVG:
// tres composiciones (sello, cuenta, gráfico) que se reparten según el slug.
function hash(t) { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function portadaArte(p, clase, L = IDIOMAS.es) {
  if (p.imagen) return `<img class="${clase}" src="${esc(p.imagen)}" alt="${esc(p.imagen_alt || p.titulo)}" loading="lazy" width="1200" height="630">`;
  const h = hash(p.slug), tipo = h % 3, claro = (h >> 3) % 2 === 1;
  const fondo = claro ? '#F6F5EC' : '#530F0E', tinta = claro ? '#530F0E' : '#F6F5EC', rosa = '#EEABC5';
  const palabra = esc(p.mano || p.categoria || 'Mrs. Pink');
  const tam = Math.max(90, Math.min(190, Math.round(1500 / Math.max(palabra.length, 6))));
  const mano = (x, y, color, anchor = 'middle', t = tam) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="'Cedarville Cursive',cursive" font-size="${t}" fill="${color}" stroke="${color}" stroke-width="1.2">${palabra}</text>`;
  let arte = '';
  if (tipo === 0) {
    // Sello que gira alrededor de la palabra
    arte = `<defs><path id="c-${p.slug}" d="M600,315 m-215,0 a215,215 0 1,1 430,0 a215,215 0 1,1 -430,0"/></defs>
      <circle cx="600" cy="315" r="250" fill="${rosa}"/>
      <circle cx="600" cy="315" r="178" fill="none" stroke="${'#30150E'}" stroke-opacity=".25" stroke-dasharray="2 8"/>
      <text font-family="'Plus Jakarta Sans',sans-serif" font-weight="700" font-size="22" letter-spacing="7" fill="#30150E"><textPath href="#c-${p.slug}">MRS. PINK AGENCY · ${esc((p.categoria || 'BLOG').toUpperCase())} · ${L.lema} ·</textPath></text>
      ${mano(600, 315 + Math.min(110, Math.round(340 / (palabra.length * 0.42))) * 0.25, '#530F0E', 'middle', Math.min(110, Math.round(340 / (palabra.length * 0.42))))}`;
  } else if (tipo === 1) {
    // La cuenta (ticket) inclinada
    const lineas = [0, 1, 2, 3].map((i) => `<line x1="80" y1="${190 + i * 52}" x2="440" y2="${190 + i * 52}" stroke="#30150E" stroke-opacity=".35" stroke-dasharray="3 7"/><rect x="80" y="${168 + i * 52}" width="${120 + ((h >> i) % 5) * 30}" height="10" rx="5" fill="#30150E" fill-opacity=".55"/><rect x="${380 - ((h >> (i + 2)) % 3) * 20}" y="${168 + i * 52}" width="${60 + ((h >> (i + 2)) % 3) * 20}" height="10" rx="5" fill="#530F0E"/>`).join('');
    arte = `<g transform="translate(600 60) rotate(-4 260 255)">
        <rect width="520" height="510" rx="8" fill="#F6F5EC" ${claro ? 'stroke="#30150E" stroke-opacity=".15"' : ''}/>
        <rect x="80" y="60" width="200" height="12" rx="6" fill="#30150E" fill-opacity=".4"/>
        ${lineas}
        <line x1="80" y1="420" x2="440" y2="420" stroke="#30150E" stroke-opacity=".4" stroke-dasharray="8 6"/>
        <rect x="80" y="445" width="110" height="18" rx="9" fill="#30150E"/><rect x="340" y="445" width="100" height="18" rx="9" fill="#530F0E"/>
      </g>
      <circle cx="1110" cy="110" r="70" fill="${rosa}"/>
      <text x="1110" y="123" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-weight="600" font-size="38" fill="#30150E">30′</text>
      ${mano(80, 360, claro ? '#530F0E' : rosa, 'start', Math.min(130, Math.round(480 / (palabra.length * 0.42))))}`;
  } else {
    // Gráfico de barras que sube
    const barras = [0, 1, 2, 3, 4, 5].map((i) => { const alto = 70 + i * 48 + ((h >> i) % 4) * 14; return `<rect x="${640 + i * 80}" y="${520 - alto}" width="52" height="${alto}" rx="26" fill="${i === 5 ? rosa : tinta}" fill-opacity="${i === 5 ? 1 : 0.18 + i * 0.1}"/>`; }).join('');
    arte = `<line x1="610" y1="520" x2="1120" y2="520" stroke="${tinta}" stroke-opacity=".3"/>${barras}
      <path d="M666 430 C 760 400, 840 330, 1106 150" fill="none" stroke="${rosa}" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
      ${mano(80, 360, claro ? '#530F0E' : rosa, 'start', Math.min(140, Math.round(480 / (palabra.length * 0.42))))}`;
  }
  const grano = `<filter id="g-${p.slug}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.19  0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 .35 0"/></filter>`;
  return `<svg class="${clase}" viewBox="0 0 1200 630" role="img" aria-label="${L.portadaAria}: ${esc(p.titulo)}" preserveAspectRatio="xMidYMid slice"><defs>${grano}</defs><rect width="1200" height="630" fill="${fondo}"/>${arte}<rect width="1200" height="630" filter="url(#g-${p.slug})" opacity=".5"/></svg>`;
}

// alt = { es: '/blog/…', en: '/en/blog/…' }: la misma página en cada idioma (para hreflang y el selector).
const cabecera = (titulo, descripcion, url, extra = '', L = IDIOMAS.es, alt = {}) => {
  const en = L.lang === 'en';
  const altEs = alt.es || '/blog', altEn = alt.en || '/en/blog';
  const hreflang = (alt.es && alt.en) ? `<link rel="alternate" hreflang="es" href="${DOMINIO}${alt.es}">\n<link rel="alternate" hreflang="en" href="${DOMINIO}${alt.en}">\n<link rel="alternate" hreflang="x-default" href="${DOMINIO}${alt.es}">\n` : '';
  const nav = en ? `
    <a href="/en/services">Services</a>
    <a href="/en/about">About Mrs. Pink</a>
    <a href="/en/blog" aria-current="page">Blog</a>
    <a href="/en/contact">Contact</a>
    <a href="/en/breakfast" class="solo-m">Book 15 min</a>` : `
    <a href="/servicios">Servicios</a>
    <a href="/sobre-mi">Sobre Mrs. Pink</a>
    <a href="/blog" aria-current="page">Blog</a>
    <a href="/contacto">Contacto</a>
    <a href="/el-desayuno" class="solo-m">Reserva 30 min</a>`;
  return `<!doctype html>
<html lang="${L.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${url}">
${hreflang}<meta property="og:type" content="${extra.includes('article:published_time') ? 'article' : 'website'}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Mrs. Pink Agency">
<meta property="og:locale" content="${L.locale}">
<link rel="preload" href="/fonts/cedarville-cursive.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/fuentes.css">
<link rel="stylesheet" href="/css/web.css">
<link rel="stylesheet" href="/css/blog.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${L.blogName}" href="${L.base}/blog/feed.xml">
${extra}</head>
<body>
<div class="pagina">
<div class="barra-nav">
  <header class="wrap nav">
  <a href="${en ? '/en' : '/'}" class="marca">mrs. pink agency</a>
  <nav id="menu-nav" class="nav-links hide-m" aria-label="${en ? 'Main' : 'Principal'}">${nav}
  </nav>
  <div class="nav-acciones">
    <div class="idioma" role="group" aria-label="${en ? 'Language' : 'Idioma'}"><a href="${altEs}" lang="es" hreflang="es" title="Español"${en ? '' : ' aria-current="true"'}>ES</a><a href="${altEn}" lang="en" hreflang="en" title="English"${en ? ' aria-current="true"' : ''}>EN</a></div>
    <button class="nav-toggle" aria-label="${en ? 'Open menu' : 'Abrir menú'}" aria-expanded="false" aria-controls="menu-nav"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    <a href="${en ? '/en/breakfast' : '/el-desayuno'}" class="btn btn-acento hide-m" style="min-height:44px;padding:0 20px;font-size:15px">${en ? 'Book 15 min' : 'Reserva 30 min'}</a>
  </div>
</header>
</div>
`;
};

const pie = (L = IDIOMAS.es) => L.lang === 'en' ? `
<footer class="oscuro grano" style="padding:88px 0 40px">
  <div class="wrap" style="display:flex;flex-direction:column;gap:56px">
    <div class="pie-marca">mrs. pink agency</div>
    <div class="hair-claro" style="display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;align-items:center;padding-top:28px;font-size:15px">
      <span class="mano" style="font-size:26px">Cool heads. Brands on fire.</span>
      <nav aria-label="Footer" style="display:flex;gap:24px;flex-wrap:wrap">
        <a href="/en/services">Services</a>
        <a href="/en/about">About Mrs. Pink</a>
        <a href="/en/blog">Blog</a>
        <a href="/en/contact">Contact</a>
        <a href="mailto:info@mrspinkagency.com">info@mrspinkagency.com</a>
        <a href="https://www.instagram.com/mrs.pinkagency/">Instagram</a>
        <a href="https://www.linkedin.com/company/mrs-pink-agency/">LinkedIn</a>
        <a href="/en/privacy">Privacy</a>
      </nav>
    </div>
  </div>
</footer>

</div>
<script src="/js/main.js"></script>
</body>
</html>
` : `
<footer class="oscuro grano" style="padding:88px 0 40px">
  <div class="wrap" style="display:flex;flex-direction:column;gap:56px">
    <div class="pie-marca">mrs. pink agency</div>
    <div class="hair-claro" style="display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;align-items:center;padding-top:28px;font-size:15px">
      <span class="mano" style="font-size:26px">Cabeza fría. Marcas que arden.</span>
      <nav aria-label="Pie" style="display:flex;gap:24px;flex-wrap:wrap">
        <a href="/servicios">Servicios</a>
        <a href="/sobre-mi">Sobre Mrs. Pink</a>
        <a href="/blog">Blog</a>
        <a href="/contacto">Contacto</a>
        <a href="mailto:info@mrspinkagency.com">info@mrspinkagency.com</a>
        <a href="https://www.instagram.com/mrs.pinkagency/">Instagram</a>
        <a href="https://www.linkedin.com/company/mrs-pink-agency/">LinkedIn</a>
        <a href="/privacidad">Privacidad</a>
      </nav>
    </div>
  </div>
</footer>

</div>
<script src="/js/main.js"></script>
</body>
</html>
`;

const cta = (L = IDIOMAS.es) => L.lang === 'en' ? `
<aside class="blog-cta oscuro grano">
  <p class="kicker" style="color:var(--acento)">The Breakfast</p>
  <h2 class="t-m" style="margin-top:12px">Shall we talk it over <span class="mano" style="color:var(--acento)">coffee?</span></h2>
  <p style="margin:16px 0 28px;max-width:32em">A free video call. We look at your website, your ads and your numbers, and you leave with three improvements in writing. Whether you hire us or not.</p>
  <a href="/en/breakfast" class="btn btn-acento">Book your free call</a>
</aside>` : `
<aside class="blog-cta oscuro grano">
  <p class="kicker" style="color:var(--acento)">El Desayuno</p>
  <h2 class="t-m" style="margin-top:12px">¿Lo vemos con <span class="mano" style="color:var(--acento)">café?</span></h2>
  <p style="margin:16px 0 28px;max-width:32em">30 minutos gratis por videollamada. Revisamos tu web, tus anuncios y tus datos, y te llevas tres mejoras por escrito. Nos contrates o no.</p>
  <a href="/el-desayuno" class="btn btn-acento">Reserva tus 30 minutos gratis</a>
</aside>`;

// Preguntas frecuentes: la sección «## Preguntas frecuentes» (EN: «## Frequently asked questions») del cuerpo,
// con «### pregunta» + respuesta.
function preguntas(cuerpo, L = IDIOMAS.es) {
  const m = cuerpo.match(new RegExp(`^## ${L.faq}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm'));
  if (!m) return [];
  return m[1].split(/^### /m).slice(1).map((b) => {
    const [q, ...r] = b.split('\n');
    return { q: q.trim(), a: r.join(' ').replace(/\s+/g, ' ').trim() };
  }).filter((f) => f.q && f.a);
}
const textoPlano = (t) => t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*?([^*]+)\*\*?/g, '$1');
const urlDe = (p, L) => `${L.base}/blog/${p.slug}`;
// Rutas de la misma página en los dos idiomas (si existe la traducción).
function alternas(p, L, pares) {
  if (L.lang === 'es') { const en = pares.esAEn[p.slug]; return en ? { es: `/blog/${p.slug}`, en: `/en/blog/${en}` } : { es: `/blog/${p.slug}` }; }
  return p.es && pares.esPublicados.has(p.es) ? { es: `/blog/${p.es}`, en: `/en/blog/${p.slug}` } : { en: `/en/blog/${p.slug}` };
}

function articulo(p, todos, L = IDIOMAS.es, pares) {
  const url = DOMINIO + urlDe(p, L);
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.titulo, description: p.descripcion,
    datePublished: p.fecha, dateModified: p.actualizado || p.fecha, inLanguage: L.inLanguage, mainEntityOfPage: url,
    author: { '@type': 'Person', name: 'Alba', jobTitle: L.cargo, url: DOMINIO + L.sobre, worksFor: { '@id': `${DOMINIO}/#agencia` } },
    publisher: { '@type': 'Organization', '@id': `${DOMINIO}/#agencia`, name: 'Mrs. Pink Agency', url: DOMINIO } };
  const og = p.imagen ? (fs.existsSync(path.join(RAIZ, p.imagen.replace(/\.webp$/, '.jpg'))) ? p.imagen.replace(/\.webp$/, '.jpg') : p.imagen) : '';
  if (og) ld.image = DOMINIO + og;
  if (p.resumen) ld.abstract = textoPlano(p.resumen);
  const alt = alternas(p, L, pares);
  const faqs = preguntas(p.cuerpo, L);
  const ldFaq = faqs.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: L.inLanguage, mainEntity: faqs.map((f) => ({ '@type': 'Question', name: textoPlano(f.q), acceptedAnswer: { '@type': 'Answer', text: textoPlano(f.a) } })) })}</script>\n` : '';
  const h2s = [...p.cuerpo.matchAll(/^## (.*)$/gm)].map((x) => x[1].trim());
  const indice = h2s.length >= 2 ? `<nav class="blog-indice" aria-label="${L.indice}"><p class="blog-caja-titulo">${L.indice}</p><ol>${h2s.map((h) => `<li><a href="#${ancla(h)}">${enLinea(h)}</a></li>`).join('')}</ol></nav>` : '';
  const resumen = p.resumen ? `<div class="blog-resumen"><p class="blog-caja-titulo">${L.resumen}</p><p>${enLinea(p.resumen)}</p></div>` : '';
  const extra = `<meta property="og:image" content="${DOMINIO}${og || (L.lang === 'en' ? '/img/og-en.jpg' : '/img/og-es.jpg')}">\n<meta name="twitter:card" content="summary_large_image">\n` + `<meta property="article:published_time" content="${p.fecha}">\n<script type="application/ld+json">${JSON.stringify(ld)}</script>\n` + ldFaq;
  const mas = todos.filter((o) => o.slug !== p.slug).slice(0, 3);
  return cabecera(`${p.titulo} · Mrs. Pink Agency`, p.descripcion, url, extra, L, alt) + `
<div class="oscuro grano">
  <section class="wrap" style="padding-top:72px;padding-bottom:112px">
    <p class="kicker" style="color:var(--acento)"><a href="${L.base}/blog" style="text-decoration:none">Blog</a>${p.categoria ? ' · ' + esc(p.categoria) : ''}</p>
    <h1 class="t-xl" style="max-width:900px;margin-top:20px">${tituloConMano(p)}</h1>
    <p class="small suave" style="margin-top:28px"><time datetime="${p.fecha}">${fechaLarga(p.fecha, L)}</time>${p.actualizado && p.actualizado !== p.fecha ? ` · ${L.actualizado} <time datetime="${p.actualizado}">${fechaLarga(p.actualizado, L)}</time>` : ''} · ${p.minutos} ${L.lectura} · ${L.por} <a href="${L.sobre}" style="color:inherit">${L.autora}</a></p>
  </section>
</div>

<div class="wrap blog-portada-wrap">${portadaArte(p, 'blog-portada', L)}</div>

<article class="wrap blog-texto">
${resumen}
${indice}
${markdown(p.cuerpo, L)}
${cta(L)}
</article>
${mas.length ? `
<section class="wrap" style="padding-bottom:120px">
  <h2 class="t-m">${L.sigue}</h2>
  <div class="blog-lista" style="margin-top:32px">${mas.map((o) => tarjeta(o, L)).join('')}</div>
</section>` : ''}
` + pie(L);
}

function tarjeta(p, L = IDIOMAS.es) {
  return `
    <a class="blog-tarjeta" href="${urlDe(p, L)}">
      ${portadaArte(p, 'blog-tarjeta-img', L)}
      <span class="small suave">${p.categoria ? esc(p.categoria) + ' · ' : ''}${fechaLarga(p.fecha, L)}</span>
      <span class="t-s blog-tarjeta-titulo">${esc(p.titulo)}</span>
      <span class="small">${esc(p.descripcion)}</span>
      <span class="enlace small" style="margin-top:auto">${L.leer}</span>
    </a>`;
}

const PORTADA = {
  es: { titulo: 'Blog de marketing digital, publicidad e IA · Mrs. Pink Agency', desc: 'Artículos sobre estrategia, anuncios en Meta y Google, WhatsApp con IA y automatización para marcas que quieren saber, por fin, qué funciona.',
    h1: 'Lo que funciona, contado <span class="mano" style="color:var(--acento)">claro.</span>', lead: 'Estrategia, anuncios, datos e IA para marcas que ya lo han probado casi todo. Sin jerga y sin humo.', vacio: 'Muy pronto, el primer golpe.', og: '/img/og-es.jpg' },
  en: { titulo: 'Digital marketing, advertising and AI blog · Mrs. Pink Agency', desc: 'Articles on strategy, Meta and Google ads, AI on WhatsApp and automation for brands that want to know, at last, what actually works.',
    h1: 'What works, told <span class="mano" style="color:var(--acento)">straight.</span>', lead: 'Strategy, ads, data and AI for brands that have tried almost everything. No jargon, no smoke.', vacio: 'The first heist is coming soon.', og: '/img/og-en.jpg' },
};

function portada(posts, L = IDIOMAS.es) {
  const T = PORTADA[L.lang];
  const ldBlog = { '@context': 'https://schema.org', '@type': 'Blog', name: L.blogName, url: `${DOMINIO}${L.base}/blog`, inLanguage: L.inLanguage, publisher: { '@id': `${DOMINIO}/#agencia` }, blogPost: posts.slice(0, 20).map((p) => ({ '@type': 'BlogPosting', headline: p.titulo, url: DOMINIO + urlDe(p, L), datePublished: p.fecha })) };
  const extraBlog = `<meta property="og:image" content="${DOMINIO}${T.og}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n<script type="application/ld+json">${JSON.stringify(ldBlog)}</script>\n`;
  return cabecera(T.titulo, T.desc, `${DOMINIO}${L.base}/blog`, extraBlog, L, { es: '/blog', en: '/en/blog' }) + `
<div class="oscuro grano">
  <section class="wrap" style="padding-top:88px;padding-bottom:80px">
    <p class="kicker" style="color:var(--acento)">Blog</p>
    <h1 class="t-xl" style="max-width:820px;margin-top:20px">${T.h1}</h1>
    <p class="lead" style="margin-top:24px">${T.lead}</p>
  </section>
</div>

<section class="wrap" style="padding-top:72px;padding-bottom:120px">
  ${posts.length ? `<div class="blog-lista">${posts.map((p) => tarjeta(p, L)).join('')}</div>` : `<p class="lead">${T.vacio}</p>`}
</section>
` + pie(L);
}

function feed(posts, L = IDIOMAS.es) {
  const items = posts.slice(0, 20).map((p) => `  <item><title>${esc(p.titulo)}</title><link>${DOMINIO}${urlDe(p, L)}</link><guid>${DOMINIO}${urlDe(p, L)}</guid><pubDate>${new Date(p.fecha + 'T08:00:00Z').toUTCString()}</pubDate><description>${esc(p.descripcion)}</description></item>`).join('\n');
  const desc = L.lang === 'en' ? 'Strategy, advertising and AI, without the jargon.' : 'Estrategia, publicidad e IA, sin jerga.';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n  <title>${L.blogName}</title><link>${DOMINIO}${L.base}/blog</link><description>${desc}</description><language>${L.lang === 'en' ? 'en-gb' : 'es-es'}</language>\n${items}\n</channel></rss>\n`;
}

function sitemap(posts, postsEn) {
  const paginas = [
    ['/', 'es'], ['/servicios'], ['/sobre-mi'], ['/contacto'], ['/el-desayuno'], ['/blog'],
    ['/en'], ['/en/services'], ['/en/about'], ['/en/contact'], ['/en/breakfast'], ['/en/blog'],
    ['/agencia-marketing-infoproductores'], ['/agencia-marketing-hoteles'], ['/agencia-marketing-ecommerce'], ['/agencia-marketing-clinicas'], ['/agencia-marketing-restaurantes'], ['/agencia-marketing-despachos'], ['/agencia-marketing-asesorias-fiscales'], ['/agencia-marketing-academias'],
    ['/agencia-meta-ads'], ['/agencia-meta-ads-valencia'], ['/agencia-google-ads'], ['/agencia-seo'], ['/agencia-linkedin-ads'], ['/diseno-de-landing-pages'], ['/chatbot-whatsapp-ia'], ['/automatizacion-de-marketing'], ['/funnel-de-ventas'], ['/estrategia-marketing-digital'], ['/software-gestion-clientes'], ['/diseno-desarrollo-web'],
  ];
  // Fecha de la última revisión de las páginas fijas (GEO, 23 dic 2026). Cámbiala al tocar su contenido.
  const revisadas = '2026-12-23';
  const revisadasPagina = { '/agencia-marketing-infoproductores': '2026-12-29', '/agencia-meta-ads': '2026-12-29', '/agencia-meta-ads-valencia': '2026-12-29', '/el-desayuno': '2026-12-29', '/en/breakfast': '2026-12-29' };
  const urls = paginas.map(([u]) => `  <url><loc>${DOMINIO}${u === '/' ? '/' : u}</loc><lastmod>${revisadasPagina[u] || revisadas}</lastmod></url>`)
    .concat(posts.map((p) => `  <url><loc>${DOMINIO}/blog/${p.slug}</loc><lastmod>${p.actualizado || p.fecha}</lastmod></url>`))
    .concat(postsEn.map((p) => `  <url><loc>${DOMINIO}/en/blog/${p.slug}</loc><lastmod>${p.actualizado || p.fecha}</lastmod></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

const publica = (lista) => lista.filter((p) => p.borrador !== 'true' && !p.redirige && p.fecha <= hoy).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
const todos = fs.readdirSync(FUENTES).filter((f) => f.endsWith('.md')).map((f) => lee(f));
const publicados = publica(todos);
const pendientes = todos.filter((p) => !publicados.includes(p) && !p.redirige);
const todosEn = fs.existsSync(FUENTES_EN) ? fs.readdirSync(FUENTES_EN).filter((f) => f.endsWith('.md')).map((f) => lee(f, FUENTES_EN)) : [];
const publicadosEn = publica(todosEn);
for (const p of todosEn) if (p.es && !todos.some((o) => o.slug === p.es)) throw new Error(`blog-en/${p.slug}.md: «es: ${p.es}» no existe en contenido/blog`);
const pares = { esAEn: Object.fromEntries(publicadosEn.filter((p) => p.es && publicados.some((o) => o.slug === p.es)).map((p) => [p.es, p.slug])), esPublicados: new Set(publicados.map((p) => p.slug)) };

fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });
for (const p of publicados) fs.writeFileSync(path.join(SALIDA, `${p.slug}.html`), articulo(p, publicados, IDIOMAS.es, pares));
fs.writeFileSync(path.join(SALIDA, 'index.html'), portada(publicados, IDIOMAS.es));
fs.writeFileSync(path.join(SALIDA, 'feed.xml'), feed(publicados, IDIOMAS.es));
fs.rmSync(SALIDA_EN, { recursive: true, force: true });
fs.mkdirSync(SALIDA_EN, { recursive: true });
for (const p of publicadosEn) fs.writeFileSync(path.join(SALIDA_EN, `${p.slug}.html`), articulo(p, publicadosEn, IDIOMAS.en, pares));
fs.writeFileSync(path.join(SALIDA_EN, 'index.html'), portada(publicadosEn, IDIOMAS.en));
fs.writeFileSync(path.join(SALIDA_EN, 'feed.xml'), feed(publicadosEn, IDIOMAS.en));
fs.writeFileSync(path.join(RAIZ, 'sitemap.xml'), sitemap(publicados, publicadosEn));

const sinTraducir = publicados.filter((p) => !pares.esAEn[p.slug]).map((p) => p.slug);
console.log(`Hoy: ${hoy}. Publicados: ${publicados.length} en español y ${publicadosEn.length} en inglés. Pendientes o borradores: ${pendientes.map((p) => `${p.slug} (${p.fecha}${p.borrador === 'true' ? ', borrador' : ''})`).join(', ') || 'ninguno'}. Sin traducir: ${sinTraducir.join(', ') || 'ninguno'}.`);
