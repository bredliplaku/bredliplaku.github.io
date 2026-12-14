// ==UserScript==
// @name         EIS Enhancer
// @namespace    https://bredliplaku.com/
// @version      6.5
// @description  Automatically enhance EIS and log in with your preferred method.
// @author       Bredli Plaku
// @updateURL    https://github.com/bredliplaku/bredliplaku.github.io/raw/refs/heads/main/projects/EIS_enhancer.user.js
// @downloadURL  https://github.com/bredliplaku/bredliplaku.github.io/raw/refs/heads/main/projects/EIS_enhancer.user.js
// @icon         https://raw.githubusercontent.com/bredliplaku/bredliplaku.github.io/refs/heads/main/miscellaneous/EPOKA_icon.png
// @match        https://eis.epoka.edu.al/*
// @match        https://accounts.google.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // ************************************************************************
    // Login Preferences (Tampermonkey Menu UI)
    // ************************************************************************

    const loginMethod = GM_getValue('eis_login_method', 'google');
    const targetEmail = GM_getValue('eis_google_email', '');

    GM_registerMenuCommand('🌐 Login with Google', () => {
        const currentEmail = GM_getValue('eis_google_email', '');
        const input = prompt('Enter the Google email address to auto-select:', currentEmail);

        if (input !== null) {
            GM_setValue('eis_google_email', input.trim().toLowerCase());
            GM_setValue('eis_login_method', 'google');

            if (window.location.hostname === 'eis.epoka.edu.al') {
                window.location.href = 'https://eis.epoka.edu.al/logout';
            }
        }
    });

    GM_registerMenuCommand('🔑 Login with username', () => {
        GM_setValue('eis_login_method', 'credentials');
        if (window.location.hostname === 'eis.epoka.edu.al') {
            window.location.href = 'https://eis.epoka.edu.al/logout';
        }
    });

    // ************************************************************************
    // Google Account Chooser Automation (accounts.google.com)
    // ************************************************************************
    if (window.location.hostname === 'accounts.google.com') {
        // SAFETY GUARD: Only run if the current page URL explicitly points to EIS OAuth parameters
        if (!window.location.href.includes('eis.epoka.edu.al')) {
            return;
        }

        const savedEmail = targetEmail.trim().toLowerCase();
        if (!savedEmail) return;

        let hasSelected = false;

        const selectAccount = () => {
            if (hasSelected) return true;

            // 1. Check for standard identifier and email attributes
            const targetEl = document.querySelector(
                `[data-identifier="${savedEmail}"], [data-email="${savedEmail}"]`
            );

            if (targetEl) {
                const clickable = targetEl.closest('[role="link"], [role="button"], li, div[data-profile-identifier]') || targetEl;
                hasSelected = true;
                clickable.click();
                return true;
            }

            // 2. Fallback: Check inner text for the email string
            const elements = document.querySelectorAll('div, span, p');
            for (let i = 0; i < elements.length; i++) {
                const el = elements[i];
                if (el.children.length === 0 && el.textContent.trim().toLowerCase() === savedEmail) {
                    const clickable = el.closest('[role="link"], [role="button"], li') || el;
                    hasSelected = true;
                    clickable.click();
                    return true;
                }
            }

            return false;
        };

        const googleObserver = new MutationObserver((_, obs) => {
            if (selectAccount()) {
                obs.disconnect();
            }
        });

        googleObserver.observe(document.documentElement, {
            childList: true,
            subtree: true
        });

        // Safety timeout to avoid lingering observers
        setTimeout(() => googleObserver.disconnect(), 8000);
        return;
    }

    // ************************************************************************
    // Font Awesome 7.2.0 Injection: OFF, EIS's own icons are used.
    // To bring it back, uncomment this block, solidifyIcons below and the two
    // solidifyIcons() calls further down.
    // ************************************************************************
    // const fontAwesomeURL = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7/css/all.min.css";
    // const faShimsURL = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7/css/v4-shims.min.css";
    //
    // if (!document.querySelector('link[href="' + fontAwesomeURL + '"]')) {
    //     const faLink = document.createElement("link");
    //     faLink.rel = "stylesheet";
    //     faLink.href = fontAwesomeURL;
    //     document.head.appendChild(faLink);
    // }
    //
    // if (!document.querySelector('link[href="' + faShimsURL + '"]')) {
    //     const shimsLink = document.createElement("link");
    //     shimsLink.rel = "stylesheet";
    //     shimsLink.href = faShimsURL;
    //     document.head.appendChild(shimsLink);
    // }

    // ************************************************************************
    // Force Font Awesome 7 Icons to be Solid: OFF, goes with the block above.
    // ************************************************************************
    // function solidifyIcons() {
    //     document.querySelectorAll('i[class*="fa"]:not(.btn i):not(.header .navbar-nav i)').forEach(icon => {
    //         if (icon.classList.contains('far')) {
    //             icon.classList.remove('far');
    //             icon.classList.add('fas');
    //         }
    //         if (icon.classList.contains('fa-regular')) {
    //             icon.classList.remove('fa-regular');
    //             icon.classList.add('fa-solid');
    //         }
    //         Array.from(icon.classList).forEach(cls => {
    //             if (cls.endsWith('-o')) {
    //                 icon.classList.remove(cls);
    //                 icon.classList.add(cls.slice(0, -2));
    //                 icon.classList.add('fas');
    //             }
    //         });
    //     });
    //
    //     document.querySelectorAll('.header .navbar-nav i.fa-bell, .header .navbar-nav i.fa-solid.fa-bell').forEach(icon => {
    //         icon.classList.remove('fas', 'fa-solid', 'fa-bell');
    //         icon.classList.add('fa-regular', 'fa-bell', 'fa-bell-o');
    //     });
    // }

    // ************************************************************************
    // Update Page Title & Text
    // ************************************************************************
    function updatePageTitle() {
        // Look for form-header-title first, then fallback to page-title
        const headerElement = document.querySelector('h3.form-header-title') || document.querySelector('h3.page-title');

        // If the header isn't rendered yet, bail out completely
        // to prevent flashing the default title intermediate state.
        if (!headerElement) return;

        let extractedText = '';
        for (let i = 0; i < headerElement.childNodes.length; i++) {
            if (headerElement.childNodes[i].nodeType === Node.TEXT_NODE) {
                extractedText += headerElement.childNodes[i].textContent;
            }
        }

        extractedText = extractedText.trim().replace(/\s+/g, ' ');

        if (extractedText.length > 0) {
            let newTitle = extractedText.replace(/\bEpoka\b/gi, 'EPOKA');
            if (document.title !== newTitle) {
                document.title = newTitle;
            }
        }
    }

    // ************************************************************************
    // American → British English Spelling
    // ************************************************************************
    const britishSpellings = {
        advisor: 'adviser', advisors: 'advisers', advisorship: 'advisership', advisorships: 'adviserships',
        enroll: 'enrol', enrolls: 'enrols', enrollment: 'enrolment', enrollments: 'enrolments',
        program: 'programme', programs: 'programmes',
        center: 'centre', centers: 'centres', centered: 'centred',
        color: 'colour', colors: 'colours', colored: 'coloured', colorful: 'colourful',
        behavior: 'behaviour', behaviors: 'behaviours', behavioral: 'behavioural',
        honor: 'honour', honors: 'honours', honored: 'honoured',
        favor: 'favour', favors: 'favours', favorite: 'favourite', favorites: 'favourites', favorable: 'favourable',
        labor: 'labour', endeavor: 'endeavour', endeavors: 'endeavours',
        neighbor: 'neighbour', neighbors: 'neighbours', neighborhood: 'neighbourhood',
        humor: 'humour', rumor: 'rumour',
        counselor: 'counsellor', counselors: 'counsellors', counseling: 'counselling', counseled: 'counselled',
        catalog: 'catalogue', catalogs: 'catalogues',
        defense: 'defence', defenses: 'defences', offense: 'offence', offenses: 'offences',
        canceled: 'cancelled', canceling: 'cancelling',
        labeled: 'labelled', labeling: 'labelling',
        modeled: 'modelled', modeling: 'modelling',
        traveled: 'travelled', traveling: 'travelling', traveler: 'traveller', travelers: 'travellers',
        fulfill: 'fulfil', fulfills: 'fulfils', fulfillment: 'fulfilment',
        installment: 'instalment', installments: 'instalments',
        acknowledgment: 'acknowledgement', acknowledgments: 'acknowledgements',
        practiced: 'practised', practicing: 'practising',
        skillful: 'skilful', gray: 'grey'
    };

    // -ize / -yze families (organize, organization, organizer, ...) → -ise / -yse
    const izeStems = [
        'organ', 'recogn', 'real', 'author', 'priorit', 'final', 'summar', 'minim', 'maxim', 'custom',
        'optim', 'special', 'standard', 'categor', 'util', 'apolog', 'emphas', 'synchron', 'initial',
        'normal', 'personal', 'visual', 'memor', 'critic', 'character', 'general', 'civil', 'local',
        'global', 'harmon', 'legal', 'modern', 'stabil', 'symbol', 'familiar', 'capital', 'digit',
        'central', 'mobil', 'public', 'random', 'rational', 'social', 'subsid', 'international',
        'hypothes', 'synthes', 'sympath', 'jeopard', 'privat'
    ];
    const izeSuffixes = ['ize', 'izes', 'ized', 'izing', 'izer', 'izers', 'ization', 'izations', 'izational'];
    izeStems.forEach(stem => izeSuffixes.forEach(suffix => {
        britishSpellings[stem + suffix] = stem + suffix.replace('z', 's');
    }));
    ['anal', 'paral', 'catal'].forEach(stem => ['yze', 'yzes', 'yzed', 'yzing', 'yzer', 'yzers'].forEach(suffix => {
        britishSpellings[stem + suffix] = stem + suffix.replace('z', 's');
    }));

    const britishRegex = new RegExp(`\\b(?:${Object.keys(britishSpellings).join('|')})\\b`, 'gi');

    // Preserve the casing of the original word (ADVISOR → ADVISER, Advisor → Adviser)
    function matchCase(source, target) {
        if (source === source.toUpperCase()) return target.toUpperCase();
        if (source[0] === source[0].toUpperCase()) return target[0].toUpperCase() + target.slice(1);
        return target;
    }

    function localiseText(text) {
        return text
            .replace(/\bEpoka\b/g, 'EPOKA')
            .replace(britishRegex, word => matchCase(word, britishSpellings[word.toLowerCase()]));
    }

    // Never touch code, styles or editable content (would alter what the user submits)
    const skipSelector = 'script, style, noscript, textarea, code, pre';

    // The parser streams a <style>/<script> body in as its own text node, so the
    // observer must also check where a node lands, not just the node itself
    // (otherwise "color" → "colour" and "center" → "centre" break the page's CSS/JS)
    function isInsideSkipped(target) {
        return target.nodeType === Node.ELEMENT_NODE &&
            (target.closest(skipSelector) !== null || target.isContentEditable);
    }

    function localiseNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            if (node.parentNode && isInsideSkipped(node.parentNode)) return;
            const updated = localiseText(node.textContent);
            if (updated !== node.textContent) node.textContent = updated;
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.matches(skipSelector) || node.isContentEditable) return;

            // An <option> without a value submits its text, so pin the original first
            if (node.tagName === 'OPTION' && !node.hasAttribute('value')) {
                node.setAttribute('value', node.text);
            }

            ['placeholder', 'title'].forEach(attr => {
                const value = node.getAttribute(attr);
                if (value) {
                    const updated = localiseText(value);
                    if (updated !== value) node.setAttribute(attr, updated);
                }
            });

            node.childNodes.forEach(child => localiseNode(child));
        }
    }

    // Run body text replacement immediately
    if (document.body) {
        localiseNode(document.body);
        // solidifyIcons();
    }

    // Use a high-level observer on documentElement to catch headers as early as possible
    const observer = new MutationObserver((mutations) => {
        let shouldProcess = false;
        mutations.forEach(mutation => {
            if (mutation.addedNodes.length > 0) {
                if (!isInsideSkipped(mutation.target)) {
                    mutation.addedNodes.forEach(node => localiseNode(node));
                }
                shouldProcess = true;
            }
        });
        if (shouldProcess) {
            // solidifyIcons();
            updatePageTitle(); // Tries to apply the dynamic title the exact millisecond the header drops
        }
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });

    // ************************************************************************
    // DOM Ready Behaviours (Theme Settings & Smart Cache Collapsers)
    // ************************************************************************
    document.addEventListener('DOMContentLoaded', () => {
        updatePageTitle();

        // 1. Force Sidebar Theme to 'Fixed'
        // Added a short timeout so the site's native JS is ready to catch the event
        setTimeout(() => {
            const sidebarOption = document.querySelector('.sidebar-option');
            if (sidebarOption && sidebarOption.value !== 'fixed') {
                sidebarOption.value = 'fixed';
                sidebarOption.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, 150);

        // 2. Course Collapsers
        if (window.location.pathname.startsWith('/lectcourses')) {
            const targetCourses = [
                'CE 366', 'CE 388', 'BAFAL 309', 'BAFAL 302', 'BAFAL 304', 'BUS 309',
                'BINF 304', 'BINF 302', 'BUS 302', 'BUS 304', 'ECO 309', 'ECO 302',
                'ECO 304', 'IML 302', 'IML 304', 'CEN 351', 'CEN 390', 'CEN 399',
                'ECE 351', 'ECE 390', 'ECE 399', 'CEN 348', 'ARCH 310', 'ARCH 409',
                'PIR 309', 'PIR 300', 'PIR 316', 'LAW 502'
            ];

            const courses = document.querySelectorAll('.portlet.course');
            courses.forEach(course => {
                const caption = course.querySelector('.portlet-title .caption');
                if (!caption) return;

                const captionText = caption.textContent.trim();
                // Create a unique key for local storage based on the course name
                const cacheKey = `eis_course_state_${captionText}`;

                const toggleBtn = course.querySelector('.portlet-title .tools a.collapse, .portlet-title .tools a.expand');
                const body = course.querySelector('.portlet-body');

                if (!toggleBtn || !body) return;

                // 1. Determine if it falls under the default auto-collapse list
                const isTargetCourse = targetCourses.some(code => captionText.includes(code));

                // 2. Read the user's manual preference from the cache
                const cachedState = localStorage.getItem(cacheKey);

                let shouldCollapse = false;
                if (cachedState === 'collapsed') {
                    shouldCollapse = true;
                } else if (cachedState === 'expanded') {
                    shouldCollapse = false;
                } else {
                    shouldCollapse = isTargetCourse; // Fallback to default if no cache exists
                }

                // 3. Apply the initial state
                if (shouldCollapse) {
                    toggleBtn.classList.remove('collapse');
                    toggleBtn.classList.add('expand');
                    body.style.display = 'none';
                } else {
                    toggleBtn.classList.remove('expand');
                    toggleBtn.classList.add('collapse');
                    body.style.display = '';
                }

                // 4. Listen for user clicks to save future preferences
                toggleBtn.addEventListener('click', () => {
                    // Small delay ensures we read the updated class after the site's own script fires
                    setTimeout(() => {
                        const isNowCollapsed = toggleBtn.classList.contains('expand');
                        localStorage.setItem(cacheKey, isNowCollapsed ? 'collapsed' : 'expanded');
                    }, 100);
                });
            });
        }
    });

    // ************************************************************************
    // Automatic Clicks on Login Buttons for EIS
    // ************************************************************************
    if (window.location.pathname === '/login') {
        if (loginMethod === 'google') {
            const loginInterval = setInterval(() => {
                const loginLink = document.querySelector('a.btn.blue.btn-block[href="/connect/google"]');
                if (loginLink) {
                    sessionStorage.setItem('eis_auto_login', 'true');
                    loginLink.click();
                    clearInterval(loginInterval);
                }
            }, 100);
        } else if (loginMethod === 'credentials') {
            const formObserver = new MutationObserver((_, obs) => {
                const expandLink = document.querySelector('.tools a.expand');
                if (expandLink) {
                    const portlet = expandLink.closest('.portlet');
                    if (portlet) {
                        const body = portlet.querySelector('.portlet-body');
                        if (body) {
                            body.style.setProperty('display', 'block', 'important');
                            expandLink.classList.remove('expand');
                            expandLink.classList.add('collapse');
                        }
                    }
                    obs.disconnect();
                }
            });

            formObserver.observe(document.documentElement, { childList: true, subtree: true });

            const loginInterval = setInterval(() => {
                const greenButton = document.querySelector('button.btn.green.pull-right');
                const usernameField = document.querySelector('input[name="username"], input[type="text"]');
                const passwordField = document.querySelector('input[name="password"], input[type="password"]');

                if (greenButton && greenButton.offsetParent !== null) {
                    const isUsernameFilled = usernameField && (usernameField.value.trim() !== '' || usernameField.matches(':-webkit-autofill'));
                    const isPasswordFilled = passwordField && (passwordField.value.trim() !== '' || passwordField.matches(':-webkit-autofill'));

                    if (isUsernameFilled && isPasswordFilled) {
                        sessionStorage.setItem('eis_auto_login', 'true');
                        greenButton.click();
                        clearInterval(loginInterval);
                    }
                }
            }, 100);
        }
    }

    // Auto-click login button on /switchrole page
    if (window.location.pathname === '/switchrole') {
        if (sessionStorage.getItem('eis_auto_login') === 'true') {
            const roleInterval = setInterval(() => {
                const loginButton = document.querySelector('button.btn.green.pull-right');
                if (loginButton) {
                    sessionStorage.removeItem('eis_auto_login');
                    loginButton.click();
                    clearInterval(roleInterval);
                }
            }, 100);
        }
    }
})();
