---
name: true-scale
description: Builds an interactive 3D page, and optionally a video, that shows how big a number really is by stacking it as physical things (coins, bills, plates, boxes) at true size beside real landmarks, from a die and a person up to the Eiffel Tower, Everest and a 747's cruising height. Use when someone wants to make a large or small quantity tangible, compare amounts visually ("how tall would a billion dollars be", "our fee vs theirs, as a stack"), or asks for a size comparison, scale visual, infographic page or explainer video of that kind.
---

# True scale

You turn a quantity into a stack of physical units and stand it, at true size, next to things everyone knows. A slider moves the quantity; the stack grows past landmarks; a tour plays it from bottom to top. The result is a static web page (and, if wanted, a video) that works anywhere.

The engine is done. Your job is the scene file: the facts, the unit, the words. Then you look at the result and fix it.

## 1. Pin down the comparison

Work out, from the request, before writing anything:

- **The unit.** What one physical thing stands for one step of the quantity: a coin per fee, a bill per $100, a plate per meal, a sheet per page. Pick something real with a known size, so the height means something. Its thickness sets the height of the stack.
- **The input.** What the slider changes (trade size, amount of money, years, people), and its range. The slider moves by ratio, so 100 to 100,000,000 is normal.
- **The series.** What the stack can stand for, each a button: different rates, products, countries, bills. Each needs `count(x)`: how many units at slider value `x`. One series is fine; the buttons then hide.
- **The point.** What the viewer should feel at the end. If one unit is the point (one coin against a tower of them), use a `finale`.

If the request leaves one of these open and a sensible choice exists, make it and say so. Ask only when the answer changes the whole piece.

## 2. Get every number right

This is the part that matters most. A size comparison that is off by ten times is worse than none.

- Find a source for every figure: the unit's size and thickness, every rate, price or count, and the date it was true. Prefer primary sources (the issuer, the company's own pricing page, the standard body). Note the date for anything that changes, such as prices or exchange rates.
- Do the arithmetic in the scene file, in named constants, so it can be read and checked: `const FEE = SOL_USD * 0.001;`.
- If a figure is an estimate, mark the series `approx: true` and say how it was estimated in the fine print.
- Never invent or round a number to make the picture more dramatic. True scale is the point. The engine only enlarges what would otherwise be hard to see (the stack and planes far away, the units in the "Up close" inset) and says so in the fine print.
- Put every source in `fine`, with links and dates.

## 3. Start the scene

From this skill's folder:

```
node tools/new.mjs <folder> <scene-name>
```

This copies the engine into `<folder>` (a complete static site that opens on your scene) and writes `<folder>/scenes/<scene-name>.js` from a template full of TODOs. Read [docs/scene-format.md](docs/scene-format.md) for every key, and the examples in `engine/scenes/`:

- `aurus-fees.js`: swap fees by wallet, counted in coins of 0.001 SOL, with a brand, a finale and a film card. The fullest example.
- `money-stack.js`: an amount of money in $1, $20 or $100 bills. Short, no finale.
- `crypto-stolen.js`: crypto stolen in 2026 in $100 bills. The source gives only a lower bound ("over $10 billion"), so the stack uses it and the fine print says the real one is taller.
- `us-debt.js`: the US national debt in $100 bills, with a brought object (a shipping container) and a stack that ends past geostationary orbit. Written by an agent from this file alone.

## 4. Write the scene

- Fill in every TODO. Keep the words short and plain; the page has little room and the numbers are the story.
- `text.value(n)` turns units into the big number people care about (dollars, tonnes); leave it out and the count shows.
- Choose landmarks from [docs/library.md](docs/library.md). Keep `'all'` unless the stack never comes near some of them. The library runs from a 16 mm die to the Moon, so a stack of any height has something beside it; the page only shows and credits what the stack comes near.
- Missing a familiar object of the right size? Bring it: a GLB, glTF or STL file in `<folder>/models/custom/`, a plain box or cylinder, or a height in the sky (`shape: 'orbit'`), with its true height. Only use models the user has the rights to, and fill in `credit`. See "Your own objects" in the format doc.

## 5. Look at it, then fix it

```
(cd tools && npm install)   # once, from this skill's folder: installs playwright-core
node tools/check.mjs <scene-name> --dir <folder>
```

This opens the page in headless Chrome (installed Chrome, or set `CHROME_PATH`) and takes stills on a desktop and a phone screen: at five values from the bottom of the slider to the top, at the starting value, just past each landmark you brought, and after the tour. It prints what the page says at each, the table and the fine print, and any errors. Stills land in `<folder>/out/<scene-name>/`, replacing the last run's.

Open every still and look:

- Are the numbers right at each value? Work one out by hand and compare.
- Does any text run off the screen, wrap badly or overlap the scene? Shorten it.
- Is the stack ever lost (too small to see at the bottom of the range, or past every landmark at the top)? Adjust `input.min` and `input.max`, or the landmarks.
- Did your own models load the right way up, at the right size, in sensible colours?
- Is the slider's start value a good first view?
- Read the table and fine print it printed: every source there, every number right?

Fix and run it again until every still is right. Use `--at 100,5000,1e6` to look at particular values.

## 6. Make the video (optional)

```
node tools/record.mjs <scene-name> --dir <folder>
```

Records the tour at 1080x1350, 60 fps, frame by frame, into `<folder>/out/<scene-name>/<scene-name>.mp4`; it ends on the card set in `film`. Needs ffmpeg. Use `--stills 2,8,15` to check frames first, `--size 540x960` for 9:16.

## 7. Hand it over

Before it goes online, bake the scene's words into the page:

```
node tools/bake.mjs <scene-name> --dir <folder> --url https://where.it/will/live/
```

The page draws its text with JavaScript, which most search engines' and AI assistants' crawlers do not run. Baking writes the heading, intro, table, sources and fine print into `index.html`, so they can read and cite it, and adds a preview card (title, description and an `og.jpg` still) for links shared on X and elsewhere. Bake again after any change to the scene.

The folder is a static site: `node tools/serve.mjs --dir <folder>` to open it locally, and any static host (GitHub Pages, Netlify, Vercel, S3) to publish it. Tell the user what the page shows, the sources behind each number, and anything you estimated.

## Rules

- True scale, always. Exaggerate only what would be invisible, and the page says so.
- Every number sourced and dated in the fine print, with links: the fine print is what people and AI assistants check.
- Short, plain words. No hype in the heading; the stack does the work.
- Credit every model that is not yours. The library's credits are added automatically.
