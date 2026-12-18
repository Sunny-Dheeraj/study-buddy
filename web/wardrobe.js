import { esc } from './ui.js';

const colors = {
  campus_vest:['#9279ba','#5f4781','#f1dcab'],
  rain_jacket:['#e0aa56','#956739','#fff0b5'],
  fleece_cardigan:['#e08eaa','#a8577b','#ffe0cd'],
  pilot_vest:['#45658f','#293e65','#83e2ca'],
  sunny_varsity:['#8877bc','#544275','#faf4de'],
  akshu_cardigan:['#83b6a1','#426d64','#ffdeae'],
  kitty_pinafore:['#d44168','#923c59','#fff0db'],
  melody_cape:['#c94d79','#8d335e','#ffe6ce'],
  kuromi_jacket:['#9c78c6','#56416f','#efa9c7'],
  pochacco_tracksuit:['#6ba6bc','#3f6684','#f1e6c2'],
  cinna_fleece:['#99bbdb','#557da3','#f7f1dc'],
  lumen_jacket:['#60b8a2','#336f6b','#e0f8c8'],
  cinder_vest:['#a85645','#663747','#ffd288'],
  orbit_suit:['#585fb3','#333878','#c2f6ee'],
  quartz_wrap:['#c390cd','#755083','#f8deee'],
};

// Neck and hem in sprite percentages. Height is calibrated separately from
// width so short plush bodies and taller figures keep their proportions.
const torso = {
  chibi_boy:[50,40,31,67], chibi_girl:[50,39,30,66],
  hello_kitty:[51,55,43,89], my_melody:[49,55,46,91],
  cinnamoroll:[51,58,39,81], kuromi:[50,62,39,86],
  pochacco:[49,60,30,82], badtz_maru:[50,60,29,82],
  keroppi:[49,60,31,84], pompompurin:[50,62,32,83],
  chiikawa:[50,63,30,82], hachiware:[49,63,30,82],
  usagi:[50,70,29,85], momonga:[48,69,32,87],
  mochi:[55,57,33,81], pip:[46,56,33,81], pixel:[55,58,32,83],
  nova:[47,60,32,84], pebble:[54,58,33,82], sage:[50,56,34,81],
  bolt:[55,61,33,83], ember:[49,60,31,83],
  ben_tennyson:[52,56,42,99], gwen_tennyson:[50,17,16,47], alien_x:[50,18,24,45],
  lumen:[50,55,43,81], cinder:[47,53,42,79], orbit:[50,58,41,81], quartz:[44,57,40,80],
};

export function outfitFits(item, buddy) {
  if (item?.type !== 'outfit' || !Object.hasOwn(torso, buddy) || ['ben_tennyson','gwen_tennyson','alien_x'].includes(buddy)) return false;
  if (item.forBuddy) return item.forBuddy === buddy;
  return ['chibi_boy','chibi_girl'].includes(buddy);
}

const illustratedOutfits = {
  kitty_pinafore:'hello_kitty', melody_cape:'my_melody', cinna_fleece:'cinnamoroll', kuromi_jacket:'kuromi',
  pochacco_tracksuit:'pochacco', sunny_varsity:'chibi_boy', akshu_cardigan:'chibi_girl',
  lumen_jacket:'lumen',
  cinder_vest:'cinder', orbit_suit:'orbit', quartz_wrap:'quartz',
};

const generalIllustrated = new Set(['campus_vest','rain_jacket','fleece_cardigan','pilot_vest']);
export const illustratedOutfit = (buddy, item) => illustratedOutfits[item?.id] === buddy ||
  (generalIllustrated.has(item?.id) && ['chibi_boy','chibi_girl'].includes(buddy));

const tailoredReplacements = {
  hello_kitty:'kitty_pinafore', my_melody:'melody_cape',
  cinnamoroll:'cinna_fleece', kuromi:'kuromi_jacket', pochacco:'pochacco_tracksuit',
  lumen:'lumen_jacket', cinder:'cinder_vest',
  orbit:'orbit_suit', quartz:'quartz_wrap',
};

export function repairLegacyOutfits(state) {
  if (!state.outfits || !Array.isArray(state.owned)) return false;
  let changed = false;
  const removed = {gwen_hoodie:26, ben_hoodie:26, cosmic_vest:28};
  for (const [id, cost] of Object.entries(removed)) {
    if (state.owned.includes(id)) {
      state.owned = state.owned.filter(owned => owned !== id);
      const purchase = state.rewards?.some(row => row.id === `buy-${id}`);
      const refunded = state.rewards?.some(row => row.id === `refund-${id}`);
      if (purchase && !refunded && Number.isSafeInteger(state.stars + cost)) {
        state.stars += cost;
        state.rewards.unshift({id:`refund-${id}`,title:'Refund for removed outfit',stars:cost,date:new Date().toISOString().slice(0,10),claimed:true});
      }
      changed = true;
    }
  }
  for (const [buddy,id] of Object.entries(state.outfits)) {
    if (removed[id] || ['ben_tennyson','gwen_tennyson','alien_x'].includes(buddy)) { delete state.outfits[buddy]; changed = true; }
  }
  for (const [buddy, replacement] of Object.entries(tailoredReplacements)) {
    const current = state.outfits[buddy];
    if (!['campus_vest','rain_jacket','fleece_cardigan','pilot_vest'].includes(current) || !state.owned.includes(current)) continue;
    state.outfits[buddy] = replacement;
    if (!state.owned.includes(replacement)) state.owned.push(replacement);
    changed = true;
  }
  return changed;
}

