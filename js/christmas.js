/* Christmas: snow, lights and the cat's Santa hat, on every website that loads this file
   (bredliplaku.com, eriseldagoga.com, Stando and Syllabase). Like js/cat-companion.js, this is
   the one copy: the other websites load it from https://bredliplaku.com/js/christmas.js, so a
   change here reaches all of them.

   When: from 1 December to 5 January, every year, by the visitor's own calendar (on 6 January
   it is off). A page left open across midnight turns it on or off then.

   What:
   • Snow falls: near flakes, which land, and far ones (smaller and fainter) that fall past.
   • It settles on whatever on the page has a box you can see (a background, a border or a
     shadow: buttons, cards, pictures, fields), on the top edge, where the element can be seen
     (not under a dialog or a menu) and there is room above it. It builds up slowly into a
     drift that slopes as snow does, thin at the ends, none on a steep round corner. A drift
     moves with its element (scrolling, opening, closing) and goes when the element does.
   • It settles on the pointer too: a little heap on the arrow's tip (a hand's fingertip, the
     top of a text cursor). Moved gently it rides along; a jerk, a shake or a sharp stop throws
     it off the way it was going, and the pointer leaving the window drops it.
   • The pointer knocks snow off elsewhere: moved through a drift it sweeps away what it
     touches, moved over a button (anything up to 320 by 140) it shakes the whole drift off, and
     a press shakes the drift off what was pressed. Knocked-off snow is heavier than a flake: it
     drops, and lands again on whatever is below.
   • Lights: a string along the top of the page (it scrolls away with the page), and on any
     element marked data-christmas-lights: "ring" all round it (a round picture) or "roof"
     standing along its top edge (a card, a banner); without a value, a ring round a round
     element and a roof on any other. They glow and twinkle, softly.
   • <html> has the class "christmas": js/cat-companion.js puts the Santa hat on the cat.

   It is all drawn on one canvas over the page, which clicks go through. Snow never settles on
   or inside an element marked data-no-snow, on what screen readers skip (aria-hidden,
   aria-busy: the loading skeletons) or on the cat companion. On a light page the snow is shaded
   blue-grey, so it shows. prefers-reduced-motion: no snow falls and nothing is knocked
   off; the drifts and the lights stay still. Printed pages have none of it.

   In the console: Christmas.start() and Christmas.stop() try it out of season or take it
   away, Christmas.auto() goes back to the calendar, Christmas.state counts what there is.
   Loaded twice, the second copy does nothing. */
