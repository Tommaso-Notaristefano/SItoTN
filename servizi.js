// Servizi — esperienza immersiva: ogni capitolo resta fermo e la scena si trasforma con lo scroll
(() => {
  const page = document.body;
  const chapters = [...document.querySelectorAll('.svx-chapter')];
  if (!chapters.length) return;
  const wrap = document.querySelector('.svx-chapters');
  const indexLinks = [...document.querySelectorAll('.svx-index a')];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  const fit = () => {
    chapters.forEach((ch) => {
      const visual = ch.querySelector('.svx-visual');
      const scene = ch.querySelector('.scene');
      if (!visual || !scene) return;
      const w = scene.offsetWidth + 40;
      const h = scene.offsetHeight + (scene.classList.contains('scene-feed') ? 90 : 40);
      const s = Math.min(1, visual.clientWidth / w, visual.clientHeight / h);
      scene.style.setProperty('--ps', s.toFixed(3));
    });
  };

  let ticking = false;
  const tour = (feed, t) => {
    const tiles = feed.querySelectorAll('.tile');
    const idx = t >= 0 && t < 1 ? Math.min(tiles.length - 1, Math.floor(t * tiles.length)) : -1;
    if (feed._idx === idx && feed._done === (t >= 1)) return;
    feed._idx = idx; feed._done = t >= 1;
    tiles.forEach((el, k) => el.classList.toggle('is-spot', k === idx));
    feed.classList.toggle('touring', idx >= 0);
    feed.classList.toggle('done', t >= 1);
    const lab = feed.querySelector('.lab-format');
    if (!lab) return;
    if (idx >= 0) { lab.querySelector('b').textContent = tiles[idx].dataset.name; lab.querySelector('i').textContent = tiles[idx].dataset.why; }
    else if (t >= 1) { lab.querySelector('b').textContent = 'Nove format.'; lab.querySelector('i').textContent = 'Una sola identità.'; }
  };
  const update = () => {
    ticking = false;
    const mid = innerHeight / 2;
    let active = -1;
    chapters.forEach((ch, i) => {
      const box = ch.getBoundingClientRect();
      const run = box.height - innerHeight;
      const p = still ? 1 : clamp(-box.top / (run || 1));
      const feed = ch.querySelector('.scene-feed');
      const q = still ? 1 : feed ? smooth(clamp((p - .03) / .36)) : smooth(clamp((p - .04) / .6));
      const r = still ? 1 : clamp((p - .5) / .38);
      ch.style.setProperty('--p', p.toFixed(3));
      ch.style.setProperty('--q', q.toFixed(3));
      ch.style.setProperty('--r', r.toFixed(3));
      ch.querySelectorAll('.svx-include li').forEach((li, k) => li.classList.toggle('on', p > .06 + k * .085));
      ch.querySelector('.svx-who')?.classList.toggle('on', p > .62);
      ch.querySelectorAll('.doc-rows li').forEach((li, k) => li.classList.toggle('on', p > .08 + k * .08));
      const caps = ch.querySelectorAll('.reel-caps span');
      if (caps.length) caps.forEach((c, k) => c.classList.toggle('on', q > .02 && Math.min(2, Math.floor(q * 3)) === k));
      if (feed) tour(feed, still ? 1.01 : (p - .44) / .5);
      if (box.top <= mid && box.bottom >= mid) active = i;
    });
    page.dataset.tone = active >= 0 ? chapters[active].dataset.tone : 'ink';
    const wb = wrap.getBoundingClientRect();
    page.classList.toggle('svx-in-chapters', wb.top < mid && wb.bottom > mid);
    indexLinks.forEach((a, i) => a.classList.toggle('is-active', i === active));
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => { fit(); request(); });
  addEventListener('load', () => { fit(); update(); });
  document.fonts && document.fonts.ready.then(() => { fit(); update(); });
  fit(); update();

  // Il bivio: porta dritto al capitolo e ricorda la scelta per il finale
  const goTo = (ch) => {
    const y = ch.getBoundingClientRect().top + scrollY + (still ? -80 : innerHeight * .25);
    scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
  };
  document.querySelectorAll('.svx-choice').forEach((btn) => btn.addEventListener('click', () => {
    const ch = document.getElementById(btn.dataset.target);
    const chip = document.querySelector(`.svx-chip input[data-index="${btn.dataset.index}"]`);
    if (chip) chip.checked = true;
    if (ch) goTo(ch);
  }));
  indexLinks.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    goTo(document.querySelector(a.getAttribute('href')));
  }));

  // Il finale: messaggio già pronto su WhatsApp
  const form = document.querySelector('#svx-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const picks = data.getAll('situation');
    const lines = ['Ciao Tommaso, ho visto la pagina dei servizi.', `Sono ${data.get('who')}.`];
    if (picks.length) lines.push(`Mi riconosco in: ${picks.map((p) => `“${p}”`).join(' ')}`);
    if (String(data.get('more') || '').trim()) lines.push(String(data.get('more')).trim());
    lines.push('Possiamo sentirci?');
    const status = document.querySelector('#svx-status');
    const ok = typeof openChannel === 'function' && openChannel('whatsapp', lines.join('\n'));
    status.textContent = ok ? 'Perfetto: ti ho aperto WhatsApp con il messaggio pronto, basta inviarlo.' : 'WhatsApp non è disponibile: scrivimi dalla pagina contatti.';
  });
})();
