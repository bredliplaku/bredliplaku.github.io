        /* === SMART BUTTON GROUP ROW DETECTION === */
        function updateButtonGroupRadii() {
            document.querySelectorAll('.button-group').forEach(group => {
                const buttons = Array.from(group.querySelectorAll('.group-btn'));
                if (!buttons.length) return;

                // Clear previous classes
                buttons.forEach(btn => {
                    btn.classList.remove('first-in-row', 'last-in-row', 'only-in-row');
                });

                // Group buttons by visual row (same offsetTop)
                let rows = [];
                let currentRow = [buttons[0]];
                let currentTop = buttons[0].offsetTop;

                for (let i = 1; i < buttons.length; i++) {
                    const btn = buttons[i];
                    if (Math.abs(btn.offsetTop - currentTop) < 4) {
                        // Same row (4px tolerance for sub-pixel differences)
                        currentRow.push(btn);
                    } else {
                        rows.push(currentRow);
                        currentRow = [btn];
                        currentTop = btn.offsetTop;
                    }
                }
                rows.push(currentRow);

                // Apply row-aware classes
                rows.forEach(row => {
                    if (row.length === 1) {
                        row[0].classList.add('only-in-row');
                    } else {
                        row[0].classList.add('first-in-row');
                        row[row.length - 1].classList.add('last-in-row');
                    }
                });
            });
        }

        /* === STORAGE ===
           localStorage throws when site data is blocked; the theme should still
           work for the visit, just without being remembered. */
        const storage = {
            get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
            set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* not persisted */ } },
        };

        /* === THEME ===
           The preference is shared by every page of the site, so this page
           can't assume it is the only place it changes. */
        const THEME_KEY = 'theme-preference';
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
        const savedTheme = () => {
            const pref = storage.get(THEME_KEY);
            return pref === 'light' || pref === 'dark' ? pref : 'auto';
        };

        // Puts a preference on the page — the attribute the stylesheets key
        // off, the browser-chrome colour, and the toggle's icon and label.
        // Saving is separate, so following a change made elsewhere doesn't
        // write it straight back.
        function applyTheme(pref) {
            const html = document.documentElement;
            if (pref === 'auto') html.removeAttribute('data-theme');
            else html.setAttribute('data-theme', pref);

            const isDark = pref === 'dark' || (pref === 'auto' && systemDark.matches);
            document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
            const meta = document.createElement('meta');
            meta.name = 'theme-color';
            meta.content = isDark ? '#0c0e14' : '#ffffff';
            document.head.appendChild(meta);

            const btn = document.getElementById('theme-toggle');
            if (!btn) return;
            document.querySelector('#theme-toggle-icon use')?.setAttribute('href', `#i-theme-${pref}`);
            const label = pref.charAt(0).toUpperCase() + pref.slice(1);
            btn.setAttribute('aria-label', `Theme: ${label}`);
            btn.title = `Theme: ${label}`;
        }

        function setupTheme() {
            const btn = document.getElementById('theme-toggle');
            if (btn) {
                // Auto → whichever theme the system *isn't* → auto, so every
                // click visibly changes something. A saved choice that has
                // since come to match the system counts as auto.
                btn.addEventListener('click', () => {
                    const sys = systemDark.matches ? 'dark' : 'light';
                    const pref = savedTheme();
                    const next = pref === 'auto' || pref === sys ? (sys === 'dark' ? 'light' : 'dark') : 'auto';
                    storage.set(THEME_KEY, next);
                    // One theme fades into the other, where the browser can do that.
                    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                        document.startViewTransition(() => applyTheme(next)).ready.catch(() => { });
                    } else {
                        applyTheme(next);
                    }
                });
            }

            systemDark.addEventListener('change', () => {
                if (savedTheme() === 'auto') applyTheme('auto');
            });
            // Changed in another tab.
            window.addEventListener('storage', (e) => {
                if (e.key === THEME_KEY) applyTheme(savedTheme());
            });
            // Changed on another page, then Back: the browser restores this
            // page from its back-forward cache exactly as it was left, old
            // theme included, without running any of it again.
            window.addEventListener('pageshow', (e) => {
                if (e.persisted) applyTheme(savedTheme());
            });

            applyTheme(savedTheme());
        }

        /* === CAT COMPANION ===
           The cat itself, its bubble and when it shows are js/cat-companion.js (shared with the
           other websites, set up by #cat-companion in index.html); this is what it says here. */
        const catMessages = [
            "Psst. I helped build this site... mostly by sitting on the keyboard.",
            "I've knocked all the pens off the desk. My work here is done.",
            "I'm not sleeping, I'm compiling. It's a very complex process.",
            "The box this computer came in was far more interesting than the computer itself.",
            "Oh, were you using this piece of paper? It looked like it desperately needed to be on the floor.",
            "I've conducted extensive stress tests on that chair you're sitting in. It's... adequate.",
            "Some call it mischief, I call it 'unsolicited quality assurance testing'.",
            "That houseplant looked at me funny. It had to go.",
            "My human thinks they're in charge. It's quite adorable, isn't it?",
            "Just so we're clear, this is my flat. I just let the human pay the rent.",
            "I have a doctorate in Napping from the University of Sunbeams. What's your excuse?",
            "My schedule today: 10:00 nap, 11:00 pre-lunch nap, 12:00 lunch, 14:00 post-lunch nap...",
            "I'm not ignoring you, I'm simply in energy-saving mode.",
            "Of course, I understand thermodynamics. A lap is warm (ΔQ > 0), the floor is not.",
            "The human went to university; I mastered structural engineering by finding the single weakest point of a cardboard box.",
            "My food bowl is only 98% full. I consider this a catastrophic failure of service.",
            "I see you have a biscuit. I also like biscuits. We should have a chat. 🧐",
            "A sunbeam has appeared 2 metres to my left. I must relocate immediately. This is not a drill.",
            "The sound of a snack packet rustling from another room? I can get there in 2.7 seconds. Olympic-level.",
            // A function is worked out when it's said — a cat this precise
            // shouldn't be stuck at one time of day.
            () => `It is precisely ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. Are you aware of the critically low biscuit levels?`,
            "I'm powered by a complex algorithm of treats and head scratches.",
            "Welcome! Don't mind me, I'm just supervising the human.",
            "If you scroll too fast, I'm going to try and catch your mouse cursor.",
            "Go on, try to click me again. I dare you.",
            "Are you still here? Impressive focus for a human.",
            "Don't tell anyone, but I'm the real reason this website is so purr-fect.",
            "I've reviewed your user session. My analysis indicates a severe lack of attention being paid to me.",
            "I've sent a few emails on your behalf. They mostly say 'sdfghjkl;'. You're welcome.",
            "Alright? Just having a little rest before my next big rest.",
            "Blimey, that's a lot of reading. My eyes are tired just looking at it.",
            "Was that a bird? Sorry, I lost my train of thought. What were we talking about?",
            "They say curiosity killed the cat, but satisfaction brought it back. That's why I get nine lives. 😉",
            "The human's typing is so loud. It's putting me off my afternoon slumber.",
            "Right, that's enough screen time for one day. Where's the telly remote?",
            "Click on the ground down there. Go on. The buildings can take it.",
            "See those little dots on the beams? Plastic hinges. The building isn't broken, it's being clever.",
            "I've inspected every storey of this city. The best windowsill is on the ninth floor.",
            "Kalofsh një ditë të bukur!"
        ];
        window.CatCompanion?.configure({ messages: catMessages });

        /* === YEAR === */
        function updateYear() {
            const el = document.getElementById('currentYear');
            if (el) el.textContent = new Date().getFullYear();
        }

        /* === CONTACT ===
           The link opens the visitor's mail app. Where there is none nothing would seem to happen,
           so the address is copied too, and the link says so for a moment. Where it cannot be
           copied (inside some apps) the link shows it, for longer. */
        function setupContact() {
            const link = document.getElementById('contact');
            if (!link) return;
            const label = link.querySelector('.contact-label');
            const usual = label.textContent;
            let timer;
            const reset = () => {
                clearTimeout(timer);
                label.textContent = usual;
                link.classList.remove('says', 'shows');
            };
            link.addEventListener('click', async () => {
                let copied = true;
                try { await navigator.clipboard.writeText(link.href.replace('mailto:', '')); } catch (e) { copied = false; }
                reset();
                if (copied) label.textContent = 'Address copied';
                link.classList.add(copied ? 'says' : 'shows');
                timer = setTimeout(reset, copied ? 2500 : 8000);
            });
        }

        /* === THE DECK ===
           The groups are one window of cards that scrolls (css/styles.css): this gives it the places
           where a swipe comes to rest (every group, and in one with more than three rows every row down
           to the last three), makes what goes over an edge smaller and fainter, and adds the arrows, the
           wheel and the keys. Without it the cards are a plain list that scrolls. */
        function setupDeck() {
            const deck = document.querySelector('.home .button-groups');
            if (!deck) return;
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
                cards: [...box.querySelectorAll('.button-group a, .portfolio li')].map((el) => ({ el })),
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
                    const across = Math.max(1, Math.round(list.offsetWidth / g.cards[0].el.offsetWidth)); // three in the grid
                    let y = start + g.title.el.offsetHeight;
                    g.cards.forEach((c, i) => {     // not offsetTop: a card that stays at the edge has another
                        c.h = c.el.offsetHeight;
                        c.y = y;
                        if ((i + 1) % across === 0) y += c.h + gap;
                    });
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
                paint();
            };
            const scrolls = () => page.scrollHeight > window.innerHeight + 1;

            // One step: the next group, or three more rows of a long one
            let goal = null;                // px: where it is on its way to
            const go = (y) => { goal = y; deck.scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' }); };
            deck.addEventListener('scrollend', () => { goal = null; });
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
                    const y = next(way), g = y === undefined ? null : groups.filter((o) => o.at <= y + 2).at(-1);
                    const name = g ? g.title.el.textContent.trim() : '';
                    if (arrow.title !== name) arrow.title = name;
                }
            };
            let asked = 0;
            deck.addEventListener('scroll', () => {
                asked ||= requestAnimationFrame(() => { asked = 0; paint(); });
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
                if (came === 'back_forward' || came === 'reload') deck.scrollTop = Number(sessionStorage.getItem(KEY)) || 0;
                window.addEventListener('pagehide', () => { try { sessionStorage.setItem(KEY, Math.round(deck.scrollTop)); } catch (e) { /* not kept */ } });
            } catch (e) { /* at the first one */ }
            paint();
            if (window.ResizeObserver) {
                const ro = new ResizeObserver(measure);
                ro.observe(document.body);
                groups.forEach((g) => ro.observe(g.box));
            }
            window.addEventListener('resize', measure);
        }

        /* === INIT === */
        document.addEventListener('DOMContentLoaded', function () {
            updateYear();
            setupTheme();
            setupContact();
            setupDeck();
            updateButtonGroupRadii();
            // Rows can change without the window changing: the web font may arrive
            // after this and widen the buttons.
            if (window.ResizeObserver) {
                const ro = new ResizeObserver(updateButtonGroupRadii);
                document.querySelectorAll('.button-group').forEach(g => ro.observe(g));
            } else {
                window.addEventListener('resize', updateButtonGroupRadii);
            }
        });
