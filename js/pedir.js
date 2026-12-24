// Landings de anuncios «pedir información» y «pedir presupuesto».
// El envío lo hace main.js (data-form → /api/lead). Aquí: servicios marcados, aviso para quien
// llega del formulario de Meta (?gracias=1), botón fijo en móvil y píxel de Meta.
(function () {
  var pagina = document.querySelector('.pd');
  var form = document.querySelector('[data-form]');
  var wrap = document.querySelector('[data-form-wrap]');
  var ok = document.querySelector('[data-form-ok]');
  if (!pagina || !form || !wrap || !ok) return;

  // Servicios marcados → un solo campo de texto, que es lo que esperan el email y el software de gestión.
  var servicio = form.querySelector('input[name="servicio"]');
  form.addEventListener('change', function () {
    servicio.value = Array.prototype.map.call(form.querySelectorAll('[data-multi="servicio"]:checked'), function (c) { return c.value; }).join(' · ');
  });

  // Vienen del formulario instantáneo de Meta: ya tenemos sus datos.
  if (new URLSearchParams(location.search).has('gracias')) {
    wrap.hidden = true;
    document.querySelector('[data-ya-recibido]').hidden = false;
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

  // Píxel de Meta: PageView al cargar y Lead cuando el envío ha ido bien.
  // Respeta el banner de cookies de main.js: no manda nada hasta que se pulsa «Aceptar».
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

  new MutationObserver(function (m, obs) {
    if (ok.hidden) return;
    obs.disconnect();
    pagina.classList.add('ya-enviado');
    ok.scrollIntoView({ block: 'center' });
    fbq('track', 'Lead', { content_name: form.getAttribute('data-form') });
  }).observe(ok, { attributes: true, attributeFilter: ['hidden'] });
})();
