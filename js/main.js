// Mrs. Pink Agency · comportamiento de la web
// 1) Formularios  2) Carrusel de proyectos (auto + arrastrar)  3) Menú móvil  4) WhatsApp

/* ---------- 0) Copias antiguas guardadas en el navegador ---------- */
// Si un móvil enseña una versión vieja de la página (anterior a nov 2026, sin /css/fuentes.css),
// la recargamos una vez saltándonos la caché para que vea la web actual.
(function () {
  if (document.querySelector('link[href$="/css/fuentes.css"]')) return;
  try { if (sessionStorage.getItem('mp-recarga')) return; sessionStorage.setItem('mp-recarga', '1'); } catch (e) {}
  var u = new URL(location.href);
  u.searchParams.set('v', Date.now());
  location.replace(u.toString());
})();

/* ---------- 1) Formularios ---------- */
// Envían a /api/lead, que manda el aviso por email (Resend).
// Los mensajes salen en el idioma de la página (<html lang="es|en">).
var IDIOMA = (document.documentElement.lang || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
var TXT_FORM = {
  es: { enviando: 'Enviando…', error: 'Ups, no se ha podido enviar. Escríbenos a info@mrspinkagency.com y lo vemos enseguida.' },
  en: { enviando: 'Sending…', error: 'Oops, that didn’t go through. Email us at info@mrspinkagency.com and we’ll sort it out right away.' },
}[IDIOMA];
document.querySelectorAll('[data-form]').forEach(function (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var btn = form.querySelector('button[type="submit"],button:not([type])');
    var txt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = TXT_FORM.enviando; }

    var payload = {};
    new FormData(form).forEach(function (v, k) { payload[k] = v; });
    payload.origen = form.getAttribute('data-form') || 'web';
    payload.idioma = IDIOMA;

    fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (r) {
      if (!r.ok) throw new Error('bad');
      // Evento para Google Tag Manager (sin datos personales)
      (window.dataLayer = window.dataLayer || []).push({ event: 'formulario_enviado', formulario: payload.origen });
      var wrap = form.closest('[data-form-wrap]');
      var ok = wrap && wrap.parentElement.querySelector('[data-form-ok]');
      if (wrap) wrap.hidden = true;
      if (ok) { ok.hidden = false; ok.setAttribute('tabindex', '-1'); ok.focus(); }
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = txt; }
      alert(TXT_FORM.error);
    });
  });
});

/* ---------- 2) Carrusel: avanza solo y se puede arrastrar ---------- */
// La pista tiene el contenido duplicado (2 copias); hacemos bucle infinito
// moviéndola con transform y saltando medio ancho. Usamos una posición con
// decimales (no scrollLeft): en móvil scrollLeft se redondea y +0,6 px por
// frame se quedaba en 0, así que no avanzaba. Con ratón se para al pasar por
// encima; en táctil solo se para mientras arrastras.
var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.carrusel').forEach(function (carrusel) {
  var pista = carrusel.querySelector('.carrusel-pista');
  if (!pista) return;

  var pos = 0, hover = false, arrastrando = false, startX = 0, startPos = 0, movido = false, capturado = false;
  var velocidad = 36; // px por segundo
  var antes = 0;

  function medio() { return pista.scrollWidth / 2; }
  function pinta() {
    var m = medio();
    if (m > 0) { pos = pos % m; if (pos < 0) pos += m; }
    pista.style.transform = 'translate3d(' + (-pos) + 'px,0,0)';
  }

  function tick(t) {
    var dt = antes ? Math.min(t - antes, 100) : 0;
    antes = t;
    if (!sinMovimiento && !hover && !arrastrando) { pos += velocidad * dt / 1000; pinta(); }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  carrusel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
  carrusel.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });

  carrusel.addEventListener('pointerdown', function (e) {
    arrastrando = true; movido = false; capturado = false;
    startX = e.clientX; startPos = pos;
    // Aún no capturamos: así un clic limpio sobre un nombre abre su enlace.
  });
  carrusel.addEventListener('pointermove', function (e) {
    if (!arrastrando) return;
    var dx = e.clientX - startX;
    if (Math.abs(dx) > 3) {
      movido = true;
      if (!capturado) {
        try { carrusel.setPointerCapture(e.pointerId); } catch (_) {}
        capturado = true;
        carrusel.classList.add('arrastrando');
      }
    }
    if (movido) { pos = startPos - dx; pinta(); }
  });
  function fin(e) {
    if (!arrastrando) return;
    arrastrando = false;
    carrusel.classList.remove('arrastrando');
    if (capturado) { try { carrusel.releasePointerCapture(e.pointerId); } catch (_) {} }
  }
  carrusel.addEventListener('pointerup', fin);
  carrusel.addEventListener('pointercancel', fin);
  // Evita que el arrastre dispare clics/selección de los nombres
  carrusel.addEventListener('click', function (e) { if (movido) { e.preventDefault(); } }, true);
  carrusel.addEventListener('dragstart', function (e) { e.preventDefault(); });
});

