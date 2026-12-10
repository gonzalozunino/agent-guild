// Agent Guild cast: 13 original 32x32 pixel-art heroes built from reusable layer matrices.
// Pure data and geometry: no mods API calls live here (register.js owns every call to `$`).
// Keys: lowercase = light tone, UPPERCASE = shadow tone, '.' = transparent.
// s/S skin, h/H hair, a/A main cloth, b/B second cloth, c/C cape or hat,
// l/L boots, m/M metal, w/W wood or leather, t/T trim, x/X extra, r/R accent,
// e eye glint, E highlight, K dark line, g/G enchanted glow (core / edge).
// Hero 0 is the leader (the orchestrator); heroes 1-12 are the agents.

export const HERO_SIZE = 32;
const SIZE = HERO_SIZE;
const OUTLINE = '#141013';
const L = (x, y, rows) => ({ x, y, rows });
const rep = (row, n) => Array(n).fill(row);

// ------------------------------------------------------------------ BASE_BODY
const HEAD_AND_TORSO = [
  '............ssssssss............', // 6
  '...........ssssssssss...........',
  '...........sssssssssS...........',
  '...........sssssssssS...........',
  '...........ssKssssKsS...........', // 10 eyes
  '...........ssKssssKsS...........',
  '...........sssssssssS...........',
  '............sssSSssS............',
  '.............SSSSSS.............',
  '.........aaaaaSSSSaaaaa.........', // 15 shoulders
  ...rep('........aAaaaaaaaaaaAAaA........', 6), // 16-21
  '........sSaaaaaaaaaaAAsS........', // 22 hands
];

const BASE_BODY = {
  standard: L(0, 6, [
    ...HEAD_AND_TORSO,
    '........sS.bbbbbbbbbB.sS........', // 23
    '...........bbbbBbbbbB...........',
    ...rep('...........bbbB..bbbB...........', 3), // 25-27
    '...........lllL..lllL...........',
    '..........llllL..llllL..........',
    '..........LLLLL..LLLLL..........', // 30
  ]),
  robe: L(0, 6, [
    ...HEAD_AND_TORSO,
    '........sSaaaaaaaaaaAAsS........', // 23
    '.........aaaaaaaaaaaaAA.........',
    '.........aaaaaaaaaaaaAA.........',
    ...rep('........aaaaaaAaaaaaaAAA........', 3), // 26-28
    '.......aaaaaaaAaaaaaaaAAA.......',
    '.......AAAAAAAAAAAAAAAAAA.......', // 30
  ]),
  stout: L(0, 12, [
    '............ssssssss............', // 12
    '...........sssssssssS...........',
    '...........ssKssssKsS...........', // 14 eyes
    '...........ssKssssKsS...........',
    '...........sssssssssS...........',
    '...........sssssssssS...........',
    '............sssSSssS............',
    '.............SSSSSS.............',
    '........aaaaaaSSSSaaaaaa........', // 20 shoulders
    ...rep('.......aAaaaaaaaaaaaaAAaA.......', 4), // 21-24
    '.......sSaaaaaaaaaaaaAAsS.......', // 25 hands
    '.......sS.bbbbbbbbbbbB.sS.......',
    '..........bbbbbbbbbbbB..........',
    '..........bbbbB..bbbbB..........',
    '.........lllllL..lllllL.........',
    '.........LLLLLL..LLLLLL.........', // 30
  ]),
  brute: L(0, 4, [
    '.............ssssss.............', // 4
    '............sssssssS............',
    '............sssssssS............',
    '............sKKssKKS............', // 7 brows
    '............seKssKeS............', // 8 eyes
    '............ssssssSS............',
    '...........ssxssssxsS...........', // 10 tusks
    '...........ssxKKKKxsS...........',
    '............SSSSSSSS............',
    '.......ssaaaaaSSSSaaaaass.......', // 13 shoulders
    ...rep('.....ssSaaaaaaaaaaaaaaAAssS.....', 8), // 14-21
    '.....ssSaaaaaaaaaaaaaaAAssS.....', // 22 fists
    '.....ssS.bbbbbbbbbbbbbB.ssS.....',
    '.....SSS.bbbbbbBbbbbbbB.SSS.....',
    ...rep('.........bbbbbB..bbbbbB.........', 3), // 25-27
    '.........lllllL..lllllL.........',
    '........llllllL..llllllL........',
    '........LLLLLLL..LLLLLLL........', // 30
  ]),
};

