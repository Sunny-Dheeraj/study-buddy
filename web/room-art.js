import {esc} from './ui.js';

// Coordinates match each portrait's square sprite viewport, including transparent padding.
// [centre x, top of head, eye line, face width, neckline, body width]
export const fittings = {
  chibi_boy:[50,3,27,25,40,37], chibi_girl:[50,3,27,24,40,35],
  hello_kitty:[51,8,42,48,59,45], my_melody:[49,8,48,42,63,42],
  cinnamoroll:[51,20,39,45,58,43], kuromi:[50,16,46,44,63,41],
  pochacco:[49,19,44,39,58,38], badtz_maru:[50,16,41,38,61,38],
  keroppi:[50,9,24,36,60,43], pompompurin:[50,15,39,51,62,45],
  chiikawa:[50,12,41,45,63,43], hachiware:[49,13,41,45,63,43],
  usagi:[50,27,46,43,70,42], momonga:[48,23,47,42,69,43],
  mochi:[55,12,37,44,56,45], pip:[46,10,36,37,56,40],
  pixel:[55,16,36,45,57,40], nova:[47,24,35,37,60,42],
  pebble:[54,19,37,43,58,42], sage:[50,14,37,46,55,45],
  bolt:[55,22,43,43,61,42], ember:[49,25,39,40,60,42],
  ben_tennyson:[50,2,36,43,57,49], gwen_tennyson:[50,1,9,14,18,25], alien_x:[50,6,11,10,17,39],
  lumen:[50,16,39,56,55,48], cinder:[47,20,37,58,53,45],
  orbit:[50,12,42,59,58,51], quartz:[44,18,43,52,57,50],
};

