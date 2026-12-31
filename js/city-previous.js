/* The city that was at the foot of the home page before Shkodra (js/city.js). It is kept to switch back:
   load this file instead of that one, in index.html and in 404.html (one of the two, never both).

   Frame buildings on both sides of the page, and a bridge between them behind the footer. They
   are worked out as structures are: every storey is a mass on a spring that yields (a shear
   building), and the columns and beams are drawn in the shape that such a frame bends to.
   • They are built when the page opens, and then sway a little in the wind, the tall ones slowly.
   • The pointer pushes the buildings that it passes through.
   • A click (or a tap) beside the links sends a tremor out from there. Where a storey yields,
     plastic hinges form at the ends of its beams (and at the foot of the columns): yellow,
     orange, red. The strength goes with the storey shear, so that they spread over the height
     and no storey is the soft one. No building ever falls; when it is quiet they are repaired.
   • The frames tick as they yield, softly, and less and less: the sound is made here too, and the
     button beside the one for the theme turns it off.
   • Under the bridge is a river. A tremor throws it from bank to bank, and a pointer that moves
     through it sends waves out.
   • The cat companion sits on a roof on the right, and is very heavy: its building sways slowly,
     and the cat with it. Its words stay where they are.
   • At Christmas snow gathers on the roofs until they are shaken, and the river dissolves it.
   • In the dark theme the windows are lit and the cars have lights.

   It is one canvas behind the page, which clicks go through; it is made here, so without scripts
   there is none. The city is the same on every visit (SEED). prefers-reduced-motion: it just
   stands there. */
