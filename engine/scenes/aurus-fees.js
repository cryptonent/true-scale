// Aurus swap fees, stacked in coins. The scene the engine was built for:
// another wallet's fee on a swap, counted in Aurus fees of 0.001 SOL, one
// coin each.

const SOL_USD = 59.24; // 20 Dec 2026
const FEE = SOL_USD * 0.001; // one Aurus fee, in dollars
const usd = (v) =>
  v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US') : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// A wallet that takes `rate` of every swap, counted in Aurus fees.
const rate = (r) => (x) => (x * r) / FEE;

const LOGO = `<svg role="img" aria-label="Aurus" viewBox="0 0 2244 594" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_194_269)">
<path d="M592.912 0H0V594H592.912V0Z" fill="#FDD33F"/>
<path d="M856.149 72.3823H954.354L1112.41 511.333H1028.54L992.125 407.514H818.765L782.349 511.333H698.478L856.149 72.3823ZM968.494 338.819L905.542 153.303L842.009 338.819H968.494Z" fill="white"/>
<path d="M1142.44 485.718C1123.07 463.595 1113.38 433.129 1113.38 393.93V181.247H1192.41V374.136C1192.41 401.692 1196.86 422.068 1205.97 435.07C1215.07 448.071 1229.21 454.475 1248.58 454.475C1269.89 454.475 1286.55 447.295 1298.17 433.129C1309.99 418.963 1315.8 398.199 1315.8 371.032V181.247H1394.83V511.333H1322.58L1321.41 456.221C1304.56 497.943 1271.44 518.707 1222.05 518.707C1188.34 518.707 1161.81 507.646 1142.44 485.718Z" fill="white"/>
<path d="M1438.6 181.247H1512.59L1514.53 244.896C1521.12 222.968 1530.8 207.056 1543.78 196.771C1556.76 186.486 1573.22 181.247 1593.37 181.247H1623.58V249.166H1592.79C1567.22 249.166 1548.43 254.793 1536.03 266.242C1523.64 277.497 1517.44 295.739 1517.44 320.966V511.333H1438.41V181.247H1438.6Z" fill="white"/>
<path d="M1678.79 485.718C1659.42 463.595 1649.73 433.129 1649.73 393.93V181.247H1728.76V374.136C1728.76 401.692 1733.22 422.068 1742.32 435.07C1751.42 448.071 1765.56 454.475 1784.93 454.475C1806.24 454.475 1822.9 447.295 1834.52 433.129C1846.34 418.963 1852.15 398.199 1852.15 371.032V181.247H1931.18V511.333H1858.93L1857.76 456.221C1840.91 497.943 1807.79 518.707 1758.4 518.707C1724.69 518.707 1698.16 507.646 1678.79 485.718Z" fill="white"/>
<path d="M1992.19 488.629C1965.85 468.448 1951.51 441.474 1949 407.709L2029.77 404.022C2032.67 421.681 2040.03 435.264 2051.66 444.579C2063.28 453.894 2080.32 458.551 2102.6 458.551C2142.11 458.551 2161.87 446.131 2161.87 421.487C2161.87 413.724 2159.93 407.321 2156.25 402.275C2152.57 397.424 2145.6 392.961 2135.33 389.274C2125.07 385.586 2109.77 382.094 2089.62 378.795C2055.92 372.973 2029.38 365.987 2010.4 357.449C1991.22 348.91 1977.66 338.431 1969.33 326.012C1961.2 313.398 1956.94 297.486 1956.94 278.08C1956.94 246.838 1969.14 221.611 1993.35 202.593C2017.57 183.576 2052.04 174.067 2096.4 174.067C2140.76 174.067 2172.52 184.158 2196.74 204.34C2220.76 224.521 2235.28 251.495 2240.32 285.26L2160.13 288.947C2157.22 272.065 2150.25 258.675 2139.21 249.166C2128.17 239.658 2113.64 234.612 2096.01 234.612C2078.39 234.612 2063.47 238.299 2053.79 245.673C2044.1 253.047 2039.26 262.944 2039.26 275.364C2039.26 288.559 2044.1 298.262 2053.98 304.666C2063.86 311.07 2081.29 316.309 2106.47 320.384C2140.95 325.818 2168.26 332.61 2188.21 341.148C2208.17 349.686 2222.5 360.165 2231.02 372.585C2239.54 385.004 2244 400.917 2244 419.934C2244 451.177 2231.22 475.628 2205.45 492.899C2179.69 510.169 2145.41 518.902 2102.79 518.902C2055.53 518.902 2018.73 508.811 1992.39 488.629H1992.19Z" fill="white"/>
<path d="M485.022 105.177V487.658H348.852V350.656C280.089 394.706 238.443 425.367 238.443 487.658H102.273C102.273 354.343 196.992 286.424 266.336 241.597H102.661V105.177H485.022Z" fill="black"/>
</g>
<defs>
<clipPath id="clip0_194_269">
<rect width="2244" height="594" fill="white"/>
</clipPath>
</defs>
</svg>`;

