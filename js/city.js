/* The city at the foot of the home page.

   Frame buildings on both sides of the page, and a bridge between them behind the footer. They
   are worked out as structures are: every storey is a mass on a spring that yields (a shear
   building), and the columns and beams are drawn in the shape that such a frame bends to.
   • They are built when the page opens, and then sway a little in the wind, the tall ones slowly.
   • The pointer pushes the buildings that it passes through.
   • A click (or a tap) beside the links sends a tremor out from there. Where a storey yields,
     plastic hinges form at the ends of its beams (and at the foot of the columns): yellow,
     orange, red. The strength goes with the storey shear, so that they spread over the height
     and no storey is the soft one. No building ever falls; when it is quiet they are repaired.
   • The cat companion sits on a roof on the right, and is very heavy: its building sways slowly,
     and the cat with it. Its words stay where they are.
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
        light: { line: '57, 73, 171', frame: 0.34, far: 0.055, ground: 0.4, window: '57, 73, 171', lit: 0.17, glass: 0.035, front: '57, 73, 171', rear: '57, 73, 171', car: 0.6 },
        dark: { line: '140, 158, 255', frame: 0.36, far: 0.05, ground: 0.42, window: '255, 205, 120', lit: 0.72, glass: 0.03, front: '255, 236, 190', rear: '255, 92, 80', car: 0.9 },
    };

    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.className = 'city';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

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
    let half = 0, tower = 0, goal = 0;          // px: the bridge, from its middle to a pylon, and its height, now and soon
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
            s: new Float32Array(n + 1), r: new Float32Array(n + 1),
            lights: Array.from({ length: n * bays }, () => ({ on: rnd() < 0.42, a: 0, k: 0.45 + 0.55 * rnd() })),
            stirred: false,
        };
    }
    const bay = (b, i) => i > b.step ? [b.from, b.to] : [0, b.bays]; // the bays of storey i

    function lay() {
        const page = document.documentElement, wide = page.clientWidth, y = copyright.getBoundingClientRect().top + window.scrollY - 9;
        const strip = document.getElementById('portfolio'), small = wide < 700;
        const room = strip ? y - (strip.getBoundingClientRect().bottom + window.scrollY) : 90;
        const high = small ? clamp(page.clientHeight * 0.187, 112, 158) : clamp(window.innerHeight * 0.44, 200, 400);
        const tall = high + (small ? 26 : 70), dpr = Math.min(2, window.devicePixelRatio || 1);
        const size = [wide, Math.round(tall + 14), dpr].join();
        goal = small ? 56 : clamp(room + 14, 50, 84); // under the portfolio
        if (lay.size === size) { // the page above it changed: the city stays as it is
            top = Math.round(y) - ground;
            canvas.style.top = `${top}px`;
            if (seat) window.CatCompanion.element.style.top = `${top + ground - seat.h}px`;
            return;
        }
        lay.size = size;
        W = wide; ground = Math.round(tall); H = ground + 14; top = Math.round(y) - ground;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `top:${top}px;width:${W}px;height:${H}px`;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);

        half = small ? clamp(W * 0.15, 46, 90) : 285; // a short bridge on a phone, and more of the city
        tower = goal;
        homes = []; far = []; crane = null;
        const scale = small ? 1.12 : 1;
        for (const side of [-1, 1]) {
            const rnd = chance((small ? 313 : SEED) + side), reach = W / 2 - half, start = half + (small ? 9 : 34);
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
        const rnd = chance(SEED + 9);
        cars = Array.from({ length: Math.round(clamp(W / 190, 3, 9)) }, () => ({ x: rnd() * W, v: (24 + rnd() * 26) * scale * (rnd() < 0.5 ? -1 : 1) }));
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
       Where it is at x, across and up: a tremor is a short burst of waves on its way outwards. */
    function shake(x) {
        let across = 0, up = 0;
        for (const q of tremors) {
            const s = time - q.t - Math.abs(x - q.x) / WAVE;
            if (s <= 0 || s > 5) continue;
            const a = q.size * Math.min(1, s / 0.25) * Math.exp(-s * 1.05) / (1 + Math.abs(x - q.x) / 1500);
            across += a * (6 * Math.sin(s * 5.1) + 3.6 * Math.sin(s * 9.7 + 1) + 1.6 * Math.sin(s * 19 + 2));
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
                            p[i] = d - Math.sign(e) * yields[i];
                            most[i] = Math.max(most[i], Math.min(5, Math.abs(d) / yields[i]));
                        }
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

    /* === THE DRAWING === */
    function draw() {
        const html = document.documentElement, set = html.dataset.theme;
        const night = set === 'dark' || (set !== 'light' && dark.matches), C = COLOURS[night ? 'dark' : 'light'];
        const age = calm.matches ? 99 : time - born;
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

        const frames = new Path2D(), thin = new Path2D(), glass = new Path2D(), walls = new Path2D(), dots = [new Path2D(), new Path2D(), new Path2D()];
        let marks = 0;
        for (const b of homes) {
            const { x, bw, sh, n, u, s, r, most } = b, built = clamp((age - 0.25 - b.delay) / (0.5 + n * 0.05)) * n;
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
        bridge(frames, thin, open);
        if (crane) lift(frames, thin, clamp((age - 0.9) / 0.9), C);

        g.lineWidth = 1.2;
        g.strokeStyle = `rgba(${C.line}, ${C.frame})`;
        g.stroke(frames);
        g.lineWidth = 0.8;
        g.strokeStyle = `rgba(${C.line}, ${C.frame * 0.6})`;
        g.stroke(thin);
        if (marks) dots.forEach((path, i) => { g.fillStyle = HINGES[i]; g.fill(path); });

        // The ground writes the tremor down as it goes by.
        g.beginPath();
        const reach = W / 2 * ease(clamp(age / 1.1));
        for (let x = W / 2 - reach; x <= W / 2 + reach; x += tremors.length ? 3 : reach || 1) g.lineTo(x, ground + (tremors.length ? shake(x)[1] : 0));
        g.lineWidth = 1.4;
        g.strokeStyle = `rgba(${C.line}, ${C.ground})`;
        g.stroke();

        if (age > 1.6) for (const c of cars) {
            const y = ground - 2.6 + (tremors.length ? shake(c.x)[1] : 0), way = Math.sign(c.v), a = C.car * clamp((age - 1.6) / 0.8);
            g.fillStyle = `rgba(${C.front}, ${a})`;
            g.fillRect(c.x + (way > 0 ? 2 : -4), y - 1, 2, 2);
            g.fillStyle = `rgba(${C.rear}, ${a * 0.8})`;
            g.fillRect(c.x + (way > 0 ? -4 : 2), y - 1, 2, 2);
        }
    }

    // Two pylons, the cables over them, and the road between
    function bridge(frames, thin, open) {
        const m = W / 2, side = Math.min(half * 0.34, W / 2 - half + 20), low = 7, tops = [-1, 1].map(s => {
            const [a, b] = tremors.length ? shake(m + s * half) : [0, 0];
            return { x: m + s * half, a: a * 1.6, y: ground - tower * open + b * 0.4 };
        });
        for (const t of tops) for (const o of [-3, 3]) {
            frames.moveTo(t.x + o, ground);
            frames.quadraticCurveTo(t.x + o, (ground + t.y) / 2, t.x + o * 0.6 + t.a, t.y);
        }
        if (open < 0.6) return;
        const show = (open - 0.6) / 0.4, dip = (d) => low + (tower - low) * d * d; // d: 0 in the middle, 1 at a pylon
        const heave = (d) => tremors.length ? shake(m + d * half)[1] * 1.6 : 0;
        for (const s of [-1, 1]) {
            const t = tops[(s + 1) / 2];
            frames.moveTo(t.x + t.a, t.y);
            for (let d = 1; d >= 1 - show; d -= 0.05) frames.lineTo(m + s * d * half + t.a * d, ground - dip(d) + heave(s * d));
            frames.moveTo(t.x + t.a, t.y);
            frames.quadraticCurveTo(t.x + s * side * 0.45, ground - tower * 0.36, t.x + s * side * show, ground - 1 - tower * (1 - show));
            for (let d = 0.94; d > Math.max(0.16, 1 - show); d -= 0.06) {
                const x = m + s * d * half;
                thin.moveTo(x + t.a * d, ground - dip(d) + heave(s * d));
                thin.lineTo(x, ground);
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
        const busy = tremors.length || time - born < 3 || homes.some(b => b.stirred);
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
    let px = null, pt = 0;
    window.addEventListener('pointermove', (e) => {
        const x = e.pageX, y = e.pageY - top, dt = (e.timeStamp - pt) / 1000, v = px === null || dt > 0.1 ? 0 : (x - px) / Math.max(dt, 0.004);
        px = x; pt = e.timeStamp;
        if (!v || y < 0 || calm.matches) return;
        for (const b of homes) {
            if (x < b.x - 4 || x > b.x + b.w + 4 || y < ground - b.h - 6) continue;
            const at = (ground - y) / b.sh;
            for (let i = 1; i <= b.n; i++) b.v[i] = clamp(b.v[i] + clamp(v, -1500, 1500) * 0.05 * Math.exp(-(((i - at) / 2.2) ** 2)) / (i === b.n ? b.mass : 1), -90, 90);
            b.stirred = true;
        }
    }, { passive: true });
    document.addEventListener('click', (e) => {
        if (calm.matches || !e.detail || e.target.closest('a, button, .portfolio, #cat-companion, [role="dialog"]')) return;
        tremor(e.pageX);
    });

    /* === THE PAGE === */
    const again = () => { lay(); if (calm.matches || !awake) { tower = goal; draw(); } };
    lay();
    born = time;
    go();
    new ResizeObserver(again).observe(document.body);
    window.addEventListener('resize', again);
    new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; go(); }).observe(canvas);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    dark.addEventListener('change', draw);
    calm.addEventListener('change', go);
    // In the console: City.tremor(x, size), City.state
    window.City = {
        tremor,
        get state() {
            const most = homes.flatMap(b => [...b.most]);
            return { homes: homes.length, stirred: homes.filter(b => b.stirred).length, tremors: tremors.length, hinges: most.filter(m => m > 0).length, worst: +Math.max(...most).toFixed(1), cat: seat && { storeys: seat.n, roof: +((seat.to - seat.from) * seat.bw).toFixed(), mass: +seat.mass.toFixed(1), at: +seat.s[seat.n].toFixed(2) } };
        },
    };
})();
