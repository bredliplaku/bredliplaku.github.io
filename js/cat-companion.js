/* The cat companion, shared by every website that has it: bredliplaku.com, eriseldagoga.com,
   Stando (attendance) and Syllabase (course pages and exams). This file is the one copy; the
   other websites load it from https://bredliplaku.com/js/cat-companion.js, so a change here
   reaches all of them. What differs from site to site (where it sits, when it shows, what it
   says, which drawing style, whether it is there at all) is set by each site: see "The
   companion" below.

   The cat is the university's mascot, a black-and-white cat (white body, a black cap over the
   ears and one eye, a black saddle and tail, pink nose, yellow-green eyes). It comes in two
   styles, each site picks one:
     • "vector" (the default): smooth shapes, a bold ink line and a thin white edge;
     • "pixel": a hand-placed pixel sprite, drawn at 12 frames a second.

   Both are driven by the same motion. Every frame a pose is worked out: the moves running at
   the time (each a function of its own clock) on top of the resting pose, plus follow-through
   (the head, ears and whiskers on springs). The tail is a chain of twelve joints, each pulled
   toward a bend, so it waves from base to tip, lags behind a jump, whips and settles, and never
   goes below the ground. The eyelids are two curves that meet when the eyes shut. Nothing else
   is animated with CSS (but the butterfly's wings), so the two styles always do the same thing.

   It sits, lies as a loaf or a sphinx, sleeps with its tail wrapped round it, or squeezes into
   a cardboard box, a random one on each visit, and moves between them on its own, in no order:
   any pose may follow any other, each as likely (yawning before it sleeps, stretching when it
   wakes). Awake, it blinks (sometimes twice), glances,
   twitches an ear, flicks its tail, looks around and up, sniffs the air, yawns, licks a paw,
   slow-blinks, tilts its head, bleps and mlems, winks, gives a side-eye, looks
   smug, goes "hmph", flattens its ears, sneezes, shakes its head, meows, wags its tail, hops,
   wiggles and pounces, gets happy, and watches (and chatters at) the butterfly that sometimes
   flutters past. Lying down it kneads, thumps its tail and nods off; asleep it dreams; in the
   box it ducks down and peeks out. Now and then, that is: one of these every 11 to 26 seconds,
   and a new pose every 40 seconds to two minutes. Its eyes follow the pointer when it comes close.
   A press makes it bounce (in the box, duck), once at a time however fast the presses come; a
   sleeping cat wakes with a stretch or a start. Pressed fast (four times in two seconds), it
   gets annoyed: ears back, then its nose in the air, and it ignores presses until a few
   seconds after the fast ones stop.

   At Christmas it wears a Santa hat: while <html data-holiday="christmas"> (js/holidays.js
   sets it from 1 December to 5 January), on every cat, in both styles. The hat's tip flops
   about on a spring of its own, as the ears do. Snow gathers on it then, over a minute or so: on
   the hat, the back, the box, wherever its outline is flat enough (not on the tail). A quick move
   (a hop, a sneeze, a shake, another pose, a press) throws it off, and Holidays.scatter lets it
   fall; breathing, blinking and looking about do not. On Albania's independence day it wears a
   plis, the white felt cap (data-holiday="independence").

   CatMascot draws the cat alone: any element with data-cat-mascot (its value "pixel" for the
   pixel style) is filled when the page loads; CatMascot.mount(el, { style }) fills one later.
   The element sets the width (the drawing keeps a 260:190 shape). prefers-reduced-motion keeps
   it still. Loaded twice, the second copy does nothing. */