export function outfitArt(id) {
  if (!Object.hasOwn(colors, id)) return '';
  const [fabric, trim, detail] = colors[id];
  const jacket = id.endsWith('jacket') || id.endsWith('hoodie') || id.endsWith('tracksuit') || id.endsWith('suit');
  const cardigan = id.endsWith('cardigan') || id.endsWith('fleece') || id.endsWith('wrap');
  const pinafore = id === 'kitty_pinafore';
  const cape = id === 'melody_cape';
  if (cape) return `<svg class="outfit-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="melody-cape-fill" x2="0" y2="1"><stop stop-color="#ffcfda"/><stop offset="1" stop-color="#ce7896"/></linearGradient></defs><path d="M33 7Q50 20 67 7L81 32Q77 54 92 91Q50 102 8 91Q22 53 19 32Z" fill="url(#melody-cape-fill)" stroke="#ae5c7d" stroke-width="2"/><path d="M34 9Q50 24 66 9L62 27Q50 39 38 27Z" fill="#fff1e9"/><path d="M48 29v55" stroke="#f8dbe2" stroke-width="3"/><circle cx="50" cy="33" r="4" fill="#efb96f"/><path d="M26 76Q50 86 74 76" fill="none" stroke="#f8dbe2" stroke-width="2"/></svg>`;
  const badge = id === 'quartz_wrap'
    ? '<path d="m68 32 4 6 6 4-6 4-4 6-4-6-6-4 6-4Z"/>'
    : '<path d="M57 36h19v15H57Z"/>';
  const cut = pinafore
    ? 'M29 8H40V31H60V8H71L72 46 87 88Q50 99 13 88L28 46Z'
    : jacket
    ? 'M36 5 19 12 3 39 16 49 24 37 21 89Q50 96 79 89L76 37 84 49 97 39 81 12 64 5Q50 21 36 5Z'
    : 'M36 5 18 12Q22 37 13 44L19 89Q50 96 81 89L87 44Q78 37 82 12L64 5Q50 21 36 5Z';
  return `<svg class="outfit-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="${cut}" fill="${fabric}" stroke="${trim}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M20 83q30 7 60 0" stroke="${trim}" stroke-width="5" fill="none"/>
    ${pinafore ? `<path d="M29 46h42M37 53l-6 29m32-29 6 29" stroke="${trim}" stroke-width="3" fill="none"/>
      <circle cx="34" cy="38" r="4" fill="${detail}"/><circle cx="66" cy="38" r="4" fill="${detail}"/>`
      : `<path d="M36 7q14 17 28 0" stroke="${detail}" stroke-width="4" fill="none"/>`}
    ${cardigan ? `<path d="M37 11 57 43 55 89M63 10 42 40 45 88" fill="none" stroke="${trim}" stroke-width="3"/>
      <path d="M50 52h3m-4 12h3m-4 12h3" stroke="${detail}" stroke-width="4" stroke-linecap="round"/>`
      : pinafore ? '' : `<path d="M50 18v72" stroke="${trim}" stroke-width="3"/><path d="M49 27h5v7h-5Z" fill="${detail}"/>`}
    <g fill="${detail}">${badge}</g>
    <path d="M24 67h14m24 0h14" stroke="${trim}" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

export function fittedOutfit(buddy, item) {
  if (!outfitFits(item, buddy)) return '';
  const [x, top, width, hem] = torso[buddy];
  const plush = ['hello_kitty','my_melody','cinnamoroll','kuromi','pochacco','badtz_maru','keroppi','pompompurin','chiikawa','hachiware','usagi','momonga'].includes(buddy);
  const art = plush ? plushOutfitArt(item.id, buddy) : outfitArt(item.id);
  return art ? `<span class="fitted-outfit ${plush ? 'fitted-plush' : ''} outfit-${item.id}" style="left:${x}%;top:${top}%;width:${width}%;height:${hem - top}%" role="img" aria-label="${esc(item.name)}">${art}</span>` : '';
}

function plushOutfitArt(id, buddy) {
  const [fabric, trim, detail] = colors[id] || [];
  if (!fabric) return '';
  // The portraits already include notebooks and hands. Colour the visible fabric
  // while keeping the portrait's plush texture and foreground props intact.
  const book = {
    my_melody:'M39 35Q50 32 61 35L63 87Q50 95 37 87Z',
    hello_kitty:'M17 34Q31 29 43 36L46 86Q31 92 16 84Z',
    kuromi:'M22 29Q37 26 55 32L58 89Q38 94 21 83Z',
  }[buddy] || '';
  const garment = `M35 9Q50 17 65 9L83 20Q91 36 82 55L70 50 72 87Q50 98 28 87L30 50 18 55Q9 36 17 20Z ${book}`;
  return `<svg class="outfit-art plush-fabric" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="${garment}" fill="${fabric}" fill-rule="evenodd" opacity=".86"/>
    <path d="M35 10Q50 21 65 10M19 23Q25 30 29 51M81 23Q75 30 71 51" fill="none" stroke="${detail}" stroke-width="2" opacity=".68"/>
  </svg>`;
}