const designs = {
  crown:'<path d="M12 69 6 22 30 43 50 9 70 43 94 22 88 69Z" fill="#f9ce62" stroke="#ad732e" stroke-width="4"/><path d="M12 69H88V83H12Z" fill="#eab14a" stroke="#ad732e" stroke-width="4"/><circle cx="30" cy="63" r="6" fill="#ec80a4"/><circle cx="50" cy="59" r="7" fill="#9b8bdf"/><circle cx="70" cy="63" r="6" fill="#7ec9d4"/>',
  beret:'<path d="M12 67C-5 34 21 15 50 19 84 3 108 40 87 64Z" fill="#e5688f" stroke="#ad3b63" stroke-width="4"/><path d="M13 64Q50 49 88 62L86 76Q50 66 16 78Z" fill="#c64670"/><path d="M49 20 53 9" stroke="#913957" stroke-width="6" stroke-linecap="round"/>',
  glasses:'<path d="M5 31H43L40 66Q24 79 10 63ZM57 31H95L90 63Q76 79 60 66Z" fill="#bce1f44d" stroke="#49395e" stroke-width="5"/><path d="M43 40Q50 33 57 40M5 35 0 28M95 35 100 28" fill="none" stroke="#49395e" stroke-width="5"/><path d="M15 39 22 39M66 39 74 39" stroke="#fff" stroke-width="3"/>',
  goggles:'<path d="M0 45H100" stroke="#6b5a92" stroke-width="10"/><path d="M8 25Q50 14 92 25L88 68Q72 87 50 64 28 87 12 68Z" fill="#9dddfaab" stroke="#45648b" stroke-width="5"/><path d="M18 32 33 28M61 28 77 30" stroke="white" stroke-width="5" stroke-linecap="round"/>',
  headphones:'<path d="M10 69V45C10-7 90-7 90 45V69" fill="none" stroke="#554476" stroke-width="10"/><path d="M10 50V70M90 50V70" stroke="#cebbed" stroke-width="17" stroke-linecap="round"/><path d="M13 51V68M87 51V68" stroke="#8065a8" stroke-width="5" stroke-linecap="round"/><path d="m83 53 3 5 6 1-5 4 1 6-5-3-5 3 1-6-4-4 6-1Z" fill="#f8d36b"/>',
  scarf:'<path d="M14 25Q50 35 86 25L84 45Q50 54 16 45Z" fill="#db6e95" stroke="#a44067" stroke-width="4"/><path d="M79 44Q87 47 94 42L90 81Q84 86 76 80Z" fill="#e580a3" stroke="#a44067" stroke-width="3"/><path d="m78 74 12 2" stroke="#f8d6df" stroke-width="3"/>',
  backpack:'<path d="M31 23V14Q50-3 69 14V23" fill="none" stroke="#a84272" stroke-width="7"/><rect x="12" y="19" width="76" height="76" rx="20" fill="#e480b3" stroke="#a84272" stroke-width="4"/><rect x="23" y="56" width="54" height="29" rx="9" fill="#f4afd0" stroke="#a84272" stroke-width="3"/><path d="m50 30 4 7 8 1-6 5 1 8-7-4-7 4 1-8-6-5 8-1Z" fill="#fbe08a"/>',
  flowerpin:'<g fill="#fff2b5" stroke="#d6ac57" stroke-width="2"><ellipse cx="50" cy="25" rx="16" ry="23"/><ellipse cx="50" cy="75" rx="16" ry="23"/><ellipse cx="25" cy="50" rx="23" ry="16"/><ellipse cx="75" cy="50" rx="23" ry="16"/></g><circle cx="50" cy="50" r="17" fill="#eab548"/>',
  nebula_visor:'<path d="M3 40H97" stroke="#31304f" stroke-width="10" stroke-linecap="round"/><path d="M9 29Q50 18 91 29L86 62Q50 77 14 62Z" fill="#7263ba" fill-opacity=".78" stroke="#322e63" stroke-width="5"/><path d="m20 44 15-11m-9 20 24-18m14 18 14-10" stroke="#c5fff1" stroke-width="4" stroke-linecap="round"/><circle cx="79" cy="35" r="3" fill="#aaf5de"/>',
  moon_beanie:'<path d="M16 71V55a34 36 0 0 1 68 0v16" fill="#8972c4" stroke="#55418b" stroke-width="4"/><circle cx="50" cy="17" r="10" fill="#d5b8f2" stroke="#55418b" stroke-width="4"/><rect x="12" y="65" width="76" height="20" rx="8" fill="#644aa2" stroke="#55418b" stroke-width="4"/><path d="M61 34a13 13 0 1 0 7 19 14 14 0 0 1-7-19Z" fill="#ffdfa2"/>',
  comet_bow:'<path d="M47 44 17 29Q9 26 9 37v23q0 12 10 8l28-12m7-12 30-15q8-3 8 8v23q0 12-10 8L54 56" fill="#e5895f" stroke="#8f453d" stroke-width="4"/><path d="M21 40l15 6m45-7-16 7" stroke="#ffd6a0" stroke-width="4" stroke-linecap="round"/><rect x="39" y="39" width="22" height="22" rx="7" fill="#f5be76" stroke="#8f453d" stroke-width="4"/>',
  saturn_pin:'<path d="M12 60 83 39" stroke="#775e92" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="49" r="23" fill="#9fe0c3" stroke="#49896e" stroke-width="4"/><ellipse cx="50" cy="50" rx="41" ry="10" transform="rotate(-26 50 50)" fill="none" stroke="#f5bd68" stroke-width="6"/><circle cx="45" cy="40" r="3" fill="#e8fff4"/>',
  petal_frames:'<g stroke="#96466f" stroke-width="4" fill="#ffacd24d"><path d="M9 43q3-13 14-10 10-10 17 0 12 2 8 13 5 13-6 16-5 11-16 6-9 6-15-4-12-4-6-15Z"/><path d="M57 43q3-13 14-10 10-10 17 0 12 2 8 13 5 13-6 16-5 11-16 6-9 6-15-4-12-4-6-15Z"/><path d="M47 47q4-6 8 0" fill="none"/></g>',
  aurora_bandana:'<path d="M11 22Q49 35 89 22L88 40 52 80 12 41Z" fill="#6fade0" stroke="#356a8f" stroke-width="4"/><path d="M17 38q18 9 34 37m-3-41Q65 44 68 60m-6-30q13 5 16 19" fill="none" stroke="#a3ebc4" stroke-width="6"/><path d="m47 51 5 8 9-1-6 6 3 8-8-4-7 5 1-9-7-5 9 1Z" fill="#fff3b2"/>',
  star_frames:'<g fill="#ffdba852" stroke="#995f40" stroke-width="4" stroke-linejoin="round"><path d="m25 23 7 15 17 2-12 12 3 17-15-8-15 8 3-17L1 40l17-2Zm50 0 7 15 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2Z"/><path d="M41 47Q50 38 59 47" fill="none"/></g>',
  leaf_clip:'<path d="M13 76Q49 64 86 26" fill="none" stroke="#4b8266" stroke-width="6" stroke-linecap="round"/><path d="M30 67Q8 53 16 38 33 43 35 63m9-7q-9-22 7-29 13 10-2 27m10-8q-3-22 12-28 9 16-8 25M42 62q21-16 31-4-6 14-31 4" fill="#a1c68a" stroke="#59836b" stroke-width="3"/>',
  pearl_headband:'<path d="M9 74q1-58 41-58t41 58" fill="none" stroke="#ac749b" stroke-width="8" stroke-linecap="round"/><g fill="#fff0ec" stroke="#c99db8" stroke-width="2"><circle cx="17" cy="44" r="8"/><circle cx="29" cy="27" r="8"/><circle cx="50" cy="20" r="9"/><circle cx="71" cy="27" r="8"/><circle cx="83" cy="44" r="8"/></g>',
  meteor_charm:'<path d="M12 21q15 44 38 48 23-4 38-48" fill="none" stroke="#8a6797" stroke-width="5"/><path d="m49 52 6 10 12 2-8 8 2 12-12-6-10 6 2-12-8-8 11-2Z" fill="#ffd283" stroke="#906137" stroke-width="3"/><path d="M50 63l3 6" stroke="#fff6d0" stroke-width="3"/>',
};

