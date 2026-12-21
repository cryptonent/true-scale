// The US national debt as a stack of $100 bills. Every US bill is the same
// size whatever it is worth; the $100 bill is the largest in circulation, so
// it makes the shortest stack.

const IN = 0.0254; // metres in an inch
const FT = 0.3048; // metres in a foot

// Total public debt outstanding on 17 Dec 2026, US Treasury, Debt to the Penny
// (the latest day published when this was made, 21 Dec 2026).
const DEBT = 40859375553777.73;
const DEBT_PUBLIC = 33079510784784.59; // debt held by the public, same day
const DEBT_INTRAGOV = 7779864768993.14; // intragovernmental holdings, same day
const DEBT_DATE = '17 Dec 2026';
const BILL = 100; // dollars per bill
const BILLS = DEBT / BILL; // the whole debt, in bills

// A US bill: 6.14 by 2.61 inches, 0.0043 inches thick (Bureau of Engraving and Printing).
const BILL_W = 6.14 * IN;
const BILL_L = 2.61 * IN;
const BILL_T = 0.0043 * IN;
const TOP = BILLS * BILL_T; // the whole debt as a stack, in metres

// A 20 ft dry shipping container: 8 ft 6 in tall (Maersk), 8 ft wide and
// 6.058 m long (ISO 668, size 1CC).
const CONTAINER_H = 8.5 * FT;
const CONTAINER_W = 6.058;
const CONTAINER_D = 8 * FT;

// Heights above the library's last landmark, given in words because nothing
// is drawn up there.
const SR71 = 25900; // the library's SR-71 cruising height, 85,000 ft
const ISS_LOW = 370e3; // the space station orbits 370 to 460 km up (ESA)
const ISS_HIGH = 460e3;
const GEO = 35786e3; // geostationary orbit, 35,786 km up (ESA)

const TREASURY = 'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-to-the-penny';
const TREASURY_API =
  'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny?sort=-record_date&amp;page[size]=1';
const BEP_FAQ = 'https://web.archive.org/web/20041211040320/http://www.moneyfactory.com:80/section.cfm/19';
const MAERSK = 'https://www.maersk.com/support/faqs/types-and-sizes-of-containers';
const ESA_ISS = 'https://www.esa.int/articles/iss-international-space-station';
const ESA_GEO = 'https://www.esa.int/ESA_Multimedia/Images/2020/03/Geostationary_orbit';

// Big numbers in words: 2,000, 2.5 million, 40.86 trillion.
const WORDS = [
  [1e12, 'trillion'],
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
const km = (m) => Math.round(m / 1000).toLocaleString('en-US') + ' km';
const share = (x) => {
  const p = (x / DEBT) * 100;
  if (p >= 99.95) return 'the whole debt';
  if (p >= 1) return `${p.toFixed(p >= 10 ? 0 : 1)}% of the debt`;
  if (p >= 0.01) return `${p.toFixed(2)}% of the debt`;
  return null;
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The gold line: the amount, and its share of the debt.
const line = (c) => {
  const s = share(c.x);
  return s ? `to make ${c.input}, ${s}` : `to make ${c.input}`;
};
// Where the top of the stack is. Past the SR-71 nothing is drawn, so say how
// high it is in words.
const where = (c) => {
  if (c.h >= GEO) return `Higher than geostationary satellites, ${km(GEO)} up`;
  if (c.h > ISS_HIGH) return `Higher than the space station, ${ISS_LOW / 1000} to ${km(ISS_HIGH)} up`;
  if (c.h > SR71 * 1.05) return `${(c.h / SR71).toFixed(1)} times an SR-71's cruising height`;
  return cap(c.near);
};

export default {
  footer: 'Made with <a href="https://github.com/cryptonent/true-scale">true-scale</a>',
  title: 'The US national debt, stacked in $100 bills',
  heading: 'The US debt in *$100 bills*',
  intro: `The US owed ${usd(DEBT)} on ${DEBT_DATE}. Each bill is $100.`,
  description:
    'An interactive 3D page that stacks the US national debt as $100 bills at true size, from one bill up to the whole debt, beside a die, a person, a shipping container, a double-decker bus, the Eiffel Tower, Mount Everest and planes at cruising height.',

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
    max: DEBT,
    start: 1e9,
    prefix: '$',
    format: (x) => usd(x),
  },

  series: [{ id: 'hundreds', name: '$100 bills', note: '$100 each', count: (x) => x / BILL }],

  text: {
    // The count in words past a million, so 408,593,755,538 fits on a phone.
    kicker: (c) => c.name,
    line: (c) => line(c),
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
    stops: ['person', 'bus', 'eiffel', 'burj', 'everest', 'b747', 'sr71', 'iss', 'gps', 'geo'],
    move: 0.75,
    hold: 0.45,
    lead: 600,
    card: {
      title: 'Made with true-scale',
      url: 'github.com/cryptonent/true-scale',
      fine: [`US total public debt, $40.86 trillion on ${DEBT_DATE} (US Treasury). Every US bill is 0.0043 inches thick. Heights to scale.`],
    },
  },

  fine: [
    `The debt is the US Treasury's total public debt outstanding, $40,859,375,553,777.73 on ${DEBT_DATE}, the latest day published on 21 Dec 2026 (<a href="${TREASURY}">Debt to the Penny</a>, <a href="${TREASURY_API}">data</a>). It is debt held by the public (${usd(DEBT_PUBLIC)}) plus intragovernmental holdings (${usd(DEBT_INTRAGOV)}). In $100 bills that is ${Math.round(BILLS).toLocaleString('en-US')} bills, a stack ${km(TOP)} tall.`,
    `US bills measure 6.14 by 2.61 inches and are 0.0043 inches thick, whatever their value (<a href="${BEP_FAQ}">Bureau of Engraving and Printing FAQ</a>, archived 11 Dec 2004; the current BEP FAQ no longer gives the size). The stack is of new, flat bills; used bills stack a little taller.`,
    `The shipping container is a standard 20 ft dry container, 8 ft 6 in (2.59 m) tall (<a href="${MAERSK}">Maersk</a>), 8 ft wide and 6.06 m long (ISO 668, size 1CC).`,
  ],
};