window.CatMascot = window.CatMascot || (() => {
    const W = 260, H = 190, TAU = Math.PI * 2;
    let count = 0;

    // The Santa hat, while <html data-holiday="christmas"> (js/holidays.js), or the plis, the white
    // felt cap, on Albania's independence day; cats already drawn put it on (or take it off) when
    // that changes.
    const festive = () => ({ christmas: 'santa', independence: 'plis' })[document.documentElement.dataset.holiday] || '';
    let worn = festive(), santa = worn === 'santa';
    const redraws = new Set();
    new MutationObserver(() => {
        if (festive() === worn) return;
        worn = festive(); santa = worn === 'santa';
        redraws.forEach(fn => fn());
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-holiday'] });

    // ── Small maths ──
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
    const easeIn = t => { t = clamp(t); return t * t; };
    const easeOut = t => { t = clamp(t); return 1 - (1 - t) * (1 - t); };
    const backOut = t => { t = clamp(t); const c = 1.8; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
    // Keyframes [[time, value], ...], eased in and out between each pair.
    function keys(k, t) {
        if (t <= k[0][0]) return k[0][1];
        for (let i = 1; i < k.length; i++) {
            if (t <= k[i][0]) { const [t0, v0] = k[i - 1], [t1, v1] = k[i]; return lerp(v0, v1, smooth((t - t0) / (t1 - t0))); }
        }
        return k[k.length - 1][1];
    }
    // 0 -> 1 over [0, a] and 1 -> 0 over [d - b, d].
    const env = (u, d, a, b) => smooth(u / a) * (1 - smooth((u - (d - b)) / b));
    const r1 = n => Math.round(n * 10) / 10, r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;
    const max = Math.max;

    // ── Moves ──
    // The pose: x (a sway sideways), y (a jump, up is negative), sx/sy (squash), breath (-1..1), headX/headY/headRot
    // (deg), look/lookY (the head turns and the eyes go with it, -1..1), eyeX/eyeY (the eyes
    // alone), lidL/lidR (0 open .. 1 shut), happy (eyes shut in a smile), pupil (size), earL/earR
    // (deg, clockwise), whisk (deg, up), mouth (0 shut .. 1.4 wide open), flat, smirk, tongue,
    // lick, paw (a front paw up to the mouth), kneadL/kneadR (the front paws pressing), blush, dip (into the box), zz (asleep: the time, for the z's) and the tail: tailAmp,
    // tailFreq (Hz), tailCurl, tailQuiver, flick, puff.

    // A jump: a crouch (c s), the push off (0.05 s), t s in the air at most h high, a landing
    // that squashes and wobbles. sq above 0 squashes, below 0 stretches.
    function jump(p, u, { c, t, h, crouch = 0.13, stretch = 0.13, land = 0.19 }) {
        const L = c + 0.05;
        let y = 0, sq = 0;
        if (u < c) {
            const e = smooth(u / c) * crouch;
            sq = e; p.headY += 23 * e; p.earL -= 70 * e; p.earR += 70 * e;
            p.lidL = max(p.lidL, 2.2 * e); p.lidR = max(p.lidR, 2.2 * e); p.tailCurl -= 4 * e;
        } else if (u < L) {
            const e = (u - c) / 0.05, k = crouch * (1 - e);
            sq = lerp(crouch, -stretch, easeIn(e)); y = -3 * e * e;
            p.headY += 23 * k; p.earL -= 70 * k; p.earR += 70 * k;
        } else if (u < L + t) {
            const s = (u - L) / t;
            y = -(3 * (1 - s) + 4 * h * s * (1 - s));
            sq = -stretch * (1 - s) ** 2 - 0.05 * s ** 3;
            p.eyeY -= 0.5 * Math.sin(Math.PI * s);
        } else {
            const k = u - L - t;
            sq = -0.05 * Math.exp(-k / 0.02) + land * Math.exp(-k / 0.15) * Math.sin(Math.PI * k / 0.15);
        }
        p.y += y; p.sy *= 1 - sq; p.sx *= 1 + 0.6 * sq;
    }
    const shut = (p, l, r = l) => { p.lidL = max(p.lidL, l); p.lidR = max(p.lidR, r); };

    const MOVES = {
        blink: {
            dur: 0.27,
            run(p, u) {
                const b = u < 0.075 ? easeIn(u / 0.075) : u < 0.125 ? 1 : 1 - easeOut((u - 0.125) / 0.145);
                shut(p, b); p.headY += 0.6 * b;
            },
        },
        // Eyes shut slowly and open slowly: "I trust you".
        slowblink: {
            dur: 2.4,
            run(p, u) {
                shut(p, keys([[0, 0], [0.55, 1], [1.3, 1], [1.85, 0.25], [2.15, 0.25], [2.4, 0]], u));
                const e = env(u, 2.4, 0.4, 0.5);
                p.headY += 1.2 * e; p.headRot += 2 * e; p.earL -= 3 * e; p.earR += 3 * e; p.blush += 0.6 * e;
            },
        },
        look: {
            dur: 3,
            start(m) { m.later(1.18, 'blink'); },
            run(p, u) {
                const g = keys([[0, 0], [0.32, -1], [1.15, -1], [1.55, 1], [2.45, 1], [2.9, 0]], u);
                p.look += g; p.headRot += 3 * g; p.headX += 1.5 * g; p.earL += 5 * g; p.earR += 5 * g;
            },
        },
        glance: {
            dur: 1.5,
            run(p, u, a) {
                const g = a.dir * keys([[0, 0], [0.22, 0.75], [1.1, 0.75], [1.45, 0]], u);
                p.look += g; p.headRot += 1.5 * g; p.earL += 3 * g; p.earR += 3 * g;
            },
        },
        ear: {
            dur: 0.5,
            run(p, u, a) {
                const k = (a.size || 1) * 17 * keys([[0, 0], [0.05, 1], [0.12, -0.25], [0.2, 0.75], [0.3, -0.12], [0.44, 0]], u);
                if (a.side < 0) p.earL -= k; else p.earR += k;
            },
        },
        flick: { dur: 0.75, run(p, u) { p.flick += keys([[0, 0], [0.1, 1], [0.28, -0.55], [0.48, 0.18], [0.7, 0]], u); } },
        wag: {
            dur: 2.8,
            run(p, u) {
                const e = env(u, 2.8, 0.3, 0.6);
                p.tailAmp = lerp(p.tailAmp, 2.6, e); p.tailFreq = lerp(p.tailFreq, 1.5, e);
                p.earL -= 3 * e; p.earR += 3 * e; p.headRot -= 1.5 * e;
            },
        },
        hop: { dur: 1.3, run(p, u) { jump(p, u, { c: 0.22, t: 0.42, h: 30 }); } },
        // A press: a little bounce.
        bounce: {
            dur: 0.8,
            run(p, u) {
                jump(p, u, { c: 0.09, t: 0.26, h: 10, crouch: 0.08, stretch: 0.09, land: 0.13 });
                const e = env(u, 0.8, 0.1, 0.35); p.earL += 4 * e; p.earR -= 4 * e;
            },
        },
        // Spooked: straight up, eyes wide, the tail puffed out like a bottle brush.
        startle: {
            dur: 1.9,
            start(m) { m.later(0.75, 'blink'); },
            run(p, u) {
                jump(p, u, { c: 0.01, t: 0.3, h: 15, crouch: 0, stretch: 0.15, land: 0.16 });
                const e = env(u, 1.9, 0.04, 0.8);
                p.pupil = Math.min(p.pupil, 1 - 0.45 * e); p.earL += 6 * e; p.earR -= 6 * e; p.whisk += 7 * e;
                p.puff = max(p.puff, keys([[0, 0], [0.06, 1], [1, 1], [1.8, 0]], u));
                p.tailCurl -= 0.7 * e; p.tailAmp *= 1 - 0.7 * e;
            },
        },
        happy: {
            dur: 2.6,
            run(p, u) {
                const h = env(u, 2.6, 0.18, 0.4);
                p.happy = max(p.happy, h); p.blush += h;
                p.headRot += h * (6 + 3 * Math.sin(TAU * u / 1.25)); p.headY -= 0.8 * h;
                p.earL += 3 * h; p.earR -= 3 * h; p.mouth = max(p.mouth, 0.3 * h);
                p.tailQuiver += h; p.tailCurl += 0.7 * h;
            },
        },
        meow: {
            dur: 1.05,
            run(p, u) {
                const e = env(u, 1.05, 0.12, 0.4);
                p.mouth = max(p.mouth, keys([[0, 0], [0.12, 1], [0.42, 0.85], [0.62, 0]], u));
                p.headRot -= 5 * e; p.headY -= 1.5 * e; shut(p, 0.35 * e);
                p.earL -= 5 * e; p.earR += 5 * e; p.whisk += 8 * e;
            },
        },
        yawn: {
            dur: 2.7,
            run(p, u) {
                const e = env(u, 2.7, 0.5, 0.6);
                p.mouth = max(p.mouth, keys([[0, 0], [0.4, 0.35], [0.95, 1.35], [1.7, 1.4], [2.05, 0.05], [2.2, 0]], u));
                shut(p, keys([[0, 0], [0.35, 0.9], [0.6, 1], [1.95, 1], [2.3, 0.35], [2.6, 0]], u));
                const shake = 2 * Math.sin(TAU * 9 * u) * smooth((u - 0.9) / 0.2) * (1 - smooth((u - 1.6) / 0.2));
                p.headRot -= 8 * e; p.headY -= 3 * e; p.earL -= 13 * e + shake; p.earR += 13 * e + shake; p.whisk += 10 * e;
                p.sy *= 1 + 0.03 * e; p.sx *= 1 - 0.012 * e; p.tailCurl += 0.5 * e;
            },
        },
        // On waking: up tall, a big yawn, then a shake of the head.
        stretch: {
            dur: 3.2,
            run(p, u) {
                const e = env(u, 2.7, 0.6, 0.6);
                p.mouth = max(p.mouth, keys([[0, 0], [0.5, 0.4], [1.05, 1.4], [1.8, 1.4], [2.15, 0]], u));
                shut(p, keys([[0, 0.6], [0.4, 1], [2, 1], [2.4, 0.3], [2.7, 0]], u));
                p.sy *= 1 + 0.06 * e; p.sx *= 1 - 0.025 * e; p.headY -= 4 * e; p.headRot -= 6 * e;
                p.earL -= 15 * e; p.earR += 15 * e; p.whisk += 10 * e; p.tailCurl += 0.8 * e;
                const s = env(u - 2.55, 0.6, 0.08, 0.25), w = Math.sin(TAU * 5.5 * (u - 2.55));
                p.headRot += 10 * w * s; p.earL -= 12 * w * s; p.earR -= 12 * w * s;
            },
        },
        tilt: {
            dur: 2.6,
            run(p, u) {
                const e = env(u, 2.6, 0.35, 0.45);
                p.headRot += 13 * e; p.headX += 2 * e; p.earL += 4 * e; p.earR -= 7 * e;
                p.pupil = max(p.pupil, 1 + 0.18 * e); p.eyeY -= 0.2 * e;
            },
        },
        // The tip of the tongue left out, and nothing else.
        blep: {
            dur: 3.2,
            run(p, u) { const e = env(u, 3.2, 0.25, 0.35); p.tongue = max(p.tongue, e); shut(p, 0.18 * e); p.headRot += 3 * e; },
        },
        // Licks a front paw: up to the mouth, three licks, and down.
        groom: {
            dur: 3.6,
            run(p, u) {
                const up = keys([[0, 0], [0.5, 1], [2.9, 1], [3.45, 0]], u);
                const lick = u > 0.7 && u < 2.8 ? max(0, Math.sin(TAU * 1.45 * (u - 0.7))) : 0;
                p.paw = max(p.paw, up + 0.07 * lick);
                p.tongue = max(p.tongue, smooth((u - 0.55) / 0.15) * (1 - smooth((u - 2.75) / 0.15)) * (0.35 + 0.65 * lick));
                shut(p, 0.55 * up);
                p.headRot -= 7 * up; p.headY += 2.5 * up + 1.2 * lick; p.earL -= 4 * up; p.earR += 4 * up;
            },
        },
        // Kneading ("making biscuits"): the front paws press in turn, the eyes shut happily, a purr.
        knead: {
            dur: 4.4,
            run(p, u) {
                const e = env(u, 4.4, 0.4, 0.5), w = TAU * 1.5 * u;
                p.kneadL = max(p.kneadL, e * max(0, Math.sin(w)));
                p.kneadR = max(p.kneadR, e * max(0, Math.sin(w + Math.PI)));
                p.happy = max(p.happy, 0.9 * e); p.blush += 0.7 * e;
                p.headY += (0.7 * Math.sin(2 * w) + 0.25 * Math.sin(TAU * 22 * u)) * e;
                p.earL -= 4 * e; p.earR += 4 * e; p.tailQuiver += 0.5 * e;
            },
        },
        // Ready to pounce: down low, a wiggle, eyes wide, the tail tip twitching; then the leap.
        pounce: {
            dur: 2.8,
            run(p, u) {
                jump(p, u < 1.5 ? 0.2 * Math.min(1, u / 0.45) : u - 1.3, { c: 0.2, t: 0.36, h: 22, crouch: 0.07 });
                const e = env(u, 1.65, 0.3, 0.15);
                p.x += 2.4 * Math.sin(TAU * 3.4 * (u - 0.5)) * smooth((u - 0.5) / 0.15) * (1 - smooth((u - 1.3) / 0.15));
                p.pupil = max(p.pupil, 1 + 0.3 * e); p.earL += 6 * e; p.earR -= 6 * e;
                p.flick += 0.6 * Math.sin(TAU * 2.2 * u) * e;
            },
        },
        // At a bird or the butterfly: the jaw chatters, the eyes go wide.
        chatter: {
            dur: 2.2,
            run(p, u) {
                const e = env(u, 2.2, 0.2, 0.4);
                p.mouth = max(p.mouth, e * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(TAU * 5.5 * u))));
                p.pupil = max(p.pupil, 1 + 0.3 * e); p.earL += 6 * e; p.earR -= 6 * e;
                p.whisk += 4 * Math.sin(TAU * 5.5 * u + 1) * e; p.headY -= 1.5 * e; p.lookY -= 0.4 * e;
                p.tailQuiver += 0.7 * e;
            },
        },
        // Annoyed: ears flat out to the sides, eyes narrow, the tail lashing.
        grumpy: {
            dur: 3,
            run(p, u) {
                const e = env(u, 3, 0.25, 0.5);
                p.earL -= 26 * e; p.earR += 26 * e; shut(p, 0.45 * e); p.flat = max(p.flat, e);
                p.whisk -= 7 * e; p.headY += 1.5 * e; p.headRot -= 3 * e;
                p.flick += 0.45 * Math.sin(TAU * 1.3 * u) * e; p.tailAmp *= 1 + 0.3 * e;
            },
        },
        // Pressed again while annoyed: a huff, ears pinned and a jerk of the head (not the tail).
        huff: {
            dur: 0.5,
            run(p, u) {
                const k = keys([[0, 0], [0.07, 1], [0.5, 0]], u);
                p.earL -= 16 * k; p.earR += 16 * k; p.headY -= 1.6 * k; p.headRot += 2.5 * k;
                p.whisk -= 6 * k; shut(p, 0.3 * k); p.flat = max(p.flat, k);
            },
        },
        // Lying down, a little annoyed: the tail thumps the ground, again and again.
        thump: {
            dur: 2.6,
            run(p, u) {
                let k = 0;
                for (const at of [0.3, 0.9, 1.5, 2.1]) k += keys([[at - 0.15, 0], [at, 1], [at + 0.3, 0]], u);
                const e = env(u, 2.6, 0.2, 0.4);
                p.tailCurl -= 2.2 * k; p.flick -= 0.6 * k;
                shut(p, 0.35 * e); p.earL -= 7 * e; p.earR += 7 * e; p.flat = max(p.flat, e);
            },
        },
        // Something up there: a long look up, then a blink.
        lookup: {
            dur: 2.6,
            start(m) { m.later(2.15, 'blink'); },
            run(p, u) {
                const g = keys([[0, 0], [0.35, 1], [1.9, 1], [2.3, 0]], u);
                p.lookY -= g; p.eyeY -= 0.6 * g; p.headY -= 2.5 * g; p.headRot += 4 * g * Math.sin(TAU * 0.5 * u);
                p.earL += 4 * g; p.earR -= 4 * g; p.pupil = max(p.pupil, 1 + 0.15 * g);
            },
        },
        // Sniffing the air: the head bobs, the whiskers twitch.
        sniff: {
            dur: 1.8,
            run(p, u) {
                const e = env(u, 1.8, 0.2, 0.4), s = Math.sin(TAU * 6 * u);
                p.headY += (-1.5 + 0.8 * s) * e; p.whisk += (5 + 3 * s) * e; p.lookY += 0.3 * e;
                shut(p, 0.3 * e); p.earL += 3 * e; p.earR -= 3 * e;
            },
        },
        // A quick lick of the nose.
        mlem: {
            dur: 1.3,
            run(p, u) {
                p.tongue = max(p.tongue, keys([[0, 0], [0.18, 1], [0.8, 1], [1.05, 0]], u));
                p.lick = max(p.lick, keys([[0, 0], [0.25, 0], [0.48, 1], [0.7, 0.1], [0.85, 0]], u));
                shut(p, 0.4 * env(u, 1.3, 0.15, 0.3));
            },
        },
        wink: {
            dur: 1.4,
            run(p, u) {
                const e = env(u, 1.4, 0.15, 0.35);
                shut(p, keys([[0, 0], [0.1, 1], [0.8, 1], [1, 0]], u), 0.15 * e);
                p.smirk = max(p.smirk, e); p.headRot -= 6 * e;
            },
        },
        sideeye: {
            dur: 3.2,
            run(p, u, a) {
                const e = env(u, 3.2, 0.3, 0.4), d = a.dir || 1;
                shut(p, 0.48 * e); p.eyeX += 0.95 * d * e; p.headRot -= 3 * d * e;
                p.flat = max(p.flat, e); p.earL -= 6 * e; p.earR += 6 * e;
            },
        },
        smug: {
            dur: 3,
            run(p, u) {
                const e = env(u, 3, 0.3, 0.4);
                shut(p, 0.45 * e); p.headRot -= 5 * e; p.headY -= 2 * e; p.smirk = max(p.smirk, e);
                p.earL -= 4 * e; p.earR += 4 * e;
            },
        },
        // Nose in the air, eyes shut; one eye opens a crack to check you are watching.
        hmph: {
            dur: 3.6,
            run(p, u) {
                const e = env(u, 3.6, 0.35, 0.45);
                p.headRot -= 11 * e; p.headX -= 2.5 * e; p.headY -= 3 * e;
                shut(p, e * keys([[0, 1], [1.5, 1], [1.7, 0.5], [2.4, 0.5], [2.6, 1]], u), e);
                p.eyeX += 0.8 * keys([[0, 0], [1.5, 0], [1.7, 1], [2.4, 1], [2.6, 0]], u);
                p.flat = max(p.flat, e); p.earL -= 10 * e; p.earR += 10 * e;
                p.flick += 0.8 * (keys([[0.5, 0], [0.6, 1], [0.75, 0]], u) + keys([[1.1, 0], [1.2, 1], [1.35, 0]], u));
            },
        },
        sneeze: {
            dur: 1.5,
            run(p, u) {
                const up = keys([[0, 0], [0.55, 1], [0.62, 0]], u);
                const snap = keys([[0.55, 0], [0.62, 1], [0.9, 0.3], [1.2, 0]], u);
                p.headRot += -7 * up + 9 * snap; p.headY += -2.5 * up + 5 * snap;
                shut(p, max(0.45 * up, snap));
                p.mouth = max(p.mouth, 0.25 * up + 0.6 * keys([[0.55, 0], [0.6, 1], [0.75, 0]], u));
                p.whisk += 8 * up - 6 * snap; p.earL -= 12 * snap; p.earR += 12 * snap;
                p.sy *= 1 - 0.05 * snap; p.sx *= 1 + 0.03 * snap;
                p.headRot += 3 * Math.sin(TAU * 6 * u) * smooth((u - 0.9) / 0.1) * (1 - smooth((u - 1.25) / 0.2));
            },
        },
        // A shake of the head, ears flapping.
        shake: {
            dur: 0.95,
            run(p, u) {
                const e = env(u, 0.95, 0.08, 0.3), w = Math.sin(TAU * 5.5 * u), v = Math.sin(TAU * 5.5 * u - 0.8);
                p.headRot += 12 * w * e; p.headX += 1.5 * w * e; p.earL -= 16 * v * e; p.earR -= 16 * v * e;
                shut(p, 0.7 * e); p.whisk += 6 * v * e;
            },
        },
        // Nodding off: lids heavy, head sinks, a jerk awake.
        nod: {
            dur: 3.4,
            run(p, u) {
                shut(p, keys([[0, 0], [0.8, 0.55], [1.7, 0.9], [2.1, 1], [2.18, 0], [2.5, 0.15], [3, 0.35], [3.4, 0]], u));
                p.headY += keys([[0, 0], [1.7, 3], [2.1, 6], [2.2, -1.5], [2.5, 0]], u);
                p.headRot += keys([[0, 0], [2.1, 4], [2.2, -1], [2.5, 0]], u);
                const ears = 6 * keys([[0, 0], [2.1, 1], [2.2, 0]], u); p.earL -= ears; p.earR += ears;
            },
        },
        // Asleep: whiskers and an ear twitch, the head bobs, the tail tip moves.
        dream: {
            dur: 1.8,
            run(p, u) {
                const e = env(u, 1.8, 0.2, 0.4);
                p.whisk += 5 * Math.sin(TAU * 7 * u) * e; p.earL -= 6 * max(0, Math.sin(TAU * 2.3 * u)) * e;
                p.headY -= 1.2 * Math.abs(Math.sin(TAU * 1.6 * u)) * e; p.flick += 0.6 * Math.sin(TAU * 1.2 * u) * e;
            },
        },
        // In the box: down out of sight, the eyes over the edge, looking about, and back up.
        duck: {
            dur: 3,
            run(p, u) {
                p.dip = max(p.dip, keys([[0, 0], [0.4, 1], [1.3, 1], [1.65, 0.4], [2.45, 0.4], [2.85, 0]], u));
                p.eyeX += keys([[1.6, 0], [1.8, -0.9], [2.1, -0.9], [2.3, 0.9], [2.5, 0]], u);
            },
        },
        // Watching the butterfly: pupils wide, ears forward, the tail tip twitching.
        watch: {
            dur: 6,
            run(p, u, a) {
                const e = env(u, a.dur || 6, 0.4, 0.6);
                p.pupil = max(p.pupil, 1 + 0.25 * e); p.earL += 4 * e; p.earR -= 4 * e;
                p.tailQuiver += 0.6 * e; p.flick += 0.35 * Math.sin(TAU * 1.7 * u) * e;
            },
        },
        // After a change of pose: a small settle.
        settle: {
            dur: 0.6,
            run(p, u) { const k = keys([[0, 0.06], [0.18, -0.04], [0.36, 0.015], [0.6, 0]], u); p.sy *= 1 - k; p.sx *= 1 + 0.6 * k; },
        },
    };
    // The small moves the cat makes on its own, whatever else it is doing.
    const AUTO = new Set(['blink', 'glance', 'ear', 'flick', 'settle']);

    class Motion {
        constructor() {
            this.t = 0; this.acts = []; this.queue = []; this.views = [];
            this.phase = 0; this.qphase = 0; this.left = 0;
            this.nb = 1.2; this.ne = 3.5; this.ng = 6; this.nf = 4.5;
            this.prevY = 0; this.prevVy = 0; this.prevRot = 0; this.prevRv = 0; this.gaze = [0, 0]; this.gazeTo = [0, 0];
            this.sp = { head: [0, 0], earL: [0, 0], earR: [0, 0], whisk: [0, 0], hat: [0, 0] };
            this.prevX = 0; this.prevDip = 0; this.jolt = 0; // how fast it has just moved (units or degrees a second)
            this.rest = null; this.asleep = false; this.still = false;
            this.pose = this.base(0);
        }
        add(view) { this.views.push(view); }
        play(name, data = {}) {
            const def = MOVES[name]; if (!def) return;
            this.acts = this.acts.filter(a => a.name !== name);
            const a = { name, def, t0: this.t, ...data };
            this.acts.push(a);
            if (def.start) def.start(this, a);
        }
        later(delay, name, data) { this.queue.push({ at: this.t + delay, name, data }); }
        get busy() { return this.acts.some(a => !AUTO.has(a.name)); }
        // The resting pose: breathing, a slow drift of the head, the tail's lazy wave; then the
        // pose's own (asleep: eyes shut, ears relaxed). Still: only what a move adds.
        base(t) {
            const q = this.still ? 0 : 1;
            const p = {
                x: 0, y: 0, sx: 1, sy: 1, breath: q * Math.sin(TAU * t / 3.6),
                headX: 0, headY: 0, headRot: q * (1.4 * Math.sin(TAU * t / 9.1) + 0.6 * Math.sin(TAU * t / 4.3 + 1.3)),
                look: 0, lookY: 0, eyeX: 0, eyeY: 0, lidL: 0, lidR: 0, happy: 0, pupil: 1,
                earL: 0, earR: 0, whisk: q * 1.2 * Math.sin(TAU * t / 3.6 + 0.6),
                mouth: 0, flat: 0, smirk: 0, tongue: 0, lick: 0, paw: 0, kneadL: 0, kneadR: 0, blush: 0, dip: 0, zz: -1, mad: 0, madPop: 0,
                tailAmp: q * (0.8 + 0.35 * Math.sin(TAU * t / 13)), tailFreq: 0.22, tailCurl: q * 0.2 * Math.sin(TAU * t / 7.7),
                tailQuiver: 0, flick: 0, puff: 0,
            };
            if (this.rest) this.rest(p, t, q);
            p.eyeX += this.gaze[0]; p.eyeY += this.gaze[1]; p.headRot += 2.5 * this.gaze[0];
            return p;
        }
        autos(t) {
            if (this.still) return;
            if (t >= this.nb) {
                if (!this.asleep) { this.play('blink'); if (Math.random() < 0.22) this.later(0.32, 'blink'); }
                this.nb = t + 2.2 + Math.random() * 4.3;
            }
            if (t >= this.ne) { this.play('ear', { side: Math.random() < 0.5 ? -1 : 1, size: 0.75 }); this.ne = t + 9 + Math.random() * 14; }
            if (t >= this.ng) { if (!this.asleep && !this.busy) this.play('glance', { dir: Math.random() < 0.5 ? -1 : 1 }); this.ng = t + 12 + Math.random() * 16; }
            if (t >= this.nf) { this.play('flick'); this.nf = t + 9 + Math.random() * 14; }
        }
        step(h) {
            this.t += h; const t = this.t;
            this.queue = this.queue.filter(q => { if (t < q.at) return true; this.play(q.name, q.data); return false; });
            this.autos(t);
            const goal = this.asleep ? [0, 0] : this.gazeTo;
            this.gaze = this.gaze.map((g, i) => g + (goal[i] - g) * Math.min(1, h * 8));
            const p = this.base(t);
            this.acts = this.acts.filter(a => {
                const u = t - a.t0;
                if (u > (a.dur || a.def.dur)) return false;
                a.def.run(p, u, a, this);
                return true;
            });
            this.phase += TAU * p.tailFreq * h; this.qphase += TAU * 8.5 * h;
            p.tailPhase = this.phase; p.quivPhase = this.qphase;
            // Follow-through: a change of speed up or down kicks the head, ears and whiskers.
            const vy = (p.y - this.prevY) / h, dv = vy - this.prevVy;
            const vx = (p.x - this.prevX) / h, down = 56 * (p.dip - this.prevDip) / h;
            this.prevY = p.y; this.prevVy = vy; this.prevX = p.x; this.prevDip = p.dip;
            const spring = (s, w, z, kick) => {
                s[1] += kick + (-(w * w) * s[0] - 2 * z * w * s[1]) * h;
                s[0] += s[1] * h;
                return s[0];
            };
            p.headY += spring(this.sp.head, TAU * 3, 0.32, -dv * 0.32);
            p.earL += spring(this.sp.earL, TAU * 2.6, 0.22, dv * 1.6);
            p.earR += spring(this.sp.earR, TAU * 2.6, 0.22, -dv * 1.6);
            p.whisk += spring(this.sp.whisk, TAU * 4, 0.2, dv * 1.1);
            // The Santa hat's tip (deg, down): it lags behind a jump and swings when the head
            // turns sharply (a shake), then settles.
            const rv = (p.headRot - this.prevRot) / h, dr = rv - this.prevRv;
            this.prevRot = p.headRot; this.prevRv = rv;
            this.jolt = max(this.jolt * Math.exp(-h * 8), Math.abs(vy) + Math.abs(vx) + Math.abs(down), Math.abs(rv));
            p.hat = clamp(spring(this.sp.hat, TAU * 1.6, 0.15, -dv * 2.6 + dr * 0.55), -30, 34);
            this.pose = p;
            for (const v of this.views) v.physics(p);
        }
        // Moves on by dt seconds, in fixed steps of 1/120 s.
        advance(dt) {
            const S = 1 / 120;
            this.left = Math.min(this.left + dt, 0.25);
            while (this.left >= S) { this.step(S); this.left -= S; }
        }
    }

    // ── The tail: a chain of joints from the base ──
    function catmull(p0, p1, p2, p3, t) {
        const t2 = t * t, t3 = t2 * t;
        return [0, 1].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
    }
    // m points spread evenly along a smooth curve through pts.
    function resample(pts, m) {
        const d = [];
        for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
            for (let k = 0; k < 16; k++) d.push(catmull(p0, p1, p2, p3, k / 16));
        }
        d.push(pts[pts.length - 1]);
        const acc = [0];
        for (let i = 1; i < d.length; i++) acc.push(acc[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]));
        const total = acc[acc.length - 1], out = [];
        let i = 1;
        for (let j = 0; j < m; j++) {
            const at = total * j / (m - 1);
            while (i < d.length - 1 && acc[i] < at) i++;
            const f = (at - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1);
            out.push([lerp(d[i - 1][0], d[i][0], f), lerp(d[i - 1][1], d[i][1], f)]);
        }
        return out;
    }
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    // How far each joint bends from rest (radians) in pose p: a wave running from base to tip,
    // a curl near the tip, a flick and a quiver.
    function tailBends(p, out) {
        const n = out.length;
        for (let j = 0; j < n; j++) {
            const s = (j + 0.5) / n;
            out[j] = p.tailAmp * 0.075 * s * Math.sin(p.tailPhase - 2.6 * s)
                + p.tailCurl * 0.13 * smooth((s - 0.45) / 0.55)
                + p.flick * 0.32 * smooth((s - 0.55) / 0.45)
                + p.tailQuiver * 0.045 * smooth((s - 0.5) / 0.5) * Math.sin(p.quivPhase - 4 * s);
        }
        return out;
    }
    class Chain {
        // pts: the centre line at rest, from the base; n joints; k0/k1: how firmly the first and
        // last joint hold their bend (each 1/120 s); half(s): half the tail's width at s (0..1),
        // which keeps it on the ground: no node goes lower than floor - half.
        constructor(pts, n = 12, k0 = 0.75, k1 = 0.35, half = () => 0) {
            const R = resample(pts, n + 1);
            this.n = n; this.L = []; this.rel = []; this.floor = Infinity;
            let prev = 0;
            for (let j = 0; j < n; j++) {
                const a = Math.atan2(R[j + 1][1] - R[j][1], R[j + 1][0] - R[j][0]);
                this.L.push(Math.hypot(R[j + 1][0] - R[j][0], R[j + 1][1] - R[j][1]));
                this.rel.push(j ? wrap(a - prev) : a);
                prev = a;
            }
            this.P = R.map(p => p.slice()); this.O = R.map(p => p.slice());
            this.k = Array.from({ length: n }, (_, j) => lerp(k0, k1, j / (n - 1)));
            this.half = Array.from({ length: n + 1 }, (_, i) => half(i / n));
            this.bend = new Float64Array(n);
        }
        step(rx, ry, damp = 0.9) {
            const { P, O, L, rel, k, bend, n, half, floor } = this;
            for (let i = 1; i <= n; i++) {
                const vx = (P[i][0] - O[i][0]) * damp, vy = (P[i][1] - O[i][1]) * damp;
                O[i][0] = P[i][0]; O[i][1] = P[i][1];
                P[i][0] += vx; P[i][1] += vy;
            }
            P[0][0] = rx; P[0][1] = ry;
            let a = 0;
            for (let j = 0; j < n; j++) {
                const ta = (j ? a : 0) + rel[j] + bend[j], q = P[j + 1], o = P[j];
                q[0] += (o[0] + L[j] * Math.cos(ta) - q[0]) * k[j];
                q[1] += (o[1] + L[j] * Math.sin(ta) - q[1]) * k[j];
                let dx = q[0] - o[0], dy = q[1] - o[1];
                const dd = Math.hypot(dx, dy) || 1;
                q[0] = o[0] + dx * L[j] / dd; q[1] = o[1] + dy * L[j] / dd;
                const low = floor - half[j + 1];
                if (q[1] > low) { // on the ground: slide along it
                    q[1] = low; dy = low - o[1];
                    const fx = Math.sqrt(max(0, L[j] * L[j] - dy * dy));
                    q[0] = o[0] + (q[0] >= o[0] ? fx : -fx);
                }
                a = Math.atan2(q[1] - o[1], q[0] - o[0]);
            }
        }
    }

    // ── Drawing helpers ──
    // A smooth path through points (Catmull-Rom as cubic Béziers), without its first M.
    function through(points) {
        let d = '';
        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
            d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
        }
        return d;
    }
    // A band along pts, w0 wide at the start and w1 at the end, round at both ends.
    function ribbon(pts, w0, w1) {
        const n = pts.length, L = [], R = [];
        pts.forEach((p, i) => {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
            let tx = b[0] - a[0], ty = b[1] - a[1];
            const len = Math.hypot(tx, ty) || 1;
            tx /= len; ty /= len;
            const w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
            L.push([p[0] - ty * w, p[1] + tx * w]);
            R.push([p[0] + ty * w, p[1] - tx * w]);
        });
        const tip = r1(w1 / 2), base = r1(w0 / 2);
        return `M${r1(L[0][0])} ${r1(L[0][1])}${through(L)} A${tip} ${tip} 0 0 0 ${r1(R[n - 1][0])} ${r1(R[n - 1][1])}${through(R.reverse())} A${base} ${base} 0 0 0 ${r1(L[0][0])} ${r1(L[0][1])} Z`;
    }
    const mirror = d => d.replace(/(-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/g, (m, x, s, y) => `${r1(-parseFloat(x))}${s}${y}`);
    const ellipse = (cx, cy, rx, ry) => `M${r1(cx - rx)} ${cy} A${rx} ${ry} 0 1 0 ${r1(cx + rx)} ${cy} A${rx} ${ry} 0 1 0 ${r1(cx - rx)} ${cy} Z`;
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; };
    const frac = x => x - Math.floor(x);

    // ── The vector cat ──
    // Built once as SVG, then moved every frame from the pose. Outlines are strokes under each
    // shape's fill, and a thin white edge runs round the outside (a second pass of the same
    // shapes, drawn first and wider), so it shows on dark pages too. No filters: soft shading is
    // radial gradients, so nothing blurs while it moves.
    const INK = '#25252d', LINE = 1.9, EDGE = 2.2, FLOOR = 180.5;
    const HEAD = 'M0 -34 C23 -34 38 -22 40.5 -5 Q43.5 -2.5 45.5 2 Q42.5 4 41.5 6 Q44.5 9 44.5 13.5 Q40 14.5 36.5 17 '
        + 'C30 27.5 15.5 32.5 0 32.5 C-15.5 32.5 -30 27.5 -36.5 17 Q-40 14.5 -44.5 13.5 Q-44.5 9 -41.5 6 '
        + 'Q-42.5 4 -45.5 2 Q-43.5 -2.5 -40.5 -5 C-38 -22 -23 -34 0 -34 Z';
    const CAP = 'M-56 -58 H56 V12 C43 17.5 30 16.5 21.5 12 C13 7.5 8.5 -1.5 6 -12.5 C4 -19.5 2 -27 0 -32 '
        + 'C-2 -27 -4 -19.5 -6.3 -14.5 C-9.5 -8.5 -16.5 -10 -24.5 -11.5 C-32.5 -13 -41 -9.5 -56 -6 Z';
    const EAR_L = 'M-35 -13 C-40 -30 -37.5 -45 -32.5 -51.5 Q-30.5 -53.5 -28.5 -52 C-20.5 -47 -13 -39.5 -8 -30 Z';
    const EAR_L_IN = 'M-30 -21 C-32.5 -31.5 -31.5 -41 -29 -46 C-23.5 -42 -18.5 -36 -15 -30 Z';
    const EAR_FUR = 'M-27.5 -23 q-0.5 -5 2.5 -9 M-24 -24.5 q0 -5 4 -8 M-20.5 -26.5 q0.5 -3.5 3.5 -5.5';
    const EYE = { rx: 10.2, ry: 10.8, cy: -1, at: { l: -15.5, r: 15.5 } };
    // Sitting
    const BODY = 'M128 83 C102 83 88 103 86.5 129 C85 151 89 170 99 177.5 L157 177.5 C167 170 171 151 169.5 129 C168 103 154 83 128 83 Z';
    const HAUNCH_L = 'M76 160 C76 145.5 85.5 139.5 96 139.5 C108 139.5 114.5 150 114.5 162 C114.5 172.5 106 178.5 95 178.5 C83.5 178.5 76 172.5 76 160 Z';
    const HAUNCH_R = 'M180 160 C180 145.5 170.5 139.5 160 139.5 C148 139.5 141.5 150 141.5 162 C141.5 172.5 150 178.5 161 178.5 C172.5 178.5 180 172.5 180 160 Z';
    const PAW_AT = [[117, 173], [139, 173]];
    // Lying down (a loaf; with the front paws out, a sphinx)
    const LOAF = 'M128 107 C161 107 185 126 187 150 C188.5 167 181 178.5 167 179.5 L89 179.5 C75 178.5 67.5 167 69 150 C71 126 95 107 128 107 Z';
    const SPHINX_AT = [[106, 174], [150, 174]];
    // The cardboard box
    const BOX = 'M84 132 L172 132 L174.5 180 L81.5 180 Z';
    const BOX_IN = 'M84 132 L172 132 L164 121 L92 121 Z';
    const FLAP_L = 'M84 132 L92 121 L73 106 L62 118 Z', FLAP_R = 'M172 132 L164 121 L183 106 L194 118 Z';
    const RIM_AT = [[112, 132], [144, 132]];
    // Each pose: where the head sits (and its tilt), the tail's centre line at rest, from the
    // base, and whether the tail is behind the cat, in front of it, or over the box's edge.
    const V_FORMS = {
        sit: { neck: [128, 63], rot: 0, slot: 'back', tail: [[158, 168], [178, 172], [198, 166], [206, 148], [202, 128], [196, 113], [198, 100]] },
        loaf: { neck: [128, 129], rot: 0, slot: 'back', tail: [[178, 169], [194, 172], [207, 167], [214, 155], [213, 142], [208, 133]] },
        sphinx: { neck: [128, 125], rot: 0, slot: 'back', tail: [[178, 169], [194, 172], [207, 167], [214, 155], [213, 142], [208, 133]] },
        sleep: { neck: [124, 137], rot: -8, slot: 'over', tail: [[181, 152], [185, 163], [174, 170], [152, 170], [130, 168.5], [110, 167], [96, 161], [91, 151]] },
        box: { neck: [128, 108], rot: 0, slot: 'over', fixed: true, tail: [[166, 131], [178, 126], [188, 130], [192, 143], [190, 156], [185, 166]] },
    };
    const FEET = [128, 178];

    const fur = (d, width = 1.2, colour = '#cdd0de') => `<path d="${d}" stroke="${colour}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const stops = s => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
    const ZED = 'M-3.2 -3.2 H3.2 L-3.2 3.2 H3.2';
    // The anger mark: four bent strokes, their corners towards the middle.
    const MAD = 'M-2 -8.5 Q-2 -2 -8.5 -2 M2 -8.5 Q2 -2 8.5 -2 M-2 8.5 Q-2 2 -8.5 2 M2 8.5 Q2 2 8.5 2';
    // The Santa hat, in its own frame (0 0: the middle of the brim, which sits on the top of the
    // head, tilted). The cone leans right and its tip flops over; f (deg, down) turns the tip and
    // the pompom on it about the bend, the part near the peak half as much.
    const HAT_AT = 'translate(0 -30.5) rotate(7)';
    const BRIM = 'M-21 1.5 C-21.5 -4 -12 -6.5 0 -6.5 C12 -6.5 21.5 -4 21 1.5 C20.5 6 11 5.5 0 5.5 C-11 5.5 -20.5 6 -21 1.5 Z';
    const BRIM_FUR = 'M-16 -1.6 q1.5 -1.5 3 0 M-7 -3 q1.5 -1.5 3 0 M3 -3 q1.5 -1.5 3 0 M12 -1.8 q1.5 -1.5 3 0 M-11.5 2.6 q1.4 1.3 2.8 0 M-1 3 q1.4 1.3 2.8 0 M9 2.6 q1.4 1.3 2.8 0';
    // The plis, in the same frame: a plain dome of felt.
    const PLIS = 'M-19 2.5 C-21.5 -10 -13 -22 0 -22 C13 -22 21.5 -10 19 2.5 C12 6 -12 6 -19 2.5 Z';
    function hatCone(f) {
        const a = f * Math.PI / 180, B = [9, -38];
        const turn = (x, y, k = 1) => {
            const c = Math.cos(a * k), s = Math.sin(a * k), dx = x - B[0], dy = y - B[1];
            return [B[0] + dx * c - dy * s, B[1] + dx * s + dy * c];
        };
        const P = q => `${r1(q[0])} ${r1(q[1])}`;
        const tip = turn(20, -30);
        const d = `M-17 -1 C-15.5 -18 -9 -37 1 -43 C${P(turn(7, -47, 0.5))} ${P(turn(18, -44))} ${P(turn(22.8, -33.5))}`
            + ` L${P(turn(17.5, -27.8))} C${P(turn(15, -33))} 11 -34 9 -26 C12 -16 15.5 -7 17 -1 Z`;
        return { d, tip };
    }
    // Snow on the vector cat. The top of a drawing made of paths, tried from above every 2 units and
    // cut into the stretches where it is not too steep for snow: [[x, y], ...] each.
    let ruler = null;
    function ledges(paths, [x0, x1], [y0, y1], but = () => false) {
        ruler ||= document.createElement('canvas').getContext('2d');
        const runs = [];
        let run = null;
        for (let x = x0; x <= x1; x += 2) {
            let y = y0;
            while (y <= y1 && !paths.some(p => ruler.isPointInPath(p, x, y))) y += 1;
            if (y > y1 || but(x)) { run = null; continue; }
            if (!run || Math.abs(y - LINE - run[run.length - 1][1]) > 2) runs.push(run = []);
            run.push([x, y - LINE]);
        }
        return runs.filter(r => r.length > 5);
    }
    // The snow lying on them, deep units in the middle and less at the ends.
    function snowOn(runs, deep) {
        if (deep < 0.3) return '';
        return runs.map(r => {
            const n = r.length - 1, top = r.map(([x, y], i) => `${r1(x)} ${r1(y - deep * Math.sin(Math.PI / 2 * Math.min(1, (min(i, n - i) + 0.6) * 0.26)) * (0.8 + 0.2 * Math.sin(x * 0.55) + 0.12 * Math.sin(x * 1.3)))}`);
            return `M${r1(r[0][0] - 1.5)} ${r1(r[0][1] + 0.6)} L${top.join(' L')} L${r1(r[n][0] + 1.5)} ${r1(r[n][1] + 0.6)} L${r.slice().reverse().map(([x, y]) => `${r1(x)} ${r1(y + 1)}`).join(' L')} Z`;
        }).join(' ');
    }
    const BUTTERFLY = `<g class="cm-wing cm-wing-l"><path d="M0 -1 C-5 -11 -16 -12 -15 -3 C-14 3 -6 3 0 -1 Z" fill="#ffd166" stroke="#d9912b" stroke-width="0.9"/>
        <path d="M0 0.5 C-5 4 -11 9 -8 12 C-5 14 -1 8 0 0.5 Z" fill="#ffad5c" stroke="#d9912b" stroke-width="0.9"/><circle cx="-9" cy="-4" r="1.6" fill="#fff6dc"/></g>
      <g class="cm-wing cm-wing-r"><path d="M0 -1 C5 -11 16 -12 15 -3 C14 3 6 3 0 -1 Z" fill="#ffd166" stroke="#d9912b" stroke-width="0.9"/>
        <path d="M0 0.5 C5 4 11 9 8 12 C5 14 1 8 0 0.5 Z" fill="#ffad5c" stroke="#d9912b" stroke-width="0.9"/><circle cx="9" cy="-4" r="1.6" fill="#fff6dc"/></g>
      <ellipse rx="1.3" ry="5.4" fill="#3b2f2f"/>
      <path d="M-0.6 -5 q-2 -4 -4 -5 M0.6 -5 q2 -4 4 -5" stroke="#3b2f2f" stroke-width="0.8" fill="none" stroke-linecap="round"/>`;

    function vecSvg(id) {
        const U = n => `url(#${id}-${n})`;
        const F = { white: U('white'), face: U('face'), black: U('black'), ear: U('ear'), iris: U('iris'), nose: U('nose') };
        const defs = `
      <radialGradient id="${id}-black" cx="0.4" cy="0.3" r="0.85">${stops([['0', '#3b3c46'], ['0.5', '#27282f'], ['1', '#1b1c21']])}</radialGradient>
      <radialGradient id="${id}-white" cx="0.45" cy="0.35" r="0.75">${stops([['0', '#ffffff'], ['0.65', '#f7f7fb'], ['1', '#e3e5ee']])}</radialGradient>
      <radialGradient id="${id}-face" cx="0.5" cy="0.55" r="0.65">${stops([['0', '#ffffff'], ['0.75', '#f8f8fb'], ['1', '#e6e8f0']])}</radialGradient>
      <linearGradient id="${id}-ear" x1="0" y1="1" x2="0" y2="0">${stops([['0', '#e98aa0'], ['1', '#f7bccb']])}</linearGradient>
      <linearGradient id="${id}-nose" x1="0" y1="0" x2="0" y2="1">${stops([['0', '#f6a7b8'], ['1', '#e57f97']])}</linearGradient>
      <radialGradient id="${id}-iris" cx="0.5" cy="0.6" r="0.62">${stops([['0', '#f6f9b0'], ['0.5', '#d0dd55'], ['0.85', '#9db12f'], ['1', '#76891f']])}</radialGradient>
      <radialGradient id="${id}-glow">${stops([['0', '#f5a3b6', 0.9], ['0.45', '#f5a3b6', 0.75], ['1', '#f5a3b6', 0]])}</radialGradient>
      <radialGradient id="${id}-shine">${stops([['0', '#5a5d6b', 0.45], ['0.5', '#5a5d6b', 0.36], ['1', '#5a5d6b', 0]])}</radialGradient>
      <radialGradient id="${id}-shade">${stops([['0', '#d9dbe8'], ['0.5', '#d9dbe8', 0.85], ['1', '#d9dbe8', 0]])}</radialGradient>
      <radialGradient id="${id}-chin">${stops([['0', '#dcdeea', 0.8], ['0.55', '#dcdeea', 0.65], ['1', '#dcdeea', 0]])}</radialGradient>
      <radialGradient id="${id}-ground">${stops([['0', '#000000', 0.13], ['0.55', '#000000', 0.09], ['1', '#000000', 0]])}</radialGradient>
      <linearGradient id="${id}-box" x1="0" y1="0" x2="0" y2="1">${stops([['0', '#e2ae6d'], ['1', '#c78c4c']])}</linearGradient>
      <linearGradient id="${id}-flap" x1="0" y1="0" x2="0" y2="1">${stops([['0', '#efc68f'], ['1', '#dba76a']])}</linearGradient>
      <linearGradient id="${id}-inside" x1="0" y1="0" x2="0" y2="1">${stops([['0', '#4f3219'], ['1', '#7a522d']])}</linearGradient>
      <linearGradient id="${id}-hat" x1="0" y1="0" x2="1" y2="0.4">${stops([['0', '#f0555c'], ['0.5', '#d72b38'], ['1', '#a61b28']])}</linearGradient>
      <radialGradient id="${id}-fluff" cx="0.45" cy="0.35" r="0.8">${stops([['0', '#ffffff'], ['0.7', '#f5f6fa'], ['1', '#dcdfe8']])}</radialGradient>
      <clipPath id="${id}-headclip"><path d="${HEAD}"/></clipPath>
      <clipPath id="${id}-body"><path d="${BODY}"/></clipPath>
      <clipPath id="${id}-haunch"><path d="${HAUNCH_R}"/></clipPath>
      <clipPath id="${id}-loaf"><path d="${LOAF}"/></clipPath>
      <clipPath id="${id}-eye-l"><path data-r="eyeclip-l"/></clipPath>
      <clipPath id="${id}-eye-r"><path data-r="eyeclip-r"/></clipPath>
      <clipPath id="${id}-mouth"><path data-r="mouthclip"/></clipPath>
      <clipPath id="${id}-above"><rect x="-200" y="-300" width="660" height="481"/></clipPath>`;

        const eye = side => {
            const cx = EYE.at[side];
            return `<g clip-path="url(#${id}-eye-${side})">
          <ellipse cx="${cx}" cy="${EYE.cy}" rx="${EYE.rx}" ry="${EYE.ry}" fill="${F.iris}"/>
          <ellipse cx="${cx}" cy="${EYE.cy}" rx="8.6" ry="9.2" fill="none" stroke="#7f8f22" stroke-width="1" opacity="0.4"/>
          <g data-r="pupil" data-cx="${cx}"><ellipse cx="${cx}" cy="0.2" rx="5.8" ry="7.5" fill="#121216"/></g>
          <g data-r="glint"><circle cx="${r1(cx - 2.9)}" cy="-4.2" r="3.4" fill="#ffffff"/><circle cx="${r1(cx + 3)}" cy="3.8" r="1.5" fill="#ffffff" opacity="0.9"/></g>
          <path d="M${r1(cx - 7)} 5.2 Q${cx} 10.6 ${r1(cx + 7)} 5.2" stroke="#ffffff" stroke-width="1.2" fill="none" opacity="0.35" stroke-linecap="round"/>
        </g>
        <path data-r="low-${side}" fill="none" stroke="#18181d" stroke-width="1.6" stroke-linecap="round"/>
        <path data-r="lid-${side}" fill="none" stroke="#18181d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
        };
        const face = `<g data-r="face">
        <ellipse data-r="blush" cx="-26.5" cy="15.5" rx="8.6" ry="5.6" fill="url(#${id}-glow)" opacity="0.55"/>
        <ellipse data-r="blush" cx="27" cy="19.5" rx="7.9" ry="5" fill="url(#${id}-glow)" opacity="0.55"/>
        ${eye('l')}${eye('r')}
        <g data-r="whl">${fur('M-9 12.5 C-20 9.5 -30 8.5 -40 8 M-9 15 C-20 14.5 -30 15 -41 16.5 M-8.5 17.5 C-18 19.5 -27 22 -37 25.5', 0.95, '#b3b6c2')}</g>
        <g data-r="whr">${fur('M9 12.5 C20 9.5 30 8.5 40 8 M9 15 C20 14.5 30 15 41 16.5 M8.5 17.5 C18 19.5 27 22 37 25.5', 0.95, '#c3c6d2')}</g>
        <ellipse cx="-4.6" cy="15.2" rx="5.4" ry="3.8" fill="#ffffff"/><ellipse cx="4.6" cy="15.2" rx="5.4" ry="3.8" fill="#ffffff"/>
        <g fill="#b9bcc8"><circle cx="-6.5" cy="14.2" r="0.6"/><circle cx="-4" cy="16.2" r="0.6"/><circle cx="-7.2" cy="16.8" r="0.6"/><circle cx="6.5" cy="14.2" r="0.6"/><circle cx="4" cy="16.2" r="0.6"/><circle cx="7.2" cy="16.8" r="0.6"/></g>
        <path data-r="mouth-in" fill="#8a3550"/>
        <g clip-path="url(#${id}-mouth)"><ellipse data-r="tongue" cx="0" fill="#f19bb0"/></g>
        <path data-r="blep" d="M-2.9 17.2 C-3.1 21.6 -1.6 22.6 0 22.6 C1.6 22.6 3.1 21.6 2.9 17.2 Z" fill="#f19bb0" stroke="#c9687f" stroke-width="0.8" opacity="0"/>
        <path data-r="mouth" stroke="#3a2f35" stroke-width="1.45" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M-4.2 9.4 Q0 7.8 4.2 9.4 Q3 13.6 0 14.8 Q-3 13.6 -4.2 9.4 Z" fill="${F.nose}" stroke="#bf6478" stroke-width="0.7"/>
        <ellipse cx="-1.4" cy="9.9" rx="1.3" ry="0.65" fill="#ffffff" opacity="0.75"/>
        <path data-r="lick" d="M-0.6 17 C-4.6 16.2 -6 11.6 -3.6 10.2 C-1.4 9 0.8 11.4 1 15.6 Z" fill="#f19bb0" stroke="#c9687f" stroke-width="0.8" opacity="0"/>
      </g>`;

        const saddle = `<path d="M139 86 C153 93 159 110 158.5 128 C158 141 163 151 176 154 V78 Z" fill="${F.black}"/>
        <path d="M117 84 C108 92 103 102 102 111 C100 118 92 120 82 117 V80 Z" fill="${F.black}"/>`;
        const bodyShade = `<ellipse cx="128" cy="98" rx="33" ry="13" fill="url(#${id}-shade)"/><ellipse cx="128" cy="176" rx="40" ry="12" fill="url(#${id}-shade)" opacity="0.8"/>`;
        const toes = ([cx, cy], up = false) => up
            ? `M${cx - 3.4} ${cy - 5.6} L${cx - 3.6} ${cy - 2.2} M${cx + 3.4} ${cy - 5.6} L${cx + 3.6} ${cy - 2.2}`
            : `M${cx - 3.2} ${cy + 6} L${cx - 3.4} ${cy + 2.4} M${cx + 3.2} ${cy + 6} L${cx + 3.4} ${cy + 2.4}`;

        // The whole cat in one pass: 'main' (outlines and fills) or 'edge' (the white border
        // round the outside). Both have the same moving parts, so the border moves with them.
        function cat(pass) {
            const main = pass === 'main';
            const colour = main ? INK : '#ffffff', width = r1(2 * (LINE + (main ? 0 : EDGE)));
            const lines = paths => paths.map(d => `<path d="${d}" fill="${colour}" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>`).join('');
            const part = (paths, inner) => main ? lines(paths) + inner : lines(paths);
            const only = s => main ? s : '';
            const tail = slot => `<g data-r="tail-${slot}"><path data-r="tail" fill="${colour}" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>${only(`<path data-r="tail" fill="${F.black}"/>`)}</g>`;
            const ear = side => {
                const m = side === 'l' ? (d => d) : mirror;
                return `<g data-r="ear-${side}">${part([m(EAR_L)], `<path d="${m(EAR_L)}" fill="${F.black}"/><path d="${m(EAR_L_IN)}" fill="${F.ear}"/>`)}${only(fur(m(EAR_FUR), 1.1, '#ffffff'))}</g>`;
            };
            const paws = (at, rx, ry, up) => part(at.map(([cx, cy]) => ellipse(cx, cy, rx, ry)),
                at.map(([cx, cy]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${F.white}"/>`).join(''))
                + only(fur(at.map(a => toes(a, up)).join(' '), 1.1, '#b9bcc8'));
            // A paw on the ground in front of the body: its line runs round the bottom only, so it
            // sits into the body above it.
            const restPaw = (key, [cx, cy], rx, ry, a) => {
                const x0 = r1(cx + rx * Math.cos(a)), x1 = r1(cx - rx * Math.cos(a)), y = r1(cy + ry * Math.sin(a));
                return `<g data-r="${key}"><path d="M${x0} ${y} A${rx} ${ry} 0 0 1 ${x1} ${y}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`
                    + only(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${F.white}"/>${fur(toes([cx, cy]), 1.1, '#b9bcc8')}`) + '</g>';
            };
            const sit = `<g data-f="sit">${part([HAUNCH_L, HAUNCH_R, BODY],
                `<path d="${HAUNCH_L}" fill="${F.white}"/><path d="${HAUNCH_R}" fill="${F.white}"/>
          <g clip-path="url(#${id}-haunch)"><path d="M136 128 V151 C150 158 168 161 184 168 V128 Z" fill="${F.black}"/></g>
          <path d="${BODY}" fill="${F.white}"/><g clip-path="url(#${id}-body)">${bodyShade}${saddle}</g>`)
                + only(`${fur('M152 98 q4 6 3 14 M156 118 q3 6 2 12', 1.2, '#5a5d6b')}
          <path d="M101 148 C99 158 99 167 101.5 175.5 M155 148 C157 158 157 167 154.5 175.5" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.4"/>
          ${fur('M128 152 C127.6 161 127.8 169 128 178.5', 1.3, '#c9ccd9')}`)}
          ${restPaw('paw-l', PAW_AT[0], 9.6, 6.6, 0.55)}${restPaw('paw-r', PAW_AT[1], 9.6, 6.6, 0.55)}</g>`;
            const loaf = `<g data-f="loaf sphinx sleep">${part([LOAF], `<path d="${LOAF}" fill="${F.white}"/><g clip-path="url(#${id}-loaf)">
          <path d="M146 103 C162 113 172 129 174 147 C176 163 183 171 198 172 V98 Z" fill="${F.black}"/>
          <path d="M108 106 C99 116 88 124 64 127 V98 Z" fill="${F.black}"/>
          <ellipse cx="128" cy="179" rx="50" ry="11" fill="url(#${id}-shade)" opacity="0.8"/></g>`)}
          ${only(fur('M179 133 q4 6 4 13', 1.2, '#5a5d6b'))}</g>
          <g data-f="sphinx">${restPaw('sph-l', SPHINX_AT[0], 11.5, 7, 0.2)}${restPaw('sph-r', SPHINX_AT[1], 11.5, 7, 0.2)}</g>`;
            const boxBack = `<g data-f="box">${part([FLAP_L, FLAP_R, BOX_IN], `<path d="${FLAP_L}" fill="${U('flap')}"/><path d="${FLAP_R}" fill="${U('flap')}"/><path d="${BOX_IN}" fill="${U('inside')}"/>`)}</g>`;
            const boxFront = `<g data-f="box">${part([BOX], `<path d="${BOX}" fill="${U('box')}"/><path d="M120 132 H136 V151 H120 Z" fill="#efcf9c" opacity="0.85"/>
          <path d="M86 134 H170" stroke="#f1cf98" stroke-width="2" stroke-linecap="round"/><path d="M95 165 q8 3 16 0 M146 160 q6 2 12 -1" stroke="#a8743c" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.7"/>`)}
          <g data-r="rimpaws">${paws(RIM_AT, 9.6, 6.2, true)}</g></g>`;
            const head = part([HEAD], `<path d="${HEAD}" fill="${F.face}"/><g clip-path="url(#${id}-headclip)">
          <ellipse cx="0" cy="30" rx="36" ry="13" fill="url(#${id}-chin)"/>
          <g data-r="cap"><path d="${CAP}" fill="${F.black}"/><ellipse cx="-30" cy="-26" rx="22" ry="14" fill="url(#${id}-shine)"/></g></g>`)
                + only(`${fur('M-42 8.5 q4 1 6.5 -1.2 M-43.5 2.5 q4 0 6.5 -2.2 M-39 14.5 q3 1 5.5 -1 M-30 22 q3 0 5 -2', 1.2)}${fur('M36 14.5 q3 1 5.5 -1 M30 22 q3 0 5 -2', 1.2, '#5a5d6b')}${face}`);
            const arm = only(`<g data-r="jump"><g data-r="arm" opacity="0"><path data-r="arm-line" fill="${INK}" stroke="${INK}" stroke-width="${2 * LINE}" stroke-linejoin="round"/>
          <path data-r="arm-fill" fill="${F.white}"/><path data-r="arm-toes" stroke="#b9bcc8" stroke-width="1.1" fill="none" stroke-linecap="round"/></g></g>`);
            // The Santa hat (at Christmas): the cone, the pompom on its tip, the brim over its foot.
            const hat = `<g data-r="hat" display="none" transform="${HAT_AT}">
          <path data-r="hat-cone" fill="${colour}" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>${only(`<path data-r="hat-cone" fill="${U('hat')}"/>`)}
          <g data-r="hat-pom"><circle r="5.4" fill="${colour}" stroke="${colour}" stroke-width="${width}"/>${only(`<circle r="5.4" fill="${U('fluff')}"/>${fur('M-3 -1.2 q1.2 -1.2 2.4 0 M0.4 1.8 q1.2 1.1 2.4 0', 0.9, '#c9ccd8')}`)}</g>
          ${part([BRIM], `<path d="${BRIM}" fill="${U('fluff')}"/>${fur(BRIM_FUR, 0.95, '#cdd0dc')}`)}</g>`;
            const plis = `<g data-r="plis" display="none" transform="${HAT_AT}">${part([PLIS], `<path d="${PLIS}" fill="${U('fluff')}"/><path d="M-15 -1.5 Q0 2.5 15 -1.5 M8 -17.5 Q14.5 -11 15.5 -3" stroke="#c9ccd8" stroke-width="1.1" fill="none" stroke-linecap="round"/>`)}</g>`;
            const snow = where => only(`<path data-r="snow-${where}" fill="#f6f9fe" stroke="#a3bcdc" stroke-width="1.3" stroke-linejoin="round"/>`);
            return `<g>${tail('back')}${boxBack}<g data-r="jump"><g data-r="breathe">${sit}${loaf}${snow('body')}</g></g>${tail('front')}
        <g clip-path="url(#${id}-above)"><g data-r="head">${ear('l')}${ear('r')}${head}${hat}${plis}${snow('head')}</g></g>${boxFront}${snow('box')}${tail('over')}${arm}</g>`;
        }

        return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>${defs}</defs>
      <ellipse data-r="ground" cx="130" cy="180" rx="64" ry="10" fill="url(#${id}-ground)"/>
      ${cat('edge')}${cat('main')}
      <g data-r="zz" stroke="#8b90a3" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round">${[0, 1, 2].map(() => `<path d="${ZED}" opacity="0"/>`).join('')}</g>
      <g data-r="mad" opacity="0" fill="none" stroke-linecap="round">${['#ffffff', '#e5484d'].map((c, i) => `<path d="${MAD}" stroke="${c}" stroke-width="${i ? 2.6 : 5.4}"${i ? '' : ' opacity="0.85"'}/>`).join('')}</g>
      <g data-r="bf" opacity="0">${BUTTERFLY}</g>
    </svg>`;
    }

    class VecView {
        constructor(host, id) {
            host.innerHTML = vecSvg(id);
            const svg = this.svg = host.querySelector('svg');
            const all = n => [...svg.querySelectorAll(`[data-r="${n}"]`)];
            const one = n => svg.querySelector(`[data-r="${n}"]`);
            this.el = {
                jump: all('jump'), breathe: all('breathe'), head: all('head'), earL: all('ear-l'), earR: all('ear-r'),
                tail: Object.fromEntries(['back', 'front', 'over'].map(s => [s, all(`tail-${s}`).flatMap(g => [...g.querySelectorAll('[data-r="tail"]')])])),
                face: one('face'), cap: one('cap'), pupil: all('pupil'), glint: all('glint'), blush: all('blush'),
                whl: one('whl'), whr: one('whr'), mouth: one('mouth'), mouthIn: one('mouth-in'), mouthClip: one('mouthclip'),
                tongue: one('tongue'), blep: one('blep'), lick: one('lick'), ground: one('ground'),
                pawL: all('paw-l'), sphL: all('sph-l'), sphR: all('sph-r'), rimPaws: all('rimpaws'),
                arm: one('arm'), armLine: one('arm-line'), armFill: one('arm-fill'), armToes: one('arm-toes'),
                zz: [...one('zz').children], mad: one('mad'), bf: one('bf'), forms: [...svg.querySelectorAll('[data-f]')],
                hat: all('hat'), plis: all('plis'), hatCone: all('hat-cone'), hatPom: all('hat-pom'),
                snow: { body: one('snow-body'), head: one('snow-head'), box: one('snow-box') },
                eye: { l: { clip: one('eyeclip-l'), lid: one('lid-l'), low: one('low-l') }, r: { clip: one('eyeclip-r'), lid: one('lid-r'), low: one('low-r') } },
            };
            this.cache = new Map();
        }
        // One attribute of one or more elements, written only when it changes.
        set(list, name, v) {
            for (const e of [].concat(list)) {
                let c = this.cache.get(e);
                if (!c) this.cache.set(e, c = {});
                if (c[name] === v) continue;
                c[name] = v;
                e.setAttribute(name, v);
            }
        }
        setForm(form) {
            const F = this.F = V_FORMS[form];
            this.form = form;
            this.lies = null;
            for (const g of this.el.forms) g.style.display = g.dataset.f.split(' ').includes(form) ? '' : 'none';
            this.chain = new Chain(F.tail, 12, 0.75, 0.35, s => (14 - 3.5 * s) / 2 + LINE);
            for (const slot of ['back', 'front', 'over']) if (slot !== F.slot) this.set(this.el.tail[slot], 'd', '');
        }
        // Where a point of the body is, after the jump and squash.
        at(x, y, p) { return [FEET[0] + (x - FEET[0]) * p.sx + p.x, FEET[1] + (y - FEET[1]) * p.sy + p.y]; }
        physics(p) {
            const root = this.F.tail[0];
            const [rx, ry] = this.F.fixed ? root : this.at(root[0], root[1], p);
            this.chain.floor = FLOOR - 5 * p.puff;
            tailBends(p, this.chain.bend);
            this.chain.step(rx, ry);
        }
        draw(p) {
            const { el, F } = this, set = this.set.bind(this);
            const k3 = v => r3(v);
            set(el.jump, 'transform', `translate(${r2(p.x)} ${r2(p.y)}) translate(${FEET[0]} ${FEET[1]}) scale(${k3(p.sx)} ${k3(p.sy)}) translate(${-FEET[0]} ${-FEET[1]})`);
            const deep = this.form === 'sleep' ? 2.2 : 1;
            const bx = 1 + 0.004 * deep * p.breath, by = 1 + 0.012 * deep * p.breath;
            set(el.breathe, 'transform', `translate(${FEET[0]} ${FEET[1]}) scale(${k3(bx)} ${k3(by)}) translate(${-FEET[0]} ${-FEET[1]})`);
            const hx = F.neck[0] + p.headX + p.x, hy = FEET[1] - (FEET[1] - F.neck[1]) * p.sy * by + p.y + p.headY + 56 * p.dip;
            const kx = 1 + (p.sx - 1) * 0.5, ky = 1 + (p.sy - 1) * 0.5;
            set(el.head, 'transform', `translate(${r2(hx)} ${r2(hy)}) rotate(${r2(p.headRot + F.rot)} 0 28) scale(${k3(kx)} ${k3(ky)})`);
            set(el.earL, 'transform', `rotate(${r2(p.earL)} -21.5 -21.5)`);
            set(el.earR, 'transform', `rotate(${r2(p.earR)} 21.5 -21.5)`);
            set(el.tail[F.slot], 'd', ribbon(this.chain.P, 14 * (1 + 0.35 * p.puff), 10.5 * (1 + 0.6 * p.puff)));
            // The face turns a little with the head; the cap pattern half as much. The pupils
            // also follow the eyes alone.
            set(el.face, 'transform', `translate(${r2(p.look * 3.2)} ${r2(p.lookY * 1.2)})`);
            set(el.cap, 'transform', `translate(${r2(p.look * 1.6)} 0)`);
            const tx = clamp(p.look * 2.6 + p.eyeX * 3.2, -4.2, 4.2), ty = clamp(p.lookY * 2.4 + p.eyeY * 2.6, -3.2, 3.2);
            for (const e of el.pupil) {
                const cx = +e.dataset.cx;
                set(e, 'transform', `translate(${r2(tx + cx)} ${r2(ty + 0.2)}) scale(${k3(p.pupil)}) translate(${-cx} -0.2)`);
            }
            set(el.glint, 'transform', `translate(${r2(p.look * 1.4 + p.eyeX * 1.2)} ${r2(p.lookY * 1.2 + p.eyeY * 1)})`);
            set(el.blush, 'opacity', r2(0.55 + 0.4 * clamp(p.blush)));
            set(el.whl, 'transform', `rotate(${r2(p.whisk)} -9 15)`);
            set(el.whr, 'transform', `rotate(${r2(-p.whisk)} 9 15)`);
            this.eyes(p);
            this.mouth(p);
            // The box: the paws let go of the edge when it ducks.
            if (this.form === 'box') {
                const hold = 1 - smooth((p.dip - 0.08) / 0.2);
                set(el.rimPaws, 'transform', `translate(0 ${r2(10 * (1 - hold))})`);
                set(el.rimPaws, 'opacity', r2(hold));
            }
            this.arm(p);
            // Kneading: the front paws press in turn.
            if (this.form === 'sphinx') {
                set(el.sphL, 'transform', `translate(0 ${r2(-4.5 * p.kneadL)})`);
                set(el.sphR, 'transform', `translate(0 ${r2(-4.5 * p.kneadR)})`);
            }
            this.zz(p, hx, hy);
            this.mad(p, hx, hy);
            this.hat(p);
            this.snow(p);
            if (p.bf) {
                set(el.bf, 'transform', `translate(${r1(p.bf.x)} ${r1(p.bf.y)}) rotate(${r1(p.bf.rot)}) scale(0.9)`);
                set(el.bf, 'opacity', 1);
            } else set(el.bf, 'opacity', 0);
            const g = clamp(1 + p.y / 60, 0.45, 1);
            set(el.ground, 'transform', `translate(130 180) scale(${r2(g)} ${r2(0.5 + g / 2)}) translate(-130 -180)`);
            set(el.ground, 'opacity', r2(0.35 + 0.65 * g));
        }
        // Each eye is cut by two lids, curves from corner to corner. Open, they are the top and
        // bottom of the eye; shut, they meet in a line: curved down for a blink, up when happy.
        eyes(p) {
            const { rx, ry, cy } = EYE;
            for (const side of ['l', 'r']) {
                const e = this.el.eye[side], cx = EYE.at[side];
                const c = clamp(max(side === 'l' ? p.lidL : p.lidR, p.happy));
                const hw = c > 0 ? clamp(p.happy / c) : 0;
                const meet = (0.42 - 0.9 * hw) * ry;
                const hu = lerp(-ry, meet, c) * 4 / 3, hd = lerp(ry, meet, c) * 4 / 3;
                const x0 = r1(cx - rx), x1 = r1(cx + rx), yu = r1(cy + hu), yd = r1(cy + hd);
                const top = `M${x0} ${cy} C${x0} ${yu} ${x1} ${yu} ${x1} ${cy}`;
                const bottom = `M${x0} ${cy} C${x0} ${yd} ${x1} ${yd} ${x1} ${cy}`;
                this.set(e.clip, 'd', `${top} C${x1} ${yd} ${x0} ${yd} ${x0} ${cy} Z`);
                const outer = side === 'l' ? `M${x0} ${cy} l-1.5 -2.5` : `M${x1} ${cy} l1.5 -2.5`;
                this.set(e.lid, 'd', `${top} ${outer}`);
                this.set(e.low, 'd', bottom);
                // The right eye sits on the black cap: shut, its line turns light so it shows.
                const ink = side === 'r' ? mix('#18181d', '#c3c6d4', smooth((c - 0.55) / 0.4)) : '#18181d';
                this.set(e.lid, 'stroke', ink); this.set(e.low, 'stroke', ink);
            }
        }
        // The mouth: the little ω under the nose (flat when unamused, up at one side in a smirk);
        // open, a jaw drops below it with a tongue. A blep leaves the tongue's tip out; a lick
        // takes it up over the nose.
        mouth(p) {
            const el = this.el, o = p.mouth, set = this.set.bind(this);
            const flat = clamp(p.flat), sm = clamp(p.smirk) * (1 - flat);
            const w = r1(lerp(6.4, 5.6, flat) + 1.4 * Math.min(o, 1) + 2.2 * max(0, o - 1));
            const yc = r1(lerp(17.4, 18.2, flat)), q = r1(lerp(20, 18.4, flat));
            const yr = r1(yc - 2.6 * sm), wr = r1(w + 0.8 * sm), qr = r1(q - 1.2 * sm);
            const upper = `M${-w} ${yc} Q-3 ${q} 0 16.6 Q3 ${qr} ${wr} ${yr}`;
            set(el.blep, 'opacity', p.tongue > 0.02 ? 1 : 0);
            set(el.blep, 'transform', `translate(0 17.2) scale(1 ${r2(clamp(p.tongue))}) translate(0 -17.2)`);
            set(el.lick, 'opacity', p.lick > 0.02 ? 1 : 0);
            set(el.lick, 'transform', `translate(0 17) scale(${r2(0.6 + 0.4 * clamp(p.lick))} ${r2(clamp(p.lick))}) translate(0 -17)`);
            if (o < 0.03) {
                set(el.mouth, 'd', `M0 14.8 V16.6 ${upper}`);
                set(el.mouthIn, 'd', ''); set(el.tongue, 'rx', 0); set(el.tongue, 'ry', 0);
                return;
            }
            const yb = 18.4 + 8 * o + 6 * max(0, o - 1), ctl = r1(yc + (yb - yc) / 0.75);
            const jaw = ` C${r1(wr * 0.8)} ${ctl} ${r1(-w * 0.8)} ${ctl} ${-w} ${yc}`;
            const inside = `${upper}${jaw} Z`;
            set(el.mouthIn, 'd', inside); set(el.mouthClip, 'd', inside);
            const k = Math.min(1, o);
            set(el.tongue, 'cy', r1(yb - 2 * k)); set(el.tongue, 'rx', r1(4.4 * Math.min(1, o + 0.25))); set(el.tongue, 'ry', r1(3 * k));
            set(el.mouth, 'd', `M0 14.8 V16.6 ${upper}${jaw}`);
        }
        // Grooming: the near front paw comes up from the ground to the mouth.
        arm(p) {
            const { el } = this, set = this.set.bind(this);
            const show = this.form === 'sit' ? smooth(p.paw / 0.1) : 0;
            set(el.pawL, 'opacity', r2(1 - show));
            set(el.arm, 'opacity', r2(show));
            if (!show) return;
            const e = smooth(Math.min(1, p.paw)), bob = 40 * max(0, p.paw - 1);
            const px = lerp(117, 121, e) - 9 * Math.sin(Math.PI * e), py = lerp(171, 99, e) - bob;
            const pts = [[115, 116], [lerp(116, 107, e), lerp(146, 136, e)], [px, py]];
            const d = `${ribbon(pts, 15, 12.5)} ${ellipse(r1(px), r1(py), 9, 6.6)}`;
            set(el.armLine, 'd', d); set(el.armFill, 'd', d);
            set(el.armToes, 'd', `M${r1(px - 3.2)} ${r1(py - 5.6)} l-0.2 3.4 M${r1(px + 3.2)} ${r1(py - 5.6)} l0.2 3.4`);

        }
        // At Christmas, the Santa hat, its tip flopping.
        hat(p) {
            const { el } = this;
            this.set(el.hat, 'display', santa ? 'inline' : 'none');
            this.set(el.plis, 'display', worn === 'plis' ? 'inline' : 'none');
            if (!santa) return;
            const { d, tip } = hatCone(p.hat || 0);
            this.set(el.hatCone, 'd', d);
            this.set(el.hatPom, 'transform', `translate(${r1(tip[0])} ${r1(tip[1])})`);
        }
        // At Christmas, the snow on it: on the head and the hat, on what the head leaves free of the
        // body, and on the box. Where it can lie is worked out once for each pose.
        snow(p) {
            const { el } = this, deep = Math.round((p.snow || 0) * 25) / 25 * 7;
            if (deep && !this.lies) {
                const inBox = this.form === 'box', at = this.F.neck[0], under = x => Math.abs(x - at) < 40;
                const hat = new Path2D(), m = new DOMMatrix().translate(0, -30.5).rotate(7);
                for (const d of [hatCone(0).d, BRIM]) hat.addPath(new Path2D(d), m);
                const P = list => list.map(d => new Path2D(d));
                this.lies = {
                    head: ledges([hat, ...P([HEAD, EAR_L, mirror(EAR_L)])], [-48, 48], [-85, 10]),
                    body: inBox ? [] : ledges(P(this.form === 'sit' ? [HAUNCH_L, HAUNCH_R, BODY] : [LOAF]), [50, 206], [70, 170], under),
                    box: inBox ? ledges(P([BOX, FLAP_L, FLAP_R]), [40, 216], [90, 150], under) : [],
                };
            }
            for (const part of ['head', 'body', 'box']) this.set(el.snow[part], 'd', deep ? snowOn(this.lies[part], deep) : '');
        }
        // Points on it, in px in the window: where it falls from.
        snowline() {
            return Object.entries(this.lies || {}).flatMap(([part, runs]) => {
                const m = this.el.snow[part].getScreenCTM();
                return m ? runs.flatMap(r => r.filter((_, i) => i % 4 === 2)).map(([x, y]) => new DOMPoint(x, y - 2).matrixTransform(m)) : [];
            });
        }
        // Annoyed: an anger mark by the head, popping at each press.
        mad(p, hx, hy) {
            const m = this.el.mad;
            if (!(p.mad > 0.02)) { this.set(m, 'opacity', 0); return; }
            const s = (0.55 + 0.45 * smooth(p.mad)) * (1 + 0.4 * p.madPop);
            this.set(m, 'transform', `translate(${r1(hx + 42)} ${r1(hy - 47)}) rotate(${r1(-12 * p.madPop)}) scale(${r2(s)})`);
            this.set(m, 'opacity', r2(clamp(p.mad * 1.4)));
        }
        // Asleep: z's rise from the head and fade.
        zz(p, hx, hy) {
            this.el.zz.forEach((z, i) => {
                if (p.zz < 0) { this.set(z, 'opacity', 0); return; }
                const k = frac(p.zz / 2.6 + i / 3);
                const x = hx + 36 + 12 * k + 2.5 * Math.sin(TAU * k * 1.5), y = hy - 34 - 34 * k;
                this.set(z, 'transform', `translate(${r1(x)} ${r1(y)}) scale(${r2(0.7 + 0.7 * k)})`);
                this.set(z, 'opacity', r2(Math.sin(Math.PI * k) * 0.9));
            });
        }
    }

    // ── The pixel cat ──
    // The same cat on a grid of 4-unit pixels, drawn at 12 frames a second. The head, body,
    // eyes and mouth are hand-placed pixels; the tail is drawn each frame from its own chain of
    // joints (the same as the vector tail's), so it bends and whips the same way.
    const min = Math.min;
    const S = 4, OX = 56, OY = 9, COLS = 50, ROWS = 44, FPS = 12;
    const PAL = {
        K: '#18181e', B: '#30313b', b: '#4a4d5c', W: '#ffffff', s: '#e3e5ee', S: '#c3c7d6',
        P: '#f4a3b6', N: '#ec859d', G: '#c9d84c', g: '#93a62c', E: '#121216', r: '#f8c4d0',
        m: '#8a7380', O: '#8a3550', T: '#f19bb0', w: '#a7abbb', c: '#9fa3b5',
        n: '#eef4fc', e: '#b3c9e6',
        D: '#d9a163', d: '#b47b41', Q: '#efc68f', I: '#5b3a1f', A: '#e5484d', H: '#dc3340', h: '#a41f2d',
    };
    const TOP = 8; // rows above the grid, for the Santa hat when the head is at the top
    const RIM = '#555a6c';
    const HEAD_PX = [
        '..........K..............K.............',
        '.........KBK............KBK............',
        '.........KPBK..........KBPK............',
        '.........KPPBK........KBPPK............',
        '........KBPPPBK......KBPPPBK...........',
        '........KBPPPPBKKKKKKBPPPPBK...........',
        '........KBBPPPBBBBBBBBPPPBBK...........',
        '........KBBbbBBBBWWBBBBBBBBK...........',
        '........KBbBBBBBBWWBBBBBBBBK...........',
        '........KBBBBBBBBWWBBBBBBBBK...........',
        '........KBBBBBBBWWWWBBBBBBBK...........',
        '........KWWWWWWWWWWWBBBBBBBK...........',
        '........KWWWWWWWWWWWBBBBBBBK...........',
        '.......KWWWWWWWWWWWWBBBBBBBBK..........',
        '......KWWWWWWWWWWWWWWBBBBBBBBK.........',
        '.......KWWWWWWWWWWWWWWBBBBBBK..........',
        '......KWWWWWWWWWWWWWWWWBBBBBBK.........',
        '.......KKWWWWWWWWWWWWWWWWBBKK..........',
        '.........KWWWWWWWWWWWWWWWWK............',
        '..........KKWWWWWWWWWWWWKK.............',
        '............KKKWWWWWWKKK...............',
        '...............KKKKKK..................',
    ];
    const BODY_PX = [
        '...........KBBWWWWWWWWBBK..............',
        '..........KBBssssssssssBBK.............',
        '.........KBBBWWWWWWWWWWBBBK............',
        '.........KBBWWWWWWWWWWWBBBK............',
        '........KBBWWWWWWWWWWWWWBBBK...........',
        '........KBWWWWWWWWWWWWWWBBBK...........',
        '........KWWWWWWWWWWWWWWWBBBK...........',
        '........KWWWWWWWWWWWWWWWBBBK...........',
        '........KWWWWWWWWWWWWWWWBBBK...........',
        '........KWWWWWWWWWWWWWWWBBBK...........',
        '........KWWWWWWWWWWWWWWWBBBK...........',
        '.......KWWWWWWWWWWWWWWWWWBBBK..........',
        '.......KWWWWWWWWWWWWWWWWWBBBK..........',
        '......KWWWWWWWWWWWWWWWWWWBBBBK.........',
        '.....KWWWWWWWWWWWWWWWWWWWBBBBBK........',
        '.....KWWWWWWWWWWWWWWWWWWWWBBBBK........',
        '.....KWWWWWWWWWWWssWWWWWWWWBBBK........',
        '.....KWWWWWWWWWWWssWWWWWWWWWWBK........',
        '.....KWWWWWWWWWWWssWWWWWWWWWWWK........',
        '......KWWWWWWWWWWssWWWWWWWWWWK.........',
        '.......KssssWSWSWKKWSWSWssssK..........',
        '........KKKKKKKKK..KKKKKKKKK...........',
    ];
    // Body rows (index from row 21) that a squash drops and a stretch doubles: straight-sided ones.
    const SQUASH_ROWS = [10, 9, 11];

    const blank = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const rowsOf = list => list.map(s => [...s.padEnd(COLS, '.')].map(ch => ch === '.' ? null : ch));
    const HEAD_G = rowsOf(HEAD_PX), BODY_G = rowsOf(BODY_PX);
    [[25, 14, 's s'], [26, 15, 's'], [25, 19, 's s'], [26, 20, 's'], [28, 16, 's  s'], [29, 17, 'ss']]
        .forEach(([r, c, s]) => [...s].forEach((ch, k) => { if (ch !== ' ') BODY_G[r - 21][c + k] = ch; }));
    const inGrid = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
    // A one-pixel outline (K) round everything drawn in g, at the four sides of each pixel.
    function outline(g, ch = 'K') {
        const add = [];
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            if (g[r][c]) continue;
            if ([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => inGrid(r + dr, c + dc) && g[r + dr][c + dc])) add.push([r, c]);
        }
        for (const [r, c] of add) g[r][c] = ch;
        return g;
    }
    // A sprite from rows of spans [row, first col, last col, colour], outlined.
    function sprite(spans, paint = (r, c, ch) => ch) {
        const g = blank();
        for (const [r, a, b, ch] of spans) for (let c = a; c <= b; c++) g[r][c] = paint(r, c, ch);
        return outline(g);
    }
    // Lying down: a round loaf, black over the right flank like the sitting cat's saddle.
    // Its shoulders curve up beside the head, so it reads round.
    const LOAF_G = sprite([[26, 10, 25], [27, 7, 28], [28, 5, 30], [29, 4, 31], [30, 3, 32], [31, 3, 32], [32, 2, 33], [33, 2, 33], [34, 2, 33],
        [35, 2, 33], [36, 2, 33], [37, 2, 33], [38, 2, 33], [39, 2, 33], [40, 3, 32], [41, 5, 30]].map(([r, a, b]) => [r, a, b, 'W']), (r, c) => {
        if (c - 17.5 > 4 + 0.9 * (r - 26)) return 'B';
        if (r <= 29 && c < 12 - 1.6 * (r - 26)) return 'B';
        return r === 41 ? 's' : 'W';
    });
    // The sphinx's front paws, out in front (one sprite each, so they can knead in turn).
    const SPHINX_G = [[9, 15, [11, 13]], [20, 26, [22, 24]]].map(([a, b, toes]) => sprite([[38, a + 1, b - 1], [39, a, b], [40, a, b], [41, a, b]]
        .map(([r, x, y]) => [r, x, y, 'W']), (r, c) => r === 41 && toes.includes(c) ? 'S' : 'W'));
    // The cardboard box: flaps and the dark inside behind the cat, the front before it.
    const BOX_BACK = sprite([[26, 1, 3, 'Q'], [27, 1, 5, 'Q'], [28, 2, 7, 'Q'], [29, 3, 7, 'd'], [30, 4, 6, 'd'],
        [26, 32, 34, 'Q'], [27, 30, 34, 'Q'], [28, 28, 33, 'Q'], [29, 28, 32, 'd'], [30, 29, 31, 'd'],
        [28, 9, 26, 'I'], [29, 8, 27, 'I'], [30, 7, 28, 'I']]);
    const BOX_FRONT = sprite(Array.from({ length: 11 }, (_, i) => [31 + i, 6, 29, 'D']), (r, c) => {
        if (r === 31) return 'Q';
        if (c >= 16 && c <= 19 && r <= 35) return 'Q';
        if (c <= 7 || r === 41) return 'd';
        if ((r === 37 && (c === 10 || c === 11)) || (r === 36 && (c === 24 || c === 25))) return 'd';
        return 'D';
    });
    const RIM_PAWS = sprite([[29, 12, 15], [30, 11, 16], [31, 11, 16], [29, 20, 23], [30, 19, 24], [31, 19, 24]]
        .map(([r, a, b]) => [r, a, b, 'W']), (r, c) => r === 31 && [13, 15, 20, 22].includes(c) ? 'S' : 'W');
    // Each pose: the head's top row (dy) and lean, the tail at rest (grid units, from the
    // base), whether the tail goes in front, the shadow's half-width (pixels).
    const P_FORMS = {
        sit: { ground: 13, tail: [[28.5, 41], [31, 40.9], [33, 40], [34.5, 38.7], [35.5, 37], [36, 35], [36, 30.5], [35.5, 28.2], [35, 26.5], [34.4, 25], [34, 23]] },
        loaf: { dy: 16, ground: 17, tail: [[31, 40], [34, 41], [37, 40.5], [39, 39], [40, 36.5], [40, 34], [39.5, 32]] },
        sphinx: { dy: 15, ground: 17, tail: [[31, 40], [34, 41], [37, 40.5], [39, 39], [40, 36.5], [40, 34], [39.5, 32]] },
        sleep: { dy: 18, dx: -1, ground: 17, front: true, tail: [[32, 35], [32.5, 38], [30.5, 39.6], [26, 39.8], [21, 39.8], [16, 39.8], [11, 39.6], [7.5, 38.6], [6, 36.5]] },
        box: { dy: 10, ground: 14, fixed: true, tail: [[27, 31], [30, 29.5], [32.5, 30.5], [33.5, 33], [33.5, 36], [33, 39]] },
    };

    // Eyes (6 x 7, at col 11 and col 19 from row 9). L: the lid line, dark on white fur and
    // light on black fur. The pupil: 0 a slit, 1 as usual, 2 wide open (taller, never wider:
    // a pupil that fills the eye from side to side looks unsettling).
    const OPEN = ['..KK..', '.KGGK.', 'KGGGGK', 'KGGGGK', 'KGGGGK', '.KggK.', '..KK..'];
    function eyeOpen(dx, dy, size = 1) {
        const g = OPEN.map(s => [...s]);
        const [ra, rb, ca, cb] = size === 2 ? [2 + min(0, dy), 5 + min(0, dy), 2 + dx, 3 + dx] : size === 0 ? [2, 4, 2 + max(0, dx), 2 + max(0, dx)] : [2 + dy, 4 + dy, 2 + dx, 3 + dx];
        for (let r = ra; r <= rb; r++) for (let c = ca; c <= cb; c++) if (g[r] && (g[r][c] === 'G' || g[r][c] === 'g')) g[r][c] = 'E';
        if (size && g[ra]?.[ca] === 'E') g[ra][ca] = 'W';
        return g;
    }
    function eyeHalf(dx, size) { const g = eyeOpen(dx, 0, size); g[0] = [...'......']; g[1] = [...'......']; g[2] = [...'KKKKKK']; return g; }
    const EYE_SHUT = ['......', '......', '......', 'L....L', '.LLLL.', '......', '......'].map(s => [...s]);
    const EYE_HAPPY = ['......', '......', '..LL..', '.L..L.', 'L....L', '......', '......'].map(s => [...s]);
    // The mouth: shut, there is only the nose; open, the inside and the tongue show.
    const MOUTH = {
        open: [[17, 16, 'mOOm'], [18, 17, 'OO']],
        wide: [[17, 16, 'mOOm'], [18, 16, 'OOOO'], [19, 16, 'OTTO'], [20, 17, 'OO']],
    };
    const WHISKERS = [[17, 4, 'www'], [19, 7, 'www'], [17, 28, 'www'], [19, 26, 'www']];
    const ZED_PX = ['cccc', '..c.', '.c..', 'cccc'];
    // The anger mark, and a bigger one for the pop at a press.
    const MAD_PX = ['..A.A..', '..A.A..', 'AA...AA', '.......', 'AA...AA', '..A.A..', '..A.A..'];
    const MAD_BIG = ['...A.A...', '...A.A...', '...A.A...', 'AAA...AAA', '.........', 'AAA...AAA', '...A.A...', '...A.A...', '...A.A...'];
    // The Santa hat, from the head's row -4 and col 12: the brim over the inner edges of the ears,
    // the cone leaning right, and its tip flopped over the right ear's tip to the pompom.
    const HAT_PX = [
        '...............KKK.',
        '.....KKKKKKKKKKWWWK',
        '....KHHHHHHHHHKWWsK',
        '....KHHHhhhhhhKWssK',
        '...KHHHHhKKKKKKsssK',
        '...KHHHHhK.....KKK.',
        '..KHHHHHhhK........',
        '.KHHHHHHhhK........',
        'KWWWWWWWWWWK.......',
        'KsWWWWWWWWsK.......',
        '.KKKKKKKKKK........',
    ];
    // The plis, in the same place.
    const PLIS_PX = [
        '', '', '',
        '...KKKKKK...',
        '..KWWWWWWK..',
        '.KWWWWWWWsK.',
        '.KWWWWWWWsK.',
        'KWWWWWWWWssK',
        'KWWWWWWWWssK',
        'KsWWWWWWsssK',
        '.KKKKKKKKKK.',
    ];
    const BF_PX = [['YY.YY', 'YYkYY', '.yky.'], ['.Y.Y.', '.YkY.', '.yky.']];
    const BF_PAL = { Y: '#ffd166', y: '#ffad5c', k: '#3b2f2f' };

    const put = (g, r, c, s) => [...s].forEach((ch, k) => {
        if (ch !== ' ' && ch !== '.' && inGrid(r, c + k)) g[r][c + k] = ch;
    });
    const layer = (g, src, dr = 0, dc = 0) => {
        src.forEach((row, r) => row.forEach((ch, c) => {
            const rr = r + dr, cc = c + dc;
            if (ch && inGrid(rr, cc)) g[rr][cc] = ch;
        }));
    };

    class PxView {
        constructor(host) {
            host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" shape-rendering="crispEdges">
        <ellipse data-r="ground" cx="130" cy="183" rx="52" ry="4" fill="#000" opacity="0.14"/>
        <g data-r="sprite"><path class="cm-rim" data-r="rim" fill="${RIM}"/>${Object.keys(PAL).map(k => `<path data-c="${k}" fill="${PAL[k]}"/>`).join('')}</g>
        <g data-r="bf" opacity="0">${Object.keys(BF_PAL).map(k => `<path data-b="${k}" fill="${BF_PAL[k]}"/>`).join('')}</g>
      </svg>`;
            const svg = this.svg = host.querySelector('svg');
            this.sprite = svg.querySelector('[data-r="sprite"]');
            this.rimPath = svg.querySelector('[data-r="rim"]');
            this.ground = svg.querySelector('[data-r="ground"]');
            this.bf = svg.querySelector('[data-r="bf"]');
            this.paths = {}; svg.querySelectorAll('[data-c]').forEach(p => { this.paths[p.dataset.c] = p; });
            this.bfPaths = {}; svg.querySelectorAll('[data-b]').forEach(p => { this.bfPaths[p.dataset.b] = p; });
            this.clock = 1; this.frame = 0; this.peak = null;
        }
        setForm(form) {
            const F = this.F = P_FORMS[form];
            this.form = form;
            this.chain = new Chain(F.tail.map(([x, y]) => [OX + x * S, OY + y * S]), 12, 0.75, 0.35);
            this.chain.floor = OY + 41 * S;
            this.clock = 1;
        }
        physics(p) {
            const [x, y] = this.F.tail[0];
            tailBends(p, this.chain.bend);
            this.chain.step(OX + x * S + (this.F.fixed ? 0 : p.x), OY + y * S + (this.F.fixed ? 0 : p.y));
            // Hold the strongest blink and ear flick since the last frame, so a quick one shows.
            const k = this.peak || (this.peak = { lidL: 0, lidR: 0, happy: 0, earL: 0, earR: 0 });
            k.lidL = max(k.lidL, p.lidL); k.lidR = max(k.lidR, p.lidR); k.happy = max(k.happy, p.happy);
            if (Math.abs(p.earL) > Math.abs(k.earL)) k.earL = p.earL;
            if (Math.abs(p.earR) > Math.abs(k.earR)) k.earR = p.earR;
        }
        draw(p, dt = 1, force = false) {
            this.clock += dt;
            if (!force && this.clock < 1 / FPS) return;
            this.clock = 0; this.frame++;
            const k = this.peak || p; this.peak = null;
            const lift = this.F.fixed ? 0 : Math.round(p.y / S);
            this.puffed = p.puff > 0.4;
            this.shift = this.F.fixed ? 0 : Math.round(p.x / S);
            const g = this.compose(p, k, lift), over = this.over;
            // The grid's rows, and above them the TOP rows only the hat reaches.
            const row = r => r >= 0 ? g[r] : over[r + TOP];
            this.snow(p.snow || 0, row, lift);
            const runs = {}, rim = [];
            for (let r = -TOP; r < ROWS; r++) {
                const line = row(r);
                let c = 0;
                while (c < COLS) {
                    const ch = line[c];
                    if (!ch) { c++; continue; }
                    let e = c; while (e + 1 < COLS && line[e + 1] === ch) e++;
                    (runs[ch] = runs[ch] || []).push(`M${OX + c * S} ${OY + r * S}h${(e - c + 1) * S}v${S}h-${(e - c + 1) * S}z`);
                    c = e + 1;
                }
            }
            // a one-pixel light border round the outside, shown on dark pages
            const on = (r, c) => r >= -TOP && r < ROWS && c >= 0 && c < COLS && row(r)[c];
            for (let r = -TOP - 1; r <= ROWS; r++) for (let c = -1; c <= COLS; c++) {
                if (on(r, c)) continue;
                let near = false;
                for (let dr = -1; dr <= 1 && !near; dr++) for (let dc = -1; dc <= 1; dc++) if (on(r + dr, c + dc)) { near = true; break; }
                if (near) rim.push(`M${OX + c * S} ${OY + r * S}h${S}v${S}h-${S}z`);
            }
            for (const [r, c] of this.zcells) (runs.c = runs.c || []).push(`M${OX + c * S} ${OY + r * S}h${S}v${S}h-${S}z`);
            for (const [r, c] of this.madcells) (runs.A = runs.A || []).push(`M${OX + c * S} ${OY + r * S}h${S}v${S}h-${S}z`);
            for (const key of Object.keys(this.paths)) this.paths[key].setAttribute('d', (runs[key] || []).join(''));
            this.rimPath.setAttribute('d', rim.join(''));
            this.sprite.setAttribute('transform', `translate(${this.shift * S} ${lift * S})`);
            const h = clamp(-p.y / 34);
            this.ground.setAttribute('rx', 4 * Math.round(this.F.ground * (1 - 0.4 * h)));
            this.ground.setAttribute('opacity', (0.14 * (1 - 0.5 * h)).toFixed(3));
            this.butterfly(p);
        }
        // At Christmas, the snow on it: up to three pixels on every stretch of its outline that is flat
        // enough, less at the ends. Not on the tail, which is never still.
        snow(much, row, lift) {
            this.fallen = [];
            if (much < 0.05) return;
            const top = Array.from({ length: COLS }, (_, c) => {
                for (let r = -TOP; r < ROWS - 4; r++) if (row(r)[c]) return this.tailAt.has(r * 100 + c) ? null : r;
                return null;
            });
            for (let a = 0; a < COLS; a++) {
                if (top[a] === null) continue;
                let b = a;
                while (b + 1 < COLS && top[b + 1] !== null && Math.abs(top[b + 1] - top[b]) < 2) b++;
                for (let c = a; c <= b && b - a > 3; c++) {
                    const most = min(3, min(c - a, b - c) + 0.6), deep = Math.round(much * most * (0.85 + 0.3 * frac(c * 0.618)));
                    for (let k = 1; k <= deep && top[c] - k >= -TOP; k++) row(top[c] - k)[c] = k === deep ? 'e' : 'n';
                    if (deep) this.fallen.push([OX + (c + 0.5 + this.shift) * S, OY + (top[c] - deep + lift) * S]);
                }
                a = b;
            }
        }
        // Points on it, in px in the window: where it falls from.
        snowline() {
            const m = this.svg.getScreenCTM();
            return m && this.fallen ? this.fallen.filter((_, i) => i % 3 === 1).map(([x, y]) => new DOMPoint(x, y).matrixTransform(m)) : [];
        }
        butterfly(p) {
            if (!p.bf) { this.bf.setAttribute('opacity', 0); return; }
            const fr = BF_PX[(this.frame >> 1) & 1], x0 = Math.round(p.bf.x / S) * S - 10, y0 = Math.round(p.bf.y / S) * S - 6;
            const d = { Y: '', y: '', k: '' };
            fr.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') d[ch] += `M${x0 + c * S} ${y0 + r * S}h${S}v${S}h-${S}z`; }));
            for (const key of Object.keys(d)) this.bfPaths[key].setAttribute('d', d[key]);
            this.bf.setAttribute('opacity', 1);
        }
        compose(p, k, lift) {
            const g = blank(), f = this.form, F = this.F;
            this.over = Array.from({ length: TOP }, () => Array(COLS).fill(null));
            const bob = p.breath < -0.35 ? 1 : 0, hy = Math.round(p.headY / S);
            const lean = clamp(Math.round(p.headRot / 7), -1, 1);
            let dy;
            if (f === 'sit') {
                this.tail(g, lift);
                const top = this.sitBody(g, p);
                dy = top - 21 + bob + hy;
                this.head(g, p, k, dy, lean);
                if (this.arm(g, p, top - 21)) put(g, 41, 12, 'sssss');
            } else if (f === 'box') {
                layer(g, BOX_BACK);
                dy = F.dy + hy + Math.round(p.dip * 18);
                this.head(g, p, k, dy, lean);
                for (let r = 42; r < ROWS; r++) g[r].fill(null);
                layer(g, BOX_FRONT);
                if (p.dip < 0.18) layer(g, RIM_PAWS);
                this.tail(g, 0);
            } else {
                if (!F.front) this.tail(g, lift);
                layer(g, LOAF_G);
                dy = F.dy + (f === 'sleep' ? (p.breath > 0.2 ? 0 : 1) : bob) + hy;
                this.head(g, p, k, dy, (F.dx || 0) + (f === 'sleep' ? 0 : lean));
                if (f === 'sphinx') { layer(g, SPHINX_G[0], p.kneadL > 0.45 ? -1 : 0); layer(g, SPHINX_G[1], p.kneadR > 0.45 ? -1 : 0); }
                if (F.front) this.tail(g, lift);
            }
            // asleep: z's rise from the head (kept apart, so they get no border)
            this.zcells = [];
            if (p.zz >= 0) for (let i = 0; i < 2; i++) {
                const t = frac(p.zz / 3.2 + i / 2);
                if (t < 0.06 || t > 0.92) continue;
                const r0 = Math.round(dy + 4 - 15 * t), c0 = Math.round(29 + 7 * t);
                ZED_PX.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') this.zcells.push([r0 + r, c0 + c]); }));
            }
            // annoyed: the anger mark by the head (also kept apart, with no border)
            this.madcells = [];
            if (p.mad > 0.35) {
                const big = p.madPop > 0.55, M = big ? MAD_BIG : MAD_PX, o = big ? 1 : 0;
                M.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') this.madcells.push([dy + 1 - o + r, 30 - o + c + (this.F.dx || 0)]); }));
            }
            return g;
        }
        // Sitting: squashed or stretched by dropping or doubling straight rows. The top row.
        sitBody(g, p) {
            const sq = clamp(Math.round((1 - p.sy) * 20), -3, 3);
            const pick = SQUASH_ROWS.slice(0, Math.abs(sq));
            const out = [];
            for (let i = BODY_G.length - 1; i >= 0; i--) {
                if (sq > 0 && pick.includes(i)) continue;
                out.push(BODY_G[i]);
                if (sq < 0 && pick.includes(i)) out.push(BODY_G[i]);
            }
            out.forEach((row, j) => { const r = 42 - j; if (r >= 0) row.forEach((ch, c) => { if (ch) g[r][c] = ch; }); });
            return 42 - (out.length - 1);
        }
        head(g, p, k, dy, dx) {
            const fx = Math.abs(p.look) > 0.6 ? Math.sign(p.look) : 0;
            const wy = p.whisk > 5 ? -1 : p.whisk < -5 ? 1 : 0;
            for (const [r, c, s] of WHISKERS) put(g, r + dy + wy, c + dx, s);
            layer(g, this.ears(k), dy, dx);
            const at = (r, c, s) => put(g, r + dy, c + dx + fx, s);
            at(16, 17, 'NN');
            const happy = k.happy > 0.5;
            const ex = p.look + p.eyeX, ey = p.lookY + p.eyeY;
            const px = Math.abs(ex) > 0.25 ? Math.sign(ex) : 0, py = ey < -0.3 ? -1 : ey > 0.45 ? 1 : 0;
            const size = p.pupil > 1.2 ? 2 : p.pupil < 0.8 ? 0 : 1;
            for (const [c0, lid] of [[11, k.lidL], [19, k.lidR]]) {
                const shut = max(lid, k.happy);
                const e = happy ? EYE_HAPPY : shut > 0.72 ? EYE_SHUT : shut > 0.2 ? eyeHalf(px, size) : eyeOpen(px, py, size);
                e.forEach((row, r) => row.forEach((ch, c) => {
                    if (ch === '.') return;
                    const rr = 9 + r + dy, cc = c0 + c + dx + fx;
                    if (!inGrid(rr, cc)) return;
                    if (ch === 'L') { const fur = HEAD_G[9 + r][c0 + c + fx]; g[rr][cc] = fur === 'B' || fur === 'b' ? 'c' : 'K'; } else g[rr][cc] = ch;
                }));
            }
            const open = p.mouth > 0.85 ? 'wide' : p.mouth > 0.45 ? 'open' : null;
            if (open) for (const [r, c, s] of MOUTH[open]) at(r, c, s);
            else {
                if (p.flat > 0.5) at(17, 16, 'mmmm');
                else if (p.smirk > 0.5) { at(17, 19, 'm'); at(16, 20, 'm'); }
                if (p.tongue > 0.3) at(17, 17, 'TT');
                if (p.lick > 0.3) { at(15, 19, 'T'); at(16, 19, 'T'); at(17, 18, 'T'); }
            }
            if (p.blush > 0.5) { at(17, 9, 'rrr'); at(18, 23, 'rrr'); } else { at(17, 10, 'rr'); at(18, 24, 'rr'); }
            if (worn) this.hat(g, dy, dx);
        }
        // The Santa hat, on the head; above the grid, it goes in the rows over it.
        hat(g, dy, dx) {
            (santa ? HAT_PX : PLIS_PX).forEach((s, i) => [...s].forEach((ch, c) => {
                const r = i - 4 + dy, cc = 12 + c + dx;
                if (ch === '.' || cc < 0 || cc >= COLS || r >= ROWS || r < -TOP) return;
                if (r >= 0) g[r][cc] = ch; else this.over[r + TOP][cc] = ch;
            }));
        }
        // The head with its ears: flicked out by a pixel or two at the tips, or pricked in.
        ears(k) {
            const g = HEAD_G.map(row => row.slice());
            const shift = (side, a) => {
                const v = a > 11 ? 2 : a > 4.5 ? 1 : a < -3 ? -1 : 0;
                if (!v) return;
                const rows = v === 2 ? [[0, 2], [1, 2], [2, 1], [3, 1]] : v === 1 ? [[0, 1], [1, 1], [2, 1]] : [[0, -1], [1, -1]];
                for (const [r, d] of rows) {
                    const src = HEAD_G[r], dst = g[r], dir = side === 'l' ? -d : d;
                    const cols = side === 'l' ? [0, 17] : [18, COLS - 1];
                    for (let c = cols[0]; c <= cols[1]; c++) dst[c] = null;
                    for (let c = cols[0]; c <= cols[1]; c++) if (src[c] && c + dir >= 0 && c + dir < COLS) dst[c + dir] = src[c];
                }
            };
            shift('l', -k.earL); shift('r', k.earR);
            return g;
        }
        // Grooming: the near front paw, a thick white line from the shoulder, comes up to the
        // mouth. Whether it is up.
        arm(g, p, dy) {
            if (p.paw < 0.12) return false;
            const e = smooth(Math.min(1, p.paw)), bob = Math.round(10 * max(0, p.paw - 1));
            const pts = [[14.5, 27 + dy], [lerp(14.5, 12, e), lerp(34, 31, e) + dy], [lerp(14.5, 15.5, e) - 2 * Math.sin(Math.PI * e), lerp(40, 20.5, e) + dy - bob]];
            const cells = new Set(), key = (r, c) => r * 100 + c;
            for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
                const x = c + 0.5, y = r + 0.5;
                for (let i = 0; i < 2; i++) {
                    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
                    const vx = bx - ax, vy = by - ay, t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1));
                    const rad = i === 1 ? lerp(1.5, 2.3, smooth((t - 0.6) / 0.4)) : 1.5;
                    if (Math.hypot(x - ax - vx * t, y - ay - vy * t) <= rad) { cells.add(key(r, c)); break; }
                }
            }
            const edge = [];
            for (const kk of cells) {
                const r = Math.floor(kk / 100), c = kk % 100;
                g[r][c] = 'W';
                for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (inGrid(r + dr, c + dc) && !cells.has(key(r + dr, c + dc))) edge.push([r + dr, c + dc]);
            }
            for (const [r, c] of edge) g[r][c] = 'K';
            return true;
        }
        // The tail: a two-pixel brush along the chain (three when puffed up), with an outline
        // round it and a lit edge.
        tail(g, lift) {
            const P = this.chain.P.map(([x, y]) => [(x - OX) / S - (this.shift || 0), (y - OY) / S - lift]);
            const fill = new Map(), key = (r, c) => r * 100 + c;
            const n = P.length - 1, puff = this.puffed;
            for (let i = 0; i < n; i++) {
                const [x0, y0] = P[i], [x1, y1] = P[i + 1];
                const steps = max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4));
                for (let j = 0; j <= steps; j++) {
                    const f = j / steps, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, s = (i + f) / n;
                    const cx = Math.round(x), cy = Math.round(y);
                    const brush = puff ? [[cy - 2, cx - 1], [cy - 2, cx], [cy - 1, cx - 2], [cy - 1, cx - 1], [cy - 1, cx], [cy - 1, cx + 1], [cy, cx - 1], [cy, cx]]
                        : [[cy - 1, cx - 1], [cy - 1, cx], [cy, cx - 1], [cy, cx]];
                    for (const [r, c] of brush) {
                        if (!inGrid(r, c)) continue;
                        const kk = key(r, c);
                        fill.set(kk, max(fill.get(kk) || 0, s));
                    }
                }
            }
            for (const [kk, s] of fill) {
                const r = Math.floor(kk / 100), c = kk % 100;
                g[r][c] = !fill.has(key(r, c - 1)) && s > 0.42 && s < 0.86 ? 'b' : 'B';
            }
            this.tailAt = new Set(fill.keys());
            for (const kk of fill.keys()) {
                const r = Math.floor(kk / 100), c = kk % 100;
                for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    const rr = r + dr, cc = c + dc;
                    if (!inGrid(rr, cc) || fill.has(key(rr, cc))) continue;
                    g[rr][cc] = 'K';
                    this.tailAt.add(key(rr, cc));
                }
            }
        }
    }

    // ── Living: the poses, what it can do in each, and how long it stays (seconds). Which pose
    // comes next, and which move, is left to chance: any other pose, any of its moves (not the
    // same one twice running), with no order and no favourites. ──
    const STATES = {
        sit: {
            stay: [45, 110],
            moves: ['look', 'yawn', 'groom', 'slowblink', 'butterfly', 'tilt', 'blep', 'mlem', 'sideeye', 'smug', 'wink', 'hmph',
                'meow', 'wag', 'hop', 'happy', 'sneeze', 'shake', 'pounce', 'chatter', 'grumpy', 'lookup', 'sniff'],
        },
        loaf: {
            stay: [45, 105],
            moves: ['look', 'yawn', 'slowblink', 'nod', 'butterfly', 'smug', 'sideeye', 'blep', 'mlem', 'wag', 'happy', 'thump',
                'lookup', 'sniff', 'grumpy'],
        },
        sphinx: {
            stay: [45, 105],
            moves: ['look', 'yawn', 'slowblink', 'nod', 'butterfly', 'tilt', 'blep', 'sideeye', 'mlem', 'wag', 'meow', 'sneeze',
                'knead', 'thump', 'lookup', 'sniff', 'chatter'],
        },
        sleep: { stay: [55, 130], moves: ['dream', 'mlem'] },
        box: {
            stay: [40, 85],
            moves: ['look', 'duck', 'slowblink', 'blep', 'tilt', 'sideeye', 'butterfly', 'meow', 'happy', 'lookup', 'sniff',
                'chatter', 'grumpy'],
        },
    };
    // What a pose changes in the resting pose. Asleep: eyes shut, ears relaxed, slow deep
    // breaths, a lazy tail, z's.
    const REST = {
        sleep(p, t, q) {
            p.lidL = p.lidR = 1; p.earL -= 7; p.earR += 7; p.breath = q * Math.sin(TAU * t / 4.8);
            p.headRot *= 0.3; p.whisk *= 0.4; p.tailAmp *= 0.35; p.tailFreq = 0.1; p.zz = q ? t : -1;
        },
    };

    const STYLE = `
.cat-mascot { cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.cat-mascot svg { display: block; width: 100%; height: auto; aspect-ratio: ${W} / ${H}; overflow: visible; transform-origin: 50% 95%; }
.cat-mascot .cm-rim { display: none; }
.cat-dark .cat-mascot .cm-rim, .cat-mascot.cat-dark .cm-rim { display: inline; }
.cat-mascot .cm-wing { transform-box: fill-box; animation: cm-flap 0.24s ease-in-out infinite alternate; }
.cat-mascot .cm-wing-l { transform-origin: 100% 45%; }
.cat-mascot .cm-wing-r { transform-origin: 0% 45%; }
@keyframes cm-flap { from { transform: scaleX(1); } to { transform: scaleX(0.3); } }
@media (prefers-reduced-motion: reduce) { .cat-mascot .cm-wing { animation: none; } }`;
    function addStyle() {
        if (document.getElementById('cat-mascot-style')) return;
        const style = document.createElement('style');
        style.id = 'cat-mascot-style';
        style.textContent = STYLE;
        document.head.prepend(style);
    }

    // Chance, from the browser's random source for security (unpredictable, with no pattern),
    // or Math.random where there is none.
    const chance = (() => {
        const c = window.crypto, buf = new Uint32Array(1);
        return c?.getRandomValues ? () => c.getRandomValues(buf)[0] / 4294967296 : Math.random;
    })();
    // Any one of list, each as likely (other than but, the one it was).
    const pick = (list, but) => {
        const from = list.filter(x => x !== but);
        return (from.length ? from : list)[Math.floor(chance() * (from.length || list.length))];
    };
    const POSES = Object.keys(STATES);
    const between = ([a, b]) => a + chance() * (b - a);

    // Fills el with a cat. opts.style: 'vector' (the default) or 'pixel'; opts.pose: the first
    // pose (otherwise a random one); opts.left: seconds left in that pose (otherwise a full stay;
    // none left: the pose it goes on to).
    function mount(el, opts = {}) {
        if (!el) return null;
        if (el.catMascot) return el.catMascot;
        addStyle();
        el.classList.add('cat-mascot');
        const motion = new Motion();
        motion.still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const life = new AbortController(), on = { signal: life.signal };
        let styleName = null, view = null, form = null, stateEnd = 0, nextMove = 0, lastMove = null, pending = null;
        let raf = 0, last = 0, inView = true, bf = null, pointer = null, pointerAt = -1e9;
        let clicks = [], annoyedUntil = 0, grumbles = 0, madLevel = 0, madPop = 0, madTimer = 0;

        // The snow on it at Christmas, 0 to 1, and what throws it off
        let snow = santa ? 0.3 : 0, bare = 0;
        function snowing(dt) {
            if (!santa) { snow = 0; return; }
            if (motion.jolt > 75) shed();
            else if (motion.t > bare) snow = Math.min(1, snow + dt / 60);
        }
        function shed() {
            bare = motion.t + 1.5;
            if (snow < 0.08) return;
            window.Holidays?.scatter?.(view.snowline().map(q => ({ x: q.x, y: q.y, vx: (Math.random() - 0.5) * 150, vy: -30 - 80 * Math.random(), r: 1 + 1.6 * snow * (0.5 + 0.5 * Math.random()) })));
            snow = 0;
        }
        const drawNow = () => { const p = motion.pose; p.snow = santa && motion.still ? 0.8 : snow; p.bf = bfAt(); p.mad = madLevel; p.madPop = madPop; view.draw(p, 0, true); };
        function setStyle(name) {
            name = name === 'pixel' ? 'pixel' : 'vector';
            if (name === styleName) return;
            styleName = name;
            view = name === 'pixel' ? new PxView(el) : new VecView(el, `cm${++count}`);
            motion.views = [view];
            el.dataset.style = name;
            if (form) { view.setForm(form); drawNow(); }
        }
        function setForm(next) {
            form = next;
            view.setForm(next);
            motion.rest = REST[next] || null;
            motion.asleep = next === 'sleep';
            el.dataset.pose = next;
        }
        // Only the small moves it makes on its own carry on (and keep, if named, run to their end).
        const calm = (...keep) => { motion.acts = motion.acts.filter(a => AUTO.has(a.name) || keep.includes(a.name)); bf = null; };
        const playing = (...names) => motion.acts.some(a => names.includes(a.name));
        // A new pose: a little drop into it, and a stretch first when it wakes up.
        function go(next, { wake } = {}) {
            const from = form;
            pending = null;
            calm();
            if (from) shed();
            setForm(next);
            const waking = !motion.still && !!from && (wake ?? (from === 'sleep' || ((from === 'loaf' || from === 'sphinx') && next === 'sit' && Math.random() < 0.4)));
            if (from && !motion.still) {
                view.svg.animate?.([{ opacity: 0.4, transform: 'translateY(3%) scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3, 1.4, .6, 1)' });
                motion.play('settle');
            }
            if (waking) motion.play('stretch');
            stateEnd = motion.t + between(STATES[next].stay) + (waking ? 3.2 : 0);
            nextMove = motion.t + 5 + chance() * 6;
            drawNow();
        }
        function doMove(name) {
            if (name === 'butterfly') { bfStart(); return; }
            const dir = Math.random() < 0.5 ? -1 : 1;
            motion.play(name, { dir, side: dir });
        }
        // What it does next, and when it changes pose (going to sleep, it yawns first).
        function live() {
            const t = motion.t;
            if (pending && t >= pending.at) { const fn = pending.fn; pending = null; fn(); }
            if (pending) return;
            if (t >= stateEnd && !motion.busy) {
                const next = pick(POSES, form);
                if (next === 'sleep') { motion.play('yawn'); pending = { at: t + 2.4, fn: () => go('sleep') }; }
                else go(next);
                return;
            }
            if (t >= nextMove) {
                if (!motion.busy) {
                    lastMove = pick(STATES[form].moves, lastMove);
                    doMove(lastMove);
                }
                nextMove = t + 11 + chance() * 15; // now and then, not all the time
            }
        }

        // ── The butterfly, and the eyes that follow it, or the pointer when it comes close ──
        function bfStart() {
            const left = Math.random() < 0.5, dur = 6.2;
            bf = { t0: motion.t, dur, x0: left ? -30 : 290, x1: left ? 290 : -30, y0: 20 + Math.random() * 40, y1: -10 + Math.random() * 50, phase: Math.random() * TAU };
            motion.play('watch', { dur });
            if (Math.random() < 0.5) motion.later(1.8 + Math.random(), 'chatter');
        }
        function bfAt() {
            if (!bf) return null;
            const t = (motion.t - bf.t0) / bf.dur;
            if (t >= 1) { bf = null; return null; }
            const a = t * Math.PI * 3 + bf.phase;
            return { x: lerp(bf.x0, bf.x1, t) + 16 * Math.sin(a), y: lerp(bf.y0, bf.y1, t) + 18 * Math.sin(t * Math.PI * 4.4 + bf.phase), rot: 22 * Math.cos(a) };
        }
        function toSvg(x, y) {
            const m = view.svg.getScreenCTM?.();
            if (!m) return null;
            const p = new DOMPoint(x, y).matrixTransform(m.inverse());
            return [p.x, p.y];
        }
        function aim(now) {
            const b = motion.pose.bf;
            const target = b ? [b.x, b.y] : pointer && now - pointerAt < 4000 ? toSvg(...pointer) : null;
            let goal = [0, 0];
            if (target) {
                const n = V_FORMS[form].neck, p = motion.pose;
                const dx = target[0] - n[0] - p.headX - p.x, dy = target[1] - (n[1] - 1 + p.y + p.headY + 56 * p.dip), len = Math.hypot(dx, dy) || 1;
                // Within about two cat-widths, the eyes turn toward it.
                if (len < 600) { const reach = Math.min(1, len / 70); goal = [dx / len * reach, dy / len * reach * 0.8]; }
            }
            motion.gazeTo = goal;
        }
        document.addEventListener('pointermove', e => {
            if (e.pointerType === 'touch') return;
            pointer = [e.clientX, e.clientY];
            pointerAt = performance.now();
        }, { passive: true, ...on });

        // ── Frames: only while it can be seen (the tab is open, it is on screen and shown) ──
        const awake = () => !motion.still && !life.signal.aborted && inView && document.visibilityState === 'visible'
            && el.offsetWidth > 0 && (el.checkVisibility?.({ visibilityProperty: true }) ?? true);
        function frame(now) {
            raf = 0;
            const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
            last = now;
            live();
            aim(now);
            motion.advance(dt);
            snowing(dt);
            const p = motion.pose;
            p.snow = snow;
            p.bf = bfAt();
            // The anger mark: in quickly when it is annoyed, out slowly after; a pop at each press.
            const mad = annoyed() ? 1 : 0;
            madLevel += (mad - madLevel) * Math.min(1, dt * (mad ? 12 : 2.5));
            if (madLevel < 0.01) madLevel = 0;
            madPop = Math.max(0, madPop - dt * 3.5);
            p.mad = madLevel; p.madPop = madPop;
            view.draw(p, dt);
            run();
        }
        function run() {
            if (raf) return;
            if (awake()) raf = requestAnimationFrame(frame);
            else last = 0;
        }
        document.addEventListener('visibilitychange', run, on);
        const io = 'IntersectionObserver' in window ? new IntersectionObserver(list => { inView = list[list.length - 1].isIntersecting; run(); }) : null;
        io?.observe(el);

        // A press: a bounce (in the box, it ducks), one at a time: presses during one do not
        // start another. A sleeping cat wakes up instead, with a stretch or with a start.
        // Pressed fast (four times within two seconds) it is annoyed, and shows it: an anger mark
        // pops up by its head, its ears go back, then its nose goes in the air; each press after
        // that gets a huff and a pop of the mark. It ignores presses for anything else (the
        // companion says one cross line, nothing new) until four seconds after the fast ones
        // stop. Pressed slowly, to read what it says, it never minds.
        // el gets a 'cat:annoyed' event (detail.round: 0, 1, ...) at each new grumble.
        const annoyed = () => performance.now() < annoyedUntil;
        const grumble = round => el.dispatchEvent(new CustomEvent('cat:annoyed', { detail: { round } }));
        el.addEventListener('click', () => {
            const now = performance.now();
            clicks = clicks.filter(t => now - t < 2000).concat(now);
            if (clicks.length >= 4) {
                if (!annoyed()) grumbles = 0;
                annoyedUntil = now + 4000;
            }
            if (annoyed()) {
                madPop = 1;
                if (motion.still) {
                    // No motion: the mark alone, until it calms down.
                    if (!grumbles++) grumble(0);
                    madLevel = 1; drawNow();
                    clearTimeout(madTimer);
                    madTimer = setTimeout(() => { madLevel = madPop = 0; drawNow(); }, annoyedUntil - now + 50);
                    return;
                }
                if (!pending && form !== 'sleep' && !playing('grumpy', 'hmph', 'duck', 'stretch', 'startle')) {
                    calm('bounce');
                    motion.play(form === 'box' ? (grumbles % 2 ? 'duck' : 'grumpy') : grumbles % 2 ? 'hmph' : 'grumpy', { dir: 1 });
                    grumble(grumbles++);
                } else if (form !== 'sleep' && !playing('stretch', 'startle')) motion.play('huff');
                run();
                return;
            }
            if (motion.still) return;
            if (pending) return;
            if (form === 'sleep') {
                if (Math.random() < 0.5) { go('sit', { wake: false }); motion.play('startle'); }
                else go(Math.random() < 0.6 ? 'sit' : 'loaf', { wake: true });
                run();
                return;
            }
            if (playing('stretch', 'startle', 'bounce', 'duck')) return;
            calm();
            motion.play(form === 'box' ? 'duck' : 'bounce');
            run();
        }, on);

        setStyle(opts.style || el.dataset.catMascot || el.dataset.style);
        if (!STATES[opts.pose]) go(pick(POSES));
        else if (!(typeof opts.left === 'number')) go(opts.pose);
        // Its time in that pose ran out: another pose, from the start.
        else if (opts.left <= 0) go(pick(POSES, opts.pose));
        else { go(opts.pose); stateEnd = motion.t + Math.min(opts.left, STATES[opts.pose].stay[1]); }
        for (let i = 0; i < 30; i++) motion.step(1 / 120); // the tail settles
        drawNow();
        run();
        redraws.add(drawNow); // the Santa hat on or off

        const stop = () => { life.abort(); cancelAnimationFrame(raf); raf = 0; io?.disconnect(); redraws.delete(drawNow); };
        // For trying it out in the console: el.catMascot.pose('box'), el.catMascot.play('groom').
        return (el.catMascot = {
            get style() { return styleName; },
            setStyle(name) { setStyle(name); },
            pose(name) { if (STATES[name]) { go(name); run(); } },
            play(name) { if (name === 'butterfly') bfStart(); else doMove(name); run(); },
            wake: run,
            // What it sits on shakes: the snow comes off.
            shed,
            // Pressed too fast lately: it is ignoring presses.
            get annoyed() { return annoyed(); },
            stop,
            // left: seconds until it changes pose.
            get current() { return { pose: form, style: styleName, moves: motion.acts.map(a => a.name), left: Math.max(0, stateEnd - motion.t) }; },
            moves: ['butterfly', ...Object.keys(MOVES)],
            poses: Object.keys(STATES),
        });
    }

    function mountAll() { document.querySelectorAll('[data-cat-mascot]').forEach(el => mount(el)); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
    else mountAll();

    return { mount, Motion, MOVES, Chain, VecView, PxView, STATES, REST };
})();

/* ── The companion: the cat in a corner of the window, with a speech bubble ──
   It appears on a page that has <div id="cat-companion"></div> (and loads this script), and
   only there. Everything else about it is set by each website, in two places:

   • Where and when, as data attributes on that element (read when the page is ready):
       data-position   "right" (default) or "left": the corner it sits in
       data-offset     px from that side of the window (20)
       data-bottom     px from the bottom of the window (0)
       data-size       px, the cat's width (150; or set --cc-size in the site's CSS)
                       (Every website keeps the same corner, 20 and 0, and size, 150, on a wide
                       screen; change them only for narrow ones.)
       data-min-width  px: in a narrower window there is no room for it, and it slips away (1000;
                       0 keeps it always)
       data-show       "auto" (default): it slides in once the page is ready;
                       "manual": it waits for CatCompanion.show()
       data-dark       how to tell a dark page: "auto" (default: <html data-theme>, else the
                       system's setting), "light", "dark", or a selector that matches <html> or
                       <body> when the page is dark, such as ".dark-mode"
       data-easter-egg "false": a press never opens anything (otherwise 1 in 10,000 presses opens
                       a certain music video instead of a message)
       data-z-index    its stacking order (1000)
       data-label      what screen readers call it
       data-style      "vector" (default): smooth shapes and a bold line; "pixel": a pixel sprite
       data-enabled    "false": no cat after all

   • What it says (and any of the above), from the site's own script, at any time:
       CatCompanion.configure({ messages: [...] })
     A message is a string, or a function that returns one when it is said (for the time of
     day, say). messages can also be one function that returns the next message. Without
     messages it has a few lines of its own. annoyedMessages: what it says when pressed too
     fast (a list, or a function of the round, 0, 1, ...); it has its own cross lines. window.CAT_COMPANION = { ... } set before this
     script runs does the same as a first configure().

   And for pages that move it about:
       CatCompanion.show() / .hide() / .toggle(on)   slide it in and out (data-show="manual")
       CatCompanion.say(text?)                       a message now (the next one, without text)
       CatCompanion.hush()                           close the bubble
       CatCompanion.perch(element) / .unperch()      sit it on the edge just above an element
                                                     in the page, and back into its corner
       CatCompanion.configure({ enabled: false })    take it away

   The page's own styles can recolour the bubble with --cat-bubble-bg, --cat-bubble-text and
   --cat-bubble-border on #cat-companion. */
window.CatCompanion = window.CatCompanion || (() => {
    const DEFAULTS = {
        enabled: true, position: 'right', offset: null, bottom: null, size: null, minWidth: 1000,
        show: 'auto', dark: 'auto', easterEgg: true, zIndex: null, label: 'Cat companion: press for a message',
        messages: null, annoyedMessages: null, style: 'vector',
    };
    // Pressed too fast: a protest first, then it ignores you.
    const CROSS = [
        ["Hey! One poke at a time, please.", "Paws off! I'm not a button.", "Excuse me. I'm on my break.", "That's quite enough poking, thank you."],
        ["Hmph. I'm ignoring you now.", "I can't hear you. I'm a cat.", "Not talking to you. For at least a minute."],
    ];
    // Back after a reload, or on another page of the same website (this tab, within half an
    // hour): it is simply there again, in the pose it was in, with no slide. The pose's time runs
    // on meanwhile: a reload does not start it again, and if it ran out while the page was away,
    // the cat is back in the pose it would have gone on to.
    const MEMORY = 'cat-companion', MEMORY_FOR = 30 * 60 * 1000;
    const LINES = [
        "Psst. I helped build this site... mostly by sitting on the keyboard.",
        "I'm not sleeping, I'm compiling. It's a very complex process.",
        "Go on, press me again. I dare you.",
        "I'm not ignoring you, I'm simply in energy-saving mode.",
        "If I fits, I sits. This is the first law of feline physics.",
        "Don't mind me, I'm just supervising the human.",
        "Blinking slowly at you. That's a sign of trust, you know.",
        "Kalofsh një ditë të bukur!",
    ];
    const SURPRISE = 'https://youtu.be/dQw4w9WgXcQ';

    const STYLE = `
.cat-companion {
  --cc-size: 150px; --cc-offset: 20px; --cc-bottom: 0px;
  position: fixed; right: var(--cc-offset); bottom: calc(var(--cc-bottom) + env(safe-area-inset-bottom, 0px));
  z-index: 1000; width: var(--cc-size); box-sizing: border-box;
  /* Pressed again and again, it selects nothing: not the cat, not its words. */
  -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
  opacity: 0; visibility: hidden; pointer-events: none;
  transform: translateY(100%); transform-origin: 50% 100%;
  transition: transform 0.6s cubic-bezier(.34, 1.56, .64, 1), opacity 0.4s ease, visibility 0s linear 0.6s;
}
/* Taking on the styles above: at once, without a fade from how the page first drew it. */
.cat-companion.cc-init, .cat-companion.cc-init * { transition: none !important; }
.cat-companion.cc-left { right: auto; left: var(--cc-offset); }
/* Out of room: it shrinks away rather than sit over the page. */
.cat-companion.cc-away { transform: translateY(120%) scale(0.5); }
.cat-companion.visible:not(.cc-away) { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
.cat-companion.visible:not(.cc-away) .cat-companion-cat { pointer-events: auto; }
.cat-companion.cc-return { transform: none; transition: opacity 0.35s ease, visibility 0s linear 0.35s; }
.cat-companion.cc-return.visible { transition: opacity 0.35s ease; }
.cat-companion-cat { position: relative; display: block; width: 100%; outline: none; border-radius: 12px; }
.cat-companion-cat:focus-visible { outline: 2px solid var(--cat-focus, #5b8def); outline-offset: 4px; }

.cat-companion-bubble {
  --cc-tail: calc(var(--cc-size) * 0.5 - 7px);
  position: absolute; right: 0; bottom: calc(var(--cc-size) * 0.74);
  width: max-content; min-width: calc(var(--cc-size) * 0.5 + 30px); max-width: min(220px, calc(100vw - 2 * var(--cc-offset)));
  box-sizing: border-box; padding: 11px 15px; border-radius: 16px;
  background: var(--cat-bubble-bg, #ffffff); color: var(--cat-bubble-text, #1f2129);
  border: 1px solid var(--cat-bubble-border, rgba(24, 26, 36, 0.12));
  box-shadow: 0 8px 24px rgba(16, 18, 28, 0.12), 0 1px 3px rgba(16, 18, 28, 0.08);
  /* The same on every website, whatever the page around it sets. */
  font: normal 500 0.875rem/1.45 'Google Sans Flex', 'Roboto', system-ui, sans-serif; font-variation-settings: normal;
  letter-spacing: normal; text-transform: none; text-indent: 0; text-align: left; white-space: normal;
  overflow-wrap: break-word; -webkit-hyphens: auto; hyphens: auto; text-wrap: pretty;
  opacity: 0; visibility: hidden; pointer-events: none;
  transform: translateY(8px) scale(0.92); transform-origin: calc(100% - var(--cc-tail)) 100%;
  transition: opacity 0.18s ease, transform 0.28s cubic-bezier(.34, 1.56, .64, 1), visibility 0s linear 0.28s;
}
.cat-companion-bubble.visible { opacity: 1; visibility: visible; transform: none; pointer-events: auto; transition-delay: 0s; }
/* The tail points down at the cat's head. */
.cat-companion-bubble::after {
  content: ''; position: absolute; bottom: -7px; right: var(--cc-tail); width: 12px; height: 12px;
  background: inherit; border: inherit; border-top: 0; border-left: 0; border-bottom-right-radius: 3px;
  transform: rotate(45deg);
}
.cc-left .cat-companion-bubble { right: auto; left: 0; transform-origin: var(--cc-tail) 100%; }
.cc-left .cat-companion-bubble::after { right: auto; left: var(--cc-tail); }
.cat-companion.cat-dark .cat-companion-bubble {
  background: var(--cat-bubble-bg, #1d2029); color: var(--cat-bubble-text, #e9eaf0);
  border-color: var(--cat-bubble-border, rgba(255, 255, 255, 0.12));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), 0 1px 3px rgba(0, 0, 0, 0.3);
}

/* Perched: a zero-height anchor just before an element of the page, so the cat sits on that
   element's top edge, moves with it, and takes no room. */
.cat-companion.cc-perched {
  position: relative; inset: auto; width: auto; height: 0; z-index: 3;
  transform: none; transition: opacity 0.4s ease; pointer-events: none;
}
.cat-companion.cc-perched.visible { opacity: 1; visibility: visible; }
.cat-companion.cc-perched .cat-companion-cat {
  position: absolute; right: 16px; bottom: -25px; width: var(--cc-perch-size, 120px);
}
.cat-companion.cc-perched .cat-companion-bubble { --cc-size: var(--cc-perch-size, 120px); right: 8px; bottom: 58px; }
.cat-companion.cc-perched .cat-companion-bubble::after { right: calc(var(--cc-size) * 0.5 + 1px); }
/* At Christmas the words sit higher, over the Santa hat. */
[data-holiday="christmas"] .cat-companion-bubble { bottom: calc(var(--cc-size) * 0.86); }
[data-holiday="christmas"] .cat-companion.cc-perched .cat-companion-bubble { bottom: 78px; }

@media (prefers-reduced-motion: reduce) {
  .cat-companion, .cat-companion-bubble { transition-duration: 0.01s !important; }
}`;

    let options = { ...DEFAULTS, ...(typeof window.CAT_COMPANION === 'object' && window.CAT_COMPANION) };
    let given = new Set(Object.keys(window.CAT_COMPANION || {})); // set by the site, not defaults
    let root = null, cat = null, bubble = null, started = false, visible = false;
    let life = null, roomQuery = null, observers = [], hideTimer = 0, lastMessage = null;

    function addStyle() {
        if (document.getElementById('cat-companion-style')) return;
        const style = document.createElement('style');
        style.id = 'cat-companion-style';
        style.textContent = STYLE;
        // First in <head>, so the site's own styles win over these at equal specificity.
        document.head.prepend(style);
    }

    // data-* on the element, as options of the same type as the defaults.
    function readAttributes(el) {
        const read = {};
        for (const key of Object.keys(DEFAULTS)) {
            if (key === 'messages' || key === 'annoyedMessages' || !(key in el.dataset)) continue;
            const raw = el.dataset[key].trim();
            const kind = key === 'offset' || key === 'bottom' || key === 'size' || key === 'zIndex' || key === 'minWidth'
                ? 'number' : typeof DEFAULTS[key];
            if (kind === 'number') { if (raw !== '' && !isNaN(raw)) read[key] = Number(raw); }
            else if (kind === 'boolean') read[key] = raw !== 'false' && raw !== '0' && raw !== 'no';
            else read[key] = raw;
        }
        return read;
    }

    function isDark() {
        const how = options.dark;
        if (how === 'dark' || how === true) return true;
        if (how === 'light' || how === false) return false;
        const html = document.documentElement;
        if (how && how !== 'auto') {
            try { return html.matches(how) || !!document.body?.matches(how); } catch (e) { return false; }
        }
        const forced = html.getAttribute('data-theme');
        if (forced === 'dark' || forced === 'light') return forced === 'dark';
        return !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    }
    const paintTheme = () => root?.classList.toggle('cat-dark', isDark());

    // Out of room below minWidth, unless it is perched in the page.
    function watchRoom() {
        if (roomQuery) roomQuery.onchange = null;
        roomQuery = options.minWidth > 0 ? window.matchMedia(`(min-width: ${options.minWidth}px)`) : null;
        const update = () => {
            const away = !!roomQuery && !roomQuery.matches && !root.classList.contains('cc-perched');
            root.classList.toggle('cc-away', away);
            if (away) hush();
            else cat?.catMascot?.wake();
        };
        if (roomQuery) roomQuery.onchange = update;
        update();
    }

    // The options onto the element: corner, sizes, label.
    function apply() {
        if (!root) return;
        if (!options.enabled) { destroy(); return; }
        root.classList.toggle('cc-left', options.position === 'left');
        const px = (name, key) => {
            if (given.has(key) && options[key] != null) root.style.setProperty(name, `${options[key]}px`);
            else root.style.removeProperty(name);
        };
        px('--cc-size', 'size'); px('--cc-offset', 'offset'); px('--cc-bottom', 'bottom');
        root.style.zIndex = given.has('zIndex') && options.zIndex != null ? options.zIndex : '';
        cat.setAttribute('aria-label', options.label);
        cat.catMascot?.setStyle(options.style);
        paintTheme();
        watchRoom();
    }

    function nextMessage() {
        const list = options.messages ?? LINES;
        const say = m => (typeof m === 'function' ? m() : m) || '';
        if (typeof list === 'function') {
            let text = say(list);
            for (let i = 0; i < 3 && text === lastMessage; i++) text = say(list);
            return (lastMessage = text);
        }
        if (!Array.isArray(list) || !list.length) return '';
        let pick, text = '';
        for (let i = 0; i < 6 && !text; i++) {
            do pick = list[Math.floor(Math.random() * list.length)];
            while (pick === lastMessage && list.length > 1);
            lastMessage = pick;
            text = say(pick);
        }
        return text;
    }

    function crossLine(round) {
        const own = options.annoyedMessages;
        if (typeof own === 'function') return own(round) || '';
        const list = Array.isArray(own) && own.length ? own : CROSS[Math.min(round, CROSS.length - 1)];
        let line;
        do line = list[Math.floor(Math.random() * list.length)];
        while (line === lastMessage && list.length > 1);
        return typeof line === 'function' ? line() : line;
    }

    function recall() {
        try {
            const m = JSON.parse(sessionStorage.getItem(MEMORY) || 'null');
            return m && Date.now() - m.at < MEMORY_FOR ? m : null;
        } catch (e) { return null; }
    }
    // On leaving the page: what it was doing, if it was there.
    function remember() {
        try {
            const now = cat?.catMascot?.current;
            if (visible && now?.pose) sessionStorage.setItem(MEMORY, JSON.stringify({ pose: now.pose, left: now.left, at: Date.now() }));
            else sessionStorage.removeItem(MEMORY);
        } catch (e) { /* no storage: it slides in every time */ }
    }

    function hush() {
        clearTimeout(hideTimer);
        bubble?.classList.remove('visible');
    }

    // In the bubble long enough to read: about 60 ms a character, 5 to 12 seconds.
    function say(text) {
        if (!root) return;
        const line = typeof text === 'string' ? text : nextMessage();
        if (!line) return;
        if (typeof text === 'string') lastMessage = text;
        clearTimeout(hideTimer);
        bubble.textContent = line;
        bubble.classList.add('visible');
        hideTimer = setTimeout(hush, Math.min(12000, Math.max(5000, 2000 + line.length * 60)));
    }

    // A press on the cat or its bubble: the next message (none while the cat is annoyed at
    // being pressed too fast; it is ignoring you).
    function pressed() {
        if (cat?.catMascot?.annoyed) return;
        if (options.easterEgg && Math.floor(Math.random() * 10000) === 0) {
            window.open(SURPRISE, '_blank', 'noopener');
            return;
        }
        say();
    }

    function build(el) {
        root = el;
        addStyle();
        life = new AbortController();
        const on = { signal: life.signal };
        // The page has drawn the element already, plainly (fully there, in place). Its styles
        // come in without transitions (cc-init), or taking them on would be a fade out before
        // the slide in: the cat would show, dip and show again.
        root.classList.add('cat-companion', 'cc-init');
        root.classList.toggle('visible', visible);
        bubble = document.createElement('div');
        bubble.id = 'cat-speech-bubble';
        bubble.className = 'cat-companion-bubble';
        bubble.setAttribute('role', 'status');
        bubble.setAttribute('aria-live', 'polite');
        cat = document.createElement('div');
        cat.id = 'cat-image';
        cat.className = 'cat-companion-cat';
        cat.setAttribute('role', 'button');
        cat.tabIndex = 0;
        root.replaceChildren(bubble, cat);
        const back = recall();
        root.classList.toggle('cc-return', !!back);
        const left = typeof back?.left === 'number' ? back.left - (Date.now() - back.at) / 1000 : undefined;
        window.CatMascot.mount(cat, { style: options.style, pose: back?.pose, left });

        // A press on the cat (it bounces, or grumbles if pressed too fast) or its bubble: the next message.
        root.addEventListener('click', pressed, on);
        // Pressed too fast: one cross line (another if it goes on), instead of the next message.
        cat.addEventListener('cat:annoyed', e => say(crossLine(e.detail?.round || 0)), on);
        // A double or triple press selects nothing in the page around it either.
        root.addEventListener('mousedown', e => { if (e.detail > 1) e.preventDefault(); }, on);
        window.addEventListener('pagehide', remember, on);
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') remember(); }, on);
        cat.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            cat.click();
        }, on);
        document.addEventListener('click', e => { if (!root.contains(e.target)) hush(); }, on);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') hush(); }, on);

        // The page's theme can change at any time: a toggle, another tab, the system.
        observers = [document.documentElement, document.body].filter(Boolean).map(node => {
            const watch = new MutationObserver(paintTheme);
            watch.observe(node, { attributes: true, attributeFilter: ['class', 'data-theme'] });
            return watch;
        });
        window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', paintTheme, on);
        apply();
        // Styled now, hidden (reading the style makes the browser settle it); from here on
        // changes animate: the slide in, or the quiet fade back.
        void getComputedStyle(root).opacity;
        root.classList.remove('cc-init');
    }

    function destroy() {
        if (!root) return;
        life?.abort();
        observers.forEach(watch => watch.disconnect());
        if (roomQuery) roomQuery.onchange = null;
        cat?.catMascot?.stop();
        clearTimeout(hideTimer);
        root.remove();
        root = cat = bubble = null;
    }

    function start() {
        if (started) return;
        started = true;
        const el = document.getElementById('cat-companion');
        if (!el) return;
        const attrs = readAttributes(el);
        // The site's script (configure, CAT_COMPANION) wins over the attributes.
        const fromScript = Object.fromEntries([...given].map(k => [k, options[k]]));
        options = { ...DEFAULTS, ...attrs, ...fromScript };
        given = new Set([...Object.keys(attrs), ...given]);
        if (!options.enabled) { el.remove(); return; }
        build(el);
        // Slides in once it has been drawn, so the slide shows.
        if (options.show !== 'manual') requestAnimationFrame(() => requestAnimationFrame(() => api.show()));
    }

    const api = {
        configure(next = {}) {
            Object.keys(next).forEach(k => given.add(k));
            options = { ...options, ...next };
            if (started) apply();
            return api;
        },
        show() {
            visible = true;
            root?.classList.add('visible');
            cat?.catMascot?.wake();
            // Back quietly once; later shows (after a hide) slide in as usual.
            if (root?.classList.contains('cc-return')) setTimeout(() => root?.classList.remove('cc-return'), 400);
            return api;
        },
        hide() { visible = false; hush(); root?.classList.remove('visible'); return api; },
        toggle(on = !visible) { return on ? api.show() : api.hide(); },
        say(text) { say(text); return api; },
        hush() { hush(); return api; },
        // Sits it on the top edge of an element in the page (just before it), and back.
        perch(target) {
            if (!root || !target?.parentNode) return api;
            root.classList.add('cc-perched');
            if (root.nextElementSibling !== target) target.parentNode.insertBefore(root, target);
            watchRoom();
            return api;
        },
        unperch() {
            if (!root) return api;
            root.classList.remove('cc-perched');
            if (root.parentNode !== document.body) document.body.appendChild(root);
            watchRoom();
            return api;
        },
        get element() { return root; },
        get mascot() { return cat?.catMascot || null; },
        get options() { return { ...options }; },
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
    return api;
})();
