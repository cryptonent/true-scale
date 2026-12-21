# true-scale

Show how big a number really is. true-scale stacks a quantity as physical things (coins, bills, plates, boxes) at their true size, and stands the stack beside things everyone knows: a die, a person, a bus, the Eiffel Tower, Mount Everest, a 747 at cruising height. Drag a slider and the stack grows past them. Press play and the camera rides it to the top.

It is built for AI agents. Give this repository to Claude, or any coding agent, and ask for a comparison:

> How tall is a billion dollars in $100 bills, next to real buildings?

> Stack our fee against our competitors' fees as coins, for trades from $100 to $100M.

> Show the world's yearly plastic waste as shipping containers.

The agent researches the numbers, writes one scene file, looks at the result in a headless browser, fixes what is off, and hands you a static web page and, if you want, a video.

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
```

The tools need Node 18 or later and an installed Chrome (or set `CHROME_PATH`). `record.mjs` also needs ffmpeg. The page itself needs nothing: `my-page/` is a static site for any host.

## What is in here

| Path | What it is |
|---|---|
| `SKILL.md` | The workflow, for an agent. |
| `docs/scene-format.md` | Every key a scene file can have. |
| `docs/library.md` | The landmarks, their heights and models. |
| `docs/template.js` | The starting scene file. |
| `engine/` | The page: three.js, the landmark models, and the code that draws a scene. A complete static site. |
| `engine/scenes/aurus-fees.js` | Example: swap fees by wallet, as coins of one Aurus fee. Brand, finale and film card. |
| `engine/scenes/money-stack.js` | Example: money as a stack of US bills. |
| `tools/` | `new`, `check`, `serve` and `record`. |

## Bring your own objects

Any landmark can be your own: a GLB, glTF or STL file with its true height, or a plain box or cylinder. The engine scales it to that height and glazes it to match the library. See "Your own objects" in `docs/scene-format.md`.

## True scale

Heights are true. A few things are adjusted so they can be seen, and every page says so in its fine print: far away, the stack and the planes are drawn larger than true size; an "Up close" inset magnifies the units when they are too small to see; mountains are pressed front to back so their foothills stay out of the way; and the gaps between landmarks are simplified.

## Licence

Code: MIT. 3D models: CC BY, credited on every page that shows them and in `CREDITS.md`. Geist font: SIL OFL 1.1. three.js: MIT.

Made by [Aurus](https://www.aur.us), the Solana wallet with a flat 0.001 SOL swap fee. The first true-scale page showed that fee against other wallets'.
