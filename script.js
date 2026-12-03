const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.body.classList.add('is-loading');
window.addEventListener('load', () => {
  window.setTimeout(() => {
    document.querySelector('.loader')?.classList.add('is-done');
    document.body.classList.remove('is-loading');
  }, reducedMotion ? 0 : 900);
});

const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');
menuToggle.addEventListener('click', () => {
  const open = siteNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.textContent = open ? 'Chiudi' : 'Menu';
});
siteNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  siteNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.textContent = 'Menu';
}));

const progress = document.querySelector('#page-progress');
const updateProgress = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  const value = max > 0 ? scrollY / max : 0;
  if (progress) progress.style.transform = `scaleY(${value})`;
};
addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: .12, rootMargin: '0px 0px -7% 0px' });
document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

class SignalSphere {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.host = canvas.parentElement;
    this.count = options.count || 110;
    this.speed = options.speed || .0022;
    this.alpha = options.alpha || 1;
    this.rotation = 0;
    this.tilt = .18;
    this.pointer = { x: 0, y: 0 };
    this.targetPointer = { x: 0, y: 0 };
    this.mode = 'strategy';
    this.palette = {
      strategy: ['#e6b9a2', '#efe6d8'],
      content: ['#c8623f', '#efe6d8'],
      distribution: ['#dd8a68', '#efe6d8'],
      data: ['#efe6d8', '#e6b9a2']
    };
    this.points = this.makePoints();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.host.addEventListener('pointermove', (event) => {
      const box = this.canvas.getBoundingClientRect();
      this.targetPointer.x = ((event.clientX - box.left) / box.width - .5) * 2;
      this.targetPointer.y = ((event.clientY - box.top) / box.height - .5) * 2;
    });
    this.host.addEventListener('pointerleave', () => { this.targetPointer = { x: 0, y: 0 }; });
    this.resize();
    this.draw();
  }

  makePoints() {
    const points = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let index = 0; index < this.count; index += 1) {
      const y = 1 - (index / (this.count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = phi * index;
      points.push({ x: Math.cos(theta) * radius, y, z: Math.sin(theta) * radius, seed: Math.random() });
    }
    return points;
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, box.width * dpr);
    this.canvas.height = Math.max(1, box.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = box.width;
    this.height = box.height;
  }

  setMode(mode) { this.mode = mode; }

  project(point) {
    const cosY = Math.cos(this.rotation + this.pointer.x * .3);
    const sinY = Math.sin(this.rotation + this.pointer.x * .3);
    const cosX = Math.cos(this.tilt + this.pointer.y * .18);
    const sinX = Math.sin(this.tilt + this.pointer.y * .18);
    const x1 = point.x * cosY - point.z * sinY;
    const z1 = point.x * sinY + point.z * cosY;
    const y1 = point.y * cosX - z1 * sinX;
    const z2 = point.y * sinX + z1 * cosX;
    const perspective = 2.75 / (3.25 - z2);
    const radius = Math.min(this.width, this.height) * .33;
    return {
      x: this.width * .69 + x1 * radius * perspective,
      y: this.height * .48 + y1 * radius * perspective,
      z: z2,
      scale: perspective,
      seed: point.seed
    };
  }

  draw = () => {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.pointer.x += (this.targetPointer.x - this.pointer.x) * .04;
    this.pointer.y += (this.targetPointer.y - this.pointer.y) * .04;
    if (!reducedMotion) this.rotation += this.speed;
    const projected = this.points.map((point) => this.project(point));
    const [accent, neutral] = this.palette[this.mode];

    this.ctx.lineWidth = 1;
    for (let a = 0; a < projected.length; a += 1) {
      const first = projected[a];
      for (let b = a + 1; b < projected.length; b += 1) {
        const second = projected[b];
        const dx = first.x - second.x;
        const dy = first.y - second.y;
        const distance = Math.hypot(dx, dy);
        if (distance < Math.min(this.width, this.height) * .07 && Math.abs(first.z - second.z) < .36) {
          const opacity = Math.max(0, (1 - distance / (Math.min(this.width, this.height) * .07)) * .13 * this.alpha);
          this.ctx.strokeStyle = `rgba(239,230,216,${opacity})`;
          this.ctx.beginPath();
          this.ctx.moveTo(first.x, first.y);
          this.ctx.lineTo(second.x, second.y);
          this.ctx.stroke();
        }
      }
    }

    projected.sort((a, b) => a.z - b.z).forEach((point) => {
      const front = (point.z + 1) / 2;
      const size = (1.1 + point.seed * 2.2) * point.scale;
      this.ctx.globalAlpha = (.25 + front * .75) * this.alpha;
      this.ctx.fillStyle = point.seed > .84 ? accent : neutral;
      this.ctx.beginPath();
      this.ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
      this.ctx.fill();
      if (point.seed > .94) {
        this.ctx.globalAlpha = .11 * this.alpha;
        this.ctx.beginPath();
        this.ctx.arc(point.x, point.y, size * 5, 0, Math.PI * 2);
        this.ctx.fillStyle = accent;
        this.ctx.fill();
      }
    });
    this.ctx.globalAlpha = 1;
    requestAnimationFrame(this.draw);
  };
}