// ----------------------------------------------------------------- CAPE_LAYER
const CAPE_LAYER = {
  long: L(6, 15, [
    '...ccccccccccccCC...',
    ...rep('.cccccccccccccccCCC.', 4),
    ...rep('cccccccccccccccccCCC', 10),
    'CCCCCCCCCCCCCCCCCCCC',
  ]),
  short: L(7, 15, [
    '..ccccccccccccCC..',
    ...rep('cccccccccccccccCCC', 7),
    'cc.cc.cc.cc.cc.CCC',
  ]),
  fur: L(9, 15, [
    'cccccccccccCCC',
    'cccccccccccCCC',
    'cC.cC.cC.cC.cC',
  ]),
};

// ------------------------------------------------------------------ HEAD_GEAR
const sideRows = (left, right, n) => rep(left + '.'.repeat(12 - left.length - right.length) + right, n);
const HEAD_GEAR = {
  circletLong: [L(10, 3, [
    '...hhhhhh...',
    '.hhhhhhhhhH.',
    'hhhhhhhhhhhH',
    'hhtttxxtttHH',
    'hhh......hhH',
    'hh........hH',
    'hh.hh..hh.hH',
    ...sideRows('hh', 'hH', 3),
    ...sideRows('hhh', 'hHH', 4),
    '.hh......hH.',
    '.hh......hH.',
    '.hH......hH.',
    '..H......H..',
  ])],
  braidsStout: [L(10, 10, [
    '...hhhhhh...',
    '.hhhhhhhhhH.',
    'hhhhhhhhhhhH',
    'hh.HH..HH.HH',
    ...sideRows('hh', 'HH', 3),
    ...sideRows('hH', 'hH', 2),
    'hh........hH',
    'hH........hH',
    'Hh........Hh',
    'hH........hH',
    'Hh........Hh',
    'hH........hH',
    'tT........tT',
    'hh........hh',
    '.h........h.',
  ])],
  greatHelm: [L(10, 0, [
    '.......rR...',
    '.....rrrrR..',
    '....rrrRR...',
    '.....tT.....',
    '...mmmmmm...',
    '..mmmmmmmM..',
    '.mmmmmmmmmM.',
    'mmmmmmmmmmMM',
    'mmmmmMmmmmMM',
    'mKKKKKKKKKKM',
    'mmmmmMmmmmMM',
    'mmmKmMmKmmMM',
    'mmmmmMmmmmMM',
    'MmmmmMmmmmMM',
    '.MMMMMMMMMM.',
  ])],
  beret: [
    L(11, 8, ['hhhhhhhhhH', 'h........H', 'h........H']),
    L(9, 3, [
      '....cccccc....',
      '..cccccccccC..',
      '.cccccccccccC.',
      'ccccccccccccC.',
      'ccCCCCCCCCCC..',
    ]),
    L(20, 0, ['...t', '..tT', '.tT.', 'tT..']),
  ],
  antlerHood: [
    L(10, 4, [
      '...cccccc...',
      '.cccccccccC.',
      'ccxXxXxXxXCC',
      'ccc......cCC',
      ...sideRows('cc', 'CC', 7),
      'ccc......cCC',
      '.cc......CC.',
    ]),
    L(6, 0, ['w.w....', '.ww.w..', '..www..', '....ww.', '......w']),
    L(19, 0, ['....W.W', '..W.WW.', '..WWW..', '.WW....', 'W......']),
  ],
  wildHair: [L(8, 1, [
    '....h..hh..h....',
    '...hhh.hhhhhh...',
    '..hhhhhhhhhhhH..',
    '.hhhhhhhhhhhhhH.',
    'hhhhhhhhhhhhhhHH',
    'hhhhhhhhhhhhhhHH',
    'hhhhhhhhhhhhhhHH',
    'hhhh........hHHH',
    '.hhh........hHH.',
    '.hhh........hHH.',
    '..hh........hH..',
    '..hh........hH..',
    '...h........H...',
  ])],
  elfHair: [
    L(10, 3, [
      '...hhhhhh...',
      '.hhhhhhhhhH.',
      'hhhhhhhhhhhH',
      'hhhhhhhhhhHH',
      'hhhhhhh..hHH',
      'hh.h......HH',
      ...sideRows('hh', 'HH', 4),
      ...sideRows('hhh', 'HHH', 5),
      '.hh......HH.',
      '.hh......HH.',
      '..h......H..',
    ]),
    L(7, 7, ['s...', '.ss.', '..sS', '...S']),
    L(21, 7, ['...S', '.SS.', 'sS..', 'S...']),
  ],
  mohawk: [
    L(14, 0, ['.hH.', 'hhhH', 'hhhH', 'hhHH', 'hhHH']),
    L(10, 6, ['ss', '.s']),
    L(20, 6, ['SS', 'S.']),
  ],
  witchHat: [
    L(10, 8, [
      'hhhhh..hhhHH',
      ...sideRows('hh', 'HH', 11),
      '.h........H.',
    ]),
    L(6, 0, [
      '.............cC.....',
      '...........ccC......',
      '.........cccC.......',
      '.......ccccccC......',
      '......ccccccccC.....',
      '.....ttttttttttT....',
      '.cccccccccccccccccC.',
      'cCCCCCCCCCCCCCCCCCCC',
    ]),
  ],
  tricorn: [L(8, 2, [
    '.....xxxxxx.....',
    '..t.xxxxxxxx.T..',
    '.tt.xxxxxxxx.TT.',
    'ttxxxxxxxxxxxxXT',
    '.ttxxxxxxxxxxXT.',
    '...ttxxxxxxXT...',
    '......tttT......',
  ])],
  wolfHood: [L(9, 2, [
    '.xx........xx.',
    '.xrx......xrX.',
    '.xxxxxxxxxxxX.',
    'xxxxxxxxxxxxXX',
    'xxxKxxxxxxKxXX',
    'xxxxxEEEExxxXX',
    'xxx.xEKKEx.xXX',
    'xxxhh....hhXXX',
    ...rep('xxx........XXX', 7),
    'xx..........XX',
    '.x..........X.',
  ])],
  minerHelm: [L(9, 2, [
    '......G.......',
    '......gG......',
    '.....GggG.....',
    '......gg......',
    '......EE......',
    '......EE......',
    '.....mmmM.....',
    '...mmmmmmmmM..',
    '..mmmmmmmmmMM.',
    '.mmmmmmmmmmMM.',
    '.mmmmmmmmmmMM.',
    'MMMMMMMMMMMMMM',
  ])],
  crescent: [
    L(10, 4, [
      '...hhhhhh...',
      '.hhhhhhhhhH.',
      'hhhhhhhhhhhH',
      'hhhh....hhHH',
      'hhh......hHH',
      ...sideRows('hh', 'HH', 4),
      ...sideRows('hhh', 'HHH', 7),
      '.hh......HH.',
      '..h......H..',
    ]),
    L(13, 0, [
      '.ttt.',
      'tttE.',
      'tt...',
      'tt...',
      'ttt..',
      '.TTT.',
    ]),
    L(12, 6, ['tttEEttT']),
  ],
};

