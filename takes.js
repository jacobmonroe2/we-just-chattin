// Prompt of the Day: one prompt a day, like a daily word game.
// Vote agree or disagree, then the split shows, plus your streak, a countdown to tomorrow's
// prompt and a result to share. Past days stay open in the archive below.
//
// Votes post into a Google Form (VOTES.action / VOTES.fields) and the linked Sheet is
// shared read-only by link, so the page reads the tallies back as CSV (VOTES.csv). The sheet
// can lag a vote by a moment, so your own vote is added locally until it shows up.
const VOTES = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSdFUH_o3utrBlZXoa80xBWfinghhOYvsQjhYPzf_A41v8GplQ/formResponse',
  fields: { id: 'entry.1414412701', vote: 'entry.652811255' },
  csv: 'https://docs.google.com/spreadsheets/d/1iAIkxK-YEKR55jgVtnIIRIOrFcXuAxtB2YZaF51OMwY/gviz/tq?tqx=out:csv&sheet=Form%20Responses%201'
};

// Day 1 is LAUNCH; each new day (Washington, DC time) moves one step down this list.
// To schedule a community prompt, add it with by: 'First L.' and it shows "Submitted by First L."
// When the list runs out it starts again from the top, so keep adding to the end.
// Every id must be unique and never change, because votes are counted by id.
const LAUNCH = '2026-12-09';
const TAKES = [
  { id: 'liberation',   text: 'Black Americans are further from liberation today than during slavery.', where: 'Asked at Session 6' },
  { id: 'money',        text: 'Money can buy happiness.' },
  { id: 'girlbff',      text: 'It’s not okay for a guy to have a girl best friend.', where: 'Asked at Session 6' },
  { id: 'marriage',     text: 'Marriage is outdated.', where: 'Asked on the Yard' },
  { id: 'gentle',       text: 'Gentle parenting does not work.' },
  { id: 'cheat',        text: 'You can be in love and still cheat.', where: 'Asked on the Yard' },
  { id: 'haircut',      text: 'You should cut your hair for a job.', where: 'Asked on the Yard' },
  { id: 'bodycount',    text: 'Body count shouldn’t matter.' },
  { id: 'christian',    text: 'Howard is a Christian school.', where: 'Asked at Session 4' },
  { id: 'bodypos',      text: 'Body positivity makes an excuse for obesity.', where: 'Asked at Session 6' },
  { id: 'ancestors',    text: 'We’re failing our ancestors.', where: 'Asked on the Yard' },
  { id: 'colorism',     text: 'Lightskins cannot face colorism.' },
  { id: 'whiteschools', text: 'Black parents shouldn’t put their kids in white schools.', where: 'Asked at Session 4' },
  { id: 'dl',           text: 'Calling a man DL is homophobic.', where: 'Asked on the Yard' },
  { id: 'interracial',  text: 'It is anti-Black to date someone outside of our race.' },
  { id: 'homophobic',   text: 'Black women are more homophobic than Black men.', where: 'Asked at Session 6' }
];

