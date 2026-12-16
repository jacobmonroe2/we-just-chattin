#!/usr/bin/env python3
"""Make a share card for every Prompt of the Day.

For each prompt in TAKES (takes.js) this writes:
  assets/og/p/<id>.png  the 1200x630 preview image, showing the prompt itself
  p/<id>.html           the link people share; its preview is that image, and its
                        Agree / Disagree buttons open the prompt on takes.html and vote

Run it from the repo root after adding or editing prompts in takes.js:
  python3 scripts/share-cards.py

Needs Google Chrome (set CHROME=/path/to/chrome if it isn't in the usual place).
"""
import html, json, os, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://wejchattin.com/'
CHROME = os.environ.get('CHROME') or next((p for p in [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    shutil.which('google-chrome') or '', shutil.which('chromium') or '', shutil.which('chromium-browser') or '',
] if p and os.path.exists(p)), None)


def read_takes():
    src = (ROOT / 'takes.js').read_text()
    block = src[src.index('const TAKES = ['):]
    block = block[:block.index('];')]
    takes = []
    for m in re.finditer(r"\{\s*id:\s*'([^']+)',\s*text:\s*'((?:[^'\\]|\\.)*)'", block):
        text = m.group(2).replace("\\'", "'")
        takes.append({'id': m.group(1), 'text': text})
    if not takes:
        sys.exit('No prompts found in takes.js')
    return takes


CARD = '''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&display=swap" rel="stylesheet">
<style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0a0a0a;color:#f4f1ea;font-family:"Montserrat",sans-serif;-webkit-font-smoothing:antialiased}
.wrap{box-sizing:border-box;width:1200px;height:630px;padding:62px 80px 64px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;justify-content:space-between;height:84px}
.kick{font-weight:700;font-size:30px;letter-spacing:-0.01em;color:#ffd400}
.top img{width:132px}
.mid{flex:1;display:flex;align-items:center;min-height:0}
h1{margin:0;font-weight:800;line-height:1.06;letter-spacing:-0.035em;text-wrap:balance}
.bot{display:flex;gap:18px}
.bot span{display:inline-flex;align-items:center;justify-content:center;height:68px;padding:0 44px;border-radius:999px;font-weight:700;font-size:28px}
.a{background:#ffd400;color:#141200}
.d{border:3px solid #f4f1ea;box-sizing:border-box}
</style></head><body><div class="wrap">
<div class="top"><div class="kick">Prompt of the Day</div><img src="LOGO"></div>
<div class="mid"><h1 id="t">TEXT</h1></div>
<div class="bot"><span class="a">Agree</span><span class="d">Disagree</span></div>
</div>
<script>
document.fonts.ready.then(() => {
  const t = document.getElementById('t'), box = t.parentElement;
  let s = 104;
  t.style.fontSize = s + 'px';
  while (s > 40 && (t.scrollHeight > box.clientHeight - 24 || t.scrollWidth > box.clientWidth)) { s -= 2; t.style.fontSize = s + 'px'; }
});
</script></body></html>'''


PAGE = '''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta name="robots" content="noindex">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="We Just Chattin">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="{alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0a0a0a">
  <link rel="icon" href="../favicon.ico?v=2" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="../assets/icons/favicon-32.png?v=2">
  <link rel="apple-touch-icon" href="../assets/icons/apple-touch-icon.png?v=2">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../styles.css?v={css}">
</head>
<body>
  <!-- Made by scripts/share-cards.py. Edit the prompt in takes.js and run the script again. -->
  <header class="nav">
    <a class="brand" href="../index.html"><img src="../assets/logo-mark.png" alt=""><span>We Just Chattin</span></a>
  </header>
  <main class="pod-page">
    <section class="section pod">
      <p class="pod-kicker"><span class="pod-name">Prompt of the Day</span></p>
      <article class="daily">
        <h1 class="pod-text">{text}</h1>
        <div class="pod-votes">
          <a class="vote agree" href="../takes.html#p={id}&amp;v=agree">Agree</a>
          <a class="vote disagree" href="../takes.html#p={id}&amp;v=disagree">Disagree</a>
        </div>
      </article>
    </section>
  </main>
</body>
</html>
'''


def main():
    if not CHROME:
        sys.exit('Google Chrome not found. Set CHROME=/path/to/chrome and run again.')
    takes = read_takes()
    css = re.search(r'styles\.css\?v=(\d+)', (ROOT / 'takes.html').read_text())
    css = css.group(1) if css else '1'
    (ROOT / 'assets/og/p').mkdir(parents=True, exist_ok=True)
    (ROOT / 'p').mkdir(exist_ok=True)
    logo = (ROOT / 'assets/logo-mark.png').as_uri()
    with tempfile.TemporaryDirectory() as tmp:
        for t in takes:
            card = pathlib.Path(tmp) / (t['id'] + '.html')
            card.write_text(CARD.replace('LOGO', logo).replace('TEXT', html.escape(t['text'])))
            png = ROOT / 'assets/og/p' / (t['id'] + '.png')
            subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                            '--force-device-scale-factor=1', '--window-size=1200,630',
                            '--virtual-time-budget=5000', '--allow-file-access-from-files',
                            '--screenshot=' + str(png), card.as_uri()],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            text = t['text']
            page = PAGE.format(
                title=html.escape('Agree or disagree? · We Just Chattin'),
                desc=html.escape(f'“{text}” Prompt of the Day from We Just Chattin. Vote, then see how everyone split.'),
                url=f"{SITE}p/{t['id']}.html", img=f"{SITE}assets/og/p/{t['id']}.png",
                alt=html.escape(f'Prompt of the Day: {text} Agree or disagree?'),
                text=html.escape(text), id=t['id'], css=css)
            (ROOT / 'p' / (t['id'] + '.html')).write_text(page)
            print('made', t['id'])
    print(f'{len(takes)} share cards in p/ and assets/og/p/')


if __name__ == '__main__':
    main()