// --------------------------------------------------------------- WEAPON_LAYER
const column = (key, n) => rep(key, n);
const WEAPON_LAYER = {
  sunStaff: [
    L(4, 1, ['...G...', '..GgG..', '.GgggG.', 'GggEggG', '.GgggG.', '..GgG..', '..tTt..']),
    L(7, 8, [...column('w', 14), 's', 'S', ...column('w', 6), 'W']),
  ],
  lightOrb: [L(22, 18, ['.G.', 'GgG', '.G.'])],
  runeHammer: [
    L(22, 8, ['.GGGGG.', 'GmmmmMG', 'GmgmgMG', 'GmmgmMG', 'GmgmgMG', 'GMMMMMG', '.GGGGG.']),
    L(25, 15, ['M', ...column('w', 9), 's', 'S', 'w', 'w', 'W']),
  ],
  longsword: [L(4, 7, [
    '..m...',
    ...rep('..mM..', 13),
    'tttttT',
    '..ws..',
    '..wS..',
    '..tT..',
  ])],
  kiteShield: [L(21, 15, [
    'ttttttT',
    'txxxxXT',
    'txxtxXT',
    'txtttXT',
    'txxtxXT',
    'txxtxXT',
    'txxxxXT',
    '.txxXT.',
    '.txxXT.',
    '..tXT..',
    '...T...',
  ])],
  lute: [
    L(9, 17, ['..wwwW..', '.wwwwwW.', 'wwwKKwwW', 'wwwKKwwW', 'wwwwwwwW', '.wEEwwW.', '..WWWW..']),
    L(15, 11, [
      '.......E..',
      '........wE',
      '.......wwW',
      '.....wwWW.',
      '...wwWW...',
      'wwwWW.....',
      '.WW.......',
    ]),
  ],
  moonSickle: [L(23, 12, [
    '.GG...', '..gG..', '...gG.', '...gG.', '...gG.', '..gG..', '.mG...', '.M....',
    '.w....', '.w....', '.s....', '.S....', '.w....', '.W....',
  ])],
  potionFlask: [L(5, 9, [
    '...g...', '.......', '....g..', '.......', '...w...', '...G...', '...G...',
    '..GgG..', '.GgEgG.', 'GgggggG', 'GgggggG', 'GgggggG', '.GgggG.',
  ])],
  lightBow: [L(3, 10, [
    'W....', 'gw...', 'gw...', 'g.w..', 'g.w..', 'g..w.', 'g..w.', 'g..w.',
    'g...w', 'g...w', 'g...w', 'g...W', 'g...s', 'g...S', 'g...W', 'g...w',
    'g..w.', 'g..w.', 'g.w..', 'gw...', 'W....',
  ])],
  quiver: [L(23, 9, ['E.E', 'EtE', 'ttT', 'wwW', 'wwW', 'wwW', 'wwW'])],
  doubleAxe: [L(24, 3, [
    '...M...',
    'm..w..M',
    'mm.w.mM',
    'mmmMmmM',
    'mmmMmmM',
    'mmmMmmM',
    'mm.w.mM',
    'm..w..M',
    ...rep('...w...', 11),
    '...s...', '...s...', '...S...',
    '...w...', '...w...', '...w...', '...w...', '...W...',
  ])],
  crookedWand: [L(2, 11, [
    '.G....', 'GgG...', '.G....', '..w...', '..w...', '...W..', '...w..',
    '...w..', '....W.', '....w.', '.....w', '.....s', '.....S',
  ])],
  cutlass: [L(3, 11, [
    '.m....', '.mM...', '.mM...', '..mM..', '..mM..', '..mM..',
    '...mM.', '...mM.', '...mM.', '...mM.', '.ttttT', '.t.ws.', '.t.wS.', '..tt..',
  ])],
  frostAxe: [L(23, 8, [
    '.mGG..', '.wggG.', 'MwgggG', '.wggG.', '.wGG..',
    ...rep('.w....', 9), '.s....', '.S....', '.w....', '.w....', '.w....', '.W....',
  ])],
  pickaxe: [L(21, 6, [
    '..xxxxX..',
    '.xX.M.Xx.',
    'xX..w..Xx',
    ...rep('....w....', 15),
    '....s....', '....S....', '....w....', '....w....', '....W....',
  ])],
  moonTome: [L(4, 12, [
    '.....g...', '.g.......', '.........', '.......g.',
    '.gg...gg.', 'ggggbgggg', 'gGGgbgGGg', 'ggggbgggg', 'gGGgbgGGg', 'bbbbbbbbB',
  ])],
};

