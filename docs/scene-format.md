# Scene format

A scene is one JavaScript file, `scenes/<name>.js`, that does `export default { ... }`. The engine reads it, fills in defaults, checks it and draws the page. Mistakes show as a red banner on the page and in the console, in plain words.

Units are metres everywhere. Every number you put in should have a source, and the sources go in `fine`.

## Page text

| Key | Required | What it is |
|---|---|---|
| `title` | yes | Browser tab title. |
| `heading` | no | The big heading. `*word*` is drawn in gold. Defaults to `title`. |
| `intro` | yes | One sentence under the heading, usually what one unit stands for. |
| `description` | no | Meta description for search and link previews. Defaults to `intro`. |
| `brand` | no | `{ href, label, svg }`: a logo in the top left. `svg` is an inline SVG string. |
| `footer` | no | HTML for a line under the page, such as a link. |
| `fine` | no | List of fine-print paragraphs (HTML allowed). Sources, dates, caveats. The engine adds a paragraph on what is drawn to scale and one crediting the 3D models. |

## `unit`: what is stacked

| Key | What it is |
|---|---|
| `shape` | `'coin'` (struck rim and reeded edge), `'disc'` (plain cylinder), `'bill'` (a sheet with a printed face) or `'box'` (plain block). |
| `d`, `t` | Coin and disc: diameter and thickness in metres. |
| `w`, `l`, `t` | Bill and box: width (the long side, facing the camera), depth and thickness in metres. |
| `one`, `many` | Words for one unit and several: `'coin'`, `'coins'`. |
| `drawn` | How the fine print describes its size, finishing "Coins are drawn ...". Default: the measurements. |
| `color`, `metal`, `rough` | The stack's colour and finish (0 to 1). Defaults suit the shape. |
| `face` | Coin: `{ ring: ['TOP WORDS', 'BOTTOM WORDS'], mark: { path, viewBox: [x, y, w, h] } }` struck on its face (the mark is any single SVG path). Bill: `{ text: '100', ink: '#33473a' }`. |

Thickness sets the height of the stack, so get it right: a US quarter is 1.75 mm, a US bill 0.0043 in (0.109 mm), a sheet of 80 gsm paper about 0.1 mm.

## `input`: the slider

| Key | What it is |
|---|---|
| `label` | The slider's name: `'Trade size'`. |
| `min`, `max` | Its range. It moves by ratio (log scale), so 100 to 100,000,000 is fine. `max` must be at least 10 times `min`. |
| `start` | Where it starts. Default: halfway by ratio. |
| `prefix`, `suffix` | Put around numbers: `prefix: '$'`, `suffix: ' km'`. |
| `format(x)` | Full text of a value. Default: prefix, the number with commas, suffix. |
| `short(x)` | Short text, for "Play from $100". Default: `$100`, `$1K`, `$1M`. |
| `tick(x)` | Text under the slider. Default: like `short` without the suffix. |

## `series`: what the stack can stand for

A list (up to 8). Each becomes a button above the slider.

| Key | What it is |
|---|---|
| `id` | Short id, letters and numbers. |
| `name` | Button text and the name in sentences: `'Phantom'`. |
| `note` | A short note shown with it, such as a rate: `'0.85%'`. |
| `count(x)` | How many units it comes to when the slider reads `x`. Must be 0 or more and must never shrink as `x` grows. |
| `approx` | `true` when the figure is an estimate: numbers get a `~`. |
| `plural` | `true` when the name is plural ("Other wallets charge"), for your own text functions. |
| `kicker` | Fixed text for the label above the big number, in place of `text.kicker`. |

## `text`: the words around the numbers

Every function gets `c`, the state at that moment:

- `c.name`, `c.note`, `c.series`, `c.plural`
- `c.x` (the slider value) and `c.input` (it as text)
- `c.n` (units) and `c.count` (as text, with `~` when approximate)
- `c.value` (`text.value(n)` as text, with `~`)
- `c.h` (metres) and `c.height` (`2.51 m`)
- `c.near`: where the stack is against the landmarks, like `about the Eiffel Tower` or `between Big Ben and the Great Pyramid`
- `c.line`: what `text.line` returned

