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
// Add watch: '<Instagram or TikTok link>' and voters get a "See what people said" link after they vote.
// Add sides: { agree: 'what someone said', disagree: 'what someone said', from: 'Session 6' } to show
// "Heard in the room": one real line from each side, after people vote. Leave it out until you have real quotes.
// When the list runs out it starts again from the top, so keep adding to the end.
// Every id must be unique and never change, because votes are counted by id.
// After adding or editing prompts, run `python3 scripts/share-cards.py` so each one gets its own
// share link (p/<id>.html) with a preview image showing the prompt. Until then, sharing that
// prompt falls back to a plain link to takes.html.
const LAUNCH = '2026-12-09';
const TAKES = [
  { id: 'liberation',   text: 'Black Americans are further from liberation today than during slavery.', where: 'Asked at Session 6' },
  { id: 'money',        text: 'Money can buy happiness.' },
  { id: 'girlbff',      text: 'It’s not okay for a guy to have a girl best friend.', where: 'Asked at Session 6' },
  { id: 'marriage',     text: 'Marriage is outdated.', where: 'Asked on the Yard' },
  { id: 'gentle',       text: 'Gentle parenting does not work.' },
  { id: 'cheat',        text: 'You can be in love and still cheat.', where: 'Asked on the Yard' },
  { id: 'haircut',      text: 'You should cut your hair for a job.', where: 'Asked on the Yard' },
  { id: 'artist', text: 'You should separate the art from the artist.' },
  { id: 'christian',    text: 'Howard is a Christian school.', watch: 'https://www.instagram.com/p/Dd2MfcsCVTS/' },
  { id: 'ancestors',    text: 'We’re failing our ancestors.', watch: 'https://www.instagram.com/p/DfiIDP9m0dR/' },
  { id: 'colorism',     text: 'Lightskins cannot face colorism.' },
  { id: 'whiteschools', text: 'Black parents shouldn’t put their kids in white schools.', where: 'Asked at Session 4' },
  { id: 'dl',           text: 'Calling a man DL is homophobic.', watch: 'https://www.instagram.com/p/DfQP0urEiLd/' },
  { id: 'interracial',  text: 'It is anti-Black to date someone outside of our race.' },
  { id: 'publicfigures', text: 'Public figures have a duty to speak on politics.' },
  { id: 'genderroles', text: 'We don’t need gender roles.' },
  { id: 'fathers', text: 'Fathers should have a say in abortion decisions.' },
  { id: 'gta6', text: 'GTA 6 over-sexualizes women.' },
  { id: 'morals', text: 'You cannot have strong morals without religion.' },
  { id: 'straighthair', text: 'It’s anti-Black to straighten your hair.' },
  { id: 'takeback', text: 'It’s not wrong to take someone back who cheated.' },
  { id: 'attractive', text: 'Attractiveness gets you further than intelligence.' },
  { id: 'billionaires', text: 'Billionaires can’t be ethical.' },
  { id: 'morality', text: 'Morality comes from religion.' }
];