// ------------------------------------------------------- unique top details
const DETAILS = {
  elderFace: L(13, 12, ['S....S']),
  goldTrim: L(15, 15, [...rep('tT', 15), 'TT']),
  goldHem: L(7, 30, ['tttttttttttttttttT']),
  soot: L(12, 16, ['SS']),
  apron: L(11, 20, ['x........x', '.xxxxxxxX.', '.xxxxxxxX.', '.xxXXXXxX.', '.xxxxxxxX.', 'xxxxxxxxxX', 'xxxxxxxxxX', 'xXxxxxxxXX']),
  tabard: L(13, 15, ['xxxxxX', 'xxxxxX', 'xxttxX', 'xttttX', 'xxttxX', 'xxttxX', 'xxxxxX', 'wwwwwW', 'xxxxxX', 'xxxxxX', '.xxxX.']),
  miParti: L(16, 15, ['..xxxxX.', ...rep('xxxxXXxX', 6), 'xxxxXX..']),
  bardBelt: L(10, 22, ['lllllttlllll']),
  druidBeard: L(12, 12, ['.hhhhhh.', 'hhhKKhhh', 'hhhhhhhH', 'hhhhhhhH', '.hhhhhH.', '.hhhhhH.', '..hhhH..', '...hH...']),
  ropeBelt: L(10, 22, ['tttttTtttttT']),
  spectacles: L(12, 9, ['.t....t.', 'tEttttEt', 't.t..t.t']),
  alchApron: L(11, 21, ['tttttttttT', 'xrxxxxxxrX', 'xxxxxxxxxX', 'xxxxxxxxxX', 'xxxxxxxxxX', 'xxxxxxxxxX', 'xxxxxxxxxX', 'xXxxxxxxXX']),
  elfCollar: L(12, 15, ['cccccccC']),
  elfBelt: L(10, 22, ['llllltTlllll']),
  pauldron: L(4, 11, ['..cccC..', '.ccccccC', 'cccccccC', 'cCcCcCcC', 'c.c.c.c.']),
  orcBelt: L(8, 22, ['tttttttxXttttttT']),
  witchPatches: L(11, 24, ['bB......', 'BB......', '........', '......bB', '......BB']),
  pirateCoat: L(8, 15, [
    '.ccccc....cccCC.',
    ...rep('cCcct......tCCcC', 6),
    '..cct......tCC..',
    ...rep('..ccc......cCC..', 3),
    '..cCc......cCC..',
    '..c.C......c.C..',
  ]),
  pirateBelt: L(13, 22, ['wwtTww']),
  pirateBeard: L(12, 12, ['..hhhh..', 'hhh..hhh', '.hhhhhh.']),
  eyePatch: L(16, 8, ['....K', '...K.', '.KKK.', '.KKK.']),
  furCuffs: L(10, 28, ['.xxxX..xxxX.']),
  hunterBelt: L(10, 22, ['wwwwwtTwwwwW']),
  gnomeNose: L(15, 15, ['rr', 'RR']),
  gnomeBeard: L(10, 16, [
    'hhh......hhh',
    '.hhhhhhhhhH.',
    'hhhhhhhhhhhH',
    'hhhhhhhhhhhH',
    'hhhhhhhhhhhH',
    '.hhhhhhhhhH.',
    '.hhhhhhhhhH.',
    '..hhhhhhhH..',
    '...hhhhhH...',
    '....hhhH....',
    '.....hH.....',
  ]),
  stole: L(12, 15, [...rep('xX....xX', 14), 'tT....tT']),
  silverBelt: L(10, 22, ['tttttEEttttT']),
  raven: L(20, 10, ['...xx.', '...xEt', '.xxxx.', 'xxXxX.', 'XxXX..', '.t.t..']),
};

