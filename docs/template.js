// A true-scale scene. Fill in every TODO, delete what you do not need, and
// check the result with tools/check.mjs. The full reference is
// TRUE_SCALE/docs/scene-format.md; working examples are in
// TRUE_SCALE/engine/scenes/.
//
// Every number here must be one you can source. Put the sources in `fine`.

export default {
  // Browser tab title, and the heading. *word* in the heading is drawn in gold.
  title: 'TODO: Something, stacked in things',
  heading: 'TODO: Something, stacked in *things*',
  // One sentence under the heading: what one unit stands for.
  intro: 'TODO: Each thing is ...',

  // What is stacked, at its true size in metres.
  //   coin or disc: d (diameter) and t (thickness)
  //   bill or box:  w (width, the long side), l (depth) and t (thickness)
  unit: {
    shape: 'coin',
    d: 0.02426,
    t: 0.00175,
    one: 'coin',
    many: 'coins',
    // How the fine print describes the unit's size.
    drawn: 'the size of a US quarter, 24.26 mm across and 1.75 mm thick',
  },

  // The slider. It moves by ratio, so min and max can be far apart.
  input: { label: 'TODO: Amount', min: 100, max: 1e8, start: 10000, prefix: '$' },

  // What the stack can stand for. Each is a button. count(x) is how many units
  // it comes to when the slider reads x; it must never shrink as x grows.
  series: [
    { id: 'a', name: 'TODO: Option A', note: 'TODO: 1%', count: (x) => x * 0.01 },
    { id: 'b', name: 'TODO: Option B', note: 'TODO: 2%', count: (x) => x * 0.02 },
  ],

  // The words around the numbers. Each gets `c`: c.name, c.note, c.input (the
  // slider value as text), c.count, c.value, c.height, c.near ("about the
  // Eiffel Tower") and c.line. Leave any out for the default.
  text: {
    // value(n): what n units are, as the big number. Leave out to show the count.
    // value: (n) => '$' + (n * 0.06).toFixed(2),
    kicker: (c) => c.name,
    line: (c) => `for ${c.input}`,
    times: (c) => c.near[0].toUpperCase() + c.near.slice(1),
  },

  // The single unit that stands beside the stack at true size.
  single: { label: 'TODO: One coin' },

  // Optional: at the end of the tour the camera falls from the top of the
  // stack to the single unit. Use it when one unit is the point.
  // finale: { title: 'TODO', sub: 'TODO', kicker: 'TODO', after: (c) => `${c.name}: ${c.value}` },

  // The table under the scene. head: the first columns' titles (two, plus
  // one for the value if text.value is set, plus one for the count).
  table: {
    title: (c) => `TODO: Every option ${c.line}`,
    head: ['TODO: Option', 'TODO: Rate', 'TODO: Coins'],
  },

  // 'all', a list of library ids and your own objects, or
  // { except: ['die'], add: [{ ...your object }] }. See docs/library.md.
  landmarks: 'all',

  // Fine print, one paragraph each. HTML links allowed. Sources and dates go
  // here. The engine adds what is drawn to scale and the model credits.
  fine: ['TODO: where each number comes from, with dates.'],
};
