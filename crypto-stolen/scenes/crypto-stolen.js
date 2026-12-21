// Crypto stolen in 2026 as a stack of $100 bills. Every US bill is the same
// size whatever it is worth; the $100 bill is the largest in circulation, so
// it makes the shortest stack.

const IN = 0.0254; // metres in an inch
const FT = 0.3048; // metres in a foot

// Chainalysis, 2027 Crypto Crime Report (published 17 Dec 2026): "over $10
// billion was stolen across the crypto industry from January to the start of
// December 2026". It gives no closer figure, so the stack shows $10 billion
// and the real one is a little taller.
const STOLEN = 10e9;
const SERVICES = 'nearly $9 billion'; // hacks of crypto services, 88%
const WALLETS = 'just over $1.3 billion'; // personal wallet compromises, 12%, a lower bound
const PERIOD = 'January to early December 2026';
const BILL = 100; // dollars per bill
const BILLS = STOLEN / BILL;

// A US bill: 6.14 by 2.61 inches, 0.0043 inches thick (Bureau of Engraving and Printing).
const BILL_W = 6.14 * IN;
const BILL_L = 2.61 * IN;
const BILL_T = 0.0043 * IN;
const TOP = BILLS * BILL_T; // the whole $10 billion as a stack, in metres

// A 20 ft dry shipping container: 8 ft 6 in tall (Maersk), 8 ft wide and
// 6.058 m long (ISO 668, size 1CC).
const CONTAINER_H = 8.5 * FT;
const CONTAINER_W = 6.058;
const CONTAINER_D = 8 * FT;

// The library's 747 flies at 35,000 ft and its Concorde at up to 60,000 ft.
const B747 = 35000 * FT;
const CONCORDE = 60000 * FT;

const REPORT = 'https://www.chainalysis.com/blog/2027-crypto-crime-report-stolen-funds/';
const BEP_FAQ = 'https://web.archive.org/web/20041211040320/http://www.moneyfactory.com:80/section.cfm/19';
const MAERSK = 'https://www.maersk.com/support/faqs/types-and-sizes-of-containers';

// Big numbers in words: 2,000, 2.5 million, 1.3 billion.
const WORDS = [
  [1e9, 'billion'],
  [1e6, 'million'],
];
const words = (x, digits = 2) => {
  for (const [v, w] of WORDS) {
    if (x >= v) return (x / v).toLocaleString('en-US', { maximumFractionDigits: x / v >= 100 ? 1 : digits }) + ' ' + w;
  }
  return Math.round(x).toLocaleString('en-US');
};
const usd = (x) => '$' + words(x);
const km = (m) => (m / 1000).toFixed(1) + ' km';
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The gold line: the amount, and its share of the year's thefts.
const line = (c) => {
  // Rounded down, so it never says 100% before the stack is whole.
  const p = (c.x / STOLEN) * 100;
  if (c.n >= BILLS - 0.5) return `to make ${c.input}, all of it`;
  if (p >= 1) return `to make ${c.input}, ${p >= 10 ? Math.floor(p) : Math.floor(p * 10) / 10}% of it`;
  return `to make ${c.input}`;
};
// Where the top of the stack is. Just past the 747's typical cruising height
// (the library's 35,000 ft), say so plainly.
const where = (c) => {
  if (c.h > B747 && c.h < CONCORDE) return "Past a 747's cruising height";
  return cap(c.near);
};

export default {
  footer: 'Made with <a href="https://github.com/cryptonent/true-scale">true-scale</a>',
  title: 'All the crypto stolen in 2026, stacked in $100 bills',
  heading: 'Crypto stolen in 2026, in *$100\u00a0bills*',
  intro: `More than ${usd(STOLEN)} was stolen from ${PERIOD}. Each bill is $100.`,
  description:
    'An interactive 3D page that stacks the more than $10 billion in crypto stolen in 2026 as $100 bills at true size, from one bill up to the whole year, beside a person, a shipping container, a double-decker bus, the Eiffel Tower, the Burj Khalifa, Mount Everest and a Boeing 747 at cruising height.',

  unit: {
    shape: 'bill',
    w: BILL_W,
    l: BILL_L,
    t: BILL_T,
    one: 'bill',
    many: 'bills',
    drawn: 'the size of every US bill, 6.14 by 2.61 inches and 0.0043 inches thick',
    color: '#cfd8c2',
    face: { text: '100', ink: '#33473a' },
  },

  input: {
    label: 'Amount',
    min: 100,
    max: STOLEN,
    start: STOLEN,
    prefix: '$',
    format: (x) => usd(x),
  },

  series: [{ id: 'hundreds', name: '$100 bills', note: '$100 each', count: (x) => x / BILL }],

  text: {
    kicker: (c) => c.name,
    line: (c) => line(c),
    times: (c) => where(c),
  },

  single: { label: 'One $100 bill' },

  table: {
    title: (c) => `${c.input} in $100 bills`,
    head: ['Bill', 'Worth', 'Bills'],
  },

  landmarks: {
    add: [
      {
        id: 'container',
        name: 'A shipping container',
        h: CONTAINER_H,
        label: '2.59 m',
        shape: 'box',
        size: [CONTAINER_W, CONTAINER_D],
        paint: '#b4532a',
        arrive: 'drop',
      },
    ],
  },

  film: {
    stops: ['person', 'container', 'bus', 'eiffel', 'burj', 'fuji', 'everest', 'b747'],
    move: 0.75,
    hold: 0.45,
    lead: 600,
    card: {
      title: 'Made with true-scale',
      url: 'github.com/cryptonent/true-scale',
      fine: [`Crypto stolen from ${PERIOD}, more than $10 billion (Chainalysis, 17\u00a0Dec\u00a02026). Every US bill is 0.0043 inches thick. Heights to scale.`],
    },
  },

  fine: [
    `The total is from Chainalysis, which found that "over $10 billion was stolen across the crypto industry" from ${PERIOD} (<a href="${REPORT}">2027 Crypto Crime Report</a>, published 17 Dec 2026). It gives no closer figure, so the stack shows $10 billion, ${Math.round(BILLS).toLocaleString('en-US')} bills and ${km(TOP)} tall, and the real stack is a little taller. Hacks of crypto services took ${SERVICES} of it and personal wallet compromises ${WALLETS}, a figure Chainalysis calls a lower bound.`,
    `US bills measure 6.14 by 2.61 inches and are 0.0043 inches thick, whatever their value (<a href="${BEP_FAQ}">Bureau of Engraving and Printing FAQ</a>, archived 11 Dec 2004; the current BEP FAQ no longer gives the size). The stack is of new, flat bills; used bills stack a little taller.`,
    `The shipping container is a standard 20 ft dry container, 8 ft 6 in (2.59 m) tall (<a href="${MAERSK}">Maersk</a>), 8 ft wide and 6.06 m long (ISO 668, size 1CC).`,
  ],
};