// ------------------------------------------------------------------ CHARACTERS
const CHARACTERS = [
  {
    id: 'leader',
    body: 'robe', cape: 'long', head: ['circletLong'], weapon: ['sunStaff', 'lightOrb'],
    top: ['goldTrim', 'goldHem', 'elderFace'],
    palette: {
      s: '#f3d9c9', S: '#d1a993', h: '#dcd6e8', H: '#9d94b3', a: '#efe8d8', A: '#bdb19b',
      c: '#9e2342', C: '#641630', t: '#efbd45', T: '#a8741d', x: '#e23b5a', X: '#9c1d3a',
      w: '#e6cf9f', W: '#a88d5c', g: '#fff6c4', G: '#ffb11f',
    },
  },
  {
    id: 'agent-1',
    body: 'stout', head: ['braidsStout'], weapon: ['runeHammer'], top: ['apron', 'soot'],
    palette: {
      s: '#f2c8a4', S: '#c98e68', h: '#d9692b', H: '#94401b', a: '#55803f', A: '#345527',
      b: '#6b4a32', B: '#46301f', x: '#8f5b33', X: '#5f3a1f', l: '#3d2b22', L: '#241812',
      m: '#c3cbd3', M: '#6f7883', w: '#8a5a32', W: '#593820', t: '#d8b24a', T: '#9a7a28',
      g: '#ffe39a', G: '#ff7b1c',
    },
  },
  {
    id: 'agent-2',
    body: 'standard', head: ['greatHelm'], weapon: ['longsword', 'kiteShield'], top: ['tabard'],
    palette: {
      s: '#aeb8c3', S: '#6f7a87', a: '#cfd6de', A: '#7f8a96', b: '#b3bcc6', B: '#6c7682',
      l: '#8f99a4', L: '#56606b', m: '#dfe5eb', M: '#8b96a2', x: '#2f62b3', X: '#1d3c78',
      t: '#f2c24e', T: '#b0841f', r: '#de3b3b', R: '#90202a', w: '#6b4a2a', W: '#43301b',
    },
  },
  {
    id: 'agent-3',
    body: 'standard', head: ['beret'], weapon: ['lute'], top: ['miParti', 'bardBelt'],
    palette: {
      s: '#f3c9a9', S: '#c98f6d', h: '#b5532a', H: '#7a3317', a: '#c9354b', A: '#8a1f35',
      x: '#e6b53c', X: '#a77a1b', b: '#3f6d4b', B: '#264430', l: '#6b4127', L: '#43281a',
      c: '#6c3fa1', C: '#442672', t: '#f7e48c', T: '#c4a349', w: '#c88d4c', W: '#8a5a2b',
    },
  },
  {
    id: 'agent-4',
    body: 'robe', cape: 'long', head: ['antlerHood'], weapon: ['moonSickle'], top: ['ropeBelt', 'druidBeard'],
    palette: {
      s: '#c48d5d', S: '#8f5f38', h: '#6e472b', H: '#432916', a: '#5f8b3b', A: '#3b5a23',
      c: '#2f5b3b', C: '#1b3a25', w: '#eadfc4', W: '#b19e78', x: '#93cc42', X: '#5a8b25',
      t: '#c9a46a', T: '#8d6c3c', m: '#c8d0d8', M: '#7d8893', g: '#efffc4', G: '#7dff3a',
    },
  },
  {
    id: 'agent-5',
    body: 'robe', head: ['wildHair'], weapon: ['potionFlask'], top: ['alchApron', 'spectacles'],
    palette: {
      s: '#f5d2b8', S: '#cf9f85', h: '#e7ddf3', H: '#a99bc4', a: '#6b3e91', A: '#432561',
      x: '#caa56b', X: '#8e6c3d', t: '#dba442', T: '#9b6e22', r: '#e5484d', E: '#c9ecff',
      w: '#8a5a32', W: '#5a3820', g: '#ffd6f6', G: '#ff4fd8',
    },
  },
  {
    id: 'agent-6',
    body: 'standard', cape: 'short', back: ['quiver'], head: ['elfHair'], weapon: ['lightBow'],
    top: ['elfCollar', 'elfBelt'],
    palette: {
      s: '#f6ddca', S: '#d2aa94', h: '#e3f1ec', H: '#9ebfb4', a: '#3f915c', A: '#256139',
      b: '#7b5b3b', B: '#4f3a23', l: '#5b3e27', L: '#3a2717', c: '#2a8088', C: '#175259',
      w: '#a5743d', W: '#6a4724', t: '#d9b04a', T: '#9a7a28', E: '#f4efe2', g: '#e3ffff', G: '#36e4ff',
    },
  },
  {
    id: 'agent-7',
    body: 'brute', head: ['mohawk'], weapon: ['doubleAxe'], top: ['orcBelt', 'pauldron'],
    palette: {
      s: '#86a05c', S: '#596e3b', h: '#2a2430', H: '#16121b', a: '#6f4b2f', A: '#47301d',
      b: '#4b4b57', B: '#2f2f39', l: '#3b2b20', L: '#22180f', x: '#f2ebd3', X: '#c4b896',
      e: '#ff4b2e', c: '#ab9c88', C: '#706455', m: '#bcc4cc', M: '#6b7580', w: '#6d4b2b',
      W: '#44301b', t: '#a3733c', T: '#6e4a24',
    },
  },
  {
    id: 'agent-8',
    body: 'robe', head: ['witchHat'], weapon: ['crookedWand'], top: ['witchPatches'], front: ['raven'],
    palette: {
      s: '#ead9d2', S: '#c0a4a0', h: '#a7a6b8', H: '#6c6b80', a: '#3f6c5c', A: '#264638',
      b: '#857340', B: '#5a4c28', c: '#4c2d6d', C: '#2d1a46', t: '#cfa845', T: '#8f7224',
      x: '#2c2c40', X: '#16162a', w: '#6b4528', W: '#43291a', E: '#f5e27a', g: '#f3dcff', G: '#b46cff',
    },
  },
  {
    id: 'agent-9',
    body: 'standard', head: ['tricorn'], weapon: ['cutlass'],
    top: ['pirateCoat', 'pirateBelt', 'pirateBeard'], front: ['eyePatch'],
    palette: {
      s: '#c88a5a', S: '#996037', h: '#2a2226', H: '#161114', a: '#ebe3cf', A: '#b3a98f',
      b: '#4b3b2f', B: '#2f231a', c: '#9e2b2b', C: '#661a1d', t: '#e2b64b', T: '#a27b22',
      x: '#2c2631', X: '#18141c', l: '#2a2226', L: '#161114', m: '#e0e6eb', M: '#8f9aa5',
      w: '#6b4a2a', W: '#43301b',
    },
  },
  {
    id: 'agent-10',
    body: 'standard', cape: 'short', head: ['wolfHood'], weapon: ['frostAxe'],
    top: ['hunterBelt', 'furCuffs'], front: ['@fur'],
    palette: {
      s: '#f2d3c0', S: '#c9a08d', h: '#5c2f22', H: '#3a1c14', a: '#3f5571', A: '#27374b',
      b: '#6c4d35', B: '#46311f', l: '#5b4435', L: '#382a1f', x: '#a0a0ab', X: '#636370',
      r: '#d98a9a', E: '#f2f2f2', c: '#7b5d43', C: '#4f3b29', t: '#cba545', T: '#8f7224',
      w: '#6d4b2b', W: '#44301b', m: '#c9d2da', M: '#76818c', g: '#f0fdff', G: '#86e1ff',
    },
  },
  {
    id: 'agent-11',
    body: 'stout', head: ['minerHelm'], weapon: ['pickaxe'], top: ['gnomeBeard', 'gnomeNose'],
    palette: {
      s: '#f3c6aa', S: '#d09079', r: '#e3735b', R: '#b0493a', h: '#f3f1eb', H: '#bdb8ae',
      a: '#ca983b', A: '#8e6623', b: '#4c6b8b', B: '#314b64', l: '#5b3e27', L: '#3a2717',
      m: '#dca643', M: '#9b6e22', E: '#f5ecd2', x: '#a0a9b3', X: '#5e6771', w: '#8b5b33',
      W: '#5a3a20', g: '#fff6c8', G: '#ffa53b',
    },
  },
  {
    id: 'agent-12',
    body: 'robe', head: ['crescent'], weapon: ['moonTome'], top: ['stole', 'silverBelt'],
    palette: {
      s: '#8b5b3d', S: '#5f3b25', h: '#211b27', H: '#100c15', a: '#2d417c', A: '#1c2853',
      x: '#bcb5e8', X: '#7f78b8', t: '#e0e7f1', T: '#9ba7b9', b: '#5b6fa8', B: '#3a4a7c',
      E: '#ffffff', g: '#fbfdff', G: '#8fc8ff',
    },
  },
];


