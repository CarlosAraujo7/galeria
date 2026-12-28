'use strict';
{
  const { mundos, pessoas, fotos } = window.DADOS; // foto: [id, nome, pessoas, mundo, tipo, largura, altura]
  // Rosto de cada pessoa nos filtros: a arte, o centro do rosto (% da largura e da altura) e quantas vezes ampliar
  const ROSTOS = window.ROSTOS || {};
  const $ = id => document.getElementById(id);
  const el = (tag, props, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const nomes = f => f[2].map(p => pessoas[p][1]).join(', ');
  const porId = new Map(fotos.map(f => [f[0], f]));
  const chave = fotos.map(f => simples(`${f[1]} ${nomes(f)}`));
  const quem = new Set();
  let lista = fotos, atual = -1, abriuAqui = false;

  // ---------- filtros
  const botoes = pessoas.map(([id, nome], i) => {
    const rosto = el('i'), r = ROSTOS[id];
    if (r) {
      const [foto, x, y, z] = r, f = porId.get(foto), W = 58 * z, H = W * f[6] / f[5];
      rosto.style.backgroundImage = `url("mini/${foto}.webp")`;
      rosto.style.backgroundSize = `${W}px ${H}px`;
      rosto.style.backgroundPosition = `${Math.min(0, Math.max(58 - W, 29 - W * x / 100))}px ${Math.min(0, Math.max(58 - H, 29 - H * y / 100))}px`;
    }
    const b = el('button', { type: 'button' }, rosto, nome);
    b.onclick = () => { if (!quem.delete(i)) quem.add(i); filtrar(); };
    return b;
  });
  $('pessoas').append(...botoes);
  $('mundo').append(el('option', { value: '', textContent: 'Todos os mundos' }), ...mundos.map((m, i) => el('option', { value: i, textContent: m })));

  function filtrar(semRolar) {
    const m = $('mundo').value, t = $('tipo').value, b = simples($('busca').value.trim()).split(/\s+/).filter(Boolean);
    const base = fotos.filter((f, i) => (m === '' || f[3] === +m) && (!t || f[4] === t) && b.every(x => chave[i].includes(x)));
    lista = base.filter(f => [...quem].every(p => f[2].includes(p)));
    const tem = new Set(lista.flatMap(f => f[2]));
    botoes.forEach((e, i) => { e.setAttribute('aria-pressed', quem.has(i)); e.disabled = !quem.has(i) && !tem.has(i); });
    $('conta').textContent = lista.length === 1 ? '1 imagem' : `${lista.length} imagens`;
    $('limpar').hidden = !(quem.size || m || t || b.length);
    $('vazio').hidden = !!lista.length;
    desenhar();
    if (!semRolar) {
      const topo = document.querySelector('header').offsetHeight;
      if (scrollY > topo) scrollTo(0, topo);
      const p = [...quem].map(i => pessoas[i][0]).join('+'); // o link da pessoa pode ser enviado: ...#milena
      history.replaceState(null, '', p ? '#' + p : location.pathname + location.search);
    }
  }
  function desenhar() {
    const grade = $('grade'); grade.textContent = '';
    mundos.forEach((nome, m) => {
      const L = lista.filter(f => f[3] === m); if (!L.length) return;
      const g = el('div', { className: 'g' }, ...L.map(f => {
        const larga = f[5] > f[6];
        return el('a', { href: `#foto-${f[0]}`, className: larga ? 'larga' : '' },
          el('img', { loading: 'lazy', decoding: 'async', alt: f[1], src: `mini/${f[0]}.webp`, width: larga ? 640 : 400, height: larga ? 360 : 533 }),
          el('span', { textContent: f[1] }));
      }));
      grade.append(el('h2', {}, nome, el('small', { textContent: L.length })), g);
    });
  }
  $('mundo').onchange = $('tipo').onchange = () => filtrar();
  let espera; $('busca').oninput = () => { clearTimeout(espera); espera = setTimeout(filtrar, 200); };
  $('limpar').onclick = () => { quem.clear(); $('mundo').value = $('tipo').value = $('busca').value = ''; filtrar(); };

  // ---------- imagem grande
  function mostrar(i) {
    atual = (i + lista.length) % lista.length;
    const f = lista[atual], g = $('grande'), url = `fotos/${f[0]}.webp`;
    g.style.backgroundImage = `url("mini/${f[0]}.webp")`; // a miniatura segura o lugar até a grande chegar
    g.width = f[5]; g.height = f[6]; g.style.aspectRatio = `${f[5]}/${f[6]}`;
    g.removeAttribute('src'); g.src = url; g.alt = f[1];
    $('nome').textContent = f[1]; $('quem').textContent = nomes(f); $('pos').textContent = `${atual + 1} de ${lista.length}`;
    $('baixar').href = url; $('baixar').download = `${f[1].replace(/[\\/:*?"<>|]/g, '')}.webp`;
    for (const d of [1, -1]) new Image().src = `fotos/${lista[(atual + d + lista.length) % lista.length][0]}.webp`;
    if ($('ver').hidden) { $('ver').hidden = false; document.body.classList.add('preso'); $('fechar').focus({ preventScroll: true }); }
  }
  function andar(d) {
    mostrar(atual + d);
    history.replaceState(history.state, '', `#foto-${lista[atual][0]}`);
  }
  function esconder() {
    $('ver').hidden = true; document.body.classList.remove('preso');
    const a = lista[atual] && document.querySelector(`a[href="#foto-${CSS.escape(lista[atual][0])}"]`);
    if (a) { a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true }); }
  }
  function fechar() { // o botão Voltar do celular também fecha
    if (abriuAqui) history.back(); else { esconder(); filtrar(); }
  }
  $('grade').onclick = e => { if (e.target.closest('a')) abriuAqui = true; };
  $('ant').onclick = () => andar(-1); $('prox').onclick = () => andar(1); $('fechar').onclick = fechar;
  document.querySelector('.palco').onclick = e => { if (e.target.id !== 'grande') fechar(); };
  addEventListener('keydown', e => {
    if ($('ver').hidden) return;
    if (e.key === 'ArrowRight') andar(1); else if (e.key === 'ArrowLeft') andar(-1); else if (e.key === 'Escape') fechar();
    else if (e.key === 'Tab') { const F = [$('fechar'), $('ant'), $('prox'), $('baixar')].filter(x => x.offsetParent !== null), i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); }
  });
  let x0 = null, y0;
  $('ver').addEventListener('touchstart', e => { x0 = e.touches.length === 1 && (window.visualViewport?.scale || 1) < 1.05 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  $('ver').addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) andar(dx < 0 ? 1 : -1);
  });

  // ---------- endereço: #foto-<id> abre a imagem, #milena (ou #carlos+virna) já filtra
  function rota() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('foto-')) {
      const id = h.slice(5); if (!porId.has(id)) return;
      let i = lista.findIndex(f => f[0] === id);
      if (i < 0) { quem.clear(); $('mundo').value = $('tipo').value = $('busca').value = ''; filtrar(true); i = lista.findIndex(f => f[0] === id); }
      return mostrar(i);
    }
    if (!$('ver').hidden) { abriuAqui = false; return esconder(); }
    quem.clear();
    for (const p of h.split('+')) { const i = pessoas.findIndex(x => x[0] === p); if (i >= 0) quem.add(i); }
    filtrar(true);
    if (quem.size) { const b = botoes[[...quem][0]], p = $('pessoas'); p.scrollLeft = b.offsetLeft - p.clientWidth / 2 + 38; }
  }
  addEventListener('hashchange', rota);
  filtrar(true); rota();
}