// ============================================================================================
// The daily loop: anticipation (today's prompt, tomorrow's countdown) → participation (vote,
// then guess what % of people agree: "Read the Room") → discovery (the live split, how close
// your guess is) → social (share) → return (your final score lands tomorrow, points, rank, streak).
//
// Scoring: when the day ends, your guess is scored against that prompt's final split.
// Points = 100 − 4 × (how far off you were), never below 0. Needs at least 3 votes to score.
// ============================================================================================
const POD = (() => {
  const TZ = 'America/New_York';
  const DAY = 86400000;
  const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const dayNum = s => Math.floor(Date.parse(s + 'T12:00:00Z') / DAY);
  const todayN = () => dayNum(ymd(new Date())) - dayNum(LAUNCH) + 1;
  const dateOf = n => new Date((dayNum(LAUNCH) + n - 1) * DAY + 12 * 3600000);
  const pretty = n => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(dateOf(n));
  const short = n => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(dateOf(n));
  const takeFor = n => TAKES[((n - 1) % TAKES.length + TAKES.length) % TAKES.length];

  const counts = {};
  let fetchedAt = 0;
  let mine = {};
  try { mine = JSON.parse(localStorage.getItem('wjc_votes') || '{}'); } catch (e) {}
  const save = () => { try { localStorage.setItem('wjc_votes', JSON.stringify(mine)); } catch (e) {} };

  const tally = id => {
    const c = Object.assign({ agree: 0, disagree: 0 }, counts[id] || {});
    const m = mine[id];
    if (m && (!fetchedAt || m.at > fetchedAt - 90 * 1000)) c[m.vote] += 1;
    return c;
  };
  const pct = id => { const c = tally(id), n = c.agree + c.disagree; return { n, agree: n ? Math.round(c.agree / n * 100) : 0 }; };
  const myShare = id => { const m = mine[id], p = pct(id); return m ? (m.vote === 'agree' ? p.agree : 100 - p.agree) : 0; };

  const streak = () => {
    const voted = new Set(Object.values(mine).filter(m => m.day).map(m => m.day));
    let n = todayN(); if (!voted.has(n)) n -= 1;
    let s = 0; while (n >= 1 && voted.has(n)) { s++; n--; }
    return s;
  };
  const votedToday = () => !!mine[takeFor(todayN()).id];
  const MILESTONES = [3, 7, 14, 30, 50, 100, 365];

  const nextMilestone = s => MILESTONES.find(x => x > s);

  const vote = (n, choice) => {
    const t = takeFor(n); if (mine[t.id]) return false;
    mine[t.id] = { vote: choice, at: Date.now(), day: n }; save();
    if (VOTES.action) {
      const body = new URLSearchParams(); body.set(VOTES.fields.id, t.id); body.set(VOTES.fields.vote, choice);
      fetch(VOTES.action, { method: 'POST', mode: 'no-cors', body, keepalive: true }).catch(() => {});
    }
    return true;
  };

  // Seconds until midnight in DC (when the next prompt drops)
  const secondsLeft = () => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date());
    const get = k => +parts.find(p => p.type === k).value % 24;
    return 86400 - (get('hour') * 3600 + get('minute') * 60 + get('second'));
  };
  const clock = left => [Math.floor(left / 3600), Math.floor(left % 3600 / 60), left % 60].map(x => String(x).padStart(2, '0')).join(':');
  const hm = left => { const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60); return h ? h + 'h ' + m + 'm' : m + 'm'; };

  const listeners = [];
  let done = !VOTES.csv;
  const waiting = [];
  const loadCounts = () => {
    if (!VOTES.csv) return;
    fetch(VOTES.csv, { cache: 'no-store' }).then(r => r.text()).then(csv => {
      csv.split(/\r?\n/).slice(1).forEach(line => {
        const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g); if (!cells) return;
        const v = cells.map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
        const id = v[1], vote = (v[2] || '').toLowerCase();
        if (!id || (vote !== 'agree' && vote !== 'disagree')) return;
        counts[id] = counts[id] || { agree: 0, disagree: 0 }; counts[id][vote] += 1;
      });
      fetchedAt = Date.now(); finalize(); listeners.forEach(f => f());
    }).catch(() => {}).finally(() => { done = true; waiting.splice(0).forEach(f => f()); });
  };
  // Run f once the tallies are in, or after ms if the sheet is slow
  const whenCounts = (f, ms) => {
    if (done) return f();
    waiting.push(f);
    setTimeout(() => { const i = waiting.indexOf(f); if (i > -1) { waiting.splice(i, 1); f(); } }, ms);
  };

  // Sharing sends just a link. Each prompt has its own page, p/<id>.html, whose preview image
  // shows that prompt (made by scripts/share-cards.py). If a prompt has no card yet, the link
  // falls back to takes.html. The check runs ahead of time so the tap can open the share sheet
  // straight away (iPhones refuse a share sheet that opens after a network wait).
  const pageUrl = () => new URL('takes.html', location.href).href.split(/[?#]/)[0];
  const cardUrl = id => new URL('p/' + id + '.html', location.href).href.split(/[?#]/)[0];
  const hasCard = {};
  const checkCard = n => {
    const id = takeFor(n).id; if (id in hasCard) return;
    hasCard[id] = true;
    fetch(cardUrl(id), { method: 'HEAD' }).then(r => { hasCard[id] = r.ok; }).catch(() => {});
  };
  const shareUrl = n => { const id = takeFor(n).id; return hasCard[id] === false ? pageUrl() : cardUrl(id); };
  const send = async (url, note) => {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ url }); return; }
      await navigator.clipboard.writeText(url);
      if (note) { note.textContent = 'Link copied. Paste it anywhere.'; note.hidden = false; setTimeout(() => { note.hidden = true; }, 2500); }
    } catch (e) {}
  };

  // ---- Read the Room ------------------------------------------------------------------------
  const MIN_VOTES = 3;
  const points = diff => Math.max(0, 100 - 4 * diff);
  const tier = diff => diff <= 3 ? { name: 'Bullseye', icon: '🎯' } : diff <= 8 ? { name: 'Close', icon: '🔥' }
    : diff <= 15 ? { name: 'Not bad', icon: '👀' } : { name: 'Way off', icon: '😬' };
  const RANKS = [[0, 'New to the room'], [150, 'Listener'], [400, 'Room reader'], [800, 'Mind reader'], [1500, 'Pulse of the people']];

  const setGuess = (id, g) => { if (!mine[id]) return; mine[id].guess = Math.max(0, Math.min(100, Math.round(g))); save(); };
  const needsGuess = (id, n) => { const m = mine[id]; return !!m && m.guess == null && m.day === n && n === todayN(); };

  // Once a prompt's day is over (and the tallies are in), lock its final split into your record
  const finalize = () => {
    if (!fetchedAt) return;
    let changed = false;
    Object.keys(mine).forEach(id => {
      const m = mine[id];
      if (m.guess == null || m.final != null || !m.day || m.day >= todayN()) return;
      const p = pct(id); m.final = p.agree; m.n = p.n; changed = true;
    });
    if (changed) save();
  };

  // Your score for one prompt: final once its day is over, live (so far) today
  const scoreFor = id => {
    const m = mine[id]; if (!m || m.guess == null) return null;
    if (m.final != null) {
      if (m.n < MIN_VOTES) return { done: true, unscored: true, actual: m.final, guess: m.guess };
      const diff = Math.abs(m.guess - m.final);
      return { done: true, actual: m.final, guess: m.guess, diff, pts: points(diff), tier: tier(diff) };
    }
    const p = pct(id), diff = Math.abs(m.guess - p.agree);
    return { done: false, actual: p.agree, guess: m.guess, diff, n: p.n, tier: tier(diff) };
  };
  const total = () => Object.keys(mine).reduce((a, id) => { const s = scoreFor(id); return a + (s && s.done && !s.unscored ? s.pts : 0); }, 0);
  const rank = () => {
    const pts = total(); let i = 0; while (i + 1 < RANKS.length && pts >= RANKS[i + 1][0]) i++;
    const next = RANKS[i + 1], from = RANKS[i][0];
    return { pts, name: RANKS[i][1], next: next ? next[1] : null, toNext: next ? next[0] - pts : 0,
             progress: next ? (pts - from) / (next[0] - from) : 1 };
  };
  const yesterday = () => { const n = todayN() - 1; if (n < 1) return null; const t = takeFor(n), m = mine[t.id]; if (!m || m.day !== n) return null; const sc = scoreFor(t.id); return sc && sc.done ? Object.assign({ n, t }, sc) : null; };

  // Count a number up from 0 for the reveal
  const countUp = (el, to, suffix, ms) => {
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e) + suffix; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  return { todayN, pretty, short, takeFor, mine: () => mine, pct, myShare, streak, votedToday, nextMilestone,
           vote, secondsLeft, clock, hm, loadCounts, whenCounts, MILESTONES, setGuess, needsGuess, finalize, scoreFor, rank, yesterday, onCounts: f => listeners.push(f), checkCard, shareUrl, send, countUp };
})();