export function accessoryArt(id, className='') {
  if (!designs[id]) return '';
  const sheet = id === 'crown' || id === 'beret' ? 'accessory-headwear' : 'accessory-atlas';
  return `<span class="accessory-art accessory-3d ${sheet} accessory-3d-${id} ${className}" aria-hidden="true"></span>`;
}

export function fittedAccessory(buddy, item) {
  if (!item || !designs[item.id]) return '';
  const [x,top,eyes,face,neck,body] = fittings[buddy] || [50,10,40,40,60,40];
  const positions = {
    crown:[x,top+6,face*.52], beret:[x-3,top+9,face*.72],
    glasses:[x,eyes,face*1.03], goggles:[x,eyes,face*1.08],
    headphones:[x,eyes-face*1.6*.12,face*1.6], scarf:[x+face*.42,neck+8,face*.86],
    backpack:[x+body*.46,neck+body*.37,body*.59], flowerpin:[x+face*.48,top+9,face*.36],
    nebula_visor:[x,eyes,face*1.08], moon_beanie:[x,top+2,face*.92],
    comet_bow:[x,neck+3,face*.65], saturn_pin:[x+face*.43,top+8,face*.38],
    petal_frames:[x,eyes,face*1.10], aurora_bandana:[x,neck+6,face*.90],
    star_frames:[x,eyes,face*1.07], leaf_clip:[x+face*.38,top+8,face*.44],
    pearl_headband:[x,top+4,face*1.28], meteor_charm:[x,neck+7,body*.68],
  };
  const [left,centre,width] = positions[item.id];
  // Keep the bottom of a hat near the hairline and the lenses near the eye line.
  const anchor = { headphones:.48, crown:.8, beret:.78, moon_beanie:.62, pearl_headband:.47, scarf:.2 }[item.id] ?? .5;
  const topEdge = Math.max(-6, centre - width * anchor);
  return `<span class="fitted-accessory fitted-${item.id}" style="left:${left}%;top:${topEdge}%;width:${width}%" role="img" aria-label="${esc(item.name)}">${accessoryArt(item.id)}</span>`;
}