const card = document.getElementById('daily');
if (card) {
  const $ = id => document.getElementById(id);
  const TZ = 'America/New_York';
  const DAY = 86400000;

  // --- dates, all in DC time -------------------------------------------------------------
  const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const dayNum = s => Math.floor(Date.parse(s + 'T12:00:00Z') / DAY);          // whole days since 1970
  const todayN = () => dayNum(ymd(new Date())) - dayNum(LAUNCH) + 1;            // Prompt #1 on launch day
  const dateOf = n => new Date((dayNum(LAUNCH) + n - 1) * DAY + 12 * 3600000);  // noon UTC that day
  const pretty = n => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(dateOf(n));
  const short = n => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(dateOf(n));
  const takeFor = n => TAKES[((n - 1) % TAKES.length + TAKES.length) % TAKES.length];

  // --- votes ------------------------------------------------------------------------------
  const counts = {};            // id -> { agree, disagree } from the sheet
  let fetchedAt = 0;
  let mine = {};                // id -> { vote, at, day }
  try { mine = JSON.parse(localStorage.getItem('wjc_votes') || '{}'); } catch (e) {}
  const save = () => { try { localStorage.setItem('wjc_votes', JSON.stringify(mine)); } catch (e) {} };

  const tally = id => {
    const c = Object.assign({ agree: 0, disagree: 0 }, counts[id] || {});
    const m = mine[id];
    if (m && (!fetchedAt || m.at > fetchedAt - 90 * 1000)) c[m.vote] += 1;   // too fresh to be in the sheet yet
    return c;
  };
  const pct = id => { const c = tally(id), n = c.agree + c.disagree; return { n, agree: n ? Math.round(c.agree / n * 100) : 0 }; };

  // Streak: days in a row you voted on that day's prompt, counting back from today (or yesterday,
  // so a streak isn't lost before you've had the chance to vote today).
  const streak = () => {
    const voted = new Set(Object.values(mine).filter(m => m.day).map(m => m.day));
    let n = todayN(); if (!voted.has(n)) n -= 1;
    let s = 0; while (n >= 1 && voted.has(n)) { s++; n--; }
    return s;
  };

  // --- render -----------------------------------------------------------------------------
  let showing = todayN();

  const credit = t => t.by ? 'Submitted by ' + t.by : '';

  const render = () => {
    const today = todayN(), n = showing, t = takeFor(n), m = mine[t.id];
    $('daily-num').textContent = '#' + n;
    $('daily-date').textContent = pretty(n);
    $('daily-text').textContent = t.text;
    $('daily-by').textContent = credit(t);
    $('daily-by').hidden = !credit(t);
    $('daily-back').hidden = n === today;

    card.querySelectorAll('.vote').forEach(b => { b.classList.toggle('picked', !!m && m.vote === b.dataset.vote); b.disabled = !!m; });
    const res = $('daily-result'); res.hidden = !m;
    if (m) {
      const p = pct(t.id), mineP = m.vote === 'agree' ? p.agree : 100 - p.agree;
      $('split-yes').style.width = p.agree + '%';
      $('split-y').textContent = p.agree + '% agree';
      $('split-n').textContent = (100 - p.agree) + '% disagree';
      $('split-count').textContent = p.n === 1 ? 'You’re the first vote.' : p.n.toLocaleString() + ' votes';
      $('daily-verdict').textContent = p.n <= 1 ? 'You set the tone. Check back to see who joins you.'
        : mineP > 50 ? 'You’re with the majority: ' + mineP + '% voted like you.'
        : mineP === 50 ? 'Dead even. The room is split right down the middle.'
        : 'Unpopular opinion: only ' + mineP + '% voted like you.';
    }
    const s = streak();
    $('daily-streak').textContent = s;
    $('daily-streak-label').textContent = s === 1 ? 'day streak' : 'day streak';
    $('daily-share').hidden = !m;
    renderArchive();
  };

  const renderArchive = () => {
    const today = todayN(), list = $('archive-list'), wrap = $('archive');
    list.innerHTML = '';
    for (let n = today - 1; n >= Math.max(1, today - 30); n--) {
      const t = takeFor(n), m = mine[t.id], li = document.createElement('li');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'arch-item' + (n === showing ? ' on' : '');
      const meta = document.createElement('span'); meta.className = 'arch-meta'; meta.textContent = '#' + n + ' · ' + short(n);
      const txt = document.createElement('span'); txt.className = 'arch-text'; txt.textContent = t.text;
      const out = document.createElement('span'); out.className = 'arch-out';
      out.textContent = m ? (m.vote === 'agree' ? 'You agreed · ' : 'You disagreed · ') + pct(t.id).agree + '% agree' : 'Vote';
      b.append(meta, txt, out);
      b.addEventListener('click', () => { showing = n; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      li.appendChild(b); list.appendChild(li);
    }
    wrap.hidden = today <= 1;
  };

  // Countdown to the next prompt (midnight in DC)
  const tick = () => {
    const now = new Date(), parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(now);
    const get = k => +parts.find(p => p.type === k).value % 24;
    let left = 86400 - (get('hour') * 3600 + get('minute') * 60 + get('second'));
    const h = Math.floor(left / 3600), mi = Math.floor(left % 3600 / 60), se = left % 60;
    $('daily-next').textContent = [h, mi, se].map(x => String(x).padStart(2, '0')).join(':');
    if (todayN() !== render.day) { const wasToday = showing === render.day; render.day = todayN(); if (wasToday) showing = render.day; render(); }
  };

  // --- actions ----------------------------------------------------------------------------
  card.querySelectorAll('.vote').forEach(b => b.addEventListener('click', () => {
    const n = showing, t = takeFor(n); if (mine[t.id]) return;
    mine[t.id] = { vote: b.dataset.vote, at: Date.now(), day: n };
    save(); render();
    if (VOTES.action) {
      const body = new URLSearchParams(); body.set(VOTES.fields.id, t.id); body.set(VOTES.fields.vote, b.dataset.vote);
      fetch(VOTES.action, { method: 'POST', mode: 'no-cors', body }).catch(() => {});
    }
  }));

  $('daily-back').addEventListener('click', () => { showing = todayN(); render(); });

  $('daily-share').addEventListener('click', async () => {
    const n = showing, t = takeFor(n), m = mine[t.id]; if (!m) return;
    const p = pct(t.id), mineP = m.vote === 'agree' ? p.agree : 100 - p.agree;
    const blocks = Math.round(p.agree / 10);
    const text = 'We Just Chattin · Prompt of the Day #' + n + '\n“' + t.text + '”\n'
      + (m.vote === 'agree' ? 'I agreed' : 'I disagreed') + (p.n > 1 ? ' with ' + mineP + '% of people' : '') + '\n'
      + '🟨'.repeat(blocks) + '⬛'.repeat(10 - blocks) + ' ' + p.agree + '% agree\n'
      + location.href.split('#')[0].split('?')[0];
    const note = $('daily-shared');
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); note.textContent = 'Copied. Paste it anywhere.';
    } catch (e) { note.textContent = ''; return; }
    note.hidden = false; setTimeout(() => { note.hidden = true; }, 2500);
  });

  render.day = todayN();
  render();
  tick(); setInterval(tick, 1000);

  if (VOTES.csv) {
    fetch(VOTES.csv, { cache: 'no-store' }).then(r => r.text()).then(csv => {
      const rows = csv.split(/\r?\n/).slice(1);
      rows.forEach(line => {
        const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g); if (!cells) return;
        const v = cells.map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
        const id = v[1], vote = (v[2] || '').toLowerCase();
        if (!id || (vote !== 'agree' && vote !== 'disagree')) return;
        counts[id] = counts[id] || { agree: 0, disagree: 0 }; counts[id][vote] += 1;
      });
      fetchedAt = Date.now(); render();
    }).catch(() => {});
  }
}