| Key | Shown | Default |
|---|---|---|
| `value(n, series)` | The big number: what n units come to (dollars, tonnes) or just the count. Gets a raw number of units, not `c`. It stays on one line and shrinks to fit, but shorter reads better: counts from a billion up default to words (`408.6 billion bills`). | `1,435 coins` |
| `kicker(c)` | Small gold label above the big number. | `Name · note` |
| `line(c)` | Gold line under the big number. | `Label: input` |
| `times(c)` | Line under that. | `c.near`, capitalised |
| `stack(c)` | Name on the stack's height tag (hidden in the house style). | `c.name` |
| `say(c)` | The sentence read out by screen readers when anything changes. | a sentence from the above |

## `single`, `finale`, `table`

- `single: { label, color }`: the one unit that stands beside the stack at true size, with its label (`'Aurus fee, $0.06'`).
- `finale` (optional): when the tour reaches the top, the camera falls down the stack to the single unit, the big number rolls down to one unit, and a caption appears beside it. `{ title, sub, kicker, after(c) }`: caption title and subtitle, the gold label once landed, and the line under the big number then. Use it when one unit is the point (the Aurus scene). Leave it out and the tour simply stops at the top.
- `table: { title(c), head, single, compare(c) }`: the table under the scene. `head` names the first columns (name, note, then value if `text.value` is set, then count); "Stack height" and "About as tall as" are added. `single: ['Aurus', '0.001 SOL flat']` adds a highlighted first row for the single unit. `compare(c)` fills the last column (default `c.near`).

## `landmarks`

What the stack is measured against. Default `'all'`. Or:

- a list, mixing library ids and your own objects: `['person', 'bus', 'eiffel', { ...yours }]`
- `{ except: ['die', 'sr71'], add: [{ ...yours }] }`

Library ids and heights are in [library.md](library.md). Landmarks are sorted by height and alternate sides. To swap a library landmark for your own version, leave it out with `except` and add yours under a new id (`except: ['bus'], add: [{ id: 'mybus', ... }]`).

### Your own objects

```js
{
  id: 'container',            // letters, numbers, - and _
  name: 'A shipping container',
  ref: 'a shipping container', // how sentences name it: "about a shipping container"
  h: 2.59,                     // true height in metres; the model is scaled to it
  label: '2.59 m',             // optional; default from h

  // Either a file in models/custom/ (GLB, glTF or STL) ...
  model: 'models/custom/container.glb',
  up: 'y',                     // the file's up axis: GLB is y up, most STL files z up
  smooth: false,               // true for scans and organic shapes
  // ... or a plain shape: 'box' with size [width, depth], 'cylinder' with size [diameter],
  // or 'orbit' for a height in the sky (a small light at h, like the library's
  // space heights; give r, a radius in metres, to draw a body such as a planet)
  // shape: 'box', size: [6.06, 2.44],

  paint: '#b4532a',            // one colour, or a list by part (GLB/glTF parts; an STL is one part); leave out to keep the file's own colours
  arrive: 'build',             // entrance: 'build' (rises out of its plinth), 'drop', 'pop', 'tumble' or 'drive' (rolls in, for vehicles)
  credit: { title: 'Container', author: 'someone', url: 'https://...', license: 'CC BY 4.0' },
}
```

An orbit marker arrives with a pop and stands out beside the stack like the planes. Every other own object stands on a display plinth.

Models get the library's glaze: colours from the file's materials and textures, a clear coat, faceted edges (unless `smooth`). Keep a model under 400,000 triangles. If it comes in lying on its side, set `up`. Only use models you have the rights to, and credit them.

## `film`

Settings for `tools/record.mjs`, all optional:

```js
film: {
  series: 'phantom',            // which series the film shows, or a series object of its own
  stops: ['person', 'eiffel'],  // landmarks the climb pauses at (default: all)
  move: 0.8, hold: 0.45,        // seconds per move and per pause
  lead: 900,                    // ms before the climb starts
  card: { title: 'Flat 0.001 SOL per swap', url: 'aur.us', fine: ['...'], after: 2.7, hold: 2.5, logo: true },
}
```

The end card shows the brand logo, `title`, `url`, the `fine` lines and the model credits, starting `after` seconds after the tour ends and holding for `hold` seconds.

## Good to know

- The "Up close" inset shows the units at true size beside the main view; its "N×" is how much larger they are drawn there than in the main view on that screen, so it differs between a phone and a desktop.
- Labels show only on the last landmark passed and the next one, so the screen never fills with text.
- The page describes and credits only the landmarks the stack comes near (within 2.5 times its tallest).
