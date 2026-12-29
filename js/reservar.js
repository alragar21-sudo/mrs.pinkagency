// Mrs. Pink Agency · reserva de El Desayuno (formulario -> calendario -> confirmación)
// Los textos salen en el idioma de la página (<html lang="es|en">).
(function () {
  var form = document.querySelector('[data-booking]');
  if (!form) return;
  var root = form.closest('[data-booking-root]');
  var wrap = root.querySelector('[data-booking-wrap]');
  var cal = root.querySelector('[data-booking-cal]');
  var okBox = root.querySelector('[data-booking-ok]');
  var slotsBox = root.querySelector('[data-booking-slots]');
  var backBtn = root.querySelector('[data-booking-back]');
  var cuandoEl = root.querySelector('[data-booking-cuando]');
  var meetEl = root.querySelector('[data-booking-meet]');
  var datos = {};
  var elegido = null;

  var IDIOMA = (document.documentElement.lang || 'es').slice(0, 2) === 'en' ? 'en' : 'es';
  // Duración de la llamada: 15 min por defecto; la página puede pedir 30 con data-duracion="30"
  var DURACION = root.getAttribute('data-duracion') === '30' ? '30' : '';
  var PERFIL = root.getAttribute('data-perfil') || '';
  var avisado = false;
  var MAIL = '<a href="mailto:info@mrspinkagency.com" style="color:var(--acento)">info@mrspinkagency.com</a>';
  var T = {
    es: {
      cargando: 'Cargando horarios…',
      sinHuecos: 'Ahora mismo no hay huecos en los próximos días. Escríbenos a ' + MAIL + ' y lo cuadramos.',
      errorCarga: 'No hemos podido cargar los horarios. Inténtalo en un momento o escríbenos a ' + MAIL + '.',
      enviandoDatos: 'Enviando tus datos…',
      gracias: '¡Gracias! Hemos recibido tus datos. Te escribimos en menos de 24 h con el enlace para elegir día. Y sí, la propina corre de nuestra cuenta.',
      errorEnvio: 'No hemos podido enviar tus datos. Escríbenos a ' + MAIL + '.',
      confirmar: 'Confirmar reserva',
      reservando: 'Reservando…',
      errorReserva: 'No se ha podido reservar. Inténtalo de nuevo.',
      meet: 'Guardar en mi calendario',
      evento: 'El Desayuno con Mrs. Pink Agency',
      enlace: 'Enlace de Google Meet: ',
      a: ' · ',
    },
    en: {
      cargando: 'Loading times…',
      sinHuecos: 'There are no free slots in the next few days. Email us at ' + MAIL + ' and we’ll find a time.',
      errorCarga: 'We couldn’t load the available times. Try again in a moment or email us at ' + MAIL + '.',
      enviandoDatos: 'Sending your details…',
      gracias: 'Thank you! We’ve got your details. We’ll write to you within 24 hours with a link to pick a day. And yes, the tip’s on us.',
      errorEnvio: 'We couldn’t send your details. Email us at ' + MAIL + '.',
      confirmar: 'Confirm booking',
      reservando: 'Booking…',
      errorReserva: 'We couldn’t make the booking. Please try again.',
      meet: 'Save to my calendar',
      evento: 'The Breakfast with Mrs. Pink Agency',
      enlace: 'Google Meet link: ',
      a: ' at ',
    },
  }[IDIOMA];

  function show(el) { el.hidden = false; }
  function hide(el) { el.hidden = true; }
  // Enlace para añadir la llamada a Google Calendar (con el Meet en el lugar y la descripción)
  function enlaceCalendario(iso, meet) {
    var f = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var ini = new Date(iso), fin = new Date(ini.getTime() + (DURACION === '30' ? 30 : 15) * 60000);
    var q = { action: 'TEMPLATE', text: T.evento, dates: f(ini) + '/' + f(fin), details: meet ? T.enlace + meet : '', location: meet || '' };
    return 'https://calendar.google.com/calendar/render?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
  }
  function escapeAttr(s) { return String(s).replace(/"/g, '&quot;'); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    datos = {};
    new FormData(form).forEach(function (v, k) { datos[k] = v; });
    datos.idioma = IDIOMA;
    if (DURACION) datos.duracion = DURACION;
    // Landings de anuncios: avisamos en cuanto deja sus datos, por si luego no elige hora.
    if (PERFIL === 'publi' && !avisado) {
      avisado = true;
      try { fetch('/api/lead', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, datos, { origen: 'sin-hora' })) }); } catch (err) {}
    }
    hide(wrap); show(cal); elegido = null;
    cargarHuecos();
  });

  if (backBtn) backBtn.addEventListener('click', function () { show(wrap); hide(cal); });

  function cargarHuecos() {
    slotsBox.innerHTML = '<p class="cal-cargando">' + T.cargando + '</p>';
    fetch('/api/slots?lang=' + IDIOMA + (DURACION ? '&dur=' + DURACION : '') + (PERFIL ? '&perfil=' + PERFIL : ''))
      .then(function (r) {
        if (r.status === 503) { return r.json().then(function () { throw { noConfig: true }; }); }
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(function (d) {
        if (!d.days || !d.days.length) {
          slotsBox.innerHTML = '<p class="cal-cargando">' + T.sinHuecos + '</p>';
          return;
        }
        render(d.days);
      })
      .catch(function (err) {
        if (err && err.noConfig) { respaldoEmail(); return; }
        slotsBox.innerHTML = '<p class="cal-cargando">' + T.errorCarga + '</p>';
      });
  }

  // Respaldo mientras las reservas online no están activas: enviamos los datos por email.
  function respaldoEmail() {
    slotsBox.innerHTML = '<p class="cal-cargando">' + T.enviandoDatos + '</p>';
    var payload = Object.assign({}, datos, { origen: 'reserva' });
    fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function () {
        if (backBtn) backBtn.style.display = 'none';
        slotsBox.innerHTML = '<p style="margin:4px 0;font-size:17px;line-height:1.6">' + T.gracias + '</p>';
      })
      .catch(function () {
        slotsBox.innerHTML = '<p class="cal-cargando">' + T.errorEnvio + '</p>';
      });
  }

  // Vista de calendario (landings de anuncios): primero el día en un mes, luego las horas de ese día.
  function renderCalendario(days) {
    var porFecha = {};
    days.forEach(function (d) { porFecha[d.fecha] = d; });
    var meses = IDIOMA === 'en' ? ['January','February','March','April','May','June','July','August','September','October','November','December'] : ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    var sem = IDIOMA === 'en' ? ['Mo','Tu','We','Th','Fr','Sa','Su'] : ['L','M','X','J','V','S','D'];
    var primero = days[0].fecha.split('-'), ultimo = days[days.length - 1].fecha.split('-');
    var y = +primero[0], m = +primero[1];
    var finY = +ultimo[0], finM = +ultimo[1];
    var diaSel = null;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function pintar() {
      var hoy = new Date();
      var html = '<div class="calv"><div class="calv-cab">' +
        '<button type="button" class="calv-nav" data-prev aria-label="' + (IDIOMA === 'en' ? 'Previous month' : 'Mes anterior') + '"' + ((y === +primero[0] && m === +primero[1]) ? ' disabled' : '') + '>‹</button>' +
        '<p class="calv-mes">' + meses[m - 1] + ' ' + y + '</p>' +
        '<button type="button" class="calv-nav" data-next aria-label="' + (IDIOMA === 'en' ? 'Next month' : 'Mes siguiente') + '"' + ((y === finY && m === finM) ? ' disabled' : '') + '>›</button></div>' +
        '<div class="calv-rejilla" role="grid">';
      sem.forEach(function (d) { html += '<span class="calv-sem">' + d + '</span>'; });
      var inicio = (new Date(y, m - 1, 1).getDay() + 6) % 7;
      var total = new Date(y, m, 0).getDate();
      for (var i = 0; i < inicio; i++) html += '<span></span>';
      for (var d = 1; d <= total; d++) {
        var key = y + '-' + pad(m) + '-' + pad(d);
        var ok = !!porFecha[key];
        html += '<button type="button" class="calv-dia' + (ok ? ' libre' : '') + (key === diaSel ? ' sel' : '') + '" data-fecha="' + key + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + (key === diaSel) + '">' + d + '</button>';
      }
      html += '</div></div><div class="calv-horas" data-horas></div>' +
        '<div class="cal-acciones"><button type="button" class="btn btn-acento" data-confirm disabled>' + T.confirmar + '</button></div>';
      slotsBox.innerHTML = html;
      var confirmBtn = slotsBox.querySelector('[data-confirm]');
      confirmBtn.addEventListener('click', function () { reservar(confirmBtn); });
      var prev = slotsBox.querySelector('[data-prev]'), next = slotsBox.querySelector('[data-next]');
      prev.addEventListener('click', function () { m--; if (m < 1) { m = 12; y--; } pintar(); });
      next.addEventListener('click', function () { m++; if (m > 12) { m = 1; y++; } pintar(); });
      slotsBox.querySelectorAll('.calv-dia.libre').forEach(function (b) {
        b.addEventListener('click', function () { diaSel = b.getAttribute('data-fecha'); elegido = null; pintar(); });
      });
      if (diaSel && porFecha[diaSel]) {
        var day = porFecha[diaSel];
        var h = '<h4>' + day.label + '</h4><div class="cal-slots">';
        day.slots.forEach(function (s) { h += '<button type="button" class="cal-slot" data-iso="' + s.iso + '" data-dia="' + escapeAttr(day.label) + '" data-hora="' + s.label + '" aria-pressed="false">' + s.label + '</button>'; });
        h += '</div>';
        var cont = slotsBox.querySelector('[data-horas]');
        cont.innerHTML = h;
        cont.querySelectorAll('.cal-slot').forEach(function (b) {
          b.addEventListener('click', function () {
            cont.querySelectorAll('.cal-slot').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
            b.setAttribute('aria-pressed', 'true');
            elegido = { iso: b.getAttribute('data-iso'), hora: b.getAttribute('data-hora'), dia: b.getAttribute('data-dia') };
            confirmBtn.disabled = false;
          });
        });
      } else {
        slotsBox.querySelector('[data-horas]').innerHTML = '<p class="calv-pista">' + (IDIOMA === 'en' ? 'Pick a day to see the times.' : 'Elige un día para ver las horas libres.') + '</p>';
      }
    }
    pintar();
  }

  function render(days) {
    if (PERFIL === 'publi') { renderCalendario(days); return; }
    var html = '';
    days.forEach(function (day) {
      html += '<div class="cal-dia"><h4>' + day.label + '</h4><div class="cal-slots">';
      day.slots.forEach(function (s) {
        html += '<button type="button" class="cal-slot" data-iso="' + s.iso + '" data-dia="' + escapeAttr(day.label) + '" data-hora="' + s.label + '" aria-pressed="false">' + s.label + '</button>';
      });
      html += '</div></div>';
    });
    html += '<div class="cal-acciones"><button type="button" class="btn btn-acento" data-confirm disabled>' + T.confirmar + '</button></div>';
    slotsBox.innerHTML = html;

    var confirmBtn = slotsBox.querySelector('[data-confirm]');
    slotsBox.querySelectorAll('.cal-slot').forEach(function (b) {
      b.addEventListener('click', function () {
        slotsBox.querySelectorAll('.cal-slot').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        elegido = { iso: b.getAttribute('data-iso'), hora: b.getAttribute('data-hora'), dia: b.getAttribute('data-dia') };
        confirmBtn.disabled = false;
      });
    });
    confirmBtn.addEventListener('click', function () { reservar(confirmBtn); });
  }

  function reservar(btn) {
    if (!elegido) return;
    var txt = btn.textContent;
    btn.disabled = true; btn.textContent = T.reservando;
    var payload = Object.assign({}, datos, { start: elegido.iso });
    fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          btn.disabled = false; btn.textContent = txt;
          var msg = (res.j && res.j.error) || T.errorReserva;
          alert(msg);
          // 409 = el hueco ya no vale (ocupado, fuera de plazo…): recargamos los horarios
          if (res.status === 409) cargarHuecos();
          return;
        }
        // Evento para Google Tag Manager (sin datos personales)
        (window.dataLayer = window.dataLayer || []).push({ event: 'reserva_desayuno' });
        cuandoEl.textContent = res.j.cuando || (elegido.dia + T.a + elegido.hora);
        meetEl.innerHTML = '<a href="' + escapeAttr(enlaceCalendario(elegido.iso, res.j.meet)) + '" target="_blank" rel="noopener" class="btn btn-acento" style="margin-top:4px">' + T.meet + '</a>';
        hide(cal); show(okBox); okBox.setAttribute('tabindex', '-1'); okBox.focus();
      })
      .catch(function () { btn.disabled = false; btn.textContent = txt; alert(T.errorReserva); });
  }
})();
