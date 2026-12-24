/* Tower of Adventures: curated, hand-written facts the generated data doesn't carry.
   Sources: Cookie Run Wiki pages on game modes, roles and elements. */
(function () {
  const M = {
    roles: {
      fighter: { label: 'Fighter', blurb: 'Fills the Elemental Burst gauge. Your main damage dealer.' },
      tagger: { label: 'Tagger', blurb: 'Tags enemies with its element. Tagged enemies fill a meter that sets off extra STRIKE damage, faster when Cookies of the same element hit them.' },
      support: { label: 'Support', blurb: 'Buffs allies, weakens enemies, heals and shields.' },
    },
    types: { smash: 'Smash', slash: 'Slash', magic: 'Magic', ranged: 'Ranged', assist: 'Assist' },
    elements: {
      fire: 'Fire', water: 'Water', wind: 'Wind', earth: 'Earth', light: 'Light', dark: 'Dark', mystic: 'Mystic',
    },
    // Tower Rift's recommended element changes every day at midnight (GMT+9) in this order.
    riftCycle: ['dark', 'fire', 'water', 'wind', 'light', 'earth', 'all'],
    /* Team-builder modes: size = Cookies you bring; el = how the recommended element works. */
    modes: [
      { id: 'story', name: 'Story Mode', size: 3, el: 'stage', img: 'story', blurb: '15 chapters of GingerBrave\'s climb, solo or with a friend. Each stage lists a recommended element.',
        tip: 'Bring one Fighter, one Tagger and one Support of the stage\'s element. Matching elements fill the STRIKE meter faster.' },
      { id: 'rift', name: 'Tower Rift', size: 3, el: 'daily', blurb: 'Four waves of Mirages, then a mini-boss. The only source of Scrolls of Potential.',
        tip: 'Cookies that match today\'s element deal 30% more damage, and each one raises Artisan\'s Sugar and Scroll drops by 20% (up to 60%).' },
      { id: 'raid', name: 'Raid Mode', size: 1, el: 'weekly', img: 'raid', blurb: 'Up to four players take on Story bosses together. Each player brings one Cookie.',
        tip: 'Two recommended elements change every Wednesday. Matching Cookies deal 30% more damage and fill each other\'s Burst gauges faster.' },
      { id: 'labyrinth', name: 'Glass Labyrinth', size: 2, el: 'stage', img: 'labyrinth', blurb: 'Solo trials where each stage takes up to two Cookies, and each Cookie can be used once.',
        tip: 'Stages require or reward set elements, so keep two strong Cookies of every element ready.' },
    ],
    /* Everything else, for the game modes guide. */
    guide: [
      { name: 'Adventure Mode', unlock: 'Tower Level 14', text: 'A roguelike climb of eight floors with relics and upgrades, ending in a boss. Six difficulties, four chapters plus a special one.' },
      { name: 'Seasoning Dungeons', unlock: 'Train Level 3', text: 'Quick farming runs. Hexagon Bee Forest (EXP Potions) favours Water, Wind and Light. Hangster Hideout (Coins) favours Fire, Earth and Dark. Ascensionite Mine and Bana Bana Training Grounds give upgrade materials.' },
      { name: 'Mirage Hunt', unlock: 'Tower Level 8', text: 'Bounties against bosses, with extra challenges that earn Badges. Three Flash Bounties every day.' },
      { name: 'The Abyss', unlock: 'Tower Level 35', text: 'Multi-phase boss raids for up to four players across six difficulties. Abyss Dungeons give Sugarglass Shards for buffs and Rift Resistance.' },
      { name: 'Virus Vanquishers', unlock: 'Tower Level 31', text: 'Bosses infected with viruses, each with its own rules, weaknesses and resistances.' },
      { name: 'Guild Battle', unlock: 'Tower Level 12', text: 'Four guilds race for points over three days, twice a week, by conquering element-themed Lairs.' },
    ],
    sources: {
      wiki: { name: 'Cookie Run Wiki', url: 'https://cookierun.wiki/w/Cookie_Run:_Tower_of_Adventures', what: 'Cookies, skills, promotions, costumes, artifacts, equipment and game modes' },
    },
  };
  BB.toaMeta = M;
})();