/* ---------- 3) Menú móvil ---------- */
document.querySelectorAll('.nav-toggle').forEach(function (toggle) {
  var menu = document.getElementById(toggle.getAttribute('aria-controls'));
  if (!menu) return;
  function cerrar() { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', function () {
    var abierto = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) cerrar();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
});

/* ---------- 4) WhatsApp: botón flotante con popup ---------- */
// Botón fijo abajo a la derecha en todas las páginas. Al pulsarlo (o solo,
// una vez por visita a los 12 s) se abre una tarjeta que lleva a WhatsApp
// (+34 641 20 70 50) con un mensaje ya escrito. Estilos incluidos aquí para
// que funcione igual en la web y en las landings.
(function () {
  var TEL = '34641207050';
  var T = {
    es: { abrir: 'Escríbenos por WhatsApp', cerrar: 'Cerrar', titulo: '¿Hablamos?',
          texto: 'Cuéntanos qué tienes entre manos y te contestamos por WhatsApp.',
          boton: 'Abrir WhatsApp', msg: 'Hola, Mrs. Pink Agency. Vengo de vuestra web y me gustaría hablar con vosotras.' },
    en: { abrir: 'Message us on WhatsApp', cerrar: 'Close', titulo: 'Fancy a chat?',
          texto: 'Tell us what you’re working on and we’ll reply on WhatsApp.',
          boton: 'Open WhatsApp', msg: 'Hi Mrs. Pink Agency, I found you on your website and I’d like to talk.' }
  }[IDIOMA];
  var url = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(T.msg);
  var icono = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" fill="currentColor"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.2-3.8 1.2 1.2-3.7-.3-.4a10.4 10.4 0 0 1-1.7-5.8C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

  var css = document.createElement('style');
  css.textContent =
    '.wa{position:fixed;right:20px;bottom:20px;z-index:900;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#30150E}' +
    '.wa-btn{width:60px;height:60px;border-radius:999px;border:0;cursor:pointer;background:#530F0E;color:#EEABC5;border:2px solid #EEABC5;display:grid;place-items:center;box-shadow:0 8px 24px rgba(48,21,14,.28);transition:transform .2s}' +
    '.wa-btn{position:relative;box-shadow:0 8px 24px rgba(48,21,14,.28),0 0 22px 4px rgba(238,171,197,.55)}' +
    '.wa-btn::before,.wa-btn::after{content:"";position:absolute;inset:-2px;border-radius:999px;border:2px solid #EEABC5;opacity:0;pointer-events:none;animation:wa-onda 2.6s ease-out infinite}' +
    '.wa-btn::after{animation-delay:1.3s}' +
    '.wa-btn svg{animation:wa-latido 2.6s ease-in-out infinite}' +
    '@keyframes wa-onda{0%{transform:scale(1);opacity:.75}100%{transform:scale(1.75);opacity:0}}' +
    '@keyframes wa-latido{0%,100%{transform:scale(1)}12%{transform:scale(1.14)}24%{transform:scale(1)}}' +
    '.wa.tocado .wa-btn::before,.wa.tocado .wa-btn::after,.wa.tocado .wa-btn svg{animation:none}' +
    '.wa-btn:hover{transform:scale(1.06)}' +
    '.wa-btn:focus-visible,.wa-cerrar:focus-visible,.wa-ir:focus-visible{outline:2px solid #EEABC5;outline-offset:3px}' +
    '.wa-card{position:absolute;right:0;bottom:76px;width:min(300px,calc(100vw - 40px));background:#F6F5EC;border-radius:24px;padding:22px 22px 20px;box-shadow:0 16px 40px rgba(48,21,14,.25);opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .2s,transform .2s}' +
    '.wa.abierto .wa-card{opacity:1;transform:none;pointer-events:auto}' +
    '.wa-card h2{margin:0 0 6px;font-size:20px;font-weight:600;letter-spacing:-0.02em;color:#530F0E}' +
    '.wa-card p{margin:0 0 16px;font-size:15px;line-height:1.45}' +
    '.wa-ir{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:999px;background:#EEABC5;color:#30150E;font-weight:600;font-size:15px;text-decoration:none}' +
    '.wa-ir:hover{background:#530F0E;color:#F6F5EC}' +
    '.wa-cerrar{position:absolute;top:10px;right:12px;width:32px;height:32px;border:0;background:none;cursor:pointer;font-size:22px;line-height:1;color:#30150E;opacity:.6;border-radius:999px}' +
    '.wa-cerrar:hover{opacity:1}' +
    '@media (max-width:600px){.wa{right:16px;bottom:16px}.wa-btn{width:56px;height:56px}.wa-card{bottom:70px}}' +
    '@media (prefers-reduced-motion:reduce){.wa-btn,.wa-card{transition:none}.wa-btn::before,.wa-btn::after,.wa-btn svg{animation:none}}';
  document.head.appendChild(css);

  var wa = document.createElement('div');
  wa.className = 'wa';
  wa.innerHTML =
    '<div class="wa-card" id="wa-card" role="dialog" aria-labelledby="wa-titulo" aria-hidden="true">' +
      '<button class="wa-cerrar" type="button" aria-label="' + T.cerrar + '">×</button>' +
      '<h2 id="wa-titulo">' + T.titulo + '</h2><p>' + T.texto + '</p>' +
      '<a class="wa-ir" href="' + url + '" target="_blank" rel="noopener" tabindex="-1">' + T.boton + '</a>' +
    '</div>' +
    '<button class="wa-btn" type="button" aria-label="' + T.abrir + '" aria-controls="wa-card" aria-expanded="false">' + icono + '</button>';
  document.body.appendChild(wa);

  var btn = wa.querySelector('.wa-btn'), card = wa.querySelector('.wa-card'), ir = wa.querySelector('.wa-ir');
  function pon(abierto) {
    wa.classList.toggle('abierto', abierto);
    btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    card.setAttribute('aria-hidden', abierto ? 'false' : 'true');
    ir.tabIndex = abierto ? 0 : -1;
    wa.querySelector('.wa-cerrar').tabIndex = abierto ? 0 : -1;
    try { sessionStorage.setItem('wa-visto', '1'); } catch (_) {}
  }
  wa.querySelector('.wa-cerrar').tabIndex = -1;
  // Las ondas rosas laten hasta que la persona pulsa el botón.
  btn.addEventListener('click', function () { wa.classList.add('tocado'); pon(!wa.classList.contains('abierto')); });
  wa.querySelector('.wa-cerrar').addEventListener('click', function () { pon(false); btn.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wa.classList.contains('abierto')) pon(false); });

  // Cualquier enlace a WhatsApp de la página (el del popup y los que van en el texto).
  document.addEventListener('click', function (e) { if (e.target.closest('a[href^="https://wa.me/"]')) (window.dataLayer = window.dataLayer || []).push({ event: 'clic_whatsapp' }); });

  // Se abre solo una vez por visita, a los 12 segundos.
  var visto = false;
  try { visto = sessionStorage.getItem('wa-visto') === '1'; } catch (_) {}
  if (!visto) setTimeout(function () { if (!wa.classList.contains('abierto')) pon(true); }, 12000);
})();

