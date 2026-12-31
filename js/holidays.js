/* Holidays: decorations that come on by themselves on their days, on every website that loads
   this file (bredliplaku.com, eriseldagoga.com, Stando and Syllabase). Like js/cat-companion.js,
   this is the one copy: the other websites load it from https://bredliplaku.com/js/holidays.js,
   so a change here, or a new holiday, reaches all of them without touching their pages.

   While one is on, <html data-holiday="…"> names it (js/cat-companion.js dresses the cat for
   it). The days are the visitor's own, by the date on their device: where they are is never asked.
   A page left open across midnight changes then. The holidays, their days and the days around them
   that they are on are in HOLIDAYS; what each looks like is in LOOKS. Easter is worked out by each
   church's rule. The Islamic days come from the browser's own calendar, and close to one of them
   api.aladhan.com is asked, once a day, whether the moon moved it (ask); it is sent that date only.

   Christmas is the only one with snow (New Year has it too, with small fireworks). Each of the
   others has one small idea of its own, in one place, and no two the same: a flag, eggs that hide,
   a lantern, wheat that grows. Symbols of a religion are neutral: no crosses, scripture or
   animals, and as much for one as for another. When both Easters are on one Sunday, both are shown.

   Christmas, from 1 December to 5 January (on 6 January it is off):
   • Snow falls, not much of it: near flakes, which land, and far ones (smaller and fainter)
     that fall past. About 40 in all on a laptop's window.
   • It settles on a few things only, and builds up there: the top edge of a wide box that you can
     see (a background, a border or a shadow), a card, a module, a picture. What is close under one
     with snow is sheltered by it and has none, nor has what lies inside a card, a button or a
     field; and there are at most about six in a window. What has snow keeps it: the choice does not
     change as the page is scrolled.
   • Only on the flat of the edge: it keeps off a rounded corner and ends in a soft slope short of
     it. It builds up slowly into a drift that moves with its element.
   • Only on what can be seen. What appears (a module opened, say) starts bare, and a
     flurry falls on it; what hides again (closed, collapsed, faded out) has its snow burst off
     it. What was there all along (when the page opened, or scrolled to) has some already.
     Covered for a while (a dialog over it, scrolled out of its box), it keeps its snow.
   • It settles on the pointer too: a little heap on the arrow's tip (a hand's fingertip, the
     top of a text cursor). Moved gently it rides along; a jerk, a shake or a sharp stop throws
     it off the way it was going, and the pointer leaving the window drops it.
   • The pointer knocks snow off elsewhere: moved through a drift it sweeps away what it
     touches, moved over a button (anything up to 320 by 140) it shakes the whole drift off, and
     a press shakes the drift off what was pressed. Knocked-off snow is heavier than a flake: it
     drops, and lands again on whatever is below.
   • A little snowman stands in one drift (two in a wide one) where the snow is deep enough: in
     that of an element marked data-holiday-decor if it can, or else in the widest. With the snow
     swept from under him he goes, and he is back when it has piled up again.
   • A script that draws something on a canvas can have snow on that too (Holidays.places and
     Holidays.scatter, below): the roofs of the city on bredliplaku.com, which shake it off, and
     the water there and on eriseldagoga.com, where it dissolves.
   • Lights on any element marked data-holiday-decor: "ring" all round it (a round picture) or
     "roof" standing along its top edge (a card, a banner); without a value, a ring round a
     round element and a roof on any other. They glow and twinkle, softly.
   • The cat wears a Santa hat, and snow gathers on it until it moves (js/cat-companion.js).

   It is all drawn over the page, on canvases which clicks go through; the page itself is
   drawn just as it was (its text too). What falls, and the pointer's heap, are on one that covers
   the window. What lies on the page (drifts, lights, snowmen, and what the other holidays stand there) is not on that one: a page scrolls
   without waiting for scripts, so there it would lag behind. Each of those has a small canvas of
   its own, placed on the page (put), which the browser itself scrolls along; one on a bar that
   stays in place stays with the window (ride). A drift is soft puffs of snow, white on top and
   bluer below; that takes some painting, so it is painted again only when its snow changes
   (picture). All of it is just above the page's content (LAYER) and
   under everything that opens over it: dialogs, menus, dropdowns, notes, bars that stay in place.
   A menu that is part of the content (inside a tab, say) cannot be put above it, so its shape is
   cut out of the snow (menus). No snow settles on any of these, and behind a dialog that blurs
   the page it stands still. There is one loop (frame), at 60 to 90 frames a second
   however fast the screen is, and everything moves by the time that has passed, not by the frame.
   Snow never settles on or inside an element marked
   data-no-snow, on what screen readers skip (aria-hidden, aria-busy: the loading skeletons)
   or on the cat companion. prefers-reduced-motion: no snow falls and nothing is knocked off;
   the drifts, the lights and the rest stay still. Printed pages have none of it.

   Websites that embed Stando or Syllabase have holidays only if they ask: data-stando-holiday
   or data-teaching-holiday on the embed script tag (the cat is a toggle of its own).

   In the console: Holidays.start() (or Holidays.start('christmas')) tries one out of its days,
   Holidays.stop() takes it away, Holidays.auto() goes back to the calendar; Holidays.current
   names the one that is on, Holidays.list all of them, Holidays.on(date) the one of that day,
   and Holidays.state counts what it has. Loaded twice, the second
   copy does nothing.

   For what is not an element: Holidays.places is a Set of functions (x, y, was, area, near), asked
   about every flake that has just fallen from was to y (px in the window). One answers 'stays' if
   the flake came down on something of its own (and shows its area, px², there), 'melts' if it
   dissolves, or nothing. near is false for the faint ones far away. Holidays.scatter(list) lets
   snow fall from there: { x, y, vx, vy, r }, in px and px/s. */
