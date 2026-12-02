/* ================= UI · ROLAGEM · MICROINTERAÇÕES ================= */
(function () {
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(Math.max(v, a), b); };
  var WA = '5541999999440';
  var wa = function (t) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* troca de texto com desfoque */
  var swap = function (el, text) {
    if (!el || el.textContent === text) return;
    el.classList.add('swap-out');
    setTimeout(function () { el.textContent = text; el.classList.remove('swap-out'); }, 190);
  };

  /* aviso que desce do topo (toast) */
  var toastEl = $('toast'), toastT;
  var toast = function (msg, kind) {
    toastEl.className = 'toast'; void toastEl.offsetWidth;
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.className = 'toast' + (kind ? ' ' + kind : ''); }, 2400);
  };

  /* horário (fuso de São Paulo) */
  var H = { 0: null, 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 16] };
  var names = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  var now = new Date(), d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
  try {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(now);
    var g = function (t) { return parts.filter(function (x) { return x.type === t; })[0].value; };
    d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
    h = (+g('hour') % 24) + (+g('minute')) / 60;
  } catch (e) {}
  var f = function (n) { return (n < 10 ? '0' : '') + n + ':00'; };
  $('hrs').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (i) {
    return '<tr' + (i === d ? ' class="today"' : '') + '><td>' + names[i] + '</td><td>' + (H[i] ? f(H[i][0]) + ' – ' + f(H[i][1]) : 'Fechado') + '</td></tr>';
  }).join('');
  var today = H[d], chip = $('now'), chipTxt = $('nowtxt');
  if (today && h >= today[0] && h < today[1]) {
    chip.classList.add('open'); chipTxt.textContent = 'Aberto agora · fecha às ' + f(today[1]);
  } else {
    var k = d, step = 0;
    do { k = (k + 1) % 7; step++; } while (!H[k]);
    var same = today && h < today[0];
    chip.classList.add('closed');
    chipTxt.textContent = 'Fechado agora · abre ' + (same ? 'hoje' : step === 1 ? 'amanhã' : names[k].toLowerCase().replace('-feira', '')) + ' às ' + f((same ? today : H[k])[0]);
  }
  $('yr').textContent = new Date().getFullYear();

  /* controle segmentado */
  all('[data-seg]').forEach(function (seg) {
    var pill = seg.querySelector('.seg-pill');
    var place = function () {
      var c = seg.querySelector('input:checked'); if (!c) return;
      var l = c.parentNode;
      all('label', seg).forEach(function (x) { x.classList.toggle('on', x === l); });
      pill.style.width = l.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + l.offsetLeft + 'px)';
    };
    seg.addEventListener('change', place);
    addEventListener('resize', place); place();
    if (document.fonts) document.fonts.ready.then(place);
  });

  /* pedido pelo WhatsApp */
  var form = $('orderForm'), peca = $('f-peca'), pecaField = $('pecaField'), err = $('peca-err');
  var send = $('sendBtn'), sendTx = send.querySelector('.send-tx'), msgEl = $('msg'), bub = $('outBub'), waStatus = $('waStatus');
  var radio = function (n) { var c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ''; };
  var lastMsg = '', bubT;
  var build = function (animate) {
    var v = function (id) { return $(id).value.trim(); };
    var L = ['Olá! Vim pelo site da JGB Auto Peças.'];
    if (v('f-nome')) L.push('Nome: ' + v('f-nome'));
    L.push('Loja: ' + radio('loja'));
    var car = [v('f-carro'), v('f-ano')].filter(Boolean).join(' ');
    if (car) L.push('Carro: ' + car);
    if (v('f-peca')) L.push('Preciso de: ' + v('f-peca'));
    L.push('Recebimento: ' + radio('rec'));
    var t = L.join('\n');
    send.href = wa(t);
    if (t === lastMsg) return;
    lastMsg = t;
    if (!animate || reduce) { msgEl.textContent = t; return; }
    swap(waStatus, 'digitando…');
    clearTimeout(bubT);
    bubT = setTimeout(function () {
      msgEl.textContent = t;
      bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
      swap(waStatus, 'online');
    }, 450);
  };
  var clearErr = function () { pecaField.classList.remove('has-err'); peca.removeAttribute('aria-invalid'); err.textContent = ''; };
  form.addEventListener('input', function () { if (peca.value.trim()) clearErr(); build(true); });
  form.addEventListener('change', function () { build(true); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  build(false);
  var sendT1, sendT2;
  send.addEventListener('click', function (e) {
    if (!peca.value.trim()) {                       // erro: tremida + aviso
      e.preventDefault();
      pecaField.classList.add('has-err'); peca.setAttribute('aria-invalid', 'true');
      err.textContent = 'Conte qual peça você precisa ou o que o carro está fazendo.';
      pecaField.classList.remove('shake'); void pecaField.offsetWidth; pecaField.classList.add('shake');
      peca.focus();
      toast('Faltou dizer a peça', 'err');
      return;
    }
    clearTimeout(sendT1); clearTimeout(sendT2);     // carregando → sucesso
    send.classList.remove('done'); send.classList.add('loading');
    sendT1 = setTimeout(function () { send.classList.remove('loading'); send.classList.add('done'); swap(sendTx, 'Mensagem pronta no WhatsApp'); }, 750);
    sendT2 = setTimeout(function () { send.classList.remove('done'); swap(sendTx, 'Enviar pedido no WhatsApp'); }, 3400);
  });

  /* copiar endereço */
  all('[data-copy]').forEach(function (b) {
    var tx = b.querySelector('.cp-tx'), timer;
    b.addEventListener('click', function () {
      var txt = b.getAttribute('data-copy');
      var ok = function () {
        b.classList.add('copied'); swap(tx, 'Copiado'); toast('Endereço copiado');
        clearTimeout(timer); timer = setTimeout(function () { b.classList.remove('copied'); swap(tx, 'Copiar endereço'); }, 2200);
      };
      var fallback = function () {
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch (e2) { toast('Não foi possível copiar', 'err'); }
        ta.remove();
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, fallback); else fallback();
    });
  });

  /* menu do celular */
  var menuBtn = $('menuBtn'), mmenu = $('mmenu'), nav = $('nav');
  var setMenu = function (open) {
    root.style.setProperty('--navh', nav.getBoundingClientRect().height + 'px');
    mmenu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };
  menuBtn.addEventListener('click', function () { setMenu(!mmenu.classList.contains('open')); });
  mmenu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mmenu.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  root.style.setProperty('--navh', nav.getBoundingClientRect().height + 'px');

  /* barra do menu que desliza (tab bar slide) */
  var links = document.querySelector('.links'), navPill = links.querySelector('.nav-pill'), navAs = all('a', links);
  var activeA = null, hoverA = null;
  var movePill = function (a) {
    if (!a) { navPill.style.opacity = '0'; return; }
    navPill.style.opacity = '1';
    navPill.style.width = a.offsetWidth + 'px';
    navPill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  };
  navAs.forEach(function (a) { a.addEventListener('mouseenter', function () { hoverA = a; movePill(a); }); });
  links.addEventListener('mouseleave', function () { hoverA = null; movePill(activeA); });

  /* luz que segue o cursor nos cards */
  if (fine) document.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--x', (e.clientX - r.left) + 'px');
    c.style.setProperty('--y', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* moldura de foco nas categorias */
  var grid = document.querySelector('.grid-4'), ff = grid && grid.querySelector('.ff');
  if (ff && fine) {
    all('.cat', grid).forEach(function (c) {
      c.addEventListener('mouseenter', function () {
        var first = ff.style.opacity !== '1';
        if (first) ff.style.transition = 'opacity .35s';
        ff.style.width = (c.offsetWidth + 16) + 'px'; ff.style.height = (c.offsetHeight + 16) + 'px';
        ff.style.transform = 'translate(' + (c.offsetLeft - 8) + 'px,' + (c.offsetTop - 8) + 'px)';
        ff.style.opacity = '1';
        if (first) { void ff.offsetWidth; ff.style.transition = ''; }
      });
    });
    grid.addEventListener('mouseleave', function () { ff.style.opacity = '0'; });
  }

  /* ---------- motor de rolagem ----------
     As posições são medidas só ao carregar/redimensionar (cache). Durante a rolagem
     fazemos só contas com scrollY e escrevemos transform/opacity, sem forçar layout. */
  var heroCopy = document.querySelector('.hero-copy'), stageCta = document.querySelector('.stage-cta');
  var mq = document.querySelector('.mq'), rowA = document.querySelector('.mq-a'), rowB = document.querySelector('.mq-b');
  var zooms = all('[data-zoom]'), stackCards = all('[data-stack]');
  var revSec = $('avaliacoes'), arc = $('arc'), arcCards = arc ? [].slice.call(arc.children) : [];
  var spy = [['#inicio', document.querySelector('.hero')], ['#produtos', $('produtos')], ['#pedido', $('pedido')], ['#entregas', $('entregas')], ['#lojas', $('lojas')], ['#avaliacoes', $('avaliacoes')]];
  var desk = matchMedia('(min-width: 900px)'), stackMq = matchMedia('(min-width: 641px)');
  var touch = matchMedia('(hover: none), (pointer: coarse)').matches;
  var ARC_STEP = 17;
  var setupArc = function () {
    var on = desk.matches && !!arc;
    revSec.classList.toggle('arc-on', on);
    arcCards.forEach(function (c, i) { c.style.transform = on ? 'rotate(' + ((i - (arcCards.length - 1) / 2) * ARC_STEP) + 'deg)' : ''; c.style.opacity = ''; });
    if (!on && arc) arc.style.transform = '';
  };
  setupArc();

  // posição no documento ignorando transforms (offsetTop não é afetado por transform)
  var docTop = function (el) { var t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  var geo = { vh: innerHeight, mq: null, zooms: [], spy: [], rev: null, stackTops: [] };
  var measure = function () {
    geo.vh = innerHeight;
    geo.mq = mq ? { top: docTop(mq), h: mq.offsetHeight } : null;
    geo.zooms = zooms.map(function (el) { return docTop(el); });
    geo.spy = spy.map(function (sp) { return sp[1] ? docTop(sp[1]) : Infinity; });
    geo.rev = revSec ? { top: docTop(revSec), h: revSec.offsetHeight } : null;
    geo.stackTops = stackCards.map(function (c) { return parseFloat(getComputedStyle(c).top) || 0; });
  };
  measure();

  // escreve só quando o valor muda (evita trabalho do navegador à toa)
  var setT = function (el, v) { if (el.__t !== v) { el.__t = v; el.style.transform = v; } };
  var setO = function (el, v) { if (el.__o !== v) { el.__o = v; el.style.opacity = v; } };

  var ticking = false, lastY = -1;
  var update = function () {
    ticking = false;
    var vh = geo.vh, y = window.scrollY;
    nav.classList.toggle('scrolled', y > 8);

    // parallax no início
    if (!reduce && heroCopy && y < vh * 1.3) {
      setT(heroCopy, 'translate3d(0,' + (y * (touch ? -0.08 : -0.14)).toFixed(1) + 'px,0)');
      setO(heroCopy, clamp(1 - y / (vh * 0.85), 0, 1).toFixed(3));
    }

    // botão "Ver as peças" some quando o freio sai do início
    if (stageCta) { var co = clamp(1 - y / (vh * 0.3), 0, 1).toFixed(2); if (stageCta.__co !== co) { stageCta.__co = co; stageCta.style.setProperty('--cta-o', co); stageCta.style.pointerEvents = co < 0.2 ? 'none' : ''; } }

    // texto andando de lado (só calcula se estiver perto da tela)
    if (geo.mq) {
      var top2 = geo.mq.top - y;
      if (top2 < vh + 50 && top2 + geo.mq.h > -50) {
        var q = clamp((vh - top2) / (vh + geo.mq.h), 0, 1);
        setT(rowA, 'translate3d(' + (-q * 34).toFixed(2) + '%,0,0)');
        setT(rowB, 'translate3d(' + (-34 + q * 34).toFixed(2) + '%,0,0)');
      }
    }

    // cartão entrando: no celular só escala + opacidade (sem giro 3D, que pesa)
    zooms.forEach(function (el, i) {
      var top3 = geo.zooms[i] - y;
      if (top3 > vh * 1.2 || top3 < -vh) return;
      var q3 = reduce ? 1 : clamp((vh - top3) / (vh * (touch ? 0.6 : 0.78)), 0, 1), e = 1 - Math.pow(1 - q3, 3);
      setT(el, touch ? 'translate3d(0,' + ((1 - e) * 40).toFixed(1) + 'px,0) scale(' + (0.94 + 0.06 * e).toFixed(4) + ')'
                     : 'perspective(1400px) rotateX(' + ((1 - e) * 26).toFixed(2) + 'deg) scale(' + (0.86 + 0.14 * e).toFixed(4) + ')');
      setO(el, (0.3 + 0.7 * e).toFixed(2));
    });

    // cartões empilhados (só em telas maiores; aqui a posição depende do sticky, então medimos)
    var doStack = stackMq.matches && !reduce;
    if (doStack) {
      var rects = stackCards.map(function (c) { return c.getBoundingClientRect(); });   // leituras primeiro…
      stackCards.forEach(function (c, i) {                                           // …depois escritas
        var rn = rects[i + 1];
        if (!rn) { setT(c, ''); c.style.setProperty('--dim', '0'); return; }
        var q4 = clamp(1 - (rn.top - geo.stackTops[i]) / Math.max(rects[i].height, 1), 0, 1);
        setT(c, 'scale(' + (1 - q4 * 0.06).toFixed(4) + ')');
        c.style.setProperty('--dim', (q4 * 0.45).toFixed(3));
      });
    } else stackCards.forEach(function (c) { setT(c, ''); c.style.setProperty('--dim', '0'); });

    // carrossel em arco (computador)
    if (arc && geo.rev && revSec.classList.contains('arc-on')) {
      var r5top = geo.rev.top - y;
      var p5 = clamp((vh * 0.9 - r5top) / Math.max(geo.rev.h + vh * 0.25, 1), 0, 1);
      var n = arcCards.length, half = (n - 1) / 2 * ARC_STEP, phi = half - p5 * half * 2;
      setT(arc, 'rotate(' + phi.toFixed(2) + 'deg)');
      arcCards.forEach(function (c, i) {
        var dd = Math.abs((i - (n - 1) / 2) * ARC_STEP + phi);
        setO(c, clamp(1.15 - dd / 32, 0.22, 1).toFixed(3));
        c.classList.toggle('focus', dd < ARC_STEP / 2);
      });
    }

    // menu: link da seção atual
    var cur = null;
    spy.forEach(function (sp, i) { if (geo.spy[i] - y <= vh * 0.38) cur = sp[0]; });
    var a = cur ? links.querySelector('a[href="' + cur + '"]') : null;
    if (a !== activeA) {
      if (activeA) activeA.removeAttribute('aria-current');
      activeA = a; if (a) a.setAttribute('aria-current', 'true');
      if (!hoverA) movePill(activeA);
    }
  };
  var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  // no celular, a barra de endereço some/aparece e muda só a altura: não precisa remedir tudo
  var lastW = innerWidth, rT;
  addEventListener('resize', function () {
    if (touch && innerWidth === lastW) { geo.vh = innerHeight; onScroll(); return; }
    lastW = innerWidth;
    clearTimeout(rT); rT = setTimeout(function () { measure(); setupArc(); if (!hoverA) movePill(activeA); onScroll(); }, 120);
    if (innerWidth > 1040 && mmenu.classList.contains('open')) setMenu(false);
  });
  // a altura da página muda quando fontes, mapas e imagens carregam → remede
  if (window.ResizeObserver) { var roT; new ResizeObserver(function () { clearTimeout(roT); roT = setTimeout(function () { measure(); onScroll(); }, 100); }).observe(document.body); }
  if (document.fonts) document.fonts.ready.then(function () { measure(); movePill(activeA); onScroll(); });
  addEventListener('load', function () { measure(); onScroll(); });
  update();

  /* fallback do 3D */
  setTimeout(function () { if (!root.classList.contains('gl-ok')) root.classList.add('no-gl'); }, 7000);
  var assemble = function () { window.__jgbAssemble = true; window.dispatchEvent(new Event('jgb:assemble')); };

  /* ---------- abertura ----------
     A animação é só CSS (classe pl-play, já no HTML): começa assim que a página aparece,
     roda na GPU e não depende do GSAP. Aqui só decidimos quando a tela abre:
     quando a barra termina E o 3D está pronto (no máximo +1 s). */
  var pl = $('preloader'), plBar = pl ? pl.querySelector('.pl-bar i') : null, run = 0, heroTl;
  var hero = { hide: null, show: null };          // preenchido pela parte do GSAP, se ela carregar
  var BAR_MS = reduce ? 1100 : 1800;
  var gl3dReady = function () { return window.__jgbReady || root.classList.contains('no-gl'); };
  var whenBarDone = function (cb) {
    getComputedStyle(plBar).transform;            // garante que o navegador já criou as animações
    var a = plBar.getAnimations ? plBar.getAnimations().filter(function (x) { return x.playState !== 'idle'; }) : [];
    if (!a.length) { setTimeout(cb, BAR_MS); return; }
    Promise.all(a.map(function (x) { return x.finished; })).then(cb, function () { setTimeout(cb, BAR_MS); });
  };
  var whenReady = function (cb) {
    if (gl3dReady()) { cb(); return; }
    var done = false, fin = function () { if (!done) { done = true; cb(); } };
    window.addEventListener('jgb:ready', fin, { once: true });
    setTimeout(fin, 1000);                        // não segura a abertura se o 3D demorar
  };
  var lift = function (id) {
    if (id !== run) return;
    pl.classList.add('pl-out');
    assemble();
    if (hero.show) hero.show();
    setTimeout(function () { if (id === run) pl.classList.add('pl-hidden'); }, 1050);
  };
  var intro = function () {
    if (!pl) { assemble(); return; }
    var id = ++run;
    if (hero.hide) hero.hide();
    if (id > 1) {                                 // repetir (clique na logo): reinicia as animações CSS
      pl.style.transition = 'none';
      pl.classList.remove('pl-hidden', 'pl-out', 'pl-play');
      void pl.offsetWidth;
      pl.style.transition = '';
      pl.classList.add('pl-play');
    }                                             // 1ª vez: a animação já está rodando desde o carregamento
    whenBarDone(function () { whenReady(function () { lift(id); }); });
  };
  all('[data-intro]').forEach(function (a) { a.addEventListener('click', intro); });

  var G = window.gsap, ST = window.ScrollTrigger;
  if (!G || !ST) {               // sem GSAP: conteúdo visível sem revelações, mas a abertura continua
    root.classList.remove('js');
    intro();
    return;
  }
  G.registerPlugin(ST);
  G.ticker.lagSmoothing(0);
  var EASE = 'expo.out';

  /* botões magnéticos */
  if (fine && !reduce) all('[data-magnetic]').forEach(function (el) {
    var s = parseFloat(el.getAttribute('data-magnetic')) || 0.22;
    var st = { x: 0, y: 0 };
    var set = function () { el.style.setProperty('--mx', st.x.toFixed(2) + 'px'); el.style.setProperty('--my', st.y.toFixed(2) + 'px'); };
    var cl = G.utils.clamp(-9, 9);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      G.to(st, { x: cl((e.clientX - (r.left + r.width / 2)) * s), y: cl((e.clientY - (r.top + r.height / 2)) * s * 1.3), duration: .7, ease: 'power3.out', overwrite: true, onUpdate: set });
    });
    el.addEventListener('pointerleave', function () {
      G.to(st, { x: 0, y: 0, duration: 1.3, ease: 'elastic.out(1, 0.32)', overwrite: true, onUpdate: set });
    });
  });

  if (reduce) {                  // "reduzir movimento": conteúdo visível, abertura suave (só aparece/some)
    G.set('[data-reveal],[data-hero]', { opacity: 1 });
    intro();
    return;
  }

  /* revelação linha por linha (palavras com máscara, atrasadas por linha) */
  var splitWords = function (el) {
    var words = [];
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.appendChild(wi); frag.appendChild(w); words.push(wi);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && !ch.classList.contains('sr')) walk(ch);
      });
    })(el);
    return words;
  };
  var lineIndex = function (words) {
    var out = [], last = null, li = -1;
    words.forEach(function (wi) { var t = wi.parentNode.getBoundingClientRect().top; if (last === null || Math.abs(t - last) > 6) { li++; last = t; } out.push(li); });
    return out;
  };
  var revealWords = function (words, lines, delay) {
    return G.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 1.15, ease: EASE, delay: delay || 0, stagger: function (i) { return lines[i] * 0.11 + i * 0.006; } });
  };
  all('[data-split]').forEach(function (h) {
    var ws = splitWords(h); var ls = lineIndex(ws);
    G.set(ws, { yPercent: 115 });
    ST.create({ trigger: h, start: 'top 90%', once: true, onEnter: function () { revealWords(ws, ls); } });
  });
  var heroH = document.querySelector('.h-display');
  var heroWords = splitWords(heroH), heroLines = lineIndex(heroWords);
  G.set(heroWords, { yPercent: 115 });

  /* entradas escalonadas ao rolar */
  ST.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    onEnter: function (els) {
      G.fromTo(els, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: EASE, stagger: .08, overwrite: true, clearProps: 'transform' });
    }
  });

  /* estrelas que acendem uma a uma nas avaliações */
  all('.review').forEach(function (rv) {
    var st = all('.stars i', rv);
    G.set(st, { scale: 0, rotate: -40 });
    ST.create({ trigger: rv, start: 'top 92%', once: true, onEnter: function () { G.to(st, { scale: 1, rotate: 0, duration: .6, ease: 'back.out(3)', stagger: .07, delay: .15 }); } });
  });

  /* nota: anel de progresso + estrelas + número */
  var sc = $('scoreNum'), so = { v: 0 }, ringVal = document.querySelector('.ring .val'), starsOn = document.querySelector('.stars-fill .on');
  ST.create({ trigger: '.score', start: 'top 88%', once: true, onEnter: function () {
    G.fromTo(so, { v: 0 }, { v: 4.4, duration: 1.8, ease: EASE, onUpdate: function () { sc.textContent = so.v.toFixed(1).replace('.', ','); } });
    G.fromTo(ringVal, { strokeDashoffset: 100 }, { strokeDashoffset: 12, duration: 1.8, ease: EASE });
    G.fromTo(starsOn, { width: '0%' }, { width: '88%', duration: 1.6, ease: 'power3.out', delay: .2 });
  } });

  /* abertura (ao abrir e ao clicar no logo / Início) */
  hero.hide = function () { G.set('[data-hero]', { opacity: 0 }); G.set(heroWords, { yPercent: 115 }); };
  hero.show = function () {
    if (heroTl) heroTl.kill();
    heroTl = G.timeline({ delay: .35 })
      .add(revealWords(heroWords, heroLines))
      .fromTo('[data-hero]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: EASE, stagger: .07, clearProps: 'transform' }, .2);
  };
  intro();
})();
