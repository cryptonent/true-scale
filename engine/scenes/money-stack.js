// A sum of money as a stack of US bills. Every US bill is the same size
// whatever it is worth, so the bill you pick sets the height.

const IN = 0.0254; // metres in an inch
// The Bureau of Engraving and Printing's FAQ gave the size and thickness; the
// current FAQ no longer does, so this is the archived page.
const BEP = 'https://web.archive.org/web/20041211040320/http://www.moneyfactory.com:80/section.cfm/19';

export default {
  footer: 'Made with <a href="https://github.com/cryptonent/true-scale">true-scale</a>',
  title: 'Money, stacked in bills',
  heading: 'Money, stacked in *bills*',
  intro: 'Every US bill is the same size, whatever it is worth. Pick an amount and a bill.',

  unit: {
    shape: 'bill',
    w: 6.14 * IN,
    l: 2.61 * IN,
    t: 0.0043 * IN,
    one: 'bill',
    many: 'bills',
    drawn: 'the size of every US bill, 6.14 by 2.61 inches and 0.0043 inches thick',
    color: '#cfd8c2',
  },

  input: { label: 'Amount', min: 100, max: 1e9, start: 1e6, prefix: '$' },

  series: [
    { id: 'hundreds', name: '$100 bills', note: '$100 each', count: (x) => x / 100 },
    { id: 'twenties', name: '$20 bills', note: '$20 each', count: (x) => x / 20 },
    { id: 'ones', name: '$1 bills', note: '$1 each', count: (x) => x },
  ],

  text: {
    kicker: (c) => c.name,
    line: (c) => `to make ${c.input}`,
    times: (c) => c.near[0].toUpperCase() + c.near.slice(1),
  },

  single: { label: 'One bill' },

  table: {
    title: (c) => `${c.input} in each bill`,
    head: ['Bill', 'Worth', 'Bills'],
  },

  landmarks: 'all',

  fine: [
    `US bills measure 6.14 by 2.61 inches and are 0.0043 inches thick, whatever their value (<a href="${BEP}">Bureau of Engraving and Printing FAQ</a>, archived 11 Dec 2004). The stack is of new, flat bills; used bills stack a little taller.`,
  ],
};
