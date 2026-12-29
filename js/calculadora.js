// Mrs. Pink Agency · calculadora de coste por cliente (artículos del blog)
(function () {
  var en = (document.documentElement.lang || 'es').slice(0, 2) === 'en';
  function num(n, d) { return n.toLocaleString(en ? 'en-GB' : 'es-ES', { maximumFractionDigits: d }); }
  function eur(n) { var t = num(n, n < 100 ? 2 : 0); return en ? '€' + t : t + ' €'; }
  document.querySelectorAll('[data-calculadora]').forEach(function (f) {
    function v(k) { return parseFloat(f.elements[k].value) || 0; }
    function r(k, t) { f.querySelector('[data-r="' + k + '"]').textContent = t; }
    function pinta() {
      var g = v('gasto'), l = v('leads'), c = v('clientes'), m = v('margen');
      var mal = c > l && l > 0;
      r('cpl', l > 0 ? eur(g / l) : '–');
      r('cpc', c > 0 ? eur(g / c) : '–');
      r('cierre', l > 0 && !mal ? num(c / l * 100, 1) + (en ? '%' : ' %') : '–');
      var frase = '';
      if (mal) frase = en ? 'You have more customers than contacts. Check the numbers.' : 'Tienes más clientes que contactos. Revisa los números.';
      else if (g > 0 && !c) frase = en ? 'No customers yet, so there is no cost per customer to work out.' : 'Todavía no hay clientes, así que no hay coste por cliente que calcular.';
      else if (c > 0 && m > 0) {
        var dif = m - g / c;
        if (Math.abs(dif) < 0.005) frase = en ? 'You break even: each customer costs what it leaves you.' : 'Te quedas a cero: cada cliente te cuesta lo mismo que te deja.';
        else if (dif > 0) frase = en ? 'Each customer leaves you ' + eur(dif) + ' after ads.' : 'Cada cliente te deja ' + eur(dif) + ' después de pagar los anuncios.';
        else frase = en ? 'You lose ' + eur(-dif) + ' on each customer.' : 'Pierdes ' + eur(-dif) + ' con cada cliente.';
      }
      r('frase', frase);
    }
    f.addEventListener('input', pinta);
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    pinta();
  });
})();