const heroCanvas = document.querySelector('#hero-canvas');
const contactCanvas = document.querySelector('#contact-canvas');
const heroSphere = heroCanvas && new SignalSphere(heroCanvas);
const contactSphere = contactCanvas && new SignalSphere(contactCanvas, { count: 70, speed: -.0014, alpha: .55 });

const strategyRibbon = document.querySelector('#strategy-ribbon');
const ribbonStations = [...document.querySelectorAll('[data-ribbon-stage]')];
let ribbonOffsets = [.78, .51, .25, 0];
// La linea collega esattamente il centro dei quattro riquadri, su ogni schermo
const layoutRibbon = () => {
  if (!strategyRibbon || ribbonStations.length < 4) return;
  const svg = strategyRibbon.querySelector('.ribbon-map');
  const box = strategyRibbon.getBoundingClientRect();
  if (!svg || !box.width) return;
  const pts = ribbonStations.map((st) => ({ x: st.offsetLeft + st.offsetWidth / 2, y: st.offsetTop + st.offsetHeight / 2 }));
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2;
    d += ` C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
  }
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
  const first = ribbonStations[0];
  const stub = (first.offsetWidth / 2 + 24) / (box.width * 1.6);
  ribbonOffsets = [1 - Math.min(.3, stub), 2 / 3, 1 / 3, 0];
  setRibbonStage(Number(strategyRibbon.dataset.stage || 0));
};
addEventListener('resize', () => requestAnimationFrame(layoutRibbon));
addEventListener('load', layoutRibbon);
document.fonts && document.fonts.ready.then(layoutRibbon);
const setRibbonStage = (stage) => {
  if (!strategyRibbon) return;
  strategyRibbon.dataset.stage = stage;
  strategyRibbon.style.setProperty('--ribbon-offset', ribbonOffsets[stage]);
  ribbonStations.forEach((station) => {
    const stationStage = Number(station.dataset.ribbonStage);
    station.classList.toggle('is-active', stationStage === stage);
    station.classList.toggle('is-complete', stationStage < stage);
  });
};

const stageNames = ['STRATEGIA', 'CONTENUTI', 'DISTRIBUZIONE', 'DATI'];
const stageCaptions = [
  'La direzione prima del calendario.',
  'Il pensiero diventa forma e linguaggio.',
  'Il messaggio raggiunge le persone giuste.',
  'Ogni segnale migliora la decisione successiva.'
];
const stepObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const stage = Number(entry.target.dataset.stage);
    document.querySelectorAll('.system-step').forEach((step) => step.classList.toggle('is-active', step === entry.target));
    setRibbonStage(stage);
    const stageIndex = document.querySelector('#stage-index');
    const stageCaption = document.querySelector('#stage-caption');
    if (stageIndex) stageIndex.textContent = stageNames[stage];
    if (stageCaption) stageCaption.textContent = stageCaptions[stage];
  });
}, { threshold: .55 });
const systemSteps = [...document.querySelectorAll('.system-step')];
systemSteps.forEach((step) => stepObserver.observe(step));

const compactSystem = matchMedia('(max-width: 820px)');
const systemVisual = document.querySelector('.system-visual');
let fadeFrame = 0;
const updateSystemStepFade = () => {
  fadeFrame = 0;
  if (!systemVisual) return;
  if (!compactSystem.matches) {
    systemSteps.forEach((step) => {
      step.style.removeProperty('--step-pass');
      step.classList.remove('is-past');
    });
    return;
  }

  const panelBottom = systemVisual.getBoundingClientRect().bottom;
  const fadeEnd = panelBottom + Math.min(innerHeight * .06, 58);
  const fadeStart = panelBottom + Math.min(innerHeight * .3, 250);
  systemSteps.forEach((step) => {
    const distance = step.getBoundingClientRect().bottom;
    const visibility = Math.max(0, Math.min(1, (distance - fadeEnd) / (fadeStart - fadeEnd)));
    step.style.setProperty('--step-pass', visibility.toFixed(3));
    step.classList.toggle('is-past', visibility < .03);
  });
};
const requestSystemStepFade = () => {
  if (!fadeFrame) fadeFrame = requestAnimationFrame(updateSystemStepFade);
};
addEventListener('scroll', requestSystemStepFade, { passive: true });
addEventListener('resize', requestSystemStepFade);
compactSystem.addEventListener('change', updateSystemStepFade);
updateSystemStepFade();

if (!reducedMotion && matchMedia('(pointer:fine)').matches) {
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      const rx = ((event.clientY - box.top) / box.height - .5) * -4;
      const ry = ((event.clientX - box.left) / box.width - .5) * 4;
      card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  document.querySelectorAll('.magnetic').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const box = button.getBoundingClientRect();
      button.style.transform = `translate(${(event.clientX - box.left - box.width / 2) * .08}px, ${(event.clientY - box.top - box.height / 2) * .08}px)`;
    });
    button.addEventListener('pointerleave', () => { button.style.transform = ''; });
  });
}


// ---------------------------------------------------------------------------
// CONTATTI — compila questi campi per attivare i pulsanti del sito.
// Lascia una stringa vuota ('') per i canali che non vuoi ancora collegare:
// in quel caso il pulsante mostra la finestra "canale in arrivo".
// ---------------------------------------------------------------------------
const CONTACTS = {
  whatsapp: '393347058479',   // solo cifre con prefisso internazionale, es. '393401234567'
  email: '',      // es. 'ciao@tuodominio.it'
  instagram: 'notaristefanotommaso',  // nome utente senza @, es. 'tommaso.notaristefano'
  calendar: ''    // link completo della pagina di prenotazione Google Calendar
};

const contactLinks = {
  whatsapp: (text = '') => CONTACTS.whatsapp && `https://wa.me/${CONTACTS.whatsapp.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`,
  email: (text = '') => CONTACTS.email && `mailto:${CONTACTS.email}?subject=${encodeURIComponent('Richiesta call conoscitiva')}${text ? `&body=${encodeURIComponent(text)}` : ''}`,
  instagram: () => CONTACTS.instagram && `https://instagram.com/${CONTACTS.instagram.replace(/^@/, '')}`,
  calendar: () => CONTACTS.calendar
};
const openChannel = (channel, text) => {
  const url = contactLinks[channel] && contactLinks[channel](text);
  if (!url) return false;
  if (channel === 'email') window.location.href = url;
  else window.open(url, '_blank', 'noopener');
  return true;
};

