// Abre a página na hora com a última imagem dela (guardada ao sair), antes dos módulos carregarem.
// Assim a troca de aba nunca passa por uma tela vazia; o app redesenha por cima em seguida.
// Página ainda não visitada nesta sessão: usa a moldura (cabeçalho e barra) de outra, com o miolo vazio.
(function () {
  try {
    var app = document.getElementById('app');
    if (!app || app.firstChild) return;
    var P = 'suemari:html:';
    // Valores escondidos: a imagem guardada pode ter sido tirada com eles à mostra; mascara antes de aparecer
    var hide = false;
    try { hide = localStorage.getItem('suemari-hide-values') === '1'; } catch (e) { /* ok */ }
    var mk = function (html) { return hide && html ? html.replace(/R\$((?:\s|&nbsp;|\u00a0)*)\d+(?:[.,]\d+)*/g, function (_, sp) { return 'R$' + sp + '••••'; }) : html; };
    var h = sessionStorage.getItem(P + location.pathname);
    if (h) {
      app.innerHTML = mk(h);
      document.documentElement.classList.add('instant');
      return;
    }
    var other = null;
    for (var i = 0; i < sessionStorage.length && !other; i++) {
      var k = sessionStorage.key(i);
      if (k && k.indexOf(P) === 0) other = sessionStorage.getItem(k);
    }
    if (!other) return;
    app.innerHTML = mk(other);
    ['#page', '#page-sub', '#top-actions'].forEach(function (s) { var n = app.querySelector(s); if (n) n.innerHTML = ''; });
    var h1 = app.querySelector('.topbar h1');
    if (h1) h1.textContent = document.title.split(' · ')[0];
    var key = location.pathname.split('/').pop();
    app.querySelectorAll('[data-nav]').forEach(function (a) {
      var on = a.getAttribute('data-nav') === key;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  } catch (e) { /* sem sessão: segue normal */ }
})();
