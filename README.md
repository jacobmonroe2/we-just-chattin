# We Just Chattin

Website for **We Just Chattin**: building community through thought-provoking conversations.
Built for sponsors and potential attendees. Plain HTML, CSS and a little JS. No build step.

Live: https://wejchattin.com (domain registered with Cloudflare; DNS points at GitHub Pages, and `CNAME` in this repo holds the domain, so don't delete it)

## Pages

- `clips.html` — most-watched TikToks and Reels with the lightbox player, plus channel links.
- `events.html` — redirect stub; events live on `chapters/howard.html` (next event, past-event cards, Season 2 session list).
- `takes.html` + `takes.js` — Prompts: agree/disagree on real prompts (list in `TAKES`). Votes post into a Google Form and tallies are read from its published CSV (`VOTES` in `takes.js`).
- `prompt.html` — submit-a-prompt form. Posts into the existing "Submit a Question to We Just Chattin" Google Form (forms.gle/vDZNpmKJJKwaNk2fA), so entries land wherever that form's responses go. Field IDs live in `GFORM` in `site.js`; if the form's questions change, re-read them from the form's viewform page.
- `about.html` — group photo + mission paragraph (placeholder until the team sends it), founder letter, team.
- `index.html` — video-wall hero with the mission, stats, most-watched reel (TikTok and Instagram embeds of the top videos by views, ids hard-coded in the HTML), channels, next event, team, partner CTA
- `chapters/index.html` — Chapters index (one card per university; "Your campus" card for new chapters)
- `chapters/start.html` — Start a chapter: what a lead does, what we look for, link to the chapter application Google Form.
- `chapters/howard.html` — Howard University chapter page (intro, team, events). Copy it for a new school.
- `partnerships.html` — metrics, audience, offerings, past work, contact
- `styles.css` · `site.js` (mobile menu, lazy clip playback, tap-for-sound)


## Share links for Prompt of the Day

The Share button sends just a link, `wejchattin.com/p/<id>.html`. Its preview image (in iMessage,
Instagram DMs, etc.) shows that prompt with Agree and Disagree, and tapping Agree or Disagree on
the page opens the prompt on `takes.html` and casts the vote. The pages in `p/` and the images in
`assets/og/p/` are made by a script. After adding or editing prompts in `takes.js`, run:

    python3 scripts/share-cards.py

It needs Google Chrome. Commit the new files in `p/` and `assets/og/p/` along with `takes.js`.
## Assets

- `assets/logo.png` — WJC logo (transparent)
- `assets/hero/wall-1..5.mp4` + `.jpg` — hero video wall. Each column is twelve 4-second answer segments (host and whip-pan trimmed off) from the 60 Instagram cuts, 720x1280 (from the 4K masters in ~/Desktop/WJC Clips), no audio.
- `assets/hero/mix-1..5.mp4` + `.jpg` — home hero wall: five 48s columns (720x1280) alternating 4s street-interview answers (from ~/Desktop/WJC Clips) with 4s Walk N' Talk shots (Downloads/siz.mp4). Other pages still use `wall-1..5` (interviews only).
  Re-encode new clips the same way:
  ```bash
  ffmpeg -i IN.mp4 -t 20 -vf "scale=720:1280,fps=30" -c:v libx264 -crf 31 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 64k -ac 1 assets/clips/clip-15.mp4
  ffmpeg -ss 1 -i assets/clips/clip-15.mp4 -frames:v 1 -q:v 4 assets/clips/clip-15.jpg
  ```
- `assets/about/sizwe-session.jpg` — founder-letter photo (Season 2 session). The letter text lives in `index.html` under `<!-- ABOUT -->`.
- `assets/team/` — team baby photos, 800x800 jpg
- `assets/partners/` — grey sponsor logos and sponsored videos (Buttah Skin, Capital City Mambo Sauce)
- `assets/events/` — Walk N' Talk promo video + poster, plus one proof photo per past event (`walk-n-talk-sep16.jpg`, `session-6-oct7.jpg`, `session-4-sep23.jpg`). Past events are cards in `index.html` under `<!-- PAST EVENTS -->`: photo, name, date and place, link.

## Numbers on the site

Pulled from public pages on Nov 15, 2026. Update them as they grow.

| Metric | Value | Source |
| --- | --- | --- |
| TikTok views | 11.5M (Nov 15) | tiktok.com/@wejchattin |
| TikTok followers / likes | 13.8K / 1.7M (Nov 30) | tiktok.com/@wejchattin |
| Instagram followers | 11K (Nov 30) | instagram.com/wejchattin |
| Instagram reel views | 15.3M across 187 reels (top reel 4.8M, 17 past 100K) | WJC Instagram Reels Tracker (Google Sheet), Reels tab |
| Instagram post & carousel views | 2.7M (top carousel 1.7M) | same sheet, Posts & Carousels tab |
| YouTube subscribers | 370 (Nov 30) | youtube.com/@WejChattin |
| Events | 9 hosted on Posh | posh.vip/e/walk-n-talk-1 |

## Still placeholder

- Contact email (`hello@wejustchattin.com`)

## Run locally

```bash
python3 -m http.server 8000
```

## Deploy

GitHub Pages serves the root of `main`. Push to `main` and it redeploys in about a minute.