document.querySelectorAll('.channel-link').forEach((button) => {
  const link = contactLinks[button.dataset.channel];
  if (!(link && link())) button.hidden = true;
});

const contactDialog = document.querySelector('#contact-dialog');
document.querySelectorAll('.channel-link').forEach((button) => button.addEventListener('click', () => {
  if (!openChannel(button.dataset.channel)) contactDialog?.showModal();
}));
document.querySelector('.dialog-close')?.addEventListener('click', () => contactDialog.close());
contactDialog?.addEventListener('click', (event) => {
  const box = contactDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) contactDialog.close();
});

document.querySelector('#qualify-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const needs = data.getAll('need');
  const message = [
    'Ciao Tommaso, vorrei prenotare una call conoscitiva.',
    `Sono: ${data.get('identity')}.`,
    `Mi interessa: ${needs.length ? needs.join(', ') : 'una valutazione del progetto'}.`,
    `Obiettivo: ${data.get('goal')}.`,
    `Investimento mensile previsto: ${data.get('budget')}.`
  ].join('\n');
  const status = document.querySelector('#form-status');
  // Invio diretto: prima WhatsApp, poi email. Se nessuno è configurato, copia il brief.
  if (openChannel('whatsapp', message) || openChannel('email', message)) {
    status.textContent = 'Perfetto: ti ho aperto il messaggio già compilato, basta inviarlo.';
    return;
  }
  try {
    await navigator.clipboard.writeText(message);
    status.textContent = 'Richiesta copiata. Ora scegli WhatsApp, email o prenotazione.';
  } catch {
    status.textContent = 'Brief pronto. Collegheremo l’invio al tuo canale preferito.';
  }
  contactDialog.showModal();
});