const decorPieces = {
  lava_lamp:'<path d="M33 17h34l12 56H21Z" fill="#7a538c" stroke="#422e61" stroke-width="4"/><path d="M35 24h30l10 44H25Z" fill="#ffd3ae"/><ellipse cx="52" cy="56" rx="15" ry="10" fill="#ed816c"/><ellipse cx="44" cy="40" rx="8" ry="6" fill="#ed816c"/><path d="M34 13h32v12H34ZM23 72h54l7 15H16Z" fill="#8a658e" stroke="#422e61" stroke-width="4"/>',
  mini_rover:'<path d="m58 53 8-24 15-10m-17 9 16 7" fill="none" stroke="#4a618a" stroke-width="5" stroke-linecap="round"/><path d="M17 53h60l12 20H10Z" fill="#a3dcea" stroke="#466f8f" stroke-width="4"/><path d="M23 60h22m8 0h17" stroke="#faf5b9" stroke-width="5" stroke-linecap="round"/><g fill="#4b5473"><circle cx="25" cy="74" r="10"/><circle cx="50" cy="74" r="10"/><circle cx="75" cy="74" r="10"/></g><circle cx="81" cy="18" r="5" fill="#b87fcc"/>',
  terrarium:'<path d="M12 75V49a38 38 0 0 1 76 0v26Z" fill="#ceeef3" stroke="#629ba9" stroke-width="4"/><path d="M18 68q12-13 30-4 24-15 34 5v7H18Z" fill="#80af8d"/><path d="M50 69V38m0 18 16-11m-16 6L37 40" fill="none" stroke="#4c9264" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="35" r="6" fill="#f4d178"/><circle cx="34" cy="39" r="4" fill="#e2a9c7"/><circle cx="68" cy="42" r="5" fill="#f4d178"/><rect x="9" y="73" width="82" height="14" rx="6" fill="#886f87"/>',
  record_player:'<path d="M12 30h76v47H12Z" fill="#d98ca7" stroke="#86536f" stroke-width="4"/><rect x="8" y="70" width="84" height="14" rx="5" fill="#a46585"/><ellipse cx="43" cy="52" rx="26" ry="15" fill="#484262"/><ellipse cx="43" cy="52" rx="17" ry="10" fill="none" stroke="#8f83a8" stroke-width="2"/><ellipse cx="43" cy="52" rx="6" ry="4" fill="#f8c86e"/><path d="M78 40v16L62 62" fill="none" stroke="#f7dfc7" stroke-width="4" stroke-linecap="round"/>',
};

export function decorArt(item) {
  const art = decorPieces[item.id];
  return art ? `<svg class="decor-art" viewBox="0 0 100 100" aria-hidden="true">${art}</svg>` : esc(item.emoji);
}

