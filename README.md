# true-scale

Show how big a number really is. true-scale stacks a quantity as physical things (coins, bills, plates, boxes) at their true size, and stands the stack beside things everyone knows: a die, a person, a bus, the Eiffel Tower, Mount Everest, a 747 at cruising height. Drag a slider and the stack grows past them. Press play and the camera rides it to the top.

It is built for AI agents. Give this repository to Claude, or any coding agent, and ask for a comparison:

> How tall is a billion dollars in $100 bills, next to real buildings?

> Stack our fee against our competitors' fees as coins, for trades from $100 to $100M.

> Show the world's yearly plastic waste as shipping containers.

The agent researches the numbers, writes one scene file, looks at the result in a headless browser, fixes what is off, and hands you a static web page and, if you want, a video.

## Examples

Four scenes come with it, in `engine/scenes/`. See them live at https://cryptonent.github.io/true-scale/, or run any of them with `node tools/serve.mjs` and open `http://127.0.0.1:5197/?scene=<name>`.

### Solana wallet swap fees, stacked in coins (`aurus-fees`)

Live: https://cryptonent.github.io/true-scale/aurus-fees/

The first true-scale page. Each coin is 0.001 SOL, the flat fee [Aurus](https://www.aur.us) charges per swap, and each wallet's fee on the same swap is stacked as a tower of those coins. The rates, as measured on chain from 1 to 17 December 2026:

| Wallet | Swap fee | Source |
|---|---|---|
| Aurus | Flat 0.001 SOL per swap | [Example swap](https://orbmarkets.io/tx/5RRFc4TVXsAuni9k4XfWPkHoT8thGXegaYdu5Dgmc576CNDjbb8uEvN9RYCMYZLLSXnAknZuQRNB2JSW1Xf6NAyu): a $10,580 swap paid 0.001 SOL |
| Phantom | 0.85% | [Phantom's swap help page](https://help.phantom.com/hc/en-us/articles/5985106844435-Swap-tokens-in-Phantom); 632 of 651 swaps measured paid exactly 0.85% |
| Backpack | 0.85% | Section 5 of its [wallet terms](https://support.backpack.exchange/legal/backpack-wallet/terms-and-conditions) (0.68% for BP token holders); 313 of 343 swaps paid 0.85% |
| Solflare | about 0.81% | Not published; 312 of 372 swaps paid 0.81% ([fee account](https://orbmarkets.io/address/2rbMgYvzAb3xDk6vXrzKkY3VwsmyDZsJTkvB3JJYsRzA)) |
| Axiom | 1% | 690 of 700 trades paid 1% |
| Trojan | 1% | [Trojan's FAQ](https://docs.trojan.com/faqs) |
| Jupiter Mobile | 0% to 0.5% by token | [Jupiter's fee docs](https://docs.jup.ag/user-docs/global/mobile/fees); 0.1% on a live quote on 19 Dec 2026 |

On a $100,000,000 swap, a 0.85% fee is $850,000. In coins of 0.001 SOL (SOL at $59.24 on 20 Dec 2026) that is 14,348,413 coins, a stack 25.1 km tall, nearly the cruising height of an SR-71 Blackbird. On Aurus the same swap costs one coin, about $0.06. The full method and every transaction are in [Solana wallet swap fees, measured on chain](https://www.aur.us/blog/solana-wallet-swap-fees-measured-on-chain/). Aurus charges 0.1% on swaps under $25.

### Crypto stolen in 2026, in $100 bills (`crypto-stolen`)

Live: https://cryptonent.github.io/true-scale/crypto-stolen/

Chainalysis found that over $10 billion in crypto was stolen from January to early December 2026 ([2027 Crypto Crime Report](https://www.chainalysis.com/blog/2027-crypto-crime-report-stolen-funds/), published 17 December 2026). Hacks of crypto services took nearly $9 billion of it and personal wallet compromises just over $1.3 billion. In $100 bills, $10 billion is 100,000,000 bills in a stack 10.9 km tall, past a Boeing 747's typical cruising height of 35,000 ft (10.7 km). Chainalysis gives no closer figure, so the real stack is a little taller.

### The US national debt in $100 bills (`us-debt`)

Live: https://cryptonent.github.io/true-scale/us-debt/

Total public debt outstanding was $40,859,375,553,777.73 on 17 December 2026 ([US Treasury, Debt to the Penny](https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-to-the-penny)). Every US bill is 0.0043 inches thick, so that is 408.6 billion $100 bills in a stack 44,627 km tall: higher than geostationary satellites, 35,786 km up. A billion dollars is 1.09 km of $100 bills, taller than the Burj Khalifa. This scene was written by an agent working from `SKILL.md` alone, as a test of the skill.

### Money in $1, $20 or $100 bills (`money-stack`)

Live: https://cryptonent.github.io/true-scale/money-stack/

Every US bill is the same size whatever it is worth, so a million dollars is 1.09 m of $100 bills, 5.5 m of $20 bills or 109 m of $1 bills.

## Use it as a Claude skill

Put this repository in your skills folder, then ask for a comparison. `SKILL.md` tells Claude the whole workflow. For Claude Code:

```
git clone https://github.com/cryptonent/true-scale ~/.claude/skills/true-scale
cd ~/.claude/skills/true-scale/tools && npm install
```

## Use it with any agent

Clone the repository, point the agent at `SKILL.md` and ask. Everything it needs is in that file and in `docs/`.

## Use it by hand

```
cd tools && npm install && cd ..
node tools/new.mjs my-page my-scene        # copy the engine, start a scene file
# edit my-page/scenes/my-scene.js
node tools/check.mjs my-scene --dir my-page   # stills and numbers at several values
node tools/serve.mjs --dir my-page             # open http://127.0.0.1:5197
node tools/record.mjs my-scene --dir my-page  # a 1080x1350 video (needs ffmpeg)
node tools/bake.mjs my-scene --dir my-page --url https://example.com/my-page/  # before it goes online
node tools/site.mjs --url https://you.github.io/repo/  # several scenes as one site, with a front page
```

The tools need Node 18 or later and an installed Chrome (or set `CHROME_PATH`). `record.mjs` also needs ffmpeg. The page itself needs nothing: `my-page/` is a static site for any host. `bake.mjs` writes the page's words into its HTML so search engines and AI assistants can read and cite it, and adds a link preview card.

## What is in here

| Path | What it is |
|---|---|
| `SKILL.md` | The workflow, for an agent. |
| `docs/scene-format.md` | Every key a scene file can have. |
| `docs/library.md` | The landmarks, their heights and models. |
| `docs/template.js` | The starting scene file. |
| `engine/` | The page: three.js, the landmark models, and the code that draws a scene. A complete static site. |
| `engine/scenes/aurus-fees.js` | Example: Solana wallet swap fees, as coins of one Aurus fee. Brand, finale and film card. |
| `engine/scenes/money-stack.js` | Example: money as a stack of US bills. |
| `engine/scenes/crypto-stolen.js` | Example: crypto stolen in 2026 in $100 bills. |
| `engine/scenes/us-debt.js` | Example: the US national debt in $100 bills. |
| `tools/` | `new`, `check`, `serve`, `record`, `bake` and `site`. |

## Bring your own objects

Any landmark can be your own: a GLB, glTF or STL file with its true height, or a plain box or cylinder. The engine scales it to that height and glazes it to match the library. See "Your own objects" in `docs/scene-format.md`.

## True scale

Heights are true. A few things are adjusted so they can be seen, and every page says so in its fine print: far away, the stack and the planes are drawn larger than true size; an "Up close" inset magnifies the units when they are too small to see; mountains are pressed front to back so their foothills stay out of the way; and the gaps between landmarks are simplified.

## Licence

Code: MIT. 3D models: CC BY, credited on every page that shows them and in `CREDITS.md`. Geist font: SIL OFL 1.1. three.js: MIT.

Made by [Aurus](https://www.aur.us), the Solana wallet with a flat 0.001 SOL swap fee. The first true-scale page showed that fee against other wallets'.