// ---- Home page: today's prompt with the vote right there -------------------------------------
const home = document.getElementById('home-pod');
if (home) {
  const $ = id => document.getElementById(id);
  const n = POD.todayN(), t = POD.takeFor(n);
  $('hp-num').textContent = '#' + n;
  $('hp-text').textContent = t.text;
  const paint = () => {
    const m = POD.mine()[t.id], s = POD.streak();
    $('hp-streak').hidden = s < 1;
    $('hp-streak-n').textContent = s;
    $('hp-votes').hidden = !!m;
    $('hp-done').hidden = !m;
    if (m) {
      const link = $('hp-done').querySelector('a');
      if (POD.needsGuess(t.id, n)) { $('hp-you').textContent = 'You ' + (m.vote === 'agree' ? 'agreed' : 'disagreed') + '. One more step:'; link.textContent = 'Read the room →'; link.href = 'takes.html#reveal'; }
      else { const sc = POD.scoreFor(t.id); $('hp-you').textContent = sc ? 'You guessed ' + sc.guess + '% · ' + sc.actual + '% so far' : (m.vote === 'agree' ? 'You agreed' : 'You disagreed'); link.textContent = 'See the results →'; link.href = 'takes.html'; }
    }
    const y = POD.yesterday(), yd = $('hp-yday');
    yd.hidden = !y;
    if (y) yd.textContent = y.unscored ? 'Yesterday: not enough votes to score' : 'Yesterday: ' + y.tier.icon + ' ' + y.tier.name + ' · +' + y.pts + ' pts';
  };
  home.querySelectorAll('.hp-vote').forEach(b => b.addEventListener('click', () => {
    POD.vote(n, b.dataset.vote);
    b.classList.add('picked');
    setTimeout(() => { location.href = 'takes.html#reveal'; }, 260);
  }));
  const tick = () => { $('hp-next').textContent = POD.hm(POD.secondsLeft()); };
  POD.onCounts(paint); paint(); tick(); setInterval(tick, 30000); POD.loadCounts();

  // Full-screen game pop-up: shows on arrival until you vote or close it (once per day)
  const ov = $('pod-overlay');
  if (ov) {
    const key = 'wjc_pop_closed', today = String(n);
    let closed = ''; try { closed = localStorage.getItem(key) || ''; } catch (e) {}
    $('ov-num').textContent = '#' + n;
    $('ov-text').textContent = t.text;
    const s = POD.streak(); $('ov-streak').hidden = s < 1; $('ov-streak-n').textContent = s;
    const close = () => {
      try { localStorage.setItem(key, today); } catch (e) {}
      ov.classList.add('is-leaving'); document.documentElement.classList.remove('ov-open');
      setTimeout(() => { ov.hidden = true; }, 450);
    };
    if (!POD.mine()[t.id] && closed !== today) {
      ov.hidden = false; document.documentElement.classList.add('ov-open');
      requestAnimationFrame(() => ov.classList.add('is-in'));
      setTimeout(() => ov.querySelector('.ov-vote').focus({ preventScroll: true }), 500);
    }
    $('ov-close').addEventListener('click', close);
    $('ov-skip').addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) close(); });
    ov.querySelectorAll('.ov-vote').forEach(b => b.addEventListener('click', () => {
      POD.vote(n, b.dataset.vote); b.classList.add('picked');
      setTimeout(() => { location.href = 'takes.html#reveal'; }, 260);
    }));
  }
}

