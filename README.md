<div align="center">
  <img src="miscellaneous/profile.webp" width="140" alt="Bredli Plaku">
  <h1>Bredli's Website</h1>
  <p>Personal website, teaching materials and academic tools.</p>
  <p>
    <a href="https://bredliplaku.com/"><strong>Website</strong></a>
    &nbsp;·&nbsp;
    <a href="https://github.com/bredliplaku/syllabase/blob/main/README.md"><strong>Syllabase reference</strong></a>
    &nbsp;·&nbsp;
    <a href="https://github.com/bredliplaku/attendance/blob/main/README.md"><strong>Stando reference</strong></a>
    &nbsp;·&nbsp;
    <a href="LICENSE">MIT license</a>
  </p>
</div>

---

## Pages

| Page | Purpose |
|---|---|
| [**Home**](https://bredliplaku.com/) | Contact, and links to the apps, the demos and the portfolio |
| [**Syllabase**](https://syllabase.al/bplaku/) ([demo](https://syllabase.al/demo/)) | Course materials, timetable, account permissions and lecturer websites |
| [**Stando**](https://bredliplaku.com/stando/) ([demo](https://bredliplaku.com/stando/demo/)) | Smart Attendance replaces paper-based attendance with NFC |
| [**Syllatest**](https://syllabase.al/exam/) | Course exams and quizzes, and their results; a part of Syllabase |
| [**Figura**](projects/figura/) | Redraws the charts in an Excel workbook and saves them at an exact size and DPI, as PNG, JPEG or SVG |
| [**SEMAp**](projects/semap/) | Imports SEMAp hinge properties into SAP2000 |
| [**Glyph**](projects/glyph/) | Adds student names to exam PDFs and downloads the copies as a ZIP |
| [**Performance Portal**](projects/eval.html) | Academic staff evaluation form and live ranking, stored in Google Sheets |
| [**Projects**](projects/) | The folder with these tools and the EIS userscripts |

Syllabase and Stando are maintained in separate repositories:
[syllabase](https://github.com/bredliplaku/syllabase) and
[attendance](https://github.com/bredliplaku/attendance). [teaching/](teaching/) and
[attendance/](attendance/) show them at their old addresses on this website.

The site is hosted on **GitHub Pages** and uses HTML, CSS and JavaScript directly.


## 🛠️ Shared files

Each tool has its own folder. These files are shared or used by the home page:

| File or folder | Used for |
|---|---|
| [css/main.css](css/main.css) | Shared colors and components; its "APP FORMS" section is the Syllabase / Stando form style the tool pages opt into with `<body class="app-form">` |
| [css/styles.css](css/styles.css), [js/scripts.js](js/scripts.js) | Home page layout and behavior |
| [js/deck.js](js/deck.js) | The deck of cards on the home page, one group at a time; eriseldagoga.com loads this same file |
| [js/city.js](js/city.js) | The city at the foot of the home and 404 pages: Shkodra, with frame buildings, towers and the Mesi bridge that sway, yield and are repaired; a click beside the links sends a tremor (below) |
| [js/city-previous.js](js/city-previous.js) | The city that was there before, kept to switch back; no page loads it |
| [js/cat-companion.js](js/cat-companion.js) | The cat companion of every website (below) |
| [js/holidays.js](js/holidays.js) | The holidays on every website: snow and lights at Christmas, and one small decoration for each of the others (below) |
| [miscellaneous/](miscellaneous/) | Site assets: the logo (`logo.svg`; `logo.png` without a background, `logo-background.png` with one; `badge` is the one-colour version) and `fonts/`, the web fonts of the home and 404 pages |

### 🐈 The cat companion

[js/cat-companion.js](js/cat-companion.js) is the one copy of the cat companion:
the drawing (in two styles), its animations, the speech bubble and its behaviour. This website,
eriseldagoga.com, Stando and Syllabase all load it from
`https://bredliplaku.com/js/cat-companion.js`, so a change made here reaches all
of them once it is published.

Each website sets up its own cat. A page has one where it has the element, and
loads the script:

```html
<div id="cat-companion" data-position="right" data-min-width="1000"></div>
<script defer src="https://bredliplaku.com/js/cat-companion.js"></script>
```

- **Where and when** are data attributes on the element: `data-position`
  (`right` or `left`), `data-offset`, `data-bottom`, `data-size`,
  `data-min-width` (narrower windows have no room, and it slips away),
  `data-show="manual"` (it waits for `CatCompanion.show()`), `data-dark` (how
  to tell the page is dark), `data-easter-egg="false"` and
  `data-enabled="false"`. On a wide screen every website keeps the defaults
  (bottom right, 20px from the side, on the bottom edge, 150px wide), so the
  cat and its bubble sit and look the same everywhere; change them only for
  narrow screens. The exceptions are the two home pages: here
  [js/city.js](js/city.js) puts the cat on the roof of one of the buildings on
  the right, and it sways with that building; on eriseldagoga.com `js/sea.js` puts
  it in a boat.
- **Which cat**: `data-style="vector"` (the default: smooth shapes and a bold
  line) or `data-style="pixel"` (a pixel sprite). Both move the same way. A
  website's script can also switch it: `CatCompanion.configure({ style: 'pixel' })`.
- **What it says** comes from the website's own script:
  `window.CatCompanion?.configure({ messages: [...] })`. A message can also be
  a function, worked out when it is said. Pressed too fast, it gets annoyed (a
  red anger mark, ears back) and says a cross line of its own instead; a
  website can give its own with `annoyedMessages: [...]`.
- **Turning it off**: leave the element out, or set `data-enabled="false"`.

The top of the file lists every option and the methods pages can call (`show`,
`hide`, `say`, `perch` and others). Where each website sets its cat up:

| Website | Cat | Where and when | What it says |
|---|---|---|---|
| bredliplaku.com | pixel | `#cat-companion` in [index.html](index.html), and `welcome()` in [js/city.js](js/city.js) | [js/scripts.js](js/scripts.js) |
| eriseldagoga.com | vector | `#cat-companion` in its `index.html` | its `js/scripts.js` |
| Stando | pixel | `#cat-companion` in its `index.html` (`data-stando-cat` on websites that embed it) | `setupCatCompanion()` in its `js/scripts.js` |
| Syllabase | pixel | `#cat-companion` in `courses/index.html` and `exam/index.html` (`data-teaching-cat` on lecturer websites) | `js/course-page.js` and `exam/js/cat.js` |

A website that embeds Stando or Syllabase picks its cat with the opt-in
attribute's value: `data-stando-cat="vector"` or `data-teaching-cat="vector"`
(eriseldagoga.com's attendance and teaching pages, and `syllabase.al/egoga/`, do).
Without a value it gets the app's own, pixel.

### 🌉 The city

[js/city.js](js/city.js) draws Shkodra at the foot of the home and 404 pages, as seen
from the river Kir looking west: the south is on the left, the north on the right.

- **The order** is the one on the map (OpenStreetMap). From left to right: the Lead
  Mosque, the castle, Idromeno's house, Gjuhadol and Saint Stephen's cathedral; the
  Mesi bridge; the Ebu Beker mosque, the English tower, the Orthodox cathedral and the
  houses of the Pedonale. A narrow window shows the middle of it.
- **Churches and mosques**: as many of one as of the other at every width of the
  window, equally high beside the bridge, and with the same snow. The Lead Mosque and
  the Orthodox cathedral come only together, where both fit (`both` in `lay()`).
- **What moves it**: the pointer pushes the houses and the blocks of flats; the churches,
  the mosques, the towers and the bridge are too heavy for it, and move only in a
  tremor. The castle stands on rock and never moves.
- **Switching back**: load [js/city-previous.js](js/city-previous.js) instead of
  `js/city.js` in [index.html](index.html) and [404.html](404.html).

### 🎄 Holidays

[js/holidays.js](js/holidays.js) is the one copy of the holidays, loaded by every
page of this website, eriseldagoga.com, Stando and Syllabase from
`https://bredliplaku.com/js/holidays.js`. Each holiday turns itself on every year
by the visitor's own date, and a page left open over midnight turns it on or off
then. While one is on, `<html>` names it in `data-holiday`. A new holiday is one
more entry in the script's `HOLIDAYS` list, and what it looks like one more in `LOOKS`.

| Holiday | On | What it shows |
|---|---|---|
| `new-year` | 31 December to 2 January | Christmas's snow and lights, with small fireworks |
| `christmas` | 1 December to 5 January | Snow and lights (below) |
| `kosovo-independence` | 16 to 18 February | The flag and a little confetti |
| `teachers-day` | 7 March | Books with an apple, and a paper plane now and then |
| `womens-day` | 8 March | Tulips that grow and open |
| `summer-day` | 12 to 15 March | A bouquet and a few petals |
| `nevruz` | 20 to 23 March | A bowl of wheat that grows while the page is open |
| `easter` | Good Friday to Easter Monday | Painted eggs that peek out, and hide from the pointer |
| `orthodox-easter` | Good Friday to Easter Monday | Two red eggs, knocked together |
| `childrens-day` | 1 June | A pinwheel, which the pointer turns faster, and a few balloons |
| `alphabet` | 20 to 23 November | Words that drop in letter by letter |
| `independence` | 26 to 30 November | The flag, and the cat in a plis |
| `ramadan` | The whole month | A lantern, lit from 18:00 to 6:00 or on a dark page |
| `eid-al-fitr` | Its eve and three days | The new moon round the profile picture, and a lantern |
| `eid-al-adha` | Its eve and three days | Five stars by the picture, and two lanterns |

- **When two meet**, a holiday's own day comes first, then the first in `HOLIDAYS`;
  Ramadan gives way to all of them. When both Easters are on one Sunday (2028, 2031,
  2034) both are shown (`easters`).
- **The moving days** need no upkeep. Easter is worked out by each church's rule. The
  Islamic days come from the browser's own calendar; from 10 days before one until 3
  days after it, the open source [Aladhan](https://aladhan.com/islamic-calendar-api)
  service is asked once a day whether the moon moved it. It is sent only that date. If
  it does not answer, the browser's day stands.
- **Nothing is asked of the visitor**: no location and no permission.
- **One small idea for each**, in one place, and no decoration used twice. Symbols of a
  religion stay neutral (no crosses, scripture or animals), with as much for one as for
  another.

**Christmas**, from **1 December to 5 January** (on 6 January it is off):

- **Snow** falls, and settles on a few things only, where it builds up into drifts
  that move with them: the flat top of a wide box you can see (a card, a module, a
  picture), short of any rounded corner. What is close under one with snow is
  sheltered by it, and what lies inside a card, a button or a field gets none; there
  are about six in a window at most. What has snow keeps it as the page is scrolled.
  Drifts, lights and snowmen are placed on the page, not on the canvas the flakes fall
  on, so that they scroll with it and never lag behind.
- **The city** on this website's home page has snow on everything that has a top
  (roofs, domes, towers, the bridge and the castle), and shakes it off in a tremor; it
  dissolves in the river, and in the sea on eriseldagoga.com. A script
  that draws on a canvas joins in with `Holidays.places` and `Holidays.scatter` (see
  the top of the file).
- Only what can be seen gets snow. What appears (a module opened, say) gets a
  flurry of flakes and starts piling; when it hides again, its snow bursts off.
- **Dialogs, menus and dropdowns are above the snow**, on every website, and get
  none. The snow is at `z-index: 3`: a page's own content stays at 2 or lower, and
  whatever opens over it goes higher. A menu inside the content (in a tab, say)
  cannot get above it that way, so it is cut out of the snow: it needs a `role`
  (`menu`, `listbox`, `dialog`, `tooltip`) or `popover`.
- **The pointer** gathers a little heap of snow; a jerk or a shake throws it off.
  Moving through a drift sweeps it away; moving onto a button shakes its snow off,
  and so does a press.
- **A little snowman** stands in one drift (two in a wide one), that of an element
  marked `data-holiday-decor` if it can. He goes when the snow is swept from under
  him, and is back when it has piled up again.
- **Lights** go round or on any element marked `data-holiday-decor` (`ring` round
  a round picture, `roof` along a card's top; without a value it chooses by the
  element's shape).
- **The cat** wears a Santa hat: [js/cat-companion.js](js/cat-companion.js) draws it
  while `<html data-holiday="christmas">`, and lifts its speech bubble over it. Snow
  gathers on the cat until it hops, sneezes, changes its pose or is pressed. (On
  `independence` it wears a plis.)

A page has the holidays where it loads the script:

```html
<script defer src="https://bredliplaku.com/js/holidays.js"></script>
```

Snow never settles on `data-no-snow` elements (or inside them), on what screen
readers skip. With `prefers-reduced-motion` no snow falls and the
lights hold still; the drifts and the other holidays' figures stay. Websites that embed Stando or Syllabase have
the holidays only where they ask for them, whether or not they have the cat:
`data-stando-holiday` or `data-teaching-holiday` on the embed's script tag. To try
one out of season, or turn them off on a page, use the console:
`Holidays.start('christmas')`, `Holidays.stop()`, `Holidays.auto()`;
`Holidays.on(new Date(2028, 3, 16))` names the holiday of a day.

**When changing shared code:**

- Keep helper scripts before page scripts in the HTML.
- Load page-specific styles after shared styles.
- Update every reference when renaming a file.
- Publish renamed files together with the HTML that loads them.
- Other websites load [js/cat-companion.js](js/cat-companion.js) and
  [js/holidays.js](js/holidays.js): keep their names, and keep their options and
  methods working for them.