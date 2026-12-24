# CrumbLog: a Cookie Run companion

Builds, teams, costumes and account tracking for the Cookie Run games:
**CookieRun: OvenSmash** and **CookieRun: Tower of Adventures**.

Fan-made and unofficial. CookieRun and all character art © Devsisters Corp.
Data and images come from the [Cookie Run Wiki](https://cookierun.wiki) (CC BY-SA). Official illustrations and CookieRun Comic Studio 3D models can replace the wiki images: see `sources/README.md`. The font is [Commissioner](https://github.com/kosbarts/Commissioner) (SIL Open Font License, `assets/fonts/`).

## Run it

It's a static site with no build step and no dependencies. Open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Deploy by uploading the folder to any static host (GitHub Pages, Netlify, Cloudflare Pages).

## What's inside (OvenSmash)

| Tab | What it does |
| --- | --- |
| Home | The newest Cookie, who wins each game mode, the latest balance changes |
| Cookies | All 37 Cookies on one long counter, grouped by rarity, role or date. Tap one for a pop-up with its strengths, build, skills, teammates, outfits to try on and your level; the full page has everything |
| Outfits | All 110 outfits by rarity, series, Cookie or date; the pop-up compares the illustration, the in-game look and the original look, and lists the rest of the series |
| Teams | Pick a mode, add Cookies or let CrumbLog build the strongest team; mode rules and ready-made teams |
| My Cookies | Tick the Cookies you have, set levels and Oven Crowns, get "level these next" and "worth getting" advice; import/export |

Linked from those pages (and searchable): All builds, Compare Cookies, Power Biscuits explained, Game modes guide, Patch history.

## What's inside (Tower of Adventures)

| Tab | What it does |
| --- | --- |
| Home | The newest Cookie, the best party for each element, the latest balance changes |
| Cookies | All 64 Cookies grouped by rarity, filtered by element and role; each page shows the build (signature artifact, element equipment set, skill and promotion priorities), skills, promotions, teammates, your tracker, costumes, gifts |
| Costumes | Every costume with its official illustration, rarity and story; tick the ones you have |
| Teams | Pick Story, Tower Rift, Raid or Glass Labyrinth and its element; CrumbLog scores roles, element match and strength, and can find the best party from your Cookies |
| My Cookies | Level, stars and skill level per Cookie, plus "promote these next" and "worth getting" advice |

Linked: Gear guide (equipment sets by element, signature artifacts), Game modes guide.

## Accounts

The account button (top right) opens `#account`. Each account keeps its own data for every game;
keys that start with a game id (`ovensmash:`, `toa:`) are stored per account by `BB.store`, while
settings such as the theme are shared. A backup code holds one account's data for every game, to
move it to another device. Everything stays in the browser; there is no server.

## Languages

The globe button switches the interface between English and 15 other languages (Spanish, Portuguese,
French, German, Italian, Russian, Turkish, Indonesian, Vietnamese, Thai, Japanese, Korean, Simplified
and Traditional Chinese, Arabic with a right-to-left layout). `assets/js/i18n.js` holds the
translations, keyed by the English text, and translates each page as it renders. Game data from the
English wiki (names, skills, stories) and game terms without a confirmed official translation (roles,
modes, elements, items) stay in English. To translate a new string, add its English text and the 15
translations to the table.

## Game switch

Moving between games plays a short black sweep with a moving pattern of shapes and an elevator floor
display (leaving / arriving). It is skipped when the device asks for reduced motion.

## Project layout

```
index.html                 shell + script tags
assets/css/app.css         the whole design system (light + dark tokens)
assets/css/stage.css       the counter, the pop-up theatre, the team arena and page layouts
assets/js/stage.js         the same pieces as code, shared by both games (BB.lineup, BB.theatre, BB.arena)
assets/js/page.js          Cookie page behaviour shared by both games
assets/js/core.js          helpers, storage, accounts, theme, icons, router primitives
assets/js/i18n.js          languages and translations
assets/js/app.js           sidebar, hub pages, search palette (/ or Ctrl+K)
games/registry.js          list of games and their navigation
games/ovensmash/
  data.js                  GENERATED from the wiki: Cookies, skills, changelogs, costumes, spells
  meta.js                  curated: tiers, builds, passives, modes, comps, sources
  engine.js                analysis: kit traits, mode fit, team score, stats by level
  views.js                 all OvenSmash pages
games/toa/                 the same four files for Tower of Adventures
assets/img/os/, img/toa/   images, resized to WebP (cut-* figures trimmed to their silhouette;
                           mini/ holds small copies for the counters, made by tools/make_minis.py)
assets/fonts/              Commissioner (variable, Latin subset) and its licence
sources/                   preferred images: models/ and illustrations/ override the wiki
tools/build_ovensmash.py   rebuilds OvenSmash data.js + images from the wiki API
tools/build_toa.py         the same for Tower of Adventures (shared helpers in tools/wikiapi.py)
```

## Update after a patch

```sh
python3 tools/build_ovensmash.py --refresh
python3 tools/build_toa.py --refresh
```

This pulls every Cookie page, costume page and image again. Then update `games/ovensmash/meta.js`:
`patch`, `tiers`, `builds` for any new Cookie, and anything the patch notes changed about Power Biscuits.
Kit traits, mode fits and team scores recalculate automatically from the new skill text.

## Add a game

1. Create `games/<id>/` with `data.js`, `meta.js`, `engine.js` and `views.js`. Routes are plain hash names
   under the game's prefix, for example `#toa-cookies`.
2. Register it in `games/registry.js` with its prefix and nav.
3. Add its script tags to `index.html`.

Saved data lives in `BB.store('<game>:...')`, which is per account (see Accounts). Add the game id
to `GAME_KEY` in `assets/js/core.js` so its data follows the account switcher.

## How the analysis works

See the in-app **About** page. In short: skill text is scanned for crowd control, healing, mobility,
area damage, durability, burst, range and Demolition. Those traits are scaled 0 to 5 across the roster and
weighted per mode. Team scores give diminishing returns for overlapping kits and penalise missing roles.
Human tier lists are shown separately and credited.

## Art direction

The build script trims every illustration and in-game model to its silhouette (`cut-*.webp`) and records its shape: aspect ratio and where the head sits. `BB.art()` in `assets/js/core.js` uses that to stage each figure. Tall figures scale up and break out of the top of their frame. Wide poses get a crop that follows the head, and on a Cookie page they switch to a full-width banner. Square ones sit grounded. To hand-tune one Cookie, add `art: { '<cookie-id>': { z: 1.1, x: 0.45, y: 0 } }` to `games/ovensmash/meta.js` (z = scale, x = focal point, y = lift in %).

Layout breakpoints: phones up to 640px get a bottom tab bar, fold cover screens (360px and under) get a tighter grid, and unfolded foldables and tablets (680 to 900px) get a two-pane layout. Dual-screen devices get a layout split around the hinge through the `viewport-segments` media queries.

## Sharing it as a file or website

`python3 tools/package.py` writes two things to `dist/`:

- `crumblog.html` is one self-contained file (about 18 MB) with every style, script and image inside. Double-click it to open it in any browser, or send it to someone. The Commissioner font is inside the file too, so it looks the same offline.
- `crumblog-site.zip` is the site folder. Unzip it and open `index.html`, or upload the folder to any static host (GitHub Pages, Netlify, Cloudflare Pages). There's no build step and no server code.

Each browser saves your collection on its own device.