// Short names shown in the pane, in the same order as CHARACTERS (index 0 is the leader).
export const HERO_NAMES = {
  en: ['Archmage', 'Runesmith', 'Knight', 'Bard', 'Druid', 'Alchemist', 'Archer', 'Orc', 'Witch', 'Smuggler', 'Huntress', 'Gnome', 'Priestess'],
  es: ['Archimaga', 'Herrera', 'Caballero', 'Bardo', 'Druida', 'Alquimista', 'Arquera', 'Orco', 'Bruja', 'Corsario', 'Cazadora', 'Gnomo', 'Sacerdotisa'],
};
export const AGENT_HEROES = CHARACTERS.length - 1;

const DEFAULT_PALETTE = { K: OUTLINE, E: '#fffdf3', e: OUTLINE };
const MAGIC = new Set(['g', 'G']);

function stamp(grid, layer) {
  layer.rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const k = row[dx];
      if (k === '.') continue;
      const x = layer.x + dx, y = layer.y + dy;
      if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y][x] = k;
    }
  });
}

const asList = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
const resolve = (table, name) => {
  if (name.startsWith('@')) return asList(CAPE_LAYER[name.slice(1)]);
  const v = table[name];
  if (!v) throw new Error('Unknown layer: ' + name);
  return asList(v);
};

