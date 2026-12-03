// Metodo Senso — il rumore che si dissolve, le persone giuste, il prima/dopo
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const progress = (el) => {
    const box = el.getBoundingClientRect();
    return still ? 1 : clamp(-box.top / ((box.height - innerHeight) || 1));
  };
  const noise = document.querySelector('.mx-noise');
  const compare = document.querySelector('.mx-compare');
  const rows = compare ? [...compare.querySelectorAll('.mx-rows li')] : [];
  const push = document.querySelector('.scene-push');
  const people = push ? [...push.querySelectorAll('.field > i.ok')] : [];
  let ticking = false;
  const update = () => {
    ticking = false;
    if (noise) noise.style.setProperty('--q', progress(noise).toFixed(3));
    if (compare) {
      const p = progress(compare);
      compare.style.setProperty('--p', p.toFixed(3));
      rows.forEach((li, k) => li.classList.toggle('on', p > .1 + k * .14));
      compare.classList.toggle('all', p > .1 + (rows.length - 1) * .14);
    }
    if (push) {
      const q = parseFloat(getComputedStyle(push.closest('.svx-chapter')).getPropertyValue('--q')) || 0;
      people.forEach((el) => el.classList.toggle('hit', still || q > parseFloat(el.style.getPropertyValue('--t'))));
    }
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  update();

  const final = document.querySelector('.mx-final');
  if (final && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries, obs) => entries.forEach((e) => {
      if (e.isIntersecting) { final.classList.add('lit'); obs.disconnect(); }
    }), { threshold: .35 }).observe(final);
  } else if (final) final.classList.add('lit');

  // le lettere dell'ingresso portano alla fase giusta
  document.querySelectorAll('.mx-l').forEach((a) => a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    scrollTo({ top: target.getBoundingClientRect().top + scrollY + (still ? -80 : innerHeight * .25), behavior: still ? 'auto' : 'smooth' });
  }));
})();