export default {
  title: 'Swap fees, stacked in coins',
  heading: 'Swap fees, stacked in *coins*',
  intro: 'Each coin is 0.001 SOL, the fee Aurus charges on a swap.',
  description: "An interactive 3D page that stacks a wallet's swap fee as a tower of coins, where each coin is one Aurus fee of 0.001 SOL. Drag the trade size slider and pick a wallet such as Phantom, Axiom or Jupiter Mobile, and the tower grows past real landmarks from a die past the Eiffel Tower and Mount Everest to the cruising heights of a Boeing 747, Concorde and the SR-71. Dark studio scene with gold coins and porcelain landmarks on display plinths, where the sky turns black with stars as the tower climbs, like a size comparison video. Each tour ends with the camera falling back down to one glowing Aurus coin.",
  brand: { href: 'https://www.aur.us', label: 'Aurus', svg: LOGO },
  footer: 'See every fee at <a href="https://www.aur.us/fees">aur.us/fees</a>',

  unit: {
    shape: 'coin',
    d: 0.02426,
    t: 0.00175,
    one: 'coin',
    many: 'coins',
    drawn: 'the size of a US quarter, 24.26 mm across and 1.75 mm thick',
    face: {
      ring: ['0.001 SOL', 'ONE SWAP'],
      mark: {
        path: 'M485.022 105.177V487.658H348.852V350.656C280.089 394.706 238.443 425.367 238.443 487.658H102.273C102.273 354.343 196.992 286.424 266.336 241.597H102.661V105.177H485.022Z',
        viewBox: [102.228, 105.028, 382.744, 382.744],
      },
    },
  },

  input: { label: 'Trade size', min: 100, max: 1e8, start: 10000, prefix: '$' },

  series: [
    { id: 'phantom', name: 'Phantom', note: '0.85%', count: rate(0.0085) },
    { id: 'axiom', name: 'Axiom', note: '1%', count: rate(0.01) },
    { id: 'trojan', name: 'Trojan', note: '1%', count: rate(0.01) },
    { id: 'backpack', name: 'Backpack', note: '0.85%', count: rate(0.0085) },
    { id: 'solflare', name: 'Solflare', note: '~0.81%', approx: true, count: rate(0.0081) },
    { id: 'jupiter', name: 'Jupiter Mobile', note: '0.1%', count: rate(0.001) },
  ],

  text: {
    value: (n) => usd(n * FEE),
    kicker: (c) => `${c.name} fee \u00b7 ${c.note.replace('~', '')}`,
    line: (c) => `on a ${c.input} swap`,
    times: (c) => `${c.count}\u00d7 the Aurus fee`,
    stack: (c) => `${c.name} fee`,
    say: (c) =>
      `${c.name} ${c.plural ? 'charge' : 'charges'} ${c.value} ${c.line}, ${c.count} times the Aurus fee of ${usd(FEE)}. As coins that stack is ${c.height} tall, ${c.near}.`,
  },

  single: { label: 'Aurus fee, $0.06', color: '#ffc44a' },

  finale: {
    title: 'Same swap on Aurus',
    sub: 'One coin, 0.001 SOL',
    kicker: 'Aurus fee \u00b7 flat 0.001 SOL',
    after: (c) => `${c.name} ${c.plural ? 'charge' : 'charges'} ${c.value}`,
  },

  table: {
    title: (c) => `Every wallet ${c.line}`,
    head: ['Wallet', 'App fee', 'Fee on this swap', 'In Aurus coins'],
    single: ['Aurus', '0.001 SOL flat'],
  },

  landmarks: 'all',

  fine: [
    "App fee only. Network fees are extra in every wallet. SOL at $59.24 on 20 Dec 2026, so one Aurus fee of 0.001 SOL is $0.06. Aurus charges a flat 0.001 SOL per swap, and 0.1% on swaps under $25.",
    'Phantom 0.85% and Backpack 0.85% are their published rates (<a href="https://help.phantom.com/hc/en-us/articles/5985106844435-Swap-tokens-in-Phantom">Phantom</a>, <a href="https://support.backpack.exchange/legal/backpack-wallet/terms-and-conditions">Backpack terms, section 5</a>). Solflare does not publish a rate; about 0.81% is what its <a href="https://orbmarkets.io/address/2rbMgYvzAb3xDk6vXrzKkY3VwsmyDZsJTkvB3JJYsRzA">fee wallet</a> received on chain from 1 to 17 Dec 2026. Axiom and Trojan charge 1% (<a href="https://docs.trojan.com/faqs">Trojan FAQ</a>). Jupiter Mobile 0.1% is from a live quote on 19 Dec 2026. The method and every transaction are in <a href="https://www.aur.us/blog/solana-wallet-swap-fees-measured-on-chain/">Solana wallet swap fees, measured on chain</a>.',
  ],

  film: {
    series: { id: 'other', name: 'Other wallets', plural: true, note: '0.85%', kicker: 'Other wallets \u00b7 0.85%', count: rate(0.0085) },
    card: {
      title: 'Flat 0.001 SOL per swap',
      url: 'aur.us',
      fine: ['Other wallets at the standard 0.85% rate. Heights to scale.', 'SOL at $59.24 on Dec 20, 2026. Aurus charges 0.1% on swaps under $25.'],
    },
  },
};
