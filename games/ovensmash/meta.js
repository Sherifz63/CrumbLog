/* Hand-curated knowledge layer for CookieRun: OvenSmash.
 * Everything here is either sourced (see `sources`) or explicitly marked as
 * Batchbook analysis. Wiki-derived data (stats, skills, changelogs) lives in data.js. */
window.BB_DATA = window.BB_DATA || {};
window.BB_DATA.ovensmashMeta = {
  patch: { version: 'v1.13.02', date: '2026-12-10', label: 'Holiday update' },
  maxLevel: 12,

  sources: {
    wiki: { name: 'Cookie Run Wiki', url: 'https://cookierun.wiki/w/Cookie_Run:_OvenSmash', what: 'Stats, skills, changelogs, costumes, modes, spell cards, images' },
    pg: { name: 'Pocket Gamer tier list (Dec 6, 2026)', url: 'https://www.pocketgamer.com/cookierun-ovensmash/tier-list/', what: 'Overall tiers' },
    pgb: { name: 'Pocket Gamer build guides', url: 'https://www.pocketgamer.com/cookierun-ovensmash/', what: 'Power Biscuit builds for 29 Cookies' },
    noff: { name: 'noff.gg tier list (Dec 2026)', url: 'https://www.noff.gg/cookie-run-ovensmash/tier-list', what: 'Second opinion on top picks' },
    patch: { name: 'Official patch notes (via wiki)', url: 'https://cookierun.wiki/w/Category:OvenSmash_Patch_Notes', what: 'Power Biscuit values, balance history' },
  },

  /* Skill unlocks. Lv.8/10 passive slots and the Lv.4 / Lv.6 skill spikes are
   * confirmed by several guides; the exact level of every variant is not. */
  unlocks: [
    { lv: 1, what: 'Basic Attack, Special 1, Ultimate 1' },
    { lv: 4, what: 'Extra Special Skill variants (community-reported)' },
    { lv: 6, what: 'Extra Ultimate variants: the biggest power spike' },
    { lv: 8, what: 'Passive Power Biscuit slot 1' },
    { lv: 10, what: 'Passive Power Biscuit slot 2' },
  ],

  /* Soulchips needed to reach each level (from the wiki stat template). */
  soulchips: {
    common: [0, 0, 40, 60, 80, 120, 160, 240, 320, 640, 1280, 1920],
    rare: [0, 0, 20, 30, 40, 50, 70, 100, 130, 260, 520, 780],
    epic: [0, 0, 10, 15, 20, 25, 30, 40, 60, 120, 240, 360],
    legendary: [0, 0, 10, 12, 14, 16, 18, 20, null, null, null, null],
  },

  roles: {
    tank: { label: 'Tank', blurb: 'Huge HP, shields and zone control. Holds the objective.' },
    bruiser: { label: 'Bruiser', blurb: 'Durable melee damage with self-sustain.' },
    assassin: { label: 'Assassin', blurb: 'Dives backlines and finishes low-HP targets.' },
    marksman: { label: 'Marksman', blurb: 'Long-range sustained damage. Positioning is everything.' },
    mage: { label: 'Mage', blurb: 'Area damage and burst from mid range.' },
    controller: { label: 'Controller', blurb: 'Pulls, freezes and displacements that set up kills.' },
    support: { label: 'Support', blurb: 'Healing, shields and buffs for the team.' },
    bomber: { label: 'Bomber', blurb: 'Lobbed explosives that hit over walls.' },
  },

  /* Shared passive Power Biscuits: every Cookie picks two of the same pool. */
  passives: [
    { id: 'hp-boost', name: 'HP Boost', effect: 'Max HP +10%.', aka: [], best: 'The default first pick for frontliners and anything that gets focused.' },
    { id: 'accel-special', name: 'Accelerated Special Skill', effect: 'Special Skill cooldown −10%.', aka: ['Special Skill CDR', 'Special Skill CD'], best: 'Cookies whose Special is a dash, heal or main damage tool.' },
    { id: 'battle-blessing', name: 'Battle Blessing', effect: 'Restores 15% of Max HP when you knock out an enemy.', aka: ['Blessing of the Battlefield', 'Heal on Elimination'], history: '8% → 10% (May 7) → 15% (Jun 25, 2026)', best: 'Assassins and bruisers who chain knockouts.' },
    { id: 'increased-recovery', name: 'Increased Recovery', effect: 'Natural HP regeneration out of combat +50%.', aka: [], best: 'Long objective modes where you rotate out to heal.' },
    { id: 'shrub-master', name: 'Shrub Master', effect: 'MOV SPD +10% while in shrubs.', aka: ['Shrub MOV SPD Increase'], history: '8% → 10% (May 7, 2026)', best: 'Ambushers and kiting mages on bush-heavy maps, and Wild Royale.' },
    { id: 'securing-vision', name: 'Securing Vision', effect: 'Vision-related passive. Exact effect not yet documented.', aka: [], unverified: true, best: 'Niche: scouting in bushy maps.' },
  ],
  passiveNote: 'The game has 8 passive Power Biscuits. Six are documented publicly. The other two are not yet on any source we trust, so they are not listed rather than guessed.',
  traits: [
    { id: 'demolition', name: 'Summon Hunter / Demolition', effect: 'Some skills deal +50% damage to non-Cookie targets (summons, turrets, towers). Raised from 20% on Jun 25, 2026.' },
  ],
  biscuitCost: 'Extra Special/Ultimate variants and passives are bought as Power Biscuits (20,000 Coins each, community-reported).',

  /* Game modes. `w` are the weights the recommender uses for each kit trait
   * (0-3). Trait scores come from engine.js, which reads the skill text. */
  modes: [
    { id: 'smash-fight', name: 'Smash Fight', size: '3v3', kind: 'Knockout race',
      rules: 'First team to 10 knockouts wins; otherwise the team ahead when time runs out.',
      tips: ['Trade knockouts only when your team is grouped: feeding is the only way to lose fast.', 'Burst + reliable CC wins: pair a pull or freeze with a diver.', 'Battle Blessing is at its best here.'],
      w: { damage: 3, burst: 3, cc: 2, mobility: 2, sustain: 1, tank: 1, support: 1, range: 1, aoe: 1, demolition: 0 } },
    { id: 'castle-crasher', name: 'Castle Crasher', size: '3v3', kind: 'Escort',
      rules: 'Stand near your water-cannon turtle to push it toward the enemy sandcastle; it fires on the castle while your team controls it. Overtime decides close games.',
      tips: ['Bodies on the turtle matter more than knockouts: bring HP and healing.', 'Area damage and knockbacks clear the turtle zone.', 'The Turtle SPD+ spell card only appears in this mode.'],
      w: { tank: 3, sustain: 3, aoe: 3, cc: 2, support: 2, damage: 1, burst: 0, mobility: 0, range: 1, demolition: 1 } },
    { id: 'drop-the-beat', name: 'Drop the Beat', size: '3v3', kind: 'King of the hill',
      rules: 'One control point in the centre. More teammates on it means more points; a contested point gives no points. First to 100% wins.',
      tips: ['Contesting stops their meter: one tanky body on the point is never wasted.', 'Zone denial (shrouds, turrets, barriers) is premium.', 'Knockbacks and airborne effects clear the point.'],
      w: { tank: 3, aoe: 3, cc: 3, sustain: 2, support: 2, damage: 1, burst: 1, mobility: 0, range: 0, demolition: 1 } },
    { id: 'gnome-battle', name: 'Gnome Battle', size: '3v3', kind: 'Collect & build',
      rules: 'Collect Sugar Gnomes to build your statue; knocked-out Cookies drop theirs. First to 100% construction wins.',
      tips: ['Mobility collects faster and escapes with the gnomes.', 'Pick off carriers, then collect what they drop.', 'A sturdy carrier who banks often beats a fragile one who hoards.'],
      w: { mobility: 3, damage: 2, burst: 2, sustain: 2, range: 1, cc: 1, tank: 1, support: 1, aoe: 1, demolition: 0 } },
    { id: 'coin-rush', name: 'Coin Rush', size: '3v3', kind: 'Collect & hold',
      rules: 'Collect coins around the map; knocked-out Cookies drop them. A player holding 300+ coins must survive 30 seconds to win.',
      tips: ['Give the coins to your tankiest Cookie and peel for them.', 'Healing on the carrier is the strongest thing in this mode.', 'Long-range CC stops enemy carriers from escaping.'],
      w: { tank: 3, sustain: 3, support: 2, mobility: 2, cc: 2, range: 1, damage: 1, burst: 1, aoe: 0, demolition: 0 } },
    { id: 'jelly-race', name: 'Jelly Race', size: '3v3', kind: 'Collect & deposit',
      rules: 'Collect Jellybeans and deposit them in the enemy scoring zone. Carriers who are knocked out drop theirs. First to 200 wins.',
      tips: ['Speed wins: dashes and MOV SPD buffs (Swift Arrow, Melon Soda) are gold.', 'The Magnet spell card only appears here and in Coin Rush.', 'Slow the enemy runners instead of chasing them.'],
      w: { mobility: 3, cc: 2, range: 2, damage: 1, burst: 1, sustain: 1, support: 1, tank: 0, aoe: 1, demolition: 0 } },
    { id: 'checkmate', name: 'Checkmate', size: '3v3', kind: 'Lanes & towers',
      rules: 'Two lanes with melee and siege minions. Defend your chess-piece tower (a turret with limited ammo) and destroy theirs. Central chests drop Power-Up boosts.',
      tips: ['Demolition skills (+50% vs non-Cookie targets) are made for this mode.', 'Wave clear (AoE) pushes lanes, and range keeps you safe from tower shots.', 'Take the centre chests when the enemy is busy in a lane.'],
      w: { demolition: 3, aoe: 3, range: 2, damage: 2, sustain: 1, tank: 1, cc: 1, burst: 0, mobility: 1, support: 1 } },
    { id: 'wild-royale', name: 'Wild Royale', size: 'Solo', kind: 'Battle royale',
      rules: 'Every Cookie for themselves. Collect Power Tickets from crates and knockouts to grow HP and ATK. Last Cookie standing wins.',
      tips: ['Self-sufficiency is everything: self-heal and burst beat team-oriented kits.', 'Shrub Master shines on bush-heavy royale maps.', 'Third-party fights instead of starting them.'],
      w: { sustain: 3, burst: 3, damage: 2, mobility: 2, tank: 2, cc: 1, range: 1, aoe: 1, support: 0, demolition: 0 } },
    { id: 'emp-transport', name: 'Operation: EMP Transport', size: '4-player PvE', kind: 'Co-op escort + boss',
      rules: 'Four players escort the EMP Transport against AI enemies, then fight Shadow Milk Cookie (Easy to Hell). One player can board the mounted cannon.',
      tips: ['Long-range Cookies such as String Cheese are safest against Shadow Milk\u2019s projectile fans (wiki tip).', 'Healing matters more than burst: shadow pools deal damage over time.', 'Clear Meowbot adds fast with area damage.'],
      w: { range: 3, aoe: 3, sustain: 2, support: 2, damage: 2, demolition: 2, tank: 1, cc: 1, burst: 0, mobility: 0 }, size4: true },
  ],

  /* Overall tiers. `pg` = Pocket Gamer (Dec 6, 2026). Cookies it does not
   * rank get a provisional Batchbook tier (`prov: true`). `noffTop` = also
   * named as a top pick by noff.gg (Dec 2026). */
  tiers: {
    'goat-cheese': { t: 'S' }, 'cream-ferret': { t: 'S' }, 'dark-choco': { t: 'S', noffTop: true },
    'red-velvet': { t: 'S' }, 'madeleine': { t: 'S' }, 'rye': { t: 'S' }, 'blue-slushy': { t: 'S' },
    'string-cheese': { t: 'S' }, 'latte': { t: 'S' }, 'melon-soda': { t: 'S' }, 'peppermint': { t: 'S' },
    'cream-soda': { t: 'S', noffTop: true }, 'white-peach': { t: 'S' }, 'dj-miya': { t: 'S' },
    'wind-archer': { t: 'S' }, 'candy-apple': { t: 'S' },
    'prosciutto': { t: 'A' }, 'bacon-roll': { t: 'A' }, 'ice-pop': { t: 'A', noffTop: true },
    'strawberry-crepe': { t: 'A' }, 'jerky': { t: 'A' }, 'blueberry-pie': { t: 'A' },
    'chili-pepper': { t: 'A', noffTop: true }, 'peach': { t: 'A' }, 'cherry': { t: 'A' },
    'camembert': { t: 'A' }, 'espresso': { t: 'A', noffTop: true },
    'gingerbrave': { t: 'B' }, 'fruit-punch': { t: 'B' }, 'tiger-lily': { t: 'B' }, 'brie-cheese': { t: 'B' }, 'pistachio': { t: 'B' },
    'black-pudding': { t: 'A', prov: true }, 'licorice': { t: 'A', prov: true }, 'strawberry-mochi': { t: 'A', prov: true },
    'witchberry': { t: 'A', prov: true }, 'sugar-globe': { t: 'A', prov: true, fresh: true },
  },

  /* Recommended loadouts. Skill names are matched to the wiki kit at runtime;
   * a guide name that no longer matches (renamed in a patch) is shown as-is. */
  builds: {
    'bacon-roll': { sp: "Let's Keep Playing!", ul: 'Farther Bacon Slam!', p: ['hp-boost', 'accel-special'], src: 'pgb', note: 'Frontline brawler. HP Boost lets him stay in the fight long enough for his Demolition basic attacks to tear down summons and towers.' },
    'black-pudding': { sp: 'Vampiric Rush', ul: 'Afterimage Flash', p: ['accel-special', 'battle-blessing'], src: 'pgb', note: 'Lifesteal dash in and out. Each knockout refunds HP through Battle Blessing.' },
    'blue-slushy': { sp: 'Just Getting Started!', ul: "Fierce Guardian's Bow", p: ['accel-special', 'hp-boost'], alt: ['battle-blessing', 'increased-recovery'], src: 'pgb', note: 'Free, reliable ranged damage. Keep distance and let the Special do the repositioning.' },
    'blueberry-pie': { sp: 'Full Moon Trail', ul: 'Evil Spirit Surge', ulAlt: 'Evil Spirit Unleashed', p: ['accel-special', 'battle-blessing'], src: 'pgb', note: 'Not a glass cannon. Her adjustable Ultimate pattern rewards practice with spacing.' },
    'brie-cheese': { sp: 'Power Kick', ul: 'Cruel Curtain Call', p: ['hp-boost', 'battle-blessing'], alt: ['accel-special'], src: 'pgb', note: 'High-damage marksman who wants peel. Kick divers away and finish with the Ultimate.' },
    'camembert': { sp: "Enforcer's Rage", ul: 'Final Judgment', p: ['hp-boost', 'accel-special'], alt: ['battle-blessing'], src: 'pgb', note: 'Rage-fuelled bruiser. Commit when the Ultimate is up, not before.' },
    'cherry': { sp: 'Leap & Boom!', ul: 'Blazing Cherry Bomb', p: ['accel-special', 'battle-blessing'], src: 'pgb', note: 'Free starter with huge basic-attack damage. Leap out the moment anyone dives you.' },
    'chili-pepper': { sp: 'Stinging Rush', ul: 'Wild Chili Storm', p: ['accel-special', 'battle-blessing'], src: 'pgb', note: 'Dash in, Ultimate, dash out. Battle Blessing turns one pick into a reset.' },
    'cream-soda': { sp: 'Sparkling Splash', ul: 'Soda Swing Burst', p: ['accel-special', 'battle-blessing'], src: 'pgb', note: 'One of the strongest bruisers this season. Extended trades favour him.' },
    'dark-choco': { sp: 'Jamthirst Rush', ul: 'Umbral Rift', p: ['accel-special', 'battle-blessing'], alt: ['hp-boost'], src: 'pgb', note: 'Beginner-friendly and top-tier. Special → Basic → Ultimate heals off every enemy hit.' },
    'dj-miya': { sp: 'Surround Speaker On', ul: 'DJ Fever Time', p: ['accel-special', 'hp-boost'], src: 'pgb', note: 'Speaker placement is your damage. Set up where the enemy must walk.' },
    'espresso': { sp: 'Bean Embers', ul: 'Caffeine Surge', p: ['hp-boost', 'accel-special'], src: 'pgb', note: 'Zone mage. His May buff smoothed his combos: chain skills without pausing.' },
    'fruit-punch': { sp: 'Ground Slam', ul: "Legendary Fighter's Arrival!", p: ['hp-boost', 'battle-blessing'], src: 'pgb', note: 'Simple tank with Demolition basic attacks. Strong in Checkmate.' },
    'gingerbrave': { sp: 'Strong Dash', ul: 'Extremely Brave Run', p: ['hp-boost', 'battle-blessing'], alt: ['accel-special'], src: 'pgb', note: 'Highest base HP of any bruiser. His Ultimate now grants status immunity (Jun 25).' },
    'ice-pop': { sp: 'Icy Guard', ul: 'Freezing Strike', p: ['hp-boost', 'battle-blessing'], alt: ['accel-special'], src: 'pgb', note: 'Control anchor. Freeze lands kills; play him behind a solid tank.' },
    'jerky': { sp: 'Swift Talisman', ul: 'Scarlet Shredder', ulAlt: 'Cobalt Tracker', p: ['accel-special', 'shrub-master'], alt: ['hp-boost'], src: 'pgb', note: 'Talisman mage who loves bushes. Shrub Master makes her ambushes hard to escape.' },
    'latte': { sp: 'Latte Art Masterpiece', ul: 'Strong Cup of Latte', p: ['hp-boost', 'shrub-master'], alt: ['battle-blessing', 'increased-recovery'], src: 'pgb', note: 'Sustained AoE mage. Special 3 was toned down (Jun 25) but is still her best zoning tool.' },
    'licorice': { sp: 'Sticky Licorice Shroud', ul: 'Tracking Licorice Servants', p: ['accel-special', 'hp-boost'], src: 'pgb', note: 'No movement skills: survive with the shroud and servants, not your legs.' },
    'madeleine': { sp: 'Blessing of Light', ul: 'Knight of Guardian', p: ['hp-boost', 'accel-special'], alt: ['battle-blessing', 'increased-recovery'], src: 'pgb', note: 'The beginner tank. Stand on the objective and let the team play around you.' },
    'melon-soda': { sp: 'Trusty Melon Jump', ul: 'Melon Soda Splash', p: ['hp-boost', 'accel-special'], src: 'pgb', note: 'Sustain support with fast-charging skills. Strong in long fights, weaker point-blank after the Jun 25 nerf.' },
    'peach': { sp: 'Peach Storm', ul: 'Bo-Staff Dance', p: ['hp-boost', 'battle-blessing'], alt: ['accel-special'], src: 'pgb', note: 'Unstoppable spin diver. Dec 10: less HP but a harder-hitting, invulnerable leap.' },
    'peppermint': { sp: 'Brave Conch Call', ul: 'Song of the Sea', p: ['hp-boost', 'accel-special'], src: 'pgb', note: 'Arguably the best support. Common rarity, so it is cheap to max out.' },
    'prosciutto': { sp: 'Echo Storm', ul: 'Blazing Blade Dance', p: ['accel-special', 'battle-blessing'], src: 'pgb', note: 'Blade-dance bruiser who snowballs off knockouts.' },
    'red-velvet': { sp: 'Binding Grip', ul: "Commander's Cake Legion", p: ['hp-boost', 'accel-special'], src: 'pgb', note: 'A pull that wins team fights. Grip a carry into your team and it is over.' },
    'rye': { sp: 'Bounty Hunter', ul: "Sweep 'Em Clean", p: ['hp-boost', 'accel-special'], src: 'pgb', note: 'Twin-pistol marksman with strong pick potential. Common rarity, cheap to level.' },
    'strawberry-crepe': { sp: 'Dual Crash', ul: 'Wafflebot Overdrive', p: ['accel-special', 'hp-boost'], src: 'pgb', note: 'Highest base HP in the game (6,720). Built to soak.' },
    'string-cheese': { sp: 'Heavy Barrel Bash', ul: 'Demolition Turret', p: ['hp-boost', 'battle-blessing'], alt: ['accel-special'], src: 'pgb', note: 'Best long-range sustained damage and the safest pick against Shadow Milk.' },
    'tiger-lily': { sp: 'Tiger Dash', ul: 'Feral Awakening', p: ['hp-boost', 'accel-special'], alt: ['shrub-master'], src: 'pgb', note: 'Underwhelming until Lv.6 unlocks Feral Awakening, then a bully.' },
    'white-peach': { sp: 'Shadow Repulse', ul: 'Blossom Flurry', p: ['accel-special', 'shrub-master'], src: 'pgb', note: 'Stealth marksman. Shadowbind stealth plus Shrub Master makes her impossible to track.' },
    // ---- Batchbook analysis (no published guide yet): picked from the kit's numbers.
    'goat-cheese': { sp: 'Grand Entrance', spAlt: 'Yours Truly', ul: "I'M THE G.O.A.T", p: ['accel-special', 'battle-blessing'], src: 'bb', note: 'Grand Entrance blocks 100% of healing for 3 s, which deletes supports in a burst window. Use Yours Truly (50% for 6 s) into sustained-heal teams. The G.O.A.T Ultimate variant gives back 10% of damage dealt as HP.' },
    'cream-ferret': { sp: 'Grow-Up Milk Bottle', ul: 'Trusty Ferret', ulAlt: 'Snuggly Ferret', p: ['hp-boost', 'accel-special'], src: 'bb', note: 'Grow-Up has the best numbers of the three bottles (1,200 DMG, 800 HP). Trusty Ferret heals 722 HP/s against Snuggly\u2019s 680. Accelerated Special means more bottles.' },
    'witchberry': { sp: 'Startle Rune', ul: 'More Cat-astrophe!', ulAlt: 'Cat-astrophe!', p: ['accel-special', 'hp-boost'], src: 'bb', note: 'Startle Rune pairs the highest damage with a 1 s launch. Two bombs (2 × 1,000) cover more of a control point than one big bomb.' },
    'wind-archer': { sp: "Tracker's Arrow", spAlt: 'Swift Arrow', ul: 'Last Wind of Judgement', ulAlt: 'Raging Last Wind', p: ['hp-boost', 'accel-special'], src: 'bb', note: 'Stack Marks with basic attacks, then pop them. Tracker\u2019s Arrow has the best total damage (5 × 372). Swift Arrow speeds up the team in Jelly Race and Gnome Battle.' },
    'pistachio': { sp: 'Indomitable Barrier', ul: 'Overwhelming Dash', ulAlt: 'Benevolent Dash', p: ['hp-boost', 'accel-special'], src: 'bb', note: 'Barrier with CC immunity plus 325 HP/s. Overwhelming Dash pulls the enemy team in and cuts their ATK by 30%.' },
    'candy-apple': { sp: "Who's the Real One?", ul: 'The Taste of a Shattered Lie', p: ['hp-boost', 'battle-blessing'], src: 'bb', note: 'A clone that slows, then a 12-second CC-immune Ultimate. Shattered Lie\u2019s 20% Max HP heal makes the all-in nearly free.' },
    'strawberry-mochi': { sp: 'Fox Spirit Protection', ul: 'Soul Charm', p: ['accel-special', 'hp-boost'], src: 'bb', note: 'Protection regenerates a spirit every second instead of every 8. Soul Charm has the highest charm damage.' },
    'sugar-globe': { sp: null, ul: null, p: ['hp-boost', 'accel-special'], src: 'bb', note: 'New on Dec 10. Only the basic attack is documented so far: 5 Freeze stacks, then freeze for 1.3 s. Passives are a safe default until the full kit is known.' },
  },

  /* Hand-picked archetypes (Batchbook analysis); the team builder scores any trio. */
  comps: [
    { name: 'Turtle fortress', ids: ['madeleine', 'peppermint', 'string-cheese'], modes: ['castle-crasher', 'drop-the-beat'], why: 'Tank on the point, the best support behind, and safe long-range damage. Hard to dislodge from any zone.' },
    { name: 'Pull and punish', ids: ['red-velvet', 'goat-cheese', 'melon-soda'], modes: ['smash-fight', 'gnome-battle'], why: 'Red Velvet grips a target, Goat Cheese blocks healing and executes, Melon Soda keeps the divers alive.' },
    { name: 'Deep freeze', ids: ['ice-pop', 'sugar-globe', 'cream-ferret'], modes: ['drop-the-beat', 'coin-rush'], why: 'Two freeze sources chain crowd control on contested ground while Cream Ferret heals through the chaos.' },
    { name: 'Bruiser wall', ids: ['dark-choco', 'cream-soda', 'peppermint'], modes: ['castle-crasher', 'smash-fight'], why: 'Two self-healing bruisers plus a healer. Simple, forgiving and strong at every rank.' },
    { name: 'Siege crew', ids: ['bacon-roll', 'string-cheese', 'latte'], modes: ['checkmate'], why: 'Demolition basic attacks and a Demolition Turret melt towers while Latte clears minion waves.' },
    { name: 'Speed runners', ids: ['wind-archer', 'melon-soda', 'peach'], modes: ['jelly-race', 'gnome-battle'], why: 'Swift Arrow wind paths, Melon Soda jumps and Peach dives: you reach the jellies and gnomes first.' },
    { name: 'Long-range co-op', ids: ['string-cheese', 'wind-archer', 'cream-ferret', 'madeleine'], modes: ['emp-transport'], why: 'Three ranged threats and a tank for Shadow Milk\u2019s projectile fans, with Cream Ferret\u2019s bottles for the shadow pools.' },
  ],
};
