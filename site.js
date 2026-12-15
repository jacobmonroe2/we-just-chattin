// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// Header: deepen the shade once the page has scrolled
const header = document.querySelector('.nav');
if (header) {
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

// Mobile menu
const btn = document.querySelector('.menu-btn');
const nav = document.querySelector('.nav nav');
if (btn && nav) {
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
  }));
}

// Most-watched reel: poster cards open the platform's player in a lightbox
const player = document.getElementById('player');
if (player) {
  const frame = player.querySelector('iframe');
  const link = player.querySelector('.player-link');
  const close = () => { frame.src = 'about:blank'; player.close(); };
  document.querySelectorAll('.tok-poster').forEach(btn => btn.addEventListener('click', () => {
    player.className = 'player ' + btn.dataset.platform;
    link.href = btn.dataset.link;
    link.textContent = 'Open on ' + (btn.dataset.platform === 'tiktok' ? 'TikTok' : 'Instagram') + ' ↗';
    frame.src = btn.dataset.embed;
    player.showModal();
  }));
  player.querySelector('.player-close').addEventListener('click', close);
  player.addEventListener('click', e => { if (e.target === player) close(); });
  player.addEventListener('cancel', e => { e.preventDefault(); close(); });
}

// Walk N' Talk promo: lazy-load, autoplay muted when visible, tap for sound
const walk = document.querySelector('.walk-video video');
if (walk) {
  const fig = walk.parentElement;
  const io = new IntersectionObserver(es => es.forEach(({isIntersecting}) => {
    if (isIntersecting) { if (!walk.src) { walk.src = walk.dataset.src; } walk.play().catch(() => {}); } else { walk.pause(); }
  }), { threshold: 0.3 });
  io.observe(walk);
  walk.addEventListener('click', () => { walk.muted = !walk.muted; fig.classList.toggle('sound', !walk.muted); if (!walk.muted) { walk.currentTime = 0; walk.play().catch(() => {}); } });
}

// Hero wall: make sure autoplay kicks in on browsers that need a nudge
document.querySelectorAll('.wall video').forEach((v, i) => {
  const offset = i * 9.5; // seconds: columns start on different people and cut at different times
  let done = false;
  const seek = () => {
    if (done || offset === 0) { done = true; return; }
    try { if (v.seekable.length && v.seekable.end(0) > offset) { v.currentTime = offset; done = true; } } catch (e) {}
  };
  seek();
  v.addEventListener('loadedmetadata', seek);
  v.addEventListener('canplay', seek);
  v.addEventListener('progress', seek);
  v.play().catch(() => {});
});


// Submit a prompt: posts into the existing "Submit a Question to We Just Chattin" Google Form
// (forms.gle/vDZNpmKJJKwaNk2fA). Field IDs come from that form's viewform page.
const GFORM = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSc9SlSyv2TjT7oyOdWRL9bVRzURPA8oCS2pVTiSn0mSEm655A/formResponse',
  fields: { prompt: 'entry.603961555', ideas: 'entry.1909569520' }
};
// "john carter" / "John C" / "John C." -> "John C."
const creditName = raw => {
  const w = (raw || '').trim().replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean);
  if (!w.length) return '';
  const first = w[0].charAt(0).toUpperCase() + w[0].slice(1);
  return w.length > 1 ? first + ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.' : first;
};
const pform = document.getElementById('prompt-form');
if (pform) {
  const creditNote = document.getElementById('p-credit');
  const showCredit = () => {
    const c = creditName(pform.name.value), on = pform.show.checked && !!c;
    creditNote.hidden = !on;
    creditNote.innerHTML = '';
    if (on) { creditNote.append('Shows as: '); const b = document.createElement('strong'); b.textContent = 'Submitted by ' + c; creditNote.append(b); }
  };
  pform.name.addEventListener('input', showCredit);
  pform.show.addEventListener('change', showCredit);
  const text = pform.querySelector('#p-text');
  const status = pform.querySelector('.prompt-status');
  const submit = pform.querySelector('button[type="submit"]');
  pform.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(pform).entries());
    if (data._gotcha) return;
    if (!data.prompt || data.prompt.trim().length < 8) { status.className = 'prompt-status err'; status.textContent = 'Write your statement first.'; text.focus(); return; }
    status.className = 'prompt-status'; status.textContent = 'Sending\u2026'; submit.disabled = true;
    // The Google Form has no name question, so the credit rides along at the top of the ideas field.
    const name = creditName(data.name), show = data.show === 'yes';
    const tag = name ? (show ? 'Credit as: ' + name : 'Name (do not show): ' + name) : '';
    const ideas = (data.ideas || '').trim();
    const body = new URLSearchParams();
    body.set(GFORM.fields.prompt, data.prompt.trim());
    body.set(GFORM.fields.ideas, tag + (tag && ideas ? '\n\n' : '') + ideas);
    try {
      await fetch(GFORM.action, { method: 'POST', mode: 'no-cors', body });
      pform.reset(); showCredit(); status.className = 'prompt-status ok'; status.textContent = 'Got it. If we pick it, you\u2019ll see it as the Prompt of the Day.';
    } catch (err) {
      status.className = 'prompt-status err'; status.textContent = 'That didn\u2019t go through. Try again, or DM it to @wejchattin.';
    }
    submit.disabled = false;
  });
}


// ---- Motion: things move as you scroll ------------------------------------------------------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fade sections up as they come into view
const revealEls = document.querySelectorAll('[data-reveal], .section, .collage .c-item');
if ('IntersectionObserver' in window && !calm) {
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach(el => io.observe(el));
}

// Collage: pieces drift at different speeds
const drift = document.querySelectorAll('[data-speed]');
if (drift.length && !calm) {
  let ticking = false;
  const move = () => {
    drift.forEach(el => {
      const r = el.parentElement.getBoundingClientRect(), mid = r.top + r.height / 2 - innerHeight / 2;
      el.style.setProperty('--y', (mid * parseFloat(el.dataset.speed)).toFixed(1) + 'px');
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
  move();
}

// Count-up numbers ([data-count] with optional data-suffix) when they come into view
const counters = document.querySelectorAll('[data-count]');
if (counters.length && 'IntersectionObserver' in window && !calm) {
  const run = el => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1400;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (end * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const co = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); co.unobserve(e.target); } }), { threshold: 0.6 });
  counters.forEach(el => co.observe(el));
}
