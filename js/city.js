/* The city at the foot of the home page: Shkodra, as an engineer sees it.

   It is drawn as somebody by the river Kir has it before them, who looks west: the south on the left,
   the north on the right, and everything in the order that it has on the map (OpenStreetMap). From left
   to right: the Lead Mosque; the castle of Rozafa on its hill; the houses of Gjuhadol and the cathedral
   of Saint Stephen; the Mesi bridge, with its thirteen arches (measured from the drawing on its sign),
   over the river and behind the footer; the mosque (Ebu Beker); the English tower; the Orthodox
   cathedral; and the Pedonale, the walking street, with its houses in their true row and the blocks of
   flats behind them. Far away stand Tarabosh and Rumija, from the real heights of the ground. A narrow
   window shows the middle of all that, and every window as many churches as mosques. The cathedral and
   the mosque at the two ends of the bridge are as high as each other, and as far from the middle.

   All of them are worked out as the structures that they are:
   • The houses and the blocks are frames. Every storey is a mass on a spring that yields (a shear
     building); columns and beams are drawn in the shape that such a frame bends to, with the walls,
     windows and roofs hung on them. Where a storey yields in a tremor, plastic hinges form at the
     ends of its beams (and at the foot of the columns): yellow, orange, red. The strength goes with
     the storey shear, so that they spread over the height and no storey is the soft one.
   • The minarets, the bell towers and the English tower are rods: they sway, and yield where the
     building lets go of them, or at the ground if they stand alone.
   • The great arch of the bridge is of stone: it gets the four hinges that such an arch moves on.
   • The castle stands on rock, and does not move.
   No building ever falls; when it is quiet they are repaired.

   • They are built when the page opens; the blocks then sway a little in the wind.
   • The pointer pushes the frames that it passes through. The churches, the mosques, the towers and the
     bridge are too heavy for it: only a tremor moves those. A mouse that rests on one of them, or on the
     castle, gets its name, under the street.
   • A click (or a tap) beside the links sends a tremor out from there. People walk and cycle on
     through it, along the street and over the bridge.
   • The frames tick as they yield, softly, and less and less: the sound is made here too, and the
     button beside the one for the theme turns it off.
   • Under the bridge is a river. A tremor throws it from bank to bank, and a pointer that moves
     through it sends waves out.
   • The cat companion sits on a roof on the right, and is very heavy: its building sways slowly,
     and the cat with it. Its words stay where they are.
   • At Christmas snow gathers on everything alike, roofs, domes, towers, bridge and castle, until it is
     shaken off, and the river dissolves it.
   • In the dark theme the windows, the lamps and the castle are lit, and the bicycles have lights.
   • The clocks of the bell tower and of the English tower tell the time in the city.

   It is one canvas behind the page, which clicks go through; it is made here, so without scripts
   there is none. The city is the same on every visit (SEED). prefers-reduced-motion: it just
   stands there. What stands still is drawn once and kept (keep()), what moves is drawn again.

   The city that was here before, without a name, is js/city-previous.js: to have it back, load that
   file instead of this one, in index.html and in 404.html. */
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
        light: { line: '57, 73, 171', frame: 0.38, far: 0.05, ground: 0.4, window: '57, 73, 171', lit: 0.19, glass: 0.04, front: '57, 73, 171', rear: '57, 73, 171', people: 0.62, water: '2, 119, 189', deep: 0.17, shine: 0.5, dusk: ['255, 167, 38, 0.11', '57, 73, 171, 0.07'] },
        dark: { line: '140, 158, 255', frame: 0.38, far: 0.05, ground: 0.42, window: '255, 205, 120', lit: 0.72, glass: 0.035, front: '255, 236, 190', rear: '255, 92, 80', people: 0.75, water: '79, 179, 247', deep: 0.2, shine: 0.55, dusk: ['255, 167, 38, 0.13', '92, 107, 192, 0.16'] },
    };
    // The colours of walls, roofs and the rest, faint: r, g, b, how much by day and at night
    const TINTS = {
        ochre: ['255, 171, 0', 0.16, 0.09], rose: ['233, 90, 110', 0.13, 0.1], peach: ['244, 140, 100', 0.13, 0.09], cream: ['214, 178, 94', 0.12, 0.08],
        stone: ['96, 110, 140', 0.12, 0.12], white: ['120, 130, 170', 0.04, 0.05], tile: ['222, 82, 38', 0.2, 0.14], lead: ['84, 110, 150', 0.17, 0.15],
        brick: ['205, 92, 60', 0.13, 0.1], blue: ['66, 133, 214', 0.13, 0.12], band: ['255, 255, 255', 0.62, 0.07],
        wood: ['120, 70, 46', 0.4, 0.4], cloth: ['211, 47, 47', 0.4, 0.38], linen: ['240, 214, 160', 0.42, 0.2], leaf: ['60, 140, 70', 0.2, 0.17],
        hill: ['90, 125, 100', 0.1, 0.09],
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
    let half = 0, reach = 0, shore = 0;         // px, from the middle: to a foot of the great arch, to an end of the bridge, to a bank of the river
    let tower = 0, goal = 0;                    // px: the bridge over the water, now and soon
    let homes = [], far = [], bridge = null;    // the frames (the blocks first, which stand behind), the landmarks, and the bridge
    let lamps = [], trees = [], tables = [], people = [];
    let seat = null, cat = null;                // the block that the cat sits on, and the cat
    let tremors = [], time = 0, born = 0, shaken = -99;

    /* === THE DRAWINGS ===
       A drawing is a list of parts, from the back to the front. Each has an outline, which hides what
       is behind it, the colour of its wall, fills of other colours, and lines. They are all rows of
       points, x, y, x, y …: px to the right from its left end and up from the ground, in a city where
       a storey of the street has FLOOR px. */
    const FLOOR = 32;
    function pen() {
        const parts = [], lights = [];
        let last, rod;
        const me = {
            parts, lights,
            part(colour, ...outline) { parts.push(last = { colour, outline, fills: {}, lines: [], thin: [], rod }); return me; },
            sway(k) { rod = k; return me; },    // the parts from here on belong to a rod of it (a tower), or to its body
            bare() { last.bare = true; return me; }, // no line around it
            fill(colour, ...rows) { (last.fills[colour] ??= []).push(...rows); return me; },
            line(...rows) { last.lines.push(...rows); return me; },
            thin(...rows) { last.thin.push(...rows); return me; },
            light(rows, often = 0.42) { lights.push({ rows, often }); return me; },
        };
        return me;
    }
    const box = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h, x, y];
    // Part of a circle (or an oval) about x, y, from one angle to another in half turns
    const curve = (x, y, rx, ry = rx, from = 1, to = 0, n = 10) => Array.from({ length: n + 1 }, (_, i) => Math.PI * (from + (to - from) * i / n))
        .flatMap(a => [x + rx * Math.cos(a), y + ry * Math.sin(a)]);
    const ring = (x, y, r, n = 10) => curve(x, y, r, r, 0, 2, n);
    // An opening w wide and h high with a round top, or a flatter one
    const arch = (x, y, w, h, rise = w / 2) => [x, y, ...curve(x + w / 2, y + h - rise, w / 2, rise, 1, 0, 8), x + w, y, x, y];
    // The same row on the other side of m, from its end to its start
    const flip = (m, row) => { const r = []; for (let i = row.length - 2; i >= 0; i -= 2) r.push(2 * m - row[i], row[i + 1]); return r; };
    const back = row => flip(0, row).map((v, i) => i % 2 ? v : -v); // the same row, from its end
    // The same row with more points between them, so that it has no corners
    function smooth(row, n = 4) {
        const at = (i, c) => row[2 * clamp(i, 0, row.length / 2 - 1) + c], r = [];
        for (let i = 0; i < row.length / 2 - 1; i++) for (let k = 0; k < n; k++) {
            const m = k / n, m2 = m * m, m3 = m2 * m;
            for (const c of [0, 1]) r.push(c ? 0.5 * (2 * at(i, 1) + (at(i + 1, 1) - at(i - 1, 1)) * m + (2 * at(i - 1, 1) - 5 * at(i, 1) + 4 * at(i + 1, 1) - at(i + 2, 1)) * m2 + (3 * at(i, 1) - at(i - 1, 1) - 3 * at(i + 1, 1) + at(i + 2, 1)) * m3) : at(i, 0) + (at(i + 1, 0) - at(i, 0)) * m);
        }
        return [...r, ...row.slice(-2)];
    }
    // How high such a row is at x
    const along = row => x => { let i = 2; while (i < row.length - 2 && row[i] < x) i += 2; const a = row[i - 2], b = row[i]; return b > a ? row[i - 1] + (row[i + 1] - row[i - 1]) * clamp((x - a) / (b - a)) : Math.max(row[i - 1], row[i + 1]); };
    // Stones: a few short joints here and there, where there is wall
    function stones(p, x, y, w, h, many, rnd, wall = () => true) {
        for (let k = 0; k < many; k++) {
            const long = 2.5 + rnd() * 4, a = x + rnd() * (w - long), b = y + Math.round(rnd() * h / 3.5) * 3.5;
            if (wall(a, b) && wall(a + long, b)) p.thin([a, b, a + long, b]);
        }
    }

    // Draws rows of points where a thing has them now: it leans as far as its height says. Straight
    // lines that stand still go through the middle of the dots of the screen, to be sharp.
    const dot = v => (Math.round(v * sharp - 0.5) + 0.5) / sharp;
    function trace(path, rows, t, open, lean = t.lean) {
        const { x, size: s } = t, still = !lean, base = ground + (t.base ?? 0);
        for (const r of rows) for (let i = 0; i < r.length; i += 2) {
            const a = r[i], b = r[i + 1], up = i && open && !b && !r[i - 1]; // no line on the ground
            let X = x + a * s, Y = base - b * s;
            if (still && (r[i - 1] === b || r[i + 3] === b)) Y = dot(Y);
            if (!still) X += lean(b * s, X);
            else if (r[i - 2] === a || r[i + 2] === a) X = dot(X);
            if (t.lift) Y += t.lift(X);
            path[i && !up ? 'lineTo' : 'moveTo'](X, Y);
        }
    }
    const tone = (name, C) => {
        if (name === 'sign') return `rgba(${C.line}, ${C.frame * 1.5})`; // of a faith
        if (name === 'shade') return `rgba(${C.line}, 0.15)`;
        if (name === 'far' || name === 'nearer') return `rgba(${C.line}, ${C.far * (name === 'far' ? 1 : 1.9)})`;
        if (name === 'glass') return `rgba(${C.line}, ${C.glass})`;
        if (name === 'glow' || name === 'dim') return C.night ? `rgba(${C.window}, ${name === 'glow' ? 0.46 : 0.24})` : `rgba(${C.line}, 0.11)`; // windows that are always lit
        if (name === 'rampart') return C.night ? `rgba(${C.window}, 0.34)` : tone('stone', C); // the castle is lit at night
        const [colour, day, night] = TINTS[name];
        return `rgba(${colour}, ${C.night ? night : day})`;
    };
    function paint(to, t, C, show = 1) {
        const pale = (t.pale ?? 1) * show, thick = t.thick ?? 1;
        for (const p of t.parts) {
            const shape = new Path2D(), frame = new Path2D(), thin = new Path2D(), lean = p.rod === undefined ? t.lean : t.rods[p.rod].lean;
            trace(shape, p.outline, t, false, lean);
            if (!p.soft) {
                to.globalCompositeOperation = 'destination-out';
                to.globalAlpha = show;
                to.fillStyle = '#000';
                if (p.above) { to.save(); to.beginPath(); to.rect(0, 0, W, ground); to.clip(); } // not under the street
                to.fill(shape, 'evenodd');
                if (p.above) to.restore();
                to.globalCompositeOperation = 'source-over';
            }
            to.globalAlpha = pale;
            to.fillStyle = tone(p.colour, C);
            to.fill(shape, 'evenodd');
            for (const name in p.fills) {
                const fill = new Path2D();
                trace(fill, p.fills[name], t, false, lean);
                to.fillStyle = tone(name, C);
                to.fill(fill);
            }
            trace(thin, p.thin, t, false, lean);
            if (!p.bare) trace(frame, p.outline, t, true, lean);
            trace(frame, p.lines, t, false, lean);
            line(to, thin, frame, C, thick);
        }
        if (t.bays) bones(to, t, C, thick);
        to.globalAlpha = 1;
    }
    function line(to, thin, frame, C, thick) {
        to.lineWidth = 0.75 * thick;
        to.strokeStyle = `rgba(${C.line}, ${C.frame * 0.6})`;
        to.stroke(thin);
        to.lineWidth = 1.1 * thick;
        to.strokeStyle = `rgba(${C.line}, ${C.frame})`;
        to.stroke(frame);
    }

    /* The columns and the beams of a frame, bent as they are: s is where each floor is (px to the
       side), r how far its joints turn. The rest of the building is traced along the columns (bend). */
    const bay = (b, i) => i > b.step ? [b.from, b.to] : [0, b.bays]; // the bays of storey i
    const bend = (b) => (y) => {
        const at = Math.max(0, y / b.sh), i = Math.min(b.n - 1, Math.floor(at)), m = at - i, { s, r } = b;
        if (m > 1) return s[b.n] + r[b.n] * (y - b.h); // the roof goes on as the top turns
        const m2 = m * m, m3 = m2 * m;
        return s[i] + (s[i + 1] - s[i]) * (3 * m2 - 2 * m3) + b.sh * (r[i] * (m3 - 2 * m2 + m) + r[i + 1] * (m3 - m2));
    };
    function turn(b) {
        const { s, r, n, sh } = b;
        for (let i = 1; i <= n; i++) {
            const under = (s[i] - s[i - 1]) / sh, over = i < n ? (s[i + 1] - s[i]) / sh : under;
            r[i] = 0.42 * (under + over);
        }
    }
    function bones(to, b, C, thick) {
        const { x, n, sh, s, r } = b, bw = b.bw * b.size, base = ground + (b.base ?? 0), frame = new Path2D(), thin = new Path2D();
        if (!b.lean) {
            for (let j = 0; j <= b.bays; j++) { const X = dot(x + j * bw), up = j >= b.from && j <= b.to ? n : b.step; frame.moveTo(X, base); frame.lineTo(X, base - up * sh); }
            for (let i = 1; i <= n; i++) { const [a, z] = bay(b, i), Y = dot(base - i * sh); frame.moveTo(x + a * bw, Y); frame.lineTo(x + z * bw, Y); }
        } else for (let i = 1; i <= n; i++) {
            const [a, z] = bay(b, i), y0 = base - (i - 1) * sh, y1 = y0 - sh, xa = x + s[i - 1], xb = x + s[i];
            for (let j = a; j <= z; j++) {
                const p = xa + j * bw, q = xb + j * bw;
                frame.moveTo(p, y0);
                frame.bezierCurveTo(p + r[i - 1] * sh / 3, y0 - sh / 3, q - r[i] * sh / 3, y1 + sh / 3, q, y1);
                if (j < z) { frame.moveTo(q, y1); frame.bezierCurveTo(q + bw / 3, y1 + r[i] * bw / 3, q + bw * 2 / 3, y1 - r[i] * bw / 3, q + bw, y1); }
            }
        }
        if (b.brace >= 0) for (let i = 1; i <= (b.brace >= b.from && b.brace < b.to ? n : b.step); i++) {
            const y0 = base - (i - 1) * sh, p = x + s[i - 1] + b.brace * bw, q = x + s[i] + b.brace * bw;
            thin.moveTo(p, y0); thin.lineTo(q + bw, y0 - sh); thin.moveTo(p + bw, y0); thin.lineTo(q, y0 - sh);
        }
        line(to, thin, frame, C, thick);
    }

    /* === THE STREET ===
       Houses of the Pedonale, as frames of one to three storeys: louvred shutters above, arcades,
       shops and awnings below, and a roof that is a truss under tiles. */
    // A window, its middle at x and its sill at y
    function pane(p, x, y, shut) {
        const w = 8, h = 15.5, l = x - w / 2, r = x + w / 2;
        p.thin(box(l, y, w, h), [x, y, x, y + h], [l - 1.6, y - 1.4, r + 1.6, y - 1.4]);
        if (shut) { p.fill('wood', box(l, y, w, h)); return; }
        p.fill('glass', box(l, y, w, h)).light([box(l + 0.5, y + 0.5, w / 2 - 0.9, h - 1), box(x + 0.4, y + 0.5, w / 2 - 0.9, h - 1)], 0.55);
        p.fill('wood', box(l - 4, y, 3, h), box(r + 1, y, 3, h));
    }
    // What is in a bay at the street: an arch of an arcade, a gate, a door or the window of a shop
    function shop(p, x, kind) {
        if (kind === 'arch' || kind === 'gate') {
            const w = kind === 'gate' ? 13 : 16, h = kind === 'gate' ? 25 : 26, rise = kind === 'gate' ? 6.5 : 6;
            p.fill(kind === 'gate' ? 'wood' : 'glass', arch(x - w / 2, 0, w, h, rise)).line(arch(x - w / 2, 0, w, h, rise).slice(0, -4)).thin([x, 0, x, h], [x - w / 2, h - rise, x + w / 2, h - rise]);
            if (kind === 'arch') p.light([box(x - w / 2 + 0.8, 0.6, w / 2 - 1.4, h - rise - 1.4), box(x + 0.6, 0.6, w / 2 - 1.4, h - rise - 1.4), arch(x - w / 2 + 1, h - rise + 0.7, w - 2, rise - 1.5, rise - 1.5)], 0.8);
            return;
        }
        if (kind === 'red') {                   // the arches of the museum: wood, with panes of glass
            const w = 14.5, h = 27, rise = 5, l = x - w / 2;
            p.fill('wood', arch(l, 0, w, h, rise)).line(arch(l, 0, w, h, rise).slice(0, -4)).thin([x, 0, x, h], [l, h - rise, x + w / 2, h - rise]);
            const panes = [box(l + 1.2, 6, 5, 6.6), box(x + 1, 6, 5, 6.6), box(l + 1.2, 13.6, 5, 7), box(x + 1, 13.6, 5, 7)];
            p.fill('band', ...panes).light(panes, 0.75);
            return;
        }
        if (kind === 'plain') { p.fill('wood', box(x - 5.5, 0, 11, 21.5)).thin(box(x - 5.5, 0, 11, 21.5), [x, 0, x, 21.5], [x - 5.5, 15, x + 5.5, 15]); return; } // a door of wood
        const w = kind === 'door' ? 10 : 15, y = kind === 'door' ? 0 : 4.5, h = 22 - y;
        p.fill('glass', box(x - w / 2, y, w, h)).thin(box(x - w / 2, y, w, h), [x - w / 2, 16.5, x + w / 2, 16.5]).light([box(x - w / 2 + 0.6, y + 0.6, w - 1.2, 15.4 - y), box(x - w / 2 + 0.6, 17, w - 1.2, 4.4)], 0.8);
        if (kind === 'door') p.thin([x, 0, x, 16.5]);
    }
    // Something over a shop against the sun: a round one of ribs and cloth, or a flat one
    function awning(p, x, y, w, round) {
        const r = w / 2, edge = [];
        for (let k = 0, n = Math.round(w / 3.6); k <= 2 * n; k++) edge.push(x - r + w * k / (2 * n), y - (k % 2 ? 1.8 : 0.6));
        if (round) {
            p.part('cloth', [...edge, ...curve(x, y, r, 9.5, 0, 1, 10)]);
            for (const k of [-0.5, 0, 0.5]) p.thin(curve(x, y, r * k, 9.5, 0, 0.5, 5));
        } else p.part('cloth', [...edge, x + r - 1.5, y + 6, x - r + 1.5, y + 6]);
    }

    // A house of n storeys and so many bays: o says the rest
    function house(o, rnd) {
        const { n, bays, wall, up = 13 } = o, bw = o.bay ?? 22, w = bays * bw, h = n * FLOOR, p = pen(), mid = j => (j + 0.5) * bw, sides = [];
        for (const x of o.chimneys ?? []) p.part('stone', box(x, h, 4.5, up + 5));
        p.part('tile', [-4, h, bw, h + up, w - bw, h + up, w + 4, h, -4, h]);
        for (let j = 1; j < bays; j++) {        // its posts, and the diagonals down to the middle
            p.thin([j * bw, h, j * bw, h + up]);
            if (j < bays - 1 && j < bays / 2) p.thin([j * bw, h + up, (j + 1) * bw, h]);
            if (j < bays - 1 && j + 1 > bays / 2) p.thin([j * bw, h, (j + 1) * bw, h + up]);
        }
        for (let k = 0; k <= 2 * n; k++) sides.push(0, k * FLOOR / 2);
        p.part(wall, [...sides, ...flip(w / 2, sides), 0, 0]).bare();
        if (o.below) p.fill(o.below, box(0, 0, w, FLOOR));
        o.under?.(p, w, h);
        for (let i = 1; i < n; i++) for (let j = 0; j < bays; j++) o.window ? o.window(p, mid(j), i * FLOOR) : pane(p, mid(j), i * FLOOR + 8.5, rnd() < (o.shut ?? 0.4));
        for (let j = 0; j < bays; j++) if (o.street[j]) shop(p, mid(j), o.street[j]);
        o.over?.(p, w, h, mid);
        return {
            parts: p.parts, lights: lit(p, rnd), n, bays, bw, floor: FLOOR, w, h, peak: h + up + 1, step: n, from: 0, to: bays, brace: -1, core: -1,
            tops: [{ i: n, from: -4, to: w + 4, slope: x => h + Math.max(0, Math.min(up, (x + 4) * up / (bw + 4), (w + 4 - x) * up / (bw + 4))) }],
        };
    }
    const lit = (p, rnd) => p.lights.map(l => ({ rows: l.rows, on: rnd() < l.often, often: l.often, a: 0, k: 0.45 + 0.55 * rnd() }));

    const STREET = {
        // Gjuhadol, the street that comes to the cathedral: grey stone, a row of white arches with two doors
        // in each, garlands, windows with round tops, and a balcony of iron
        gjuhadol: rnd => house({
            n: 2, bays: 6, bay: 17.5, wall: 'stone', up: 10, street: [], chimneys: [24],
            window: (p, x, y) => {
                const l = x - 4, shut = rnd() < 0.6;
                p.fill('band', arch(x - 5.6, y + 7, 11.2, 21.6)).fill(shut ? 'wood' : 'glass', arch(l, y + 8, 8, 18.6)).thin(arch(l, y + 8, 8, 18.6), [x, y + 8, x, y + 26.6], [l, y + 22.6, l + 8, y + 22.6]);
                if (!shut) p.light([box(l + 0.6, y + 8.6, 2.9, 13.2), box(x + 0.5, y + 8.6, 2.9, 13.2)], 0.6);
            },
            under: (p, w) => {
                for (let x = 17.5; x < w; x += 35) {
                    const wide = arch(x - 16.4, 0, 32.8, 29.2, 8), inner = arch(x - 14.2, 0, 28.4, 27, 7), doors = [x - 13, x + 1.4].map(l => arch(l, 0, 11.6, 22.6));
                    p.fill('band', [...wide.slice(0, -2), ...back(inner.slice(0, -2)), x - 16.4, 0]).line(wide.slice(0, -4)).thin(inner.slice(0, -4));
                    p.fill('wood', ...doors).thin(...doors.flatMap(d => [d.slice(0, -4), [d[0] + 5.8, 0, d[0] + 5.8, 17], [d[0], 17, d[0] + 11.6, 17]]));
                    p.light(doors.map(d => curve(d[0] + 5.8, 17.4, 4.8, 4.8, 1, 0, 6)), 0.8);
                }
                p.fill('band', box(0, 31, w, 2)).thin([0, 31, w, 31], [0, 33, w, 33]);
                for (let x = 8.75; x < w - 9; x += 17.5) p.thin(curve(x + 8.75, 37.2, 5, 2.4, 1, 2, 6));
            },
            over: (p, w) => {
                const x = w / 2, y = FLOOR + 3;
                p.line([x - 11, y, x + 11, y], [x - 11, y + 8, x + 11, y + 8]);
                for (let k = -11; k <= 11; k += 2.75) p.thin([x + k, y, x + k, y + 8]);
            },
        }, rnd),
        // The house of Kolë Idromeno, painter and architect: white, everything of wood brown
        idromeno: rnd => house({
            n: 2, bays: 4, bay: 20, wall: 'white', up: 13, street: ['shop', 'plain', 'shop', 'plain'], chimneys: [54],
            under: (p, w) => p.fill('wood', box(0, 30.6, w, 2.6), box(0, 61, w, 2)).thin([0, 30.6, w, 30.6], [0, 33.2, w, 33.2]),
            window: (p, x, y) => {
                const l = x - 5.6, b = y + 7.4;
                p.fill('wood', [l, b, l + 11.2, b, l + 11.2, b + 18, l, b + 18, l, b, l + 1.7, b + 1.7, l + 1.7, b + 16.3, l + 9.5, b + 16.3, l + 9.5, b + 1.7, l + 1.7, b + 1.7]);
                pane(p, x, b + 1.7 - 0.4, rnd() < 0.5);
            },
        }, rnd),
        // The yellow one with the red round awnings
        yellow: rnd => house({
            n: 3, bays: 4, wall: 'ochre', up: 11, shut: 0.45, street: ['door', 'shop', 'shop', 'door'], over: (p, w) => { for (const x of [w * 0.25, w * 0.75]) awning(p, x, 19, 32, true); },
        }, rnd),
        // One storey with three arches
        arches: rnd => house({ n: 1, bays: 3, wall: 'white', up: 11, street: ['arch', 'arch', 'arch'] }, rnd),
        pink: rnd => house({ n: 2, bays: 4, wall: 'rose', up: 14, shut: 0.4, chimneys: [31], street: ['shop', 'door', 'shop', 'shop'], over: (p, w, h, mid) => { awning(p, mid(0), 20.5, 20); awning(p, (mid(2) + mid(3)) / 2, 20.5, 40); } }, rnd),
        // The museum of the Marubi photographs, all of stone, with flat arches of red wood below
        marubi: rnd => house({
            n: 2, bays: 5, bay: 21, wall: 'stone', up: 19, shut: 0.75, street: ['red', 'red', 'red', 'red', 'red'],
            under: (p, w, h) => stones(p, 1, 3, w - 2, h - 6, 60, rnd, (x, y) => (y > 28 && y < 38) || y > 58 || Math.abs((x % 21) - 10.5) > 9),
        }, rnd),
        // Now a library: three storeys and a gate in the middle
        library: rnd => house({ n: 3, bays: 5, wall: 'cream', below: 'white', up: 10, shut: 0.5, chimneys: [30, 77], street: ['shop', 'door', 'gate', 'door', 'shop'] }, rnd),
        // The one with a balcony
        balcony: rnd => house({
            n: 2, bays: 4, wall: 'peach', up: 11, shut: 0.45, chimneys: [62], street: ['shop', 'arch', 'arch', 'shop'], over: (p, w) => {
                const x = w / 2, y = FLOOR + 4;
                p.line([x - 20, y, x + 20, y], [x - 20, y + 8, x + 20, y + 8]);
                for (let k = -20; k <= 20; k += 4) p.thin([x + k, y, x + k, y + 8]);
            },
        }, rnd),
        // White, with pointed windows
        white: rnd => house({
            n: 2, bays: 3, bay: 20, wall: 'white', up: 14, street: ['shop', 'arch', 'shop'], window: (p, x, y) => {
                const top = [x - 5, y + 7, x - 5, y + 19, x - 3.6, y + 23, x, y + 26.5, x + 3.6, y + 23, x + 5, y + 19, x + 5, y + 7, x - 5, y + 7];
                p.fill('glass', top).line(top).thin([x, y + 7, x, y + 26], [x - 5, y + 18, x + 5, y + 18]).light([box(x - 4.4, y + 7.6, 3.8, 9.8), box(x + 0.6, y + 7.6, 3.8, 9.8)], 0.6);
            },
        }, rnd),
        // Any other house of the street, for a wide window
        other: (rnd, k) => {
            const pick = (...a) => a[Math.floor(rnd() * a.length)], n = [2, 3, 1, 2, 2][k % 5], bays = n === 1 ? 3 : 3 + Math.floor(rnd() * 3), street = Array.from({ length: bays }, () => pick('door', 'shop', 'shop', 'arch'));
            return house({
                n, bays, wall: ['rose', 'cream', 'white', 'ochre', 'peach', 'stone'][(k + Math.floor(rnd() * 2)) % 6], up: 10 + rnd() * 6, shut: 0.3 + rnd() * 0.4, chimneys: rnd() < 0.5 ? [24 + rnd() * (bays * 22 - 52)] : [], street,
                over: (p, w, h, mid) => { if (n > 1 && rnd() < 0.6) awning(p, mid(Math.floor(rnd() * bays)), 20.5, 20, rnd() < 0.3); },
            }, rnd);
        },
    };

    /* === THE BLOCKS OF FLATS ===
       Behind the street: concrete frames with glass, bricks and balconies in their bays, six to eleven
       storeys high. Some step back at the top, some are stiffened by a brace or a wall. */
    function block(o, rnd) {
        const { n, bays, bw, wall } = o, sh = 15, w = bays * bw, h = n * sh, p = pen(), step = o.step ?? n, from = step < n ? o.from ?? 0 : 0, to = step < n ? o.to ?? bays : bays;
        const brace = o.brace ?? -1, core = o.core ?? -1, left = [], right = [];
        o.top?.(p, from * bw, to * bw, h);
        for (let i = 0; i <= step; i++) { left.push(0, i * sh); right.unshift(w, i * sh); }
        for (let i = step; i <= n; i++) if (step < n) { left.push(from * bw, i * sh); right.unshift(to * bw, i * sh); }
        p.part(wall, [...left, ...right, 0, 0]).bare();
        for (let i = 1; i <= n; i++) for (let j = i > step ? from : 0; j < (i > step ? to : bays); j++) {
            const x = j * bw, y = (i - 1) * sh, rail = i > 1 && o.balcony?.(j, i), infill = o.infill?.(j, i);
            if (j === brace) continue;
            if (j === core) { p.fill('shade', box(x, y, bw, sh)); continue; }
            if (infill) p.fill(infill, box(x, y, bw, sh));
            const side = infill === 'brick' ? bw * 0.27 : 2.5, low = rail ? 6 : infill === 'brick' ? 4.5 : 2.5, glass = box(x + side, y + low, bw - 2 * side, sh - low - 2.5);
            p.fill('glass', glass).light([glass]);
            if (rail) p.fill('shade', box(x + 1, y, bw - 2, 5)).thin([x + 1, y + 5, x + bw - 1, y + 5]);
        }
        return {
            parts: p.parts, lights: lit(p, rnd), n, bays, bw, floor: sh, w, h, peak: h + 1, step, from, to, brace, core, block: true,
            tops: [[n, from, to], [step, 0, from], [step, to, bays]].filter(([, a, z]) => z > a).map(([i, a, z]) => ({ i, from: a * bw, to: z * bw, slope: () => i * sh })),
        };
    }
    // What stands on their roofs: tanks for water, the head of the stairs, an aerial
    const tank = (p, x, y) => p.part('blue', [x, y + 2, x, y + 6.5, x + 1, y + 7.5, x + 8, y + 7.5, x + 9, y + 6.5, x + 9, y + 2, x, y + 2]).thin([x + 1.5, y, x + 1.5, y + 2], [x + 7.5, y, x + 7.5, y + 2]);
    const stairs = (p, x, y, w) => p.part('white', box(x, y, w, 9)).line([x - 1.5, y + 9, x + w + 1.5, y + 9]);
    const BLOCKS = {
        // The tall one in the middle of the city, white and blue. The cat sits there.
        tall: rnd => block({ n: 11, bays: 4, bw: 17, wall: 'white', core: 2, infill: j => j === 3 ? 'blue' : 0 }, rnd),
        // Flats of the seventies: bricks between the columns, and loggias
        brick: rnd => block({ n: 7, bays: 5, bw: 17, wall: 'white', infill: j => j === 0 || j === 4 ? 'brick' : 0, balcony: j => j === 2, top: (p, a, z, h) => { tank(p, a + 9, h); tank(p, a + 21, h); } }, rnd),
        balconies: rnd => block({ n: 8, bays: 5, bw: 16, wall: 'cream', balcony: j => j % 2 === 1, top: (p, a, z, h) => { stairs(p, z - 30, h, 15); tank(p, a + 10, h); } }, rnd),
        // A new one, dark red and white, that steps back
        red: rnd => block({ n: 9, bays: 4, bw: 17, step: 7, from: 1, to: 4, wall: 'white', infill: (j, i) => i > 5 && j > 0 ? 'rose' : 0, balcony: j => j === 0, top: (p, a, z, h) => { stairs(p, a + 14, h, 14); } }, rnd),
        braced: rnd => block({ n: 7, bays: 3, bw: 18, wall: 'white', brace: 1 }, rnd),
        // Any other, for a wide window
        other: (rnd, k) => {
            const n = [6, 9, 7, 6, 8][k % 5], bays = 3 + Math.floor(rnd() * 3), step = n > 6 && rnd() < 0.5 ? n - 2 : n, kind = rnd(), odd = Math.floor(rnd() * 2), side = rnd() < 0.5;
            return block({
                n, bays, bw: 15 + rnd() * 4, step, from: side ? 1 : 0, to: side ? bays : bays - 1, wall: ['white', 'cream', 'white'][k % 3], brace: kind < 0.2 ? Math.floor(rnd() * bays) : -1, core: kind > 0.8 ? Math.floor(rnd() * bays) : -1,
                infill: kind > 0.35 && kind < 0.7 ? j => j % 3 === odd ? 'brick' : 0 : undefined, balcony: rnd() < 0.6 ? j => j % 2 === odd : undefined, top: rnd() < 0.7 ? (p, a, z, h) => { tank(p, a + 7, h); if (z - a > 45) stairs(p, z - 24, h, 14); } : undefined,
            }, rnd);
        },
    };
    /* === THE LANDMARKS ===
       As many churches as mosques, at every width of the window. Those that stand across from each other
       are equally high and wide, and each has two of its own signs, of the same size.
       rods: their towers, which yield where the building lets go of them, or at the ground if they stand
       alone (from); wide: half as wide as the tower there, for a hinge at each face, where it opens.
       snow: the roofs, domes and ledges where it lies, as rows of points; of a rod, or of the body.
       clock: its middle and how large it is. Both of them go (tell). */
    const both = (m, ...rows) => rows.flatMap(r => [r, flip(m, r)]);
    // The signs, each about 11 px high
    const SIGNS = {
        cross: (p, x, y) => p.fill('sign', box(x - 0.65, y, 1.3, 11), box(x - 3.4, y + 6.4, 6.8, 1.3)),
        moon: (p, x, y) => p.fill('sign', box(x - 0.55, y, 1.1, 4.4), [...curve(x, y + 7.4, 3.5, 3.5, 0.72, 2.28, 14), ...curve(x, y + 8.5, 2.75, 2.75, 2.2, 0.8, 12), x + 3.5 * Math.cos(0.72 * Math.PI), y + 7.4 + 3.5 * Math.sin(0.72 * Math.PI)]),
    };
    const cap = (x, y, r, up) => curve(x, y, r, up, 0.84, 0.16, 12); // the part of a dome that is not too steep for snow
    // A dome with ribs (n to each side) on a drum with small windows, and what is on its top
    function dome(p, x, y, r, up, roof, wall, drum, n = 2, sign) {
        if (drum) {
            p.part(wall, box(x - r, y - drum, 2 * r, drum));
            const many = Math.max(3, Math.round(r / 4.6));
            for (let k = 0; k < many; k++) {
                const a = (k + 0.5) / many * 2 - 1, at = x + r * 0.93 * Math.sin(a * 1.35), w = 3.4 * Math.cos(a * 1.1);
                p.fill('glow', arch(at - w / 2, y - drum + 3, w, drum - 6)).thin(arch(at - w / 2, y - drum + 3, w, drum - 6));
            }
        }
        const e = drum ? 1.4 : 0;
        p.part(roof, [...curve(x, y, r + e, up, 1, 0, 16), x - r - e, y]);
        for (let k = -n; k <= n; k++) p.thin(curve(x, y, (r + e) * Math.sin(k / (n + 1) * Math.PI / 2), up, 0, 0.5, 6));
        p.line([x, y + up, x, y + up + 3]);
        if (sign) SIGNS[sign](p, x, y + up + 2.4);
    }

    // The bell tower of the Orthodox cathedral, in three steps, its middle at m
    function belfry(p, m) {
        p.sway(0);
        dome(p, m, 137, 9.5, 7, 'tile', 'peach', 20, 1, 'cross');
        const tier = (r, y, h, n, w, sill, tall) => {
            p.part('peach', box(m - r, y, 2 * r, h)).line([m - r - 1.4, y + h, m + r + 1.4, y + h]);
            for (let k = 0; k < n; k++) { const x = m + (k - (n - 1) / 2) * (w + 2); p.fill('dim', arch(x - w / 2, sill, w, tall)).thin(arch(x - w / 2, sill, w, tall)); }
            p.line([m - r - 1, sill + 5, m + r + 1, sill + 5]);
        };
        tier(10, 88, 29, 3, 4.2, 91, 19);
        tier(14, 0, 88, 3, 6, 62, 19);
        p.line([m - 15, 60, m + 15, 60], [m - 15, 40, m + 15, 40]).fill('shade', arch(m - 2.2, 44, 4.4, 11), arch(m - 5, 0, 10, 20)).thin(arch(m - 2.2, 44, 4.4, 11), arch(m - 5, 0, 10, 20));
        p.sway();
    }

    // The same drawing with its towers lower by less: the plain part of them, from a to b, takes it. For a
    // phone, where there is little room under the links
    function lower(d, a, b, less) {
        const to = y => y - less * clamp((y - a) / (b - a)), all = row => row.map((v, i) => i % 2 ? to(v) : v), some = rows => Array.isArray(rows[0]) ? rows.map(all) : all(rows);
        for (const p of d.parts) if (p.rod !== undefined) { p.outline = some(p.outline); p.lines = some(p.lines); p.thin = some(p.thin); for (const c in p.fills) p.fills[c] = some(p.fills[c]); }
        for (const q of d.rods) q.to -= less;
        for (const q of d.snow) if (q.rod !== undefined) q.row = all(q.row);
        if (d.clock) d.clock[1] = to(d.clock[1]);
        d.h -= less;
        return d;
    }

    const LANDMARKS = {
        // The cathedral of Saint Stephen: walls in bands under a low gable, a rose window, two aisles,
        // and its square bell tower
        church() {
            const p = pen(), m = 70, t = 138;
            p.sway(0);
            const top = [t - 8, 208, t - 7.4, 228, t - 9, 228, t - 9, 230.5, t - 5.4, 230.5, t - 5.1, 243, t - 6.2, 243, t - 6.2, 245.5, t - 3.6, 250, t - 1.4, 252.5];
            p.part('stone', [...top, ...flip(t, top), t - 8, 208]).fill('tile', box(t - 7.5, 220, 15, 4)).thin([t - 7.5, 220, t + 7.5, 220], [t - 7.5, 224, t + 7.5, 224], [t - 9, 230.5, t - 9, 235, t + 9, 235, t + 9, 230.5], [t - 3, 230.5, t - 3, 243], [t + 3, 230.5, t + 3, 243], [t - 6.2, 245.5, t + 6.2, 245.5]);
            SIGNS.cross(p, t, 252);
            const side = [t - 15.5, 0, t - 13.9, 116, t - 15.2, 116, t - 15.2, 119, t - 13.8, 119, t - 13.3, 168, t - 14.8, 168, t - 14.8, 171, t - 13.2, 171, t - 12.9, 205, t - 15.4, 208, t - 15.4, 218.5, t - 11.2, 218.5, t - 11.2, 215.5];
            p.part('stone', [...side, ...flip(t, side), t - 15.5, 0]);
            for (const [y, r] of [[116, 15.2], [119, 15.2], [168, 14.8], [171, 14.8], [208, 15.4]]) p.thin([t - r, y, t + r, y]);
            for (const x of [t - 10.6, t - 2.7, t + 5.2]) p.thin(box(x, 66, 5.4, 44));
            p.thin(box(t - 11, 122.5, 22, 42)).fill('glow', ring(t, 143.5, 5.6, 16)).line(ring(t, 143.5, 5.6, 16));
            for (const [a, b] of [[-7, 13.5], [7, 13.5], [-7, -13.5], [7, -13.5]]) p.thin(ring(t + a, 143.5 + b, 1.8, 8));
            for (const x of [t - 9.6, t + 2]) p.fill('dim', arch(x, 175, 7.6, 26)).line(arch(x, 175, 7.6, 26)).thin([x, 181, x + 7.6, 181], [x + 2, 187, x + 2.6, 191.5, x + 5, 191.5, x + 5.6, 187, x + 2, 187]);
            p.sway();
            for (const at of [r => r, r => flip(m, r)]) { // an aisle, and the other
                p.part('ochre', at([0, 0, 0, 44, -2, 44, -2, 47.5, 36, 59, 36, 0, 0, 0]));
                for (let y = 21; y < 46; y += 7.4) p.fill('band', at(box(1, y, 33, 1.7)));
                p.fill('stone', at(box(0, 0, 34, 16))).fill('tile', at([0, 40, 0, 43.6, 36, 54.6, 36, 51, 0, 40])).thin(at([0, 43.6, 36, 54.6]), at([0, 40, 36, 51]));
                p.fill('wood', at(arch(12, 0, 11, 21))).line(at(arch(12, 0, 11, 21).slice(0, -4))).thin(at(arch(9.6, 0, 15.8, 24).slice(0, -4)));
            }
            const wall = [35, 0, 35, 79.5, 32, 79.5, 32, 84, m, 102];
            p.part('ochre', [...wall, ...flip(m, wall).slice(2), 35, 0]);
            for (let y = 9; y < 84; y += 7.4) { const in1 = Math.max(0, (y - 74) * 2.1); p.fill('band', box(36 + in1, y, 68 - 2 * in1, 1.7)); }
            for (const x of [41.5, 57.5, 80.7, 96.7]) p.fill('band', box(x, 0, 1.8, x < 50 || x > 90 ? 78 : 86)).thin([x, 0, x, x < 50 || x > 90 ? 78 : 86]);
            p.fill('tile', [35, 75.6, 35, 79.4, m, 96, 105, 79.4, 105, 75.6, m, 92.2, 35, 75.6]).thin([35, 75.6, m, 92.2, 105, 75.6], [35, 79.4, m, 96, 105, 79.4]);
            p.part('band', ring(m, 62, 9.6, 20)).fill('glow', ring(m, 62, 7.2, 16)).thin(ring(m, 62, 7.2, 16));
            for (let k = 0; k < 6; k++) { const a = k * Math.PI / 6; p.thin([m - 7.2 * Math.cos(a), 62 - 7.2 * Math.sin(a), m + 7.2 * Math.cos(a), 62 + 7.2 * Math.sin(a)]); }
            const porch = [m - 12, 0, m - 12, 36, m - 14.5, 36, m, 42.5];
            p.part('white', [...porch, ...flip(m, porch).slice(2), m - 12, 0]).fill('wood', arch(m - 6.6, 0, 13.2, 29)).line(arch(m - 6.6, 0, 13.2, 29).slice(0, -4)).thin([m, 0, m, 22.4], [m - 6.6, 22.4, m + 6.6, 22.4], [m - 12, 36, m + 12, 36]);
            p.part('white', box(m - 2.2, 101, 4.4, 3.6));
            SIGNS.cross(p, m, 104);
            const snow = [
                { row: [-2, 47.5, 35, 58.7] }, { row: [105, 58.7, 142, 47.5] }, { row: [32, 84, m, 102, 108, 84] }, { row: [m - 14.5, 36, m, 42.5, m + 14.5, 36] },
                { rod: 0, row: [t - 15.4, 218.5, t - 8, 218.5] }, { rod: 0, row: [t + 8, 218.5, t + 15.4, 218.5] }, { rod: 0, row: [t - 6.2, 245.5, t - 3.6, 250, t, 252.5, t + 3.6, 250, t + 6.2, 245.5] },
            ];
            return { parts: p.parts, snow, w: 156, h: 263, rods: [{ x: t, from: 62, to: 252, wide: 12 }], clock: [t, 143.5, 5.6] };
        },
        // The mosque: great windows under gables in steps, a dome on a round wall, two minarets
        mosque() {
            const p = pen(), m = 78;
            dome(p, m, 111, 36, 37, 'lead', 'cream', 0, 4);
            p.part('cream', [m - 39, 99, m - 39, 109, m - 37, 111.5, m + 37, 111.5, m + 39, 109, m + 39, 99, m - 39, 99]);
            for (let k = -4; k <= 4; k++) { const x = m + 37 * Math.sin(k * 0.3); p.fill('glow', ring(x, 105, 1.9 * Math.cos(k * 0.28), 8)).thin(ring(x, 105, 1.9 * Math.cos(k * 0.28), 8)); }
            const steps = [m - 54, 50, m - 54, 65, m - 47, 65, m - 47, 73, m - 40, 73, m - 40, 81, m - 32, 81, m - 32, 88.5, m - 24, 88.5, m - 24, 95, m - 14, 95, m - 14, 100];
            p.part('cream', [...steps, ...flip(m, steps), m - 54, 50]);
            const great = [m - 38, 53, ...curve(m, 53, 38, 39, 1, 0, 20), m - 38, 53];
            p.fill('dim', great).line(great.slice(0, -2)).thin(curve(m, 53, 41, 42, 1, 0, 20));
            p.line(...both(m, [m - 13, 53, m - 13, 89.6]));
            p.thin(...both(m, [m - 25.5, 53, m - 25.5, 82]), [m, 53, m, 92]);
            for (const y of [62, 71, 80]) { const a = 38 * Math.sqrt(1 - ((y - 53) / 39) ** 2); p.thin([m - a, y, m + a, y]); }
            for (const x of [m - 30, m, m + 30]) dome(p, x, 51, 13.5, 12, 'lead', '', 0, 2);
            p.part('cream', box(2, 0, 152, 52)).thin([2, 48.5, 154, 48.5]);
            for (const x of [32, 104]) {
                p.fill('dim', box(x, 7, 20, 36)).line(box(x, 7, 20, 36));
                for (const k of [5, 10, 15]) p.thin([x + k, 7, x + k, 43]);
                for (const k of [16, 25, 34]) p.thin([x, k, x + 20, k]);
            }
            p.thin(...both(m, [28, 0, 28, 48.5], [56, 0, 56, 48.5]), ...both(m, box(11, 34, 6, 8)), ...both(m, box(11, 0, 7, 15)));
            p.fill('dim', box(m - 11, 0, 22, 24), box(m - 11, 32, 22, 11)).thin(box(m - 11, 0, 22, 24), box(m - 11, 32, 22, 11), [m - 4, 0, m - 4, 24], [m + 4, 0, m + 4, 24]);
            p.line([m - 15, 28, m + 15, 28], [m - 14, 0, m - 14, 28], [m + 14, 0, m + 14, 28]);
            for (const [k, x] of [16, 140].entries()) {
                p.sway(k);
                const side = [x - 10, 52, x - 4.6, 82, x - 4.3, 171, x - 5, 173, x - 7, 180, x - 7, 187, x - 3.6, 187, x - 3.5, 219];
                p.part('cream', [...side, ...flip(x, side), x - 10, 52]);
                p.thin([x - 4.6, 82, x + 4.6, 82], [x - 7, 180, x + 7, 180], [x - 5, 173, x + 5, 173], [x - 1.5, 82, x - 1.4, 172], [x + 1.5, 82, x + 1.4, 172], [x - 4, 52, x - 1.5, 82], [x + 4, 52, x + 1.5, 82], [x, 187, x, 219]);
                for (let a = -5; a <= 5; a += 2) p.thin([x + a, 180, x + a, 187]);
                p.part('lead', [x - 4.6, 219, x, 252, x + 4.6, 219, x - 4.6, 219]).thin([x - 1.4, 219, x, 252]);
                SIGNS.moon(p, x, 251.4);
            }
            const snow = [{ row: cap(m, 111, 36, 37) }, { row: steps.slice(2) }, { row: flip(m, steps.slice(2)) }, ...[m - 30, m, m + 30].map(x => ({ row: cap(x, 51, 13.5, 12) }))];
            for (const [rod, x] of [16, 140].entries()) snow.push({ rod, row: [x - 7, 187, x - 3.6, 187] }, { rod, row: [x + 3.6, 187, x + 7, 187] }, { rod, row: [x - 2.6, 233.6, x, 252, x + 2.6, 233.6] });
            return { parts: p.parts, snow, w: 156, h: 263, rods: [16, 140].map(x => ({ x, from: 82, to: 252 })) };
        },
        // The Lead Mosque below the castle: of stone, one large dome on eight sides, a yard with a row of
        // small ones, and a minaret where they meet
        lead() {
            const p = pen(), rnd = chance(4), m = 32, x = 68;
            const slit = (a, y) => p.fill('dim', box(a - 2.6, y, 5.2, 9)).thin(box(a - 2.6, y, 5.2, 9), [a - 4.2, y + 11.5, a - 3.6, y + 14.5, a, y + 17.5, a + 3.6, y + 14.5, a + 4.2, y + 11.5]);
            const small = a => p.fill('dim', arch(a - 1.5, 59, 3, 6.5)).thin(arch(a - 1.5, 59, 3, 6.5));
            dome(p, m, 70, 22, 22, 'lead', '', 0, 3, 'moon');
            p.part('stone', [8, 54, 8, 69, 6.6, 69, 6.6, 71, 57.4, 71, 57.4, 69, 56, 69, 56, 54, 8, 54]).thin([8, 69, 56, 69], [21, 54, 21, 69], [43, 54, 43, 69]);
            small(14.5); small(m); small(49.5);
            p.part('lead', [0, 49, 6, 55, 58, 55, 64, 49, 0, 49]);
            p.part('stone', box(0, 0, 64, 49)).thin([0, 46.5, 64, 46.5]);
            for (const a of [12, 32, 52]) slit(a, 9);
            stones(p, 1, 2, 62, 44, 30, rnd, (a, y) => y > 30);
            for (const a of [78, 94, 110, 126, 142]) dome(p, a, 38, 7.4, 7, 'lead', '', 0, 1);
            p.sway(0);
            const side = [x - 5.6, 0, x - 5.6, 44, x - 3.3, 53, x - 3.1, 104, x - 5.2, 109, x - 5.2, 115, x - 2.6, 115, x - 2.5, 131];
            p.part('stone', [...side, ...flip(x, side), x - 5.6, 0]).thin([x - 5.6, 44, x + 5.6, 44], [x - 3.3, 53, x + 3.3, 53], [x - 5.2, 109, x + 5.2, 109], [x - 1, 53, x - 1, 104], [x + 1, 53, x + 1, 104]);
            p.part('lead', [x - 3.4, 131, x, 150, x + 3.4, 131, x - 3.4, 131]);
            SIGNS.moon(p, x, 149.4);
            p.sway();
            p.part('stone', box(70, 0, 80, 38)).thin([70, 35.5, 150, 35.5]);
            for (const a of [72.5, 84.5]) p.fill('dim', arch(a, 0, 10, 28)).line(arch(a, 0, 10, 28).slice(0, -4));
            for (const a of [106, 122, 138]) slit(a, 9);
            stones(p, 98, 2, 50, 32, 26, rnd, (a, y) => y > 28 || Math.abs((a - 106) % 16 - 8) < 3);
            const snow = [{ row: cap(m, 70, 22, 22) }, ...[78, 94, 110, 126, 142].map(a => ({ row: cap(a, 38, 7.4, 7) })), { rod: 0, row: [x + 2.6, 115, x + 5.2, 115] }, { rod: 0, row: [x - 5.2, 115, x - 2.6, 115] }, { rod: 0, row: [x - 2, 139, x, 150, x + 2, 139] }];
            return { parts: p.parts, snow, w: 150, h: 161, rods: [{ x, from: 53, to: 150 }] };
        },
        // The Orthodox cathedral: domes of tiles on drums, a round gable, a rose window
        orthodox() {
            const p = pen(), m = 66;
            belfry(p, 150);
            dome(p, m, 97, 24, 18, 'tile', 'peach', 20, 3, 'cross');
            p.part('tile', [m - 34, 66, m - 25, 78, m + 25, 78, m + 34, 66, m - 34, 66]);
            for (const x of [23, 109]) dome(p, x, 84, 15.5, 12, 'tile', 'peach', 17, 2);
            p.part('peach', [m - 23, 0, m - 23, 66, ...curve(m, 66, 23, 14, 1, 0, 12), m + 23, 0, m - 23, 0]).thin(curve(m, 63, 20, 13, 1, 0, 12));
            for (let k = -3; k <= 3; k++) { const h = 27 - Math.abs(k) * 3.4, x = m + k * 5.1; p.fill('glow', arch(x - 1.8, 44, 3.6, h)).thin(arch(x - 1.8, 44, 3.6, h)); }
            for (const x of [23, 109]) {
                p.part('peach', [x - 20, 0, x - 20, 61, ...curve(x, 61, 20, 8, 1, 0, 10), x + 20, 0, x - 20, 0]).thin(arch(x - 13, 8, 26, 53, 11));
                for (const k of [-6.5, 0, 6.5]) p.fill('glow', arch(x + k - 1.9, 39, 3.8, 14), arch(x + k - 1.9, 14, 3.8, 14)).thin(arch(x + k - 1.9, 39, 3.8, 14), arch(x + k - 1.9, 14, 3.8, 14));
            }
            p.part('peach', [m - 27, 0, m - 27, 29, ...curve(m, 29, 27, 13, 1, 0, 14), m + 27, 0, m - 27, 0]).thin(curve(m, 27, 24.5, 12, 1, 0, 14));
            p.fill('glow', ring(m, 31.5, 4.6, 12)).line(ring(m, 31.5, 4.6, 12));
            for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; p.thin([m - 4.6 * Math.cos(a), 31.5 - 4.6 * Math.sin(a), m + 4.6 * Math.cos(a), 31.5 + 4.6 * Math.sin(a)]); }
            for (const x of [m - 20, m + 3]) p.fill('dim', arch(x, 0, 17, 22)).line(arch(x, 0, 17, 22).slice(0, -4));
            const snow = [{ row: cap(m, 97, 25.4, 18) }, { row: cap(23, 84, 16.9, 12) }, { row: cap(109, 84, 16.9, 12) }, { row: cap(m, 66, 23, 14) }, { row: cap(m, 29, 27, 13) }, { rod: 0, row: cap(150, 137, 10.9, 7) }, { rod: 0, row: [136, 88, 140, 88] }, { rod: 0, row: [160, 88, 164, 88] }];
            return { parts: p.parts, snow, w: 166, h: 158, rods: [{ x: 150, from: 0, to: 146, wide: 11.5 }] };
        },
        // The English tower, on eight sides, with swallow tails on its crown. People call it the clock, and
        // the ring of that is empty today: here it goes (tell)
        english() {
            const p = pen(), rnd = chance(3), m = 17, crown = [];
            for (let k = 0; k < 5; k++) { const x = k * 7.1; crown.push(x, 98, x - 0.4, 106.5, x + 2.8, 102.4, x + 6, 106.5, x + 5.6, 98); }
            p.part('stone', [4.4, 0, 4.9, 84, 0.4, 91, 0, 98, ...crown, 34, 98, 33.6, 91, 29.1, 84, 29.6, 0, 4.4, 0]);
            p.thin([0.2, 95.5, 33.8, 95.5], [4.9, 84, 29.1, 84], [11.6, 0, 11.7, 84], [22.4, 0, 22.3, 84]);
            for (let k = 0; k < 6; k++) p.thin(curve(3.6 + k * 5.4, 86.5, 2.5, 4, 1, 0, 6));
            stones(p, 5.6, 3, 23, 80, 62, rnd, (x, y) => Math.hypot(x - m, y - 76) > 7);
            for (const [x, y] of [[m - 1.3, 30], [m + 7, 44], [m - 1.3, 57]]) p.fill('shade', arch(x, y, 2.6, 7)).thin(arch(x, y, 2.6, 7));
            p.fill('band', ring(m, 76, 5.6, 18)).line(ring(m, 76, 5.6, 18));
            p.fill('shade', arch(m - 3.5, 0, 7, 14)).thin(arch(m - 3.5, 0, 7, 14));
            return { parts: p.parts, snow: [{ rod: 0, row: [-0.4, 105, 34.4, 105] }], w: 34, h: 107, rods: [{ x: m, from: 0, to: 104, wide: 10.5, stiff: 62, yields: 1.6 }], clock: [m, 76, 5.6] };
        },
        // Rozafa on its hill, as one sees it from the city: steep on the left, over the river Buna, and
        // gentler on the right. The walls follow the ridge, with a round tower
        castle() {
            const p = pen(), rnd = chance(11), snow = [];
            const hill = smooth([0, 0, 36, 28, 70, 66, 102, 108, 134, 147, 160, 167, 200, 180, 248, 185, 298, 183, 348, 178, 400, 172, 438, 165, 464, 150, 496, 122, 542, 78, 596, 38, 648, 15, 700, 0]);
            const height = along(hill), ridge = hill.filter((_, i) => hill[i | 1] > 20); // no line at its foot
            // A wall from a to b, h high, with battlements
            const wall = (a, b, h, tooth = 3) => {
                const up = [];
                for (let x = a, k = 0; x < b - 0.1; x += tooth, k++) { const y = height(x + tooth / 2) + h - (k % 2 ? 0 : 2.4) + 2.4, z = Math.min(b, x + tooth); up.push(x, y, z, y); }
                snow.push({ row: [0, 0.25, 0.5, 0.75, 1].flatMap(m => [a + m * (b - a), height(a + m * (b - a)) + h + 1.4]) });
                p.part('rampart', [a, height(a) - 3, ...up, b, height(b) - 3, a, height(a) - 3]);
                stones(p, a + 1, Math.min(height(a), height(b)), b - a - 2, h, (b - a) / 6, rnd, (x, y) => y > height(x) && y < height(x) + h - 3);
            };
            wall(396, 438, 9); wall(312, 382, 13); wall(282, 308, 9); wall(222, 282, 11); wall(188, 206, 9); wall(152, 188, 8);
            for (const [x, w, h] of [[421, 9, 14], [214, 10, 17], [185, 15, 15], [151, 9, 13]]) wall(x, x + w, h, w / 3);
            const r = height(389); // the round tower
            p.part('rampart', [382, r - 4, 382, r + 19, ...[0, 1, 2, 3, 4].flatMap(k => [381 + k * 3.7, r + 19, 381 + k * 3.7, r + 22.5, 383.2 + k * 3.7, r + 22.5, 383.2 + k * 3.7, r + 19]), 397, r + 19, 397, r - 4, 382, r - 4]).thin([381, r + 18, 398, r + 18]);
            snow.push({ row: [381, r + 21.5, 398, r + 21.5] }, ...[x => x < 152, x => x > 438].map(on => ({ row: ridge.filter((_, i) => on(ridge[i & ~1]) && ridge[i | 1] > 60) })));
            p.line([254, height(254) + 10, 254, height(254) + 34]); // the pole of the flag
            p.part('hill', [...hill, 0, 0]).line(ridge);
            p.parts.at(-1).bare = true;
            // Its rocks, as strokes down the slope, and bushes
            for (let k = 0; k < 60; k++) {
                const x = 70 + rnd() * 460, y = height(x) * (0.42 + 0.5 * rnd()), l = 4 + rnd() * 9, to = clamp(height(x + 12) - height(x - 12), -16, 16) / 24;
                if (y > 12) p.thin([x, y, x + l * 0.5, y + to * l * 0.5 + 0.9, x + l, y + to * l]);
            }
            for (let k = 0; k < 34; k++) {
                const x = 90 + rnd() * 440, y = height(x) * (0.36 + 0.45 * rnd() ** 1.4), r = 1.8 + rnd() * 2.6;
                if (y > 10) p.fill('leaf', [...curve(x, y, r, r * 0.9, 1, 0, 6), ...curve(x + r * 1.5, y - 0.5, r * 0.75, r * 0.7, 1, 0, 6), x - r, y]);
            }
            return { parts: p.parts, snow, w: 700, h: 222, flag: [254, height(254) + 34] };
        },
    };

    /* The mountains, as they stand over the horizon for somebody by the river Kir who looks west: from the
       heights of the ground, in hundredths of a degree, one for each degree of the compass from the first
       number on. The nearer one is Tarabosh, 593 m, whose peak (at 250) is between the cathedral and the
       mosque; it falls to the lake on the right, and Rumija stands behind it, over the water. */
    const TARABOSH = [230, 0, 34, 58, 82, 133, 187, 252, 292, 323, 332, 295, 291, 277, 283, 307, 350, 372, 386, 413, 416, 444, 409, 413, 400, 373, 382, 371, 373, 364, 386, 376, 380, 335, 280, 234, 185, 142, 103, 58, 25, 0];
    const RUMIJA = [255, 92, 82, 52, 72, 112, 142, 208, 250, 299, 274, 246, 259, 254, 269, 276, 260, 256, 269, 276, 283, 273, 275, 276, 264, 236, 207, 212, 183, 171, 164, 148, 150, 148, 149, 138, 112, 110, 124, 103, 113, 86, 49, 40, 21, 0];
    // One of them: where is x for a degree of the compass, high how many px a degree has
    function range([first, ...tops], where, high, seed) {
        const rnd = chance(seed), rough = [0.05, 0.11, 0.23, 0.41].map((f, i) => [f, rnd() * TAU, 1.5 / 1.5 ** i]);
        const row = smooth(tops.flatMap((v, i) => [where(first + i), v / 100 * high]), 8);
        for (let i = 0; i < row.length; i += 2) row[i + 1] = Math.max(0, row[i + 1] + rough.reduce((a, [f, o, much]) => a + much * Math.sin(row[i] * f + o), 0));
        return [row[0], 0, ...row, row.at(-2), 0, row[0], 0];
    }

    /* === THE BRIDGE ===
       The Mesi bridge as everybody knows it, from the side of the city, and as on the drawing on its
       sign: three arches and two niches, the great arch, a niche and six arches. The road is the same on
       both sides of the great arch. There the ground falls towards the river and here the street is
       flat, so each side comes down to it, evenly.
       ROAD: how high it is, of CROWN, from the middle (0) to a foot of the great arch (1) and on to the
       end (2). SMALL: from, to (of the way from that foot to the end), how much there is between the arch
       and the road, and how high its opening is; the first is a niche, a window through the pier. */
    const CROWN = 170;
    const ROAD = [[0, 170], [0.22, 169], [0.45, 165], [0.67, 158.5], [0.9, 150], [1, 146], [1.07, 136], [1.3, 105], [1.6, 64], [1.8, 38], [2, 13]];
    const SMALL = {
        [-1]: [[0.03, 0.08, 23, 46, 1], [0.165, 0.24, 20, 46, 1], [0.34, 0.52, 20, 45], [0.6, 0.77, 17, 45], [0.845, 0.93, 14, 25]],
        1: [[0.03, 0.08, 23, 46, 1], [0.13, 0.265, 28, 53], [0.31, 0.435, 23, 53], [0.475, 0.57, 24, 38], [0.615, 0.69, 13, 39], [0.735, 0.82, 16, 25], [0.855, 0.915, 13, 14]],
    };
    let rise = new Float32Array(1), wide = 0;   // px: the road over the ground, from wide px left of the middle
    const road = x => { const d = x - W / 2 + wide, i = Math.floor(d); return i < 0 || i >= rise.length - 1 ? 0 : rise[i] + (rise[i + 1] - rise[i]) * (d - i); };
    function span() {
        const k = tower / CROWN, long = reach - half;
        wide = Math.ceil(reach) + 16;
        let row = Float32Array.from({ length: 2 * wide + 1 }, (_, i) => {
            const d = Math.abs(i - wide), u = d < half ? d / half : 1 + (d - half) / long, n = ROAD.findIndex(([x]) => x > u);
            if (n < 1) return 0;
            const [a, p] = ROAD[n - 1], [b, q] = ROAD[n];
            return Math.max(0, (p + (q - p) * (u - a) / (b - a)) * k - level);
        });
        for (let t = 0; t < 3; t++) row = row.map((_, i) => { let a = 0; for (let j = -5; j <= 5; j++) a += row[clamp(i + j, 0, row.length - 1)]; return a / 11; }); // no corners
        rise = row;
        const over = d => rise[clamp(Math.round(d + wide), 0, rise.length - 1)];
        const p = pen(), line = [], deep = -level - TALL, holes = [], rnd = chance(17);
        for (let d = 0; d < reach; d += 4) line.push(d, over(d));
        line.push(reach, over(reach));
        line.unshift(...flip(0, line).slice(0, -2));
        holes.push({ x: -half, w: 2 * half, y: 140 * k - level, low: deep, bend: Math.min(half, 140 * k), great: true });
        for (const side of [-1, 1]) for (const [a, b, cover, open, niche] of SMALL[side]) {
            const w = (b - a) * long, m = side * (half + (a + b) / 2 * long), y = over(m) - cover * k, low = niche ? y - open * k : Math.abs(m) + w / 2 > shore ? 0 : deep; // beside the river, or in it
            if (y > low + 2 && y > 2) holes.push({ x: m - w / 2, w, y, low, bend: Math.min(w / 2, open * k, y - low), niche });
        }
        const a = bank(0), b = bank(-deep);      // under the street only as wide as the river
        p.part('stone', [...line, reach, 0, a, 0, b, deep, -b, deep, -a, 0, -reach, 0, -reach, over(-reach)], ...holes.map(o => arch(o.x, o.low, o.w, o.y - o.low, o.bend)));
        p.parts[0].bare = p.parts[0].above = true;
        p.line(line);
        p.thin(line.map((v, i) => i % 2 ? Math.max(0, v - 3.4) : v));
        for (const o of holes) {
            const m = o.x + o.w / 2, r = o.w / 2, y = o.y - o.bend, more = o.great ? 5 : clamp(o.w * 0.14, 1.6, 3.4), foot = Math.max(o.low, -level);
            p.line(o.niche ? arch(o.x, o.low, o.w, o.y - o.low, o.bend) : [o.x, foot, ...curve(m, y, r, o.bend, 1, 0, o.great ? 28 : 10), o.x + o.w, foot]);
            if (o.niche) continue;
            p.thin(curve(m, y, r + more, o.bend + more, 1, 0, o.great ? 28 : 10));
            if (o.w > 14) for (let k = 1, n = Math.round((o.w + o.bend) / (o.great ? 6 : 5)); k < n; k++) { // the stones of the arch
                const a = Math.PI * k / n;
                p.thin([m - r * Math.cos(a), y + o.bend * Math.sin(a), m - (r + more) * Math.cos(a), y + (o.bend + more) * Math.sin(a)]);
            }
        }
        const solid = (d, y) => y < over(d) - 5 && y > (Math.abs(d) > shore - 12 ? 3 : -level + 1) && !holes.some(o => {
            const e = (d - o.x - o.w / 2) / (o.w / 2 + 6), high = o.y - o.bend;
            return Math.abs(e) < 1 && y < high + (o.bend + 6) * Math.sqrt(1 - e * e) && y > o.low - 2;
        });
        stones(p, -reach, -3, 2 * reach, tower, Math.round(reach * 1.5), rnd, solid);
        // Where the great arch opens when it sways: at its feet and its haunches, outside and inside in turn
        const o = holes[0], hinges = [0.06, 0.35, 0.65, 0.94].map((a, i) => {
            const more = i % 2 ? 0 : 5;
            return [o.x + o.w / 2 - (o.w / 2 + more) * Math.cos(Math.PI * a), o.y - o.bend + (o.bend + more) * Math.sin(Math.PI * a)];
        });
        const opening = new Path2D();           // what is far away is not seen through it: only the sky and the mountains
        opening.rect(-99, -99, W + 198, H + 198);
        trace(opening, [arch(o.x, o.low, o.w, o.y - o.low, o.bend)], { x: W / 2, size: 1, lean: () => 0 });
        bridge = { name: 'bridge', opening, x: W / 2, size: 1, parts: p.parts, w: 2 * reach, h: tower, thick: W < 700 ? 0.9 : 1, hinges, foot: 0, q: 0, v: 0, most: 0 };
    }

    // How the arch sways, at x: across, more the higher; and up on one side, down on the other
    const arched = (x) => { const d = Math.abs(x - W / 2) / half; return (bridge.q - bridge.foot) * ease(clamp(1.9 - d)); };
    const heave = (x) => { const d = (x - W / 2) / half; return Math.abs(d) < 1 ? (bridge.q - bridge.foot) * 0.42 * Math.sin(Math.PI * d) : 0; };
    /* === THE PLACE OF EVERYTHING === */
    function home(d, x, size) {                 // a drawing of a frame becomes one that can shake
        const n = d.n, sh = d.floor * size, period = 0.32 + 0.1 * n, w1 = TAU / period, k = (w1 / (2 * Math.sin(Math.PI / (2 * (2 * n + 1))))) ** 2;
        const b = {
            ...d, x: Math.round(x), size, sh, k, period, c: 0.04 * k / w1, w: d.w * size, h: d.h * size, peak: d.peak * size,
            // px: the drift that each storey yields at, as the shear under an inverted triangle of forces
            yields: Float32Array.from({ length: n + 1 }, (_, i) => sh * 0.055 * (0.05 + 0.95 * (n + 1 - i) * (n + i) / (n * (n + 1)))),
            phase: x % 7, delay: Math.max(0, Math.abs(x + d.w * size / 2 - W / 2) - reach) / 800 + (d.block ? 0.15 : 0), mass: 1, // of the roof; a storey is 1
            u: new Float32Array(n + 1), v: new Float32Array(n + 1), p: new Float32Array(n + 1), most: new Float32Array(n + 1),
            s: new Float32Array(n + 1), r: new Float32Array(n + 1), bends: new Uint8Array(n + 1), // which yield just now
            stirred: false,
        };
        b.bend = bend(b);
        return b;
    }

    function lay() {
        const page = document.documentElement, wide = page.clientWidth, from = page.getBoundingClientRect().top;
        const end = Math.floor(footer.getBoundingClientRect().bottom - from), view = pole.offsetHeight;
        const y = copyright.getBoundingClientRect().top - from - 15, below = end - Math.round(y);
        const links = document.querySelector('.home .button-groups'), small = wide < 700; // reaches on over the city (js/scripts.js)
        const room = links ? y - (links.getBoundingClientRect().bottom - from - (parseFloat(links.style.getPropertyValue('--reach')) || 0)) : 110;
        // The great arch goes over the button for the theme, and the bridge stays under the links
        const knob = document.getElementById('theme-toggle-icon')?.getBoundingClientRect().top - from;
        const deck = clamp(knob > y - 90 ? y - knob + 4 : 0, small ? 22 : 28, 60);
        goal = small ? deck * 1.8 : clamp(Math.min(room - 26, wide * 0.092), deck * 1.75, 90);
        const foot = small ? clamp(wide * 0.125, 42, 62) : clamp(goal * 0.79, 52, 71), ends = small ? clamp(wide * 0.24, 84, 190) : Math.max(205, Math.min(4.75 * foot, wide * 0.25)); // the towers beside the links
        // Where the landmarks begin, from the middle, and how large they are: on a phone as high as the room
        // under the links, behind the ends of the bridge and the houses. On a wide window there is room
        // beside the mosque for the roof of the cat. Then the street, and the blocks behind it
        const near = small ? ends - 20 : 0, most = (wide / 2 - near - 50) / 118, less = small ? clamp(263 - (room + 15) / most, 0, 52) : 0;
        const T = small ? clamp(Math.min((room + 15) / (263 - less), most), 0.36, 0.85) : Math.min(clamp(view * 0.3, 205, 300) / 270, wide < 1000 ? (wide / 2 - ends) / 215 : (wide / 2 - ends - 108) / 170);
        const S = small ? clamp(T * 1.16, 0.5, 0.78) : Math.min(clamp(view * 0.029, 22, 28) / FLOOR, T * 0.95), Z = S * 1.2;
        const tall = 272 * T + 6, size = [wide, Math.round(tall), below].join();
        if (lay.size === size) { // the page above it changed: the city stays as it is
            top = Math.round(y) - ground;
            canvas.style.top = `${top}px`;
            if (seat) window.CatCompanion.element.style.top = `${top + ground - seat.h}px`;
            sharpen();
            return;
        }
        lay.size = size;
        said.of = said.next = null;
        W = wide; ground = Math.round(tall); H = ground + below; top = Math.round(y) - ground;
        canvas.style.cssText = `top:${top}px;width:${W}px;height:${H}px;--below:${below}px`;

        tower = goal;
        half = foot;
        reach = ends;
        shore = small ? half + 14 : reach - 8;
        fill();
        span();
        homes = []; far = []; lamps = []; trees = []; tables = [];

        const M = W / 2, thick = small ? 0.95 : 1, LOWER = { church: [66, 110], mosque: [86, 168] };
        const mark = (name, x, size, part, extra) => { // a landmark: x is where that part of its width is
            const d = less && LOWER[name] ? lower(LANDMARKS[name](), ...LOWER[name], less) : LANDMARKS[name](), w = d.w * size, left = x - part * w;
            far.push({
                ...d, name, x: Math.round(left), size, thick, w, h: d.h * size, delay: 0.1 + Math.max(0, Math.abs(left + w / 2 - M) - reach) / 900,
                foot: 0, speed: 0, ...extra, rods: d.rods?.map((r, i) => ({ stiff: 27 + i, yields: 2.7, ...r, q: 0, v: 0, most: 0 })),
            });
        };

        /* Who looks west from the river Kir has the south of the city on the left and the north on the
           right, and that is the order here (OpenStreetMap): the Lead Mosque, the castle and the cathedral of
           Saint Stephen; then the river; then the mosque (Ebu Beker), the English tower, the Orthodox
           cathedral, and the Pedonale with its houses in their true row. */
        const start = near || reach + 14 * T, past = start + 156 * T, side = M - past;
        // The mountains stand where they do there: Tarabosh rises from the castle (at 231 degrees), over the
        // bell tower (at 248), and falls behind the mosque (at 267)
        const hill = small ? past - 36 * T : Math.min(past + Math.min(side * 0.265, 105 * T), M - 75 * T);
        const stops = [[231, M - hill], [247.6, M - start - 18 * T], [267, M + start + 78 * T]];
        const where = a => { const [[b, x], [c, z]] = a < 247.6 ? stops : stops.slice(1); return x + (z - x) * (a - b) / (c - b); };
        for (const [tops, colour, seed] of [[RUMIJA, 'far', 21], [TARABOSH, 'nearer', 22]]) far.push({ parts: [{ colour, outline: [range(tops, where, T * (small ? 34 : 46), seed)], fills: {}, lines: [], thin: [], bare: true }], x: 0, size: 1, away: true });
        mark('castle', M - hill, T * 0.86, 0.41, { away: true, pale: 0.75 });
        mark('church', M - start, T, 1);
        mark('mosque', M + start, T, 0);

        // The street, from there outwards, so that a wider window only has more of it. On a phone its houses
        // stand before the outer corner of the church and of the mosque. The two landmarks after those are there only
        // if both can be seen whole. The blocks stand behind the street, but not behind a landmark
        const free = [], LARGE = { english: S * 1.25, lead: T * 0.9, orthodox: T * 0.9 };
        const both = M > past + 24 * S + Math.max(204 * S + 150 * LARGE.lead, 60 * S + 166 * LARGE.orthodox);
        const street = (way, names, seed) => {
            const rnd = chance(SEED + seed), drawn = [];
            for (let i = 0, at = small ? Math.max(start + 118 * T, Math.min(past + 4, M - 50)) : past + 8 * S; at < M + 20 && i < 60; i++) {
                const name = names[i], size = LARGE[name] ?? S;
                lamps.push(M + way * (at - 3 * S));
                if (LARGE[name]) {
                    mark(name, M + way * (at + 2 * S), size, way < 0 ? 1 : 0);
                    const w = far.at(-1).w + 4 * S;
                    if (way > 0) free.push([at, at + w]);
                    at += w + 6 * S;
                    continue;
                }
                const d = name ? STREET[name](rnd) : STREET.other(rnd, i - names.length), w = d.w * S;
                drawn.push(home({ ...d, thick, name }, M + way * at - (way < 0 ? w : 0), S));
                at += w + 6 * S;
            }
            return drawn;
        };
        const flats = (names, at, gap, seed) => {
            const rnd = chance(SEED + seed), drawn = [];
            for (let i = 0; at < M + 20 && i < 40; i++) {
                const name = names[i], d = name ? BLOCKS[name](rnd) : BLOCKS.other(rnd, i - names.length), w = d.w * Z;
                for (const [a, z] of free) if (at < z && at + w > a) at = z;
                drawn.push(home({ ...d, thick, name }, M + at, Z));
                at += w + gap * (0.6 + 0.8 * rnd());
            }
            return drawn;
        };
        const houses = [
            ...street(1, ['english', ...(both ? ['orthodox'] : []), 'white', 'marubi', 'yellow', 'arches', 'pink', 'balcony', 'library'].slice(small ? 1 : 0), 1),
            ...street(-1, ['gjuhadol', 'idromeno', ...(both ? ['lead'] : [])], -1),
        ];
        // The tall one, with the cat on it, in the middle between the mosque and the edge of the window
        homes = [...flats(small ? ['brick', 'red', 'balconies'] : ['tall', 'red', 'brick', 'balconies', 'braced'], small ? past + 4 * Z : W < 1000 ? past + 13 * Z : clamp(past + side / 2, 384, M - 72) - 34 * Z, 11 * Z, 3), ...houses];
        welcome();
        roofs = null;
        furnish(small, S, T, start, past);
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
       js/cat-companion.js draws it. Here it gets the roof of the tall block, where there is room for it
       and its words between the links and the edge of the window. Its element stands still on the roof
       at rest, and so do its words; draw() moves only the cat in it, with the roof. */
    const SLOW = 2.1;                           // rad/s: the sway of a block with the cat on it
    function welcome() {
        const el = window.CatCompanion?.element, middle = b => b.x + b.w / 2;
        seat = !el || W < 1000 ? null : homes.find(b => b.name === 'tall' && middle(b) > W / 2 + 380 && middle(b) < W - 50) ?? null;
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
    // The same for the drawing: worked out once for each frame, at every 6th px
    let across = new Float32Array(2), upward = across;
    function feel() {
        const n = tremors.length ? Math.ceil(W / 6) + 2 : 0;
        if (across.length !== n) { across = new Float32Array(n); upward = new Float32Array(n); }
        for (let i = 0; i < n; i++) [across[i], upward[i]] = shake(i * 6);
    }
    const read = (row, x) => { if (row.length < 2) return 0; const m = clamp(x / 6, 0, row.length - 1.001), i = Math.floor(m); return row[i] + (row[i + 1] - row[i]) * (m - i); };
    const aside = x => read(across, x), lift = x => read(upward, x);
    const wind = (b, i) => Math.pow(i / b.n, 1.4) * b.h * 0.0075 * Math.sin(time * 2.6 / b.period + b.phase) * (0.65 + 0.35 * Math.sin(time * 0.31 + b.phase * 2));

    function move(dt) {
        const shaking = tremors.length > 0, quiet = time - shaken > 3.2, mend = v => v > 0.02 ? v - dt * 1.1 : 0; // the repairs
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
                if (quiet) { p[i] *= Math.exp(-dt / 0.9); most[i] = mend(most[i]); }
                much = Math.max(much, Math.abs(u[i]), Math.abs(v[i]) * 0.1, most[i]);
            }
            b.stirred = shaking || much > 0.08;
            if (!b.stirred) { u.fill(0); v.fill(0); p.fill(0); most.fill(0); }
        }
        // The towers sway as rods do, over the ground that takes them along, and the arch as one more
        const rod = (q, at, stiff, slows, yields) => {
            const d = q.q - at;
            q.v += (-stiff * d - slows * q.v) * dt;
            q.q += q.v * dt;
            if (Math.abs(d) > yields) q.most = Math.max(q.most, Math.min(5, Math.abs(d) / yields));
            else if (quiet) q.most = mend(q.most);
            return shaking || Math.abs(q.q) + Math.abs(q.v) * 0.1 > 0.06 || q.most > 0;
        };
        for (const t of [...far, bridge]) if (!t.away && (t.stirred || shaking)) {
            const was = t.foot;
            t.foot = shaking ? shake(t.x + (t === bridge ? 0 : t.w / 2))[0] * 0.55 : 0;
            t.speed = (t.foot - was) / dt;
            t.stirred = shaking;
            for (const q of t.rods ?? []) t.stirred = rod(q, t.foot, q.stiff, 0.9, q.yields * t.size) || t.stirred;
            if (t === bridge) t.stirred = rod(t, t.foot, 190, 5, 1.1);
            if (!t.stirred) for (const q of [t, ...t.rods ?? []]) q.q = q.v = q.foot = q.speed = q.most = 0;
        }
        if (snowing()) shed(dt);
        walk(dt);
        tremors = tremors.filter(q => time - q.t < 5 + W / WAVE);
    }

    /* === THE RIVER ===
       Shallow water: the surface (h, px over its level) falls where the water flows apart, and the
       water (q, px/s) runs down the slope of the surface. Its banks move with the ground, so that in
       a tremor it is left behind, piles up at one bank and runs to the other:

           ∂q/∂t = -g ∂h/∂x - a(x, t) - r q + ν ∂²q/∂x²,     ∂h/∂t = -d ∂q/∂x,     q = 0 at the banks

       All waves run at one speed here, so a short ripple would never spread out and vanish: ν, how
       thick the water is, takes the short ones away within a second and leaves the long ones alone.
       Where it hits a bank or a foot of the great arch hard it splashes, and the drops make rings where they fall. */
    const CELL = 3, SPEED = 105, FALL = 380, THICK = 90; // px; px/s: a wave on it; px/s²; px²/s
    const level = 5, TALL = 14;                 // px: its surface under the ground; no wave is higher, so that it stays in its bed
    const bank = d => shore + 3 - 19 * d / Math.max(H - ground, level + 12); // px: how far from the middle, d px under the street; the banks go down inwards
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
    // The bridge in the water, upside down and broken by the waves: the picture of it that is kept, in
    // strips that go to and fro, weaker with the depth
    function mirror(body, bed, x0) {
        const z = canvas.width / W, line = ground + level, x = Math.round(x0 * z), w = Math.round(2 * shore * z), rough = 1 + Math.min(2, high / 4);
        g.save();
        g.clip(body);
        for (let d = 0; d < bed - line && d < line; d += 2) {
            g.globalAlpha = 0.5 * (1 - d / (bed - line)) ** 1.2;
            g.drawImage(front, x, Math.round((line - d - 2) * z), w, Math.ceil(2 * z), x0 + (calm.matches ? 0 : Math.sin(d * 0.55 - time * 2.1) * (0.4 + 0.035 * d) * rough), line + d - (calm.matches ? 0 : Math.sin(d * 0.3 + time) * 0.4), 2 * shore, 2);
        }
        g.restore();
    }
    function water(C, open) {
        const n = h.length, x0 = W / 2 - shore, y = i => ground + level + (1 - open) * 26 - surface(i), bed = Math.max(H, ground + level + 12);
        const lines = g.createLinearGradient(0, ground + level - 8, 0, bed);
        lines.addColorStop(0, `rgba(${C.water}, ${C.deep * 1.5})`); lines.addColorStop(1, `rgba(${C.water}, ${C.deep * 0.25})`);
        g.save();
        g.beginPath();
        g.moveTo(x0 - 7, 0); g.lineTo(x0 - 7, ground - 14); g.lineTo(W / 2 - bank(0), ground); g.lineTo(W / 2 - bank(bed - ground), bed);
        g.lineTo(W / 2 + bank(bed - ground), bed); g.lineTo(W / 2 + bank(0), ground); g.lineTo(W - x0 + 7, ground - 14); g.lineTo(W - x0 + 7, 0);
        g.clip();
        const top = new Path2D(), body = new Path2D();
        top.moveTo(x0 - 8, y(0));
        for (let i = 0; i < n; i++) top.lineTo(x0 + (i + 0.5) * CELL, y(i));
        top.lineTo(W - x0 + 8, y(n - 1));
        body.addPath(top); body.lineTo(W - x0 + 8, bed); body.lineTo(x0 - 8, bed);
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(body);
        g.globalCompositeOperation = 'source-over';
        if (kept && open > 0.9) mirror(body, bed, x0);
        g.fillStyle = lines; g.fill(body);
        g.lineWidth = 1.3; g.strokeStyle = `rgba(${C.water}, ${C.shine})`; g.stroke(top);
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
       At Christmas (js/holidays.js, whose flakes these are) it lies on everything that has a top: the
       roofs, the domes, the ledges of the towers, the bridge and the castle, as columns of about COL px.
       One that comes down there makes it deeper, and what is shaken fast throws it off. */
    const COL = 4;
    let roofs = null;                           // worked out when it snows
    const snowing = () => document.documentElement.dataset.holiday === 'christmas';
    // Whether a thing is at x, y as it stands when nothing moves
    const paper = document.createElement('canvas').getContext('2d');
    function covers(t, x, y) {
        if (x < t.x - (t === bridge ? reach : 6) || x > t.x + (t === bridge ? reach : t.w + 6)) return false;
        t.shapes ??= t.parts.map(p => { const s = new Path2D(); trace(s, p.outline, { ...t, lean: () => 0, lift: null, base: 0 }); return s; });
        return t.shapes.some(s => paper.isPointInPath(s, x, y, 'evenodd'));
    }
    function roof() {
        const all = before(), most = W < 700 ? 3.6 : 5.6;
        roofs = [];
        // On a thing, from x to x + w: high says how high it is there (px over the ground), at how far it has
        // moved, and fast how fast it does. Only where nothing stands before it
        const lay = (t, x, w, high, deep, at, fast, layer) => {
            const n = Math.max(3, Math.round(w / COL)), from = all.indexOf(t) + 1, free = [];
            for (let k = 0; k < n; k++) { const X = x + (k + 0.5) * w / n, Y = ground - high(X) - 1; free.push(layer === 2 ? !all.some((o, i) => i >= from && covers(o, X, Y)) : layer === 1 || high(X) > road(X)); }
            for (let a = 0, z; a < n; a = z + 1) {
                for (z = a; z < n && free[z]; z++);
                if (z - a < 2) continue;
                // Not so deep at its ends; it has been snowing for a while already
                const base = Float32Array.from({ length: z - a }, (_, k) => high(x + (a + k + 0.5) * w / n));
                const cap = Float32Array.from(base, (_, k) => deep * Math.min(1, 0.35 + 0.3 * Math.min(k, z - a - 1 - k)) * (0.8 + 0.4 * Math.random()));
                roofs.push({ t, x: x + a * w / n, w: (z - a) * w / n, cap, base, ends: [high(x + a * w / n), high(x + z * w / n)], h: cap.map(c => c * (calm.matches ? 0.8 : 0.35)), at, fast, layer, up: false, bare: 0 });
            }
        };
        for (const b of homes) for (const { i, from, to, slope } of b.tops) lay(b, b.x + from * b.size, (to - from) * b.size, X => slope((X - b.x) / b.size) * b.size, most, () => [b.s[i], b.base], () => b.v[i], b.block ? 1 : 2);
        for (const t of far) for (const { rod, row } of t.snow ?? []) {
            const high = along(row), w = (row.at(-2) - row[0]) * t.size, q = t.rods?.[rod], y = Math.max(...row.filter((_, i) => i % 2)), way = q && Math.max(0, (y - q.from) / (q.to - q.from)) ** 1.25;
            lay(t, t.x + row[0] * t.size, w, X => high((X - t.x) / t.size) * t.size, Math.min(most, 0.8 + w * 0.13), () => [t.lean ? q ? q.lean(y * t.size) : t.foot : 0, t.base ?? 0], () => q ? t.speed + (q.v - t.speed) * way : t.speed, t.away ? 0 : 2);
        }
        lay(bridge, W / 2 - reach + 9, 2 * reach - 18, road, most * 0.6, X => [bridge.lean?.(road(X), X) ?? 0, bridge.lift?.(X) ?? 0], () => bridge.speed + bridge.v * 0.5, 2);
        roofs.at(-1).along = true;              // it moves otherwise at every place
    }
    // A flake that falls from was to y (px in the window)
    window.Holidays?.places?.add((x, y, was, area, near) => {
        const up = window.scrollY - top, now = y + up, X = x + window.scrollX;
        if (now < 0 || calm.matches) return;
        if (near) for (const r of roofs ?? []) {
            if (X < r.x - 40 || X > r.x + r.w + 40 || !r.up || time < r.bare) continue;
            const [dx, dy] = r.at(X), k = Math.floor((X - r.x - dx) / r.w * r.h.length);
            if (k < 0 || k >= r.h.length) continue;
            const y = ground - r.base[k] + dy;
            if (was + up > y || now < y - r.h[k]) continue;
            for (let j = -3; j <= 3; j++) if (r.h[k + j] !== undefined) r.h[k + j] = Math.min(r.cap[k + j], r.h[k + j] + area / COL * [0.22, 0.18, 0.12, 0.09][Math.abs(j)]);
            return 'stays';
        }
        if (now > ground + (Math.abs(X - W / 2) < shore - 4 ? level - surface(cell(X)) : 0)) return 'melts';
    });
    function shed(dt) {
        const lumps = [];
        for (const r of roofs ?? []) {
            const v = r.t.stirred ? r.fast() : 0, much = (Math.abs(v) - (r.t === seat ? 9 : 16)) / 9;
            if (much <= 0) continue;
            if (r.t === seat) window.CatCompanion.mascot?.shed?.();
            const before = lumps.length;
            for (let k = 0; k < r.h.length; k += 4) {
                if (Math.random() > dt * much) continue;
                let area = 0;
                for (let j = k; j < Math.min(k + 4, r.h.length); j++) { area += r.h[j] * COL; r.h[j] = 0; }
                const x = r.x + (k + 4 * Math.random()) * COL;
                for (let n = Math.ceil(area / 16), j = 0; area > 3 && j < n; j++) lumps.push({
                    x: x + r.at(x)[0] - window.scrollX, y: top + ground - r.base[k] - 2 - window.scrollY,
                    vx: v * 0.8 + (Math.random() - 0.5) * 50, vy: -15 - 45 * Math.random(), r: Math.sqrt(area / n / Math.PI),
                });
            }
            if (lumps.length > before) r.bare = time + 1.2; // none stays on it for a moment
        }
        if (lumps.length) window.Holidays.scatter(lumps);
    }
    function snow(C, built, layer) {            // on the castle (0), on the blocks behind (1), or on all that is before them (2)
        if (!roofs) roof();
        g.beginPath();
        for (const r of roofs) {
            if (r.layer !== layer) continue;
            r.up = built(r.t) >= 1;
            if (!r.up || !r.h.some((v) => v > 0.25)) continue;
            const { h, w, base } = r, n = h.length, step = w / n, put = r.at(r.x + w / 2);
            const at = k => r.along ? r.at(r.x + (k + 0.5) * step) : put, X = k => r.x + (k + 0.5) * step + at(k)[0];
            const low = k => ground - (base[k] ?? r.ends[+(k > 0)]) + at(k)[1] + 0.6, high = k => ground - base[k] - h[k] + at(k)[1];
            g.moveTo(X(-0.5), low(-0.5));
            for (let k = 0; k < n; k++) g.quadraticCurveTo(X(k), high(k), X(k + 0.5), k < n - 1 ? (high(k) + high(k + 1)) / 2 : low(n - 0.5));
            for (let k = n - 1; k >= 0; k--) g.lineTo(X(k), low(k)); // and back along the roof
            g.closePath();
        }
        g.globalAlpha = layer ? 1 : 0.7;
        g.fillStyle = C.night ? 'rgba(222, 232, 250, 0.92)' : '#e2ebf7';
        g.fill();
        g.lineWidth = 0.9;
        g.strokeStyle = C.night ? 'rgba(222, 232, 250, 0.35)' : 'rgba(112, 145, 194, 0.8)';
        g.stroke();
        g.globalAlpha = 1;
    }

    /* === THE NAMES ===
       What a mouse rests on says what it is, quietly, under the street. None on a phone: there is no
       room under it, and no mouse. */
    const NAMES = {
        castle: 'Rozafa Castle', church: 'Saint Stephen\u2019s Cathedral', bridge: 'Mesi Bridge', mosque: 'Ebu Beker Mosque', english: 'English Tower', lead: 'Lead Mosque',
        orthodox: 'Orthodox Cathedral', marubi: 'Marubi Museum', idromeno: 'House of Kol\u00eb Idromeno',
    };
    const FONT = '500 12.5px "Google Sans Flex", Roboto, system-ui, sans-serif';
    const said = { of: null, next: null, wait: 0, a: 0, x: 0, y: 0 };
    // What is at x, up px over the ground: what stands in front goes first, and the castle is far behind
    function what(x, up) {
        const within = t => [[0, 0], [-5, 0], [5, 0], [0, 5], [0, -5]].some(([a, b]) => covers(t, x + a, ground - up + b));
        if (up < -4 || up > ground) return null;
        if (Math.abs(x - W / 2) < reach && up < road(x) + 14) return bridge;
        const t = before().reverse().find(t => t !== bridge && within(t)) ?? behind().find(within) ?? far.find(t => t.flag && within(t));
        return NAMES[t?.name] ? t : null;
    }
    function point(x, up) {
        const t = H - ground < 24 || W < 700 || x === null ? null : what(x, up);
        if (t === said.next) return;
        said.next = t; said.wait = 0;
        if (calm.matches) { name(t); said.a = +!!t; draw(); }
    }
    // Under the middle of it, on one line with the copyright, and beside that
    function name(t) {
        said.of = t;
        if (!t) return;
        g.font = FONT;
        const half = g.measureText(NAMES[t.name]).width / 2, mid = t === bridge ? W / 2 - (reach + 71) / 2 : t.x + t.w * (t.flag ? 0.41 : 0.5), text = document.createRange();
        text.selectNodeContents(copyright);
        const { left, right, top: a, bottom: z } = text.getBoundingClientRect();
        said.x = clamp(mid, half + 10, W - half - 10);
        if (said.x + half > left - 26 && said.x - half < right + 26) said.x = said.x < W / 2 ? left - 26 - half : right + 26 + half;
        said.y = (a + z) / 2 + window.scrollY - top;
    }
    function speak(dt) {                        // after a moment on it, and gone at once when the mouse leaves
        said.wait += dt;
        if (said.of !== said.next) {
            said.a -= dt / 0.18;
            if (said.a <= 0) { said.a = 0; if (said.wait > 0.22 || !said.next) name(said.next); }
        } else if (said.of) said.a = Math.min(1, said.a + dt / 0.25);
    }
    function say(C) {
        const t = said.of;
        if (!t || said.a <= 0) return;
        g.font = FONT;
        g.globalAlpha = ease(said.a);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = `rgba(${C.line}, 0.95)`;
        g.fillText(NAMES[t.name], said.x, said.y);
        g.globalAlpha = 1;
    }

    /* === THE SOUND ===
       A frame ticks as it yields, like a clock or dry wood: a click and two short tones that die away
       in a few hundredths of a second, worked out below. A tremor has only so many, further and further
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
    knob.innerHTML = `<svg class="icon" viewBox="0 0 576 512" aria-hidden="true"><path d="${SPEAKER}"/><path/></svg>`;
    const label = () => {
        // Not a new drawing: the click that is on it has yet to reach the page, which asks what it was on
        knob.querySelector('path + path').setAttribute('d', heard ? LOUD : MUTE);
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

    /* === LIFE IN THE STREET ===
       Black lamps with three white globes, trees, tables under sunshades, and people: most of them
       on bicycles, as the city is known for, some on foot. */
    const TREES = {
        palm(rnd) {
            const p = pen(), lean = rnd() * 3 - 1.5, x = lean, y = 27;
            p.part('wood', [-1.3, 0, lean - 0.9, y, lean + 0.9, y, 1.3, 0, -1.3, 0]);
            for (const [a, b] of [[-13, 1], [-11, 8], [-6, 12.5], [0.5, 14], [7, 12], [11.5, 7.5], [13, 0.5], [-9, -4], [9, -4.5]]) p.fill('leaf', [x, y, x + a * 0.55, y + b * 0.75 + 4.4, x + a, y + b, x + a * 0.6, y + b * 0.6 + 1.6, x, y]).line([x, y, x + a * 0.55, y + b * 0.75 + 4.4, x + a, y + b]);
            return { parts: p.parts, h: 42 };
        },
        pine(rnd) {
            const p = pen(), side = [];
            for (let y = 8, w = 12; y < 56; y += 6) { side.push(w, y, w * 0.55, y + 5); w *= 0.83; }
            p.part('wood', [-1.2, 0, -1.2, 10, 1.2, 10, 1.2, 0, -1.2, 0]);
            p.part('leaf', [...side.flatMap((v, i) => i % 2 ? [] : [v + rnd() - 0.5, side[i + 1]]), 0, 60, ...flip(0, side), 12, 8]);
            for (let y = 13; y < 50; y += 6) p.thin([-4 + y * 0.05, y, 0, y + 2.4, 4 - y * 0.05, y - 0.4]);
            return { parts: p.parts, h: 60 };
        },
        round(rnd) {
            const p = pen(), top = [], r = 10.5 + rnd() * 1.5;
            for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, d = r + 1.1 * Math.sin(a * 6 + rnd() * 0.4); top.push(d * 0.95 * Math.cos(a), 25 + d * Math.sin(a)); }
            top.splice(-2, 2, top[0], top[1]);
            p.part('wood', [-0.9, 0, -0.7, 17, 0.7, 17, 0.9, 0, -0.9, 0]).part('leaf', top);
            for (const [x, y, w] of [[-4, 27, 3], [3, 30, 3.2], [4, 22, 2.8], [-3, 20, 2.6]]) p.thin(curve(x, y, w, w * 0.8, 1, 0.1, 6));
            return { parts: p.parts, h: 37 };
        },
        cypress() {
            const p = pen(), side = [3.4, 3, 5, 12, 4.8, 24, 3.4, 36, 1.7, 46, 0, 53];
            p.part('leaf', [...side, ...flip(0, side), 3.4, 3]).thin([-1.4, 8, -1.6, 24, -0.6, 42], [1.8, 6, 2, 20, 1, 36]).line([0, 0, 0, 3]);
            return { parts: p.parts, h: 53 };
        },
    };
    // A sunshade, a table and two chairs
    const table = () => pen().part('linen', [-13, 17, 0, 24.5, 13, 17, 13, 14.8, -13, 14.8, -13, 17]).line([0, 0, 0, 14.8], [-4.5, 8, 4.5, 8]).thin([-13, 17, 13, 17], [0, 24.5, -4.5, 17], [0, 24.5, 4.5, 17], [-9.5, 0, -9.5, 9.5], [-9.5, 5, -5.8, 5, -5.8, 0], [9.5, 0, 9.5, 9.5], [9.5, 5, 5.8, 5, 5.8, 0]).parts;

    function furnish(small, S, T, near, past) {
        const rnd = chance(SEED + 9), M = W / 2, plant = (kind, x, size) => trees.push({ ...TREES[kind](rnd), x, size: size * (0.9 + 0.2 * rnd()), phase: rnd() * TAU });
        // Palms and conifers before the mosque, as in the city, and a tree beside the church
        for (const [kind, d] of small ? [['palm', 30], ['cypress', 126]] : [['round', 13], ['palm', 33], ['cypress', 56], ['cypress', 101], ['palm', 129]]) plant(kind, M + near + d * T, T);
        for (const [kind, d] of small ? [['cypress', 27]] : [['cypress', 8], ['round', 34], ['pine', 152]]) plant(kind, M - near - d * T, T * 0.95);
        // Not two lamps too close to each other, and none on the bridge
        lamps.push(...small ? [] : [M - near + 7 * T, M + near - 7 * T, M - near - 60 * T, M + past - 60 * T]);
        lamps = lamps.sort((a, b) => a - b).filter((x, i, all) => Math.abs(x - M) > reach + 3 && (!i || x - all[i - 1] > 36 * S)).map(x => ({ x, size: S }));
        const cafes = homes.filter(b => !b.block && b.n === 1);
        for (const b of cafes.slice(0, small ? 1 : 4)) for (const m of small ? [0.5] : [0.27, 0.74]) tables.push({ parts: table(), x: b.x + b.w * m, size: S * 0.95 });
        people = [];
        const some = (kind, many, v) => { for (let i = 0; i < many; i++) people.push({ kind, x: (i + 0.15 + 0.7 * rnd()) * W / many, v: v * (0.75 + 0.5 * rnd()) * (rnd() < 0.5 ? -1 : 1), size: S * (small ? 1.12 : 1.1), at: rnd() * 9 }); };
        some('bike', Math.round(clamp(W / 330, 2, 7)), small ? 17 : 25);
        some('walk', Math.round(clamp(W / 260, 1, 8)), small ? 5 : 8);
        for (const q of people.filter(q => q.kind === 'walk' && rnd() < 0.5)) people.push({ ...q, x: q.x + 6 * S, at: q.at + 1.3 }); // two together
    }
    function walk(dt) {                         // on and on, also in a tremor
        for (const q of people) {
            q.x += q.v * dt;
            q.at += Math.abs(q.v) * dt / q.size;
            if (q.x < -20) q.x = W + 20;
            if (q.x > W + 20) q.x = -20;
        }
    }
    // One of them, from the points of a drawing with its feet at 0, 0 and its face to the right
    function person(q, thin, body, heads) {
        const way = Math.sign(q.v), z = q.size, y0 = ground - road(q.x) + lift(q.x) + heave(q.x), slope = q.kind === 'bike' ? Math.atan2(road(q.x + 4) - road(q.x - 4), 8) : 0;
        const c = Math.cos(slope) * z, s = Math.sin(slope) * z;
        const to = (path, ...row) => { for (let i = 0; i < row.length; i += 2) path[i ? 'lineTo' : 'moveTo'](q.x + row[i] * way * c - row[i + 1] * s, y0 - row[i + 1] * c - row[i] * way * s); };
        const spot = (path, x, y, r) => { const X = q.x + x * way * c - y * s, Y = y0 - y * c - x * way * s; path.moveTo(X + r * z, Y); path.arc(X, Y, r * z, 0, TAU); };
        // A leg from the hip to a foot, with a knee in front of it
        const leg = (hx, hy, fx, fy, long) => {
            const dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), 2 * long - 0.01), h = Math.sqrt(long * long - d * d / 4);
            to(body, hx, hy, (hx + fx) / 2 - dy / d * h, (hy + fy) / 2 + dx / d * h, fx, fy);
        };
        if (q.kind === 'bike') {
            for (const x of [-5.6, 5.6]) spot(thin, x, 3.7, 3.7);
            to(thin, -5.6, 3.7, -0.6, 3.5, 3.8, 8.4, -2.4, 7.6, -0.6, 3.5); to(thin, -5.6, 3.7, -2.4, 7.6, -2.8, 9); to(thin, 5.6, 3.7, 3.6, 10.4, 2, 10.8);
            const a = -q.at / 3.7 * 0.6;
            for (const o of [0, Math.PI]) leg(-2.6, 9.6, -0.6 + 1.9 * Math.cos(a + o), 3.6 + 1.9 * Math.sin(a + o), 3.9);
            to(body, -2.6, 9.6, -0.9, 15.2, 2.2, 11.2);
            spot(heads, 0, 17.8, 1.75);
            return [q.x + 5.8 * way * c, y0 - 9 * z - 5.8 * way * s, q.x - 6.4 * way * c, y0 - 7 * z + 6.4 * way * s];
        }
        const a = q.at * 0.75;
        for (const o of [0, Math.PI]) leg(0, 6.6, 2.3 * Math.sin(a + o), Math.max(0, 1.3 * Math.cos(a + o)), 3.35);
        to(body, 0, 6.6, 0.4, 11.4); to(body, 0.3, 10.8, 1.5 * Math.sin(a), 7.4);
        spot(heads, 0.6, 13.7, 1.6);
    }
    // The light around a lamp at night
    const halo = document.createElement('canvas');
    halo.width = halo.height = 64;
    {
        const h = halo.getContext('2d'), a = h.createRadialGradient(32, 32, 0, 32, 32, 32);
        for (const [m, much] of [[0, 0.55], [0.18, 0.28], [0.5, 0.08], [1, 0]]) a.addColorStop(m, `rgba(255, 214, 140, ${much})`);
        h.fillStyle = a;
        h.fillRect(0, 0, 64, 64);
    }
    function life(C, age) {
        const show = clamp((age - 1.3) / 0.8);
        if (!show) return;
        const shaking = tremors.length > 0;
        for (const t of trees) {
            t.lean = (y, x) => (calm.matches ? 0 : Math.pow(y / (t.h * t.size), 1.6) * t.h * t.size * 0.022 * (Math.sin(time * 1.3 + t.phase) + 0.5 * Math.sin(time * 2.3 + t.phase * 2))) + (shaking ? aside(t.x) * (0.6 + y / 60) : 0);
            paint(g, t, C, show);
        }
        for (const t of tables) { t.lean = shaking ? () => aside(t.x) : null; paint(g, t, C, show); }
        g.globalAlpha = show;
        const posts = new Path2D(), globes = new Path2D(), night = C.night;
        for (const l of lamps) {
            const z = l.size, X = y => l.x + (shaking ? aside(l.x) * (0.6 + y / 50) : 0), at = (path, x, y) => [X(y) + x * z, ground - y * z];
            posts.moveTo(...at(0, 0, 0)); posts.lineTo(...at(0, 0, 36.5));
            posts.moveTo(...at(0, -2.2, 0)); posts.lineTo(...at(0, 2.2, 0)); posts.lineTo(...at(0, 1.1, 4.5)); posts.lineTo(...at(0, -1.1, 4.5)); posts.lineTo(...at(0, -2.2, 0));
            for (const s of [-1, 1]) { posts.moveTo(...at(0, 0, 30)); posts.quadraticCurveTo(...at(0, s * 5.8, 28.5), ...at(0, s * 5.8, 33)); }
            for (const [x, y] of [[0, 39.4], [-5.8, 35.8], [5.8, 35.8]]) { const [a, b] = at(0, x, y); globes.moveTo(a + 2.9 * z, b); globes.arc(a, b, 2.9 * z, 0, TAU); }
            if (night) { const [a, b] = at(0, 0, 37), r = 34 * z; g.drawImage(halo, a - r, b - r, 2 * r, 2 * r); }
        }
        const thick = W < 700 ? 0.8 : 1;
        g.lineWidth = 1.3 * thick; g.strokeStyle = `rgba(${C.line}, ${C.frame * 1.35})`; g.stroke(posts);
        g.fillStyle = night ? 'rgba(255, 232, 184, 0.95)' : 'rgba(255, 255, 255, 0.95)'; g.fill(globes);
        g.lineWidth = 0.9 * thick; g.strokeStyle = night ? 'rgba(255, 232, 184, 0.5)' : `rgba(${C.line}, ${C.frame * 1.3})`; g.stroke(globes);

        const thin = new Path2D(), body = new Path2D(), heads = new Path2D(), ends = [];
        for (const q of people) { const e = person(q, thin, body, heads); if (e) ends.push(e); }
        g.lineJoin = 'round';
        g.lineWidth = 0.85 * thick; g.strokeStyle = `rgba(${C.line}, ${C.people})`; g.stroke(thin);
        g.lineWidth = 1.35 * thick; g.stroke(body);
        g.fillStyle = `rgba(${C.line}, ${C.people})`; g.fill(heads);
        if (night) for (const [x, y, a, b] of ends) {
            g.fillStyle = `rgba(${C.front}, 0.95)`; g.fillRect(x - 1, y - 1, 2, 2);
            g.fillStyle = `rgba(${C.rear}, 0.9)`; g.fillRect(a - 1, b - 1, 2, 2);
        }
        g.globalAlpha = 1;
    }

    /* === THE DRAWING ===
       Three layers: far away, the mountains and the castle, which do not move; then the blocks, which
       sway in the wind; and before them the street, the landmarks and the bridge. The first and the
       last are drawn once and kept, with what the last one hides (mask), as long as they stand still. */
    const [away, front, mask] = [0, 0, 0].map(() => document.createElement('canvas'));
    let kept = '', hinges = 0;
    const colours = () => {
        const set = document.documentElement.dataset.theme, night = set === 'dark' || (set !== 'light' && dark.matches);
        return { ...COLOURS[night ? 'dark' : 'light'], night };
    };
    const scale = to => to.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const behind = () => homes.filter(b => b.block), before = () => [...far.filter(t => !t.away), ...homes.filter(b => !b.block), bridge];
    function keep(C) {
        const key = [canvas.width, canvas.height, lay.size, C.night].join();
        if (key === kept) return;
        kept = key;
        const [a, f, m] = [away, front, mask].map((c) => {
            const to = c.getContext('2d');
            c.width = canvas.width; c.height = canvas.height;
            scale(to);
            to.lineCap = to.lineJoin = 'round';
            return to;
        });
        const rest = t => ({ ...t, lean: null, lift: null, base: 0, rods: t.rods?.map(() => ({})) });
        distant(a, C);
        m.beginPath(); m.rect(0, 0, W, ground); m.clip();
        for (const t of before()) {
            paint(f, rest(t), C);
            for (const p of t.parts) { const shape = new Path2D(); trace(shape, p.outline, rest(t)); m.fill(shape, 'evenodd'); }
        }
    }
    function distant(to, C) {                   // the mountains and the castle
        for (const t of far) if (t.away) {
            to.save();
            if (t.name) to.clip(bridge.opening, 'evenodd');
            paint(to, t, C);
            to.restore();
        }
        dusk(to, C);
    }
    // The last light in the sky (.city in css/styles.css) ends at the street: here it goes on down to the water
    function dusk(to, C) {
        const far = W * 0.62, sky = to.createLinearGradient(W / 2 - far, 0, W / 2 + far, 0), [near, wide] = C.dusk;
        for (const [m, c] of [[0.5, near], [0.26, wide], [0.74, wide]]) sky.addColorStop(m, `rgba(${c})`);
        to.fillStyle = sky;
        const a = bank(0), b = bank(level + 3);
        to.beginPath();
        trace(to, [[-a, 0, a, 0, b, -level - 3, -b, -level - 3]], { x: W / 2, size: 1, lean: () => 0 });
        to.fill();
    }

    function draw() {
        const C = colours(), age = calm.matches ? 99 : time - born, shaking = tremors.length > 0;
        scale(g);
        g.save();
        if (awake && eye?.scale > 1.05) {       // zoomed in: only what is seen, and a little round it
            const w = eye.width, h = eye.height;
            g.beginPath();
            g.rect(eye.pageLeft - w / 4, eye.pageTop - top - h / 4, w * 1.5, h * 1.5);
            g.clip();
        }
        g.clearRect(0, 0, W, H);
        g.lineCap = g.lineJoin = 'round';
        feel();

        // How each stands now
        for (const b of homes) {
            const windy = b.block && !calm.matches;
            for (let i = 0; i <= b.n; i++) b.s[i] = b.u[i] + (windy ? wind(b, i) * clamp(age - 2) : 0);
            b.moves = b.stirred || shaking || (windy && age > 2);
            b.lean = b.moves ? b.bend : null;
            b.base = shaking && b !== seat ? lift(b.x + b.w / 2) * 0.5 : 0;
            turn(b);
        }
        for (const t of far) if (!t.away) {
            t.lean = t.stirred ? () => t.foot : null;
            t.base = shaking ? lift(t.x + t.w / 2) * 0.35 : 0;
            for (const q of t.rods) q.lean = t.stirred ? y => t.foot + (q.q - t.foot) * Math.max(0, (y / t.size - q.from) / (q.to - q.from)) ** 1.25 : null;
        }
        bridge.lean = bridge.stirred ? (y, x) => aside(x) * 0.5 + arched(x) * Math.max(0, y) / tower : null;
        bridge.lift = bridge.stirred ? x => lift(x) * 1.1 + heave(x) : null;
        if (seat) cat.style.transform = `translate(${seat.s[seat.n].toFixed(2)}px, ${((1 - grown(seat, age)) * seat.h).toFixed(2)}px)`; // up with the block, too

        // What moves is drawn, and what stands still is copied from what is kept (unless it is zoomed in
        // so far that keeping it would take too much memory)
        const back = behind(), near = before(), built = b => grown(b, age), young = age < 3, small = canvas.width * canvas.height < 6e6;
        const all = (from) => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(from, 0, 0); scale(g); };
        const rise = (t) => {                   // it is built: from the ground up, the bridge from both banks
            const m = grown(t, age), high = ((t.peak ?? t.h) + 14 * t.size) * m;
            if (!m) return;
            g.save();
            g.beginPath();
            if (t === bridge) for (const s of [-1, 1]) g.rect(W / 2 + s * (reach + 9), 0, -s * (reach + 9) * m, H);
            else g.rect(0, ground - high, W, high + 9); // as wide as the page: it may lean already
            g.clip();
            paint(g, t, C);
            g.restore();
        };
        if (small) keep(C);
        if (young) g.globalAlpha = ease(clamp(age / 1.4));
        if (small) all(away);
        else distant(g, C);
        g.globalAlpha = 1;
        if (snowing()) snow(C, built, 0);
        hinges = 0;
        for (const t of back) if (young) rise(t); else paint(g, t, C);
        windows(back, C, age);
        if (snowing()) snow(C, built, 1);
        plastic(back);
        if (young) near.forEach(rise);
        else if (small && !near.some(t => t.stirred) && Math.abs(goal - tower) <= 0.2) {
            g.globalCompositeOperation = 'destination-out';
            all(mask);
            g.globalCompositeOperation = 'source-over';
            all(front);
        } else for (const t of near) paint(g, t, C);
        windows(near, C, age);
        tell(C, built);
        if (snowing()) snow(C, built, 2);
        plastic(near);

        const flag = far.find(t => t.flag);
        if (flag && age > 2) flutter(flag, C, clamp(age - 2));
        water(C, ease(clamp((age - 0.2) / 1.3)));

        // The ground writes the tremor down as it goes by.
        g.beginPath();
        const far1 = W / 2 * ease(clamp(age / 1.1));
        for (const s of [-1, 1]) { // from its edge to the river, and down the bank
            const lands = Math.max(shore + 6, far1);
            g.moveTo(W / 2 + s * lands, dot(ground) + lift(W / 2 + s * lands));
            for (let d = lands; d > shore + 6; d -= shaking ? 3 : lands) g.lineTo(W / 2 + s * Math.max(d, shore + 6), dot(ground) + lift(W / 2 + s * d));
            g.lineTo(W / 2 + s * (shore + 6), dot(ground)); g.quadraticCurveTo(W / 2 + s * bank(0), dot(ground), W / 2 + s * bank(13), ground + 13);
        }
        g.lineWidth = 1.4;
        g.strokeStyle = `rgba(${C.line}, ${C.ground})`;
        g.stroke();

        life(C, age);
        say(C);
        g.restore();
    }
    const grown = (b, age) => ease(clamp((age - 0.25 - (b.delay ?? 0)) / 1.1)); // how much of it stands
    // The lights in the windows
    function windows(list, C, age) {
        for (const b of list) {
            if (!b.lights || grown(b, age) < 1) continue;
            for (const l of b.lights) {
                if (l.a < 0.02) continue;
                const path = !b.moves && l.path || new Path2D();
                if (path !== l.path) { trace(path, l.rows, b); l.path = b.moves ? null : path; }
                g.fillStyle = `rgba(${C.window}, ${((C.lit - C.glass) * l.a * l.k).toFixed(3)})`;
                g.fill(path);
            }
        }
    }
    // The hands of the two clocks, of the bell tower and of the English tower: the time in the city,
    // wherever the visitor is
    const clock = (() => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tirane', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }); } catch (e) { return null; } })();
    let hands = [0, 0], looked = 0;
    function tell(C, built) {
        if (!clock) return;
        if (Date.now() - looked > 5000) {
            looked = Date.now();
            const [h, m] = clock.format(looked).split(':').map(Number);
            hands = [(h % 12 + m / 60) / 12, m / 60];
        }
        g.beginPath();
        for (const t of far) if (t.clock && built(t) >= 1) {
            const [a, b, r] = t.clock, z = t.size, X = t.x + a * z + (t.lean ? t.rods[0].lean(b * z) : 0), Y = ground + (t.base ?? 0) - b * z;
            for (const [i, long] of [0.5, 0.78].entries()) { g.moveTo(X, Y); g.lineTo(X + long * r * z * Math.sin(TAU * hands[i]), Y - long * r * z * Math.cos(TAU * hands[i])); }
        }
        g.lineWidth = W < 700 ? 0.9 : 1.2; g.strokeStyle = `rgba(${C.night ? '255, 236, 190' : C.line}, 0.95)`; g.stroke();
    }
    // The plastic hinges: in a frame at the ends of the beams of a storey that yields, and at the foot of
    // the columns; in a tower where the building lets go of it, or at the ground if it stands alone; in the
    // arch of the bridge in four places
    function plastic(list) {
        const dots = HINGES.map(() => new Path2D());
        const put = (x, y, much, size = 1) => {
            const path = dots[much < 1.8 ? 0 : much < 2.8 ? 1 : 2], r = Math.min(1.9, much * 1.9) * size;
            path.moveTo(x + r, y); path.arc(x, y, r, 0, TAU);
            hinges++;
        };
        for (const b of list) {
            if (b.bays) for (let i = 1; i <= b.n; i++) {
                const much = b.most[i], bw = b.bw * b.size, [a, z] = bay(b, i), y = ground + b.base - i * b.sh, size = Math.min(1, b.sh / 13);
                if (much <= 0) continue;
                for (let j = a; j < z; j++) if (j !== b.brace && j !== b.core) { put(b.x + b.s[i] + j * bw + 3, y, much, size); put(b.x + b.s[i] + (j + 1) * bw - 3, y, much, size); }
                if (i === 1) for (let j = 0; j <= b.bays; j++) put(b.x + b.s[0] + j * bw, ground + b.base - 3, much, size);
            }
            for (const q of b.rods ?? []) if (q.most > 0) for (const s of q.wide ? [-1, 1] : [0]) put(b.x + (q.x + s * (q.wide ?? 0)) * b.size + b.foot, ground + b.base - Math.max(3, q.from * b.size), q.most, 1.25 * clamp(b.size, 0.6));
            if (b === bridge && b.most > 0) for (const [x, y] of b.hinges) { const X = W / 2 + x; put(X + b.lean(y, X), ground - y + b.lift(X), b.most, 1.2 * clamp(half / 70, 0.7)); }
        }
        dots.forEach((path, i) => { g.fillStyle = HINGES[i]; g.fill(path); });
    }
    function flutter(t, C, show) {              // the flag of the castle
        const [a, b] = t.flag, z = t.size, x = t.x + a * z, y = ground - b * z, long = 15 * z, wave = m => calm.matches ? 0 : Math.sin(time * 4.2 - m * 5) * 1.6 * z * m;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 1; k <= 6; k++) g.lineTo(x + long * k / 6, y + wave(k / 6) + 1.2 * k / 6);
        for (let k = 6; k >= 0; k--) g.lineTo(x + long * k / 6, y + 9 * z + wave(k / 6) + 1.2 * k / 6);
        g.closePath();
        g.globalAlpha = show * 0.85;
        g.fillStyle = tone('cloth', C); g.fill();
        g.lineWidth = 0.8; g.strokeStyle = `rgba(${C.line}, ${C.frame * 0.8})`; g.stroke();
        g.globalAlpha = 1;
    }

    /* === THE CLOCK === */
    let last = 0, awake = 0, seen = true, switched = 0;
    const frame = (now) => {
        awake = requestAnimationFrame(frame);
        const busy = tremors.length || wet || hand.force || drops.length || time - born < 3 || homes.some(b => b.stirred) || far.some(t => t.stirred) || bridge.stirred;
        if (now - last < (tremors.length ? 12 : busy ? 7 : 30)) return; // the wind needs few frames
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time += dt;
        if (Math.abs(goal - tower) > 0.2) { tower += (goal - tower) * Math.min(1, dt * 7); if (Math.abs(goal - tower) <= 0.2) { tower = goal; kept = ''; } span(); }
        if (time > switched) { // someone comes home, someone goes out
            switched = time + 0.35;
            const b = homes[Math.floor(Math.random() * homes.length)], l = b?.lights[Math.floor(Math.random() * b.lights.length)];
            if (l) l.on = Math.random() < l.often;
        }
        for (const b of homes) for (const l of b.lights) l.a = clamp(l.a + (l.on ? dt : -dt) * 0.9);
        move(dt);
        flow(dt);
        speak(dt);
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
        if (e.pointerType === 'mouse') point(e.target.closest?.('a, button, #cat-companion, [role="dialog"]') ? null : x, ground - y);
        if (!v || y < 0 || scrolls || calm.matches) return;
        if (Math.abs(x - W / 2) < shore && y > ground + level - 14) {
            if (!hand.force) { hand.x = x; hand.turn = v < 0 ? Math.PI : 0; } // the first wave goes its way
            hand.to = x; hand.force = Math.max(hand.force, clamp(0.4 + Math.abs(v) / 500));
        }
        for (const b of homes) {
            if (x < b.x - 4 || x > b.x + b.w + 4 || y < ground - b.peak - 4) continue;
            const at = (ground - y) / b.sh, push = b.block ? 0.05 : 0.025, most = b.block ? 90 : 36; // the low ones are stiff
            for (let i = 1; i <= b.n; i++) b.v[i] = clamp(b.v[i] + clamp(v, -1500, 1500) * push * Math.exp(-(((i - at) / 2.2) ** 2)) / (i === b.n ? b.mass : 1), -most, most);
            b.stirred = true;
        }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => point(null));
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
    const again = () => { lay(); if ((calm.matches || !awake) && tower !== goal) { tower = goal; kept = ''; span(); } if (calm.matches || !awake) draw(); };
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
            return { homes: homes.length, stirred: homes.filter(b => b.stirred).length, tremors: tremors.length, river: +high.toFixed(1), hinges, snow: Math.round((roofs ?? []).reduce((a, r) => a + r.h.reduce((p, q) => p + q, 0), 0)), ticks: left, worst: +Math.max(...most).toFixed(1), towers: far.flatMap(t => t.rods ?? []).map(q => +q.most.toFixed(1)), arch: +bridge.most.toFixed(1), bridge: [half, reach, tower].map(Math.round), people: people.length, cat: seat && { storeys: seat.n, roof: Math.round(seat.w), mass: +seat.mass.toFixed(1), at: +seat.s[seat.n].toFixed(2) } };
        },
    };
})();
