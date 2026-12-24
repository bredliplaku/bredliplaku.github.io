/* Holidays: decorations that come on by themselves on their days, on every website that loads
   this file (bredliplaku.com, eriseldagoga.com, Stando and Syllabase). Like js/cat-companion.js,
   this is the one copy: the other websites load it from https://bredliplaku.com/js/holidays.js,
   so a change here, or a new holiday, reaches all of them without touching their pages.

   While one is on, <html data-holiday="…"> names it (js/cat-companion.js dresses the cat for
   it). The days are the visitor's own; a page left open across midnight changes then.

   Christmas, from 1 December to 5 January (on 6 January it is off). It is a quiet snowfall, and
   the snow lies on one thing only, as on Claude's prompt box:
   • Snow falls: a few small flakes (6 on a phone, 18 on a wide window), slowly.
   • It settles along the top of one box a page: the first that can be seen of those marked
     data-holiday-snow, those marked data-holiday-decor, and .button-group. The flakes that
     come down over it land there, so the drift builds up slowly, over a few minutes.
   • A little snowman stands in it (two on a wide box) where the snow is deep enough.
   • The snow can be grabbed with the mouse and thrown: press on it, drag along it to gather
     more, let go. What lands on the box again stays there; the rest builds up again in time.
   • Lights on any element marked data-holiday-decor: "ring" all round it (a round picture) or
     "roof" standing along its top edge (a card, a banner); without a value, a ring round a
     round element and a roof on any other. They glow and twinkle, softly.
   • The cat wears a Santa hat.

   It must not slow a page down, so nothing is drawn frame by frame: a flake is one small element
   whose whole fall is handed to the browser as an animation (it runs off the main thread), the
   lights are pictures whose glow fades in and out the same way, and the drift is a small picture
   drawn again only when a flake lands on it. The page is never searched through, only asked for the
   marked elements, once a second. Script runs each frame only while a snowball flies, and
   for a moment after a scroll or a click, to keep the snow on its box.

   Clicks go through all of it but the snow that can be grabbed. Snow never settles on or inside
   an element marked data-no-snow, or on what screen readers skip (aria-hidden, aria-busy: the
   loading skeletons). prefers-reduced-motion: no snow falls; the drift and the lights stay
   still. Printed pages have none of it.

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

        const FLAKE_AREA = 80000;      // px² of window for each flake
        const FLAKES = [6, 18];        // at least and at most
        const COL = 3;                 // px: the drift is a row of columns this wide
        const GAIN = 45;               // px² of snow a landing flake leaves (the drift fills in a few minutes)
        const ROOM = 44;               // px over the box's edge that the drift's picture covers
        const MIN_FLAT = 100;          // px: a box with less flat top than this has no snow
        const BALL = 520;              // px² of snow in the biggest snowball
        const SNOW_ON = ['[data-holiday-snow]', '[data-holiday-decor]', '.button-group'];
        const NO_SNOW = '[data-no-snow], [aria-hidden="true"], [aria-busy="true"]';
        const BULBS = ['#ff4343', '#ffc23a', '#2fcf6a', '#3d97ff'];
        const GLOWS = 3;               // the bulbs glow in this many groups, each in its own time

        let running = false, life = null, timer = 0;
        let sky = null, ground = null, css = null;
        let W = 0, H = 0, dpr = 1, dark = false, still = false;
        let flakes = [], crumbs = 0, ball = null, steady = 0, chasing = 0, moved = false;
        const spots = new Map();       // element → Spot
        let bed = null;                // the spot with the snow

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

        // ── Light or dark: the page's own background ──
        function rgba(s) {
            const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(s);
            if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
            const n = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(s);
            return n && [n[1] * 255, n[2] * 255, n[3] * 255, n[4] === undefined ? 1 : +n[4]];
        }
        function isDark() {
            for (const el of [document.body, html]) {
                const c = rgba(getComputedStyle(el).backgroundColor);
                if (c && c[3] > 0.5) return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 < 0.45;
            }
            return !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        }

        // ── The marked elements ──
        // Where el's top edge is, and the radii of its two corners as drawn (as CSS does, all four
        // shrink together until each side holds its two). A .button-group has no box of its own:
        // its edge is that of the buttons in its first row.
        function corners(el, r) {
            const st = getComputedStyle(el);
            const px = v => { const s = v.split(' ')[0], f = parseFloat(s) || 0; return s.endsWith('%') ? f / 100 * r.width : f; };
            const [tl, tr, bl, br] = [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomLeftRadius, st.borderBottomRightRadius].map(px);
            const f = Math.min(1, r.width / (tl + tr || 1), r.width / (bl + br || 1), r.height / (tl + bl || 1), r.height / (tr + br || 1));
            return [tl * f, tr * f];
        }
        function edge(el) {
            let first = el, last = el, a = el.getBoundingClientRect(), b = a;
            if (el.matches('.button-group')) {
                const row = [...el.querySelectorAll('.group-btn')].map(e => [e, e.getBoundingClientRect()])
                    .filter(([, r]) => r.width).filter(([, r], i, all) => Math.abs(r.top - all[0][1].top) < 2).sort((p, q) => p[1].left - q[1].left);
                if (row.length) { [first, a] = row[0]; [last, b] = row[row.length - 1]; }
            }
            return { x: a.left, y: a.top, w: b.right - a.left, h: a.height, rl: () => corners(first, a)[0], rr: () => corners(last, b)[1] };
        }
        const visible = el => !el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true });

        // An element with lights on it, or the snow, or both. Its pictures are in a box of no size
        // at its top left corner, which scrolls with the page.
        class Spot {
            constructor(el) {
                this.el = el; this.key = ''; this.x = this.y = NaN; this.h = null; this.shown = false; this.glows = []; this.glowing = true;
                this.box = div(ground, 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;');
                this.lights = div(this.box, 'position:absolute;left:0;top:0;');
                this.snow = div(this.box, 'position:absolute;left:0;top:0;');
            }
            // Where it is now; true if it moved. Its pictures are made again if its size changed.
            place(origin) {
                const e = edge(this.el);
                this.edge = e;
                this.show(e.w > 0 && e.h > 0 && visible(this.el) && this.uncovered(e));
                this.twinkle(this.shown && e.y < H + 40 && e.y + e.h > -40);
                if (!e.w || !e.h) return false;
                const key = `${Math.round(e.w)} ${Math.round(e.h)} ${dark} ${dpr} ${still} ${this === bed}`;
                if (key !== this.key) { this.key = key; this.build(e); }
                const x = e.x - origin.left, y = e.y - origin.top;
                if (Math.abs(x - this.x) < 0.1 && Math.abs(y - this.y) < 0.1) return false;
                this.x = x; this.y = y;
                this.box.style.transform = `translate(${x}px, ${y}px)`;
                return true;
            }
            show(on) {
                if (on === this.shown) return;
                this.shown = on;
                this.box.style.visibility = on ? '' : 'hidden';
            }
            // Its lights twinkle only while they can be seen. Otherwise, and before their pictures are
            // thrown away, they must be cancelled: for an animation with nothing on screen to move,
            // the browser draws the whole page anew every frame.
            twinkle(on) {
                if (on === this.glowing) return;
                this.glowing = on;
                for (const a of this.glows) if (on) a.play(); else a.cancel();
            }
            // Something may be over it (a dialog, a menu), or it is scrolled out of its box.
            uncovered(e) {
                const y = e.y + Math.min(3, e.h / 2);
                if (y < 0 || y >= H) return true;
                const at = [0.5, 0.25, 0.75].map(k => e.x + e.w * k).filter(x => x >= 0 && x < W);
                return !at.length || at.some(x => { const on = document.elementFromPoint(x, y); return on && (this.el === on || this.el.contains(on)); });
            }
            build(e) {
                const rl = e.rl(), rr = e.rr();
                for (const a of this.glows) a.cancel();
                this.lights.replaceChildren();
                const decor = this.el.dataset.holidayDecor;
                if (decor !== undefined) this.lights.append(...lights(e, decor === 'ring' || (decor !== 'roof' && isRound(e, rl)), rl, rr));
                this.glows = this.lights.getAnimations({ subtree: true });
                if (!this.glowing) for (const a of this.glows) a.cancel();
                this.snow.replaceChildren();
                this.hit = null; this.men = [];
                if (this !== bed) return;
                this.a = rl + 2; this.b = e.w - rr - 2; // the flat of the edge
                this.shape();
                this.pic = picture(e.w, ROOM + 2, 0, ROOM, () => {});
                this.snow.append(this.pic);
                this.menOn(e);
                if (!still) this.grabbable();
                this.draw();
            }

            // ── The drift: how deep the snow is, in columns COL wide ──
            // Nothing over a rounded corner, gentle mounds on the flat, and a soft slope at each end.
            shape() {
                const flat = this.b - this.a, n = Math.max(8, Math.round(flat / COL)), old = this.h;
                const deep = clamp(4 + flat / 90, 5, 8), end = Math.min(28, flat / 4), p = rand(0, TAU), q = rand(0, TAU);
                this.n = n; this.cw = flat / n;
                this.cap = Float32Array.from({ length: n }, (_, i) => {
                    const x = (i + 0.5) * this.cw, u = clamp(Math.min(x, flat - x) / end);
                    return deep * Math.sin(u * Math.PI / 2) * (0.8 + 0.13 * Math.sin(x / 47 + p) + 0.07 * Math.sin(x / 19 + q));
                });
                // Some lies there already; after a change of size, what lay there before.
                const some = still ? 0.8 : 0.45;
                this.h = this.cap.map((c, i) => old ? Math.min(c, old[Math.floor(i * old.length / n)]) : c * some);
            }
            // Snow (area px²) comes down at x (from the box's left), spread over about `wide` px.
            add(x, area, wide) {
                const mid = (x - this.a) / this.cw, sd = wide / this.cw, reach = Math.ceil(sd * 2.5), g = [];
                let sum = 0;
                for (let i = Math.max(0, Math.floor(mid) - reach); i <= Math.min(this.n - 1, mid + reach); i++) {
                    const k = Math.exp(-((i + 0.5 - mid) ** 2) / (2 * sd * sd));
                    g.push([i, k]); sum += k;
                }
                for (const [i, k] of g) this.h[i] = Math.min(this.cap[i], this.h[i] + area * k / sum / this.cw);
                this.draw();
            }
            // Takes the snow within `wide` px of x away, and says how much (px²) it was.
            take(x, wide) {
                let area = 0;
                for (let i = 0; i < this.n; i++) {
                    const d = Math.abs(this.a + (i + 0.5) * this.cw - x) / wide;
                    if (d >= 1) continue;
                    const cut = this.h[i] * Math.min(1, 1.6 * (1 - d * d));
                    this.h[i] -= cut; area += cut * this.cw;
                }
                if (area > 0.5) this.draw();
                return area;
            }
            depth(x) { return this.h[clamp(Math.floor((x - this.a) / this.cw), 0, this.n - 1)]; }
            draw() {
                const g = this.pic.getContext('2d'), { h, cw, a, b, n } = this, X = i => a + (i + 0.5) * cw;
                g.clearRect(0, -ROOM, this.edge.w, ROOM + 2);
                const top = new Path2D();
                top.moveTo(a, 0.5);
                for (let i = 0; i < n - 1; i++) top.quadraticCurveTo(X(i), -h[i], (X(i) + X(i + 1)) / 2, -(h[i] + h[i + 1]) / 2);
                top.quadraticCurveTo(X(n - 1), -h[n - 1], b, 0.5);
                const body = new Path2D(top);
                body.closePath();
                const shade = g.createLinearGradient(0, -11, 0, 1);
                shade.addColorStop(0, '#ffffff'); shade.addColorStop(1, dark ? '#cddaea' : '#d3e0f0');
                g.fillStyle = shade; g.fill(body);
                // On a light page white snow needs an edge to be seen.
                if (!dark) { g.lineWidth = 1; g.strokeStyle = 'rgba(132, 160, 198, 0.6)'; g.stroke(top); }
                for (const m of this.men) {
                    const deep = this.depth(m.x), up = deep > 1.8;
                    m.el.style.transform = `translateY(${(-deep * 0.45).toFixed(1)}px) scale(${up ? 1 : 0})`;
                }
                if (this.hit) {
                    const most = Math.max(...h);
                    this.hit.style.display = most < 1.5 ? 'none' : '';
                    this.hit.style.height = most + 4 + 'px'; this.hit.style.top = -most - 3 + 'px';
                }
            }
            // The snowmen, where nothing of the page is right above the edge.
            menOn(e) {
                const flat = this.b - this.a, free = x => {
                    const px = e.x + x, on = [12, 26].map(up => e.y - up).filter(y => y >= 0 && y < H).map(y => document.elementFromPoint(px, y));
                    return on.every(o => !o || o.contains(this.el) || bare(o));
                };
                const at = [0.84, 0.72, 0.16, 0.3].map(k => this.a + flat * k).filter(free);
                const places = at.length ? [[at[0], 1]] : [];
                if (flat > 600 && at.length) places.push([at[0] - 27, 0.72]);
                this.men = places.map(([x, k]) => {
                    const el = div(this.snow, `position:absolute;left:${x}px;top:0;width:0;height:0;${still ? '' : 'transition:transform .7s cubic-bezier(.3,1.5,.5,1);'}`);
                    el.append(picture(34 * k, 38 * k, 17 * k, 36 * k, g => { g.scale(k, k); snowman(g, k === 1); }));
                    return { x, el };
                });
            }

            // ── Grabbing it ──
            grabbable() {
                const hit = this.hit = div(this.snow, `position:absolute;left:${this.a}px;width:${this.b - this.a}px;pointer-events:auto;cursor:grab;`);
                hit.addEventListener('pointerdown', e => {
                    if (e.button || e.pointerType === 'touch' || ball) return;
                    e.preventDefault();
                    hit.setPointerCapture(e.pointerId);
                    hit.style.cursor = 'grabbing';
                    ball = { area: 0, x: e.clientX, y: e.clientY, vx: 0, vy: 0, at: e.timeStamp, held: true, r: 0, el: null };
                    this.gather(e);
                });
                hit.addEventListener('pointermove', e => { if (ball?.held && hit.hasPointerCapture(e.pointerId)) this.gather(e); });
                const drop = e => {
                    hit.style.cursor = 'grab';
                    if (!ball?.held) return;
                    if (e.timeStamp - ball.at > 90) ball.vx = ball.vy = 0; // it was held still
                    ball.held = false;
                    if (!ball.el) { ball = null; return; }
                    ball.last = performance.now();
                    requestAnimationFrame(fly);
                };
                hit.addEventListener('lostpointercapture', drop);
            }
            // The snowball follows the pointer, and takes the snow it is drawn through; once it is as
            // big as it gets, that crumbles off.
            gather(e) {
                const dt = (e.timeStamp - ball.at) / 1000;
                if (dt > 0) {
                    const k = Math.min(1, dt / 0.05);
                    ball.vx += ((e.clientX - ball.x) / dt - ball.vx) * k; ball.vy += ((e.clientY - ball.y) / dt - ball.vy) * k;
                    ball.at = e.timeStamp;
                }
                const from = ball.x, span = Math.abs(e.clientX - from);
                ball.x = e.clientX; ball.y = e.clientY;
                if (Math.abs(ball.y - this.edge.y) < 24) {
                    let got = 0;
                    for (let k = 0, n = Math.min(40, Math.ceil(span / 10)) || 1; k < n; k++) got += this.take(from + (ball.x - from) * (k + 1) / n - this.edge.x, 9 + ball.r);
                    if (got > 12 && ball.area >= BALL) crumble(ball.x, ball.y, ball.vx * 0.2, -60, 2);
                    ball.area = Math.min(BALL, ball.area + got);
                }
                if (ball.area < 12) return;
                const r = Math.sqrt(ball.area / Math.PI) * 1.05;
                if (!ball.el || r > ball.r + 0.4) { ball.el?.remove(); ball.r = r; ball.el = snowball(r); sky.append(ball.el); }
                ball.el.style.transform = `translate(${ball.x}px, ${ball.y}px)`;
            }
        }
        // Only holds other things, and nothing of it can be seen where they are not.
        const bare = o => o.childElementCount > 0 && ![...o.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !(rgba(getComputedStyle(o).backgroundColor)?.[3] > 0.05);
        const isRound = (e, rl) => rl >= Math.min(e.w, e.h) * 0.45 && Math.abs(e.w - e.h) < e.w * 0.1;

        // ── The snowball in the air: script each frame, until it lands ──
        function fly(now) {
            if (!running || !ball || ball.held) return;
            const dt = Math.min(0.04, Math.max(0, now - ball.last) / 1000), e = bed?.shown && bed.edge, y0 = ball.y;
            ball.last = now;
            ball.vx = clamp(ball.vx, -1700, 1700); ball.vy = clamp(ball.vy, -1500, 1500) + 1500 * dt;
            ball.x += ball.vx * dt; ball.y += ball.vy * dt;
            const x = e ? ball.x - e.x : 0;
            const lands = e && x > bed.a && x < bed.b && ball.vy > 0 && y0 <= e.y && ball.y >= e.y - bed.depth(x);
            if (lands) { bed.add(x, ball.area, 14 + ball.r); crumble(ball.x, e.y - 6, ball.vx * 0.25, -110, 5); }
            if (lands || ball.y > H + 20 || ball.x < -40 || ball.x > W + 40) { ball.el.remove(); ball = null; return; }
            ball.el.style.transform = `translate(${ball.x}px, ${ball.y}px)`;
            requestAnimationFrame(fly);
        }
        // Bits of snow that fly up, fall and fade.
        function crumble(x, y, vx, vy, n) {
            for (; n > 0 && crumbs < 20; n--) {
                const d = rand(2, 4), ux = vx + rand(-70, 70), uy = vy * rand(0.5, 1.4), at = s => `translate(${x + ux * s}px, ${y + uy * s + 450 * s * s}px)`;
                const el = dot(d, 1);
                crumbs++;
                el.animate([0, 0.12, 0.24, 0.36, 0.48, 0.6].map(s => ({ transform: at(s), opacity: s < 0.4 ? 1 : 0 })), { duration: 600 })
                    .onfinish = () => { crumbs--; el.remove(); };
            }
        }
        // On a light page a flake is a pale blue-grey, as against a bright sky (white would vanish).
        const powder = () => { const c = dark ? '255,255,255' : '150,174,207'; return `radial-gradient(circle, rgba(${c},1) 35%, rgba(${c},0) 72%)`; };
        function dot(d, opacity) {
            return div(sky, `position:absolute;left:${-d / 2}px;top:${-d / 2}px;width:${d}px;height:${d}px;border-radius:50%;opacity:${opacity};`
                + `background:${powder()};`);
        }

        // ── Flakes: each one's whole fall is one animation ──
        const howMany = () => still ? 0 : clamp(Math.round(W * H / FLAKE_AREA), ...FLAKES);
        function flake() {
            const r = rand(1.5, 3.1);
            const f = { v: 15 + r * 9, el: dot(r * 2, rand(0.55, 0.95)), anim: null, to: null };
            flakes.push(f);
            return f;
        }
        // Down from (x, y), swaying, to the foot of the window or to the snow if that is on the way;
        // then it starts again from the top.
        function drop(f, x, y) {
            const STEP = 0.9, sway = rand(6, 16), pace = rand(0.9, 1.5), phase = rand(0, TAU), wind = rand(-7, 9);
            const e = !still && bed?.shown ? bed.edge : null, way = [];
            const at = s => x + wind * s + sway * (Math.sin(phase + pace * s) - Math.sin(phase));
            f.to = null;
            let s = 0, end = (H + 12 - y) / f.v;
            if (e && y < e.y - 4) {
                const hits = (e.y - y - 3) / f.v, fx = at(hits) - e.x;
                if (e.y < H && fx > bed.a && fx < bed.b) { end = hits; f.to = { x: fx, y: e.y }; }
            }
            end = Math.max(0.1, end);
            for (; s < end; s += STEP) way.push({ transform: `translate(${at(s).toFixed(1)}px, ${(y + f.v * s).toFixed(1)}px)`, offset: s / end });
            way.push({ transform: `translate(${at(end).toFixed(1)}px, ${(y + f.v * end).toFixed(1)}px)`, offset: 1 });
            if (f.anim) { f.anim.onfinish = null; f.anim.cancel(); }
            f.anim = f.el.animate(way, { duration: end * 1000, fill: 'forwards' });
            f.anim.onfinish = () => {
                // Landed, if the box is still where it was.
                if (f.to && bed?.shown && Math.abs(bed.edge.y - f.to.y) < 5) bed.add(f.to.x, GAIN, 9);
                again(f);
            };
        }
        function again(f) {
            drop(f, rand(-10, W + 10), rand(-60, -8));
        }
        // The box moved or the window changed: those in the air get a new way down from where they are.
        function redirect() {
            const now = flakes.map(f => new DOMMatrixReadOnly(getComputedStyle(f.el).transform));
            flakes.slice().forEach((f, i) => { if (now[i].m42 < H) drop(f, now[i].m41, now[i].m42); else again(f); });
        }
        // As many flakes as the window's size asks for.
        function snowfall() {
            for (const f of flakes.splice(howMany())) { f.anim.onfinish = null; f.anim.cancel(); f.el.remove(); }
            while (flakes.length < howMany()) {
                const x = rand(0, W), y = rand(-20, H), e = bed?.shown && bed.edge;
                // Not inside the box: what falls there has landed on it.
                drop(flake(), x, e && x > e.x && x < e.x + e.w && y > e.y ? rand(-20, Math.max(0, e.y)) : y);
            }
        }

        // ── Pictures: a snowball, a snowman, the lights ──
        function sphere(g, x, y, r) {
            const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
            s.addColorStop(0, '#ffffff'); s.addColorStop(0.65, '#f3f7fc'); s.addColorStop(1, '#c6d6e9');
            g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = s; g.fill();
            if (!dark) { g.lineWidth = 0.7; g.strokeStyle = 'rgba(120, 148, 188, 0.7)'; g.stroke(); }
        }
        const snowball = r => { const s = Math.ceil(r + 2) * 2; return picture(s, s, s / 2, s / 2, g => sphere(g, 0, 0, r)); };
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
                w = e.w + 40; h = 60; ox = 20; oy = 40;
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

        // ── Keeping up with the page ──
        // Once a second: the marked elements there are now, the box the snow is on, light or dark.
        function look() {
            if (document.hidden || !document.body) return;
            if (!ground.isConnected) html.append(ground, sky);
            const was = dark;
            dark = isDark();
            if (was !== dark) for (const f of flakes) f.el.style.background = powder();
            const marked = [...document.querySelectorAll('[data-holiday-decor]')];
            const next = pick();
            if (next !== bed?.el) {
                if (bed) bed.key = '';
                bed = null;
                if (next) { if (!spots.has(next)) spots.set(next, new Spot(next)); bed = spots.get(next); }
            }
            for (const el of marked) if (!spots.has(el)) spots.set(el, new Spot(el));
            for (const [el, s] of spots) if (!el.isConnected || (s !== bed && !marked.includes(el))) { s.twinkle(false); s.box.remove(); spots.delete(el); }
            if (place()) redirect();
            snowfall();
        }
        // The box for the snow: the one it is on while that is in the window, or else the first that is.
        function pick() {
            const inView = el => { const e = edge(el); return e.w > 0 && e.y > -e.h && e.y < H; };
            const ok = el => {
                if (!el.isConnected || !visible(el) || el.closest(NO_SNOW)) return false;
                const e = edge(el);
                return e.w > MIN_FLAT && e.h >= 18 && e.w - e.rl() - e.rr() > MIN_FLAT;
            };
            const old = bed && ok(bed.el) ? bed.el : null;
            if (old && inView(old) && bed.shown) return old;
            for (const q of SNOW_ON) for (const el of document.querySelectorAll(q)) if (el !== old && ok(el) && inView(el) && spotClear(el)) return el;
            return old;
        }
        const spotClear = el => Spot.prototype.uncovered.call({ el }, edge(el));
        function place() {
            const origin = ground.getBoundingClientRect(), was = bed?.edge?.y;
            let any = false;
            for (const s of spots.values()) any = s.place(origin) || any;
            return any || (bed && Math.abs(bed.edge.y - was) > 0.5);
        }
        // After a scroll, a click, or something round a marked element moving: every frame, until it
        // has kept still for a few.
        function chase() {
            steady = 0;
            if (!chasing && running) chasing = requestAnimationFrame(follow);
        }
        function follow() {
            chasing = 0;
            if (!running) return;
            if (place()) { steady = 0; moved = true; } else steady++;
            if (steady < 12) { chasing = requestAnimationFrame(follow); return; }
            if (moved) { moved = false; redirect(); }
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
            const calm = () => {
                still = !!motion?.matches;
                if (still) { ball?.el?.remove(); ball = null; }
            };
            motion?.addEventListener?.('change', () => { calm(); look(); }, { signal: life.signal });
            calm(); size(); look();
            let later = 0;
            window.addEventListener('resize', () => { size(); chase(); clearTimeout(later); later = setTimeout(() => running && (look(), redirect()), 200); }, on);
            document.addEventListener('scroll', chase, on);
            document.addEventListener('click', chase, on);
            document.addEventListener('visibilitychange', look, on);
            const near = e => { if (e.target.nodeType === 1 && [...spots.keys()].some(el => e.target.contains(el))) chase(); };
            for (const type of ['transitionrun', 'transitionend', 'animationstart', 'animationend']) document.addEventListener(type, near, on);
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
                clearInterval(timer); cancelAnimationFrame(chasing);
                for (const f of flakes) { f.anim.onfinish = null; f.anim.cancel(); }
                for (const s of spots.values()) s.twinkle(false);
                sky?.remove(); ground?.remove(); css?.remove();
                flakes = []; spots.clear(); bed = ball = sky = ground = css = null; chasing = crumbs = 0;
            },
            get state() {
                const full = bed?.cap?.reduce((a, b) => a + b, 0);
                return { flakes: flakes.length, lights: [...spots.keys()].filter(el => el.dataset.holidayDecor !== undefined).length,
                    snowOn: bed?.el ?? null, snow: full ? Math.round(100 * bed.h.reduce((a, b) => a + b, 0) / full) / 100 : 0, snowball: !!ball };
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