// Key matrix before outline and glow. Order: cape, back, body, details, head gear, weapon, front.
export function composeKeys(ch) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const stack = [
    ...(ch.cape ? asList(CAPE_LAYER[ch.cape]) : []),
    ...asList(ch.back).flatMap(n => resolve(WEAPON_LAYER, n)),
    BASE_BODY[ch.body],
    ...asList(ch.top).flatMap(n => resolve(DETAILS, n)),
    ...asList(ch.head).flatMap(n => resolve(HEAD_GEAR, n)),
    ...asList(ch.weapon).flatMap(n => resolve(WEAPON_LAYER, n)),
    ...asList(ch.front).flatMap(n => resolve(DETAILS, n)),
  ];
  stack.forEach(layer => stamp(grid, layer));
  return grid;
}

// Final cells: { color, kind } or null. kind is 'body', 'halo' (translucent glow next to an
// enchanted pixel) or 'spark' (light pixel one step further out). Adds the #141013 outline.
export function compose(ch) {
  const keys = composeKeys(ch);
  const pal = Object.assign({}, DEFAULT_PALETTE, ch.palette);
  const color = k => {
    if (!pal[k]) throw new Error(ch.id + ': no color for key ' + k);
    return pal[k];
  };
  const cells = keys.map(row => row.map(k => (k ? { color: color(k), kind: 'body', magic: MAGIC.has(k) } : null)));
  const inside = (x, y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE;
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const outline = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (cells[y][x]) continue;
    if (N4.some(([dx, dy]) => inside(x + dx, y + dy) && cells[y + dy][x + dx] && !cells[y + dy][x + dx].magic)) outline.push([x, y]);
  }
  outline.forEach(([x, y]) => { cells[y][x] = { color: OUTLINE, kind: 'body', magic: false }; });
  const magicNear = (x, y, r) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if ((dx || dy) && inside(x + dx, y + dy) && keys[y + dy][x + dx] && MAGIC.has(keys[y + dy][x + dx])) return true;
    }
    return false;
  };
  const halo = [], sparks = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (cells[y][x]) continue;
    if (magicNear(x, y, 1)) halo.push([x, y]);
    else if (magicNear(x, y, 2) && (x * 3 + y * 5) % 4 === 0) sparks.push([x, y]);
  }
  halo.forEach(([x, y]) => { cells[y][x] = { color: pal.G, kind: 'halo', magic: false }; });
  sparks.forEach(([x, y]) => { cells[y][x] = { color: pal.g, kind: 'spark', magic: false }; });
  return cells;
}