// ---- Prompt of the Day page -----------------------------------------------------------------
const card = document.getElementById('daily');
if (card) {
  const $ = id => document.getElementById(id);
  let showing = POD.todayN();
  let reveal = location.hash === '#reveal';
  if (reveal) history.replaceState(null, '', location.pathname);

  // Arriving from a shared link (p/<id>.html): #p=<id> opens that prompt (its most recent day so
  // far), and &v=agree or &v=disagree casts the vote they tapped on the share page.
  const fromLink = new URLSearchParams(location.hash.slice(1));
  if (fromLink.get('p')) {
    const id = fromLink.get('p'), v = fromLink.get('v'), today = POD.todayN();
    for (let n = today; n >= 1 && n > today - TAKES.length; n--) if (POD.takeFor(n).id === id) { showing = n; break; }
    if (POD.takeFor(showing).id === id && (v === 'agree' || v === 'disagree') && POD.vote(showing, v) && showing !== today) reveal = true;
    history.replaceState(null, '', location.pathname);
  }
  const credit = t => t.by ? 'Submitted by ' + t.by : '';

  // Guess slider
  const range = $('guess-range'), out = $('guess-out');
  const showGuess = () => { out.textContent = range.value + '%'; range.style.setProperty('--v', range.value + '%'); };
  range.addEventListener('input', showGuess);

  const render = () => {
    const today = POD.todayN(), n = showing, t = POD.takeFor(n), m = POD.mine()[t.id];
    POD.checkCard(n);
    $('daily-num').textContent = '#' + n;
    $('daily-date').textContent = POD.pretty(n);
    $('daily-text').textContent = t.text;
    $('daily-by').textContent = credit(t);
    $('daily-by').hidden = !credit(t);
    $('daily-back').hidden = n === today;
    card.classList.toggle('voted', !!m);

    // Yesterday's score, on today's prompt only
    const y = POD.yesterday(), yd = $('daily-yday');
    yd.hidden = !(y && n === today);
    if (y) {
      yd.innerHTML = '';
      const a = document.createElement('span'); a.className = 'yday-label'; a.textContent = 'Yesterday';
      const b = document.createElement('strong');
      b.textContent = y.unscored ? 'Not enough votes to score' : y.tier.icon + ' ' + y.tier.name + ' · +' + y.pts + ' pts';
      const c = document.createElement('small');
      c.textContent = y.unscored ? '' : 'You guessed ' + y.guess + '%, final was ' + y.actual + '%';
      yd.append(a, b, c);
      yd.onclick = e => { e.preventDefault(); showing = y.n; render(); };
    }

    card.querySelectorAll('.vote').forEach(b => { b.classList.toggle('picked', !!m && m.vote === b.dataset.vote); b.disabled = !!m; });
    const guessing = !!m && POD.needsGuess(t.id, n);
    $('daily-guess').hidden = !guessing;
    if (guessing && !render.guessShown) { range.value = 50; showGuess(); render.guessShown = true; }
    const res = $('daily-result'); res.hidden = !m || guessing;
    if (m && !guessing) {
      const p = POD.pct(t.id), mineP = POD.myShare(t.id);
      $('daily-verdict').textContent = p.n <= 1 ? 'You’re the first vote. Check back to see who joins you.'
        : mineP > 50 ? mineP + '% voted like you.'
        : mineP === 50 ? 'The room is split right down the middle.'
        : 'Only ' + mineP + '% voted like you.';
      $('split-count').textContent = p.n <= 1 ? '' : p.n.toLocaleString() + ' votes';
      if (reveal) {
        reveal = false;
        const bar = $('split-yes'); bar.style.transition = 'none'; bar.style.width = '0%';
        res.classList.remove('pop'); void res.offsetWidth; res.classList.add('pop');
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = ''; bar.style.width = p.agree + '%'; }));
        POD.countUp($('split-y'), p.agree, '% agree', 900);
        POD.countUp($('split-n'), 100 - p.agree, '% disagree', 900);
      } else {
        $('split-yes').style.width = p.agree + '%';
        $('split-y').textContent = p.agree + '% agree';
        $('split-n').textContent = (100 - p.agree) + '% disagree';
      }

      // Read the Room score
      const sc = POD.scoreFor(t.id), box = $('daily-score');
      box.hidden = !sc;
      if (sc) {
        $('score-guess').textContent = sc.guess + '%';
        $('score-actual-label').textContent = sc.done ? 'Final' : 'So far';
        $('score-actual').textContent = sc.actual + '%';
        $('score-diff').textContent = sc.diff;
        box.className = 'pod-score' + (sc.done && !sc.unscored ? ' is-final' : '');
        $('score-line').textContent = sc.unscored ? 'Not enough votes that day to score.'
          : sc.done ? sc.tier.icon + ' ' + sc.tier.name + ' · +' + sc.pts + ' points'
          : sc.tier.icon + ' ' + sc.tier.name + ' so far. Your final score lands tomorrow, when voting closes.';
      }
      const sides = $('daily-sides');
      sides.hidden = !t.sides;
      if (t.sides) {
        $('side-agree').textContent = '“' + t.sides.agree + '”';
        $('side-disagree').textContent = '“' + t.sides.disagree + '”';
        $('sides-from').textContent = t.sides.from ? 'Heard at ' + t.sides.from : 'Heard in the room';
        sides.classList.toggle('mine-agree', m.vote === 'agree');
        sides.classList.toggle('mine-disagree', m.vote === 'disagree');
      }
      const w = $('daily-watch'); w.hidden = !t.watch; if (t.watch) w.href = t.watch;
      const r = POD.rank();
      $('rank-name').textContent = r.name;
      $('rank-fill').style.width = Math.round(r.progress * 100) + '%';
      $('rank-line').textContent = r.pts + ' pts' + (r.next ? ' · ' + r.toNext + ' to ' + r.next : ' · top rank');
    }
    const s = POD.streak(), goal = POD.nextMilestone(s);
    $('daily-streak').textContent = s;
    $('daily-goal').textContent = s === 0 ? 'Vote daily to start a streak'
      : goal ? (goal - s) + ' more ' + (goal - s === 1 ? 'day' : 'days') + ' to ' + goal : 'Legend status';
    renderArchive();
  };

  const renderArchive = () => {
    const today = POD.todayN(), list = $('archive-list'), wrap = $('archive');
    list.innerHTML = '';
    for (let n = today - 1; n >= Math.max(1, today - 30); n--) {
      const t = POD.takeFor(n), m = POD.mine()[t.id], li = document.createElement('li');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'arch-item' + (n === showing ? ' on' : '');
      const meta = document.createElement('span'); meta.className = 'arch-meta'; meta.textContent = '#' + n + ' · ' + POD.short(n);
      const txt = document.createElement('span'); txt.className = 'arch-text'; txt.textContent = t.text;
      const out = document.createElement('span'); out.className = 'arch-out';
      const sc = m && POD.scoreFor(t.id);
      out.textContent = !m ? 'Vote' : sc && sc.done && !sc.unscored ? sc.tier.icon + ' +' + sc.pts + ' pts · ' + sc.actual + '% agree'
        : (m.vote === 'agree' ? 'You agreed · ' : 'You disagreed · ') + POD.pct(t.id).agree + '% agree';
      b.append(meta, txt, out);
      b.addEventListener('click', () => { showing = n; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      li.appendChild(b); list.appendChild(li);
    }
    wrap.hidden = today <= 1;
  };

  const tick = () => {
    $('daily-next').textContent = POD.clock(POD.secondsLeft());
    if (POD.todayN() !== render.day) { const wasToday = showing === render.day; render.day = POD.todayN(); if (wasToday) showing = render.day; POD.finalize(); render(); }
  };

  // A small buzz on phones (only after a real tap)
  const buzz = p => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); };

  card.querySelectorAll('.vote').forEach(b => b.addEventListener('click', () => {
    if (!POD.vote(showing, b.dataset.vote)) return;
    buzz(25);
    if (showing !== POD.todayN()) reveal = true;   // past prompts skip the guess
    render(); celebrate();
  }));
  $('guess-lock').addEventListener('click', () => {
    const t = POD.takeFor(showing); POD.setGuess(t.id, +range.value);
    buzz([20, 40, 20]); reveal = true; render.guessShown = false; render();
  });
  $('daily-back').addEventListener('click', () => { showing = POD.todayN(); render(); });
  $('daily-share').addEventListener('click', () => POD.send(POD.shareUrl(showing), $('daily-shared')));

  // A streak milestone (3, 7, 14, 30...) gets confetti and a shout-out, once per milestone
  const celebrate = () => {
    const s = POD.streak();
    if (!POD.MILESTONES.includes(s)) return;
    let seen = ''; try { seen = localStorage.getItem('wjc_cheered') || ''; } catch (e) {}
    if (seen.split(',').includes(String(s))) return;
    try { localStorage.setItem('wjc_cheered', seen ? seen + ',' + s : String(s)); } catch (e) {}
    const msg = $('daily-milestone'); msg.textContent = '🔥 ' + s + '-day streak!'; msg.hidden = false;
    setTimeout(() => { msg.hidden = true; }, 3200);
    buzz([30, 60, 30]);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    const colors = ['#ffd400', '#ffffff', '#ffd400', '#f4f1ea'];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.4 + 's';
      p.style.animationDuration = 1.6 + Math.random() * 1.4 + 's';
      p.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--spin', (Math.random() * 720 - 360) + 'deg');
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3500);
  };

  render.day = POD.todayN();
  tick(); setInterval(tick, 1000);
  POD.loadCounts();
  if (reveal) { card.classList.add('loading'); POD.whenCounts(() => { card.classList.remove('loading'); render(); POD.onCounts(render); }, 1800); }
  else { render(); POD.onCounts(render); }
}