/* ---------- 5) Google Tag Manager + banner de cookies ---------- */
// GTM-P6TJQM9D se carga en todas las páginas con el modo de consentimiento de
// Google: hasta que el visitante pulsa «Aceptar», analítica y anuncios quedan
// en «denied» y no se guardan cookies (LSSI). La elección se guarda en
// localStorage ('mp-cookies' = 'si' | 'no'). Junto al enlace de Privacidad del
// pie se añade «Cookies» para cambiar de opinión. Estilos incluidos aquí.
(function () {
  var GTM_ID = 'GTM-P6TJQM9D';
  var CLAVE = 'mp-cookies';
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  var elegido = null;
  try { elegido = localStorage.getItem(CLAVE); } catch (_) {}
  var si = elegido === 'si';
  function estado(ok) {
    var v = ok ? 'granted' : 'denied';
    return { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
  }
  var inicial = estado(si);
  inicial.functionality_storage = 'granted';
  inicial.security_storage = 'granted';
  if (!elegido) inicial.wait_for_update = 500;
  gtag('consent', 'default', inicial);
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);
  gtag('js', new Date());

  // Snippet oficial de GTM (equivalente al del <head>).
  dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
  document.head.appendChild(s);

  var T = {
    es: { texto: 'Usamos cookies para medir qué funciona en la web y en los anuncios. Solo si nos dices que sí.',
          mas: 'Más información', si: 'Aceptar', no: 'Rechazar', cookies: 'Cookies', priv: '/privacidad' },
    en: { texto: 'We use cookies to see what works on the site and in our ads. Only if you say yes.',
          mas: 'More info', si: 'Accept', no: 'Reject', cookies: 'Cookies', priv: '/en/privacy' }
  }[IDIOMA];

  var css = document.createElement('style');
  css.textContent =
    '.ck{position:fixed;left:20px;bottom:20px;z-index:950;width:min(380px,calc(100vw - 40px));background:#F6F5EC;color:#30150E;border:2px solid #530F0E;border-radius:24px;padding:20px 22px;box-shadow:0 16px 40px rgba(48,21,14,.25);font-family:"Plus Jakarta Sans",system-ui,sans-serif}' +
    '.ck p{margin:0 0 14px;font-size:15px;line-height:1.45}' +
    '.ck p a{color:#530F0E;text-decoration:underline}' +
    '.ck-bt{display:flex;gap:10px}' +
    '.ck-bt button{flex:1;min-height:46px;border-radius:999px;font:600 15px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer;border:2px solid #530F0E}' +
    '.ck-si{background:#EEABC5;color:#30150E;border-color:#EEABC5!important}' +
    '.ck-si:hover{background:#530F0E;color:#F6F5EC;border-color:#530F0E!important}' +
    '.ck-no{background:transparent;color:#530F0E}' +
    '.ck-no:hover{background:#530F0E;color:#F6F5EC}' +
    '.ck button:focus-visible,.ck a:focus-visible{outline:2px solid #EEABC5;outline-offset:3px}' +
    '.ck-pie{background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;text-decoration:inherit;opacity:inherit}' +
    '@media (max-width:600px){.ck{left:16px;right:16px;bottom:88px;width:auto}}';
  document.head.appendChild(css);

  var caja = null;
  function guardar(ok) {
    try { localStorage.setItem(CLAVE, ok ? 'si' : 'no'); } catch (_) {}
    gtag('consent', 'update', estado(ok));
    dataLayer.push({ event: ok ? 'consentimiento_aceptado' : 'consentimiento_rechazado' });
    if (caja) { caja.remove(); caja = null; }
  }
  function mostrar() {
    if (caja) return;
    caja = document.createElement('div');
    caja.className = 'ck';
    caja.setAttribute('role', 'region');
    caja.setAttribute('aria-label', T.cookies);
    caja.innerHTML = '<p>' + T.texto + ' <a href="' + T.priv + '">' + T.mas + '</a></p>' +
      '<div class="ck-bt"><button type="button" class="ck-no">' + T.no + '</button>' +
      '<button type="button" class="ck-si">' + T.si + '</button></div>';
    caja.querySelector('.ck-si').addEventListener('click', function () { guardar(true); });
    caja.querySelector('.ck-no').addEventListener('click', function () { guardar(false); });
    document.body.appendChild(caja);
  }
  if (!elegido) mostrar();

  // Enlace «Cookies» junto a Privacidad en el pie, para volver a elegir.
  document.querySelectorAll('footer a[href="' + T.priv + '"], footer a[href="' + T.priv + '.html"]').forEach(function (a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = (a.className ? a.className + ' ' : '') + 'ck-pie';
    b.textContent = T.cookies;
    b.addEventListener('click', mostrar);
    a.insertAdjacentElement('afterend', b);
  });
})();