window.Holidays = window.Holidays || (() => {
    'use strict';
    const html = document.documentElement;

    // ── The calendar ──
    // Days are counted from 1970 (dayOf), by the date on the visitor's device: where they are is
    // not asked, nor any permission. A holiday's when(n) gives its days about day n: [[first, last], ...]. It is on from
    // `before` days before them to `after` days after. On a day that is one holiday's own, that one is
    // on; otherwise the first in this list whose time it is. (quiet: a long one, which gives way to any other.)
    const DAY = 864e5, dayOf = (y, m, d) => Date.UTC(y, m - 1, d) / DAY, yearOf = n => new Date(n * DAY).getUTCFullYear();
    const each = f => n => [-1, 0, 1].map(k => f(yearOf(n) + k));
    const fixed = (m, d, long = 1) => each(y => [dayOf(y, m, d), dayOf(y, m, d) + long - 1]);
    // Easter Sunday, by the rule of each church: exact for every year.
    const easter = each(y => {
        const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - (b >> 2) - Math.floor((8 * b + 13) / 25) + 15) % 30;
        const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
        const day = dayOf(y, Math.floor(n / 31), n % 31 + 1);
        return [day, day];
    });
    const orthodox = each(y => {
        const d = (19 * (y % 19) + 15) % 30, n = d + (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7 + 114;
        const day = dayOf(y, Math.floor(n / 31), n % 31 + 1) + Math.floor(y / 100) - Math.floor(y / 400) - 2;
        return [day, day];
    });
    const easters = n => { const those = orthodox(n).map(String); return easter(n).filter(v => those.includes(String(v))); };
    // The Islamic calendar is the browser's own (Umm al-Qura). A month can begin a day sooner or
    // later when the moon is seen, so close to one of these days the open source Aladhan service is
    // asked for it, once a day (ask); `moved` keeps what it said. Without an answer, the browser's day stands.
    let hijri = null;
    try { const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }); if (f.resolvedOptions().calendar === 'islamic-umalqura') hijri = f; } catch { /* none of them, then */ }
    const months = new Map(), KEEP = 'holidays-moon';
    let moved = {}, asked = {};
    try { ({ moved = {}, asked = {} } = JSON.parse(localStorage.getItem(KEEP)) || {}); } catch { /* not kept */ }
    // The days within 45 of day n on which day d of month m begins: { day (by the browser), key }.
    function lunar(m, d, n) {
        const found = [];
        if (hijri) for (let k = n - 45; k <= n + 45; k++) {
            if (!months.has(k)) { const p = {}; for (const { type, value } of hijri.formatToParts(k * DAY)) p[type] = parseInt(value, 10); months.set(k, p); }
            const p = months.get(k);
            if (p.month === m && p.day === d) found.push({ day: k, key: [d, m, p.year].map(v => String(v).padStart(2, '0')).join('-') });
        }
        return found;
    }
    const trusted = q => Math.abs(moved[q.key] - q.day) <= 2 ? moved[q.key] : q.day; // more than two days off is a mistake
    const moon = (m, d) => n => lunar(m, d, n).map(trusted).map(day => [day, day]);
    const ramadan = n => { const ends = lunar(10, 1, n).map(trusted); return lunar(9, 1, n).map(trusted).map(a => [a, (ends.find(b => b > a) ?? a + 30) - 1]); };
    async function ask(n) {
        for (const q of [[9, 1], [10, 1], [12, 10]].flatMap(([m, d]) => lunar(m, d, n))) {
            if (q.day - n > 10 || n - q.day > 3 || asked[q.key] === n) continue;
            asked[q.key] = n;
            try {
                const got = await fetch(`https://api.aladhan.com/v1/hToG/${q.key}?calendarMethod=HJCoSA`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(8000) });
                const [d, m, y] = (await got.json()).data.gregorian.date.split('-').map(Number), day = dayOf(y, m, d);
                if (Math.abs(day - q.day) <= 2) moved[q.key] = day;
            } catch { continue; } // tomorrow, or on the next page
            try { localStorage.setItem(KEEP, JSON.stringify({ moved, asked })); } catch { /* not kept */ }
            check();
        }
    }

    // The holidays. A new one is an entry here and its look in LOOKS. as: the name <html data-holiday> gets, if another.
    const HOLIDAYS = [
        { name: 'new-year', as: 'christmas', when: fixed(1, 1, 2), before: 1 },
        { name: 'christmas', when: fixed(12, 25), before: 24, after: 11 },         // 1 December to 5 January
        { name: 'easters', as: 'easter', when: easters, before: 2, after: 1 },      // both on one Sunday (2028, 2031, 2034)
        { name: 'easter', when: easter, before: 2, after: 1 },                      // Good Friday to Easter Monday
        { name: 'orthodox-easter', when: orthodox, before: 2, after: 1 },
        { name: 'eid-al-fitr', when: moon(10, 1), before: 1, after: 2 },            // Fitër Bajrami: its eve and three days
        { name: 'eid-al-adha', when: moon(12, 10), before: 1, after: 2 },           // Kurban Bajrami
        { name: 'kosovo-independence', when: fixed(2, 17), before: 1, after: 1 },
        { name: 'teachers-day', when: fixed(3, 7) },
        { name: 'womens-day', when: fixed(3, 8) },
        { name: 'summer-day', when: fixed(3, 14), before: 2, after: 1 },            // Dita e Verës
        { name: 'nevruz', when: fixed(3, 22), before: 2, after: 1 },
        { name: 'childrens-day', when: fixed(6, 1) },
        { name: 'alphabet', when: fixed(11, 22), before: 2, after: 1 },
        { name: 'independence', when: fixed(11, 28, 2), before: 2, after: 1 },      // Independence and Liberation Days
        { name: 'ramadan', when: ramadan, quiet: true },
    ];
    // The one that is on on day n, or null.
    function holidayOn(n) {
        const within = (h, a, b) => h.when(n).some(([from, to]) => n >= from - a && n <= to + b);
        return HOLIDAYS.find(h => !h.quiet && within(h, 0, 0)) || HOLIDAYS.find(h => within(h, h.before || 0, h.after || 0)) || null;
    }
    const today = (d = new Date()) => dayOf(d.getFullYear(), d.getMonth() + 1, d.getDate());

    const places = new Set(); // functions of other scripts that take flakes: see the top
    let forced = null;   // null: by the calendar; false: none; or a holiday's name
    let active = null;   // { name, run }
    function check() {
        const want = forced === false ? null : forced ? HOLIDAYS.find(h => h.name === forced) : holidayOn(today());
        if ((active && active.name) === (want ? want.name : null)) return;
        if (active) { active.run.stop(); delete html.dataset.holiday; active = null; }
        if (!want) return;
        active = { name: want.name, run: season(LOOKS[want.name]) };
        html.dataset.holiday = want.as || want.name;
        active.run.start();
    }

    // ── What the other holidays look like ──
    // Each has one idea of its own, in one place on the page, and no more (no rows of things): most
    // are a small figure (stand) where the snowman would be. What there is, besides:
    //   stand: { w, h, live, sprite, paint(g, q) }: paint draws it with its foot at (0, 0), in a space w by h;
    //     live: again on every frame. q: age (s since it came), t, dark, still, turn (of something the pointer's wind drives),
    //     round (the page has a round picture that is decorated), lit (it is evening, or the page is dark), sprite.
    //   ring(g, x, y, r, q): on a round picture marked data-holiday-decor.
    //   fall: a few things that drift past; peek: eggs that hide behind the page; plane: one that flies by.
    const TAU = Math.PI * 2;
    const fill = (g, d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
    const line = (g, d, c, w = 1) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
    const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); };
    const at = (g, x, y, turn, k, draw) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); draw(g); g.restore(); };
    const blend = (g, y0, y1, ...c) => { const l = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
    const shine = (g, x, y, r, c, a = 0.5) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${c}, ${a})`); l.addColorStop(1, `rgba(${c}, 0)`); g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    const EDGE = 'rgba(70, 96, 140, 0.45)'; // round what is white, to be seen on a white page
    const GREEN = '#4d9a4a', LEAF = '#6db35f';

    const petal = (a, b) => g => { fill(g, 'M0 6C-6 2-5-5-1.2-5.5L0-4 1.2-5.5C5-5 6 2 0 6Z', blend(g, -6, 6, a, b)); };
    const leaf = c => g => { fill(g, 'M0 7C-4.5 3-4-3 0-7 4-3 4.5 3 0 7Z', c); line(g, 'M0 6V-4', 'rgba(255, 255, 255, 0.45)', 0.7); };
    // A flower seen from above: n petals of colour c, its middle mid.
    const bloom = (g, x, y, r, n, c, mid, edge = EDGE) => {
        for (let k = 0; k < n; k++) at(g, x, y, k / n * TAU, 1, () => {
            g.beginPath(); g.ellipse(0, -r * 0.62, r * (n > 6 ? 0.24 : 0.4), r * 0.42, 0, 0, TAU);
            g.fillStyle = c; g.fill(); g.lineWidth = 0.5; g.strokeStyle = edge; g.stroke();
        });
        dot(g, x, y, r * 0.3, mid);
    };
    // One on a short stem, h tall.
    const flower = (h, r, n, c, mid, edge) => g => {
        line(g, `M0 0Q1-${h / 2} 0-${h - r}`, GREEN, 1.3);
        at(g, 0.4, -h * 0.35, 0.9, 0.5, leaf(LEAF));
        bloom(g, 0, -(h - r), r, n, c, mid, edge);
    };
    const EGG = 'M0-13C3.6-13 5.2-8.2 5.2-5 5.2-1.6 2.9 0 0 0-2.9 0-5.2-1.6-5.2-5-5.2-8.2-3.6-13 0-13Z';
    // An egg: its colour, and what is painted on it in c (stripes, dots, a zigzag or nothing).
    const egg = (a, b, how, c) => g => {
        fill(g, EGG, blend(g, -13, 0, a, b));
        g.save(); g.clip(new Path2D(EGG));
        if (how === 'dots') for (const [x, y] of [[-2.6, -8.6], [1.2, -9.8], [3.4, -6.2], [-0.4, -6], [-3.8, -4.2], [1.6, -2.6]]) dot(g, x, y, 0.95, c);
        if (how === 'bands') line(g, 'M-6-8.4H6M-6-3.4H6', c, 1.5);
        if (how === 'waves') line(g, 'M-6-6L-4-8-2-6 0-8 2-6 4-8 6-6', c, 1.3);
        g.restore();
        g.beginPath(); g.ellipse(-1.9, -8.6, 0.9, 2, 0.35, 0, TAU); g.fillStyle = 'rgba(255, 255, 255, 0.6)'; g.fill();
    };
    const EGGS = [egg('#ff9ebb', '#e2598a', 'dots', '#fff'), egg('#7fc8f8', '#2f87d0', 'waves', '#fff'), egg('#ffd75e', '#f0a81f', 'bands', '#e4572e'), egg('#b79cf0', '#7a55cf', 'dots', '#ffe08a'), egg('#8fdb8a', '#3fa34d', 'waves', '#fff')];
    const grass = (g, w, h = 8) => { for (let x = -w; x <= w; x += 1.6) { const v = Math.sin(x * 12.9) * 0.5 + 0.5; line(g, `M${x} 0Q${x + (v - 0.5) * 2}-${h * 0.5} ${x + (v - 0.5) * 5}-${h * (0.5 + 0.5 * v)}`, v > 0.5 ? GREEN : LEAF, 1.2); } };
    const plane = g => { fill(g, 'M13-6L-12-1.6-4.6 1.6Z', '#fbfdff'); fill(g, 'M13-6L-4.6 1.6-3.6 7.4-0.4 3.4Z', '#b9c9e2'); fill(g, 'M13-6L-0.4 3.4 6 6.4Z', '#e9f0fa'); line(g, 'M13-6L-12-1.6-4.6 1.6-3.6 7.4-0.4 3.4 6 6.4Z M13-6L-4.6 1.6M13-6L-0.4 3.4', EDGE, 0.7); };
    const balloon = (c, deep) => g => {
        line(g, 'M0 5.4Q-2.4 9 0 11.6T0.4 16', 'rgba(110, 120, 140, 0.7)', 0.7);
        const l = g.createRadialGradient(-2.4, -5.6, 0.5, 0, -2, 9); l.addColorStop(0, '#fff'); l.addColorStop(0.28, c); l.addColorStop(1, deep);
        g.beginPath(); g.ellipse(0, -2.4, 6, 7.4, 0, 0, TAU); g.fillStyle = l; g.fill(); fill(g, 'M0 4.4L-1.5 6.2H1.5Z', deep);
    };
    const BALLOONS = [balloon('#ff7a7a', '#d93636'), balloon('#6fb6ff', '#2f7fd6'), balloon('#ffd257', '#eda313'), balloon('#7ed78a', '#37a24b'), balloon('#c79bf2', '#8d57cf')];
    // The two-headed eagle, 20 tall round (0, 0), as simple as it can be and still be it.
    const HALF = [[0, -4], [1, -7], [2.2, -9.2], [4.2, -9.7], [6.6, -8.1], [4.5, -7.6], [3.8, -6], [4.7, -5], [7, -7.4], [10, -8.6], [9.4, -6.3], [10.8, -5.4], [9.3, -4], [10.4, -2.7], [8.7, -1.8], [9.3, -0.2], [7.4, 0], [7.6, 1.6], [5.7, 1.4], [4, 2.7], [6.6, 4.3], [8.2, 3.9], [7.5, 5.2], [8.6, 6.3], [6.7, 6.2], [5.8, 7.3], [5, 5.7], [2.9, 4.8], [3.4, 7], [4.4, 9], [2.3, 8.6], [1.6, 10.2], [0, 9]];
    const EAGLE = 'M' + [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])].join('L') + 'Z';
    const scrap = c => (g, dark) => { fill(g, 'M-3.4-2.2L3-2.8 3.4 2.2-3 2.8Z', c); if (dark) line(g, 'M-3.4-2.2L3-2.8 3.4 2.2-3 2.8Z', 'rgba(255, 255, 255, 0.35)', 0.5); };
    const apple = g => { fill(g, 'M0-8.6C2.4-10.6 6.4-9 6-4.8 5.6-1.6 3.2 0.4 0-0.4-3.2 0.4-5.6-1.6-6-4.8-6.4-9-2.4-10.6 0-8.6Z', blend(g, -10, 0, '#ef5350', '#b71c1c')); line(g, 'M0-8.4Q0-10.6 1.4-12', '#6b4a2b', 1.1); at(g, 3.4, -11.4, 1.1, 0.4, leaf(LEAF)); dot(g, -2.8, -6.4, 1.1, 'rgba(255, 255, 255, 0.55)'); };
    const books = g => {
        for (const [x, y, w, h, c] of [[-13, 0, 26, 5.6, '#2f6fb5'], [-11, -5.6, 23, 5, '#e0a02c'], [-12.4, -10.6, 22, 5, '#3f8f5b']]) {
            g.fillStyle = c; g.beginPath(); g.rect(x, y - h, w, h); g.fill();
            g.fillStyle = '#f5f1e6'; g.fillRect(x + w - 3.4, y - h + 1, 3.4, h - 2); g.fillStyle = 'rgba(255, 255, 255, 0.4)'; g.fillRect(x + 3, y - h, 1.4, h);
        }
        at(g, -2, -15.4, 0, 1, apple);
    };
    // Spring flowers tied with the red and white thread of Dita e Verës.
    const posy = g => {
        grass(g, 8, 9);
        for (const [x, h, a, r, n, c, mid] of [[-4, 21, -0.3, 5.4, 9, '#ffffff', '#f5b921'], [4.4, 22, 0.28, 5.2, 5, '#ffc2d4', '#d9486e'], [0, 29, -0.02, 6, 6, '#ffd84d', '#f08c1a']]) at(g, x * 0.5, 0, a, 1, flower(h, r, n, c, mid));
        line(g, 'M-3.4-9.4Q0-8 3.4-9.4', '#fff', 2.2); line(g, 'M-3.4-9.4Q0-8 3.4-9.4', '#d3222e', 1.1); line(g, 'M0-8.6Q-3-5-5.4-4.6', '#d3222e', 1.1); line(g, 'M0-8.6Q3-5 5-3.6', '#f3dfe1', 1.1); dot(g, -5.6, -4.4, 1.5, '#d3222e'); dot(g, 5.2, -3.4, 1.5, '#fff');
    };
    const grow = (age, from, long) => { const k = Math.min(1, Math.max(0, (age - from) / long)); return 1 - (1 - k) ** 3; };
    const star = (r, c, n = 5, deep = 0.45) => g => {
        let d = '';
        for (let k = 0; k < 2 * n; k++) { const a = k / (2 * n) * TAU - TAU / 4, v = k % 2 ? r * deep : r; d += `${k ? 'L' : 'M'}${(v * Math.cos(a)).toFixed(2)} ${(v * Math.sin(a)).toFixed(2)}`; }
        fill(g, d + 'Z', c); line(g, d + 'Z', c, 0.8);
    };
    const RED_EGG = egg('#ef4b4b', '#b01616', '', '');
    // A flag on its pole, waving. draw: what is on it, round its middle; it is 27 by 19.
    const flag = (c, draw) => ({
        w: 46, h: 48, live: true,
        sprite: g => { g.fillStyle = c; g.fillRect(0, 0, 27, 19); at(g, 13.5, 9.5, 0, 1, draw); },
        paint(g, { t, sprite }) {
            line(g, 'M-13 0V-42', '#8d6a3f', 1.7); dot(g, -13, -42.6, 1.6, '#e2b33c');
            const k = sprite.width / 40;
            for (let x = 0; x < 27; x++) {
                const y = -41 + Math.sin(x * 0.27 - t * 2.6) * 1.9 * Math.min(1, x / 9), slope = Math.cos(x * 0.27 - t * 2.6) * Math.min(1, x / 9);
                g.drawImage(sprite, x * k, 0, k, 19 * k, x - 12.2, y, 1.15, 19);
                g.fillStyle = slope > 0 ? `rgba(0, 0, 0, ${0.16 * slope})` : `rgba(255, 255, 255, ${-0.12 * slope})`; g.fillRect(x - 12.2, y, 1, 19);
            }
        },
    });
    const ALBANIA = flag('#e0121c', g => at(g, 0, 0, 0, 0.82, () => fill(g, EAGLE, '#141414')));
    // Kosovo's: its map in gold under six white stars.
    const MAP = 'M' + [[20.76, 42.05], [20.72, 41.85], [20.59, 41.86], [20.52, 42.22], [20.28, 42.32], [20.07, 42.59], [20.26, 42.81], [20.5, 42.88], [20.64, 43.22], [20.81, 43.27], [20.96, 43.13], [21.14, 43.07], [21.27, 42.91], [21.44, 42.86], [21.63, 42.68], [21.78, 42.68], [21.66, 42.44], [21.54, 42.32], [21.58, 42.25], [21.35, 42.21]]
        .map(([x, y]) => `${((x - 20.92) * 5.6).toFixed(1)} ${((42.56 - y) * 7.6 + 2.2).toFixed(1)}`).join('L') + 'Z';
    const KOSOVO = flag('#244aa5', g => { fill(g, MAP, '#d9ae4e'); for (let k = 0; k < 6; k++) { const a = (k - 2.5) * 0.24; at(g, 13 * Math.sin(a), 6.4 - 13 * Math.cos(a), 0, 1, star(0.95, '#fff')); } });
    // A lantern of metal (a, darker b); its light breathes, on: 0 (out) to 1.
    const lantern = (g, a, b, on) => {
        if (on > 0) shine(g, 0, -9, 15, '255, 196, 92', 0.5 * on);
        fill(g, 'M-3.2-2.4L-5.4-9-3.4-13.8H3.4L5.4-9 3.2-2.4Z', on > 0 ? blend(g, -14, -2, '#fff6d8', '#ffd069') : blend(g, -14, -2, '#eef0ec', '#cfd3cf'));
        line(g, 'M-3.2-2.4L-5.4-9-3.4-13.8M3.2-2.4L5.4-9 3.4-13.8M0-2.4V-13.8M-5.4-9H5.4', a, 1);
        fill(g, 'M-4.4 0H4.4L3.2-2.8H-3.2Z', b); fill(g, 'M-4.4-13.4H4.4C3.4-16.4 1.4-17.4 0-18.4-1.4-17.4-3.4-16.4-4.4-13.4Z', blend(g, -18, -13, a, b));
        g.beginPath(); g.arc(0, -19.6, 1.3, 0, TAU); g.lineWidth = 0.9; g.strokeStyle = b; g.stroke();
    };
    const breath = (t, k = 0) => 0.8 + 0.13 * Math.sin(t * 1.3 + k) + 0.07 * Math.sin(t * 3.1 + 2 * k);
    // The new moon round a picture: the light on one side of it, and a star.
    const newMoon = (g, x, y, r, { t }) => {
        const R = r + 5, X = x - 6.5, Y = y + 4;
        g.save(); g.beginPath(); g.rect(0, 0, 2 * x, 2 * y); g.arc(x, y, r + 1.5, 0, TAU, true); g.clip('evenodd');
        const l = g.createRadialGradient(x - 11.5, y + 7, r - 6, x - 11.5, y + 7, r + 14);
        for (const [k, a] of [[0, 0.5], [0.35, 0.32], [0.65, 0.12], [1, 0]]) l.addColorStop(k, `rgba(240, 190, 80, ${a})`);
        g.fillStyle = l; g.fillRect(0, 0, 2 * x, 2 * y);
        g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fillStyle = blend(g, y - r, y + r, '#f6cf6b', '#d39420'); g.fill();
        g.restore();
        g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 1.1); at(g, x + (r + 11) * 0.74, y - (r + 11) * 0.67, 0.2, 1, star(5, '#e9b23a')); g.globalAlpha = 1;
    };
    // Five small stars along the upper left of a picture, each glimmering in its own time.
    const fiveStars = (g, x, y, r, { t }) => { for (let k = 0; k < 5; k++) { const a = -2.75 + k * 0.33; g.globalAlpha = 0.72 + 0.28 * Math.sin(t * 0.9 + k * 1.9); at(g, x + (r + 12) * Math.cos(a), y + (r + 12) * Math.sin(a), k, 1, star([3, 4.2, 5.6, 4.2, 3][k], k % 2 ? '#3f9f8c' : '#d3aa45')); } g.globalAlpha = 1; };
    const crescent = (r, a, b) => g => { const x = r * 0.64, y = r * 0.77; fill(g, `M${x}-${y}A${r} ${r} 0 1 0 ${x} ${y}A${r * 0.8} ${r * 0.8} 0 1 1 ${x}-${y}Z`, blend(g, -r, r, a, b)); };
    // A tulip, k of the way grown (0 to 1): the stem first, then the flower opens.
    const tulip = (g, h, lean, k, c, deep) => {
        const y = -h * k, x = lean * k * k, open = Math.max(0, (k - 0.55) / 0.45);
        line(g, `M0 0Q0 ${y * 0.5} ${x} ${y}`, GREEN, 1.5);
        if (k > 0.25) { const q = Math.min(1, (k - 0.25) * 2); at(g, -1.6, y * 0.22, -0.5, 0.85 * q, leaf(LEAF)); at(g, 1.8, y * 0.3, 0.55, 0.75 * q, leaf(GREEN)); }
        if (open > 0) at(g, x, y, lean * 0.03, 0.35 + 0.75 * open, () => {
            const w = 2.6 + 2 * open;
            fill(g, `M-${w}-9C-5.2-3-3 0 0 0 3 0 5.2-3 ${w}-9L2-6.6 0-10-2-6.6Z`, blend(g, -9, 0, c, deep)); line(g, 'M-1.6-6Q-1.8-3 0-0.8 1.8-3 1.6-6', 'rgba(255, 255, 255, 0.35)', 0.7);
        });
    };
    // The words that Alphabet Day writes, in the letters of the Albanian alphabet: Gj and Sh are one.
    const WORDS = [['Gj', 'u', 'h', 'ë'], ['Sh', 'q', 'i', 'p'], ['A', 'b', 'e', 't', 'a', 'r', 'e'], ['F', 'j', 'a', 'l', 'ë'], ['Ç', 'e', 'l', 'ë', 's']];

    // fall. area: px² of window for each, at most `most` in all. size: how large (1: as drawn). down: px/s (below 0
    // it rises). sway: px/s from side to side. spin: turns, rad/s; flip: it turns over as it falls. wind: how much of it it feels.
    const SOFT = { size: [0.65, 1], down: [18, 32], sway: [8, 22], spin: 0.9, flip: true, wind: 1 };
    const LOOKS = {
        christmas: { snow: true },
        'new-year': { snow: true, fireworks: true },
        // Three painted eggs look out from behind the page, and duck when the pointer comes close.
        easter: { peek: EGGS },
        // Two red eggs, knocked together as is done at the table: now and then one cracks.
        'orthodox-easter': {
            stand: { w: 64, h: 26, live: true, paint(g, { age, still }) {
                const u = still ? 0 : age % 9, go = u < 1.1 ? 0 : u < 1.5 ? ((u - 1.1) / 0.4) ** 2 : u < 2.3 ? 1 - grow(u, 1.5, 0.8) : 0, hit = u > 1.5 && u < 7.6;
                const rock = u > 1.5 && u < 3.4 ? Math.sin((u - 1.5) * 9) * 0.16 * (1 - (u - 1.5) / 1.9) : 0, side = Math.floor(age / 9) % 2 ? 1 : -1;
                for (const k of [-1, 1]) at(g, k * (12.5 - 6.2 * go), 0, k * (0.1 - 0.3 * go) + rock * k, 1.3, () => {
                    RED_EGG(g);
                    if (hit && k === side) { g.globalAlpha = Math.min(1, (7.6 - u) * 1.5); line(g, `M${-k * 4.6}-7.2L${-k * 2.4}-8.2 ${-k * 2.8}-6 ${-k * 0.4}-6.6 ${-k * 0.9}-4.4`, '#ffe9e0', 0.8); g.globalAlpha = 1; }
                });
            } },
        },
        // The new moon round the picture, and a lantern. (Without a picture, the moon stands by the lantern.)
        'eid-al-fitr': {
            ring: newMoon,
            stand: { w: 56, h: 40, live: true, paint(g, { t, round }) {
                if (!round) { at(g, -8, -20, -0.25, 1, crescent(11.5, '#f7d06a', '#d79a24')); at(g, -1, -22, 0.1, 1, star(3.6, '#e9b23a')); }
                at(g, round ? 0 : 11, 0, 0, round ? 1.45 : 1.1, () => lantern(g, '#c79a35', '#8a6420', breath(t)));
            } },
        },
        // Two lanterns side by side, and an arc of five stars.
        'eid-al-adha': {
            ring: fiveStars,
            stand: { w: 60, h: 40, live: true, paint(g, { t }) { at(g, -8, 0, 0, 1.45, () => lantern(g, '#2f9a86', '#17594d', breath(t))); at(g, 10, 0, 0, 1.05, () => lantern(g, '#c79a35', '#8a6420', breath(t, 2))); } },
        },
        // One lantern, out by day and lit in the evening.
        ramadan: { stand: { w: 52, h: 44, live: true, paint(g, { t, lit }) { at(g, 0, 0, 0, 1.6, () => lantern(g, '#c79a35', '#8a6420', lit ? breath(t) : 0)); } } },
        'kosovo-independence': {
            fall: { ...SOFT, area: 80000, most: 14, down: [22, 38], size: [0.7, 1.1], spin: 1.4, draw: [scrap('#2f5fc4'), scrap('#d9ae4e'), scrap('#f3f6fc')] },
            stand: KOSOVO,
        },
        independence: { stand: ALBANIA },
        // Now and then a paper plane goes by, and loops; and books with an apple on them.
        'teachers-day': { plane, stand: { w: 44, h: 40, paint: books } },
        // Tulips that come up and open, one after another.
        'womens-day': {
            stand: { w: 60, h: 46, live: true, paint(g, { age, t, still }) {
                const a = still ? 99 : age, sway = still ? 0 : Math.sin(t * 0.9);
                [[-11, 19, -5, 1.6, '#ff8fb1', '#dd4f7f'], [11, 21, 5, 2.4, '#ffd166', '#ee9f2d'], [-4, 27, -2, 0.4, '#ff6b6b', '#c92a3a'], [5, 30, 2, 3.2, '#d59bf0', '#9a55c4']]
                    .forEach(([x, h, lean, from, c, deep], i) => at(g, x, 0, 0, 1, () => tulip(g, h, lean + sway * (0.6 + 0.2 * i), grow(a, from, 5), c, deep)));
            } },
        },
        'summer-day': {
            fall: { ...SOFT, area: 95000, most: 11, draw: [petal('#ffffff', '#f9cfdc'), petal('#ffd9e4', '#f49ab6'), petal('#ffe9f0', '#f7b7cb')] },
            stand: { w: 48, h: 48, paint: g => at(g, 0, 0, 0, 1.2, posy) },
        },
        // Young wheat in a bowl, which grows while the page is open.
        nevruz: {
            stand: { w: 48, h: 46, live: true, paint(g, { age, t, still }) {
                const k = still ? 1 : 0.22 + 0.78 * grow(age, 0.5, 22), sway = still ? 0 : Math.sin(t * 0.8) * 0.8 * k;
                for (let i = 0; i < 26; i++) {
                    const v = (i * 0.618) % 1, c = (i * 0.381 + 0.2) % 1, x = -8.6 + ((i * 11) % 26) * 0.69, lean = x * 0.6 * k + sway * (0.5 + 0.7 * v), h = (12 + 11 * v) * k;
                    line(g, `M${x}-8Q${x + lean * 0.15}-${8 + h * 0.6} ${x + lean}-${8 + h}`, ['#3f8f3c', '#5fae4b', '#8ccb6a'][Math.floor(c * 3)], 1.1);
                }
                const band = Math.max(0, (k - 0.6) / 0.4);
                if (band > 0) { g.globalAlpha = band; line(g, 'M-10-14.4Q0-12.4 10-14.4', '#d3222e', 1.7); fill(g, 'M0-13.4L-4.4-15.8V-10.8ZM0-13.4L4.4-15.8V-10.8Z', '#d3222e'); dot(g, 0, -13.4, 1.2, '#a31620'); g.globalAlpha = 1; }
                fill(g, 'M-11.6-9H11.6C11.2-3.2 8 0 5.2 0H-5.2C-8 0-11.2-3.2-11.6-9Z', blend(g, -9, 0, '#4b8fc9', '#2a5f94')); line(g, 'M-10.6-6.4H10.6', '#ffe08a', 1.1);
            } },
        },
        // A pinwheel, which the pointer's wind turns faster, and three or four balloons.
        'childrens-day': {
            fall: { area: 260000, most: 4, size: [0.95, 1.4], down: [-24, -13], sway: [4, 12], spin: 0, wind: 0.8, draw: BALLOONS },
            stand: { w: 40, h: 46, live: true, paint(g, { turn }) {
                line(g, 'M0 0V-28', '#a87c4f', 1.8);
                ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c'].forEach((c, k) => at(g, 0, -29, turn + k * TAU / 4, 1.1, () => { fill(g, 'M0 0L0-12Q8-11 8.4-4.6Z', c); fill(g, 'M0 0L0-12L3.6-5Z', 'rgba(0, 0, 0, 0.13)'); }));
                dot(g, 0, -29, 2, '#fff'); dot(g, 0, -29, 1.1, '#e8590c');
            } },
        },
        // A word is written on an edge, letter by letter, and after a while the next.
        alphabet: {
            stand: { w: 92, h: 42, live: true, paint(g, { age, dark, still }) {
                const long = 13, word = WORDS[Math.floor(age / long) % WORDS.length], u = still ? 6 : age % long, ink = dark ? ['#9fb0ff', '#ff9a9a', '#7fd6c8', '#ffd479'] : ['#26348f', '#c62828', '#00796b', '#b26a00'];
                g.font = '700 21px "Google Sans Flex", Roboto, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
                const wide = word.map(s => g.measureText(s).width + 1.5), foot = /[jqpçÇ]/.test(word.join('')) ? -6 : -1.5;
                let x = -wide.reduce((a, b) => a + b) / 2;
                word.forEach((s, i) => {
                    const f = u - 0.35 - i * 0.42, down = Math.min(1, Math.max(0, f / 0.75)), out = Math.min(1, Math.max(0, (u - long + 1.6 - i * 0.08) / 0.7));
                    if (f > 0 && out < 1) {
                        const hop = f > 0.75 && f < 1.15 ? -3 * Math.sin((f - 0.75) / 0.4 * Math.PI) : 0;
                        g.globalAlpha = Math.min(1, f * 4) * (1 - out);
                        at(g, x + wide[i] / 2, foot - 16 * (1 - down * down) + hop, (1 - down) * (i % 2 ? 0.5 : -0.5), 1, () => { g.fillStyle = ink[i % 4]; g.fillText(s, -wide[i] / 2, 0); });
                    }
                    x += wide[i];
                });
                g.globalAlpha = 1;
            } },
        },
    };
    LOOKS.easters = { ...LOOKS.easter, ...LOOKS['orthodox-easter'] }; // the painted eggs and the red ones

    // ── A holiday on the page ──
    // Written for Christmas, with its snow (look.snow); the others have what LOOKS says in its place.
    function season(look) {
        const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
        const rand = (a, b) => a + Math.random() * (b - a);

        const FLAKE_AREA = 32000;      // px² of window for each flake
        const FLAKES = [12, 60];       // at least and at most
        const FRAME = 11;              // ms: frames closer together than this are left out (a fast screen's)
        const MAX_PARTS = 700;         // flakes and knocked-off snow, at most, at once
        const COL = 3;                 // px: a drift is a row of columns this wide
        const GAIN = 7;                // a flake leaves this much more snow than its size (a drift fills in a minute or two)
        // How a landing flake's snow spreads over the columns round it (each sums to 1): a mound,
        // or a flurry's thin layer.
        const bell = (n, sd) => { const g = Array.from({ length: n }, (_, k) => Math.exp(-((k - (n >> 1)) ** 2) / (2 * sd * sd))), s = g.reduce((a, b) => a + b); return g.map(v => v / s); };
        const SPREAD = bell(9, 1.8), SPREAD_WIDE = bell(15, 3);
        const MAX_DRIFTS = 40;
        const FLAT = 110;              // px: snow settles on a flat edge at least this long
        const APART = 260;             // px: what is less than this under something with snow is sheltered
        const TOGETHER = 6;            // this many near one another (half a window up or down), at most
        const PAD = 6, OVER = 15, UNDER = 7; // px round a drift in its picture: at each end, above its edge, below it
        const SMALL = [320, 140];      // up to this size an element is a button: moving over it shakes its snow off
        const SETTLE = 2.5;            // s after the first snow settles: what appears until then has been snowed on already
        const HEAP_MAX = 26;           // flakes on the pointer
        const GRIP = 15000;            // px/s²: the pointer's snow holds on through less of a jerk than this
        // The canvas's z-index: the content of these websites is at 2 at most, what opens over it higher.
        const LAYER = 3;
        const MENUS = 'dialog, [popover], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="tooltip"]';
        const AHEAD = 400;             // px: what is this close under the window (or half that above it) is there before it is scrolled to
        const BUDGET = 2.5;            // ms a frame for looking at the page
        const NO_SNOW = '[data-no-snow], [aria-hidden="true"], [aria-busy="true"], #cat-companion';
        const BULBS = ['#ff4343', '#ffc23a', '#2fcf6a', '#3d97ff'], BULB = 0.66; // their colours; their size, of 16 px
        // Where snow rests on the pointer (px from its hot spot, y down): the edge from x a to x b.
        const SUPPORT = {
            arrow: { a: -1, b: 11, y: x => Math.max(0, x) * 0.92 }, // the tip, and the slope down its right side
            hand: { a: -2, b: 3, y: () => -0.5 },                   // the fingertip
            text: { a: -4, b: 4, y: () => -8.5 },                   // the top of the beam
            other: { a: -4, b: 4, y: () => -6 },
        };

        let running = false, life = null;
        let canvas = null, ctx = null, printStyle = null, page = null, fixed = null, W = 0, H = 0, dpr = 1, resized = true;
        let dark = false, still = false, sprites = null, themeAt = 0;
        let parts = [], flakes = 0, grave = [], melting = [], near = [], view = [], lit = [];
        let placed = new Map(), placing = new Map(); // the canvases on the page, and how each is placed: last frame's, and this one's
        let holes = [];                // where the open menus are
        const at = { x: 0, y: 0, dx: 0, dy: 0 }; // where the page's top left is in the window, and how far it went since the last frame
        const drifts = new Map();
        let menus = [], menusAt = 0, foundAt = 0, resting = false; // menus open now: { el, r (corner radius) }; behind a blur
        let host = null, men = [];     // the drift with the snowmen, and them: { x (from its left), k (size), s (0 gone to 1 standing) }
        let t = 0, last = 0, raf = 0, scanning = null, nextScan = 0, scans = 0, scanEnd = 0, hurry = false, sampleQueue = [];
        let scrollAt = 0, movedAt = -1e9, firstAt = null;
        const cur = {
            x: 0, y: 0, at: -1e9, evx: 0, evy: 0, vx: 0, vy: 0, pvx: 0, pvy: 0, fx: 0, fy: 0, ox: 0, oy: 0,
            in: false, kind: 'arrow', target: null, heap: [], gift: 0,
        };

        // ── Colours ──
        function rgba(s) {
            let m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(s);
            if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
            m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(s);
            if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]];
            return null;
        }
        const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
        // Light or dark: the page's own background.
        function theme() {
            let c = null;
            for (const el of [document.body, html]) {
                const k = el && rgba(getComputedStyle(el).backgroundColor);
                if (k && k[3] > 0.5) { c = k; break; }
            }
            const now = c ? lum(c) < 0.45 : !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
            if (now !== dark || !sprites) { dark = now; makeSprites(); }
        }

        // ── Pictures drawn once: a flake, a snowflake crystal, each bulb and its glow ──
        function picture(size, draw) {
            const c = document.createElement('canvas');
            c.width = c.height = Math.ceil(size * dpr);
            const g = c.getContext('2d');
            g.scale(dpr, dpr);
            draw(g);
            return c;
        }
        const lighter = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
        function makeSprites() {
            if (!look.snow) {
                const make = (list, size, x, y) => (list || []).map(draw => picture(size, g => { g.translate(x, y); draw(g, dark); }));
                sprites = { fall: make(look.plane ? [look.plane] : look.fall?.draw, 32, 16, 16), stand: make(look.stand?.sprite && [look.stand.sprite], 40, 0, 0)[0] };
                return;
            }
            // A flake: a soft disc of radius 5 in 12 px (drawn at 2.4 × its radius). On a dark
            // page, white; on a light one, pale blue-grey, as snow looks against a bright sky (a
            // white flake would vanish there).
            const flake = picture(12, g => {
                const r = g.createRadialGradient(6, 6, 0, 6, 6, 6), c = dark ? '255, 255, 255' : '158, 180, 210';
                r.addColorStop(0, `rgba(${c}, 1)`); r.addColorStop(0.4, `rgba(${c}, 0.92)`); r.addColorStop(0.68, `rgba(${c}, 0.42)`); r.addColorStop(1, `rgba(${c}, 0)`);
                g.fillStyle = r; g.fillRect(0, 0, 12, 12);
            });
            // A snowflake: six arms with two pairs of branches, 16 px.
            const crystal = picture(16, g => {
                g.translate(8, 8);
                g.strokeStyle = dark ? 'rgba(255,255,255,0.95)' : 'rgba(104, 136, 178, 0.9)';
                g.lineWidth = 1.15; g.lineCap = 'round';
                for (let k = 0; k < 6; k++) {
                    g.beginPath();
                    g.moveTo(0, 0); g.lineTo(0, -6.6);
                    g.moveTo(0, -2.8); g.lineTo(-1.8, -4.4); g.moveTo(0, -2.8); g.lineTo(1.8, -4.4);
                    g.moveTo(0, -4.8); g.lineTo(-1.3, -6); g.moveTo(0, -4.8); g.lineTo(1.3, -6);
                    g.stroke();
                    g.rotate(TAU / 6);
                }
            });
            // A bulb, hanging from its socket at (8, 1): glass to y 15 (drawn at BULB of that).
            const bulb = BULBS.map(c => picture(16, g => {
                g.translate(8, 0);
                const glass = g.createRadialGradient(-1.2, 8.5, 0.4, 0, 9, 6.5);
                glass.addColorStop(0, '#ffffff'); glass.addColorStop(0.28, lighter(c, 0.45)); glass.addColorStop(1, c);
                g.beginPath();
                g.moveTo(-2.4, 4.6);
                g.bezierCurveTo(-4.9, 7.6, -4.3, 13, 0, 14.6);
                g.bezierCurveTo(4.3, 13, 4.9, 7.6, 2.4, 4.6);
                g.closePath();
                g.fillStyle = glass; g.fill();
                g.lineWidth = 0.6; g.strokeStyle = 'rgba(0,0,0,0.22)'; g.stroke();
                g.fillStyle = '#2a4a33';
                g.beginPath();
                if (g.roundRect) g.roundRect(-2.7, 1, 5.4, 4.2, 1); else g.rect(-2.7, 1, 5.4, 4.2);
                g.fill();
                g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-1.9, 1.6, 1.1, 3);
            }));
            const glow = BULBS.map(c => picture(40, g => {
                const r = g.createRadialGradient(20, 20, 0, 20, 20, 20);
                r.addColorStop(0, c + 'cc'); r.addColorStop(0.35, c + '55'); r.addColorStop(1, c + '00');
                g.fillStyle = r; g.fillRect(0, 0, 40, 40);
            }));
            // Lying snow is made of soft puffs, 24 px: the snow of one, the haze it lies in (on a
            // light page a pale blue, as white snow would not be seen there), and the shade under it.
            const soft = (c, ...stops) => picture(24, g => {
                const r = g.createRadialGradient(12, 12, 0, 12, 12, 12);
                stops.forEach(([at, a]) => r.addColorStop(at, `rgba(${c}, ${a})`));
                g.fillStyle = r; g.fillRect(0, 0, 24, 24);
            });
            const puff = soft('255, 255, 255', [0, 1], [0.5, 0.96], [0.78, 0.5], [1, 0]);
            const haze = dark ? soft('214, 228, 252', [0, 0.4], [0.5, 0.3], [1, 0]) : soft('164, 187, 220', [0, 1], [0.5, 0.85], [0.76, 0.38], [1, 0]);
            const shade = dark ? soft('120, 148, 192', [0, 0.5], [0.5, 0.26], [1, 0]) : soft('140, 168, 210', [0, 0.4], [0.5, 0.22], [1, 0]);
            // The snowmen, 40 px, standing on (20, 38): one with a hat, a small one with a bobble cap.
            const man = [true, false].map(hat => picture(40, g => { g.translate(20, 38); snowman(g, hat); }));
            sprites = { flake, crystal, bulb, glow, man, puff, haze, shade };
        }

        function ball(g, x, y, r) {
            const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
            s.addColorStop(0, '#ffffff'); s.addColorStop(0.65, '#f3f7fc'); s.addColorStop(1, '#c6d6e9');
            g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = s; g.fill();
            if (!dark) { g.lineWidth = 0.7; g.strokeStyle = 'rgba(120, 148, 188, 0.7)'; g.stroke(); }
        }
        // Standing on (0, 0), 32 px tall; with a hat, or (the small one) a red bobble cap.
        function snowman(g, hat) {
            const line = (w, c, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
            line(1.1, '#7a5636', -5, -12, -12, -17); line(1.1, '#7a5636', 5, -12, 12, -16);
            line(0.9, '#7a5636', -10, -15.6, -10.4, -18.6); line(0.9, '#7a5636', 10, -14.8, 12.6, -13.4);
            ball(g, 0, -7, 8); ball(g, 0, -18.5, 5.8);
            line(2.6, '#d63b3b', -4.4, -14, 0, -13, 4.4, -14); line(2.6, '#b92f2f', 2.6, -13, 3.8, -8.6);
            g.fillStyle = '#2b2f38';
            for (const [x, y, r] of [[-2, -19.8, 0.85], [2, -19.8, 0.85], [0, -9.6, 0.75], [0, -6, 0.75]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
            g.beginPath(); g.moveTo(-0.2, -18.9); g.lineTo(5, -17.6); g.lineTo(-0.2, -17.2); g.closePath(); g.fillStyle = '#f08a2c'; g.fill();
            if (hat) {
                g.fillStyle = '#2f3542'; g.fillRect(-6, -24.2, 12, 1.8); g.fillRect(-3.9, -31, 7.8, 7.4);
                g.fillStyle = '#d63b3b'; g.fillRect(-3.9, -26.2, 7.8, 1.9);
            } else {
                g.beginPath(); g.arc(0, -21.6, 5, Math.PI, 0); g.closePath(); g.fillStyle = '#d63b3b'; g.fill();
                g.beginPath(); g.arc(0, -27, 1.7, 0, TAU); g.fillStyle = '#fff'; g.fill();
                line(1.8, '#fff', -4.8, -21.4, 4.8, -21.4);
            }
        }

        // ── Flakes, and snow knocked loose ──
        // kind 0: a near flake (it lands); 1: a far one (it falls past); 2: snow knocked off (it
        // drops). from/until: where it came from, which it cannot land on again until then.
        // extra: not one of the flakes always falling (a flurry, a flake for the pointer).
        function flake(top) {
            const far = Math.random() < 0.32;
            const r = far ? rand(0.7, 1.3) : rand(1.1, 2.6);
            const p = {
                kind: far ? 1 : 0, r, x: rand(-10, W + 10), y: top ? rand(-30, -6) : rand(-10, H),
                vx: 0, vy: 0, ph: rand(0, TAU), fr: rand(0.15, 0.45), sw: rand(6, 20) * (far ? 0.6 : 1),
                a: 1, from: null, until: 0, aim: false, to: null, tx: 0, extra: false,
                crystal: !far && r > 1.9 && Math.random() < 0.14, rot: rand(0, TAU), spin: rand(-0.8, 0.8),
            };
            p.vy = 20 + r * 11; p.px = p.x; p.py = p.y;
            flakes++;
            return p;
        }
        // kind 3: what falls in the other holidays (look.fall), or rises.
        const many = () => look.snow ? clamp(Math.round(W * H / FLAKE_AREA), ...FLAKES) : look.fall ? clamp(Math.round(W * H / look.fall.area), 2, look.fall.most) : 0;
        function piece(top) {
            const f = look.fall, down = rand(...f.down);
            const p = {
                kind: 3, r: 2, i: Math.floor(Math.random() * f.draw.length), size: rand(...f.size), down,
                x: rand(-10, W + 10), y: !top ? rand(-10, H) : down > 0 ? rand(-50, -18) : H + rand(18, 50),
                vx: 0, vy: down, ph: rand(0, TAU), fr: rand(0.12, 0.3), sw: rand(...f.sway), a: top ? 0 : 1, from: null, until: 0,
                rot: f.spin > 0.5 ? rand(0, TAU) : rand(-0.3, 0.3), spin: rand(-1, 1) * f.spin, turn: rand(0, TAU),
            };
            p.px = p.x; p.py = p.y;
            flakes++;
            return p;
        }
        const drop = top => look.snow ? flake(top) : piece(top);
        function lump(x, y, vx, vy, r, from) {
            if (parts.length >= MAX_PARTS) return;
            parts.push({ kind: 2, r: clamp(r, 0.9, 2.8), x, y, px: x, py: y, vx, vy, a: 1, from, until: t + 0.5, aim: false, to: null, crystal: false });
        }
        // The wind: a slow, shifting drift sideways (px/s).
        const windAt = s => 10 * Math.sin(s / 11) + 6 * Math.sin(s / 4.7 + 1.3) + 3 * Math.sin(s / 1.9 + 0.4);

        // The top corners' radii as drawn: as CSS does, all four shrink together until each side
        // holds its two (a pill's 999px is half its height).
        function corners(r, st) {
            const px = v => { const s = String(v).split(' ')[0], f = parseFloat(s) || 0; return s.endsWith('%') ? f / 100 * r.width : f; };
            const tl = px(st.borderTopLeftRadius), tr = px(st.borderTopRightRadius), bl = px(st.borderBottomLeftRadius), br = px(st.borderBottomRightRadius);
            const f = Math.min(1, r.width / (tl + tr || 1), r.width / (bl + br || 1), r.height / (tl + bl || 1), r.height / (tr + br || 1));
            return [tl * f, tr * f];
        }

        // ── Drifts: the snow on an element's top edge, as columns COL wide ──
        // open, for each column: 1, snow lies there; 0, no room (something stands right on the
        // edge: none can); 2, covered for now (a dialog over it, scrolled out of its box: the snow
        // stays, unseen, and none lands).
        class Drift {
            constructor(el) {
                this.el = el; this.n = 0; this.w = 0; this.cw = COL; this.x = 0; this.y = 0; this.py = 0;
                this.h = new Float32Array(0); this.cap = this.h; this.open = new Uint8Array(0);
                this.a = 0; this.b = 0; // where the flat of the edge begins and ends, px from its left
                this.hidden = true; this.inView = false; this.near = false; this.held = false; this.blind = false; this.shake = 0; this.push = [0, 0];
                this.pic = null; this.look = null; this.seed = rand(0, 99); // its picture, and the snow as it was painted
                this.shut = new Uint8Array(0);  // how often in a row a column was found without room
                this.show = 0; this.k = 1; this.doubt = 0; // how much of it shows (0 to 1); how much wider its element is drawn; scans that did not want it
                this.small = false; this.seen = 0; this.sampled = -1e9; this.probed = -1e9; this.probeY = NaN; this.checked = -1e9;
            }
            // The columns, and how deep each can get: nothing over a rounded corner (the snow
            // keeps off the curve), full depth on the flat, easing off at each end over about
            // twice its depth, so a drift ends in a soft slope and not a cut.
            shape(r, style) {
                const n = Math.max(2, Math.round(r.width / COL)), cw = r.width / n;
                const old = this.h, oldN = this.n;
                const [rl, rr] = corners(r, style);
                if (host === this) host = null; // another width: the snowmen find their place again
                const a = rl + 1.5, b = r.width - rr - 1.5, flat = b - a;
                const deep = clamp(2.5 + flat / 50, 3.5, r.height < 34 ? 5 : 9), end = Math.min(Math.max(deep * 2.4, 8), flat / 2);
                this.n = n; this.cw = cw; this.w = r.width; this.a = a; this.b = b;
                this.small = r.width <= SMALL[0] && r.height <= SMALL[1];
                this.h = new Float32Array(n); this.cap = new Float32Array(n);
                if (this.open.length !== n) { this.open = new Uint8Array(n).fill(1); this.shut = new Uint8Array(n); }
                for (let i = 0; i < n; i++) {
                    const x = (i + 0.5) * cw, u = Math.min(x - a, b - x) / end;
                    this.cap[i] = flat < 14 || u <= 0 ? 0 : u >= 1 ? deep : deep * Math.pow(Math.sin(u * Math.PI / 2), 1.3);
                    if (oldN) this.h[i] = Math.min(this.cap[i], old[Math.min(oldN - 1, Math.floor(i * oldN / n))]);
                }
            }
            // Its picture is painted again only when its snow, its size, the page's colours or a menu
            // over it have changed: shading is then nearly free, however many frames it is shown for.
            picture() {
                const { h, open, n, look } = this;
                const cuts = over(this.x - PAD * this.k, this.y - OVER, (this.w + 2 * PAD) * this.k, OVER + UNDER), key = String(cuts);
                let same = look && look.n === n && look.w === this.w && look.sprites === sprites && look.key === key;
                for (let i = 0; same && i < n; i++) same = Math.abs(h[i] - look.h[i]) < 0.02 && open[i] === look.open[i];
                if (same) return look.bare ? null : this.pic;
                this.look = { n, w: this.w, sprites, key, h: h.slice(), open: open.slice(), bare: !h.some((v, i) => v >= 0.2 && open[i] !== 2) };
                if (this.look.bare) return null;
                this.pic ||= document.createElement('canvas');
                paintDrift(this, cuts);
                return this.pic;
            }
            // How deep column i can be now.
            room(i) { return this.open[i] ? this.cap[i] : 0; }
            // A covering, as if it had been snowing for a while.
            dust(amount) {
                let k = rand(0.8, 1.2);
                for (let i = 0; i < this.n; i++) {
                    k = clamp(k + rand(-0.09, 0.09), 0.55, 1.4);
                    this.h[i] = Math.max(this.h[i], this.room(i) * amount * k);
                }
                this.relax(0, this.n - 1);
            }
            get snow() { let s = 0; for (let i = 0; i < this.n; i++) s += this.h[i]; return s * this.cw; }
            // Snow does not stand steeper than about 40°: what is over that slides to the lower side.
            relax(i0, i1) {
                const h = this.h, step = 0.85 * this.cw;
                i0 = Math.max(0, i0); i1 = Math.min(this.n - 2, i1);
                for (let pass = 0; pass < 2; pass++) for (let i = i0; i <= i1; i++) {
                    const d = h[i] - h[i + 1];
                    if (Math.abs(d) <= step) continue;
                    const hi = d > 0 ? i : i + 1, lo = d > 0 ? i + 1 : i;
                    const move = Math.min((Math.abs(d) - step) / 2, Math.max(0, this.room(lo) - h[lo]));
                    h[hi] -= move; h[lo] += move;
                }
            }
            // A flake (area px²) lands at x: a small mound, or (wide, a flurry's) a thin layer over
            // some 40 px, so that a flurry lays a covering down and not a row of spikes.
            add(x, area, wide = false) {
                const i = clamp(Math.floor((x - this.x) / this.cw), 0, this.n - 1);
                const spread = wide ? SPREAD_WIDE : SPREAD, half = spread.length >> 1;
                for (let k = -half; k <= half; k++) {
                    const j = i + k;
                    if (j < 0 || j >= this.n) continue;
                    this.h[j] = Math.min(this.room(j), this.h[j] + area * spread[k + half] / this.cw);
                }
                this.relax(i - half - 2, i + half + 2);
            }
            // The snow of columns i0..i1 comes off in lumps, pushed by (vx, vy); out > 0 throws them
            // outward from the middle too (a shake).
            loosen(i0, i1, vx, vy, out = 0) {
                i0 = Math.max(0, i0); i1 = Math.min(this.n - 1, i1);
                let area = 0;
                for (let i = i0; i <= i1; i++) if (this.open[i] === 1) area += this.h[i] * this.cw;
                const count = Math.min(30, Math.round(area / 12)), each = area / Math.max(1, count), mid = this.x + this.w / 2;
                for (let k = 0, tries = 0; k < count && tries < count * 4; tries++) {
                    const i = Math.min(i1, Math.floor(rand(i0, i1 + 1)));
                    if (this.open[i] !== 1 || this.h[i] < 0.25) continue;
                    k++;
                    const x = this.x + (i + 0.5) * this.cw + rand(-1, 1), y = this.y - rand(0.2, 1) * Math.max(1, this.h[i]);
                    const side = clamp((x - mid) / (this.w / 2 || 1), -1, 1);
                    lump(x, y, vx * rand(0.25, 0.7) + side * out * rand(25, 70) + rand(-18, 18), vy * 0.3 - rand(25, 95) * (out ? 1.3 : 1),
                        Math.sqrt(each / Math.PI) * rand(0.8, 1.2), this);
                }
                for (let i = i0; i <= i1; i++) this.h[i] = 0;
            }
            // A shake: it jiggles for a moment, then all of it comes off.
            shakeOff(vx, vy) {
                if (this.shake > 0 || this.snow < 4) return;
                this.shake = 0.13; this.push = [vx, vy];
            }
            // Its element hidden (closed, collapsed, gone): the snow bursts off it, all at once,
            // in small pieces flung up and out, which then fall.
            burst() {
                if (!still && this.inView && !this.hidden) {
                    let area = 0;
                    for (let i = 0; i < this.n; i++) if (this.open[i] === 1) area += this.h[i] * this.cw;
                    const count = Math.min(26, Math.round(area / 10)), each = area / Math.max(1, count), mid = this.x + this.w / 2;
                    for (let k = 0, tries = 0; k < count && tries < count * 4; tries++) {
                        const i = Math.floor(Math.random() * this.n);
                        if (this.open[i] !== 1 || this.h[i] < 0.3) continue;
                        k++;
                        const x = this.x + (i + 0.5) * this.cw, y = this.y - rand(0, 1) * this.h[i];
                        const side = clamp((x - mid) / (this.w / 2 || 1), -1, 1);
                        lump(x, y, side * rand(40, 150) + rand(-45, 45), -rand(70, 230), Math.sqrt(each / Math.PI) * rand(0.7, 1.2), this);
                    }
                }
                this.h.fill(0);
            }
        }

        // A drift whose element went (taken out, or display: none). A page that draws a list again
        // puts a new element in the same place, which takes the snow over; if none has by the time
        // the page has been looked through again, it bursts.
        function bury(d) {
            drifts.delete(d.el);
            if (d.snow > 2) { grave.push({ d, scan: scans }); nextScan = 0; }
        }
        // One that is not wanted any more: it goes softly, where it is.
        function melt(d) {
            drifts.delete(d.el);
            if (d.inView && d.show > 0) melting.push(d);
        }
        function adopt(d, r) {
            const g = grave.find(({ d: o }) => o.n === d.n && Math.abs(o.x - r.left) < 3 && Math.abs(o.y - r.top) < 3 && Math.abs(o.w - r.width) < 3);
            if (!g) return false;
            for (let i = 0; i < d.n; i++) d.h[i] = Math.min(g.d.h[i], d.room(i));
            d.show = g.d.show;
            grave.splice(grave.indexOf(g), 1);
            return true;
        }
        // A new drift. Snowed on already, if it was there all along: the page has just opened, it
        // was scrolled to, or it is out of sight. If it has just appeared (a dialog, a module
        // opened), it starts bare and a flurry falls on it.
        function begin(d, r) {
            if (!look.snow) return;
            if (firstAt === null) firstAt = t;
            const seen = r.top >= 0 && r.top < H;
            if (still || !seen || document.readyState !== 'complete' || t - firstAt < SETTLE || t - movedAt < 1) {
                d.dust(rand(0.22, 0.4) * (still ? 2 : 1));
            } else flurry(d);
        }
        // A flurry: flakes close over its top, falling a little faster than the rest, landing one
        // after another over a second or so (and then the snow keeps building, as anywhere).
        function flurry(d) {
            const n = clamp(Math.round((d.b - d.a) / 14), 4, 30);
            for (let k = 0; k < n && parts.length < MAX_PARTS; k++) {
                const r = rand(1.5, 2.5), tx = rand(d.a + 3, d.b - 3), x = d.x + tx, y = d.y - rand(16, 50) - k * rand(3, 6);
                parts.push({ kind: 0, extra: true, to: d, tx, r, x, y, px: x, py: y, vx: 0, vy: rand(55, 85), ph: 0, fr: 0, sw: 0,
                    a: 0.2, from: null, until: 0, aim: false, crystal: false, rot: 0, spin: 0 });
            }
        }

        // ── Where snow settles ──
        // Now and then (a little each frame) the page is looked through for wide boxes whose top edge
        // is in or near the window, and a few of them are chosen (finishScan). Then each new one's edge is tried point by point: the element must
        // be what is seen there, and above it must be only what it sits in (not text, not another
        // box). The page changing (a click opening something, a transition ending) brings the next
        // look sooner.
        const SKIP = new Set(['script', 'style', 'link', 'meta', 'br', 'wbr', 'i', 'b', 'em', 'strong', 'small', 'option',
            'optgroup', 'template', 'noscript', 'source', 'track', 'audio', 'title', 'head', 'body', 'html', 'canvas', 'label', 'p']);
        const FIELD = new Set(['input', 'select', 'textarea', 'button']); // none on these: they would be all snow
        const MEDIA = new Set(['select', 'textarea', 'img', 'video', 'iframe']); // boxes whatever their style
        const NOT_FIELD = new Set(['hidden', 'checkbox', 'radio', 'range', 'color', 'file', 'image']);
        function soon() { hurry = true; menusAt = Math.min(menusAt, foundAt + 50); nextScan = Math.min(nextScan, Math.max(performance.now() + 120, scanEnd + 350)); }
        function startScan() {
            scans++; hurry = false;
            scanning = { id: scans, list: document.body ? document.body.querySelectorAll('*') : [], i: 0, found: [], gone: [],
                back: new Map(), cov: new Map(), chain: new Map(), spent: 0 };
        }
        function scanStep(end) {
            const s = scanning, from = performance.now();
            while (s.i < s.list.length) {
                if ((s.i & 15) === 0 && performance.now() > end) { s.spent += performance.now() - from; return; }
                const c = candidate(s.list[s.i++], s);
                if (c) s.found.push(c);
            }
            s.spent += performance.now() - from;
            finishScan(s);
            scanning = null;
            // Every 1.2 s, or less often on a page that takes long to look through; at once while
            // a drift waits to be taken over (or burst), and soon if the page changed meanwhile.
            scanEnd = performance.now();
            nextScan = scanEnd + (grave.length ? 0 : hurry ? 350 : Math.max(1200, s.spent * 25));
        }
        // An element whose top edge is in or near the window and that snow can settle on, or
        // null. One with snow already that no longer can goes on the scan's gone list.
        function candidate(el, s) {
            const tag = el.localName;
            if (SKIP.has(tag) || FIELD.has(tag) || el instanceof SVGElement) return null;
            const r = el.getBoundingClientRect();
            if (r.top < -AHEAD / 2 || r.top > H + AHEAD || r.right < 0 || r.left > W) return null;
            const had = drifts.has(el), st = judge(el, tag, r, s, had);
            if (typeof st === 'string') { if (had) s.gone.push({ el, hidden: st === 'hidden' }); return null; }
            return { el, r, st };
        }
        // Its computed style if snow can settle on el, or why not: 'hidden' or 'no'.
        function judge(el, tag, r, s, had) {
            if (r.width < 36 || r.height < 18 || r.width > W * 0.96) return 'no';
            const small = r.width <= SMALL[0] && r.height <= SMALL[1];
            // Not a new one under the pointer: it may only have a box while hovered.
            if (!had && small && el.matches(':hover')) return 'no';
            if (el.closest(NO_SNOW) || el.closest(MENUS)) return 'no';
            const st = getComputedStyle(el);
            if (!shown(el, st, r, had ? 0.75 : 0.9, s.chain)) return 'hidden';
            if (chain(el, s.chain).over) return 'no';
            if (!MEDIA.has(tag) && !isBox(el, st, s)) return 'no';
            const [rl, rr] = corners(r, st);
            if (r.width - rl - rr < FLAT * (had ? 0.8 : 1) || covered(el, s)) return 'no';
            return st;
        }
        // Whether el can be seen at all: not hidden, not (with what it is in) see-through, and its
        // top edge not cut off by a box that clips what overflows it (a collapsed panel). Out of
        // the view of a box that scrolls is not hidden: it comes back.
        function shown(el, st, r, need, memo) {
            if (st.visibility !== 'visible') return false;
            const c = chain(el, memo);
            if (c.alpha < need) return false;
            for (const { e, x, y } of c.clips) {
                if (e === el) continue;
                const a = e.getBoundingClientRect();
                if (y && (r.top < a.top - 1 || r.top > a.bottom - 2)) return false;
                if (x && (r.right < a.left + 4 || r.left > a.right - 4)) return false;
            }
            return true;
        }
        // An element's opacity with all it is in, the boxes round it that clip (a fixed one escapes
        // those further out), whether it is in a fixed one (held: it stays while the page scrolls), and
        // whether it is in something that opens over the page: on these
        // websites that is fixed and at z-index 1000 or more (a side menu at 1000 is not; what is
        // there and covers the window, a dialog's backdrop, is).
        const TOP = { alpha: 1, clips: [], held: false, over: false };
        function chain(e, memo) {
            if (!e || e === document.body || e === html) return TOP;
            let c = memo?.get(e);
            if (c) return c;
            const st = getComputedStyle(e), up = chain(e.parentElement, memo);
            const x = st.overflowX === 'hidden' || st.overflowX === 'clip', y = st.overflowY === 'hidden' || st.overflowY === 'clip';
            const clips = st.position === 'fixed' ? [] : up.clips;
            const over = up.over || (st.position === 'fixed' && (+st.zIndex > 1000 || (+st.zIndex === 1000 && covers(e))));
            c = { alpha: up.alpha * +st.opacity, clips: x || y ? [...clips, { e, x, y }] : clips, held: up.held || st.position === 'fixed', over };
            memo?.set(e, c);
            return c;
        }
        const covers = e => { const r = e.getBoundingClientRect(); return r.width >= W * 0.97 && r.height >= H * 0.97; };
        // The menus open now, and whether a dialog blurs the page. Looked at when the page changes,
        // and a few times a second.
        function findMenus() {
            menus = [];
            for (const el of document.querySelectorAll(MENUS + ', [role="group"]')) {
                if (el.hidden || el === canvas) continue;
                const st = getComputedStyle(el);
                if ((st.position !== 'fixed' && st.position !== 'absolute') || st.display === 'none' || st.visibility !== 'visible') continue;
                menus.push({ el, r: parseFloat(st.borderTopLeftRadius) || 0 });
            }
            resting = false;
            for (let e = document.elementFromPoint(3, H / 2); e && e !== html && !resting; e = e.parentElement) {
                const blurs = part => { const f = getComputedStyle(e, part).backdropFilter; return !!f && /blur\((?!0)/.test(f); };
                resting = (e.localName === 'dialog' && blurs('::backdrop')) || (getComputedStyle(e).position === 'fixed' && covers(e) && (blurs() || blurs('::before')));
            }
        }
        // A box you can see: a shadow, a border along the top, a picture or gradient, or a
        // background that differs from what is behind it.
        function isBox(el, st, s) {
            if (st.boxShadow !== 'none' || st.backgroundImage !== 'none') return true;
            if (parseFloat(st.borderTopWidth) >= 1 && st.borderTopStyle !== 'none' && (rgba(st.borderTopColor)?.[3] ?? 0) > 0.2) return true;
            const bg = rgba(st.backgroundColor);
            if (!bg || bg[3] < 0.25) return false;
            const under = backdrop(el.parentElement, s);
            return Math.abs(lum(bg) - lum(under)) > 0.012 || [0, 1, 2].some(k => Math.abs(bg[k] - under[k]) > 12);
        }
        // The colour behind an element: the nearest background, going out.
        function backdrop(el, s) {
            const path = [];
            let found = null;
            for (let e = el; e; e = e.parentElement) {
                if (s.back.has(e)) { found = s.back.get(e); break; }
                path.push(e);
                const c = rgba(getComputedStyle(e).backgroundColor);
                if (c && c[3] > 0.5) { found = c; break; }
            }
            found = found || (dark ? [0, 0, 0, 1] : [255, 255, 255, 1]);
            for (const e of path) s.back.set(e, found);
            return found;
        }
        // Inside a card (a box of its own, not the page), an element lies flat on it, under the
        // card's snow. (Remembered for each element on the way out: whether it is in a card.)
        function covered(el, s) {
            const path = [];
            let res = false;
            for (let e = el.parentElement; e && e !== document.body && e !== html; e = e.parentElement) {
                if (s.cov.has(e)) { res = s.cov.get(e); break; }
                path.push(e);
                if (card(e, s)) { res = true; break; }
            }
            for (const e of path) s.cov.set(e, res);
            return res;
        }
        function card(e, s) {
            const r = e.getBoundingClientRect();
            if (r.width < 36 || r.height < 18 || r.width > W * 0.96) return false;
            const st = getComputedStyle(e);
            return st.visibility === 'visible' && isBox(e, st, s);
        }
        // The highest first, as snow has it, and none in the shelter of another: what has snow already
        // comes before all that, so that the choice stays the same while the page is scrolled.
        const sheltered = (y, x, w, others) => {
            let near = 0;
            for (const o of others) {
                const off = Math.abs(o.y - y);
                if (off < H / 2) near++;
                if (off < APART && Math.min(o.x + o.w, x + w) - Math.max(o.x, x) > 0.3 * Math.min(o.w, w)) return true;
            }
            return near >= TOGETHER;
        };
        function finishScan(s) {
            // Hidden: the snow bursts. No longer anything to lie on (it lost its box), twice in a row: it
            // melts away.
            for (const { el, hidden } of s.gone) {
                const d = drifts.get(el);
                if (!d) continue;
                if (hidden) { d.burst(); drifts.delete(el); }
                else if (++d.doubt > 1) melt(d);
            }
            // The page may have moved under it: two that now lie one over the other.
            const kept = [];
            for (const d of [...drifts.values()].sort((a, b) => a.y - b.y)) {
                if (d.doubt || !sheltered(d.y, d.x, d.w, kept)) kept.push(d);
                else melt(d);
            }
            s.found.sort((a, b) => a.r.top - b.r.top);
            for (const c of s.found) {
                let d = drifts.get(c.el);
                if (!d) {
                    if (sheltered(c.r.top, c.r.left, c.r.width, kept)) continue;
                    d = new Drift(c.el);
                    d.shape(c.r, c.st);
                    d.x = c.r.left; d.y = d.py = c.r.top; d.held = chain(c.el, s.chain).held;
                    drifts.set(c.el, d);
                    kept.push(d);
                    sample(d, c.r);
                    if (!adopt(d, c.r)) begin(d, c.r);
                } else if (Math.abs(c.r.width - d.w) > 0.5 && !c.el.matches(':hover')) d.shape(c.r, c.st);
                d.seen = t; d.doubt = 0;
            }
            // Gone before this look began, and nothing took the snow over: it bursts.
            grave = grave.filter(g => { if (g.scan >= s.id) return true; g.d.burst(); return false; });
            // Too many: the ones longest out of the window go.
            if (drifts.size > MAX_DRIFTS) [...drifts.values()].filter(d => !d.inView).sort((a, b) => a.seen - b.seen)
                .slice(0, drifts.size - MAX_DRIFTS).forEach(d => drifts.delete(d.el));
            lit = [...document.querySelectorAll('[data-holiday-decor]')].map(el => {
                const st = getComputedStyle(el), r = el.getBoundingClientRect();
                const [rl, rr] = corners(r, st);
                // Round: a circle, its corners half its width and height.
                const round = r.width > 0 && rl >= Math.min(r.width, r.height) * 0.45 && Math.abs(r.width - r.height) < r.width * 0.1;
                const how = el.dataset.holidayDecor, had = lit.find(L => L.el === el);
                return Object.assign(had || { el, pic: document.createElement('canvas'), x: r.left, y: r.top, held: chain(el, s.chain).held, seen: true },
                    { ring: how === 'ring' || (how !== 'roof' && round), rl, rr, probed: -1e9 });
            });
            placeMen();
        }
        // Where the snowmen stand: they stay in their drift while it can be seen, and otherwise go
        // to another, where nothing of the page is right above the edge.
        // Whether nothing of the page is right above d's edge at x, as far up as what stands there is tall.
        const bare = (d, x, tall) => (tall ? Array.from({ length: Math.floor((tall - 3) / 6) }, (_, k) => 5 + 6 * k) : [12, 27]).every(up => {
            const px = d.x + x, py = d.y - up, on = document.elementFromPoint(px, py);
            return !on || on.contains(d.el) || !solid(on, px, py);
        });
        function placeMen() {
            if (!look.snow && !look.stand) return look.peek && hideEggs();
            if (host && drifts.get(host.el) === host && host.inView && !host.hidden) return look.peek && hideEggs();
            host = null; men = [];
            const flat = d => d.b - d.a, marked = d => +d.el.matches('[data-holiday-decor]');
            const able = [...drifts.values()].filter(d => d.y > 34 && d.y < H && !d.hidden && flat(d) >= 85)
                .sort((p, q) => marked(q) - marked(p) || flat(q) - flat(p));
            for (const d of able) {
                const half = look.stand ? look.stand.w / 2 : 0;
                if (flat(d) < 2 * half) continue;
                const free = x => (half ? x - half >= d.a && x + half <= d.b : true) && [0, -half * 0.7, half * 0.7].every(k => bare(d, x + k, look.stand?.h));
                const x = (look.snow ? [0.84, 0.72, 0.16, 0.3] : [0.86, 0.78, 0.68, 0.14, 0.3, 0.5]).map(k => d.a + flat(d) * k).find(free);
                if (x === undefined) continue;
                host = d; men = [{ x, k: 1, s: 0, age: 0, turn: 0, gust: 0 }];
                if (look.snow && flat(d) > 600) men.push({ x: x - 27, k: 0.72, s: 0 });
                return;
            }
        }
        // What is at (x, y) on el's top edge: 1, the edge (snow can lie); 0, something standing
        // right on it; 2, something over it for now (a dialog, a menu; scrolled out of its box);
        // -1, out of the window (not known).
        function clear(el, x, y) {
            if (y < 0 || y >= H) return -1;
            if (x < 0 || x >= W) return 1;
            const on = document.elementFromPoint(x, y + 1.5);
            if (!on || !(on === el || el.contains(on))) return 2;
            if (y < 7) return 1;
            const above = document.elementFromPoint(x, y - 6);
            return !above || above.contains(el) || !solid(above, x, y - 6) ? 1 : 0;
        }
        // Whether anything of e can be seen at (x, y), e being what is there: its box, or its own
        // text. (Not a wrapper you cannot see, such as a row of tabs reaching down past them.)
        const range = document.createRange();
        function solid(e, x, y) {
            if (e instanceof SVGElement || MEDIA.has(e.localName) || /^(input|canvas)$/.test(e.localName)) return true;
            if (isBox(e, getComputedStyle(e), { back: new Map() })) return true;
            for (const n of e.childNodes) {
                if (n.nodeType !== 3 || !n.data.trim()) continue;
                range.selectNodeContents(n);
                for (const q of range.getClientRects()) if (x > q.left - 3 && x < q.right + 3 && y > q.top - 3 && y < q.bottom + 3) return true;
            }
            return false;
        }
        // Every column's state, tried every 15 px or so. Where there is no room twice in a row (a word
        // passing by is not yet that), the snow melts (track).
        function sample(d, r = d.el.getBoundingClientRect()) {
            const step = Math.max(1, Math.round(15 / d.cw));
            d.blind = false;
            for (let i = 0; i < d.n; i += step) {
                let k = Math.min(d.n - 1, i + (step >> 1));
                // At an end, where snow can lie (its middle may be over the rounded corner).
                if (!(d.cap[k] > 0)) for (let j = i; j < Math.min(d.n, i + step); j++) if (d.cap[j] > d.cap[k]) k = j;
                let v = d.cap[k] > 0 ? clear(d.el, r.left + (k + 0.5) * d.cw, r.top) : 1;
                if (v < 0) { v = 1; d.blind = true; }
                for (let j = i; j < Math.min(d.n, i + step); j++) {
                    d.shut[j] = v ? 0 : d.shut[j] + 1;
                    if (v || d.shut[j] > 1 || d.sampled < 0) d.open[j] = v;
                }
            }
            d.sampled = t;
            probe(d);
        }
        // Quick: is any of three places on the drift still to be seen (a dialog may have opened over it,
        // or closed)? If that changed, its columns are tried again.
        function probe(d) {
            let a = -1, b = -1;
            for (let i = 0; i < d.n; i++) if (d.open[i] && d.cap[i] > 0) { if (a < 0) a = i; b = i; }
            d.probed = t; d.probeY = d.y;
            if (a < 0) { d.hidden = true; return; }
            const y = d.y + 1.5, at = [0.5, 0.2, 0.8].map(k => Math.round(a + (b - a) * k)).filter(i => { const x = d.x + (i + 0.5) * d.cw; return x >= 0 && x < W; });
            if (!at.length || y < 0 || y >= H) { d.hidden = false; return; }
            const was = d.hidden;
            const seen = at.find(i => { const on = document.elementFromPoint(d.x + (i + 0.5) * d.cw, y); return on && (on === d.el || d.el.contains(on)); });
            d.hidden = seen === undefined;
            if (!d.hidden && (was || d.open[seen] === 2) && t - d.sampled > 0.2 && !sampleQueue.includes(d)) sampleQueue.push(d);
        }

        // Where the page is in the window now. True if it has moved since this was last asked.
        function origin() {
            const o = page.getBoundingClientRect();
            at.dx = o.left - at.x; at.dy = o.top - at.y; at.x = o.left; at.y = o.top;
            return at.dx !== 0 || at.dy !== 0;
        }
        // Whether what o (a drift, lights) lies on goes along as the page scrolls, or stays where it is
        // in the window (held: a fixed bar, or a sticky one that has stuck): seen by how it moved, r being where it is now.
        function ride(o, r) {
            if (Math.abs(at.dy) > 0.5) {
                const by = r.top - o.y;
                if (Math.abs(by - at.dy) < 0.5) o.held = false; else if (Math.abs(by) < 0.5) o.held = true;
            }
            o.x = r.left; o.y = r.top;
        }
        // Where the snow of an element that is going is: that moves with it, or with the page once it has gone.
        function drag(d) {
            if (d.el.isConnected) { const r = d.el.getBoundingClientRect(); if (r.width) { d.x = r.left; d.y = r.top; return; } }
            if (!d.held) { d.x += at.dx; d.y += at.dy; }
        }
        // Each frame: where every drift is now, whether its element is still to be seen, and
        // which drifts are in the window (view), or in it or close to it (near).
        function track(end, dt) {
            view = []; near = [];
            origin();
            for (const { d } of grave) drag(d);
            for (const d of melting) drag(d);
            let probes = 0;
            const memo = new Map();
            for (const d of drifts.values()) {
                if (!d.el.isConnected) { bury(d); continue; }
                const r = d.el.getBoundingClientRect();
                if (!r.width || !r.height) { bury(d); continue; }
                d.py = d.y; ride(d, r);
                // A little wider or narrower (it grows under the pointer): its picture goes along.
                if (Math.abs(r.width - d.w) > Math.max(1, d.w * 0.06)) d.shape(r, getComputedStyle(d.el));
                d.k = r.width / d.w;
                d.inView = r.top > -12 && r.top < H + 12 && r.right > 0 && r.left < W;
                d.near = r.top > -AHEAD / 2 && r.top < H + AHEAD && r.right > 0 && r.left < W;
                // Hidden (closed, collapsed, fading out): the snow bursts off. Looked at often
                // while in the window, seldom while out of it.
                if (t >= d.checked + (d.inView ? 0.12 : 0.8)) {
                    d.checked = t;
                    if (!shown(d.el, getComputedStyle(d.el), r, 0.75, memo)) { d.burst(); drifts.delete(d.el); continue; }
                }
                // It comes and goes softly (what is scrolled to is there already), and where it has
                // no room any more it melts.
                d.show = clamp(d.show + (d.hidden || !d.near ? -dt / 0.16 : d.inView ? dt / 0.5 : 1));
                for (let i = 0; i < d.n; i++) if (!d.open[i] && d.h[i]) d.h[i] = d.h[i] < 0.2 ? 0 : d.h[i] * (1 - Math.min(1, dt * 3));
                if (d.near) near.push(d);
                if (!d.inView) continue;
                // Come into the window with columns not yet tried: try them now.
                if (d.blind && r.top >= 0 && r.top < H && !sampleQueue.includes(d)) { d.blind = false; sampleQueue.push(d); }
                // Moved (a scroll), or not looked at for a while: look again.
                if ((Math.abs(d.y - d.probeY) > 0.5 || t - d.probed > 0.3) && probes < 14) { probe(d); probes++; }
                if (t - d.sampled > 3 && !sampleQueue.includes(d)) sampleQueue.push(d);
                view.push(d);
            }
            while (sampleQueue.length && performance.now() < end) {
                const d = sampleQueue.shift();
                if (drifts.get(d.el) === d && d.inView) sample(d);
            }
        }

        // ── The pointer ──
        function cursorKind(el) {
            if (!(el instanceof Element)) return 'arrow';
            const c = getComputedStyle(el).cursor;
            if (c === 'pointer') return 'hand';
            if (c === 'text' || c === 'vertical-text') return 'text';
            if (c === 'none') return 'none';
            if (c === 'auto') {
                if (el.isContentEditable || el.localName === 'textarea' || (el.localName === 'input' && !NOT_FIELD.has(el.type))) return 'text';
                return el.closest('a[href]') ? 'hand' : 'arrow';
            }
            return c === 'default' ? 'arrow' : 'other';
        }
        function onMove(e) {
            if (e.pointerType === 'touch') return;
            const dt = (e.timeStamp - cur.at) / 1000;
            if (dt > 0 && dt < 0.1) {
                const k = Math.min(1, dt / 0.03);
                cur.evx += ((e.clientX - cur.x) / dt - cur.evx) * k;
                cur.evy += ((e.clientY - cur.y) / dt - cur.evy) * k;
            } else { cur.evx = cur.evy = 0; }
            if (!cur.in) { cur.fx = cur.ox = e.clientX; cur.fy = cur.oy = e.clientY; }
            cur.x = e.clientX; cur.y = e.clientY; cur.at = e.timeStamp; cur.in = true;
            if (e.target !== cur.target) {
                cur.target = e.target;
                const kind = cursorKind(e.target);
                // A new shape (a hand over a link): what was on the old one falls off.
                if (kind !== cur.kind) { dropHeap(0.4); cur.kind = kind; }
            }
        }
        function onLeave(e) { if (!e.relatedTarget) { dropHeap(1); cur.in = false; cur.target = null; } }
        // A press shakes the drift off what was pressed (the innermost one it is in).
        function onPress(e) {
            if (still) return;
            let best = null;
            for (const d of view) if (!d.hidden && d.el.contains(e.target) && (!best || best.el.contains(d.el))) best = d;
            best?.shakeOff(0, 0);
        }

        // The highest place a flake of radius r can rest at x on the pointer (on its edge, or on
        // snow already there, if it would not roll off), from the hot spot; Infinity: nowhere.
        function restOn(list, x, r) {
            const s = SUPPORT[cur.kind] || SUPPORT.other;
            let y = x >= s.a && x <= s.b ? s.y(x) - r : Infinity;
            for (const q of list) {
                const d = Math.abs(q.dx - x), rr = q.r + r;
                if (d < 0.8 * rr) y = Math.min(y, q.dy - Math.sqrt(rr * rr - d * d));
            }
            return y;
        }
        function release(q, vx, vy) {
            lump(cur.x + q.dx, cur.y + q.dy, vx * rand(0.8, 1.05) + rand(-22, 22), vy * rand(0.8, 1.05) - rand(10, 45), q.r, cur);
        }
        function dropHeap(k) {
            for (const q of cur.heap) release(q, cur.vx * k, cur.vy * k);
            cur.heap = [];
        }
        // Snow that lay on snow that went falls too.
        function resettle() {
            const keep = [];
            for (const q of cur.heap.filter(q => !q.off).sort((a, b) => b.dy - a.dy)) {
                const rest = restOn(keep, q.dx, q.r);
                if (rest !== Infinity && Math.abs(rest - q.dy) < 1.5) keep.push(q); else q.off = true;
            }
            for (const q of cur.heap) if (q.off) release(q, cur.pvx, cur.pvy);
            cur.heap = keep;
        }
        function pointer(dt, now) {
            const c = cur;
            c.ox = c.fx; c.oy = c.fy; c.fx = c.x; c.fy = c.y;
            // Its velocity (none once it stops sending moves), smoothed over about 40 ms, and how
            // sharply that changed.
            const live = now - c.at < 45, k = Math.min(1, dt / 0.04);
            c.pvx = c.vx; c.pvy = c.vy;
            c.vx += ((live ? c.evx : 0) - c.vx) * k;
            c.vy += ((live ? c.evy : 0) - c.vy) * k;
            const acc = Math.hypot(c.vx - c.pvx, c.vy - c.pvy) / dt, speed = Math.hypot(c.vx, c.vy);
            if (!c.in) return;
            // A jerk throws the heap off (the top first: it holds on less), and so does a fast
            // rush of air.
            if (c.heap.length && (acc > GRIP * 0.55 || speed > 2600)) {
                let lost = false;
                for (const q of c.heap) {
                    const grip = GRIP * (1 - 0.4 * clamp(-q.dy / 14));
                    if (acc > grip * rand(0.85, 1.4) || (speed > 2600 && Math.random() < 0.12)) { q.off = true; lost = true; }
                }
                if (lost) resettle();
            }
            const moved = c.fx !== c.ox || c.fy !== c.oy;
            if (!moved) return;
            // Its breath: flakes close by are pushed aside.
            if (speed > 150) for (const p of parts) {
                if (p.kind === 1) continue;
                const dx = p.x - c.fx, dy = p.y - c.fy, d2 = dx * dx + dy * dy;
                if (d2 < 2600) { const f = (1 - Math.sqrt(d2) / 51) * dt * 5; p.vx += c.vx * f * 0.45; p.vy += c.vy * f * 0.25; }
            }
            // Over a button: its snow shakes off. Through a drift: what it touches comes off.
            for (const d of view) {
                if (d.hidden || d.shake > 0) continue;
                if (d.small && c.target && d.el.contains(c.target)) { d.shakeOff(c.vx, c.vy); continue; }
                brush(d, c.ox, c.oy, c.fx, c.fy);
            }
        }
        // The arrow's body, from its tip down and to the right (about 12 by 18), moved from
        // (x0, y0) to (x1, y1): the drift's columns it went through lose their snow.
        function brush(d, x0, y0, x1, y1) {
            if (Math.max(y0, y1) + 18 < d.y - 9 || Math.min(y0, y1) - 2 > d.y + 2) return;
            if (Math.max(x0, x1) + 12 < d.x || Math.min(x0, x1) - 3 > d.x + d.w) return;
            const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5));
            let lo = Infinity, hi = -1;
            for (let s = 0; s <= steps; s++) {
                const px = x0 + (x1 - x0) * s / steps, py = y0 + (y1 - y0) * s / steps;
                const a = Math.max(0, Math.floor((px - 3 - d.x) / d.cw)), b = Math.min(d.n - 1, Math.floor((px + 12 - d.x) / d.cw));
                for (let i = a; i <= b; i++) {
                    if (d.open[i] !== 1 || d.h[i] < 0.25) continue;
                    const top = d.y - d.h[i], ox = d.x + (i + 0.5) * d.cw - px;
                    if (py + Math.max(0, ox) * 0.92 - 2 <= d.y && py + 18 >= top) { lo = Math.min(lo, i); hi = Math.max(hi, i); }
                }
            }
            if (hi >= 0) d.loosen(lo, hi, cur.vx, cur.vy);
        }

        // ── Falling ──
        function fall(dt) {
            const wind = windAt(t), target = many();
            // Now and then a flake comes down where the pointer is, so its heap grows.
            if (look.snow && cur.in && cur.kind !== 'none' && t > cur.gift && cur.heap.length < HEAP_MAX - 4 && cur.fy > 50 && parts.length < MAX_PARTS) {
                const p = flake(true);
                flakes--;
                p.kind = 0; p.r = rand(1.5, 2.4); p.crystal = false; p.aim = true; p.extra = true; p.a = 0;
                p.x = p.px = cur.fx + rand(-50, 50); p.y = p.py = Math.max(-8, cur.fy - rand(140, 260));
                parts.push(p);
                cur.gift = t + rand(1.3, 2.6);
            }
            for (let n = parts.length - 1; n >= 0; n--) {
                const p = parts[n];
                p.px = p.x; p.py = p.y;
                if (p.kind === 2) {
                    p.vy = Math.min(p.vy + 900 * dt, 200 + 18 * p.r);
                    p.vx += (wind * 0.3 - p.vx) * Math.min(1, dt * 1.4);
                } else if (p.kind === 3) {
                    p.ph += p.fr * TAU * dt; p.turn += dt * (0.6 + p.fr * 4); p.rot += p.spin * dt;
                    p.vy += (p.down - p.vy) * Math.min(1, dt * 2.5);
                    p.vx += (wind * look.fall.wind + p.sw * Math.sin(p.ph) - p.vx) * Math.min(1, dt * 1.2);
                } else if (p.to) {
                    // A flurry's flake: down onto what it fell for, keeping over it as it moves.
                    if (!drifts.has(p.to.el)) p.to = null;
                    else {
                        p.vy += ((20 + p.r * 11) * 1.7 - p.vy) * Math.min(1, dt * 2.5);
                        p.vx += (clamp((p.to.x + p.tx - p.x) * 5, -120, 120) - p.vx) * Math.min(1, dt * 8);
                    }
                } else {
                    p.ph += p.fr * TAU * dt;
                    const sway = p.sw * Math.sin(p.ph);
                    p.vy += (20 + p.r * 11 - p.vy) * Math.min(1, dt * 2.5);
                    p.vx += (wind * (p.kind ? 0.55 : 1) + sway - p.vx) * Math.min(1, dt * 1.2);
                    if (p.aim && cur.in) {
                        const dy = cur.fy - p.y;
                        if (dy > 0 && dy < 420) p.vx += (clamp((cur.fx + 3 - p.x) * 2.2, -80, 80) + sway * 0.3 - p.vx) * Math.min(1, dt * 3);
                    }
                    if (p.crystal) p.rot += p.spin * dt;
                }
                p.x += p.vx * dt; p.y += p.vy * dt;
                if (p.melts) { p.a -= dt * 2.8; p.vy *= 1 - Math.min(1, dt * 9); }
                else if (p.a < 1) p.a = Math.min(1, p.a + dt * 2.5);
                if ((p.melts ? p.a <= 0 : (p.kind !== 1 && p.kind !== 3 && land(p)) || elsewhere(p)) || p.y > H + (p.kind === 3 ? 52 : 14) || (p.kind === 3 && p.y < -52) || (p.kind === 2 && (p.x < -24 || p.x > W + 24))) {
                    if (p.kind !== 2 && !p.extra) flakes--;
                    parts[n] = parts[parts.length - 1]; parts.pop();
                    continue;
                }
                if (p.kind !== 2) { const m = p.kind === 3 ? 24 : 14; if (p.x < -m) p.x += W + 2 * m; else if (p.x > W + m) p.x -= W + 2 * m; }
            }
            for (let k = 0; flakes < target && k < 4 && parts.length < MAX_PARTS; k++) parts.push(drop(true));
        }
        // Whether p lands this frame: on the pointer, or on a drift it fell onto (or that came up
        // to meet it, scrolling).
        function land(p) {
            const c = cur;
            if (c.in && c.kind !== 'none' && c.heap.length < HEAP_MAX && !(p.from === c && t < p.until)) {
                const rx = p.x - c.fx;
                if (rx > -14 && rx < 20 && p.y > c.fy - 40 && p.y < c.fy + 30) {
                    const rest = restOn(c.heap, rx, p.r);
                    if (rest > -18 && rest !== Infinity && p.py - c.oy <= rest + 0.5 && p.y - c.fy >= rest - 0.5) {
                        c.heap.push({ dx: rx, dy: rest, r: p.r });
                        return true;
                    }
                }
            }
            // A flurry's flake lands only on what it fell for (not on the card that button is in),
            // and one coming down to the pointer falls past the drifts above it.
            if (p.aim && c.in && p.y < c.fy) return false;
            for (const d of p.to ? [p.to] : view) {
                if (d.hidden || p.x < d.x || p.x >= d.x + d.w || (p.from === d && t < p.until)) continue;
                const i = Math.floor((p.x - d.x) / d.cw);
                if (d.open[i] !== 1 || d.cap[i] <= 0) continue;
                const lie = -d.h[i];
                if (p.py <= d.py + lie + 0.5 && p.y >= d.y + lie) { d.add(p.x, Math.PI * p.r * p.r * (p.kind === 2 ? 1 : GAIN), !!p.to); return true; }
            }
            return false;
        }

        // Whether p comes to lie on something of another script's (Holidays.places), or dissolves there.
        function elsewhere(p) {
            if (p.kind === 3 && p.down < 0) return false; // it flies
            for (const place of places) {
                const how = place(p.x, p.y, p.py, Math.PI * p.r * p.r * (p.kind === 2 ? 1 : GAIN), p.kind === 0 || p.kind === 2);
                if (how === 'stays') return true;
                if (how === 'melts') { p.melts = true; return false; }
            }
            return false;
        }

        // ── Drawing ──
        // Shows a canvas with its top left at (x, y) in the window, on the page, or in the window if
        // what it belongs to (o) is held there; sx and sy: drawn wider and taller. One not put again
        // in the next frame is taken away (draw). While the page scrolls nothing changes here: it is
        // the browser that moves it.
        function put(o, c, x, y, z, alpha = 1, sx = 1, sy = 1) {
            const box = o.held ? fixed : page, px = window.devicePixelRatio || 1;
            if (!o.held) { x -= at.x; y -= at.y; }
            // Sharp, on whole pixels of the screen, unless it is growing or shrinking.
            const whole = Math.abs(sx - 1) < 0.002, to = v => +(whole ? Math.round(v * px) / px : v).toFixed(3);
            const css = 'position:absolute;left:0;top:0;margin:0;border:0;padding:0;background:transparent;max-width:none;max-height:none;pointer-events:none;transform-origin:0 0;'
                + `z-index:${z};width:${c.width / dpr}px;height:${c.height / dpr}px;opacity:${+alpha.toFixed(3)};`
                + `transform:translate(${to(x)}px,${to(y)}px)${whole ? '' : ` scale(${sx.toFixed(4)},${sy.toFixed(4)})`}`;
            if (placed.get(c) !== css) c.style.cssText = css;
            if (c.parentNode !== box) box.append(c);
            placing.set(c, css);
        }
        // The open menus over the box at (x, y), w by h, in the window: [x, y, width, height, corner
        // radius] of each, from its corner. And cutting them out of what is drawn there.
        const over = (x, y, w, h) => holes.filter(b => b[0] < x + w && b[0] + b[2] > x && b[1] < y + h && b[1] + b[3] > y)
            .map(b => [Math.round(b[0] - x), Math.round(b[1] - y), ...b.slice(2)]);
        function cut(g, list) {
            g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
            for (const [x, y, w, h, r] of list) {
                g.beginPath();
                if (g.roundRect) g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else g.rect(x, y, w, h);
                g.fill();
            }
            g.globalCompositeOperation = 'source-over';
        }
        // Lights on the marked elements: round them, or standing along the top edge. Only where
        // the element can be seen.
        function lights() {
            if (!look.snow && !look.ring) return;
            for (const L of lit) {
                const r = L.el.getBoundingClientRect();
                ride(L, r);
                if (!r.width || r.bottom < -AHEAD / 2 || r.top > H + AHEAD || (look.ring && !L.ring)) continue;
                if (t - L.probed > 0.3) {
                    L.probed = t;
                    const x = (r.left + r.right) / 2, y = L.ring ? (r.top + r.bottom) / 2 : r.top + 2;
                    const on = x > 0 && x < W && y > 0 && y < H ? document.elementFromPoint(x, y) : L.el;
                    L.seen = !!on && (on === L.el || L.el.contains(on)) && shown(L.el, getComputedStyle(L.el), r, 0.75);
                }
                if (!L.seen) continue;
                let j = 100 + lit.indexOf(L) * 40;
                // The element growing under the pointer (a transform) takes its lights along; how
                // many there are goes by its size without that, or some would come and go.
                const grown = L.el.offsetWidth ? r.width / L.el.offsetWidth : 1;
                // Their canvas, with room for the glow: a square round the ring's middle, or a strip along
                // the edge. (Its size goes in steps, so that it is not made anew all the time while growing.)
                const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, R = Math.max(r.width, r.height) / 2 + 5;
                const wide = L.ring ? 2 * Math.ceil((R + 26) / 8) * 8 : Math.ceil((r.width + 16) / 16) * 16, high = L.ring ? wide : 38;
                const x = L.ring ? cx - wide / 2 : r.left - 8, y = L.ring ? cy - high / 2 : r.top - 26;
                // Close to the window but not in it: they are only there, and do not twinkle.
                if (placed.has(L.pic) && (r.bottom < -30 || r.top > H + 30)) { put(L, L.pic, x, y, 1); continue; }
                const pw = Math.ceil(wide * dpr), ph = Math.ceil(high * dpr), g = L.pic.getContext('2d');
                if (L.pic.width !== pw || L.pic.height !== ph) { L.pic.width = pw; L.pic.height = ph; }
                g.setTransform(dpr, 0, 0, dpr, 0, 0);
                g.clearRect(0, 0, wide, high);
                if (look.ring) look.ring(g, cx - x, cy - y, R - 5, { t, dark, still });
                else if (L.ring) {
                    const n = clamp(Math.round(TAU * (Math.max(r.width, r.height) / grown / 2 + 5) / 18), 12, 40);
                    g.beginPath(); g.arc(cx - x, cy - y, R, 0, TAU); wire(g);
                    for (let k = 0; k < n; k++) {
                        const a = k / n * TAU - Math.PI / 2;
                        bulb(g, cx - x + R * Math.cos(a), cy - y + R * Math.sin(a), a - Math.PI / 2 + (k % 2 ? 0.14 : -0.14), j++);
                    }
                } else {
                    const x0 = r.left - x + Math.max(10, L.rl * 0.75), x1 = r.right - x - Math.max(10, L.rr * 0.75), y0 = r.top - y - 0.5;
                    if (x1 - x0 < 30) continue;
                    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); wire(g);
                    const n = Math.max(2, Math.round((x1 - x0) / grown / 22));
                    for (let k = 0; k <= n; k++) bulb(g, x0 + (x1 - x0) * k / n, y0 + 1, Math.PI + (k % 2 ? 0.2 : -0.2), j++);
                }
                cut(g, over(x, y, wide, high));
                put(L, L.pic, x, y, 1);
            }
        }
        function wire(g) {
            g.lineWidth = 1; g.lineCap = 'round';
            g.strokeStyle = dark ? 'rgba(70, 102, 78, 0.9)' : 'rgba(30, 62, 40, 0.85)';
            g.stroke();
        }
        // A bulb at (x, y), its socket there, turned by a (0: hanging straight down). Each twinkles
        // in its own time, and a slow wave runs along the string.
        function bulb(g, x, y, a, i) {
            const c = i % BULBS.length;
            const b = still ? 0.9 : clamp(0.62 + 0.3 * Math.sin(t * (0.8 + (i * 0.37) % 0.9) + i * 2.1) + 0.14 * Math.sin(t * 1.3 - i * 0.55), 0.2, 1);
            const cos = Math.cos(a) * BULB, sin = Math.sin(a) * BULB;
            g.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * x, dpr * y);
            g.globalCompositeOperation = dark ? 'lighter' : 'source-over';
            g.globalAlpha = b * (dark ? 0.8 : 0.42);
            g.drawImage(sprites.glow[c], -20, -10, 40, 40);
            g.globalCompositeOperation = 'source-over';
            g.globalAlpha = 0.5 + 0.5 * b;
            g.drawImage(sprites.bulb[c], -8, -1, 16, 16);
            g.globalAlpha = 1;
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function drawDrifts() {
            // (One whose element has just gone stays until it is taken over, or bursts.)
            for (const d of melting.length || grave.length ? near.concat(melting, grave.map(q => q.d)) : near) {
                const pic = d.show > 0 && d.picture(), j = d.shake > 0 ? 1.3 * Math.sin(t * 95) : 0;
                if (pic) put(d, pic, d.x + j - PAD * d.k, d.y - OVER, 0, still ? 1 : d.show, d.k);
            }
        }
        // A drift, on its own canvas: its edge at y OVER, its left end at x PAD. A smooth body that
        // hangs a little over the edge, and soft puffs of all sizes along its top, lit from the top left.
        function paintDrift(d, cuts) {
            const c = d.pic, w = Math.ceil((d.w + 2 * PAD) * dpr), tall = Math.ceil((OVER + UNDER) * dpr);
            if (c.width !== w || c.height !== tall) { c.width = w; c.height = tall; }
            const g = c.getContext('2d'), shape = new Path2D(), puffs = [];
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.clearRect(0, 0, d.w + 2 * PAD, OVER + UNDER);
            // The same at the same place each time, so that the puffs do not jump about as snow lands.
            const any = i => { const v = Math.sin(i * 12.9898 + d.seed) * 43758.5453; return v - Math.floor(v); };
            {
                const cw = d.cw, F = OVER;
                const X = i => PAD + (i + 0.5) * cw, Y = i => F - d.h[i];
                const has = i => d.open[i] !== 2 && d.h[i] >= 0.2;
                for (let a = 0; a < d.n; a++) {
                    if (!has(a)) continue;
                    let b = a;
                    while (b + 1 < d.n && has(b + 1)) b++;
                    // The top, smoothed through the columns' midpoints, each end easing down to the
                    // edge over a foot about twice as long as the snow there is deep (not past the
                    // flat of the edge, nor into a column snow cannot be on); then straight back
                    // along the edge.
                    const foot = (i, dir) => {
                        const k = i + dir, want = Math.max(cw / 2, 2.2 * d.h[i]);
                        if (k >= 0 && k < d.n && d.open[k] !== 1) return cw / 2;
                        const room = dir < 0 ? X(i) - PAD - d.a : PAD + d.b - X(i);
                        return Math.max(cw / 2, Math.min(want, room));
                    };
                    const x0 = X(a) - foot(a, -1), x1 = X(b) + foot(b, 1);
                    // Each end leaves the edge level, rises, and rounds over into the top. Below, it
                    // hangs over the edge here and there, more where it is deep.
                    const wa = X(a) - x0, wb = x1 - X(b);
                    shape.moveTo(x0, F);
                    shape.bezierCurveTo(x0 + wa * 0.3, F, x0 + wa * 0.3, Y(a), X(a), Y(a));
                    for (let i = a; i < b; i++) shape.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
                    shape.lineTo(X(b), Y(b));
                    shape.bezierCurveTo(x1 - wb * 0.3, Y(b), x1 - wb * 0.3, F, x1, F);
                    for (let i = b; i > a + 2; i -= 3) {
                        const k = Math.max(a, i - 3), hang = Math.min(2.6, d.h[(i + k) >> 1] * 0.5) * (0.25 + any(k * 7));
                        shape.quadraticCurveTo((X(i) + X(k)) / 2, F + 2 * hang, X(k), F);
                    }
                    shape.closePath();
                    // The puffs, on about half of the columns: small and large, wider than high.
                    for (let i = a + 1; i < b; i++) {
                        const deep = d.h[i];
                        if (deep < 0.6 || any(i + 0.7) > 0.55) continue;
                        const r = Math.min(5, 0.7 + deep * 0.6) * (0.5 + 0.75 * any(i));
                        puffs.push([X(i) + (any(i + 0.5) - 0.5) * cw, F - deep + r * (0.3 + 0.45 * any(i + 0.25)), r]);
                    }
                    a = b;
                }
            }
            // The haze round it all, then the snow over that, so that it reads as one soft lump.
            const each = (img, wide, high, dx = 0, dy = 0) => { for (const [x, y, r] of puffs) g.drawImage(img, x + r * (dx - wide), y + r * (dy - high), r * 2 * wide, r * 2 * high); };
            each(sprites.haze, 1.95, 1.6);
            g.lineJoin = 'round';
            g.lineWidth = 1.6; g.strokeStyle = dark ? 'rgba(225, 236, 255, 0.2)' : 'rgba(150, 175, 212, 0.4)'; g.stroke(shape);
            g.fillStyle = dark ? '#ffffff' : '#eef3fa'; g.fill(shape);
            each(sprites.puff, 1.5, 1.15, dark ? 0 : -0.25, dark ? 0 : -0.12);
            // Shaded: under each puff, to the right, and all of it bluer towards the edge.
            g.globalCompositeOperation = 'source-atop';
            each(sprites.shade, 1.5, 0.95, 0.5, 1.1);
            const low = g.createLinearGradient(0, OVER - 6, 0, OVER + 2.5), blue = dark ? '136, 162, 204' : '150, 178, 218';
            low.addColorStop(0, `rgba(${blue}, 0)`); low.addColorStop(1, `rgba(${blue}, 0.62)`);
            g.fillStyle = low; g.fillRect(0, 0, d.w + 2 * PAD, OVER + UNDER);
            // Its shadow on what it lies on.
            g.globalCompositeOperation = 'destination-over';
            g.translate(0, 1.7); g.fillStyle = dark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(38, 60, 98, 0.17)'; g.fill(shape);
            g.setTransform(dpr / d.k, 0, 0, dpr, 0, 0);
            cut(g, cuts);
        }
        // The figure of another holiday than Christmas (look.stand), where the snowman would be.
        function drawFigure(dt) {
            const f = look.stand, m = men[0];
            if (!f || !host || !m || host.hidden || !host.near || drifts.get(host.el) !== host) return;
            const up = host.open[clamp(Math.floor(m.x / host.cw), 0, host.n - 1)] === 1 ? 1 : 0, x = host.x + m.x - f.w / 2, y = host.y - f.h + 2;
            m.s = still ? up : m.s + (up - m.s) * Math.min(1, dt * 5);
            if (m.s < 0.03) return;
            // The pointer going by is a wind, which dies down slowly.
            if (cur.in && Math.hypot(cur.x - host.x - m.x, cur.y - y - f.h / 2) < 70) m.gust = Math.max(m.gust, Math.min(1, Math.hypot(cur.vx, cur.vy) / 700));
            m.gust *= 1 - Math.min(1, dt * 0.7);
            if (!still) { m.age += dt; m.turn += dt * (0.7 + 13 * m.gust); }
            const cuts = over(x, y, f.w, f.h), key = String(cuts);
            if (f.live || m.from !== sprites || m.key !== key) {
                m.from = sprites; m.key = key;
                m.pic ||= document.createElement('canvas');
                const w = Math.ceil(f.w * dpr), h = Math.ceil(f.h * dpr), g = m.pic.getContext('2d');
                if (m.pic.width !== w || m.pic.height !== h) { m.pic.width = w; m.pic.height = h; }
                const hour = new Date().getHours();
                g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, f.w, f.h);
                g.translate(f.w / 2, f.h - 2);
                f.paint(g, { age: m.age, t, dark, still, turn: m.turn, round: lit.some(L => L.ring && L.seen), lit: dark || hour >= 18 || hour < 6, sprite: sprites.stand });
                g.setTransform(dpr, 0, 0, dpr, 0, 0); cut(g, cuts);
            }
            put(host, m.pic, x, y, 2, m.s);
        }
        // Easter: eggs that look out from behind the top edges of the page (look.peek), three in all. One ducks
        // when the pointer comes close, or now and then by itself, and looks out somewhere else on that edge.
        let eggs = [];
        // A free place on d's edge for egg `me`: with nothing right above, and away from the others and from what stands there.
        const spot = (d, me) => {
            const taken = eggs.filter(q => q.d === d && q !== me).map(q => [q.x, 90]);
            if (look.stand && host === d) taken.push([men[0].x, look.stand.w / 2 + 16]);
            for (let k = 0; k < 8; k++) {
                const x = d.a + rand(18, d.b - d.a - 18);
                if (d.open[Math.floor(x / d.cw)] === 1 && !taken.some(([at, r]) => Math.abs(at - x) < r) && [-10, 0, 10].every(k => bare(d, x + k, 28))) return x;
            }
            return null;
        };
        function hideEggs() {
            eggs = eggs.filter(q => drifts.get(q.d.el) === q.d && q.d.near);
            for (const many of [1, 2]) for (const d of near) {
                if (eggs.length >= 3) return;
                if (d.y < 34 || d.y > H - 10 || d.hidden || d.b - d.a < (many > 1 ? 280 : 90) || eggs.filter(q => q.d === d).length >= many) continue;
                const x = spot(d);
                if (x === null) continue;
                const free = look.peek.map((_, i) => i).filter(i => !eggs.some(q => q.i === i));
                eggs.push({ d, x, i: free[Math.floor(rand(0, free.length))], up: 0, gone: rand(0, 1.5), stay: rand(8, 20), lean: rand(-0.3, 0.3), pic: document.createElement('canvas') });
            }
        }
        function drawEggs(dt) {
            for (const q of eggs) {
                const { d } = q;
                if (drifts.get(d.el) !== d || !d.near || d.hidden) continue;
                const close = cur.in && Math.hypot(cur.x - d.x - q.x, cur.y - d.y + 6) < 62;
                if (close) q.gone = 2.5; else if ((q.stay -= dt) < 0) { q.gone = 1.4; q.stay = rand(10, 24); } else q.gone -= dt;
                q.up = still ? 1 : clamp(q.up + (q.gone > 0 ? -dt * 6 : dt * 1.3));
                if (q.up <= 0) { if (!close && q.gone > 0 && q.gone < 0.1) { const x = spot(d, q); if (x !== null) { q.x = x; q.lean = rand(-0.3, 0.3); } } continue; }
                const w = 40, h = 26, x = d.x + q.x - w / 2, y = d.y - h, g = q.pic.getContext('2d'), pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr);
                if (q.pic.width !== pw || q.pic.height !== ph) { q.pic.width = pw; q.pic.height = ph; }
                g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
                g.save(); g.translate(w / 2, h + 25 - 18 * (1 - (1 - q.up) ** 2)); g.rotate(q.lean + (still ? 0 : 0.05 * Math.sin(t * 1.1 + q.i))); g.scale(1.8, 1.8); look.peek[q.i](g, dark); g.restore();
                cut(g, over(x, y, w, h));
                put(d, q.pic, x, y, 2);
            }
        }
        // Teacher's Day: a paper plane crosses the window now and then, makes a loop, and leaves a dotted line.
        let trip = null, nextTrip = 1.5;
        function drawPlane(dt) {
            if (!look.plane || still) return;
            if (!trip) {
                if (t < nextTrip) return;
                trip = { u: 0, side: Math.random() < 0.5 ? -1 : 1, y: rand(H * 0.2, H * 0.6), rise: rand(-60, 20), loop: rand(0.34, 0.56), long: clamp(W / 150, 5, 10) };
            }
            const q = trip, way = u => {
                const f = clamp((u - q.loop) / 0.2) * TAU, x = -40 + (W + 80) * (u - 0.1 * clamp((u - q.loop) / 0.2)) / 0.9 - 0;
                return [q.side > 0 ? x + 38 * Math.sin(f) : W - x - 38 * Math.sin(f), q.y + q.rise * u + 22 * Math.sin(u * 7) - 38 * (1 - Math.cos(f))];
            };
            q.u += dt / q.long;
            if (q.u > 1.25) { trip = null; nextTrip = t + rand(11, 20); return; }
            ctx.fillStyle = dark ? '#c9d4ee' : '#6f86b3';
            for (let k = 1; k < 26; k++) { const u = Math.floor((q.u * 90) - k) / 90; if (u < 0 || u > 1) continue; const [x, y] = way(u); ctx.globalAlpha = 0.65 * (1 - k / 26); ctx.beginPath(); ctx.arc(x, y, 1.2, 0, TAU); ctx.fill(); }
            ctx.globalAlpha = 1;
            if (q.u > 1) return;
            const [x, y] = way(q.u), [x1, y1] = way(q.u + 0.004), a = Math.atan2(y1 - y, x1 - x), c = Math.cos(a), s = Math.sin(a), v = q.side > 0 ? 1 : -1;
            ctx.setTransform(dpr * c, dpr * s, -dpr * s * v, dpr * c * v, dpr * x, dpr * y);
            ctx.drawImage(sprites.fall[0], -16, -16, 32, 32);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function drawMen(dt) {
            if (!look.snow) { drawFigure(dt); if (look.peek) drawEggs(dt); return; }
            if (!host || host.hidden || !host.near || drifts.get(host.el) !== host) return;
            men.forEach((m, j) => {
                const i = clamp(Math.floor(m.x / host.cw), 1, host.n - 2);
                const deep = host.open[i] === 1 ? Math.max(host.h[i - 1], host.h[i], host.h[i + 1]) : 0;
                const up = deep > (m.s > 0.5 ? 0.7 : 1.7) ? 1 : 0;
                m.s = still ? up : m.s + (up - m.s) * Math.min(1, dt * 5);
                if (m.s < 0.03) return;
                const k = m.k * m.s, s = 40 * k, x = host.x + m.x - s / 2, y = host.y - deep * 0.45 - s * 0.95;
                const cuts = over(x, y, s, s), key = String(cuts);
                if (m.from !== sprites.man[j] || m.key !== key) {
                    m.from = sprites.man[j]; m.key = key;
                    m.pic ||= document.createElement('canvas');
                    m.pic.width = m.from.width; m.pic.height = m.from.height;
                    const g = m.pic.getContext('2d');
                    g.drawImage(m.from, 0, 0);
                    g.setTransform(dpr / k, 0, 0, dpr / k, 0, 0);
                    cut(g, cuts);
                }
                put(host, m.pic, x, y, 2, 1, k, k);
            });
        }
        function drawParts() {
            const { flake: img, crystal } = sprites;
            for (const p of parts) {
                if (p.kind === 3) { drawPiece(p); continue; }
                ctx.globalAlpha = p.a * (p.kind === 1 ? (dark ? 0.45 : 0.55) : 0.95);
                if (p.crystal) {
                    const s = p.r * 4.2, cos = Math.cos(p.rot), sin = Math.sin(p.rot);
                    ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * p.x, dpr * p.y);
                    ctx.drawImage(crystal, -s / 2, -s / 2, s, s);
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                } else {
                    const s = p.r * 2.9;
                    ctx.drawImage(img, p.x - s / 2, p.y - s / 2, s, s);
                }
            }
            ctx.globalAlpha = 1;
        }
        function drawPiece(p) {
            const f = look.fall, s = p.size;
            // Turned over as it falls: narrower and wider, never quite edge on.
            const thin = f.flip ? 0.3 + 0.7 * Math.abs(Math.cos(p.turn)) : 1, cos = Math.cos(p.rot) * s, sin = Math.sin(p.rot) * s;
            ctx.globalAlpha = p.a * 0.92;
            ctx.setTransform(dpr * cos * thin, dpr * sin * thin, -dpr * sin, dpr * cos, dpr * p.x, dpr * p.y);
            ctx.drawImage(sprites.fall[p.i], -16, -16, 32, 32);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        // New Year: now and then a small rocket goes up in the upper part of the window, and opens. Where each
        // spark is follows from how long ago that was; nothing flashes.
        let rockets = [], nextRocket = 0;
        function fireworks(dt) {
            if (still || !look.fireworks) return;
            if (t > nextRocket) {
                nextRocket = t + rand(1.6, 4.2);
                const c = Math.floor(rand(0, 5));
                rockets.push({ x: rand(W * 0.08, W * 0.92), y: rand(H * 0.1, H * 0.42), R: rand(46, 80), n: Math.round(rand(16, 24)), age: -0.9, turn: rand(0, TAU),
                    c: (dark ? ['255, 214, 102', '255, 120, 120', '120, 190, 255', '140, 230, 150', '220, 160, 255'] : ['214, 150, 20', '214, 48, 60', '40, 110, 210', '30, 150, 80', '150, 70, 200'])[c] });
            }
            for (const q of rockets) {
                q.age += dt;
                if (q.age < 0) { // on its way up
                    const y = q.y + 190 * (q.age / 0.9) ** 2, l = ctx.createLinearGradient(0, y, 0, y + 26);
                    l.addColorStop(0, `rgba(${q.c}, 0.7)`); l.addColorStop(1, `rgba(${q.c}, 0)`);
                    ctx.fillStyle = l; ctx.fillRect(q.x - 0.8, y, 1.6, 26);
                    continue;
                }
                const far = 1 - Math.exp(-3.2 * q.age), was = 1 - Math.exp(-3.2 * Math.max(0, q.age - 0.24)), fade = clamp(1 - (q.age - 0.7) / 1);
                ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(${q.c}, ${(0.95 * fade).toFixed(3)})`;
                for (const [k, w] of [[1, 2.1], [0.58, 1.6]]) {
                    ctx.lineWidth = w; ctx.beginPath();
                    for (let i = 0; i < q.n; i++) {
                        const a = q.turn + (i + (k < 1 ? 0.5 : 0)) / q.n * TAU, r = q.R * k * (0.9 + 0.1 * Math.sin(i * 7.7)), c = Math.cos(a) * r, s = Math.sin(a) * r;
                        ctx.moveTo(q.x + c * was, q.y + s * was + 16 * q.age * q.age); ctx.lineTo(q.x + c * far, q.y + s * far + 17 * q.age * q.age);
                    }
                    ctx.stroke();
                }
            }
            rockets = rockets.filter(q => q.age < 1.7);
        }
        // The pointer's heap: its outline round all of it first, then the snow over that, so it
        // reads as one lump.
        function drawHeap() {
            if (!cur.in || !cur.heap.length) return;
            const each = (img, k, dx = 0, dy = 0) => { for (const q of cur.heap) ctx.drawImage(img, cur.x + q.dx + q.r * (dx - k), cur.y + q.dy + q.r * (dy - k), q.r * 2 * k, q.r * 2 * k); };
            each(sprites.haze, 1.95);
            each(sprites.puff, 1.35, -0.2, -0.25);
            each(sprites.shade, 0.95, 0.3, 0.4);
        }
        function draw(dt) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            holes = menus.map(({ el, r }) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height, r]; }).filter(b => b[2] && b[3]);
            lights();
            drawDrifts();
            drawMen(dt);
            // What was there and was not put again goes.
            for (const c of placed.keys()) if (!placing.has(c)) c.remove();
            [placed, placing] = [placing, placed]; placing.clear();
            fireworks(dt);
            drawPlane(dt);
            drawParts();
            drawHeap();
            cut(ctx, holes); // the open menus
        }

        // ── Frames ──
        function size() {
            const r = canvas.getBoundingClientRect();
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            if (r.width === W && r.height === H && ratio === dpr) return;
            const sharper = ratio !== dpr;
            W = r.width; H = r.height; dpr = ratio;
            canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
            if (sharper) makeSprites();
        }
        function frame(now) {
            raf = 0;
            if (!running) return;
            // The pointer's snow keeps up with it on every frame; the rest does not need to.
            if (last && now - last < FRAME && !(cur.heap.length && now - cur.at < 60)) { raf = requestAnimationFrame(frame); return; }
            if (now > menusAt) { foundAt = now; menusAt = now + 300; findMenus(); }
            if (resting) {
                last = now;
                // It stands still, but on the page: a dialog may hold that in place in a way that moves it.
                if (origin()) { [...near, ...melting, ...grave.map(q => q.d)].forEach(drag); draw(0); }
                raf = requestAnimationFrame(frame);
                return;
            }
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
            last = now; t += dt;
            const end = now + BUDGET;
            if (!canvas.isConnected) html.append(page, fixed, canvas);
            if (resized) { resized = false; size(); }
            if (now > themeAt) { theme(); themeAt = now + 1000; }
            track(end, dt);
            if (!scanning && now >= nextScan) startScan();
            if (scanning) scanStep(end);
            for (const d of view) if (d.shake > 0 && (d.shake -= dt) <= 0) d.loosen(0, d.n - 1, d.push[0], d.push[1], 1);
            if (!still) { pointer(dt, now); fall(dt); }
            for (const d of melting) d.show -= dt / 0.7;
            melting = melting.filter(d => d.show > 0);
            draw(dt);
            raf = requestAnimationFrame(frame);
        }

        function build() {
            if (canvas || !running) return;
            canvas = document.createElement('canvas');
            canvas.className = 'holiday-canvas';
            canvas.setAttribute('aria-hidden', 'true');
            canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;height:100lvh;pointer-events:none;z-index:' + LAYER + ';' // lvh: the same while the bars of a phone slide away
                + 'margin:0;border:0;padding:0;background:transparent;overflow:visible;';
            printStyle = document.createElement('style');
            printStyle.textContent = '@media print { .holiday-canvas { display: none !important; } }';
            document.head.append(printStyle);
            // What lies on the page: a box on it, which scrolls with it, and one that stays in the window.
            // (Contained: what is in them never makes the page longer or wider.)
            [page, fixed] = ['absolute', 'fixed'].map(how => {
                const box = document.createElement('div');
                box.className = 'holiday-canvas';
                box.setAttribute('aria-hidden', 'true');
                box.style.cssText = `position:${how};left:0;top:0;width:100%;height:0;pointer-events:none;z-index:${LAYER};margin:0;border:0;padding:0;overflow:visible;contain:layout;`;
                return box;
            });
            html.append(page, fixed, canvas);
            origin();
            ctx = canvas.getContext('2d');
            const on = { signal: life.signal, passive: true, capture: true };
            window.addEventListener('resize', () => { resized = true; movedAt = t; soon(); }, on);
            // A scrollbar that comes or goes (a dialog holding the page still, say) changes the
            // canvas's width too, without the window changing.
            if (window.ResizeObserver) {
                const wide = new ResizeObserver(() => { resized = true; });
                wide.observe(canvas);
                life.signal.addEventListener('abort', () => wide.disconnect());
            }
            // Any scroll (the page's, or a box's): what comes into sight was there all along.
            document.addEventListener('scroll', () => {
                movedAt = t;
                // A long way scrolled: look for new places to settle sooner.
                const y = window.scrollY;
                if (Math.abs(y - scrollAt) > 120) { scrollAt = y; soon(); }
            }, on);
            document.addEventListener('pointermove', onMove, on);
            document.addEventListener('pointerout', onLeave, on);
            document.addEventListener('pointerdown', onPress, on);
            // The page changing: something may have appeared, or hidden. (Not the cat's own
            // drawing, which changes all the time.)
            const cat = () => document.getElementById('cat-companion');
            const watch = new MutationObserver(records => {
                if (!records.some(m => !cat()?.contains(m.target))) return;
                soon();
            });
            watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
            life.signal.addEventListener('abort', () => watch.disconnect());
            document.addEventListener('transitionend', soon, on);
            document.addEventListener('animationend', soon, on);
            document.addEventListener('toggle', soon, on); // a popover opens without the page changing
            const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
            const calm = () => {
                still = !!motion?.matches;
                if (still) { parts = []; flakes = 0; cur.heap = []; }
            };
            motion?.addEventListener?.('change', calm, { signal: life.signal });
            calm();
            size(); theme();
            if (!still) for (let k = many(); k > 0; k--) parts.push(drop(false));
            raf = requestAnimationFrame(frame);
        }
        return {
            scatter(list) { if (running && !still && look.snow) for (const q of list) lump(q.x, q.y, q.vx, q.vy, q.r, null); },
            start() {
                if (running) return;
                running = true;
                life = new AbortController();
                if (document.body) build();
                else document.addEventListener('DOMContentLoaded', build, { once: true, signal: life.signal });
            },
            stop() {
                if (!running) return;
                running = false;
                life?.abort();
                cancelAnimationFrame(raf);
                canvas?.remove(); page?.remove(); fixed?.remove(); printStyle?.remove();
                canvas = ctx = printStyle = page = fixed = null;
                placed.clear();
            },
            get state() {
                return { flakes, falling: parts.length - flakes, drifts: drifts.size, inView: view.length, onPointer: cur.heap.length, lights: lit.length, snowmen: host ? men.filter(m => m.s > 0.5).length : 0 };
            },
        };
    }

    const daily = () => { check(); if (forced === null) ask(today()); };
    daily();
    setInterval(daily, 60000);

    return {
        // Tries a holiday out of its days (without a name: today's, or the first).
        start(name) {
            forced = HOLIDAYS.some(h => h.name === name) ? name : (holidayOn(today()) || HOLIDAYS.find(h => h.name === 'christmas')).name;
            check();
        },
        stop() { forced = false; check(); },
        auto() { forced = null; check(); },
        places,
        scatter(list) { active?.run.scatter(list); },
        get current() { return active ? active.name : null; },
        get list() { return HOLIDAYS.map(h => h.name); },
        // The name of the one that is on on a day (a Date, by its local date), or null.
        on(date) { return holidayOn(today(date))?.name || null; },
        get state() { return active ? { holiday: active.name, ...active.run.state } : null; },
    };
})();
