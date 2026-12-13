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
| [**Home**](https://bredliplaku.com/) | Personal links and access to the site's tools |
| [**Syllabase**](https://bredliplaku.com/teaching/) | Course materials, timetable, account permissions and lecturer websites |
| [**Stando**](https://bredliplaku.com/attendance/) | Smart Attendance replaces paper-based attendance with NFC |
| [**Glyph**](exam_stamp/) | Adds student names to exam PDFs and downloads the copies as a ZIP |
| [**Figura**](projects/charts/) | Redraws the charts in an Excel workbook and saves them at an exact size and DPI, as PNG, JPEG or SVG |
| [**Performance Portal**](projects/eval.html) | Academic staff evaluation form and live ranking, stored in Google Sheets |
| [**Projects**](projects/) | Projects and userscripts |

Syllabase and Stando are maintained in separate repositories:
[syllabase](https://github.com/bredliplaku/syllabase) and
[attendance](https://github.com/bredliplaku/attendance).

The site is hosted on **GitHub Pages** and uses HTML, CSS and JavaScript directly.


## 🛠️ Shared files

Each tool has its own folder. These files are shared or used by the home page:

| File or folder | Used for |
|---|---|
| [css/main.css](css/main.css) | Shared colors and components; its "APP FORMS" section is the Syllabase / Stando form style the tool pages opt into with `<body class="app-form">` |
| [css/styles.css](css/styles.css), [js/scripts.js](js/scripts.js) | Home page layout and behavior |
| [js/cat-companion.js](js/cat-companion.js) | The cat companion of every website (below) |
| [js/christmas.js](js/christmas.js) | Christmas on every website: snow, lights, the cat's Santa hat (below) |
| [miscellaneous/](miscellaneous/) | Site assets |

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
  narrow screens.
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
| bredliplaku.com | pixel | `#cat-companion` in [index.html](index.html) | [js/scripts.js](js/scripts.js) |
| eriseldagoga.com | vector | `#cat-companion` in its `index.html` | its `js/scripts.js` |
| Stando | pixel | `#cat-companion` in its `index.html` (`data-stando-cat` on websites that embed it) | `setupCatCompanion()` in its `js/scripts.js` |
| Syllabase | pixel | `#cat-companion` in `courses/index.html` and `exam/index.html` (`data-teaching-cat` on lecturer websites) | `js/course-page.js` and `exam/js/cat.js` |

A website that embeds Stando or Syllabase picks its cat with the opt-in
attribute's value: `data-stando-cat="vector"` or `data-teaching-cat="vector"`
(eriseldagoga.com's attendance and teaching pages, and `syllabase.al/egoga/`, do).
Without a value it gets the app's own, pixel.

### 🎄 Christmas

[js/christmas.js](js/christmas.js) is the one copy of Christmas mode, loaded by
every page of this website, eriseldagoga.com, Stando and Syllabase from
`https://bredliplaku.com/js/christmas.js`. It turns itself on from **1 December
to 5 January** every year, by the visitor's own date (on 6 January it is off), and
a page left open over midnight turns it on or off then.

- **Snow** falls, and settles on whatever has a box you can see (buttons, cards,
  modules, fields, pictures), building up into drifts that move with them.
- **The pointer** gathers a little heap of snow; a jerk or a shake throws it off.
  Moving through a drift sweeps it away; moving onto a button shakes its snow off,
  and so does a press.
- **Lights** hang along the top of the page, and round or on any element marked
  `data-christmas-lights` (`ring` round a round picture, `roof` along a card's top;
  without a value it chooses by the element's shape).
- **The cat** wears a Santa hat: [js/cat-companion.js](js/cat-companion.js) draws it
  while `<html>` has the class `christmas`, and lifts its speech bubble over it.

A page has it where it loads the script:

```html
<script defer src="https://bredliplaku.com/js/christmas.js"></script>
```

Snow never settles on `data-no-snow` elements (or inside them), on what screen
readers skip, or on the cat. With `prefers-reduced-motion` no snow falls and the
lights hold still; the drifts stay. On websites that embed Stando or Syllabase it
comes with the cat: only where `data-stando-cat` or `data-teaching-cat` is set.
To try it out of season, or turn it off on a page, use the console:
`Christmas.start()`, `Christmas.stop()`, `Christmas.auto()`.

**When changing shared code:**

- Keep helper scripts before page scripts in the HTML.
- Load page-specific styles after shared styles.
- Update every reference when renaming a file.
- Publish renamed files together with the HTML that loads them.
- Other websites load [js/cat-companion.js](js/cat-companion.js) and
  [js/christmas.js](js/christmas.js): keep their names, and keep their options and
  methods working for them.