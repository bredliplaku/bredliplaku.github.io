/* Holidays: decorations that come on by themselves on their days, on every website that loads
   this file (bredliplaku.com, eriseldagoga.com, Stando and Syllabase). Like js/cat-companion.js,
   this is the one copy: the other websites load it from https://bredliplaku.com/js/holidays.js,
   so a change here, or a new holiday, reaches all of them without touching their pages.

   While one is on, <html data-holiday="…"> names it (js/cat-companion.js dresses the cat for
   it). The days are the visitor's own; a page left open across midnight changes then.

   Christmas, from 1 December to 5 January (on 6 January it is off):
   • Snow falls: a few flakes (10 on a phone, up to 32 on a wide window), slowly. The pointer or
     a snowball going fast through them blows them aside.
   • It settles along the top of the modules: the outermost boxes you can see (cards, bars, a
     button standing on its own), the widest first and at most 8 in the window (5 on a phone).
     What lies inside a card has none, unless the card is as big as the window. A drift builds up
     over a few minutes, slides where it is too steep, and bursts off a module that is closed.
   • It settles on the pointer too: a little heap on the arrow's tip (a hand's fingertip, the top
     of a text cursor). Moved gently it rides along; a jerk or a sharp stop throws it off.
   • The mouse going fast through a drift sweeps the snow off it, and a press on a button shakes
     its snow off. What comes loose falls, and lands on whatever module is below.
   • Snowballs: press on a drift and drag along it to roll one up, bigger the more snow it goes
     through, and let go to throw it. It has weight: it swings on the pointer, falls, bounces and
     rolls along the modules (gathering snow and leaving a track), drops off their ends, bounces
     off the window's sides and floor, and knocks other balls and the snowmen over. Landing hard
     it breaks up. Lying still it can be picked up again; after a while it melts into the drift.
   • A little snowman stands in one drift (two in a wide one), and comes back when knocked over.
   • Lights on any element marked data-holiday-decor: "ring" all round it (a round picture) or
     "roof" standing along its top edge (a card, a banner); without a value, a ring round a
     round element and a roof on any other. They glow and twinkle, softly.
   • The cat wears a Santa hat.

   It must not slow a page down:
   • A flake is one small element whose whole fall, down to where it lands, is handed to the
     browser as an animation (it runs off the main thread). The lights are pictures whose glow
     fades the same way, and a drift is a small picture drawn again only when its snow changes.
   • Script runs each frame (step) only while something moves that has to be worked out: the
     pointer, a snowball, loose snow, a flake blown aside, the page scrolling. Then it sleeps.
     What is loose is drawn on one canvas, which is there only as long as there is some.
   • The page is never searched through: every few seconds, when the browser is idle, the modules
     are found by asking what is at some points of the window (seek).

   Clicks go through all of it but the snow that can be grabbed. Snow never settles on or inside
   an element marked data-no-snow, on what screen readers skip (aria-hidden, aria-busy: the
   loading skeletons) or on the cat. prefers-reduced-motion: no snow falls and nothing can be
   thrown; the drifts and the lights stay still. Printed pages have none of it.

   Websites that embed Stando or Syllabase have holidays only if they ask: data-stando-holiday
   or data-teaching-holiday on the embed script tag (the cat is a toggle of its own).

   In the console: Holidays.start() (or Holidays.start('christmas')) tries one out of its days,
   Holidays.stop() takes it away, Holidays.auto() goes back to the calendar; Holidays.current
   names the one that is on and Holidays.state counts what it has. Loaded twice, the second
   copy does nothing. */