window.Christmas = window.Christmas || (() => {
    'use strict';
    const TAU = Math.PI * 2;
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
    const rand = (a, b) => a + Math.random() * (b - a);
    const html = document.documentElement;

    // From 1 December to 5 January.
    const inSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 6);

    const FLAKE_AREA = 12500;      // px² of window for each flake
    const MAX_PARTS = 700;         // flakes and knocked-off snow, at most, at once
    const COL = 3;                 // px: a drift is a row of columns this wide
    const GAIN = 3;                // a flake leaves this much more snow than its size (a drift fills in a minute or two)
    const MAX_DRIFTS = 140;
    const SMALL = [320, 140];      // up to this size an element is a button: moving over it shakes its snow off
    const HEAP_MAX = 26;           // flakes on the pointer
    const GRIP = 15000;            // px/s²: the pointer's snow holds on through less of a jerk than this
    const BUDGET = 2.5;            // ms a frame for looking at the page
    const NO_SNOW = '[data-no-snow], [aria-hidden="true"], [aria-busy="true"], #cat-companion';
    const BULBS = ['#ff4343', '#ffc23a', '#2fcf6a', '#3d97ff'];
    // Where snow rests on the pointer (px from its hot spot, y down): the edge from x a to x b.
    const SUPPORT = {
        arrow: { a: -1, b: 11, y: x => Math.max(0, x) * 0.92 }, // the tip, and the slope down its right side
        hand: { a: -2, b: 3, y: () => -0.5 },                   // the fingertip
        text: { a: -4, b: 4, y: () => -8.5 },                   // the top of the beam
        other: { a: -4, b: 4, y: () => -6 },
    };

    let running = false, forced = null, life = null;
    let canvas = null, ctx = null, printStyle = null, W = 0, H = 0, dpr = 1, resized = true;
    let dark = false, still = false, sprites = null, themeAt = 0;
    let parts = [], flakes = 0, grave = [], view = [], lit = [];
    const drifts = new Map();
    let t = 0, last = 0, raf = 0, scanning = null, nextScan = 0, scrollAt = 0, sampleQueue = [];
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
        // A flake: a soft disc of radius 5 in 12 px (drawn at 2.4 × its radius). On a dark page,
        // white; on a light one, pale blue-grey, as snow looks against a bright sky (a white
        // flake would vanish there).
        const flake = picture(12, g => {
            const r = g.createRadialGradient(6, 6, 0, 6, 6, 6), c = dark ? '255, 255, 255' : '158, 180, 210';
            r.addColorStop(0, `rgba(${c}, 1)`); r.addColorStop(0.55, `rgba(${c}, 0.92)`); r.addColorStop(1, `rgba(${c}, 0)`);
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
        // A bulb, hanging from its socket at (8, 1): glass to y 15.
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
            g.beginPath(); g.roundRect?.(-2.7, 1, 5.4, 4.2, 1) ?? g.rect(-2.7, 1, 5.4, 4.2); g.fill();
            g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-1.9, 1.6, 1.1, 3);
        }));
        const glow = BULBS.map(c => picture(40, g => {
            const r = g.createRadialGradient(20, 20, 0, 20, 20, 20);
            r.addColorStop(0, c + 'cc'); r.addColorStop(0.35, c + '55'); r.addColorStop(1, c + '00');
            g.fillStyle = r; g.fillRect(0, 0, 40, 40);
        }));
        sprites = { flake, crystal, bulb, glow };
    }

    // ── Flakes, and snow knocked loose ──
    // kind 0: a near flake (it lands); 1: a far one (it falls past); 2: snow knocked off (it
    // drops). from/until: where it came from, which it cannot land on again until then.
    function flake(top) {
        const far = Math.random() < 0.32;
        const r = far ? rand(0.7, 1.3) : rand(1.1, 2.6);
        const p = {
            kind: far ? 1 : 0, r, x: rand(-10, W + 10), y: top ? rand(-30, -6) : rand(-10, H),
            vx: 0, vy: 0, ph: rand(0, TAU), fr: rand(0.15, 0.45), sw: rand(6, 20) * (far ? 0.6 : 1),
            a: 1, from: null, until: 0, aim: false,
            crystal: !far && r > 1.9 && Math.random() < 0.14, rot: rand(0, TAU), spin: rand(-0.8, 0.8),
        };
        p.vy = 20 + r * 11; p.px = p.x; p.py = p.y;
        flakes++;
        return p;
    }
    function lump(x, y, vx, vy, r, from) {
        if (parts.length >= MAX_PARTS) return;
        parts.push({ kind: 2, r: clamp(r, 0.9, 2.8), x, y, px: x, py: y, vx, vy, a: 1, from, until: t + 0.5, aim: false, crystal: false });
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
    class Drift {
        constructor(el) {
            this.el = el; this.n = 0; this.w = 0; this.cw = COL; this.x = 0; this.y = 0; this.py = 0;
            this.h = new Float32Array(0); this.cap = this.h; this.base = this.h; this.open = new Uint8Array(0);
            this.hidden = true; this.inView = false; this.fade = 0; this.shake = 0; this.push = [0, 0];
            this.small = false; this.seen = 0; this.sampled = -1e9; this.probed = -1e9; this.probeY = NaN; this.owed = 0;
        }
        // The columns: their floor (lower on a rounded corner) and how deep each can get (less
        // near the ends, none where the corner is too steep to hold snow).
        shape(r, style) {
            const n = Math.max(2, Math.round(r.width / COL)), cw = r.width / n;
            const old = this.h, oldN = this.n;
            const [rl, rr] = corners(r, style);
            const deep = clamp(2.2 + r.width / 60, 3, r.height < 34 ? 5 : 7);
            this.n = n; this.cw = cw; this.w = r.width; this.small = r.width <= SMALL[0] && r.height <= SMALL[1];
            this.h = new Float32Array(n); this.cap = new Float32Array(n); this.base = new Float32Array(n);
            if (this.open.length !== n) this.open = new Uint8Array(n).fill(1);
            for (let i = 0; i < n; i++) {
                const x = (i + 0.5) * cw;
                let drop = 0, slope = 0;
                const corner = (d, R) => { const k = R - d, s = Math.sqrt(Math.max(1e-6, R * R - k * k)); drop = R - s; slope = k / s; };
                if (x < rl) corner(x, rl); else if (x > r.width - rr) corner(r.width - x, rr);
                this.base[i] = drop;
                this.cap[i] = slope > 0.8 ? 0 : deep * smooth(Math.min(x, r.width - x) / Math.min(12, r.width / 4)) * Math.sqrt(1 - slope / 0.8);
                if (oldN) this.h[i] = Math.min(this.cap[i], old[Math.min(oldN - 1, Math.floor(i * oldN / n))]);
            }
        }
        // A light covering, as if it had been snowing for a while.
        dust(amount) {
            let k = rand(0.8, 1.2);
            for (let i = 0; i < this.n; i++) {
                k = clamp(k + rand(-0.09, 0.09), 0.55, 1.4);
                this.h[i] = Math.max(this.h[i], this.cap[i] * this.open[i] * amount * k);
            }
            this.relax(0, this.n - 1);
        }
        get snow() { let s = 0; for (let i = 0; i < this.n; i++) s += this.h[i]; return s * this.cw; }
        // Snow does not stand steeper than about 40°: what is over that slides to the lower side.
        relax(i0, i1) {
            const { h, cap, open } = this, step = 0.85 * this.cw;
            i0 = Math.max(0, i0); i1 = Math.min(this.n - 2, i1);
            for (let pass = 0; pass < 2; pass++) for (let i = i0; i <= i1; i++) {
                const d = h[i] - h[i + 1];
                if (Math.abs(d) <= step) continue;
                const hi = d > 0 ? i : i + 1, lo = d > 0 ? i + 1 : i;
                const move = Math.min((Math.abs(d) - step) / 2, Math.max(0, cap[lo] * open[lo] - h[lo]));
                h[hi] -= move; h[lo] += move;
            }
        }
        // A flake (area px²) lands at x.
        add(x, area) {
            const i = clamp(Math.floor((x - this.x) / this.cw), 0, this.n - 1), spread = [0.15, 0.5, 1, 0.5, 0.15];
            for (let k = -2; k <= 2; k++) {
                const j = i + k;
                if (j < 0 || j >= this.n) continue;
                this.h[j] = Math.min(this.cap[j] * this.open[j], this.h[j] + area * spread[k + 2] / 2.3 / this.cw);
            }
            this.relax(i - 4, i + 4);
        }
        // The snow of columns i0..i1 comes off in lumps, pushed by (vx, vy); out > 0 throws them
        // outward from the middle too (a shake).
        loosen(i0, i1, vx, vy, out = 0) {
            i0 = Math.max(0, i0); i1 = Math.min(this.n - 1, i1);
            let area = 0;
            for (let i = i0; i <= i1; i++) area += this.h[i] * this.cw;
            const count = Math.min(60, Math.round(area / 9)), each = area / Math.max(1, count), mid = this.x + this.w / 2;
            for (let k = 0; k < count; k++) {
                const i = Math.min(i1, Math.floor(rand(i0, i1 + 1)));
                const x = this.x + (i + 0.5) * this.cw + rand(-1, 1), y = this.y + this.base[i] - rand(0.2, 1) * Math.max(1, this.h[i]);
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
    }

    // A drift whose element went (a page that draws a list again puts a new element in the
    // same place): its snow, for a new element there to take over.
    function bury(d) {
        drifts.delete(d.el);
        if (d.snow > 4 && d.inView) grave.push({ x: d.x, y: d.y, w: d.w, n: d.n, h: d.h, at: t });
    }
    function adopt(d, r) {
        grave = grave.filter(g => t - g.at < 2);
        const g = grave.find(g => g.n === d.n && Math.abs(g.x - r.left) < 3 && Math.abs(g.y - r.top) < 3 && Math.abs(g.w - r.width) < 3);
        if (g) {
            for (let i = 0; i < d.n; i++) d.h[i] = Math.min(g.h[i], d.cap[i]);
            d.fade = 1;
            grave.splice(grave.indexOf(g), 1);
        } else { d.owed = rand(0.3, 0.55) * (still ? 1.6 : 1); dustIfOpen(d); }
    }
    // The covering a new drift starts with, once most of its edge can be seen (not while a
    // loading screen lies over it: it would get none).
    function dustIfOpen(d) {
        if (!d.owed) return;
        let open = 0;
        for (let i = 0; i < d.n; i++) open += d.open[i];
        if (open >= d.n / 2) { d.dust(d.owed); d.owed = 0; }
    }

    // ── Where snow settles ──
    // Now and then (a little each frame) the page is looked through for boxes whose top edge is
    // in the window. Then each new one's edge is tried point by point: the element must be what
    // is seen there, and above it must be only what it sits in (not text, not another box).
    const SKIP = new Set(['script', 'style', 'link', 'meta', 'br', 'wbr', 'i', 'b', 'em', 'strong', 'small', 'option',
        'optgroup', 'template', 'noscript', 'source', 'track', 'audio', 'title', 'head', 'body', 'html', 'canvas', 'label', 'p']);
    // Boxes whatever their style. (A button is not: an icon button with no background is only
    // its icon, and snow would float over it.)
    const MEDIA = new Set(['select', 'textarea', 'img', 'video', 'iframe']);
    const NOT_FIELD = new Set(['hidden', 'checkbox', 'radio', 'range', 'color', 'file', 'image']);
    function startScan() {
        scanning = { list: document.body ? document.body.querySelectorAll('*') : [], i: 0, found: [], gone: [], back: new Map(), began: performance.now(), spent: 0 };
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
        // Every 1.2 s, or less often on a page that takes long to look through.
        nextScan = performance.now() + Math.max(1200, s.spent * 25);
    }
    // An element in the window that snow can lie on, or null. One with snow already that no
    // longer can (it lost its background, it shrank) goes on the scan's gone list.
    function candidate(el, s) {
        const tag = el.localName;
        if (SKIP.has(tag) || el instanceof SVGElement || (tag === 'input' && NOT_FIELD.has(el.type))) return null;
        const r = el.getBoundingClientRect();
        if (r.top < 8 || r.top > H - 6 || r.right < 0 || r.left > W) return null;
        const c = settles(el, tag, r, s);
        if (!c && drifts.has(el)) s.gone.push(el);
        return c;
    }
    function settles(el, tag, r, s) {
        if (r.width < 36 || r.height < 18 || r.width > W * 0.96) return null;
        // Not a new one under the pointer: it may only have a box while hovered.
        if (!drifts.has(el) && r.width <= SMALL[0] && r.height <= SMALL[1] && el.matches(':hover')) return null;
        if (el.closest(NO_SNOW)) return null;
        const st = getComputedStyle(el);
        if (st.visibility !== 'visible' || +st.opacity < 0.3) return null;
        if (!MEDIA.has(tag) && tag !== 'input' && !isBox(el, st, s)) return null;
        return { el, r, st, area: r.width * r.height };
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
    // Largest first; one with the same top edge as a larger one it lies in (a card's header)
    // leaves the snow to that one.
    function finishScan(s) {
        s.found.sort((a, b) => b.area - a.area);
        const kept = [], dropped = [];
        for (const c of s.found) {
            const twin = kept.some(k => Math.abs(k.r.top - c.r.top) < 5
                && Math.min(k.r.right, c.r.right) - Math.max(k.r.left, c.r.left) > 0.6 * Math.min(k.r.width, c.r.width));
            (twin || kept.length >= 90 ? dropped : kept).push(c);
        }
        for (const c of dropped) { const d = drifts.get(c.el); if (d) drifts.delete(c.el); }
        // No longer anything to lie on: the snow falls.
        for (const el of s.gone) {
            const d = drifts.get(el);
            if (!d) continue;
            if (d.inView && !d.hidden && !still) d.loosen(0, d.n - 1, 0, 0);
            drifts.delete(el);
        }
        for (const c of kept) {
            let d = drifts.get(c.el);
            if (!d) {
                d = new Drift(c.el);
                d.shape(c.r, c.st);
                d.x = c.r.left; d.y = d.py = c.r.top;
                drifts.set(c.el, d);
                sample(d, c.r);
                adopt(d, c.r);
            } else if (Math.abs(c.r.width - d.w) > 0.5) d.shape(c.r, c.st);
            d.seen = t;
        }
        // Too many: the ones longest out of the window go.
        if (drifts.size > MAX_DRIFTS) [...drifts.values()].filter(d => !d.inView).sort((a, b) => a.seen - b.seen)
            .slice(0, drifts.size - MAX_DRIFTS).forEach(d => drifts.delete(d.el));
        lit = [...document.querySelectorAll('[data-christmas-lights]')].map(el => {
            const st = getComputedStyle(el), r = el.getBoundingClientRect();
            const [rl, rr] = corners(r, st);
            // Round: a circle, its corners half its width and height.
            const round = r.width > 0 && rl >= Math.min(r.width, r.height) * 0.45 && Math.abs(r.width - r.height) < r.width * 0.1;
            const how = el.dataset.christmasLights;
            return { el, ring: how === 'ring' || (how !== 'roof' && round), rl, rr, seen: true, probed: -1e9 };
        });
    }
    // Whether snow can lie at x on el's top edge (at y, the floor there).
    function clear(el, x, y) {
        if (x < 0 || x >= W || y < 0 || y >= H) return true; // out of the window: it will not show
        const on = document.elementFromPoint(x, y + 1.5);
        if (!on || !(on === el || el.contains(on))) return false;
        if (y < 7) return true;
        const above = document.elementFromPoint(x, y - 6);
        return !above || above.contains(el);
    }
    // Every column's openness, tried every 15 px or so.
    function sample(d, r = d.el.getBoundingClientRect()) {
        const step = Math.max(1, Math.round(15 / d.cw));
        for (let i = 0; i < d.n; i += step) {
            const k = Math.min(d.n - 1, i + (step >> 1));
            const ok = d.cap[k] > 0 ? clear(d.el, r.left + (k + 0.5) * d.cw, r.top + d.base[k]) : true;
            for (let j = i; j < Math.min(d.n, i + step); j++) d.open[j] = ok ? 1 : 0;
        }
        for (let i = 0; i < d.n; i++) if (!d.open[i]) d.h[i] = 0;
        d.sampled = t;
        dustIfOpen(d);
        probe(d);
    }
    // Quick: is the middle of the drift still to be seen (a dialog may have opened over it)?
    function probe(d) {
        let a = -1, b = -1;
        for (let i = 0; i < d.n; i++) if (d.open[i] && d.cap[i] > 0) { if (a < 0) a = i; b = i; }
        d.probed = t; d.probeY = d.y;
        if (a < 0) { d.hidden = true; return; }
        const i = (a + b) >> 1, x = d.x + (i + 0.5) * d.cw, y = d.y + d.base[i] + 1.5;
        if (x < 0 || x >= W || y < 0 || y >= H) { d.hidden = false; return; }
        const on = document.elementFromPoint(x, y);
        const was = d.hidden;
        d.hidden = !on || !(on === d.el || d.el.contains(on));
        if (was && !d.hidden && t - d.sampled > 0.5) sampleQueue.push(d);
    }

    // Each frame: where every drift is now, and which can be seen.
    function track(end) {
        view = [];
        let probes = 0;
        for (const d of drifts.values()) {
            if (!d.el.isConnected) { bury(d); continue; }
            const r = d.el.getBoundingClientRect();
            if (!r.width || !r.height) { bury(d); continue; }
            d.py = d.y; d.x = r.left; d.y = r.top;
            if (Math.abs(r.width - d.w) > 0.5) d.shape(r, getComputedStyle(d.el));
            d.inView = r.top > -12 && r.top < H + 12 && r.right > 0 && r.left < W;
            if (!d.inView) continue;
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
                if (d.h[i] < 0.25) continue;
                const floor = d.y + d.base[i], top = floor - d.h[i], ox = d.x + (i + 0.5) * d.cw - px;
                if (py + Math.max(0, ox) * 0.92 - 2 <= floor && py + 18 >= top) { lo = Math.min(lo, i); hi = Math.max(hi, i); }
            }
        }
        if (hi >= 0) d.loosen(lo, hi, cur.vx, cur.vy);
    }

    // ── Falling ──
    function fall(dt) {
        const wind = windAt(t), target = clamp(Math.round(W * H / FLAKE_AREA), 25, 150);
        // Now and then a flake comes down where the pointer is, so its heap grows.
        if (cur.in && cur.kind !== 'none' && t > cur.gift && cur.heap.length < HEAP_MAX - 4 && cur.fy > 50 && parts.length < MAX_PARTS) {
            const p = flake(true);
            p.kind = 0; p.r = rand(1.5, 2.4); p.crystal = false; p.aim = true; p.a = 0;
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
            if (p.a < 1) p.a = Math.min(1, p.a + dt * 2.5);
            if ((p.kind !== 1 && land(p)) || p.y > H + 14 || (p.kind === 2 && (p.x < -24 || p.x > W + 24))) {
                if (p.kind !== 2) flakes--;
                parts[n] = parts[parts.length - 1]; parts.pop();
                continue;
            }
            if (p.kind !== 2) { if (p.x < -14) p.x += W + 28; else if (p.x > W + 14) p.x -= W + 28; }
        }
        for (let k = 0; flakes < target && k < 4 && parts.length < MAX_PARTS; k++) parts.push(flake(true));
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
        for (const d of view) {
            if (d.hidden || p.x < d.x || p.x >= d.x + d.w || (p.from === d && t < p.until)) continue;
            const i = Math.floor((p.x - d.x) / d.cw);
            if (!d.open[i] || d.cap[i] <= 0) continue;
            const lie = d.base[i] - d.h[i];
            if (p.py <= d.py + lie + 0.5 && p.y >= d.y + lie) { d.add(p.x, Math.PI * p.r * p.r * (p.kind === 2 ? 1 : GAIN)); return true; }
        }
        return false;
    }

    // ── Drawing ──
    function lights() {
        // The string along the top of the page, in swags, scrolling away with it.
        const y0 = -3 - (window.scrollY || 0);
        let i = 0;
        if (y0 > -40) {
            const spans = Math.max(2, Math.round(W / 250)), sw = (W + 40) / spans, sag = Math.min(17, sw * 0.075);
            ctx.beginPath();
            for (let k = 0; k < spans; k++) { const x0 = -20 + k * sw; ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + sw / 2, y0 + 2 * sag, x0 + sw, y0); }
            wire();
            for (let k = 0; k < spans; k++) {
                const m = Math.max(3, Math.round(sw / 38));
                for (let j = 1; j < m; j++) {
                    const s = j / m, x = -20 + k * sw + s * sw, y = y0 + 4 * sag * s * (1 - s);
                    const slope = 4 * sag * (1 - 2 * s) / sw;
                    bulb(x, y, Math.atan(slope) * 0.7 + (i % 2 ? 0.12 : -0.12), i++);
                }
            }
        }
        // On marked elements: round them, or standing along the top edge.
        for (const L of lit) {
            const r = L.el.getBoundingClientRect();
            if (!r.width || r.bottom < -30 || r.top > H + 30) continue;
            if (t - L.probed > 0.3) {
                L.probed = t;
                const x = (r.left + r.right) / 2, y = L.ring ? (r.top + r.bottom) / 2 : r.top + 2;
                const on = x > 0 && x < W && y > 0 && y < H ? document.elementFromPoint(x, y) : L.el;
                L.seen = !!on && (on === L.el || L.el.contains(on));
            }
            if (!L.seen) continue;
            let j = 100 + lit.indexOf(L) * 40;
            if (L.ring) {
                const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, R = Math.max(r.width, r.height) / 2 + 7;
                const n = clamp(Math.round(TAU * R / 24), 10, 30);
                ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); wire();
                for (let k = 0; k < n; k++) {
                    const a = k / n * TAU - Math.PI / 2;
                    bulb(cx + R * Math.cos(a), cy + R * Math.sin(a), a - Math.PI / 2 + (k % 2 ? 0.14 : -0.14), j++);
                }
            } else {
                const x0 = r.left + Math.max(10, L.rl * 0.75), x1 = r.right - Math.max(10, L.rr * 0.75), y = r.top - 0.5;
                if (x1 - x0 < 30) continue;
                ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); wire();
                const n = Math.max(2, Math.round((x1 - x0) / 30));
                for (let k = 0; k <= n; k++) bulb(x0 + (x1 - x0) * k / n, y + 1, Math.PI + (k % 2 ? 0.2 : -0.2), j++);
            }
        }
    }
    function wire() {
        ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        ctx.strokeStyle = dark ? 'rgba(70, 102, 78, 0.9)' : 'rgba(30, 62, 40, 0.85)';
        ctx.stroke();
    }
    // A bulb at (x, y), its socket there, turned by a (0: hanging straight down). Each twinkles
    // in its own time, and a slow wave runs along the string.
    function bulb(x, y, a, i) {
        const c = i % BULBS.length;
        const b = still ? 0.9 : clamp(0.62 + 0.3 * Math.sin(t * (0.8 + (i * 0.37) % 0.9) + i * 2.1) + 0.14 * Math.sin(t * 1.3 - i * 0.55), 0.2, 1);
        const cos = Math.cos(a), sin = Math.sin(a);
        ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * x, dpr * y);
        ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
        ctx.globalAlpha = b * (dark ? 0.8 : 0.42);
        ctx.drawImage(sprites.glow[c], -20, -10, 40, 40);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.5 + 0.5 * b;
        ctx.drawImage(sprites.bulb[c], -8, -1, 16, 16);
        ctx.globalAlpha = 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function drawDrifts() {
        const fill = new Path2D(), edge = new Path2D();
        for (const d of view) {
            if (d.hidden) continue;
            if (d.fade < 1) d.fade = Math.min(1, d.fade + 1 / 40);
            const f = smooth(d.fade), j = d.shake > 0 ? 1.3 * Math.sin(t * 95) : 0, cw = d.cw;
            const X = i => d.x + (i + 0.5) * cw + j, Y = i => d.y + d.base[i] - d.h[i] * f, F = i => d.y + d.base[i];
            for (let a = 0; a < d.n; a++) {
                if (d.h[a] * f < 0.2) continue;
                let b = a;
                while (b + 1 < d.n && d.h[b + 1] * f >= 0.2) b++;
                // The top, smoothed through the columns' midpoints, then back along the floor.
                const path = p => {
                    p.moveTo(X(a) - cw / 2, F(a));
                    p.lineTo(X(a), Y(a));
                    for (let i = a; i < b; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
                    p.lineTo(X(b), Y(b)); p.lineTo(X(b) + cw / 2, F(b));
                };
                path(fill); path(edge);
                for (let i = b; i >= a; i--) fill.lineTo(X(i), F(i));
                fill.closePath();
                a = b;
            }
        }
        ctx.lineJoin = 'round';
        if (dark) {
            ctx.fillStyle = '#eef3fa'; ctx.fill(fill);
            ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.stroke(edge);
            return;
        }
        // On a light page snow in shade: blue-white (white would not show on a white card),
        // with a white crest just under its edge, and a firmer edge.
        ctx.fillStyle = '#d5e1f0'; ctx.fill(fill);
        ctx.save();
        ctx.clip(fill); ctx.translate(0, 1.5);
        ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'; ctx.stroke(edge);
        ctx.restore();
        ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(104, 132, 172, 0.9)'; ctx.stroke(edge);
    }
    function drawParts() {
        const { flake: img, crystal } = sprites;
        for (const p of parts) {
            ctx.globalAlpha = p.a * (p.kind === 1 ? (dark ? 0.45 : 0.55) : 0.95);
            if (p.crystal) {
                const s = p.r * 4.2, cos = Math.cos(p.rot), sin = Math.sin(p.rot);
                ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * p.x, dpr * p.y);
                ctx.drawImage(crystal, -s / 2, -s / 2, s, s);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            } else {
                const s = p.r * 2.4;
                ctx.drawImage(img, p.x - s / 2, p.y - s / 2, s, s);
            }
        }
        ctx.globalAlpha = 1;
    }
    // The pointer's heap: its outline round all of it first, then the snow over that, so it
    // reads as one lump.
    function drawHeap() {
        if (!cur.in || !cur.heap.length) return;
        const at = (q, grow) => { ctx.moveTo(cur.x + q.dx + q.r + grow, cur.y + q.dy); ctx.arc(cur.x + q.dx, cur.y + q.dy, q.r + grow, 0, TAU); };
        ctx.beginPath(); for (const q of cur.heap) at(q, 1.2);
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.35)' : 'rgba(98, 126, 164, 0.7)'; ctx.fill();
        ctx.beginPath(); for (const q of cur.heap) at(q, 0.35);
        ctx.fillStyle = dark ? '#f4f8fd' : '#ffffff'; ctx.fill();
    }
    function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        drawDrifts();
        lights();
        drawParts();
        drawHeap();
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
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now; t += dt;
        const end = now + BUDGET;
        if (!canvas.isConnected) html.append(canvas);
        if (resized) { resized = false; size(); }
        if (now > themeAt) { theme(); themeAt = now + 1000; }
        track(end);
        if (!scanning && now >= nextScan) startScan();
        if (scanning) scanStep(end);
        for (const d of view) if (d.shake > 0 && (d.shake -= dt) <= 0) d.loosen(0, d.n - 1, d.push[0], d.push[1], 1);
        if (!still) { pointer(dt, now); fall(dt); }
        draw();
        raf = requestAnimationFrame(frame);
    }

    function build() {
        if (canvas || !running) return;
        canvas = document.createElement('canvas');
        canvas.className = 'christmas-snow';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;';
        printStyle = document.createElement('style');
        printStyle.textContent = '@media print { .christmas-snow { display: none !important; } }';
        document.head.append(printStyle);
        html.append(canvas);
        ctx = canvas.getContext('2d');
        const on = { signal: life.signal, passive: true, capture: true };
        window.addEventListener('resize', () => { resized = true; }, on);
        window.addEventListener('scroll', () => {
            // A long way scrolled: look for new places to settle sooner.
            const y = window.scrollY;
            if (Math.abs(y - scrollAt) > 120) { scrollAt = y; nextScan = Math.min(nextScan, performance.now() + 250); }
        }, on);
        document.addEventListener('pointermove', onMove, on);
        document.addEventListener('pointerout', onLeave, on);
        document.addEventListener('pointerdown', onPress, on);
        const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const calm = () => {
            still = !!motion?.matches;
            if (still) { parts = []; flakes = 0; cur.heap = []; }
        };
        motion?.addEventListener?.('change', calm, { signal: life.signal });
        calm();
        size(); theme();
        if (!still) for (let k = clamp(Math.round(W * H / FLAKE_AREA), 25, 150); k > 0; k--) parts.push(flake(false));
        raf = requestAnimationFrame(frame);
    }
    function start() {
        if (running) return;
        running = true;
        html.classList.add('christmas');
        life = new AbortController();
        if (document.body) build();
        else document.addEventListener('DOMContentLoaded', build, { once: true, signal: life.signal });
    }
    function stop() {
        if (!running) return;
        running = false;
        html.classList.remove('christmas');
        life?.abort();
        cancelAnimationFrame(raf);
        canvas?.remove(); printStyle?.remove();
        canvas = ctx = printStyle = null; raf = 0; last = 0;
        parts = []; flakes = 0; view = []; lit = []; grave = []; sampleQueue = []; scanning = null; nextScan = 0;
        drifts.clear(); cur.heap = []; cur.in = false; W = H = 0; resized = true;
    }
    const check = () => { if (forced ?? inSeason()) start(); else stop(); };
    check();
    setInterval(check, 60000);

    return {
        start() { forced = true; check(); },
        stop() { forced = false; check(); },
        auto() { forced = null; check(); },
        get on() { return running; },
        inSeason,
        get state() { return { flakes, falling: parts.length - flakes, drifts: drifts.size, inView: view.length, onPointer: cur.heap.length, lights: lit.length }; },
    };
})();