(() => {
    'use strict';
    const footer = document.querySelector('.footer'), copyright = footer?.querySelector('.copyright');
    if (!copyright) return;

    const SEED = 7;
    const TAU = Math.PI * 2, STEP = 1 / 240;    // s: a step of the structures
    const HARD = 0.35;                          // stiffness after yielding, of that before
    const WAVE = 760;                           // px/s: a tremor along the ground
    const HINGES = ['#ffca28', '#fb8c00', '#e53935'];
    const COLOURS = {
        light: { line: '57, 73, 171', frame: 0.34, far: 0.055, ground: 0.4, window: '57, 73, 171', lit: 0.17, glass: 0.035, front: '57, 73, 171', rear: '57, 73, 171', car: 0.6, water: '2, 119, 189', deep: 0.17, shine: 0.5 },
        dark: { line: '140, 158, 255', frame: 0.36, far: 0.05, ground: 0.42, window: '255, 205, 120', lit: 0.72, glass: 0.03, front: '255, 236, 190', rear: '255, 92, 80', car: 0.9, water: '79, 179, 247', deep: 0.2, shine: 0.55 },
    };

    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.className = 'city';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    // As high as the window with the bars of a phone open: it stays the same while they slide away
    const pole = document.createElement('div');
    pole.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
    document.body.prepend(pole);
    const eye = window.visualViewport;          // what a visitor who zooms with two fingers sees

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const ease = v => v * v * (3 - 2 * v);
    // The same row of numbers for the same start
    const chance = (n) => () => {
        n = (n + 0x6D2B79F5) | 0;
        let t = Math.imul(n ^ (n >>> 15), 1 | n);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    let W = 0, H = 0, ground = 0, top = 0;      // px: the canvas, the ground in it, its top on the page
    let sharp = 0;                              // dots of the canvas in a px
    let half = 0, tower = 0, goal = 0;          // px: the bridge, from its middle to a pylon, and its height, now and soon
    let deck = 0, ramp = 0, shore = 0;          // px: its road over the ground, the way up to it; the river, from its middle to a bank
    let homes = [], far = [], cars = [], crane = null;
    let seat = null, cat = null;                // the building that the cat sits on, and the cat
    let tremors = [], time = 0, born = 0, shaken = -99;

    /* === THE BUILDINGS === */
    function building(rnd, x, bays, bw, floors, sh) {
        const n = floors, period = 0.32 + 0.1 * n;
        const w1 = TAU / period, k = (w1 / (2 * Math.sin(Math.PI / (2 * (2 * n + 1))))) ** 2;
        const kind = rnd();
        // Some step back at the top
        const step = n > 6 && bays > 2 && rnd() < 0.45 ? Math.round(n * (0.5 + rnd() * 0.25)) : n;
        const from = step < n && rnd() < 0.5 ? 1 : 0;
        return {
            x, bays, bw, n, sh, k, c: 0.04 * k / w1, step, from, to: step < n ? bays - (from ? 0 : 1) : bays,
            w: bays * bw, h: n * sh, period,
            // px: the drift that each storey yields at, as the shear under an inverted triangle of forces
            yields: Float32Array.from({ length: n + 1 }, (_, i) => sh * 0.055 * (0.05 + 0.95 * (n + 1 - i) * (n + i) / (n * (n + 1)))),
            brace: kind < 0.22 ? Math.floor(rnd() * bays) : -1,
            wall: kind > 0.8 ? Math.floor(rnd() * bays) : -1,
            phase: rnd() * TAU, delay: 0, up: 1, mass: 1, // of the roof; a storey is 1
            u: new Float32Array(n + 1), v: new Float32Array(n + 1), p: new Float32Array(n + 1), most: new Float32Array(n + 1),
            s: new Float32Array(n + 1), r: new Float32Array(n + 1), bends: new Uint8Array(n + 1), // which yield just now
            lights: Array.from({ length: n * bays }, () => ({ on: rnd() < 0.42, a: 0, k: 0.45 + 0.55 * rnd() })),
            stirred: false,
        };
    }
    const bay = (b, i) => i > b.step ? [b.from, b.to] : [0, b.bays]; // the bays of storey i

    function lay() {
        const page = document.documentElement, wide = page.clientWidth, from = page.getBoundingClientRect().top;
        const end = Math.floor(footer.getBoundingClientRect().bottom - from), view = pole.offsetHeight;
        const y = copyright.getBoundingClientRect().top - from - 15, below = end - Math.round(y);
        const links = document.querySelector('.home .button-groups'), small = wide < 700; // reaches on over the city (js/scripts.js)
        const room = links ? y - (links.getBoundingClientRect().bottom - from - (parseFloat(links.style.getPropertyValue('--reach')) || 0)) : 90;
        const high = small ? clamp(84 + (view - 664) * 0.28, 74, 134) : clamp(view * 0.44, 200, 400);
        const tall = high + (small ? 26 : 70);
        const size = [wide, Math.round(tall), below].join();
        // The road goes over the button for the theme, where that is under the bridge
        const knob = document.getElementById('theme-toggle-icon')?.getBoundingClientRect().top - from;
        deck = clamp(knob > y - 90 ? y - knob + 7 : 0, small ? 24 : 30, 80);
        goal = deck + (small ? 36 : clamp(room + 14 - deck, 36, 54)); // under the cards
        if (lay.size === size) { // the page above it changed: the city stays as it is
            top = Math.round(y) - ground;
            canvas.style.top = `${top}px`;
            if (seat) window.CatCompanion.element.style.top = `${top + ground - seat.h}px`;
            sharpen();
            return;
        }
        lay.size = size;
        W = wide; ground = Math.round(tall); H = ground + below; top = Math.round(y) - ground;
        canvas.style.cssText = `top:${top}px;width:${W}px;height:${H}px;--below:${below}px`;

        half = small ? clamp(W * 0.15, 46, 90) : 285; // a short bridge on a phone, and more of the city
        tower = goal;
        ramp = small ? 34 : 130; shore = half + (small ? 5 : 22);
        fill();
        homes = []; far = []; crane = null;
        const scale = small ? 1.12 : 1;
        for (const side of [-1, 1]) {
            const rnd = chance((small ? 313 : SEED) + side), reach = W / 2 - half, start = half + (small ? 13 : 40);
            // From the bridge outwards, so that a wider window only has more of it
            for (let d = start, i = 0; d < W / 2 + 20 && i < 40; i++) {
                const bays = 2 + Math.floor(rnd() * 3.4), bw = (15 + rnd() * 9) * scale, sh = (14 + rnd() * 5) * scale;
                const low = small ? 0.6 : 0.3, rise = low + (1 - low) * ease(clamp((d - half) / Math.min(reach, 430)));
                const floors = Math.max(2, Math.round(high * rise * (small ? 0.55 + 0.45 * rnd() : 0.42 + 0.58 * rnd()) / sh));
                const b = building(rnd, 0, bays, bw, floors, sh);
                b.x = Math.round(W / 2 + side * d - (side < 0 ? b.w : 0));
                b.delay = (d - half) / 900 + rnd() * 0.25;
                homes.push(b);
                d += b.w + (6 + rnd() * 16) * scale;
            }
            for (let d = start - 10 * scale; d < W / 2 + 60;) {
                const w = (34 + rnd() * 46) * scale, rise = 0.45 + 0.55 * ease(clamp((d - half) / Math.min(reach, 430)));
                far.push({ x: W / 2 + side * d - (side < 0 ? w : 0), w, h: high * rise * (0.6 + 0.5 * rnd()) });
                d += w + rnd() * 12 * scale;
            }
        }
        // A crane over one that is being built
        if (!small && W > 1100) {
            const b = homes.filter(q => q.x < W / 2 - half - 60 && q.x > 40).sort((p, q) => Math.abs(p.x - W * 0.17) - Math.abs(q.x - W * 0.17))[0];
            if (b) crane = { b, x: b.x + b.w + 9, h: Math.min(b.h + 52, ground - 14), jib: 92, a: 0.06, va: 0, last: 0 };
        }
        welcome();
        roof(small);
        const rnd = chance(SEED + 9);
        cars = Array.from({ length: Math.round(clamp(W / 190, 3, 9)) }, () => ({ x: rnd() * W, v: (24 + rnd() * 26) * scale * (rnd() < 0.5 ? -1 : 1) }));
        sharp = 0;
        sharpen();
    }

    // As many dots as the screen has for it, also when it is zoomed in: a canvas is not drawn again
    // by the browser then, only enlarged. It ends where a phone would run out of memory.
    function sharpen() {
        const dots = window.devicePixelRatio || 1, most = Math.min((W < 1000 ? 4096 : 8192) / W, Math.sqrt(16e6 / (W * H)));
        const want = Math.max(dots, Math.min(most, dots * (eye?.scale || 1)));
        if (Math.abs(want - sharp) < 0.02 * want) return;
        sharp = want;
        canvas.width = Math.round(W * sharp);
        canvas.height = Math.round(H * sharp);
        draw();                                 // now: it is empty after this
    }

    /* === THE CAT ===
       js/cat-companion.js draws it. Here it gets the best roof on the right (a wide one, on a tall
       building) that leaves room for the cat and its words between the links and the edge of the
       window. Its element stands still on the roof at rest, and so do its words; draw() moves only
       the cat in it, with the roof. */
    const SLOW = 2.1;                           // rad/s: the sway of a building with the cat on it
    function welcome() {
        const el = window.CatCompanion?.element, middle = b => b.x + (b.from + b.to) / 2 * b.bw;
        const worth = b => 1.3 * Math.min(72, (b.to - b.from) * b.bw) + 2.6 * Math.min(14, b.n);
        seat = !el || W < 1000 ? null : homes.filter(b => middle(b) > W / 2 + 380 && middle(b) < W - 58)
            .sort((a, b) => worth(b) - worth(a))[0] ?? null;
        cat = seat && el.querySelector('.cat-companion-cat');
        el?.classList.toggle('on-roof', !!seat);
        if (el && !seat) el.style.left = el.style.top = el.querySelector('.cat-companion-cat').style.transform = ''; // its corner
        if (!seat) return;
        el.style.left = `${middle(seat)}px`;
        el.style.top = `${top + ground - seat.h}px`;
        seat.mass = Math.max(1, seat.k / (seat.n * SLOW * SLOW) - seat.n / 3);
        seat.period = TAU / SLOW;
        seat.yields.fill(seat.sh * 0.055);      // the same shear in every storey, from the roof down
    }

    /* === THE GROUND ===
       Where it is at x, across and up: a tremor is a short burst of waves on its way outwards. The
       river gets only the slow part of it (soft): the quick one would cover it in ripples. */
    function shake(x, soft) {
        let across = 0, up = 0;
        for (const q of tremors) {
            const s = time - q.t - Math.abs(x - q.x) / WAVE;
            if (s <= 0 || s > 5) continue;
            const a = q.size * (soft ? ease(Math.min(1, s / 0.5)) : Math.min(1, s / 0.25)) * Math.exp(-s * 1.05) / (1 + Math.abs(x - q.x) / 1500);
            across += a * (6 * Math.sin(s * 5.1) + 3.6 * Math.sin(s * 9.7 + 1) + (soft ? 0 : 1.6 * Math.sin(s * 19 + 2)));
            up += a * (1.5 * Math.sin(s * 31 + x * 0.05) + 1.1 * Math.sin(s * 47 - x * 0.09));
        }
        return [across, up];
    }
    const wind = (b, i) => Math.pow(i / b.n, 1.4) * b.h * 0.0075 * Math.sin(time * 2.6 / b.period + b.phase) * (0.65 + 0.35 * Math.sin(time * 0.31 + b.phase * 2));

    function move(dt) {
        const shaking = tremors.length > 0, quiet = time - shaken > 3.2;
        for (const b of homes) {
            if (!shaking && !b.stirred) continue;
            const { u, v, p, most, k, c, n, yields } = b;
            if (b === seat) for (const q of tremors) { // a slow, long shove, away from the tremor
                const s = time - q.t - Math.abs(b.x - q.x) / WAVE, way = Math.sign(b.x - q.x);
                if (s > 0 && s < 0.7 && way * v[n] < 28 && way * u[n] < 14) v[n] += way * q.size * 40 * dt;
            }
            for (let t = dt; t > 1e-6; t -= STEP) {
                u[0] = shaking ? shake(b.x + b.w / 2)[0] : u[0] * 0.98;
                let below = 0;
                for (let i = 1; i <= n + 1; i++) {
                    let f = 0;
                    if (i <= n) {
                        const d = u[i] - u[i - 1], e = d - p[i];
                        if (Math.abs(e) > yields[i]) {
                            if (!b.bends[i]) { b.bends[i] = 1; crack(b.x + b.w / 2, Math.abs(d) / yields[i]); }
                            p[i] = d - Math.sign(e) * yields[i];
                            most[i] = Math.max(most[i], Math.min(5, Math.abs(d) / yields[i]));
                        } else if (Math.abs(e) < yields[i] * 0.8) b.bends[i] = 0;
                        f = k * ((1 - HARD) * (d - p[i]) + HARD * d) + c * (v[i] - v[i - 1]);
                    }
                    if (i > 1) v[i - 1] += ((f - below) / (i > n ? b.mass : 1) - 0.25 * v[i - 1]) * STEP;
                    below = f;
                }
                for (let i = 1; i <= n; i++) u[i] += v[i] * STEP;
            }
            let much = 0;
            for (let i = 1; i <= n; i++) {
                if (quiet) { // the repairs
                    p[i] *= Math.exp(-dt / 0.9);
                    most[i] = most[i] > 0.02 ? most[i] - dt * 1.1 : 0;
                }
                much = Math.max(much, Math.abs(u[i]), Math.abs(v[i]) * 0.1, most[i]);
            }
            shed(b, dt);
            b.stirred = shaking || much > 0.08;
            if (!b.stirred) { u.fill(0); v.fill(0); p.fill(0); most.fill(0); }
        }
        if (crane) { // the load on its rope
            const at = shake(crane.x)[0] * 3 + wind(crane.b, crane.b.n) * 2, push = (at - crane.last) / Math.max(dt, 0.004);
            crane.last = at;
            crane.va += (-9 * crane.a - 0.35 * crane.va - push * 0.05) * dt;
            crane.a = clamp(crane.a + crane.va * dt, -0.7, 0.7);
        }
        for (const c of cars) {
            c.x += c.v * dt;
            if (c.x < -20) c.x = W + 20;
            if (c.x > W + 20) c.x = -20;
        }
        tremors = tremors.filter(q => time - q.t < 5 + W / WAVE);
    }

    /* === THE RIVER ===
       Shallow water: the surface (h, px over its level) falls where the water flows apart, and the
       water (q, px/s) runs down the slope of the surface. Its banks move with the ground, so that in
       a tremor it is left behind, piles up at one bank and runs to the other:

           ∂q/∂t = -g ∂h/∂x - a(x, t) - r q + ν ∂²q/∂x²,     ∂h/∂t = -d ∂q/∂x,     q = 0 at the banks

       All waves run at one speed here, so a short ripple would never spread out and vanish: ν, how
       thick the water is, takes the short ones away within a second and leaves the long ones alone.
       Where it hits a bank or a pylon hard it splashes, and the drops make rings where they fall. */
    const CELL = 3, SPEED = 105, FALL = 380, THICK = 90; // px; px/s: a wave on it; px/s²; px²/s
    const level = 5, TALL = 14;                 // px: its surface under the ground; no wave is higher, so that it stays in its bed
    let h = new Float32Array(0), q = h, drops = [], wet = false, high = 0;
    const hand = { x: 0, to: 0, force: 0, turn: 0 }; // the pointer in the water
    function fill() {
        h = new Float32Array(Math.round(2 * shore / CELL)); q = new Float32Array(h.length + 1);
        drops = []; wet = false; high = hand.force = 0;
    }
    const cell = x => clamp(Math.round((x - W / 2 + shore) / CELL), 0, h.length - 1);
    const breeze = x => calm.matches ? 0 : 0.7 * Math.sin(x * 0.075 - time * 1.5) + 0.5 * Math.sin(x * 0.043 + time * 1.1 + 2);
    const surface = i => TALL * Math.tanh(h[i] / TALL) + breeze(i * CELL);
    const splash = (x, up) => { if (drops.length < 90) drops.push({ x, y: ground + level, vx: (Math.random() - 0.5) * 70, vy: -up * (0.6 + 0.6 * Math.random()) }); };
    // What falls in presses the water down there, deep px and about wide px to each side: never so narrow
    // that a wave would be only a few cells long
    function dent(x, deep, wide) {
        const at = cell(x), reach = Math.ceil(3 * wide / CELL);
        for (let i = Math.max(0, at - reach); i <= Math.min(h.length - 1, at + reach); i++) h[i] -= deep * Math.exp(-(((i - at) * CELL / wide) ** 2) / 2);
    }
    // The pointer pushes the water to and fro, softly and over some width, so that waves roll away from
    // it: one for every so many px that it goes, and a few more after it stops
    function stir(dt) {
        const long = clamp(shore * 0.5, 58, 84), wide = long / 6;
        const go = (hand.to - hand.x) * (1 - Math.exp(-dt / 0.07)), way = Math.abs(go) + SPEED * dt, parts = Math.ceil(way / 5);
        const much = 21 / wide * hand.force * clamp(1.15 - high / 6) * way / parts; // no more when they are high
        for (let p = 0; p < parts; p++) {
            const at = (hand.x + go * (p + 0.5) / parts - W / 2 + shore) / CELL, reach = 3 * wide / CELL;
            hand.turn += way / parts * TAU / long;
            for (let i = Math.max(1, Math.ceil(at - reach)); i <= Math.min(h.length - 1, at + reach); i++) q[i] += much * Math.cos(hand.turn) * Math.exp(-(((i - at) * CELL / wide) ** 2) / 2);
        }
        hand.x += go;
        hand.force *= Math.exp(-dt / 0.45);
        if (hand.force < 0.03) hand.force = 0;
    }
    function flow(dt) {
        const shaking = tremors.length > 0, n = h.length;
        if (!shaking && !wet && !drops.length && !hand.force) return;
        if (hand.force) stir(dt);
        const push = new Float32Array(n + 1);
        if (shaking) { // how the ground speeds up, at every 12th place, and between them
            const e = 0.012, a = [];
            for (let i = 0; i <= n + 12; i += 12) {
                const x = W / 2 - shore + i * CELL, now = shake(x, true)[0]; time += e; const next = shake(x, true)[0]; time -= 2 * e; const last = shake(x, true)[0]; time += e;
                a.push((next - 2 * now + last) / (e * e));
            }
            for (let i = 0; i <= n; i++) { const m = i / 12, j = Math.floor(m); push[i] = 1.05 * (a[j] + (a[j + 1] - a[j]) * (m - j)); }
        }
        const steps = Math.ceil(dt * SPEED / CELL / 0.7), t = dt / steps, k = SPEED * SPEED / FALL / CELL;
        const thick = THICK * t / CELL ** 2, less = 1 - (0.75 + 0.1 * Math.max(0, high - 7)) * t; // high waves lose more
        for (let s = 0; s < steps; s++) {
            for (let i = 1, before = q[0]; i < n; i++) {
                const now = q[i];
                q[i] = (now + thick * (before - 2 * now + q[i + 1]) - t * (FALL * (h[i] - h[i - 1]) / CELL + push[i])) * less;
                before = now;
            }
            for (let i = 0; i < n; i++) h[i] -= t * k * (q[i + 1] - q[i]);
        }
        high = 0;
        for (let i = 0; i < n; i++) high = Math.max(high, Math.abs(h[i]));
        if (time - shaken < 15) for (const x of [-shore + 3, shore - 3, -half, half]) if (h[cell(W / 2 + x)] > 6 && Math.random() < dt * 45) splash(W / 2 + x + (Math.random() - 0.5) * 9, 60 + 6 * Math.min(12, h[cell(W / 2 + x)]));
        for (const o of drops) {
            o.vy += FALL * dt; o.x += o.vx * dt; o.y += o.vy * dt;
            if (o.vy > 0 && o.y > ground + level - surface(cell(o.x))) { o.gone = true; if (Math.abs(o.x - W / 2) < shore) dent(o.x, 0.45, 8); }
        }
        drops = drops.filter(o => !o.gone);
        wet = high > 0.12;
        if (!wet && !shaking && !hand.force) { h.fill(0); q.fill(0); }
    }
    function water(C, open) {
        const n = h.length, x0 = W / 2 - shore, y = i => ground + level + (1 - open) * 26 - surface(i), bed = Math.max(H, ground + level + 12);
        const lines = g.createLinearGradient(0, ground + level - 8, 0, bed);
        lines.addColorStop(0, `rgba(${C.water}, ${C.deep * 1.5})`); lines.addColorStop(1, `rgba(${C.water}, ${C.deep * 0.25})`);
        g.save();
        g.beginPath();
        g.moveTo(x0 - 7, 0); g.lineTo(x0 - 7, ground - 14); g.lineTo(x0 - 3, ground); g.lineTo(x0 + 16, bed); // the banks go down inwards
        g.lineTo(W - x0 - 16, bed); g.lineTo(W - x0 + 3, ground); g.lineTo(W - x0 + 7, ground - 14); g.lineTo(W - x0 + 7, 0);
        g.clip();
        g.beginPath();
        g.moveTo(x0 - 8, y(0));
        for (let i = 0; i < n; i++) g.lineTo(x0 + (i + 0.5) * CELL, y(i));
        g.lineTo(W - x0 + 8, y(n - 1));
        g.lineWidth = 1.3; g.strokeStyle = `rgba(${C.water}, ${C.shine})`; g.stroke();
        g.lineTo(W - x0 + 8, bed); g.lineTo(x0 - 8, bed);
        g.fillStyle = lines; g.fill();
        // The pylons in it, broken by the waves, and the light on them
        g.beginPath();
        for (const s of [-1, 1]) for (const o of [-3, 3]) {
            const x = W / 2 + s * half + o, i = cell(x);
            for (let d = 2; d < bed - ground - level; d += 2) { const w = (h[clamp(i + (d >> 1), 0, n - 1)] - h[clamp(i - (d >> 1), 0, n - 1)]) * 0.5 + Math.sin(d * 0.8 - time * 2.4) * 0.05 * d; g[d === 2 ? 'moveTo' : 'lineTo'](x + w, ground + level + d); }
        }
        g.lineWidth = 1; g.strokeStyle = `rgba(${C.line}, ${C.frame * 0.45})`; g.stroke();
        g.beginPath();
        for (let k = 0; k < shore / 11; k++) {
            const m = (k * 0.618034) % 1, d = 5 + ((k * 0.381966 * 7) % 1) * Math.max(3, bed - ground - level - 8), long = (5 + 11 * ((k * 0.7549) % 1)) * (0.75 + 0.25 * Math.sin(time * 0.9 + k * 2));
            const x = x0 + 14 + m * (2 * shore - 28) + 3 * Math.sin(time * 0.35 + k), i = cell(x), at = ground + level + d - surface(i) * (1 - d / 60);
            g.moveTo(x - long / 2, at); g.lineTo(x + long / 2, at);
        }
        g.lineWidth = 0.9; g.strokeStyle = `rgba(${C.water}, ${C.shine * 0.42})`; g.stroke();
        g.restore();
        g.fillStyle = `rgba(${C.water}, ${Math.min(1, C.shine * 1.4)})`;
        g.beginPath();
        for (const o of drops) { g.moveTo(o.x + 1.3, o.y); g.arc(o.x, o.y, 1.3, 0, TAU); }
        g.fill();
    }

    /* === THE SNOW ===
       At Christmas (js/holidays.js, whose flakes these are) it lies on the roofs, as columns of COL px:
       one that comes down there makes it deeper, and a roof that is shaken fast throws it off. */
    const COL = 4;
    let roofs = [];
    const snowing = () => document.documentElement.dataset.holiday === 'christmas';
    function roof(small) {
        roofs = homes.flatMap((b) => [[b.n, b.from, b.to], [b.step, 0, b.step < b.n ? b.from : 0], [b.step, b.to, b.step < b.n ? b.bays : b.to]]
            .filter(([, from, to]) => to > from).map(([i, from, to]) => {
                const w = (to - from) * b.bw, n = Math.max(3, Math.round(w / COL)), deep = small ? 4.6 : 6.4;
                // Not so deep at its ends; it has been snowing for a while already.
                const cap = Float32Array.from({ length: n }, (_, k) => deep * Math.min(1, 0.35 + 0.3 * Math.min(k, n - 1 - k)) * (0.8 + 0.4 * Math.random()));
                return { b, i, x: b.x + from * b.bw, w, cap, h: cap.map((c) => c * (calm.matches ? 0.8 : 0.35)), y: 0, bare: 0 };
            }));
    }
    // A flake that falls from was to y (px in the window)
    window.Holidays?.places?.add((x, y, was, area, near) => {
        const up = window.scrollY - top, now = y + up, X = x + window.scrollX;
        if (now < 0 || calm.matches) return;
        if (near) for (const r of roofs) {
            const k = Math.floor((X - r.x - r.b.s[r.i]) / r.w * r.h.length);
            if (k < 0 || k >= r.h.length || !r.y || time < r.bare || was + up > r.y || now < r.y - r.h[k]) continue;
            for (let j = -3; j <= 3; j++) if (r.h[k + j] !== undefined) r.h[k + j] = Math.min(r.cap[k + j], r.h[k + j] + area / COL * [0.22, 0.18, 0.12, 0.09][Math.abs(j)]);
            return 'stays';
        }
        if (now > ground + (Math.abs(X - W / 2) < shore - 4 ? level - surface(cell(X)) : 0)) return 'melts';
    });
    function shed(b, dt) {
        if (!snowing()) return;
        for (const r of roofs) {
            const v = b.v[r.i], much = r.b === b ? (Math.abs(v) - (b === seat ? 9 : 16)) / 9 : 0;
            if (much <= 0) continue;
            if (b === seat) window.CatCompanion.mascot?.shed?.();
            const lumps = [];
            for (let k = 0; k < r.h.length; k += 4) {
                if (Math.random() > dt * much) continue;
                let area = 0;
                for (let j = k; j < Math.min(k + 4, r.h.length); j++) { area += r.h[j] * COL; r.h[j] = 0; }
                for (let n = Math.ceil(area / 16), j = 0; area > 3 && j < n; j++) lumps.push({
                    x: r.x + b.s[r.i] + (k + 4 * Math.random()) * COL - window.scrollX, y: top + r.y - 2 - window.scrollY,
                    vx: v * 0.8 + (Math.random() - 0.5) * 50, vy: -15 - 45 * Math.random(), r: Math.sqrt(area / n / Math.PI),
                });
            }
            if (lumps.length) { r.bare = time + 1.2; window.Holidays.scatter(lumps); } // none stays on it for a moment
        }
    }
    function snow(night, built) {
        g.beginPath();
        for (const r of roofs) {
            const { b, h, w } = r, n = h.length, x = r.x + b.s[r.i], step = w / n;
            r.y = built(b) >= r.i ? ground - r.i * b.sh : 0;
            if (!r.y || !h.some((v) => v > 0.25)) continue;
            g.moveTo(x - 0.5, r.y + 0.6);
            for (let k = 0; k < n; k++) {
                const px = x + (k + 0.5) * step, py = r.y - h[k];
                g.quadraticCurveTo(px, py, k < n - 1 ? px + step / 2 : x + w + 0.5, k < n - 1 ? (py + r.y - h[k + 1]) / 2 : r.y + 0.6);
            }
            g.closePath();
        }
        g.fillStyle = night ? 'rgba(222, 232, 250, 0.92)' : '#e2ebf7';
        g.fill();
        g.lineWidth = 0.9;
        g.strokeStyle = night ? 'rgba(222, 232, 250, 0.35)' : 'rgba(112, 145, 194, 0.8)';
        g.stroke();
    }

    /* === THE SOUND ===
       A frame that yields ticks, like a clock or dry wood: a click and two short tones that die away in
       a few hundredths of a second, worked out below. A tremor has only so many, further and further
       apart, and the browser allows none before the visitor has clicked. */
    const SPEAKER = 'M48 352l48 0 134.1 119.2c6.4 5.7 14.6 8.8 23.1 8.8 19.2 0 34.8-15.6 34.8-34.8l0-378.4c0-19.2-15.6-34.8-34.8-34.8-8.5 0-16.7 3.1-23.1 8.8L96 160 48 160c-26.5 0-48 21.5-48 48l0 96c0 26.5 21.5 48 48 48z';
    const LOUD = 'M380.6 181.5c-10.3-8.4-25.4-6.8-33.8 3.5s-6.8 25.4 3.5 33.8C361.1 227.6 368 241 368 256s-6.9 28.4-17.7 37.3c-10.3 8.4-11.8 23.5-3.5 33.8s23.5 11.8 33.8 3.5C402.1 312.9 416 286.1 416 256s-13.9-56.9-35.5-74.5z';
    const MUTE = 'M367 175c-9.4 9.4-9.4 24.6 0 33.9l47 47-47 47c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l47-47 47 47c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-47-47 47-47c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0l-47 47-47-47c-9.4-9.4-24.6-9.4-33.9 0z';
    let heard = true, audio = null, ticks = [], left = 0, soon = 0, idle = 0;
    try { heard = localStorage.getItem('sound') !== 'off'; } catch (e) { /* on */ }
    function tune(to) {                         // from a click: that is when a browser allows sound
        if (!heard || calm.matches) return;
        try {
            if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // silent with the switch of an iPhone
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            if (audio.state !== 'running') audio.resume();
        } catch (e) { return; }
        if (!ticks.length) ticks = [1750, 2150, 2600].map((tone) => tick(audio, tone));
        left = to; soon = 0;
        clearTimeout(idle);
        idle = setTimeout(() => audio.suspend(), 12000);
    }
    function tick(on, tone) {
        const rate = on.sampleRate, buffer = on.createBuffer(1, Math.round(rate * 0.07), rate), d = buffer.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
            const t = i / rate;
            d[i] = Math.min(1, t / 0.0003) * (0.45 * (Math.random() * 2 - 1) * Math.exp(-t / 0.0011)
                + 0.4 * Math.sin(TAU * tone * t) * Math.exp(-t / 0.0055) + 0.3 * Math.sin(TAU * tone * 0.37 * t) * Math.exp(-t / 0.012));
        }
        return buffer;
    }
    function crack(x, hard) {
        const now = performance.now();
        if (!audio || !left || !heard || now < soon) return;
        play(x, 0.08 + 0.05 * Math.min(1, hard / 4));
        left--;
        soon = now + (60 + 14 * (TICKS - left)) * (0.6 + 0.8 * Math.random());
    }
    const TICKS = 16;                           // of a tremor, at most
    function play(x, loud, after = 0) {
        const from = audio.createBufferSource(), much = audio.createGain(), side = audio.createStereoPanner?.();
        from.buffer = ticks[Math.floor(Math.random() * ticks.length)];
        from.playbackRate.value = 0.85 + 0.3 * Math.random();
        much.gain.value = loud;
        from.connect(much);
        if (side) { side.pan.value = clamp((x / W - 0.5) * 1.4, -0.7, 0.7); much.connect(side).connect(audio.destination); }
        else much.connect(audio.destination);
        from.start(audio.currentTime + after);
    }
    const knob = document.createElement('button');
    knob.type = 'button';
    knob.className = 'theme-toggle sound-toggle';
    const label = () => {
        knob.innerHTML = `<svg class="icon" viewBox="0 0 576 512" aria-hidden="true"><path d="${SPEAKER}"/><path d="${heard ? LOUD : MUTE}"/></svg>`;
        knob.title = `Sound: ${heard ? 'On' : 'Off'}`;
        knob.setAttribute('aria-label', knob.title);
        knob.hidden = calm.matches;             // nothing shakes, nothing ticks
    };
    knob.addEventListener('click', () => {
        heard = !heard;
        try { localStorage.setItem('sound', heard ? 'on' : 'off'); } catch (e) { /* for this visit */ }
        label();
        if (heard) { tune(0); if (audio) [0, 0.13].forEach((after) => play(W / 2, 0.11, after)); }
    });
    label();
    footer.querySelector('.footer-tools')?.append(knob);

    /* === THE DRAWING === */
    function draw() {
        const html = document.documentElement, set = html.dataset.theme;
        const night = set === 'dark' || (set !== 'light' && dark.matches), C = COLOURS[night ? 'dark' : 'light'];
        const age = calm.matches ? 99 : time - born;
        g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
        g.save();
        if (awake && eye?.scale > 1.05) {       // zoomed in: only what is seen, and a little round it
            const w = eye.width, h = eye.height;
            g.beginPath();
            g.rect(eye.pageLeft - w / 4, eye.pageTop - top - h / 4, w * 1.5, h * 1.5);
            g.clip();
        }
        g.clearRect(0, 0, W, H);
        g.lineCap = 'round';

        // Far away
        g.fillStyle = `rgba(${C.line}, ${C.far})`;
        g.beginPath();
        for (const f of far) {
            const h = f.h * ease(clamp((age - 0.1) / 1.4));
            g.rect(f.x, ground - h, f.w, h);
        }
        g.fill();

        const grown = (b) => clamp((age - 0.25 - b.delay) / (0.5 + b.n * 0.05)) * b.n; // how many storeys stand
        const frames = new Path2D(), thin = new Path2D(), glass = new Path2D(), walls = new Path2D(), dots = [new Path2D(), new Path2D(), new Path2D()];
        let marks = 0;
        for (const b of homes) {
            const { x, bw, sh, n, u, s, r, most } = b, built = grown(b);
            const base = ground + (tremors.length && b !== seat ? shake(x + b.w / 2)[1] * 0.5 : 0);
            for (let i = 0; i <= n; i++) s[i] = u[i] + (calm.matches ? 0 : wind(b, i));
            if (b === seat) cat.style.transform = `translate(${s[n].toFixed(2)}px, ${((n - built) * sh).toFixed(2)}px)`; // up with the building, too
            for (let i = 0; i <= n; i++) { // how far each joint turns
                const under = i ? (s[i] - s[i - 1]) / sh : 0, over = i < n ? (s[i + 1] - s[i]) / sh : under;
                r[i] = i ? 0.42 * (under + over) : 0;
            }
            for (let i = 1; i <= Math.ceil(built); i++) {
                const part = Math.min(1, built - i + 1), [a, z] = bay(b, i), y0 = base - (i - 1) * sh, y1 = y0 - sh * part;
                const xa = x + s[i - 1], xb = x + s[i], bent = Math.abs(s[i] - s[i - 1]) > 0.25 || Math.abs(r[i]) > 0.02;
                for (let j = a; j <= z; j++) {
                    const p = xa + j * bw, q = xb + j * bw;
                    frames.moveTo(p, y0);
                    if (bent) frames.bezierCurveTo(p + r[i - 1] * sh / 3, y0 - sh / 3, q - r[i] * sh / 3, y1 + sh / 3, q, y1);
                    else frames.lineTo(q, y1);
                }
                if (part < 1) continue;
                for (let j = a; j < z; j++) {
                    const p = xb + j * bw;
                    frames.moveTo(p, y1);
                    if (bent) frames.bezierCurveTo(p + bw / 3, y1 + r[i] * bw / 3, p + bw * 2 / 3, y1 - r[i] * bw / 3, p + bw, y1);
                    else frames.lineTo(p + bw, y1);
                    const l = b.lights[(i - 1) * b.bays + j], pa = xa + j * bw;
                    if (j === b.brace) {
                        thin.moveTo(pa, y0); thin.lineTo(p + bw, y1);
                        thin.moveTo(pa + bw, y0); thin.lineTo(p, y1);
                        continue;
                    }
                    const path = j === b.wall ? walls : glass;
                    if (path === walls || l.a < 0.02) {
                        const m = path === walls ? 0 : 2.5;
                        path.moveTo(pa + m, y0 - m); path.lineTo(p + m, y1 + m); path.lineTo(p + bw - m, y1 + m); path.lineTo(pa + bw - m, y0 - m);
                    } else {
                        g.fillStyle = `rgba(${C.window}, ${(C.glass + (C.lit - C.glass) * l.a * l.k).toFixed(3)})`;
                        g.beginPath();
                        g.moveTo(pa + 2.5, y0 - 2.5); g.lineTo(p + 2.5, y1 + 2.5); g.lineTo(p + bw - 2.5, y1 + 2.5); g.lineTo(pa + bw - 2.5, y0 - 2.5);
                        g.fill();
                    }
                }
                if (most[i] > 0) {
                    const path = dots[most[i] < 1.8 ? 0 : most[i] < 2.8 ? 1 : 2], size = Math.min(1.9, most[i] * 1.9) * Math.min(1, sh / 13);
                    const dot = (q, y) => { path.moveTo(q + size, y); path.arc(q, y, size, 0, TAU); };
                    for (let j = a; j < z; j++) if (j !== b.brace && j !== b.wall) { dot(xb + j * bw + 3, y1); dot(xb + (j + 1) * bw - 3, y1); }
                    if (i === 1) for (let j = 0; j <= b.bays; j++) dot(xa + j * bw, y0 - 3);
                    marks++;
                }
            }
        }
        g.fillStyle = `rgba(${C.line}, ${C.glass})`;
        g.fill(glass);
        g.fillStyle = `rgba(${C.line}, ${C.frame * 0.4})`;
        g.fill(walls);

        const open = ease(clamp((age - 0.2) / 1.3));
        water(C, open);
        bridge(frames, thin, open);
        if (crane) lift(frames, thin, clamp((age - 0.9) / 0.9), C);

        g.lineWidth = 1.2;
        g.strokeStyle = `rgba(${C.line}, ${C.frame})`;
        g.stroke(frames);
        g.lineWidth = 0.8;
        g.strokeStyle = `rgba(${C.line}, ${C.frame * 0.6})`;
        g.stroke(thin);
        if (snowing()) snow(night, grown);
        if (marks) dots.forEach((path, i) => { g.fillStyle = HINGES[i]; g.fill(path); });

        // The ground writes the tremor down as it goes by.
        g.beginPath();
        const reach = W / 2 * ease(clamp(age / 1.1));
        for (const s of [-1, 1]) { // from its edge to the river, and down the bank
            const lands = Math.max(shore + 3, reach);
            g.moveTo(W / 2 + s * lands, ground + (tremors.length ? shake(W / 2 + s * lands)[1] : 0));
            for (let d = lands; d > shore + 3; d -= tremors.length ? 3 : lands) g.lineTo(W / 2 + s * Math.max(d, shore + 3), ground + (tremors.length ? shake(W / 2 + s * d)[1] : 0));
            g.lineTo(W / 2 + s * (shore + 3), ground); g.quadraticCurveTo(W / 2 + s * (shore - 1), ground + 1, W / 2 + s * (shore - 5), ground + 13);
        }
        g.lineWidth = 1.4;
        g.strokeStyle = `rgba(${C.line}, ${C.ground})`;
        g.stroke();

        if (age > 1.6) for (const c of cars) {
            const y = ground - 2.6 - road(c.x) + (tremors.length ? shake(c.x)[1] : 0), way = Math.sign(c.v), a = C.car * clamp((age - 1.6) / 0.8);
            g.fillStyle = `rgba(${C.front}, ${a})`;
            g.fillRect(c.x + (way > 0 ? 2 : -4), y - 1, 2, 2);
            g.fillStyle = `rgba(${C.rear}, ${a * 0.8})`;
            g.fillRect(c.x + (way > 0 ? -4 : 2), y - 1, 2, 2);
        }
        g.restore();
    }

    // The road: along the ground, up the ramps, and a little higher in the middle of the river
    const road = x => {
        const d = Math.abs(x - W / 2);
        return d < half ? deck * (1 + 0.07 * (1 - (d / half) ** 2)) : deck * ease(clamp((half + ramp - d) / ramp));
    };

    // Two pylons, the cables over them, and the road between
    function bridge(frames, thin, open) {
        const m = W / 2, side = ramp * 0.8, low = 5, foot = ground + level + 3, tops = [-1, 1].map(s => {
            const [a, b] = tremors.length ? shake(m + s * half) : [0, 0];
            return { x: m + s * half, a: a * 1.6, y: ground - tower * open + b * 0.4 };
        });
        const heave = (d) => tremors.length ? shake(m + d * half)[1] * 1.6 * (1.3 - Math.min(1, d * d)) : 0;
        for (const t of tops) for (const o of [-3, 3]) {
            frames.moveTo(t.x + o, foot);
            frames.quadraticCurveTo(t.x + o, (ground + t.y) / 2, t.x + o * 0.6 + t.a, t.y);
        }
        for (const t of tops) { frames.moveTo(t.x - 7, foot); frames.lineTo(t.x + 7, foot); }
        const far = (half + ramp) * open, rise = x => ground - road(x) * open + (Math.abs(x - m) < half + ramp ? heave((x - m) / half) : 0);
        for (const o of [0, 2.6]) for (let x = m - far, first = true; x <= m + far; x += 6, first = false) { if (o && Math.abs(x - m) > half + ramp * 0.62) { first = true; continue; } frames[first || (o && Math.abs(x - 6 - m) > half + ramp * 0.62) ? 'moveTo' : 'lineTo'](x, rise(x) + o); }
        for (const s of [-1, 1]) for (let k = 1; k < (ramp > 60 ? 4 : 2); k++) { const x = m + s * (half + (ramp > 60 ? 4 + k * 27 : 14)); thin.moveTo(x, rise(x) + 2.6); thin.lineTo(x, ground + (Math.abs(x - m) < shore ? level : 0)); }
        if (open < 0.6) return;
        const show = (open - 0.6) / 0.4, dip = (d) => deck * 1.07 + low + (tower - deck * 1.07 - low) * d * d; // d: 0 in the middle, 1 at a pylon
        for (const s of [-1, 1]) {
            const t = tops[(s + 1) / 2];
            frames.moveTo(t.x + t.a, t.y);
            for (let k = 0; k <= 20; k++) { const d = 1 - show * k / 20; frames.lineTo(m + s * d * half + t.a * d, ground - dip(d) + heave(s * d)); }
            frames.moveTo(t.x + t.a, t.y);
            frames.quadraticCurveTo(t.x + s * side * 0.4, ground - deck - (tower - deck) * 0.3, t.x + s * side * show, ground - road(t.x + s * side) - (tower - deck) * (1 - show));
            for (let d = 0.94; d > Math.max(0.16, 1 - show); d -= 0.06) {
                const x = m + s * d * half;
                thin.moveTo(x + t.a * d, ground - dip(d) + heave(s * d));
                thin.lineTo(x, ground - road(x) + heave(s * d));
            }
        }
    }

    function lift(frames, thin, open, C) {
        const { x, h, jib, a } = crane, up = h * ease(clamp(open * 1.6)), sway = tremors.length ? shake(x)[0] * 1.8 : 0, y = ground - up, tx = x + sway;
        for (const o of [-3, 3]) { frames.moveTo(x + o, ground); frames.lineTo(tx + o, y); }
        for (let i = 0, n = Math.floor(up / 8); i < n; i++) {
            const p = i / n, q = (i + 1) / n, s = i % 2 ? 3 : -3;
            thin.moveTo(x + sway * p + s, ground - up * p); thin.lineTo(x + sway * q - s, ground - up * q);
        }
        const out = clamp(open * 2 - 1);
        if (!out) return;
        const end = tx - jib * out, back = tx + 30 * out, trolley = tx - jib * out * (0.62 + 0.22 * Math.sin(time * 0.13)), rope = 26 + 7 * Math.sin(time * 0.21);
        frames.moveTo(end, y); frames.lineTo(back, y);
        frames.moveTo(tx - 3, y); frames.lineTo(tx, y - 15); frames.lineTo(tx + 3, y);
        thin.moveTo(tx, y - 15); thin.lineTo(end + 12, y);
        thin.moveTo(tx, y - 15); thin.lineTo(back, y);
        const lx = trolley + Math.sin(a) * rope, ly = y + Math.cos(a) * rope;
        thin.moveTo(trolley, y); thin.lineTo(lx, ly);
        frames.moveTo(lx - 9, ly); frames.lineTo(lx + 9, ly);
        g.fillStyle = `rgba(${C.line}, ${C.frame})`;
        g.fillRect(back - 8, y, 8, 6);
    }

    /* === THE CLOCK === */
    let last = 0, awake = 0, seen = true, switched = 0;
    const frame = (now) => {
        awake = requestAnimationFrame(frame);
        const busy = tremors.length || wet || hand.force || drops.length || time - born < 3 || homes.some(b => b.stirred);
        if (now - last < (busy ? 7 : 30)) return; // the wind needs few frames
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time += dt;
        tower += (goal - tower) * Math.min(1, dt * 7);
        if (time > switched) { // someone comes home, someone goes out
            switched = time + 0.35;
            const b = homes[Math.floor(Math.random() * homes.length)], l = b?.lights[Math.floor(Math.random() * b.lights.length)];
            if (l) l.on = Math.random() < 0.42;
        }
        for (const b of homes) for (const l of b.lights) l.a = clamp(l.a + (l.on ? dt : -dt) * 0.9);
        move(dt);
        flow(dt);
        draw();
    };
    const go = () => {
        cancelAnimationFrame(awake);
        awake = 0;
        if (calm.matches) {
            tremors = [];
            homes.forEach(b => b.lights.forEach(l => { l.a = +l.on; }));
            draw();
        } else if (seen) {
            last = performance.now();
            awake = requestAnimationFrame(frame);
        }
    };

    /* === THE VISITOR === */
    const tremor = (x, size = 1.05) => {
        if (tremors.length > 3) tremors.shift();
        tremors.push({ x, t: time, size });
        shaken = time;
        homes.forEach(b => { b.stirred = true; });
    };
    let px = null, py = 0, pt = 0;
    window.addEventListener('pointermove', (e) => {
        if (!e.isPrimary) return;               // the second finger of a zoom
        const x = e.pageX, y = e.pageY - top, dt = (e.timeStamp - pt) / 1000, v = px === null || dt > 0.1 ? 0 : (x - px) / Math.max(dt, 0.004);
        const scrolls = e.pointerType === 'touch' && Math.abs(e.clientY - py) >= Math.abs(x - px);
        px = x; py = e.clientY; pt = e.timeStamp;
        if (!v || y < 0 || scrolls || calm.matches) return;
        if (Math.abs(x - W / 2) < shore && y > ground + level - 14) {
            if (!hand.force) { hand.x = x; hand.turn = v < 0 ? Math.PI : 0; } // the first wave goes its way
            hand.to = x; hand.force = Math.max(hand.force, clamp(0.4 + Math.abs(v) / 500));
        }
        for (const b of homes) {
            if (x < b.x - 4 || x > b.x + b.w + 4 || y < ground - b.h - 6) continue;
            const at = (ground - y) / b.sh;
            for (let i = 1; i <= b.n; i++) b.v[i] = clamp(b.v[i] + clamp(v, -1500, 1500) * 0.05 * Math.exp(-(((i - at) / 2.2) ** 2)) / (i === b.n ? b.mass : 1), -90, 90);
            b.stirred = true;
        }
    }, { passive: true });
    document.addEventListener('click', (e) => {
        if (calm.matches || !e.detail || e.target.closest('a, button, #cat-companion, [role="dialog"]')) return;
        if (Math.abs(e.pageX - W / 2) < shore && e.pageY - top > ground + level - 14) { // a stone into the river
            dent(e.pageX, 9 * clamp(1.3 - high / 10, 0.2), 13);
            for (let k = 0; k < 7; k++) splash(e.pageX, 95);
            wet = true;
        }
        tune(TICKS);
        tremor(e.pageX);
    });

    /* === THE PAGE === */
    const again = () => { lay(); if (calm.matches || !awake) { tower = goal; draw(); } };
    lay();
    born = time;
    go();
    new ResizeObserver(again).observe(document.body);
    window.addEventListener('resize', again);
    let zoomed;
    eye?.addEventListener('resize', () => { clearTimeout(zoomed); zoomed = setTimeout(sharpen, 120); }); // when the fingers rest
    new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; go(); }).observe(canvas);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-holiday'] });
    dark.addEventListener('change', draw);
    calm.addEventListener('change', () => { label(); go(); });
    // In the console: City.tremor(x, size), City.state
    window.City = {
        tremor,
        get state() {
            const most = homes.flatMap(b => [...b.most]);
            return { homes: homes.length, stirred: homes.filter(b => b.stirred).length, tremors: tremors.length, river: +high.toFixed(1), hinges: most.filter(m => m > 0).length, snow: Math.round(roofs.reduce((a, r) => a + r.h.reduce((p, q) => p + q, 0), 0)), ticks: left, worst: +Math.max(...most).toFixed(1), cat: seat && { storeys: seat.n, roof: +((seat.to - seat.from) * seat.bw).toFixed(), mass: +seat.mass.toFixed(1), at: +seat.s[seat.n].toFixed(2) } };
        },
    };
})();