// One path per color, in 1-unit pixels: "M x y h w v 1 h -w z" for each horizontal run.
function pathsFor(cells, kind) {
  const byColor = new Map();
  for (let y = 0; y < SIZE; y++) {
    let x = 0;
    while (x < SIZE) {
      const c = cells[y][x];
      if (!c || c.kind !== kind) { x += 1; continue; }
      const start = x;
      while (x < SIZE && cells[y][x] && cells[y][x].kind === kind && cells[y][x].color === c.color) x += 1;
      byColor.set(c.color, (byColor.get(c.color) || '') + 'M' + start + ' ' + y + 'h' + (x - start) + 'v1h-' + (x - start) + 'z');
    }
  }
  let out = '';
  for (const [fill, d] of byColor) out += '<path fill="' + fill + '" d="' + d + '"/>';
  return out;
}

const cache = new Map();
// SVG fragments for one hero at 1 unit per pixel, cached: { body, halo, spark }.
export function heroParts(index) {
  const i = ((index % CHARACTERS.length) + CHARACTERS.length) % CHARACTERS.length;
  if (!cache.has(i)) {
    const cells = compose(CHARACTERS[i]);
    cache.set(i, { body: pathsFor(cells, 'body'), halo: pathsFor(cells, 'halo'), spark: pathsFor(cells, 'spark') });
  }
  return cache.get(i);
}

// Agent heroes cycle 1..12; `order` is 0 for the first agent of the session.
export function heroForAgent(order) {
  return 1 + (order % AGENT_HEROES);
}

// Every layer row has the same width and stays inside 32 x 32; every hero composes.
export function validate() {
  const problems = [];
  const check = (name, layer) => {
    const w = layer.rows[0].length;
    layer.rows.forEach((r, i) => { if (r.length !== w) problems.push(name + ' row ' + i + ': ' + r.length + ' != ' + w); });
    if (layer.x < 0 || layer.x + w > SIZE || layer.y < 0 || layer.y + layer.rows.length > SIZE) problems.push(name + ': out of bounds');
  };
  const all = { BASE_BODY, CAPE_LAYER, HEAD_GEAR, WEAPON_LAYER, DETAILS };
  Object.entries(all).forEach(([group, table]) => Object.entries(table).forEach(([n, v]) => asList(v).forEach((l, i) => check(group + '.' + n + '[' + i + ']', l))));
  CHARACTERS.forEach(ch => { try { compose(ch); } catch (e) { problems.push(e.message); } });
  return problems;
}

export { BASE_BODY, CAPE_LAYER, HEAD_GEAR, WEAPON_LAYER, DETAILS, CHARACTERS, OUTLINE };