window.Holidays = window.Holidays || (() => {
    'use strict';
    const html = document.documentElement;

    // The holidays, by the visitor's own date: the first whose day it is comes on. A new one is
    // an entry here (its name, its days, what it does) and a function like christmas() below.
    const HOLIDAYS = [
        // From 1 December to 5 January.
        { name: 'christmas', when: d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 6), make: () => christmas() },
    ];

    let forced = null;   // null: by the calendar; false: none; or a holiday's name
    let active = null;   // { name, run }
    function check() {
        const today = new Date();
        const want = forced === false ? null : HOLIDAYS.find(h => (forced ? h.name === forced : h.when(today))) || null;
        if ((active && active.name) === (want && want.name)) return;
        if (active) { active.run.stop(); delete html.dataset.holiday; active = null; }
        if (!want) return;
        active = { name: want.name, run: want.make() };
        html.dataset.holiday = want.name;
        active.run.start();
    }

    // ── Christmas ──
    function christmas() {
        const TAU = Math.PI * 2;
        const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
        const rand = (a, b) => a + Math.random() * (b - a);

        const FLAKE_AREA = 45000;      // px² of window for each flake
        const FLAKES = [10, 32];       // at least and at most
        const COL = 3;                 // px: a drift is a row of columns this wide
        const GAIN = 60;               // px² of snow a landing flake leaves (a drift fills in a few minutes)
        const WIDE = 19;               // px to each side that a landing flake's snow spreads
        const ROOM = 26;               // px over a module's edge that its drift's picture covers
        const MODULES = [5, 8];        // drifts in the window at most: on a phone, on a wide window
        const MIN_FLAT = 70;           // px: a box with less flat top than this has no snow
        const STEEP = 0.8;             // snow steeper than this (about 40°) slides
        const G = 1500;                // px/s²
        const BALL = 1000;             // px² of snow in the biggest snowball
        const PACK = 1.8;              // a snowball gets this much for each px² it takes, so a narrow drift makes a fair one
        const BALLS = 4;               // at most; one more, and the oldest melts
        const BREAK = 1500;            // px/s: a snowball landing harder than this breaks up
        const LUMPS = 48;              // bits of loose snow at most, at once
        const HEAP = 30;               // flakes on the pointer at most
        const GRIP = 19000;            // px/s²: the pointer's snow holds on through less of a jerk than this
        const SWEEP = 480;             // px/s: the pointer slower than this leaves a drift alone (it may want to grab it)
        const NO_SNOW = '[data-no-snow], [aria-hidden="true"], [aria-busy="true"], #cat-companion';
        const BULBS = ['#ff4343', '#ffc23a', '#2fcf6a', '#3d97ff'];
        const GLOWS = 3;               // the bulbs glow in this many groups, each in its own time
        // Where snow rests on the pointer (px from its hot spot, y down): the edge from x a to x b.
        const SUPPORT = {
            arrow: { a: -1, b: 11, y: x => Math.max(0, x) * 0.92 }, // the tip, and the slope down its right side
            hand: { a: -2, b: 3, y: () => -0.5 },                   // the fingertip
            text: { a: -4, b: 4, y: () => -8.5 },                   // the top of the beam
            other: { a: -4, b: 4, y: () => -7 },
        };

        let running = false, life = null, timer = 0, looks = 0;
        let sky = null, ground = null, css = null, grip = null, pile = null;
        let W = 0, H = 0, dpr = 1, dark = false, still = false;
        let raf = 0, last = 0, chaseTo = 0, checkAt = 0, moved = false, giftTimer = 0, seeking = null;
        let flakes = [], lumps = [], balls = [], held = null;
        let air = null, bits = null;   // the canvas for what is loose or blown aside, and what is drawn on it
        const spots = new Map();       // element → Spot
        let beds = [];                 // the spots with snow that can be seen
        const cur = { x: 0, y: 0, ox: 0, oy: 0, at: -1e9, evx: 0, evy: 0, vx: 0, vy: 0, in: false, kind: 'arrow', target: null, heap: [], trail: [] };

        const div = (parent, style) => { const e = document.createElement('div'); e.style.cssText = style; parent.append(e); return e; };
        // A picture w by h px, drawn once; (0, 0) for draw is at (ox, oy) in it.
        function picture(w, h, ox, oy, draw) {
            const c = document.createElement('canvas');
            c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
            c.style.cssText = `position:absolute;left:${-ox}px;top:${-oy}px;width:${w}px;height:${h}px;`;
            const g = c.getContext('2d');
            g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
            draw(g);
            return c;
        }

        // ── Colours ──
        function rgba(s) {
            const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(s);
            if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
            const n = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(s);
            return n && [n[1] * 255, n[2] * 255, n[3] * 255, n[4] === undefined ? 1 : +n[4]];
        }
        const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
        // Light or dark: the page's own background.
        function isDark() {
            for (const el of [document.body, html]) {
                const c = rgba(getComputedStyle(el).backgroundColor);
                if (c && c[3] > 0.5) return lum(c) < 0.45;
            }
            return !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        }

        // ── Elements with lights on them, or snow, or both ──
        const visible = el => !el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        // The radii of an element's two top corners as drawn (as CSS does, all four shrink together
        // until each side holds its two).
        function corners(el, r) {
            const st = getComputedStyle(el);
            const px = v => { const s = v.split(' ')[0], f = parseFloat(s) || 0; return s.endsWith('%') ? f / 100 * r.width : f; };
            const [tl, tr, bl, br] = [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomLeftRadius, st.borderBottomRightRadius].map(px);
            const f = Math.min(1, r.width / (tl + tr || 1), r.width / (bl + br || 1), r.height / (tl + bl || 1), r.height / (tr + br || 1));
            return [tl * f, tr * f];
        }
        // Something may be over it (a dialog, a menu), or it is scrolled out of its box.
        function uncovered(el, r) {
            const y = r.top + Math.min(3, r.height / 2);
            if (y < 0 || y >= H) return true;
            const at = [0.5, 0.25, 0.75].map(k => r.left + r.width * k).filter(x => x >= 0 && x < W);
            return !at.length || at.some(x => { const on = document.elementFromPoint(x, y); return on && el.contains(on); });
        }

        // Its pictures are in a box of no size at its top left corner, which scrolls with the page.
        class Spot {
            constructor(el) {
                this.el = el; this.key = ''; this.x = this.y = NaN; this.h = null; this.shown = false; this.glows = []; this.glowing = true;
                this.snowy = false; this.men = []; this.dirty = this.sliding = false; this.edge = { x: 0, y: 0, w: 0, h: 0 };
                this.box = div(ground, 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;');
                const layer = () => div(this.box, 'position:absolute;left:0;top:0;');
                this.lights = layer(); this.snow = layer(); this.balls = layer();
            }
            // Where it is now (r), and with `full` whether it can be seen: only reads the page.
            read(full) {
                this.r = this.el.getBoundingClientRect();
                if (!full) return;
                this.there = this.r.width > 0 && this.r.height > 0 && visible(this.el);
                this.open = this.there && uncovered(this.el, this.r);
            }
            // Moves its pictures there; true if it moved. They are made again if its size changed.
            write(origin, full) {
                const r = this.r;
                if (full) {
                    if (this.shown && this.snowy && !this.there) this.burst(); // before edge: that is where it was
                    if (this.open !== this.shown) { this.shown = this.open; this.box.style.visibility = this.open ? '' : 'hidden'; }
                }
                if (!r.width || !r.height) { this.twinkle(false); return false; }
                this.edge = { x: r.left, y: r.top, w: r.width, h: r.height };
                this.twinkle(this.shown && r.top < H + 40 && r.bottom > -40);
                const key = `${Math.round(r.width)} ${Math.round(r.height)} ${dark} ${dpr} ${still} ${this.snowy}`;
                if (key !== this.key) { this.key = key; this.build(); }
                const x = r.left - origin.left, y = r.top - origin.top;
                if (Math.abs(x - this.x) < 0.1 && Math.abs(y - this.y) < 0.1) return false;
                this.x = x; this.y = y;
                this.box.style.transform = `translate(${x}px, ${y}px)`;
                return true;
            }
            // Its lights twinkle only while they can be seen. Otherwise, and before their pictures are
            // thrown away, they must be cancelled: for an animation with nothing on screen to move,
            // the browser draws the whole page anew every frame.
            twinkle(on) {
                if (on === this.glowing) return;
                this.glowing = on;
                for (const a of this.glows) if (on) a.play(); else a.cancel();
            }
            build() {
                const e = this.edge, [rl, rr] = corners(this.el, this.r);
                for (const a of this.glows) a.cancel();
                this.lights.replaceChildren();
                const decor = this.el.dataset.holidayDecor;
                if (decor !== undefined) this.lights.append(...lights(e, decor === 'ring' || (decor !== 'roof' && isRound(e, rl)), rl, rr));
                this.glows = this.lights.getAnimations({ subtree: true });
                if (!this.glowing) for (const a of this.glows) a.cancel();
                this.snow.replaceChildren();
                if (!this.snowy) return;
                this.rl = rl; this.rr = rr;
                this.a = rl + 1; this.b = e.w - rr - 1; // the flat of the edge
                const fresh = !this.h;
                this.shape();
                this.pic = picture(e.w, ROOM + 2, 0, ROOM, () => {});
                this.snow.append(this.pic);
                this.raiseMen();
                this.hit = null;
                // (Without a mouse there is nothing to grab with, and a tap there is for the page.)
                if (!still && window.matchMedia?.('(any-pointer: fine)').matches !== false) {
                    this.hit = div(this.snow, `position:absolute;left:${this.a}px;width:${this.b - this.a}px;pointer-events:auto;cursor:grab;user-select:none;`);
                    this.hit.addEventListener('pointerdown', ev => { if (!ev.button && ev.pointerType !== 'touch') grab(ev, null, this); });
                    this.hit.addEventListener('mousedown', ev => ev.preventDefault()); // no text is selected
                }
                this.draw();
                if (fresh && !still) this.snow.animate([{ opacity: 0 }, { opacity: 1 }], 900);
            }

            // ── The drift: how deep the snow is, in columns COL wide ──
            // Nothing over a rounded corner, gentle mounds on the flat, and a soft slope at each end.
            // cap is how deep falling snow gets; what is thrown on can lie half as deep again.
            shape() {
                const flat = this.b - this.a, n = Math.max(8, Math.round(flat / COL)), old = this.h;
                const deep = clamp(4.5 + flat / 170, 5, 10), end = Math.min(30, flat / 3), p = rand(0, TAU), q = rand(0, TAU);
                this.n = n; this.cw = flat / n;
                this.cap = Float32Array.from({ length: n }, (_, i) => {
                    const x = (i + 0.5) * this.cw, u = clamp(Math.min(x, flat - x) / end);
                    return deep * Math.sin(u * Math.PI / 2) * (0.8 + 0.13 * Math.sin(x / 47 + p) + 0.07 * Math.sin(x / 19 + q));
                });
                // Some lies there already; after a change of size, what lay there before.
                const some = still ? 0.8 : rand(0.4, 0.6);
                this.h = this.cap.map((c, i) => old ? Math.min(c * 1.5, old[Math.floor(i * old.length / n)]) : c * some);
            }
            // The columns within `wide` px of x (from the box's left), and how near each is: 1 to 0.
            * near(x, wide) {
                const mid = (x - this.a) / this.cw - 0.5, w = wide / this.cw;
                for (let i = Math.max(0, Math.ceil(mid - w)); i <= Math.min(this.n - 1, mid + w); i++) yield [i, 1 - ((i - mid) / w) ** 2];
            }
            // Snow (area px²) comes down at x as a mound some 2 × wide across. Loose snow and
            // snowballs pile up higher than what falls from the sky.
            add(x, area, wide, thrown = false) {
                let sum = 0;
                for (const [, k] of this.near(x, wide)) sum += k * k;
                if (!sum) return;
                for (const [i, k] of this.near(x, wide)) this.h[i] = Math.max(this.h[i], Math.min(this.cap[i] * (thrown ? 1.5 : 1), this.h[i] + area * k * k / sum / this.cw));
                this.dirty = true;
                if (thrown) this.sliding = true;
            }
            // Takes the snow within `wide` px of x away, and says how much (px²) it was.
            take(x, wide, share = 1) {
                let area = 0;
                for (const [i, k] of this.near(x, wide)) {
                    const cut = this.h[i] * Math.min(1, 1.7 * k) * share;
                    this.h[i] -= cut; area += cut * this.cw;
                }
                if (area > 0.3) this.dirty = this.sliding = true;
                return area;
            }
            // Snow does not stand steeper than STEEP: a little of what is over that slides down
            // each frame, until it holds.
            slide() {
                const { h, cap, n } = this, step = STEEP * this.cw;
                let any = false;
                for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n - 1; i++) {
                    const d = h[i] - h[i + 1], over = Math.abs(d) - step;
                    if (over <= 0.05) continue;
                    const hi = d > 0 ? i : i + 1, lo = d > 0 ? i + 1 : i, m = Math.min(over * 0.3, Math.max(0, cap[lo] * 1.5 - h[lo]));
                    if (m < 0.02) continue;
                    h[hi] -= m; h[lo] += m; any = true;
                }
                this.sliding = any; this.dirty ||= any;
            }
            depth(x) { return x < this.a || x > this.b ? 0 : this.h[clamp(Math.floor((x - this.a) / this.cw), 0, this.n - 1)]; }
            // Where a snowball lies at x (px from the box's top edge): a little into the snow, and
            // round the corner at each end. And how steep it is there (down to the right: over 0).
            top(x) {
                const d = x < this.a ? this.a - x : x > this.b ? x - this.b : 0, R = x < this.a ? this.rl : this.rr;
                return d ? R - Math.sqrt(Math.max(0, R * R - d * d)) : -this.depth(x) * 0.55;
            }
            slope(x) {
                const d = x < this.a ? this.a - x : x > this.b ? x - this.b : 0, R = x < this.a ? this.rl : this.rr;
                return d ? (x < this.a ? -1 : 1) * Math.min(3, d / Math.sqrt(Math.max(0.01, R * R - d * d))) : 0;
            }
            // The snow round x comes off in lumps, thrown (vx, vy) and outward.
            loosen(x, wide, vx, vy, most = 12, share = 1) {
                const area = this.take(x, wide, share) * 0.9, n = Math.min(most, Math.ceil(area / 11));
                for (let k = 0; k < n; k++) {
                    const u = rand(-0.9, 0.9);
                    lump(this.edge.x + clamp(x + u * wide, this.a, this.b), this.edge.y - rand(1, 6), vx * rand(0.4, 1) + u * 60 + rand(-25, 25), vy * rand(0.5, 1.1) - rand(20, 70), area / n, this);
                }
            }
            // A snowball presses into it: what was under it goes to both sides, and some jumps.
            dent(x, r, hit) {
                const got = this.take(x, r * 0.9, clamp(hit / 700, 0.15, 0.8));
                this.add(x - r * 1.3, got * 0.42, r, true); this.add(x + r * 1.3, got * 0.42, r, true);
                if (hit > 300) this.loosen(x, r * 2, 0, -hit * 0.1, 4, 0.25);
            }
            // All of it at once: its button was pressed, or its module closed or went.
            shed(vy) {
                const flat = this.b - this.a, n = clamp(Math.round(flat / 40), 3, 16);
                for (let k = 0; k < n; k++) this.loosen(this.a + flat * (k + 0.5) / n, flat / n * 0.8, 0, vy, 3);
                this.h.fill(0); this.dirty = true;
            }
            burst() {
                if (!still && this.h && this.edge.y > -20 && this.edge.y < H) this.shed(-90);
                this.h = this.cap?.map(c => c * 0.15) ?? null;
                this.key = '';
                for (const b of balls) if (b.bed === this) b.fall();
            }
            draw() {
                this.dirty = false;
                const g = this.pic.getContext('2d'), { h, cw, a, b, n } = this, X = i => a + (i + 0.5) * cw;
                g.clearRect(0, -ROOM, this.edge.w, ROOM + 2);
                const top = new Path2D();
                top.moveTo(a, 0.5);
                for (let i = 0; i < n - 1; i++) top.quadraticCurveTo(X(i), -h[i], (X(i) + X(i + 1)) / 2, -(h[i] + h[i + 1]) / 2);
                top.quadraticCurveTo(X(n - 1), -h[n - 1], b, 0.5);
                const body = new Path2D(top);
                body.closePath();
                const shade = g.createLinearGradient(0, -12, 0, 1);
                shade.addColorStop(0, '#ffffff'); shade.addColorStop(1, dark ? '#cddaea' : '#cfddef');
                g.fillStyle = shade; g.fill(body);
                // On a light page white snow needs an edge to be seen.
                if (!dark) { g.lineWidth = 1; g.strokeStyle = 'rgba(126, 155, 195, 0.7)'; g.stroke(top); }
                for (const m of this.men) {
                    const deep = this.depth(m.x), up = !m.down && deep > (m.up ? 0.8 : 1.8);
                    if (up === m.up && Math.abs(deep - m.deep) < 0.4) continue;
                    m.up = up; m.deep = deep;
                    m.el.style.transform = `translateY(${(-deep * 0.45).toFixed(1)}px) scale(${up ? 1 : 0})`;
                }
                if (this.hit) {
                    let most = 0;
                    for (const v of h) if (v > most) most = v;
                    this.hit.style.display = most < 1.2 ? 'none' : '';
                    this.hit.style.height = most + 6 + 'px'; this.hit.style.top = -most - 5 + 'px';
                }
            }
            // The snowmen: in one drift at a time, where nothing of the page is right above the edge.
            raiseMen() {
                this.men = [];
                if (beds.some(b => b !== this && b.men.length)) return;
                const e = this.edge, flat = this.b - this.a, free = x => {
                    const px = e.x + x, on = [12, 26].map(up => e.y - up).filter(y => y >= 0 && y < H).map(y => document.elementFromPoint(px, y));
                    return on.every(o => !o || o.contains(this.el) || bare(o));
                };
                const at = [0.84, 0.72, 0.16, 0.3].map(k => this.a + flat * k).filter(free);
                const places = at.length ? [[at[0], 1]] : [];
                if (flat > 600 && at.length) places.push([at[0] - 27, 0.72]);
                this.men = places.map(([x, k]) => {
                    const el = div(this.snow, `position:absolute;left:${x}px;top:0;width:0;height:0;${still ? '' : 'transition:transform .7s cubic-bezier(.3,1.5,.5,1);'}`);
                    el.append(picture(34 * k, 38 * k, 17 * k, 36 * k, g => { g.scale(k, k); snowman(g, k === 1); }));
                    return { x, k, el, up: null, deep: 0, down: false };
                });
            }
            // A snowman hit at (vx, vy) breaks up, and stands again after a while.
            topple(m, vx, vy) {
                m.down = true; m.up = false;
                m.el.style.transition = 'none'; m.el.style.transform = 'scale(0)';
                const x = this.edge.x + m.x, y = this.edge.y;
                for (let k = 0; k < 11; k++) lump(x + rand(-6, 6), y - rand(3, 25) * m.k, vx * rand(0.2, 0.7) + rand(-60, 60), vy * 0.3 - rand(40, 190), rand(10, 30) * m.k, this);
                puff(x, y - 13 * m.k, 16 * m.k);
                setTimeout(() => { m.el.style.transition = 'transform .7s cubic-bezier(.3,1.5,.5,1)'; m.down = false; if (running && this.shown) this.draw(); }, 20000);
            }
        }
        const isRound = (e, rl) => rl >= Math.min(e.w, e.h) * 0.45 && Math.abs(e.w - e.h) < e.w * 0.1;
        // Only holds other things, and nothing of it can be seen where they are not.
        const bare = o => o.childElementCount > 0 && ![...o.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !(rgba(getComputedStyle(o).backgroundColor)?.[3] > 0.05);

        // ── Which modules have snow ──
        // The browser is asked what is at some points of the window, and each of those is followed
        // out to the outermost box it is in. A little at a time, while the browser is idle.
        const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 300 }) : setTimeout(f, 60);
        function seek(anew = false) {
            if ((seeking && !anew) || !running || document.hidden) return;
            const points = [], dx = looks < 4 || W < 900 ? 90 : 170, dy = 38, x0 = rand(0, dx), y0 = rand(0, dy);
            for (let y = y0; y < H; y += dy) for (let x = x0; x < W; x += dx) points.push([x, y]);
            const s = seeking = { points, inside: new Map(), back: new Map(), found: [] };
            const go = idleness => {
                if (!running || seeking !== s) return;
                const end = performance.now() + clamp(idleness?.timeRemaining?.() ?? 3, 2.5, 5);
                while (s.points.length && performance.now() < end) inModule(document.elementFromPoint(...s.points.pop()), s);
                if (s.points.length) { idle(go); return; }
                seeking = null;
                choose(s.found);
            };
            idle(go);
        }
        // Whether e is a module, or inside one. A box as big as the window can have snow too, but
        // so can what is in it.
        function inModule(e, s) {
            if (!e || e === document.body || e === html) return false;
            if (s.inside.has(e)) return s.inside.get(e);
            let inside = inModule(e.parentElement, s);
            if (!inside) {
                if (e.matches(NO_SNOW)) inside = true;
                else if (e instanceof HTMLElement && e.localName !== 'img') {
                    const r = e.getBoundingClientRect();
                    if (r.width >= MIN_FLAT + 20 && r.height >= 26 && r.width < W * 0.96 && isBox(e, s)) {
                        s.found.push(e);
                        inside = r.height < H * 0.9 || r.width < W * 0.5;
                    }
                }
            }
            s.inside.set(e, inside);
            return inside;
        }
        // A box you can see: a shadow, a border along the top, a picture or gradient, or a
        // background that differs from what is behind it.
        function isBox(e, s) {
            const st = getComputedStyle(e);
            if (st.boxShadow !== 'none' || st.backgroundImage !== 'none') return true;
            if (parseFloat(st.borderTopWidth) >= 1 && st.borderTopStyle !== 'none' && (rgba(st.borderTopColor)?.[3] ?? 0) > 0.2) return true;
            const bg = rgba(st.backgroundColor);
            if (!bg || bg[3] < 0.25) return false;
            const under = behind(e.parentElement, s);
            return [0, 1, 2].some(k => Math.abs(bg[k] - under[k]) > 5);
        }
        function behind(e, s) {
            if (!e) return dark ? [0, 0, 0, 1] : [255, 255, 255, 1];
            let c = s.back.get(e);
            if (!c) { c = rgba(getComputedStyle(e).backgroundColor); if (!c || c[3] <= 0.5) c = behind(e.parentElement, s); s.back.set(e, c); }
            return c;
        }
        // Of the boxes found, the widest get snow, as many as there is room for.
        function choose(found) {
            const inView = s => s.edge.y > -4 && s.edge.y < H;
            let room = MODULES[W < 700 ? 0 : 1] - beds.filter(inView).length;
            const fits = found.filter(el => el.isConnected && !spots.get(el)?.snowy).map(el => {
                const r = el.getBoundingClientRect(), [rl, rr] = corners(el, r);
                return { el, r, rl, flat: r.width - rl - rr };
            }).filter(({ el, r, flat }) => flat >= MIN_FLAT && r.top >= 12 && r.top < H - 4 && visible(el)
                && !(r.width < 320 && el.matches(':hover'))) // it may only have a box while hovered
                .sort((p, q) => q.flat - p.flat);
            let any = false;
            for (const c of fits) {
                if (room <= 0) break;
                const twin = beds.some(b => Math.abs(b.edge.y - c.r.top) < 12 && Math.min(b.edge.x + b.edge.w, c.r.right) - Math.max(b.edge.x, c.r.left) > c.r.width * 0.5);
                if (twin || !headroom(c)) continue;
                const s = spots.get(c.el) || new Spot(c.el);
                s.snowy = any = true; spots.set(c.el, s); room--;
                place(true); // it may be the next one's twin
            }
            // Too many kept: those out of the window go.
            const kept = [...spots.values()].filter(s => s.snowy);
            if (kept.length > 40) for (const s of kept.filter(s => !inView(s)).slice(0, kept.length - 40)) forget(s);
            if (any) redirect();
        }
        // Its top edge can be seen, and nothing stands right on it.
        function headroom({ el, r, rl, flat }) {
            const ok = [0.2, 0.5, 0.8].filter(k => {
                const x = r.left + rl + flat * k;
                if (x < 0 || x >= W) return false;
                const on = document.elementFromPoint(x, r.top + 2), over = document.elementFromPoint(x, r.top - 9);
                return on && el.contains(on) && (!over || over.contains(el) || over.closest('.holiday-layer') || (over !== el && bare(over)));
            });
            return ok.length >= 2;
        }
        function forget(s) {
            for (const b of balls) if (b.bed === s) b.fall();
            s.twinkle(false); s.box.remove(); spots.delete(s.el);
            beds = beds.filter(b => b !== s);
        }

        // ── Loose snow: it falls, and lies where it lands ──
        function lump(x, y, vx, vy, area, from = null) {
            if (still || lumps.length >= LUMPS) return;
            const r = clamp(Math.sqrt(area / Math.PI), 0.9, 3.4);
            lumps.push({ x, y, vx, vy, r, area, from, wait: 0.25, hops: r > 2 ? 1 : 0 });
            wake();
        }
        function tumble(p, dt) {
            const y0 = p.y;
            p.vy = Math.min(p.vy + 1000 * dt, 620); p.vx -= p.vx * Math.min(1, dt * 1.3);
            p.x += p.vx * dt; p.y += p.vy * dt; p.wait -= dt;
            if (p.vy > 0) for (const b of beds) {
                if (p.from === b && p.wait > 0) continue;
                const x = p.x - b.edge.x, top = b.edge.y - (x > b.a && x < b.b ? b.depth(x) : NaN);
                if (!(y0 <= top + 1 && p.y >= top)) continue;
                if (p.hops > 0 && p.vy > 240) { p.hops--; p.y = top; p.vy *= -0.28; p.vx *= 0.6; break; }
                b.add(x, p.area, 5 + p.r, true);
                return false;
            }
            return p.y < H + 8;
        }
        // It, and the flakes blown aside, on one canvas over the window, which is there only while
        // there are any. (As elements of their own, each would cost the page more every frame.)
        function drawAir() {
            const loose = flakes.filter(f => f.live);
            if (!loose.length && !lumps.length) { if (air.style.display !== 'none') air.style.display = 'none'; return; }
            const q = Math.min(1.5, dpr), w = Math.round(W * q), h = Math.round(H * q), g = air.getContext('2d');
            if (air.style.display) air.style.display = '';
            if (air.width !== w || air.height !== h) { air.width = w; air.height = h; }
            bits ||= { dot: picture(32, 32, 16, 16, g => {
                const s = g.createRadialGradient(0, 0, 0, 0, 0, 16);
                s.addColorStop(0, `rgba(${powder()},1)`); s.addColorStop(0.53, `rgba(${powder()},1)`); s.addColorStop(1, `rgba(${powder()},0)`);
                g.fillStyle = s; g.fillRect(-16, -16, 32, 32);
            }), crystal: picture(14, 14, 7, 7, crystal) };
            g.setTransform(q, 0, 0, q, 0, 0);
            g.clearRect(0, 0, W, H);
            const at = (img, x, y, r) => g.drawImage(img, x - r, y - r, 2 * r, 2 * r);
            for (const { live: p, r, alpha, star } of loose) { g.globalAlpha = alpha * p.a; at(star ? bits.crystal : bits.dot, p.x, p.y, star ? 7 : r); }
            g.globalAlpha = 0.95;
            for (const p of lumps) at(bits.dot, p.x, p.y, p.r * 1.15);
        }
        // Powder flying up where something broke.
        function puff(x, y, r) {
            const c = dark ? '255,255,255' : '176,196,222';
            const el = div(sky, `position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:radial-gradient(circle, rgba(${c},0.75), rgba(${c},0) 70%);`);
            const a = el.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 480, easing: 'ease-out', fill: 'forwards' });
            a.onfinish = () => { a.cancel(); el.remove(); };
        }

        // ── Snowballs ──
        // held: on the pointer, as on a spring. air: flying. roll: on a module's top edge (bed), or
        // the window's floor (bed null). rest: lying there; its element is then in the module's own
        // box, so it scrolls with it without any script.
        class Ball {
            constructor(x, y) {
                Object.assign(this, { x, y, vx: 0, vy: 0, area: 0, r: 0, rot: rand(0, TAU), spin: 0, flat: 0, bed: null, bx: 0, state: 'held', kicked: 0, trail: 0, melt: 0 });
                this.el = div(sky, 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;will-change:transform;');
                this.el.append(picture(44, 44, 22, 22, g => sphere(g, 0, 0, 20)));
                // Dents, so that it can be seen to roll.
                this.marks = picture(44, 44, 22, 22, g => {
                    for (const [px, py, r] of [[-8, -6, 3.4], [6, -11, 2.2], [10, 4, 3], [-3, 9, 2.6], [-12, 5, 1.8], [2, -1, 1.7]]) {
                        g.beginPath(); g.arc(px, py, r, 0, TAU); g.fillStyle = 'rgba(150, 176, 210, 0.3)'; g.fill();
                        g.beginPath(); g.arc(px + 0.7, py + 0.8, r * 0.75, 0, TAU); g.fillStyle = 'rgba(255, 255, 255, 0.6)'; g.fill();
                    }
                });
                this.el.append(this.marks);
                this.el.addEventListener('pointerdown', ev => { if (!ev.button) grab(ev, this); });
                this.el.addEventListener('mousedown', ev => ev.preventDefault());
                balls.push(this);
                this.grow(0);
            }
            // More snow on it. What it cannot take crumbles off.
            grow(area) {
                const over = this.area + area - BALL;
                this.area = Math.min(BALL, this.area + area);
                this.r = Math.sqrt(this.area / Math.PI) * 1.12;
                if (over > 6) for (let k = 0; k < 2; k++) lump(this.x + rand(-1, 1) * this.r, this.y + this.r * 0.6, this.vx * 0.3 + rand(-60, 60), -rand(20, 90), over / 2, this.bed);
            }
            // The snow it goes through, on whatever module: from x0 to where it is.
            gather(x0) {
                for (const b of beds) {
                    if (Math.abs(this.y - b.edge.y + 2) > this.r + 9) continue;
                    const n = clamp(Math.ceil(Math.abs(this.x - x0) / 9), 1, 30);
                    let got = 0;
                    for (let k = 1; k <= n; k++) got += b.take(x0 + (this.x - x0) * k / n - b.edge.x, 8 + this.r * 0.7);
                    if (got) this.grow(got * PACK);
                }
            }
            step(dt) {
                const x0 = this.x, y0 = this.y;
                this.kicked -= dt;
                this.flat -= this.flat * Math.min(1, dt * 11);
                if (this.state === 'held') {
                    // A bigger one is heavier: it lags and swings more.
                    const w = 40 - this.r * 0.75;
                    for (let k = 0; k < 2; k++) {
                        this.vx += (w * w * (cur.x - this.x) - 1.5 * w * this.vx) * dt / 2;
                        this.vy += (w * w * (cur.y - this.y) - 1.5 * w * this.vy) * dt / 2;
                        this.x += this.vx * dt / 2; this.y += this.vy * dt / 2;
                    }
                    this.spin += (this.vx / (this.r + 12) - this.spin) * Math.min(1, dt * 6);
                    this.gather(x0);
                } else if (this.state === 'air') this.fly(dt, x0, y0);
                else if (this.state === 'roll') this.roll(dt);
                if (this.state === 'gone' || this.state === 'rest') return;
                this.rot += this.spin * dt;
                if (this.state !== 'held' || Math.hypot(this.vx, this.vy) > 200) this.bump();
                this.draw();
            }
            draw() {
                const k = this.area < 14 ? 0 : this.r / 20, f = this.flat;
                this.el.style.transform = `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px) scale(${(k * (1 + f)).toFixed(3)}, ${(k * (1 - f)).toFixed(3)})`;
                this.marks.style.transform = `rotate(${this.rot.toFixed(2)}rad)`;
            }
            fly(dt, x0, y0) {
                const thin = Math.exp(-0.22 * dt), r = this.r;
                this.vx *= thin; this.vy = Math.min(this.vy * thin + G * dt, 2600);
                this.x += this.vx * dt; this.y += this.vy * dt;
                const v = Math.hypot(this.vx, this.vy);
                if (v > 500) blow(this.x, this.y, this.vx, this.vy, 40 + r, dt);
                if (v > 850 && (this.trail -= dt) < 0) { this.trail = 0.035; lump(this.x + rand(-r, r) * 0.6, this.y + rand(-r, r) * 0.6, this.vx * 0.35, this.vy * 0.35, rand(3, 7)); }
                // The window's sides.
                if ((this.x < r && this.vx < 0) || (this.x > W - r && this.vx > 0)) {
                    this.x = clamp(this.x, r, W - r);
                    if (Math.abs(this.vx) > BREAK * 1.15) { this.smash(null, Math.abs(this.vx), -Math.sign(this.vx), 0); return; }
                    this.vx *= -0.42; this.spin *= -0.5; this.crumbs(3);
                }
                if (this.vy <= 0) return;
                // The modules' top edges, from above; then the floor.
                let bed = null, floor = H;
                for (const b of beds) {
                    const x = this.x - b.edge.x;
                    if (x < b.a - b.rl * 0.6 || x > b.b + b.rr * 0.6) continue;
                    const top = b.edge.y + b.top(x);
                    if (y0 + r <= top + 6 && this.y + r >= top && top < floor) { floor = top; bed = b; }
                }
                if (this.y + r < floor) return;
                const hit = this.vy;
                this.y = floor - r;
                if (hit > BREAK) { this.smash(bed, hit, 0, -1); return; }
                if (bed) bed.dent(this.x - bed.edge.x, r, hit);
                this.spin = this.vx / (r || 1);
                if (hit > 150) {
                    this.vy = -hit * (bed ? 0.36 : 0.44); this.vx *= 0.9;
                    this.flat = Math.min(0.32, hit / 2600);
                    this.crumbs(Math.round(hit / 260));
                } else { this.state = 'roll'; this.vy = 0; this.bed = bed; this.bx = bed ? this.x - bed.edge.x : 0; }
            }
            roll(dt) {
                const b = this.bed;
                if (b && !b.shown) { this.fall(); return; }
                const slope = b ? b.slope(this.bx) : 0, snow = b ? b.depth(this.bx) : 0;
                const slow = (b ? 55 + snow * 8 : 130) * dt;
                this.vx += G * 0.55 * slope * dt;
                this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), slow);
                this.spin = this.vx / (this.r || 1);
                if (b) {
                    this.bx += this.vx * dt; this.x = b.edge.x + this.bx;
                    this.y += (b.edge.y + b.top(this.bx) - this.r - this.y) * Math.min(1, dt * 22);
                    if (Math.abs(this.vx) > 15 && this.area < BALL) this.grow(b.take(this.bx, 3 + this.r * 0.55, 0.6) * 0.9);
                    if (Math.abs(slope) > 0.9 || this.bx < 0 || this.bx > b.edge.w) { this.vx += Math.sign(slope || this.vx) * 25; this.fall(); return; }
                } else {
                    this.x += this.vx * dt; this.y = H - this.r;
                    if ((this.x < this.r && this.vx < 0) || (this.x > W - this.r && this.vx > 0)) this.vx *= -0.4;
                }
                if (Math.abs(this.vx) < 5 && !slope) this.rest();
            }
            rest() {
                this.state = 'rest'; this.vx = this.vy = this.spin = this.flat = 0;
                if (this.bed) { this.bed.balls.append(this.el); this.x = this.bx; this.y = this.bed.top(this.bx) - this.r; this.draw(); this.follow(); } else this.draw();
                this.melt = setTimeout(() => this.thaw(), this.bed ? 16000 : 7000);
            }
            // Lying in a module's box: where that is in the window now.
            follow() { if (this.state === 'rest' && this.bed) { this.x = this.bed.edge.x + this.bx; this.y = this.bed.edge.y + this.bed.top(this.bx) - this.r; } }
            // Off whatever it was lying on.
            fall() { this.leave(); this.state = 'air'; this.bed = null; wake(); }
            leave() {
                clearTimeout(this.melt); this.thawing?.cancel(); this.thawing = null;
                if (this.state === 'rest') { this.follow(); sky.append(this.el); this.draw(); }
            }
            thaw() {
                if (this.state !== 'rest') return;
                this.thawing = this.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, easing: 'ease-in' });
                this.thawing.onfinish = () => { if (this.bed?.pic) { this.bed.add(this.bx, this.area * 0.7, 10 + this.r * 1.4, true); wake(); } this.end(); };
            }
            end() {
                this.state = 'gone'; clearTimeout(this.melt); this.el.remove();
                balls = balls.filter(b => b !== this);
                if (held === this) held = null;
            }
            crumbs(n) {
                for (; n > 0 && this.area > 60; n--) {
                    const a = rand(4, 11);
                    this.area -= a;
                    lump(this.x + rand(-0.8, 0.8) * this.r, this.y + this.r * 0.8, this.vx * 0.4 + rand(-90, 90), -rand(40, 150), a, this.bed);
                }
                this.grow(0);
            }
            // It breaks up, against a surface facing (nx, ny): some stays where it hit, and the rest flies.
            smash(bed, hit, nx, ny) {
                const { x, y, r, area } = this, n = clamp(Math.round(area / 26), 5, 22);
                if (bed) {
                    const bx = x - bed.edge.x;
                    bed.loosen(bx, r * 1.8, this.vx * 0.2, -hit * 0.12, 6, 0.7);
                    bed.add(bx, area * 0.4, 12 + r * 1.5, true);
                }
                for (let k = 0; k < n; k++) {
                    const a = rand(-1.35, 1.35), v = rand(0.08, 0.36) * hit;
                    lump(x + rand(-0.7, 0.7) * r, y + rand(-0.7, 0.4) * r, (nx * Math.cos(a) - ny * Math.sin(a)) * v + this.vx * (nx ? 0 : 0.35), (ny * Math.cos(a) + nx * Math.sin(a)) * v + (nx ? this.vy * 0.3 : 0), area * 0.6 / n, bed);
                }
                puff(x + nx * -r, y + (ny ? r * 0.5 : 0), r * 1.5);
                this.end();
            }
            // Into a snowman, or another ball.
            bump() {
                const v = Math.hypot(this.vx, this.vy);
                if (v > 130) for (const b of beds) for (const m of b.men) {
                    if (!m.up || Math.abs(this.x - b.edge.x - m.x) > this.r + 7 * m.k || this.y + this.r < b.edge.y - 30 * m.k || this.y - this.r > b.edge.y) continue;
                    b.topple(m, this.vx, this.vy);
                    if (this.state !== 'held') this.vx *= 0.55;
                }
                for (const o of balls) {
                    if (o === this || o.state === 'held' || o.state === 'gone') continue;
                    o.follow();
                    const dx = o.x - this.x, dy = o.y - this.y, d = Math.hypot(dx, dy) || 1, near = this.r + o.r;
                    if (d >= near) continue;
                    const nx = dx / d, ny = dy / d, rush = (this.vx - o.vx) * nx + (this.vy - o.vy) * ny;
                    if (rush <= 0) continue;
                    if (rush > BREAK) { o.leave(); o.vx += this.vx * 0.5; o.smash(null, rush, nx, ny); if (this.state !== 'held') { this.smash(null, rush, -nx, -ny); return; } continue; }
                    const mine = this.state === 'held' ? 0 : o.area / (o.area + this.area), j = 1.35 * rush;
                    if (this.state === 'roll' && Math.abs(this.vx) + Math.abs(o.vx) < 12) continue;
                    if (o.state !== 'air') o.fall();
                    this.vx -= j * mine * nx; this.vy -= j * mine * ny;
                    o.vx += j * (1 - mine) * nx; o.vy += j * (1 - mine) * ny - 30;
                    o.x += nx * (near - d); o.y += ny * (near - d);
                    if (rush > 250) this.crumbs(3);
                    wake();
                }
            }
        }
        // Pressed on a snowball, or (ball null) on a drift: a new one is made of the snow there.
        function grab(e, ball, bed) {
            if (held || still) return;
            e.preventDefault(); e.stopPropagation();
            onMove(e);
            if (!ball) {
                if (balls.length >= BALLS) balls.find(b => b.state === 'rest')?.end();
                if (balls.length >= BALLS) balls[0].end();
                ball = new Ball(e.clientX, clamp(e.clientY, bed.edge.y - 8, bed.edge.y));
                ball.grow(bed.take(e.clientX - bed.edge.x, 20) * PACK + cur.heap.reduce((a, q) => a + TAU / 2 * q.r * q.r, 0));
                cur.heap = []; drawHeap();
            } else ball.leave();
            dropHeap(0);
            held = ball; cur.trail = []; ball.state = 'held'; ball.bed = null; ball.vx = ball.vy = 0; ball.id = e.pointerId;
            // The pointer's events go to an element of our own, so nothing of the page is clicked.
            try { grip.setPointerCapture(e.pointerId); } catch { /* it is up already */ }
            wake();
        }
        // Thrown as fast as the flick was: a hand slows down just before it lets go, so it is the
        // quickest stretch of the last moments that counts, the less the longer ago it was.
        function letGo(e) {
            if (!held || (e?.pointerId !== undefined && e.pointerId !== held.id)) return;
            const b = held, now = e?.timeStamp ?? performance.now(), way = cur.trail;
            let vx = b.vx, vy = b.vy, best = Math.hypot(vx, vy);
            for (let j = 1; j < way.length; j++) for (let i = 0; i < j; i++) {
                const dt = way[j].t - way[i].t, k = clamp(1.4 - (now - way[j].t) / 100) / dt * 1000;
                if (dt < 24 || dt > 80 || !(k > 0)) continue;
                const x = (way[j].x - way[i].x) * k, y = (way[j].y - way[i].y) * k, v = Math.hypot(x, y);
                if (v > best) { best = v; vx = x; vy = y; }
            }
            held = null; cur.trail = [];
            if (b.area < 14) { b.end(); return; }
            const k = Math.min(1.1, 2400 / (best || 1));
            b.vx = vx * k; b.vy = vy * k; b.state = 'air'; b.kicked = 0.3;
            wake();
        }

        // ── The pointer ──
        function cursorKind(el) {
            if (!(el instanceof Element)) return 'arrow';
            const c = getComputedStyle(el).cursor;
            if (c === 'pointer') return 'hand';
            if (c === 'text' || c === 'vertical-text') return 'text';
            if (c === 'none') return 'none';
            if (c === 'auto') {
                if (el.isContentEditable || el.localName === 'textarea' || (el.localName === 'input' && !/^(checkbox|radio|range|color|file|image|button|submit|reset)$/.test(el.type))) return 'text';
                return el.closest('a[href]') ? 'hand' : 'arrow';
            }
            return c === 'default' ? 'arrow' : 'other';
        }
        function onMove(e) {
            if (still || (e.pointerType === 'touch' && !held)) return;
            const dt = (e.timeStamp - cur.at) / 1000;
            if (dt > 0 && dt < 0.1) {
                const k = Math.min(1, dt / 0.03);
                cur.evx += ((e.clientX - cur.x) / dt - cur.evx) * k; cur.evy += ((e.clientY - cur.y) / dt - cur.evy) * k;
            } else if (dt) cur.evx = cur.evy = 0;
            if (!cur.in) { cur.ox = e.clientX; cur.oy = e.clientY; }
            cur.x = e.clientX; cur.y = e.clientY; cur.at = e.timeStamp;
            if (held) cur.trail = [...cur.trail.filter(p => cur.at - p.t < 200), { t: cur.at, x: cur.x, y: cur.y }];
            if (e.pointerType !== 'touch') {
                cur.in = true;
                if (cur.heap.length) pile.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
                if (e.target !== cur.target && !held) {
                    cur.target = e.target;
                    const kind = cursorKind(e.target);
                    // A new shape (a hand over a link): what was on the old one falls off.
                    if (kind !== cur.kind) { dropHeap(0.4); cur.kind = kind; }
                }
                if (!giftTimer) gift();
            }
            wake();
        }
        function onLeave(e) { if (!e.relatedTarget && !held) { dropHeap(1); cur.in = false; cur.target = null; } }
        // A press shakes the snow off the button that was pressed.
        function onPress(e) {
            if (still || !(e.target instanceof Element)) return;
            const b = beds.find(b => b.edge.w <= 320 && b.edge.h <= 140 && b.el.contains(e.target));
            if (b) b.shed(-70);
        }
        // Now and then a flake comes down where the pointer is, so its heap grows. Not while it has
        // been left alone for long, so that then nothing runs.
        function gift() {
            clearTimeout(giftTimer);
            giftTimer = 0;
            if (!running || still || !cur.in || document.hidden || performance.now() - cur.at > 25000) return;
            giftTimer = setTimeout(gift, rand(700, 1500));
            if (held || cur.kind === 'none' || cur.heap.length >= HEAP - 3 || cur.y < 40) return;
            const f = flake(rand(1.5, 2.5)), s = SUPPORT[cur.kind] || SUPPORT.other;
            f.extra = true;
            f.live = { x: cur.x + rand(-45, 45), y: Math.max(-6, cur.y - rand(110, 210)), vx: 0, vy: f.v, a: 0, aim: true, to: rand(s.a, s.b) };
            f.rel = f.live.y - cur.y;
            f.el.style.display = 'none';
            wake();
        }
        // The highest place a flake of radius r can rest at x on the pointer (on its edge, or on snow
        // already there, if it would not roll off), from the hot spot; Infinity: nowhere.
        function restOn(list, x, r) {
            const s = SUPPORT[cur.kind] || SUPPORT.other;
            let y = x >= s.a && x <= s.b ? s.y(x) - r : Infinity;
            for (const q of list) {
                const d = Math.abs(q.dx - x), rr = q.r + r;
                if (d < 0.8 * rr) y = Math.min(y, q.dy - Math.sqrt(rr * rr - d * d));
            }
            return y;
        }
        // Whether a flake at (x, y) lands on the pointer now; f.rel: how far below it was last frame.
        function onPointer(f, x, y) {
            const dx = x - cur.x, dy = y - cur.y, was = f.rel;
            f.rel = dy;
            if (!cur.in || held || cur.kind === 'none' || cur.heap.length >= HEAP || dx < -14 || dx > 20 || dy < -45 || dy > 30) return false;
            const r = Math.min(f.r, 2.5);
            let rest = restOn(cur.heap, dx, r), at = dx;
            if (!(rest > -17 && rest !== Infinity && was !== undefined && was <= rest + 0.5 && dy >= rest - 0.5)) return false;
            // It rolls down the side of the snow it landed on, so the heap is a mound and not a
            // tower; on the pointer itself it sticks.
            for (let k = 0; k < 16; k++) {
                const [y, x] = [at - 1, at + 1].map(x => [restOn(cur.heap, x, r), x]).filter(([y]) => y !== Infinity).sort((p, q) => q[0] - p[0])[0] || [rest];
                if (y - rest < (rest === restOn([], at, r) ? 1.05 : 0.22)) break;
                rest = y; at = x;
            }
            cur.heap.push({ dx: at, dy: rest, r });
            drawHeap();
            return true;
        }
        // Its outline round all of it first, then the snow over that, so it reads as one lump.
        function drawHeap() {
            const g = pile.getContext('2d');
            g.clearRect(-24, -40, 60, 60);
            for (const [grow, c] of [[1.1, dark ? 'rgba(255,255,255,0.35)' : 'rgba(110, 138, 176, 0.75)'], [0.35, dark ? '#f4f8fd' : '#ffffff']]) {
                g.beginPath();
                for (const q of cur.heap) { g.moveTo(q.dx + q.r + grow, q.dy); g.arc(q.dx, q.dy, q.r + grow, 0, TAU); }
                g.fillStyle = c; g.fill();
            }
            pile.style.display = cur.heap.length ? '' : 'none';
            pile.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
        }
        function release(q, vx, vy) { lump(cur.x + q.dx, cur.y + q.dy, vx * rand(0.8, 1.05) + rand(-22, 22), vy * rand(0.8, 1.05) - rand(10, 45), q.r * q.r * 4); }
        function dropHeap(k) {
            if (!cur.heap.length) return;
            for (const q of cur.heap) release(q, cur.vx * k, cur.vy * k);
            cur.heap = [];
            drawHeap();
        }
        function pointer(dt, now) {
            const c = cur, live = now - c.at < 45, k = Math.min(1, dt / 0.04), x0 = c.ox, y0 = c.oy;
            // Its velocity (none once it stops sending moves), and how sharply that changes.
            const pvx = c.vx, pvy = c.vy;
            c.vx += ((live ? c.evx : 0) - c.vx) * k; c.vy += ((live ? c.evy : 0) - c.vy) * k;
            c.ox = c.x; c.oy = c.y;
            const jerk = Math.hypot(c.vx - pvx, c.vy - pvy) / dt, speed = Math.hypot(c.vx, c.vy);
            if (!c.in || held) return;
            // A jerk throws its snow off (the top first: it holds on less), and so does a rush of
            // air. Snow that lay on snow that went goes too.
            if (c.heap.length && (jerk > GRIP * 0.55 || speed > 3000)) {
                const keep = [], lost = [];
                for (const q of c.heap.slice().sort((a, b) => b.dy - a.dy)) {
                    const off = jerk > GRIP * (1 - 0.4 * clamp(-q.dy / 14)) * rand(0.8, 1.5) || (speed > 3000 && Math.random() < 0.1);
                    const rest = off ? Infinity : restOn(keep, q.dx, q.r);
                    (rest !== Infinity && Math.abs(rest - q.dy) < 1.5 ? keep : lost).push(q);
                }
                if (lost.length) { c.heap = keep; for (const q of lost) release(q, pvx, pvy); drawHeap(); }
            }
            if (c.x === x0 && c.y === y0) return;
            if (speed > 220) blow(c.x, c.y, c.vx, c.vy, 55, dt);
            if (speed < SWEEP) return;
            // Fast through a drift: it sweeps the snow it crosses off.
            for (const b of beds) {
                const e = b.edge;
                if (Math.min(y0, c.y) > e.y + 1 || Math.max(y0, c.y) + 14 < e.y - 5 || Math.max(x0, c.x) < e.x || Math.min(x0, c.x) > e.x + e.w) continue;
                const n = clamp(Math.ceil(Math.hypot(c.x - x0, c.y - y0) / 12), 1, 12);
                for (let i = 1; i <= n; i++) {
                    const x = x0 + (c.x - x0) * i / n - e.x, y = y0 + (c.y - y0) * i / n;
                    if (y <= e.y + 1 && y + 14 >= e.y - b.depth(x)) b.loosen(x + 3, 9, c.vx * 0.35, c.vy * 0.25, 3);
                }
            }
            // And it kicks a snowball lying there.
            if (speed > 750) for (const b of balls) {
                if (b.state === 'gone' || b.kicked > 0) continue;
                b.follow();
                const dx = c.x - x0, dy = c.y - y0, u = clamp(((b.x - x0) * dx + (b.y - y0) * dy) / (dx * dx + dy * dy || 1));
                if (Math.hypot(b.x - x0 - dx * u, b.y - y0 - dy * u) > b.r + 3) continue;
                b.fall(); b.kicked = 0.3;
                b.vx += clamp(c.vx * 0.55, -900, 900); b.vy += clamp(c.vy * 0.55, -800, 500) - 90;
                b.crumbs(3);
            }
        }

        // ── Flakes: each one's whole fall is one animation ──
        // Unless it is blown aside, or falls for the pointer (live): then it is worked out each frame,
        // until it falls quietly again.
        const howMany = () => still ? 0 : clamp(Math.round(W * H / FLAKE_AREA), ...FLAKES);
        // On a light page a flake is a pale blue-grey, as against a bright sky (white would vanish).
        const powder = () => dark ? '255,255,255' : '146,171,205';
        function flake(r = rand(1.5, 3.2)) {
            const f = { r, v: 20 + r * 11, alpha: rand(0.6, 0.95), star: r > 2.5 && Math.random() < 0.3, el: null, anim: null, to: null, live: null, rel: undefined, extra: false }, c = powder();
            f.el = div(sky, `position:absolute;left:${-r}px;top:${-r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;opacity:${f.alpha.toFixed(2)};`
                + (f.star ? '' : `background:radial-gradient(circle, rgba(${c},1) 38%, rgba(${c},0) 72%);`));
            if (f.star) f.el.append(picture(14, 14, 7 - r, 7 - r, crystal));
            flakes.push(f);
            return f;
        }
        const path = (f, s) => [f.x + f.wind * s + f.sway * (Math.sin(f.phase + f.pace * s) - Math.sin(f.phase)), f.y + f.v * s];
        const where = (f, now) => f.live ? [f.live.x, f.live.y] : path(f, (now - f.t0) / 1000);
        // Down from (x, y), swaying, to the first module on the way or the foot of the window; then
        // it starts again from the top.
        function drop(f, x, y) {
            Object.assign(f, { x, y, sway: rand(6, 16), pace: rand(0.8, 1.4), phase: rand(0, TAU), wind: rand(-7, 9), to: null, live: null });
            let end = (H + 12 - y) / f.v;
            for (const b of beds) {
                const s = (b.edge.y - 2 - y) / f.v;
                if (s < 0.1 || s >= end || b.edge.y > H) continue;
                const bx = path(f, s)[0] - b.edge.x;
                if (bx > b.a && bx < b.b) { end = Math.max(0.1, s + (2 - b.depth(bx)) / f.v); f.to = { bed: b, x: bx, y: b.edge.y }; }
            }
            end = Math.max(0.1, end);
            const way = [], at = s => { const [px, py] = path(f, s); return `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`; };
            for (let s = 0; s < end; s += 0.7) way.push({ transform: at(s), offset: s / end });
            way.push({ transform: at(end), offset: 1 });
            quiet(f);
            f.el.style.display = '';
            f.t0 = performance.now();
            f.anim = f.el.animate(way, { duration: end * 1000, fill: 'forwards' });
            f.anim.onfinish = () => {
                // Landed, if the module is still where it was.
                const b = f.to?.bed;
                if (b?.shown && Math.abs(b.edge.y - f.to.y) < 5) { b.add(f.to.x, GAIN * f.r / 2.3, WIDE); if (!raf) b.draw(); }
                again(f);
            };
        }
        function quiet(f) { if (f.anim) { f.anim.onfinish = null; f.anim.cancel(); f.anim = null; } }
        function again(f) { if (f.extra) lose(f); else drop(f, rand(-10, W + 10), rand(-60, -8)); }
        function lose(f) { quiet(f); f.el.remove(); flakes = flakes.filter(o => o !== f); }
        // Something going (vx, vy) at (x, y) takes the flakes within R px along a little.
        function blow(x, y, vx, vy, R, dt) {
            const now = performance.now();
            for (const f of flakes) {
                const [fx, fy] = where(f, now), d = Math.hypot(fx - x, fy - y);
                if (d > R) continue;
                if (!f.live) { quiet(f); f.live = { x: fx, y: fy, vx: f.wind, vy: f.v, a: 1 }; f.to = null; f.el.style.display = 'none'; }
                const k = (1 - d / R) * dt * 6;
                f.live.aim = false;
                f.live.vx = clamp(f.live.vx + vx * k * 0.5, -420, 420); f.live.vy = clamp(f.live.vy + vy * k * 0.35, -300, 420);
            }
        }
        function drift(f, dt) {
            const p = f.live, y0 = p.y;
            p.a = Math.min(1, p.a + dt * 2);
            if (p.aim) {
                const dy = cur.y - p.y;
                if (!cur.in || held || dy < -6) p.aim = false;
                else p.vx += (clamp((cur.x + p.to - p.x) * 2.4, -110, 110) - p.vx) * Math.min(1, dt * 3.5);
            } else p.vx -= p.vx * Math.min(1, dt * 1.6);
            p.vy += (f.v * (p.aim ? 1.6 : 1) - p.vy) * Math.min(1, dt * 2.5);
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.y > H + 8) { again(f); return; }
            if (!p.aim) for (const b of beds) { // (one for the pointer falls past in front)
                const x = p.x - b.edge.x, top = b.edge.y - (x > b.a && x < b.b ? b.depth(x) : NaN);
                if (y0 <= top + 1 && p.y >= top) { b.add(x, GAIN * f.r / 2.3, WIDE); again(f); return; }
            }
            if (!p.aim && Math.abs(p.vx) < 14 && Math.abs(p.vy - f.v) < 9) drop(f, p.x, p.y);
        }
        // Modules came, went or moved, or the window changed: those in the air get a new way down.
        function redirect() {
            const now = performance.now();
            for (const f of flakes.slice()) if (!f.live) { const [x, y] = where(f, now); if (y < H) drop(f, x, y); else again(f); }
        }
        // As many flakes as the window's size asks for.
        function snowfall() {
            const all = flakes.filter(f => !f.extra);
            for (const f of all.splice(howMany())) lose(f);
            for (let n = howMany() - all.length; n > 0; n--) drop(flake(), rand(0, W), rand(-20, H));
        }

        // ── Pictures: a snowflake, a snowball, a snowman, the lights ──
        function crystal(g) {
            g.strokeStyle = dark ? 'rgba(255,255,255,0.95)' : 'rgba(112, 143, 184, 0.95)';
            g.lineWidth = 1; g.lineCap = 'round';
            for (let k = 0; k < 6; k++) {
                g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -5.8);
                g.moveTo(0, -2.7); g.lineTo(-1.6, -4.1); g.moveTo(0, -2.7); g.lineTo(1.6, -4.1); g.stroke();
                g.rotate(TAU / 6);
            }
        }
        function sphere(g, x, y, r) {
            const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
            s.addColorStop(0, '#ffffff'); s.addColorStop(0.65, '#f3f7fc'); s.addColorStop(1, '#c6d6e9');
            g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = s; g.fill();
            if (!dark) { g.lineWidth = clamp(r / 14, 0.7, 1.5); g.strokeStyle = 'rgba(120, 148, 188, 0.7)'; g.stroke(); }
        }
        // Standing on (0, 0), 32 px tall; with a hat, or (the small one) a red bobble cap.
        function snowman(g, hat) {
            const line = (w, c, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
            line(1.1, '#7a5636', -5, -12, -12, -17); line(1.1, '#7a5636', 5, -12, 12, -16);
            line(0.9, '#7a5636', -10, -15.6, -10.4, -18.6); line(0.9, '#7a5636', 10, -14.8, 12.6, -13.4);
            sphere(g, 0, -7, 8); sphere(g, 0, -18.5, 5.8);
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
        const lighter = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
        // Lights round the element, or standing along its top edge: one picture of the string, and
        // one of each group's glow, which fades in and out.
        function lights(e, ring, rl, rr) {
            const bulbs = [], line = new Path2D();
            let w, h, ox, oy;
            if (ring) {
                const cx = e.w / 2, cy = e.h / 2, R = Math.max(e.w, e.h) / 2 + 7, n = clamp(Math.round(TAU * R / 24), 10, 30);
                line.arc(cx, cy, R, 0, TAU);
                for (let k = 0; k < n; k++) {
                    const a = k / n * TAU - Math.PI / 2;
                    bulbs.push([cx + R * Math.cos(a), cy + R * Math.sin(a), a - Math.PI / 2 + (k % 2 ? 0.14 : -0.14)]);
                }
                w = h = 2 * R + 64; ox = w / 2 - cx; oy = h / 2 - cy;
            } else {
                const x0 = Math.max(10, rl * 0.75), x1 = e.w - Math.max(10, rr * 0.75), n = Math.max(2, Math.round((x1 - x0) / 30));
                if (x1 - x0 < 30) return [];
                line.moveTo(x0, -0.5); line.lineTo(x1, -0.5);
                for (let k = 0; k <= n; k++) bulbs.push([x0 + (x1 - x0) * k / n, 0.5, Math.PI + (k % 2 ? 0.2 : -0.2)]);
                // Not past the window's right side: the page could be scrolled sideways for it.
                w = e.w + 20 + clamp(W - e.x - e.w, 0, 20); h = 60; ox = 20; oy = 40;
            }
            const each = (g, group, draw) => bulbs.forEach(([x, y, a], i) => {
                if (group !== null && i % GLOWS !== group) return;
                g.save(); g.translate(x, y); g.rotate(a); draw(g, BULBS[i % BULBS.length]); g.restore();
            });
            const string = picture(w, h, ox, oy, g => {
                g.lineWidth = 1.4; g.lineCap = 'round'; g.strokeStyle = dark ? 'rgba(70, 102, 78, 0.9)' : 'rgba(30, 62, 40, 0.85)'; g.stroke(line);
                g.globalAlpha = 0.85;
                each(g, null, bulb);
            });
            const glows = Array.from({ length: GLOWS }, (_, k) => {
                const c = picture(w, h, ox, oy, g => each(g, k, glow));
                c.style.opacity = 0.75;
                if (!still) c.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 1700 + k * 520, delay: -k * 900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
                return c;
            });
            return [...glows, string];
        }
        // A bulb hanging from its socket at (0, 0), 14 px long, and its glow.
        function bulb(g, c) {
            const glass = g.createRadialGradient(-1.2, 7.5, 0.4, 0, 8, 6.5);
            glass.addColorStop(0, '#ffffff'); glass.addColorStop(0.28, lighter(c, 0.45)); glass.addColorStop(1, c);
            g.beginPath(); g.moveTo(-2.4, 3.6);
            g.bezierCurveTo(-4.9, 6.6, -4.3, 12, 0, 13.6); g.bezierCurveTo(4.3, 12, 4.9, 6.6, 2.4, 3.6); g.closePath();
            g.fillStyle = glass; g.fill();
            g.lineWidth = 0.6; g.strokeStyle = 'rgba(0,0,0,0.22)'; g.stroke();
            g.fillStyle = '#2a4a33'; g.fillRect(-2.7, 0, 5.4, 4.2);
            g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-1.9, 0.6, 1.1, 3);
        }
        function glow(g, c) {
            const r = g.createRadialGradient(0, 9, 0, 0, 9, 20), k = dark ? ['b0', '48'] : ['60', '28'];
            r.addColorStop(0, c + k[0]); r.addColorStop(0.35, c + k[1]); r.addColorStop(1, c + '00');
            g.fillStyle = r; g.fillRect(-20, -11, 40, 40);
        }

        // ── Each frame, while something moves ──
        function wake() { if (!raf && running && sky) { last = 0; raf = requestAnimationFrame(step); } }
        function step(now) {
            raf = 0;
            if (!running) return;
            const dt = last ? clamp((now - last) / 1000, 0.001, 0.034) : 1 / 60;
            last = now;
            // The page first (it is only read here), then everything else.
            const chasing = now < chaseTo;
            if (chasing) {
                const full = now > checkAt;
                if (full) checkAt = now + 120;
                if (place(full)) { moved = true; chaseTo = Math.max(chaseTo, now + 200); }
            } else if (moved) { moved = false; place(true); redirect(); seek(true); }
            let busy = chasing || moved;
            if (!still) {
                pointer(dt, now);
                for (const b of balls.slice()) if (b.state !== 'rest') b.step(dt);
                lumps = lumps.filter(p => tumble(p, dt));
                for (const f of flakes.slice()) {
                    if (f.live) drift(f, dt);
                    const [x, y] = where(f, now);
                    if (flakes.includes(f) && onPointer(f, x, y)) again(f);
                }
                drawAir();
                busy ||= now - cur.at < 160 || lumps.length > 0 || balls.some(b => b.state !== 'rest') || flakes.some(f => f.live);
            }
            for (const b of beds) {
                if (b.sliding) b.slide();
                if (b.dirty) b.draw();
                busy ||= b.sliding;
            }
            if (busy) raf = requestAnimationFrame(step);
        }

        // ── Keeping up with the page ──
        // Where the marked elements and the modules are now; true if any moved. All of them are read
        // before any is written, so that the browser lays the page out once.
        function place(full) {
            const origin = ground.getBoundingClientRect(), all = [...spots.values()], was = all.map(s => s.edge.y);
            for (const s of all) s.read(full);
            let any = false;
            all.forEach((s, i) => { any = s.write(origin, full) || Math.abs(s.edge.y - was[i]) > 0.5 || any; });
            beds = all.filter(s => s.snowy && s.shown && s.pic);
            return any;
        }
        // Something may be moving: every frame, until it has kept still for a while.
        function chase() { chaseTo = performance.now() + 350; wake(); }
        // Once a second: the marked elements there are now, light or dark, how many flakes.
        function look() {
            if (document.hidden || !document.body) return;
            if (!ground.isConnected) html.append(ground, sky);
            const was = dark;
            dark = isDark();
            if (was !== dark) repaint();
            const marked = new Set(document.querySelectorAll('[data-holiday-decor]'));
            for (const el of marked) if (!spots.has(el)) spots.set(el, new Spot(el));
            for (const [el, s] of spots) {
                if (el.isConnected && (s.snowy || marked.has(el))) continue;
                if (s.snowy && s.shown) s.burst();
                forget(s);
            }
            if (place(true)) redirect();
            snowfall();
            if (looks++ < 4 || looks % 3 === 0) seek();
        }
        // Everything drawn for a light page is drawn again for a dark one, or the other way.
        function repaint() {
            for (const f of flakes.slice()) lose(f);
            for (const b of balls.slice()) b.end();
            lumps = []; bits = null;
            if (pile) { drawHeap(); drawAir(); }
        }
        function size() {
            W = html.clientWidth; H = window.innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
        }

        function build() {
            if (sky || !running) return;
            const over = 'pointer-events:none;margin:0;padding:0;border:0;z-index:2147483000;';
            ground = document.createElement('div'); sky = document.createElement('div');
            ground.style.cssText = `position:absolute;left:0;top:0;width:0;height:0;${over}`;
            sky.style.cssText = `position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;contain:strict;${over}`;
            for (const e of [ground, sky]) { e.className = 'holiday-layer'; e.setAttribute('aria-hidden', 'true'); }
            css = document.createElement('style');
            css.textContent = '@media print { .holiday-layer { display: none !important; } }';
            document.head.append(css);
            html.append(ground, sky);
            const on = { signal: life.signal, passive: true, capture: true };
            const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
            const calm = () => { still = !!motion?.matches; if (still) { repaint(); cur.heap = []; if (pile) drawHeap(); } };
            motion?.addEventListener?.('change', () => { calm(); look(); }, { signal: life.signal });
            size();
            pile = picture(60, 60, 24, 40, () => {});
            pile.style.display = 'none'; pile.style.willChange = 'transform';
            air = document.createElement('canvas');
            air.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;';
            sky.append(air, pile);
            grip = div(sky, 'position:absolute;width:0;height:0;cursor:grabbing;');
            calm(); look();
            let later = 0;
            window.addEventListener('resize', () => { size(); chase(); clearTimeout(later); later = setTimeout(() => running && (look(), redirect()), 200); }, on);
            document.addEventListener('scroll', chase, on);
            document.addEventListener('click', () => { chase(); moved = true; }, on);
            document.addEventListener('visibilitychange', look, on);
            document.addEventListener('pointermove', onMove, on);
            document.addEventListener('pointerout', onLeave, on);
            document.addEventListener('pointerdown', onPress, on);
            for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, letGo, on);
            window.addEventListener('blur', () => letGo(), on);
            // What moves the page about: something changing size or place, and what that pushes along.
            const shifts = /height|width|transform|translate|margin|padding|top|left|inset|grid|flex/;
            const near = e => { if (e.target.nodeType === 1 && [...spots.keys()].some(el => e.target.contains(el))) chase(); };
            for (const type of ['transitionrun', 'transitionend']) document.addEventListener(type, e => { if (shifts.test(e.propertyName) && !e.target.closest?.(NO_SNOW)) chase(); }, on);
            for (const type of ['animationstart', 'animationend']) document.addEventListener(type, near, on);
            if (window.ResizeObserver) {
                const watch = new ResizeObserver(chase);
                watch.observe(document.body);
                life.signal.addEventListener('abort', () => watch.disconnect());
            }
            timer = setInterval(look, 1000);
        }
        return {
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
                clearInterval(timer); clearTimeout(giftTimer); cancelAnimationFrame(raf);
                for (const b of balls) clearTimeout(b.melt);
                for (const f of flakes) quiet(f);
                for (const s of spots.values()) s.twinkle(false);
                sky?.remove(); ground?.remove(); css?.remove();
                flakes = []; lumps = []; balls = []; beds = []; cur.heap = []; spots.clear();
                held = seeking = sky = ground = css = pile = grip = air = bits = null; raf = giftTimer = looks = 0;
            },
            get state() {
                let snow = 0, full = 0;
                for (const b of beds) b.cap.forEach((c, i) => { full += c; snow += b.h[i]; });
                return { flakes: flakes.length, lights: [...spots.keys()].filter(el => el.dataset.holidayDecor !== undefined).length,
                    snowOn: beds.map(b => b.el), snow: full ? Math.round(100 * snow / full) / 100 : 0,
                    onPointer: cur.heap.length, loose: lumps.length, awake: raf > 0,
                    snowballs: balls.map(b => { b.follow(); return { state: b.state, x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), r: +b.r.toFixed(1) }; }) };
            },
        };
    }

    check();
    setInterval(check, 60000);

    return {
        // Tries a holiday out of its days (without a name: today's, or the first).
        start(name) {
            forced = HOLIDAYS.some(h => h.name === name) ? name : (HOLIDAYS.find(h => h.when(new Date())) || HOLIDAYS[0]).name;
            check();
        },
        stop() { forced = false; check(); },
        auto() { forced = null; check(); },
        get current() { return active ? active.name : null; },
        get list() { return HOLIDAYS.map(h => h.name); },
        get state() { return active ? { holiday: active.name, ...active.run.state } : null; },
    };
})();
