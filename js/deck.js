/* The deck of cards on a home page: this website's, and eriseldagoga.com's, which loads this same file.

   The groups are one window of cards that scrolls, one group at a time (its look is "The deck" in the
   css/styles.css of either website). This gives it the places where a swipe comes to rest (every
   group, and in one with more than three cards every card down to the last three), makes what goes
   over an edge smaller and fainter, and adds the arrows, the wheel and the keys. Without it the cards
   are a plain list that scrolls. With one group of up to three cards there is nothing to scroll, and
   no arrows show.

   A page needs only its groups, and a new one is one more <section>:

       <main class="home"> … <div class="button-groups">
           <section aria-labelledby="teaching-title">
               <h2 class="group-title" id="teaching-title">Teaching</h2>
               <div class="button-group"> <a href="…"><div class="group-btn">…</div></a> … </div>
           </section>
       </div></main> */
(() => {
    'use strict';
    const deck = document.querySelector('.home .button-groups');
    if (!deck?.querySelector('section a')) return;
    const page = document.documentElement;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (v) => Math.max(0, Math.min(1, v));

    // For the eye, the finger and the mouse: a screen reader goes from link to link.
    const arrows = document.createElement('div');
    arrows.className = 'deck-arrows';
    arrows.setAttribute('aria-hidden', 'true');
    arrows.innerHTML = [['up', 'M2 6 12 2 22 6'], ['down', 'M2 2 12 6 22 2']].map(([way, d]) =>
        `<button type="button" class="deck-arrow ${way}" tabindex="-1"><svg viewBox="0 0 24 8"><path d="${d}"/></svg></button>`).join('');
    deck.prepend(arrows);
    const [up, down] = arrows.children;

    const groups = [...deck.querySelectorAll('section')].map((box) => ({
        box, title: { el: box.querySelector('.group-title') },
        cards: [...box.querySelectorAll('.button-group a')].map((el) => ({ el })),
        rests: [],
    }));
    let stops = [];                 // px: how far it is scrolled at each place to rest
    let from = 0, to = 0, view = 0; // px: the first card's top and the last one's bottom in the window; how much goes by at once

    const measure = () => {
        const first = groups[0], edge = first.box.offsetTop;
        view = first.box.offsetHeight;
        from = edge + first.title.el.offsetHeight;
        to = edge + view;
        stops = [];
        for (const g of groups) {
            const start = g.box.offsetTop, list = g.cards[0].el.parentElement;
            const more = Math.max(0, g.box.offsetHeight - view), gap = parseFloat(getComputedStyle(list).rowGap) || 0;
            let y = start + g.title.el.offsetHeight;
            for (const c of g.cards) {      // not offsetTop: a card that stays at the edge has another
                c.h = c.el.offsetHeight;
                c.y = y;
                y += c.h + gap;
            }
            g.title.y = start;
            g.at = start - edge;
            g.title.h = g.title.el.offsetHeight;
            // It goes when the last card does
            g.title.goes = start - edge + more + view - g.title.h - g.cards.at(-1).h;
            const at = [...new Set(g.cards.map((c) => c.y - g.cards[0].y))].filter((v) => v < more - 1).concat(more);
            if (at.join() !== g.rests.join()) {
                g.box.querySelectorAll('.deck-stop').forEach((s) => s.remove());
                for (const v of at) {
                    const stop = document.createElement('i');
                    stop.className = 'deck-stop';
                    stop.style.top = `${v}px`;
                    stop.setAttribute('aria-hidden', 'true');
                    g.box.append(stop);
                }
                g.rests = at;
            }
            stops.push(...at.map((v) => start - edge + v));
        }
        // Down to the end of the page, unless it is the page that has to be scrolled there
        const end = page.scrollHeight, top = deck.getBoundingClientRect().top - page.getBoundingClientRect().top;
        const reach = scrolls() ? 0 : Math.max(0, Math.floor(end - top - to - 24));
        deck.style.setProperty('--reach', `${reach}px`);
        open(holder(goal ?? deck.scrollTop));
        paint();
    };
    // A long swipe out of a group comes to rest at the first card of the next one, or at the last ones of
    // the one before, never halfway through it: only the open group has all its places to rest.
    const holder = (y) => groups.filter((g) => g.at <= y + 2).at(-1) ?? groups[0];
    const open = (group) => {
        const on = groups.indexOf(group);
        groups.forEach((g, i) => g.box.querySelectorAll('.deck-stop').forEach((stop, k, all) => {
            stop.classList.toggle('off', i > on ? k > 0 : i < on && k < all.length - 1);
        }));
    };
    let touched = false, still = 0;
    const settle = () => { if (!touched) open(holder(deck.scrollTop)); };
    deck.addEventListener('touchstart', () => { touched = true; }, { passive: true });
    for (const end of ['touchend', 'touchcancel']) deck.addEventListener(end, (e) => { touched = e.touches.length > 0; }, { passive: true });
    const scrolls = () => page.scrollHeight > window.innerHeight + 1;

    // One step: the next group, or three more rows of a long one
    let goal = null;                // px: where it is on its way to
    const go = (y) => { goal = y; open(holder(y)); deck.scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' }); };
    deck.addEventListener('scrollend', () => { goal = null; settle(); });
    const next = (way) => {
        const at = goal ?? deck.scrollTop, on = stops.filter((s) => (s - at) * way > 4);
        const near = on.filter((s) => Math.abs(s - at) <= view + 4);
        return way > 0 ? near.at(-1) ?? on[0] : near[0] ?? on.at(-1);
    };
    const step = (way) => { const y = next(way); if (y !== undefined) go(y); return y !== undefined; };
    const fade = (c, gone) => {
        gone = gone < 0.04 ? 0 : clamp(gone); // at rest a card can be a px off its place
        if (gone === c.gone) return;
        c.gone = gone;
        c.el.style.opacity = gone ? 1 - gone : '';
        c.el.style.transform = gone && !calm.matches ? `scale(${1 - 0.14 * gone})` : '';
        c.el.style.pointerEvents = gone > 0.4 ? 'none' : ''; // no click on what is not to be seen
        c.el.style.zIndex = gone ? 0 : '';                   // under the one that comes over it, also with the pointer on it
    };
    const paint = () => {
        const at = deck.scrollTop;
        groups.forEach((g, i) => {
            const last = i === groups.length - 1;
            fade(g.title, Math.max(last ? 0 : (at - g.title.goes) / 18, (g.title.y - at + g.title.h - to) / g.title.h));
            for (const c of g.cards) fade(c, Math.max((from - (c.y - at)) / c.h, (c.y - at + c.h - to) / c.h));
        });
        // The arrows are out of the way while cards go by
        arrows.style.opacity = clamp(1.2 - Math.min(...stops.map((s) => Math.abs(s - at))) / 24);
        up.hidden = at < stops[0] + view / 3;
        down.hidden = at > stops.at(-1) - view / 3;
        for (const [arrow, way] of [[up, -1], [down, 1]]) { // where it goes to
            const y = next(way), g = y === undefined ? null : holder(y);
            const name = g ? g.title.el.textContent.trim() : '';
            if (arrow.title !== name) arrow.title = name;
        }
    };
    let asked = 0;
    deck.addEventListener('scroll', () => {
        asked ||= requestAnimationFrame(() => { asked = 0; paint(); });
        clearTimeout(still);
        still = setTimeout(settle, 250);        // where a browser has no scrollend yet
    }, { passive: true });

    down.addEventListener('click', () => step(1));
    up.addEventListener('click', () => step(-1));

    // The wheel: a notch, or one stroke on a trackpad, is one step, however hard it is, and what a
    // trackpad still sends after the fingers have left it is no other. Where the whole page is
    // seen there is nothing else to scroll, so it works all over it; otherwise only over the cards,
    // and at their end the page goes on.
    const wheel = { last: 0, size: 0, sum: 0, until: 0, ours: false };
    window.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
        const by = e.deltaY * [1, 33, window.innerHeight][e.deltaMode], size = Math.abs(by), way = Math.sign(by), now = e.timeStamp;
        const turned = wheel.sum * way < 0, fresh = now - wheel.last > 160;
        if (fresh || turned) {
            wheel.sum = wheel.size = 0;
            if (fresh) wheel.until = 0;
            if (fresh || !wheel.ours) wheel.ours = !scrolls() || (deck.contains(e.target) && next(way) !== undefined);
        }
        const before = wheel.size;
        wheel.last = now;
        wheel.size = before ? before + (size - before) * 0.4 : size;
        if (!wheel.ours) return;
        e.preventDefault();
        if (now < wheel.until) { wheel.sum = way * 0.001; return; }
        // A stroke that dies away gets no second step; a notch (always the same) or a new stroke does.
        const again = !wheel.until || (size >= 90 && Math.abs(size - before) < 1) || size > before * 1.6 + 4;
        if (!again) return;
        wheel.sum += by;
        if (Math.abs(wheel.sum) < 20) return;
        wheel.sum = way * 0.001;
        wheel.until = now + 420;
        step(way);
    }, { passive: false });

    // The keys, where the page itself has no use for them
    window.addEventListener('keydown', (e) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || scrolls()) return;
        const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
        if (way) { e.preventDefault(); if (!e.repeat) step(way); }
        else if (e.key === 'Home') go(stops[0]);
        else if (e.key === 'End') go(stops.at(-1));
    });
    // The keyboard's link comes into the window.
    deck.addEventListener('focusin', (e) => {
        const c = groups.flatMap((g) => g.cards).find((o) => o.el.contains(e.target));
        const seen = (s) => c.y - s >= from - 2 && c.y - s + c.h <= to + 2;
        if (c && !seen(goal ?? deck.scrollTop)) go(stops.find(seen) ?? stops[0]);
    });

    measure();
    // Back from one of the links, or after a reload: at the group that was open
    const KEY = 'deck', came = performance.getEntriesByType?.('navigation')[0]?.type;
    try {
        if (came === 'back_forward' || came === 'reload') {
            const y = Number(sessionStorage.getItem(KEY)) || 0;
            open(holder(y));
            deck.scrollTop = y;
        }
        window.addEventListener('pagehide', () => { try { sessionStorage.setItem(KEY, Math.round(deck.scrollTop)); } catch (e) { /* not kept */ } });
    } catch (e) { /* at the first one */ }
    settle();
    paint();
    if (window.ResizeObserver) {
        const ro = new ResizeObserver(measure);
        ro.observe(document.body);
        groups.forEach((g) => ro.observe(g.box));
    }
    window.addEventListener('resize', measure);
})();
