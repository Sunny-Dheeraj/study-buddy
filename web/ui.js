let chibiNames={};
export function setChibiNames(names={}) {chibiNames={};for(const id of ['chibi_boy','chibi_girl']) if(typeof names?.[id]==='string' && /^[\p{L}\p{N} .'-]{1,24}$/u.test(names[id])) chibiNames[id]=names[id];}
export const buddyCollections = [
  ['sanrio','Sanrio'], ['chiikawa','Chiikawa'], ['chibi','Chibi'],
  ['ben10','Ben 10'], ['space_crew','Space Crew'], ['original','Originals'],
];
const spaceCrew = {
  lumen: { name:'Lumen', tint:'mint', trait:'A gentle alien who likes quiet study sessions', greeting:'Let’s start with one question.', cost:35 },
  cinder: { name:'Cinder', tint:'peach', trait:'A gecko who gets excited about tricky problems', greeting:'Pick the hard one. We’ll break it into steps.', cost:40, starter:false },
  orbit: { name:'Orbit', tint:'blue', trait:'A curious explorer with a soft spot for facts', greeting:'What are we curious about today?', cost:45, starter:false },
  quartz: { name:'Quartz', tint:'lavender', trait:'A crystal pangolin who loves making flashcards', greeting:'What’s one thing you want to remember?', cost:50, starter:false },
};
export const buddies = {
  chibi_boy: { get name(){return chibiNames.chibi_boy || 'Sunny';}, series:'chibi', type:'cozy', trait:'A curious chibi study friend', tint:'lavender', greeting:'Let’s figure it out, one idea at a time.' },
  chibi_girl: { get name(){return chibiNames.chibi_girl || 'Akshu';}, series:'chibi', type:'cozy', trait:'A thoughtful chibi revision partner', tint:'mint', greeting:'A little practice brings a little confidence.' },
  ben_tennyson:{name:'Ben Tennyson',series:'ben10',type:'arcade',trait:'A quick-thinking partner for your next study mission',tint:'mint',greeting:'Time for a study mission!'},
  gwen_tennyson:{name:'Gwen Tennyson',series:'ben10',type:'arcade',trait:'A clever partner for solving tricky topics',tint:'blue',greeting:'Let’s think this through together.'},
  four_arms:{name:'Four Arms',series:'ben10',type:'arcade',artPending:true,starter:false,trait:'Generated artwork pending',tint:'peach',greeting:'We can handle this, one task at a time.'},
  alien_x:{name:'Alien X',series:'ben10',type:'arcade',starter:false,signedInOnly:true,trait:'A cosmic companion for your biggest study goals',tint:'blue',greeting:'One idea can open a universe of possibilities.'},
  ...Object.fromEntries(Object.entries(spaceCrew).map(([id, buddy]) => [id, { ...buddy, series:'space_crew', type:'arcade' }])),
  hello_kitty: { name: 'Hello Kitty', series:'sanrio', type:'cozy', trait:'A cheerful friend for every study day', tint:'rose', greeting:'Let’s start with one small step!' },
  my_melody: { name: 'My Melody', series:'sanrio', type:'cozy', trait:'A gentle planner with a pink notebook', tint:'rose', greeting:'We can take our time and do our best.' },
  cinnamoroll: { name: 'Cinnamoroll', series:'sanrio', type:'cozy', trait:'A dreamy buddy who loves new ideas', tint:'blue', greeting:'Let’s make learning feel light today.' },
  kuromi: { name: 'Kuromi', series:'sanrio', type:'arcade', trait:'A bold buddy for tricky challenges', tint:'lavender', greeting:'Let’s beat this challenge together!' },
  pochacco: { name: 'Pochacco', series:'sanrio', type:'cozy', trait:'A playful puppy with a study notebook', tint:'blue', greeting:'Let’s learn something new together!' },
  badtz_maru: { name: 'Badtz-Maru', series:'sanrio', type:'arcade', trait:'A mischievous penguin with big ideas', tint:'blue', greeting:'Let’s take on the hard part first!' },
  keroppi: { name: 'Keroppi', series:'sanrio', type:'cozy', trait:'A bright little frog who loves practice', tint:'mint', greeting:'Hop into one question with me!' },
  pompompurin: { name: 'Pompompurin', series:'sanrio', type:'cozy', trait:'A calm friend for cozy study sessions', tint:'peach', greeting:'Let’s learn at our own pace.' },
  chiikawa: { name: 'Chiikawa', series:'chiikawa', type:'cozy', trait:'A tiny friend with a big heart', tint:'rose', greeting:'One little win at a time!' },
  hachiware: { name: 'Hachiware', series:'chiikawa', type:'cozy', trait:'A curious friend who loves books', tint:'blue', greeting:'Tell me what you learned today!' },
  usagi: { name: 'Usagi', series:'chiikawa', type:'cozy', trait:'An energetic study cheerleader', tint:'peach', greeting:'Let’s keep going!' },
  momonga: { name: 'Momonga', series:'chiikawa', type:'cozy', trait:'A playful companion with a satchel', tint:'blue', greeting:'Let’s explore something new!' },
  mochi: { name: 'Mochi', type: 'cozy', trait: 'A gentle little bookworm', tint: 'lavender', greeting: 'A little progress every day adds up.' },
  pip: { name: 'Pip', type: 'cozy', trait: 'Your cheerful study cheerleader', tint: 'rose', greeting: 'Ready when you are. Let’s make today count!' },
  pixel: { name: 'Pixel', type: 'arcade', trait: 'A curious robot explorer', tint: 'mint', greeting: 'Ready for the next mission?' },
  nova: { name: 'Nova', type: 'arcade', trait: 'A brave little space cadet', tint: 'blue', greeting: 'Small steps can take you a long way.' },
  pebble: { name: 'Pebble', type: 'cozy', trait: 'An axolotl with a notebook', tint: 'rose', greeting: 'Let’s write down the first thing we want to learn.' },
  sage: { name: 'Sage', type: 'cozy', trait: 'An owl who loves a quiet library', tint: 'mint', greeting: 'One question at a time is plenty.' },
  bolt: { name: 'Bolt', type: 'arcade', trait: 'A robot beetle that loves puzzles', tint: 'lavender', greeting: 'Pick a puzzle. We’ll work it out together.' },
  ember: { name: 'Ember', type: 'arcade', trait: 'A red panda exploring the stars', tint: 'peach', greeting: 'Let’s put one more star on the map today.' },
};

export const shop = [
  { id:'chibi_boy', type:'buddy', name:'Sunny', cost:40, tint:'lavender' },
  { id:'chibi_girl', type:'buddy', name:'Akshu', cost:40, tint:'mint' },
  ...['ben_tennyson','gwen_tennyson','four_arms'].map(id=>({id,type:'buddy',name:buddies[id].name,cost:40,tint:buddies[id].tint})),
  {id:'alien_x',type:'buddy',name:'Alien X',cost:60,tint:'blue',signedInOnly:true},
  ...Object.entries(spaceCrew).map(([id, { name, cost, tint }]) => ({ id, type:'buddy', name, cost, tint })),
  { id: 'hello_kitty', type: 'buddy', name: 'Hello Kitty', cost: 40, tint: 'rose' },
  { id: 'my_melody', type: 'buddy', name: 'My Melody', cost: 40, tint: 'rose' },
  { id: 'cinnamoroll', type: 'buddy', name: 'Cinnamoroll', cost: 40, tint: 'blue' },
  { id: 'kuromi', type: 'buddy', name: 'Kuromi', cost: 40, tint: 'lavender' },
  { id: 'pochacco', type: 'buddy', name: 'Pochacco', cost: 40, tint: 'blue' },
  { id: 'badtz_maru', type: 'buddy', name: 'Badtz-Maru', cost: 40, tint: 'blue' },
  { id: 'keroppi', type: 'buddy', name: 'Keroppi', cost: 40, tint: 'mint' },
  { id: 'pompompurin', type: 'buddy', name: 'Pompompurin', cost: 40, tint: 'peach' },
  { id: 'chiikawa', type: 'buddy', name: 'Chiikawa', cost: 40, tint: 'rose' },
  { id: 'hachiware', type: 'buddy', name: 'Hachiware', cost: 40, tint: 'blue' },
  { id: 'usagi', type: 'buddy', name: 'Usagi', cost: 40, tint: 'peach' },
  { id: 'momonga', type: 'buddy', name: 'Momonga', cost: 40, tint: 'blue' },
  { id: 'mochi', type: 'buddy', name: 'Mochi', cost: 40, tint: 'lavender' },
  { id: 'pip', type: 'buddy', name: 'Pip', cost: 40, tint: 'rose' },
  { id: 'pixel', type: 'buddy', name: 'Pixel', cost: 40, tint: 'mint' },
  { id: 'nova', type: 'buddy', name: 'Nova', cost: 40, tint: 'blue' },
  { id: 'pebble', type: 'buddy', name: 'Pebble', cost: 40, tint: 'rose' },
  { id: 'sage', type: 'buddy', name: 'Sage', cost: 40, tint: 'mint' },
  { id: 'bolt', type: 'buddy', name: 'Bolt', cost: 40, tint: 'lavender' },
  { id: 'ember', type: 'buddy', name: 'Ember', cost: 40, tint: 'peach' },
  { id: 'beret', type: 'wear', name: 'Cherry beret', emoji: '🎀', cost: 15, tint: 'rose' },
  { id: 'crown', type: 'wear', name: 'Star crown', emoji: '👑', cost: 25, tint: 'lavender' },
  { id: 'goggles', type: 'wear', name: 'Explorer goggles', emoji: '🥽', cost: 20, tint: 'blue' },
  { id: 'headphones', type: 'wear', name: 'Star headphones', emoji: '🎧', cost: 20, tint: 'lavender' },
  { id: 'glasses', type: 'wear', name: 'Study glasses', emoji: '👓', cost: 15, tint: 'blue' },
  { id: 'scarf', type: 'wear', name: 'Comfy scarf', emoji: '🧣', cost: 18, tint: 'rose' },
  { id: 'backpack', type: 'wear', name: 'Tiny backpack', emoji: '🎒', cost: 25, tint: 'peach' },
  { id: 'flowerpin', type: 'wear', name: 'Flower pin', emoji: '🌼', cost: 12, tint: 'mint' },
  { id:'nebula_visor', type:'wear', name:'Nebula visor', cost:22, tint:'blue' },
  { id:'moon_beanie', type:'wear', name:'Moon beanie', cost:16, tint:'lavender' },
  { id:'comet_bow', type:'wear', name:'Comet bow tie', cost:14, tint:'peach' },
  { id:'saturn_pin', type:'wear', name:'Saturn hair clip', cost:12, tint:'mint' },
  { id:'petal_frames', type:'wear', name:'Petal frames', cost:18, tint:'rose' },
  { id:'aurora_bandana', type:'wear', name:'Aurora bandana', cost:19, tint:'mint' },
  { id:'star_frames', type:'wear', name:'Star frames', cost:20, tint:'peach' },
  { id:'leaf_clip', type:'wear', name:'Fern hair clip', cost:10, tint:'mint' },
  { id:'pearl_headband', type:'wear', name:'Pearl headband', cost:18, tint:'rose' },
  { id:'meteor_charm', type:'wear', name:'Meteor necklace', cost:16, tint:'lavender' },
  { id:'campus_vest', type:'outfit', name:'Campus vest', cost:18, tint:'lavender' },
  { id:'rain_jacket', type:'outfit', name:'Honey rain jacket', cost:22, tint:'peach' },
  { id:'fleece_cardigan', type:'outfit', name:'Rose fleece cardigan', cost:22, tint:'rose' },
  { id:'pilot_vest', type:'outfit', name:'Pilot vest', cost:24, tint:'blue' },
  { id:'sunny_varsity', type:'outfit', name:'Lavender varsity jacket', cost:26, tint:'lavender', forBuddy:'chibi_boy' },
  { id:'akshu_cardigan', type:'outfit', name:'Mint petal cardigan', cost:26, tint:'mint', forBuddy:'chibi_girl' },
  { id:'kitty_pinafore', type:'outfit', name:'Strawberry pinafore', cost:26, tint:'rose', forBuddy:'hello_kitty' },
  { id:'melody_cape', type:'outfit', name:'My Melody rose cape', cost:26, tint:'rose', forBuddy:'my_melody' },
  { id:'kuromi_jacket', type:'outfit', name:'Midnight jacket', cost:26, tint:'lavender', forBuddy:'kuromi' },
  { id:'pochacco_tracksuit', type:'outfit', name:'Blue tracksuit top', cost:26, tint:'blue', forBuddy:'pochacco' },
  { id:'cinna_fleece', type:'outfit', name:'Cloud fleece', cost:26, tint:'blue', forBuddy:'cinnamoroll' },
  { id:'lumen_jacket', type:'outfit', name:'Lagoon jacket', cost:26, tint:'mint', forBuddy:'lumen' },
  { id:'cinder_vest', type:'outfit', name:'Ember explorer vest', cost:26, tint:'peach', forBuddy:'cinder' },
  { id:'orbit_suit', type:'outfit', name:'Deep space flight suit', cost:26, tint:'blue', forBuddy:'orbit' },
  { id:'quartz_wrap', type:'outfit', name:'Amethyst wrap', cost:26, tint:'lavender', forBuddy:'quartz' },
  { id: 'plant', type: 'room', name: 'Desk plant', emoji: '🪴', cost: 10, tint: 'mint' },
  { id: 'lamp', type: 'room', name: 'Moon lamp', emoji: '🌙', cost: 20, tint: 'blue' },
  { id: 'bookshelf', type: 'room', name: 'Bookshelf', emoji: '📚', cost: 18, tint: 'peach' },
  { id: 'cushion', type: 'room', name: 'Cloud cushion', emoji: '☁️', cost: 14, tint: 'blue' },
  { id: 'telescope', type: 'room', name: 'Star telescope', emoji: '🔭', cost: 24, tint: 'lavender' },
  { id: 'tea', type: 'room', name: 'Tea set', emoji: '🫖', cost: 16, tint: 'rose' },
  { id:'lava_lamp', type:'room', name:'Lava lamp', cost:14, tint:'peach' },
  { id:'mini_rover', type:'room', name:'Mini moon rover', cost:22, tint:'blue' },
  { id:'terrarium', type:'room', name:'Glow terrarium', cost:18, tint:'mint' },
  { id:'record_player', type:'room', name:'Pocket record player', cost:20, tint:'rose' },
  { id:'book_cart', type:'room', name:'Rolling book cart', emoji:'📚', cost:18, tint:'lavender' },
  { id:'plush_comet', type:'room', name:'Comet plush', emoji:'☄️', cost:15, tint:'blue' },
  { id:'bamboo_fountain', type:'room', name:'Bamboo fountain', emoji:'🎋', cost:20, tint:'mint' },
  { id:'tea_lantern', type:'room', name:'Paper lantern', emoji:'🏮', cost:16, tint:'peach' },
  { id:'study_clock', type:'room', name:'Retro desk clock', emoji:'⏰', cost:14, tint:'rose' },
  { id: 'cottage', type: 'home', name: 'Cozy cottage', emoji: '🏡', cost: 35, tint: 'rose' },
  { id: 'station', type: 'home', name: 'Orbital station', emoji: '🪐', cost: 35, tint: 'blue' },
  { id: 'cloudloft', type: 'home', name: 'Cloud loft', emoji: '☁️', cost: 45, tint: 'blue' },
  { id: 'treehouse', type: 'home', name: 'Forest treehouse', emoji: '🌳', cost: 45, tint: 'mint' },
  { id: 'moonlibrary', type: 'home', name: 'Moon library', emoji: '📖', cost: 50, tint: 'lavender' },
  { id:'aurora_observatory', type:'home', name:'Aurora observatory', cost:45, tint:'blue' },
  { id:'coral_hideout', type:'home', name:'Coral hideout', cost:42, tint:'mint' },
  { id:'crystal_grotto', type:'home', name:'Crystal grotto', cost:48, tint:'lavender' },
  { id:'rainy_cafe', type:'home', name:'Rainy day café', cost:42, tint:'peach' },
  { id:'bamboo_studio', type:'home', name:'Bamboo studio', cost:44, tint:'mint' },
];

const paths = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M9 21v-7h6v7',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2z M3 10h18 M8 3v4 M16 3v4 M8 14h2m4 0h2m-8 3h2',
  check: 'M4 12l5 5L20 6',
  attendance: 'M9 4h6v4H9z M9 6H5v15h14V6h-4 M8 14l2 2 5-5',
  timer: 'M12 8v5l3 2 M4 13a8 8 0 1 0 16 0 8 8 0 1 0-16 0z M9 2h6m5 4 1 1',
  graph: 'M3 3v18h18 M7 16v-4m5 4V9m5 7V5',
  learn: 'M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2z M12 7v14',
  notes: 'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6',
  chat: 'M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.7-.3-3.9-.9L4 20l.9-3.5a8.5 8.5 0 1 1 15.6-5z M8 12h.1m3.9 0h.1m3.9 0h.1',
  buddy: 'M5 10c-4-3-1-8 3-6 2 2 1 4 1 4h6s-1-2 1-4c4-2 7 3 3 6 1.5 1.2 2 2.8 2 5 0 3.9-4 6-9 6s-9-2.1-9-6c0-2.2.5-3.8 2-5z M8 14h.1m7.9 0h.1 M10 17h4',
  people: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M17 15a4 4 0 0 1 4 4v2 M6 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z M16 5a3 3 0 0 1 0 6',
  settings: 'M4 6h16M4 12h16M4 18h16 M8 4v4m8 2v4m-6 2v4',
  star: 'M12 2.5l2.9 6 6.6 1-4.8 4.7 1.1 6.6-5.8-3.1-5.8 3.1 1.1-6.6-4.8-4.7 6.6-1z',
  plus: 'M12 5v14 M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  logout: 'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5 M14 8l4 4-4 4 M18 12H9',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  send: 'M3 4l18 8-18 8 4-8z M7 12h14',
  bag: 'M4 8h16l1 13H3z M9 9V6a3 3 0 0 1 6 0v3',
};

export const icon = (name, size = 19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.star}"/></svg>`;
export const esc = (value = '') => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
export const brandName = 'Little Lilac by Akshu';
export const brandMark = `<img class="brand-logo" src="/assets/little-lilac-logo.png" alt="" aria-hidden="true">`;
export const uuid = () => crypto.randomUUID();
export const DAY = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export function isoDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const today = () => isoDate();
export function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
}
export const formatDate = (value, options = { day: 'numeric', month: 'short' }) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', options) : '—';
export const time = value => value ? new Date(`2000-01-01T${value}`).toLocaleTimeString('en-IN', { hour:'numeric', minute:'2-digit' }) : '—';
export const heading = (title, detail = '', controls = '') => `<div class="page-heading"><div><h1>${title}</h1>${detail ? `<p>${detail}</p>` : ''}</div>${controls}</div>`;
export const boxHead = (title, controls = '', detail = '') => `<div class="card-head"><div><h2>${title}</h2>${detail ? `<p>${detail}</p>` : ''}</div>${controls}</div>`;
export const button = (label, action, value = '', kind = 'secondary', symbol = '') => `<button type="button" class="btn ${kind}" data-action="${action}" data-value="${esc(value)}">${symbol ? icon(symbol, 17) : ''}${label}</button>`;
export const link = (label, route) => `<a class="text-link" href="#${route}">${label}</a>`;
export const empty = (message, control = '') => `<div class="empty"><p>${message}</p>${control}</div>`;
export const sprite = (id, size = '') => `<span class="sprite sprite-${Object.hasOwn(buddies, id) ? id : 'mochi'} ${size} ${buddies[id]?.artPending?'art-pending':''}" role="img" aria-label="${esc(buddies[id]?.name || 'Study partner')}">${buddies[id]?.artPending?'Artwork pending':''}</span>`;
export const field = (label, name, value, type = 'text', attrs = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
export const select = (label, name, choices, selected) => `<label>${label}<select name="${name}">${choices.map(([value, label]) => `<option value="${esc(value)}" ${String(selected) === String(value) ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>`;
export const submit = (label = 'Save') => `<div class="form-actions"><button class="btn primary" type="submit">${label}</button></div>`;

let authToken = async () => null;
let hostedTransport;
export function useHostedTransport(transport) { hostedTransport = transport; }
export function useAuthToken(provider) { authToken = provider; }

export async function api(path, payload) {
  if (hostedTransport) return hostedTransport(path,payload);
  const token = await authToken();
  const headers = token ? { Authorization:`Bearer ${token}` } : {};
  const options = payload === undefined ? { headers } : {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  };
  const res = await fetch(`/api/${path}`, options);
  const body = await res.json();
  if (!res.ok) throw Object.assign(new Error(body.error || 'Something went wrong.'), { status:res.status });
  return body;
}