const books = (x,y,count=6) => Array.from({length:count},(_,i)=>`<rect x="${x+i*12}" y="${y-(i%3)*5}" width="9" height="${34+(i%3)*5}" rx="2" fill="${['#d994ab','#82b4bd','#cfaa66','#ac9bc8'][i%4]}"/><path d="M${x+i*12+3} ${y+5}v20" stroke="#ffffff70" stroke-width="2"/>`).join('');
const plant = (x,y) => `<g transform="translate(${x} ${y})"><path d="M0 0v-42" stroke="#477c58" stroke-width="4"/><ellipse cx="-9" cy="-31" rx="11" ry="6" transform="rotate(35 -9 -31)" fill="#74a980"/><ellipse cx="9" cy="-42" rx="12" ry="7" transform="rotate(-35 9 -42)" fill="#5b966a"/><path d="M-15-5H15L11 18H-11Z" fill="#c48a70"/></g>`;
const stars = '<g fill="#f4dfa0"><circle cx="65" cy="48" r="2"/><circle cx="114" cy="79" r="3"/><circle cx="207" cy="37" r="2"/><circle cx="395" cy="59" r="2"/><circle cx="487" cy="38" r="3"/><circle cx="552" cy="108" r="2"/><path d="m448 84 3 8 9 3-9 3-3 8-3-8-9-3 9-3Z"/></g>';
const scenes = {
  cottage:`<rect width="600" height="320" fill="#f4dfd0"/><path d="M0 0H600V21H0Z" fill="#cc9b83"/><path d="M28 0V248M572 0V248" stroke="#b78368" stroke-width="13"/><rect x="57" y="51" width="132" height="120" rx="58" fill="#b2d4ce" stroke="#fff5e9" stroke-width="9"/><path d="M123 51V170M57 113H189" stroke="#fff5e9" stroke-width="6"/><path d="M43 41Q72 96 51 175M200 41Q173 96 197 175" fill="none" stroke="#d9a1a6" stroke-width="24"/><path d="M430 135 462 102H530L558 135V252H430Z" fill="#d4a189"/><rect x="447" y="166" width="94" height="79" rx="30" fill="#966d66"/><path d="m480 237-8-24 16 9 10-27 16 40Z" fill="#efbe79"/><rect x="418" y="132" width="150" height="13" rx="4" fill="#b88470"/>${plant(224,225)}`,
  station:`<rect width="600" height="320" fill="#25334d"/><path d="M0 0H600V230H0Z" fill="#1b253e"/>${stars}<ellipse cx="300" cy="115" rx="264" ry="101" fill="none" stroke="#7184a4" stroke-width="17"/><path d="M83 46 118 192M517 46 482 192" stroke="#536a87" stroke-width="10"/><circle cx="458" cy="88" r="35" fill="#dba8ba"/><ellipse cx="458" cy="88" rx="60" ry="10" fill="none" stroke="#e8c798" stroke-width="6" transform="rotate(-24 458 88)"/><path d="M20 232 67 190H183L209 232V276H20Z" fill="#465e78"/><path d="M45 220H175" stroke="#90e2d4" stroke-width="6"/><rect x="61" y="236" width="40" height="12" rx="4" fill="#9fbdcf"/><circle cx="149" cy="242" r="8" fill="#d5abdc"/><rect x="452" y="206" width="118" height="65" rx="12" fill="#4b5e7d"/><path d="M469 224h84m-84 14h43m-43 14h67" stroke="#9bdbce" stroke-width="4"/>`,
  cloudloft:`<rect width="600" height="320" fill="#c9dfea"/><path d="M0 111Q80 41 170 111T340 103T600 105V239H0Z" fill="#e9e8f6"/><path d="M0 155Q70 104 150 158T330 154T600 154V251H0Z" fill="#fff9fc"/><path d="M60 44V257M540 44V257M60 44Q300-18 540 44" fill="none" stroke="#fffcf7" stroke-width="12"/><path d="M98 70Q300 12 502 70" fill="none" stroke="#d8afbd" stroke-width="4"/><path d="M118 65v31m91-48v31m91-36v31m91-26v31m91-15v31" stroke="#c8a256" stroke-width="2"/><g fill="#fff4bd"><circle cx="118" cy="99" r="7"/><circle cx="209" cy="82" r="7"/><circle cx="300" cy="77" r="7"/><circle cx="391" cy="82" r="7"/><circle cx="482" cy="99" r="7"/></g><rect x="44" y="229" width="143" height="45" rx="21" fill="#baacd1"/><path d="M58 225h53v28H58Zm62 0h52v28H120Z" fill="#e6c4d9"/>${plant(510,237)}`,
  treehouse:`<rect width="600" height="320" fill="#b8d2bb"/><path d="M32 0 16 270M565 0 583 270" stroke="#8c7155" stroke-width="47"/><g fill="#789e77"><circle cx="60" cy="0" r="79"/><circle cx="545" cy="9" r="86"/><circle cx="141" cy="-6" r="59"/></g><path d="M70 40H530V254H70Z" fill="#e1ca9e"/><path d="M70 60h460M70 100h460M70 140h460M70 180h460M70 220h460" stroke="#c8b086" stroke-width="3"/><circle cx="452" cy="116" r="56" fill="#9fbfa7" stroke="#9d785a" stroke-width="10"/><path d="M405 125q37-63 93-5" fill="none" stroke="#68936d" stroke-width="12"/><path d="M90 20v144m51-144v144M90 52h51m-51 37h51m-51 37h51m-51 37h51" stroke="#b58e65" stroke-width="6"/><path d="M180 30q-25 47-7 79m-3-48 20-13m-18 38-18-7" fill="none" stroke="#649168" stroke-width="5"/>${plant(506,223)}<rect x="89" y="220" width="102" height="45" rx="6" fill="#b48862"/>${books(103,188)}`,
  moonlibrary:`<rect width="600" height="320" fill="#343151"/><path d="M0 0H600V240H0Z" fill="#464060"/>${stars}<path d="M390 198V101a71 71 0 0 1 142 0v97Z" fill="#202640" stroke="#b6a4cd" stroke-width="8"/><path d="M479 57a30 30 0 1 0 22 48 34 34 0 0 1-22-48Z" fill="#f0d894"/><path d="M55 36H180V247H55Z" fill="#a27e74"/><path d="M65 46H170V240H65Z" fill="#5d4c60"/>${books(73,65,8)}${books(73,126,8)}${books(73,187,8)}<path d="M55 103H180M55 165H180M55 227H180" stroke="#c4a18b" stroke-width="8"/><path d="M458 269v-34q0-29 29-29h47q23 0 23 25v38Z" fill="#8a719e"/><path d="M476 208h36v41h-36Z" fill="#b29ec1"/>`,
  aurora_observatory:`<rect width="600" height="320" fill="#26324d"/><path d="M32 254V181a268 164 0 0 1 536 0v73Z" fill="#161e40" stroke="#7a90b1" stroke-width="12"/>${stars}<path d="M52 132q150-54 248 7t244-46M57 148q143-51 257 8T544 117" fill="none" stroke="#83e1ba" stroke-opacity=".65" stroke-width="8"/><path d="M33 229H567M206 36v218M395 36v218" stroke="#647b9c" stroke-width="6"/><path d="M71 212 144 155l21 25-75 58Z" fill="#a7c7ef" stroke="#4b6082" stroke-width="6"/><path d="m121 210-25 50m25-50 33 50" stroke="#c0a1ca" stroke-width="7" stroke-linecap="round"/><path d="M445 233h115v41H445Z" fill="#586789"/><path d="M461 246h27m14 0h42" stroke="#a3ebd8" stroke-width="5" stroke-linecap="round"/>`,
  coral_hideout:`<rect width="600" height="320" fill="#256e80"/><path d="M141 0q82 157 96 238H69Q95 102 78 0m371 0q-13 109-91 240h125q4-154 52-240" fill="#a6e5d8" opacity=".17"/><rect x="44" y="42" width="512" height="210" rx="95" fill="none" stroke="#ade6d2" stroke-width="8"/><g fill="#bcefea" opacity=".75"><circle cx="141" cy="92" r="5"/><circle cx="157" cy="72" r="9"/><circle cx="479" cy="94" r="7"/><circle cx="498" cy="65" r="4"/></g><path d="M104 266v-84m0 58-33-29m33 8 32-33m-32 20-15-42m401 101v-67m0 48 30-24m-30 10-26-20" fill="none" stroke="#ec9a9c" stroke-width="12" stroke-linecap="round"/><path d="M58 260q19-79 17 0m452 0q-16-85 12-88m-22 87q-17-63-18-77" fill="none" stroke="#91cba6" stroke-width="8" stroke-linecap="round"/><ellipse cx="173" cy="245" rx="34" ry="19" fill="#c7a0b6"/><path d="M153 250q20-15 40 0" stroke="#edc8dd" stroke-width="5" fill="none"/>`,
  crystal_grotto:`<rect width="600" height="320" fill="#4c3b67"/><path d="M0 0H600V150L521 118 464 46 393 82 329 30 247 49 172 31 90 109 0 134Z" fill="#725585"/><path d="M49 269 38 156 67 111 110 164 116 267ZM105 271l14-100 35-36 25 46-9 87ZM450 268l-5-92 46-53 37 48-8 97ZM513 268l17-79 32-24 27 50-16 53Z" fill="#a58bcf" stroke="#dfb9e7" stroke-width="4"/><path d="M67 111 78 219l-29 50m105-134-12 87 28 46m321-145-7 101 36 44m42-103-24 74 35 29" fill="none" stroke="#dcb3ef" stroke-width="5"/><path d="M184 237h-50m343 1h-58" stroke="#f7cfa5" stroke-width="6" stroke-linecap="round"/>${stars}`,
  rainy_cafe:`<rect width="600" height="320" fill="#d5aa90"/><rect x="38" y="42" width="512" height="180" rx="12" fill="#617e9b" stroke="#754f4f" stroke-width="12"/><path d="M210 42v180m165-180v180M38 134h512" stroke="#c49079" stroke-width="8"/><path d="m58 95 32-28m43 34 28-28m73 41 29-28m43 31 38-34m57 26 33-31m41 35 29-27m-445 115 39-42m53 34 33-27m212 29 41-45m45 37 33-32" stroke="#aed0e5" stroke-width="4" opacity=".75" stroke-linecap="round"/><path d="M0 0h600v24H0Z" fill="#774d58"/><path d="M111 24v42m369-42v42" stroke="#774d58" stroke-width="5"/><path d="m91 65-14 27h68l-14-27Zm369 0-14 27h68l-14-27Z" fill="#ffda97"/><path d="M30 248h155m-139 0v34m121-34v32M438 246h127m-117 0v35m107-35v35" stroke="#855957" stroke-width="10" stroke-linecap="round"/><path d="M83 226h30v15H83Z" fill="#f7e3bc"/><path d="M491 227h30v15h-30Z" fill="#c78aa4"/>`,
  bamboo_studio:`<rect width="600" height="320" fill="#dfd7a7"/><path d="M20 31h560v214H20Z" fill="#9fc5ad" stroke="#826f53" stroke-width="11"/><path d="M26 155q84-54 170 14 90-66 180-18 92-69 198 20v72H26Z" fill="#669e83"/><path d="M110 32v212m124-212v212m132-212v212m124-212v212M20 110h560" stroke="#e4dab3" stroke-width="7"/><path d="M67 268 77 125m-5 92-33-45m35 17 25-38m-31 92 28-30m432 55-13-137m6 76 38-32m-36 51-36-33" fill="none" stroke="#467a67" stroke-width="8" stroke-linecap="round"/><ellipse cx="141" cy="255" rx="33" ry="15" fill="#a88877"/><ellipse cx="463" cy="254" rx="34" ry="14" fill="#dba2af"/><path d="M163 35v37m270-37v37" stroke="#876b58" stroke-width="4"/><rect x="146" y="65" width="34" height="35" rx="12" fill="#ffe9aa"/><rect x="416" y="65" width="34" height="35" rx="12" fill="#ffe9aa"/>`,
};

const sceneFloors = {
  station:'#57667e', moonlibrary:'#6d6281', aurora_observatory:'#566582',
  coral_hideout:'#488b8e', crystal_grotto:'#80638d',
  rainy_cafe:'#a57d74', bamboo_studio:'#ab9d79',
};

export function homeScene(id='') {
  if (!scenes[id]) return '';
  return `<svg class="home-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scenes[id]}<path d="M0 274Q300 254 600 274V320H0Z" fill="${sceneFloors[id] || '#c6ab99'}"/><ellipse cx="300" cy="286" rx="125" ry="22" fill="${sceneFloors[id] ? '#cfddff55' : '#f5dbd570'}"/></svg>`;
}