// ---------------------------------------------------------------------------
// Movimento "keynote": header che si addensa, hero che si allontana,
// immagini dei progetti che si espandono entrando nello schermo.
// ---------------------------------------------------------------------------
(() => {
  const header = document.querySelector('.site-header');
  const heroCopy = document.querySelector('.hero-copy');
  const medias = [...document.querySelectorAll('.case-media')];
  let ticking = false;
  const update = () => {
    ticking = false;
    header.classList.toggle('is-scrolled', scrollY > 24);
    if (reducedMotion || !heroCopy) return;
    const p = Math.min(Math.max(scrollY / innerHeight, 0), 1);
    heroCopy.style.setProperty('--hero-shift', `${p * -60}px`);
    heroCopy.style.setProperty('--hero-scale', String(1 - p * .06));
    heroCopy.style.setProperty('--hero-fade', String(1 - p * .9));
    medias.forEach((media) => {
      const box = media.getBoundingClientRect();
      const t = Math.min(Math.max((innerHeight - box.top) / (innerHeight * .9), 0), 1);
      media.style.setProperty('--media-scale', String(.88 + t * .12));
    });
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  update();
})();

// Servizi: su mobile la sezione resta ferma e i riquadri scorrono in orizzontale mentre si scorre in verticale
(() => {
  const pin = document.querySelector('.service-pin');
  if (!pin) return;
  const sticky = pin.querySelector('.service-pin-sticky');
  const track = pin.querySelector('.service-bento');
  const mq = window.matchMedia('(max-width: 999px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Lentezza: quanti pixel di scroll verticale servono per 1 pixel di spostamento orizzontale
  const SLOW = 2.2;
  let distance = 0, top = 0, ticking = false;

  const measure = () => {
    if (!mq.matches || reduce.matches) {
      pin.classList.remove('is-pinned');
      pin.style.height = '';
      track.style.removeProperty('--pin-x');
      return;
    }
    pin.classList.add('is-pinned');
    const cards = [...track.children];
    const last = cards[cards.length - 1];
    const pad = parseFloat(getComputedStyle(sticky).paddingLeft) || 0;
    distance = Math.max(0, last.offsetLeft + last.offsetWidth - cards[0].offsetLeft - sticky.clientWidth + pad * 2);
    top = Math.max(64, (window.innerHeight - sticky.offsetHeight) / 2);
    sticky.style.setProperty('--pin-top', top + 'px');
    pin.style.height = (sticky.offsetHeight + distance * SLOW) + 'px';
    update();
  };

  const update = () => {
    ticking = false;
    if (!pin.classList.contains('is-pinned')) return;
    const scrolled = top - pin.getBoundingClientRect().top;
    const p = distance ? Math.min(1, Math.max(0, scrolled / (distance * SLOW))) : 0;
    track.style.setProperty('--pin-x', (-p * distance).toFixed(1) + 'px');
    sticky.style.setProperty('--pin-p', p.toFixed(3));
  };

  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', measure);
  mq.addEventListener('change', measure);
  window.addEventListener('load', measure);
  document.fonts && document.fonts.ready.then(measure);
  measure();
})();
