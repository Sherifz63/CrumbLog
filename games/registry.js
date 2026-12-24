/* Game registry. To add a game:
 *  1. create games/<id>/ with data.js (generated), meta.js (curated), engine.js, views.js
 *  2. register it here with a short hash prefix and its nav
 *  3. add its <script> tags to index.html
 * Every page of a game lives under #<prefix>-..., and its saved data under BB.store('<id>:...').
 * `nav` is the five tabs (also the phone bottom bar). `more` are pages reached from links on
 * other pages and from search, so the tabs stay short; `parent` says which tab lights up. */
BB.registerGame({
  id: 'ovensmash', prefix: 'os', name: 'OvenSmash', full: 'CookieRun: OvenSmash', status: 'live',
    blurb: '3v3 action brawler. Builds, teams, outfits and your collection.',
  nav: [
    { h: 'os', label: 'Home', icon: 'home' },
    { h: 'os-cookies', label: 'Cookies', icon: 'grid' },
    { h: 'os-outfits', label: 'Outfits', icon: 'shirt' },
    { h: 'os-team', label: 'Teams', icon: 'users' },
    { h: 'os-collection', label: 'My Cookies', icon: 'box' },
  ],
  more: [
    { h: 'os-builds', label: 'All builds', parent: 'os-cookies' },
    { h: 'os-compare', label: 'Compare Cookies', parent: 'os-cookies' },
    { h: 'os-systems', label: 'Power Biscuits explained', parent: 'os-cookies' },
    { h: 'os-modes', label: 'Game modes guide', parent: 'os-team' },
    { h: 'os-patches', label: 'Patch history', parent: 'os' },
  ],
});
BB.registerGame({
  id: 'toa', prefix: 'toa', name: 'Tower of Adventures', short: 'ToA', full: 'CookieRun: Tower of Adventures', status: 'live',
  blurb: 'Co-op action RPG. Cookies, gear, parties, costumes and your collection.',
  nav: [
    { h: 'toa', label: 'Home', icon: 'home' },
    { h: 'toa-cookies', label: 'Cookies', icon: 'grid' },
    { h: 'toa-costumes', label: 'Costumes', icon: 'shirt' },
    { h: 'toa-team', label: 'Teams', icon: 'users' },
    { h: 'toa-collection', label: 'My Cookies', icon: 'box' },
  ],
  more: [
    { h: 'toa-gear', label: 'Gear guide', parent: 'toa-cookies' },
    { h: 'toa-modes', label: 'Game modes guide', parent: 'toa-team' },
  ],
});
