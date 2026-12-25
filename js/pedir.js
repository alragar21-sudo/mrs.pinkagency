// Landings de anuncios «pedir información» y «pedir presupuesto».
// Formulario por pasos: el paso 1 son los datos y se envían en el momento (aunque luego se vaya,
// el lead ya está). Después, una pregunta por pantalla, y al terminar se envían las respuestas;
// el software de gestión las suma al mismo contacto por su email.
// También: aviso para quien llega del formulario de Meta (?gracias=1), botón fijo en móvil y píxel.
(function () {
  var pagina = document.querySelector('.pd');
  var form = document.querySelector('[data-pasos]');
  var wrap = document.querySelector('[data-form-wrap]');
  var ok = document.querySelector('[data-form-ok]');
  if (!pagina || !form || !wrap || !ok) return;

  var tipo = form.getAttribute('data-pasos');
  var en = (document.documentElement.lang || 'es').slice(0, 2) === 'en';
  var pixel = !form.hasAttribute('data-sin-pixel');
  var tarjeta = wrap.parentElement;
  var pasos = Array.prototype.slice.call(form.querySelectorAll('[data-paso]'));
  var total = pasos.length, actual = 1, enviando = false;
  var respuestas = {};
  var error = wrap.querySelector('[data-error]');
  // De qué anuncio viene: los anuncios de Meta llevan utm_campaign, utm_term (conjunto) y utm_content (anuncio).
  // Se guardan en la sesión para no perderlos si navega por la página antes de enviar.
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var utm = {};
  try {
    var q = new URLSearchParams(location.search);
    var guardado = JSON.parse(sessionStorage.getItem('mp_utm') || '{}');
    UTM.forEach(function (k) { var v = q.get(k) || guardado[k]; if (v) utm[k] = String(v).slice(0, 200); });
    if (Object.keys(utm).length) sessionStorage.setItem('mp_utm', JSON.stringify(utm));
  } catch (e) { /* sin sessionStorage */ }

  function ir(n) {
    actual = n;
    pasos.forEach(function (p, i) { p.hidden = i !== n - 1; });
    wrap.querySelectorAll('[data-solo-datos]').forEach(function (e) { e.hidden = n !== 1; });
    wrap.querySelector('[data-solo-preguntas]').hidden = n !== 2;
    wrap.querySelector('[data-paso-txt]').textContent = (en ? 'Step ' : 'Paso ') + n + (en ? ' of ' : ' de ') + total;
    wrap.querySelector('[data-paso-barra]').style.width = Math.round(n / total * 100) + '%';
    error.hidden = true;
    var foco = pasos[n - 1].querySelector('.dp-opcion[aria-pressed="true"], .dp-opcion, input');
    if (foco) foco.focus({ preventScroll: true });
    var r = tarjeta.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.5) tarjeta.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function enviar(origen, resultado, boton, despues) {
    if (enviando) return;
    enviando = true;
    error.hidden = true;
    var texto = boton.textContent;
    boton.disabled = true; boton.textContent = en ? 'Sending…' : 'Enviando…';
    var datos = {};
    new FormData(form).forEach(function (v, k) { datos[k] = v; });
    Object.keys(respuestas).forEach(function (k) { datos[k] = respuestas[k].join(' · '); });
    datos.origen = origen; datos.resultado = resultado; datos.idioma = en ? 'en' : 'es';
    datos.fuente = form.getAttribute('data-fuente');
    Object.keys(utm).forEach(function (k) { datos[k] = utm[k]; });
    fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
      .then(function (r) { if (!r.ok) throw new Error('envio'); return true; })
      .catch(function () { return false; })
      .then(function (bien) {
        enviando = false; boton.disabled = false; boton.textContent = texto;
        if (bien) { despues(); return; }
        error.textContent = en ? 'Oops, it didn’t go through. Try again or email us at info@mrspinkagency.com.' : 'Ups, no se ha podido enviar. Prueba otra vez o escríbenos a info@mrspinkagency.com.';
        error.hidden = false;
      });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var campos = pasos[actual - 1].querySelectorAll('input, textarea');
    for (var i = 0; i < campos.length; i++) if (!campos[i].reportValidity()) return;
    var boton = pasos[actual - 1].querySelector('button[type="submit"]');
    if (!boton) return;
    if (actual === 1) {
      enviar(tipo, 'Ha dejado sus datos, aún no ha respondido las preguntas', boton, function () {
        if (window.fbq) fbq('track', 'Lead', { content_name: tipo });
        var nombre = form.elements.nombre.value.trim().split(/\s+/)[0];
        wrap.querySelector('[data-nombre]').textContent = nombre ? ', ' + nombre : '';
        ir(2);
      });
    } else {
      enviar(tipo + '-respuestas', 'Ha respondido todas las preguntas', boton, function () {
        wrap.hidden = true; ok.hidden = false;
        pagina.classList.add('ya-enviado');
        ok.setAttribute('tabindex', '-1'); ok.focus({ preventScroll: true });
        tarjeta.scrollIntoView({ block: 'center' });
      });
    }
  });

  form.querySelectorAll('.dp-opcion').forEach(function (b) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      var paso = b.closest('[data-paso]'), n = pasos.indexOf(paso) + 1;
      var varias = b.hasAttribute('data-multi');
      if (varias) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      else paso.querySelectorAll('.dp-opcion').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var marcadas = Array.prototype.slice.call(paso.querySelectorAll('.dp-opcion[aria-pressed="true"]'));
      respuestas[b.getAttribute('data-set')] = marcadas.map(function (x) { return x.getAttribute('data-valor'); });
      if (varias) paso.querySelector('[data-seguir]').disabled = !marcadas.length;
      else setTimeout(function () { if (actual === n) ir(n + 1); }, 220);
    });
  });
  form.querySelectorAll('[data-seguir]').forEach(function (b) { b.addEventListener('click', function () { ir(actual + 1); }); });
  form.querySelectorAll('[data-atras]').forEach(function (b) { b.addEventListener('click', function () { ir(actual - 1); }); });

  // Vienen del formulario instantáneo de Meta: ya tenemos sus datos.
  var yaRecibido = document.querySelector('[data-ya-recibido]');
  if (yaRecibido && new URLSearchParams(location.search).has('gracias')) {
    wrap.hidden = true;
    yaRecibido.hidden = false;
    pagina.classList.add('ya-enviado');
  }

  // Botón fijo en móvil: se esconde con el formulario o el pie a la vista.
  var fijo = document.querySelector('[data-fijo]');
  if (fijo && 'IntersectionObserver' in window) {
    var visibles = new Set();
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target); });
      fijo.classList.toggle('oculto', visibles.size > 0);
    });
    [document.getElementById('inicio'), document.querySelector('footer')].forEach(function (el) { if (el) io.observe(el); });
  }

  // Píxel de Meta: PageView al cargar y Lead al dejar los datos (paso 1).
  // Respeta el banner de cookies de main.js: no manda nada hasta que se pulsa «Aceptar».
  if (!pixel) return;
  var acepta = false;
  try { acepta = localStorage.getItem('mp-cookies') === 'si'; } catch (e) {}
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  if (!acepta) fbq('consent', 'revoke');
  fbq('init', '2666990807054994');
  fbq('track', 'PageView');
  document.addEventListener('click', function (e) {
    if (e.target.closest('.ck-si')) fbq('consent', 'grant');
    else if (e.target.closest('.ck-no')) fbq('consent', 'revoke');
  }, true);
})();
