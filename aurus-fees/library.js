// Where each library model came from, for the credits line the page prints.
// Heights and their sources are listed in docs/library.md.
const TV = 'Thingiverse';
export const CREDITS = {
  person: { title: 'Dennis Posed 004', url: 'https://sketchfab.com/3d-models/dennis-posed-004-male-standing-business-model-e211ffd52a96416e89c0cc415a388d61', author: 'Renderpeople', site: 'Sketchfab' },
  bus: { title: 'London Bus', url: 'https://www.thingiverse.com/thing:4373870', author: 'Winslow', site: TV },
  house: { title: 'Two-Story Spec House', url: 'https://www.thingiverse.com/thing:26244', author: 'pwc-phil', site: TV },
  pisa: { title: 'Leaning Tower of Pisa', url: 'https://www.thingiverse.com/thing:1153115', author: 'timrbsnow', site: TV },
  bigben: { title: 'Solid Big Ben', url: 'https://www.thingiverse.com/thing:406107', author: 'MakeALot', site: TV },
  eiffel: { title: 'Eiffel Tower', url: 'https://www.thingiverse.com/thing:5808540', author: 'Blaha_Design', site: TV },
  esb: { title: 'Empire State Building', url: 'https://www.thingiverse.com/thing:5847632', author: 'Blaha_Design', site: TV },
  burj: { title: 'Burj Khalifa', url: 'https://www.thingiverse.com/thing:5800117', author: 'Blaha_Design', site: TV },
  b747: { title: 'Boeing 747 8I', url: 'https://www.thingiverse.com/thing:4324170', author: 'Xdhsqj', site: TV },
  concorde: { title: 'Model Concorde', url: 'https://www.thingiverse.com/thing:1376878', author: 'FL_PROFIT', site: TV },
  sr71: { title: 'Blackbird SR 71', url: 'https://www.thingiverse.com/thing:3086550', author: 'Occupied_Brain', site: TV },
};
// Built in code here: die, phone, pin, cone, pyramid. Terrain: SRTM.
const TERRAIN = new Set(['fuji', 'everest']);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const link = (c) => (c.url ? `<a href="${esc(c.url)}">${esc(c.title)}</a>` : esc(c.title));
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

// "A, B and C by X, D by Y": runs of the same author share one "by".
function byAuthor(cs) {
  const groups = [];
  for (const c of cs) {
    const last = groups[groups.length - 1];
    if (last && last.author === c.author) last.items.push(c);
    else groups.push({ author: c.author, items: [c] });
  }
  return groups.map((g) => `${list(g.items.map(link))} by ${esc(g.author)}`);
}

// The credits paragraph for the landmarks a scene shows, in their order.
export function creditsHtml(lms) {
  const lib = lms.filter((d) => !d.custom);
  const tv = lib.filter((d) => CREDITS[d.id]?.site === TV).map((d) => CREDITS[d.id]);
  const sf = lib.filter((d) => CREDITS[d.id]?.site === 'Sketchfab').map((d) => CREDITS[d.id]);
  const parts = [];
  if (tv.length) {
    const g = byAuthor(tv);
    parts.push(`${list(g)}, ${g.length > 1 ? 'all ' : ''}on Thingiverse`);
  }
  if (sf.length) parts.push(`${list(byAuthor(sf))} on Sketchfab`);
  let out = parts.length ? `3D models are CC BY, simplified and glazed for this page: ${parts.join(', and ')}.` : '';
  const own = lms.filter((d) => d.custom && d.credit);
  if (own.length) {
    const xs = own.map((d) => `${link(d.credit)}${d.credit.author ? ` by ${esc(d.credit.author)}` : ''}${d.credit.license ? ` (${esc(d.credit.license)})` : ''}`);
    out += `${out ? ' Also ' : 'Models: '}${list(xs)}.`;
  }
  if (lib.some((d) => TERRAIN.has(d.id))) out += `${out ? ' ' : ''}Mountain terrain from SRTM data courtesy of the U.S. Geological Survey.`;
  return out;
}

// The paragraph on what is drawn to scale and what is not, for the landmarks
// a scene shows.
export function scaleNote(unit, lms) {
  const planes = lms.filter((d) => d.kind === 'altitude');
  const hills = lms.some((d) => d.kind === 'mountain');
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  let s = `${cap(unit.many)} are drawn ${unit.drawn}. Stack and landmark heights are to scale. `;
  s += `Far away, the stack${planes.length ? ' and the planes are' : ' is'} drawn larger than true size so ${planes.length ? 'they stay' : 'it stays'} visible. `;
  s += hills ? 'Mountains are true width and height but pressed to a third front to back, and the gaps between landmarks are simplified. ' : 'The gaps between landmarks are simplified. ';
  if (lms.some((d) => d.kind !== 'altitude' && d.kind !== 'mountain')) s += 'The display plinths under the landmarks add at most 1% to their height.';
  const FT = { b747: '35,000 ft for a Boeing 747', concorde: 'up to 60,000 ft for Concorde', sr71: '85,000 ft for the SR-71 Blackbird' };
  const ft = planes.map((d) => FT[d.id]).filter(Boolean);
  if (ft.length) s += ` Plane heights are typical cruising altitudes: ${list(ft)}.`;
  if (lms.some((d) => d.kind === 'orbit')) s += " Heights in space are measured straight up from the ground; Earth's curve is not drawn.";
  return s.trim();
}
