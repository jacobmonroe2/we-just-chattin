// Pick a side: agree/disagree on real prompts, with the running split.
// Votes post into a Google Form (VOTES.action / VOTES.fields) and the linked Sheet is
// shared read-only by link, so the page reads the tallies back as CSV (VOTES.csv). The sheet
// can lag a vote by a moment, so your own vote is added locally until it shows up.
const VOTES = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSdFUH_o3utrBlZXoa80xBWfinghhOYvsQjhYPzf_A41v8GplQ/formResponse',
  fields: { id: 'entry.1414412701', vote: 'entry.652811255' },
  csv: 'https://docs.google.com/spreadsheets/d/1iAIkxK-YEKR55jgVtnIIRIOrFcXuAxtB2YZaF51OMwY/gviz/tq?tqx=out:csv&sheet=Form%20Responses%201'
};
const TAKES = [
  { id: 'liberation',   src: 'session',   where: 'Session 6 · Founders Library', text: 'Black Americans are further from liberation today than during slavery.' },
  { id: 'homophobic',   src: 'session',   where: 'Session 6 · Founders Library', text: 'Black women are more homophobic than Black men.' },
  { id: 'bodypos',      src: 'session',   where: 'Session 6 · Founders Library', text: 'Body positivity makes an excuse for obesity.' },
  { id: 'girlbff',      src: 'session',   where: 'Session 6 · Founders Library', text: 'It’s not okay for a guy to have a girl best friend.' },
  { id: 'whiteschools', src: 'session',   where: 'Session 4 · Founders Library', text: 'Black parents shouldn’t put their kids in white schools.' },
  { id: 'christian',    src: 'session',   where: 'Session 4 · Founders Library', text: 'Howard is a Christian school.' },
  { id: 'dl',           src: 'street',    where: 'The Yard',                      text: 'Calling a man DL is homophobic.' },
  { id: 'ancestors',    src: 'street',    where: 'The Yard',                      text: 'We’re failing our ancestors.' },
  { id: 'cheat',        src: 'street',    where: 'The Yard',                      text: 'You can be in love and still cheat.' },
  { id: 'haircut',      src: 'street',    where: 'The Yard',                      text: 'You should cut your hair for a job.' },
  { id: 'marriage',     src: 'street',    where: 'The Yard',                      text: 'Marriage is outdated.' },
  { id: 'colorism',     src: 'submitted', where: 'Submitted',                     text: 'Lightskins cannot face colorism.' },
  { id: 'bodycount',    src: 'submitted', where: 'Submitted',                     text: 'Body count shouldn’t matter.' },
  { id: 'money',        src: 'submitted', where: 'Submitted',                     text: 'Money can buy happiness.' },
  { id: 'interracial',  src: 'submitted', where: 'Submitted',                     text: 'It is anti-Black to date someone outside of our race.' },
  { id: 'gentle',       src: 'submitted', where: 'Submitted',                     text: 'Gentle parenting does not work.' }
];
const SRC_LABEL = { session: 'Put on the screen at a session', street: 'Asked on the Yard', submitted: 'Submitted by a reader' };

const root = document.getElementById('take');
if (root) {
  const $ = id => document.getElementById(id);
  const counts = {};            // id -> { agree, disagree }
  let fetchedAt = 0;
  let mine = {};
  try { mine = JSON.parse(localStorage.getItem('wjc_votes') || '{}'); } catch (e) {}
  let list = TAKES.slice();
  let i = 0;

  const tally = id => {
    const c = Object.assign({ agree: 0, disagree: 0 }, counts[id] || {});
    const m = mine[id];
    if (m && (!fetchedAt || m.at > fetchedAt - 90 * 1000)) c[m.vote] += 1;   // too fresh to be in the sheet yet
    return c;
  };

  const render = () => {
    const t = list[i];
    $('take-num').textContent = '#' + (i + 1);
    $('take-where').textContent = t.where;
    $('take-text').textContent = t.text;
    $('take-src').textContent = SRC_LABEL[t.src] || '';
    const m = mine[t.id];
    root.querySelectorAll('.vote').forEach(b => { b.classList.toggle('picked', !!m && m.vote === b.dataset.vote); b.disabled = !!m; });
    $('take-hint').textContent = m ? 'Locked in. Next one \u2192' : 'Pick a side to see the split';
    const s = $('split'); s.hidden = !m;
    if (m) {
      const c = tally(t.id), n = c.agree + c.disagree;
      const pa = n ? Math.round(c.agree / n * 100) : 0;
      $('split-yes').style.width = pa + '%';
      $('split-y').textContent = pa + '% agree';
      $('split-n').textContent = (100 - pa) + '% disagree';
      $('split-count').textContent = n === 1 ? 'You’re the first vote.' : n + ' votes' + (VOTES.csv ? '' : ' so far on this device');
    }
    const dots = $('take-dots'); dots.innerHTML = '';
    list.forEach((_, k) => { const d = document.createElement('button'); d.type = 'button'; d.className = 'dot' + (k === i ? ' on' : ''); d.setAttribute('aria-label', 'Prompt ' + (k + 1)); d.addEventListener('click', () => { i = k; render(); }); dots.appendChild(d); });
  };

  const go = d => { i = (i + d + list.length) % list.length; render(); };
  document.querySelector('.take-arrow.prev').addEventListener('click', () => go(-1));
  document.querySelector('.take-arrow.next').addEventListener('click', () => go(1));
  document.addEventListener('keydown', e => { if (e.target.closest('input, textarea')) return; if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });

  document.querySelectorAll('.takes-tabs [data-filter]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.takes-tabs [data-filter]').forEach(x => x.setAttribute('aria-selected', x === b));
    const f = b.dataset.filter; list = f === 'all' ? TAKES.slice() : TAKES.filter(t => t.src === f); i = 0; render();
  }));

  root.querySelectorAll('.vote').forEach(b => b.addEventListener('click', () => {
    const t = list[i]; if (mine[t.id]) return;
    mine[t.id] = { vote: b.dataset.vote, at: Date.now() };
    try { localStorage.setItem('wjc_votes', JSON.stringify(mine)); } catch (e) {}
    render();
    if (VOTES.action) {
      const body = new URLSearchParams(); body.set(VOTES.fields.id, t.id); body.set(VOTES.fields.vote, b.dataset.vote);
      fetch(VOTES.action, { method: 'POST', mode: 'no-cors', body }).catch(() => {});
    }
  }));

  render();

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
