/* Pagina Chi sono: interazioni */
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Numeri che contano */
  const numbers = document.querySelector('.ab-numbers');
  if (numbers && !still && 'IntersectionObserver' in window) {
    const items = [...numbers.querySelectorAll('b')].map((el) => {
      const m = el.textContent.trim().match(/^(\d+)(.*)$/);
      return m ? { el, n: +m[1], suffix: m[2] } : null;
    }).filter(Boolean);
    items.forEach((it) => { it.el.textContent = '0' + it.suffix; });
    const run = () => {
      const t0 = performance.now(), dur = 1600;
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        items.forEach((it) => { it.el.textContent = Math.round(it.n * e) + it.suffix; });
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(run, 250); }
    }, { threshold: .35 });
    io.observe(numbers);
  }

  /* Percorso a timeline */
  const grid = document.querySelector('#come-lavoro .how-4');
  const track = document.querySelector('#come-lavoro .ab-track');
  if (!grid || !track) return;
  const steps = [...grid.querySelectorAll('.how-step')];
  const fill = track.querySelector('.ab-track-fill');
  const dots = [...track.querySelectorAll('b')];
  if (still) { steps.forEach((s) => s.classList.add('is-on')); dots.forEach((d) => d.classList.add('is-on')); fill.style.width = '100%'; return; }
  grid.classList.add('tl-ready');
  const wide = window.matchMedia('(min-width: 1101px)');
  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight;
    if (wide.matches) {
      const top = track.getBoundingClientRect().top;
      const p = Math.max(0, Math.min(1, (vh * .85 - top) / (vh * .45)));
      const w = track.clientWidth * p;
      fill.style.width = (p * 100) + '%';
      dots.forEach((d, i) => {
        const on = w >= d.offsetLeft + 4;
        d.classList.toggle('is-on', on);
        steps[i]?.classList.toggle('is-on', on);
      });
    } else {
      steps.forEach((s) => s.classList.toggle('is-on', s.getBoundingClientRect().top < vh * .72));
    }
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  wide.addEventListener('change', request);
  update();
})();
