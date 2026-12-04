// Riceve il modulo "Project fit" e lo invia via email alla casella Aruba.
// Variabili d'ambiente su Vercel: SMTP_PASS (obbligatoria), SMTP_USER, SMTP_HOST, MAIL_TO (facoltative).
const nodemailer = require('nodemailer');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const NEEDS = ['Strategia e gestione', 'Consulenza e audit', 'Contenuti', 'Meta Ads'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }

  // Anti-spam: campo nascosto compilato o invio troppo rapido = bot. Rispondiamo ok senza inviare.
  if (clean(body.website, 200) || (Number(body.elapsed) > 0 && Number(body.elapsed) < 2500)) return res.status(200).json({ ok: true });

  const data = {
    identity: clean(body.identity, 200),
    email: clean(body.email, 200),
    phone: clean(body.phone, 40),
    goal: clean(body.goal, 3000),
    budget: clean(body.budget, 60),
    needs: Array.isArray(body.needs) ? body.needs.filter((n) => NEEDS.includes(n)) : [],
    page: clean(body.page, 100)
  };
  if (body.privacy !== true) return res.status(400).json({ ok: false, error: 'privacy' });
  if (!data.identity || !data.goal || !data.budget || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return res.status(400).json({ ok: false, error: 'fields' });
  }
  if (!process.env.SMTP_PASS) return res.status(500).json({ ok: false, error: 'config' });

  const user = process.env.SMTP_USER || 'info@tommasonotaristefanosmm.it';
  const rows = [
    ['Chi è', data.identity], ['Email', data.email], ['Telefono', data.phone || '—'],
    ['Di cosa ha bisogno', data.needs.join(', ') || 'Da valutare'], ['Investimento mensile', data.budget],
    ['Obiettivo', data.goal], ['Pagina', data.page || '—'], ['Consenso privacy', 'Sì, ' + new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' })]
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${rows.map(([k, v]) =>
    `<tr><td style="padding:6px 14px 6px 0;color:#8a7a6a;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>`;

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtps.aruba.it', port: 465, secure: true,
      auth: { user, pass: process.env.SMTP_PASS }
    });
    await transporter.sendMail({
      from: `"Sito Notaristefano" <${user}>`,
      to: process.env.MAIL_TO || user,
      replyTo: `"${data.identity.replace(/["\r\n]/g, '')}" <${data.email}>`,
      subject: `Nuova richiesta dal sito — ${data.identity.replace(/[\r\n]/g, ' ').slice(0, 80)}`,
      text, html
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('contact: invio fallito', err && err.code);
    return res.status(502).json({ ok: false, error: 'send' });
  }
};
