# KangaMath

A maths game for Foundation to Year 7, led by Kanga the kangaroo. Lives at `/kangamath/`. Plain HTML, CSS and JavaScript with no build step.

- **Journey**: 8 lands (one per school year), 20 topics each, 10 questions a lesson, up to 3 stars. The map starts at the bottom and climbs.
- **Practice**: today's ten (brings back missed questions), NAPLAN-style tests for Years 3, 5 and 7, and every topic unlocked.
- **My Kanga**: spend coins on hats, glasses, a cape and a baby joey.
- **Grown-ups**: players, progress by topic, test history, sound, reading aloud and keypad settings.

Children write answers with a finger; `js/reader.js` reads the digits on the device. Progress is in `localStorage` (`kangamath.v1`). Nothing is sent anywhere.

| File | What it holds |
| --- | --- |
| `js/topics.js` | Lesson questions, with hints. Add new topics at the end of a land and put them in its `path` |
| `js/naplan.js` | Test questions with worked answers |
| `js/figs.js` | Pictures for lessons and tests: clocks, graphs, shapes, coins, angles |
| `js/reader.js`, `js/reader-weights.js` | Handwriting reader and its trained weights |
| `js/art.js`, `js/map.js` | Kanga's layers and where they sit (`BOX`), icons, landscapes |
| `js/splash.js` | The opening screen: Kanga and the joey run while the pictures load, with a real progress bar, then a Play button (phones only allow sound after a tap) |
| `js/say.js` | What the narrator says: turns a question into words, and the words into a list of recordings. Also the welcome and praise lines |
| `js/sound.js` | Plays the recordings: effects and the narrator |
| `sound/` | The recordings: one file for each year, `numbers` (shared by Years 1 to 7), `lines` and `effects`. A phone keeps the files it has played |
| `img/` | Kanga and the joey: one picture per pose and one layer per thing to wear |
| `js/pad.js`, `js/app.js` | Writing pad; screens and saving |

After changing questions run `node tools/check-topics.js` and `node tools/check-naplan.js`. They make thousands of questions and re-work the answers.
After changing any file that `sw.js` lists, raise its `CACHE` number.

After changing the words of a question, a hint or a set line run `node tools/check-voice.js` too. It lists anything the narrator has no recording for (the game then uses the phone's own voice). To record again, follow `tools/voice/record.py`, then raise `VERSION` in `js/sound.js`. The questions are different every time, so the most common phrases are recorded whole and the others are joined from pieces: `tools/voice/list.js` chooses them and `tools/voice/speak.py` speaks and cuts them.

`tools/train_digits.py` retrains the reader (MNIST by LeCun, Cortes and Burges, plus simulated pen strokes).

Kanga is our own 3D model, written in Python in `tools/kanga/` and rendered with Blender (`pip install bpy==5.3.1 numpy scipy scikit-image pillow`, Python 3.13). From that folder:
`python studio.py pose=rest items=cap,scarf h=.0035 d=1 px=1040 spp=40 out=renders` draws a pose (`rest`, `wave`, `cheer`, `sit`, `leap`, and `kid-sit`, `kid-up`, `kid-side`, `kid-leap` for the joey, at `px=600`) and outfits, then `python pack.py renders layers` makes the `.webp` files for `img/` and `boxes.json` for `BOX`. Render `boots` with `tall=30`; `cape` and `joey` are needed for `rest`, `wave` and `cheer`.

The narrator is the same as in the centre's videos: Kokoro-82M (Apache 2.0), voice `bm_george`. The effects are mixed from the SFX Kit by Wyzowl (CC0).
Font: Baloo 2 (SIL Open Font License, `fonts/OFL.txt`). NAPLAN is run by ACARA, which has not made or approved this game.
