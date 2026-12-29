/* Krystof Penka, profile page.
   Small jobs, no libraries: the theme button, colouring Power Fx, the controls on
   the contact card, the Copy buttons, the "updated" date, and counting which
   contact links get used. The page works without any of it. */

(function () {
    'use strict';

    var root = document.documentElement;
    var calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function remember(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
    }

    function recall(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    /* ---------- Theme button ----------
       The script in the head of index.html has already set data-theme. */

    var themeButton = document.getElementById('theme-toggle');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
    var themeChosen = recall('theme') === 'light' || recall('theme') === 'dark';

    function applyTheme(theme) {
        root.dataset.theme = theme;
        themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
        if (themeChosen) {
            // the browser bar on phones follows the device setting unless told otherwise
            var paper = getComputedStyle(root).getPropertyValue('--paper').trim();
            Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (meta) {
                meta.setAttribute('content', paper);
            });
        }
    }

    themeButton.addEventListener('click', function () {
        var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        themeChosen = true;
        remember('theme', next);
        if (document.startViewTransition && !calmMotion.matches) {
            document.startViewTransition(function () { applyTheme(next); });
        } else {
            applyTheme(next);
        }
    });

    // follow the device when it changes, unless the visitor has chosen a theme here
    prefersDark.addEventListener('change', function (event) {
        if (!themeChosen) { applyTheme(event.matches ? 'dark' : 'light'); }
    });

    applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');

    /* ---------- Power Fx colouring ---------- */

    var TOKEN = new RegExp([
        '(\\/\\/[^\\n]*)',                                      // 1 comment
        '("(?:[^"\\n]|"")*")',                                  // 2 string
        '\\b(true|false)\\b',                                   // 3 boolean
        '([A-Za-z_]\\w*(?:\\.[A-Za-z_]\\w*)*)(?=\\s*\\()',      // 4 function call
        '(\\|\\||&&|[=&])'                                      // 5 operator
    ].join('|'), 'g');
    var TOKEN_CLASS = [null, 'comment', 'string', 'bool', 'fn', 'op'];

    function escapeHtml(text) {
        return text.replace(/[&<>]/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch];
        });
    }

    function colourFx(source) {
        var html = '';
        var last = 0;
        var match;
        TOKEN.lastIndex = 0;
        while ((match = TOKEN.exec(source))) {
            var kind = 1;
            while (match[kind] === undefined) { kind += 1; }
            html += escapeHtml(source.slice(last, match.index));
            html += '<span class="t-' + TOKEN_CLASS[kind] + '">' + escapeHtml(match[0]) + '</span>';
            last = TOKEN.lastIndex;
        }
        return html + escapeHtml(source.slice(last));
    }

    /* The big panel: one .ln per line (for line numbers), and each 4 spaces of
       indent become a tab so the CSS can shrink the indent on narrow screens. */
    var editorCode = document.querySelector('#fx-main code');
    if (editorCode) {
        editorCode.innerHTML = editorCode.textContent.replace(/\s+$/, '').split('\n').map(function (line) {
            var indent = /^(?: {4})*/.exec(line)[0];
            var tabs = new Array(indent.length / 4 + 1).join('\t');
            return '<span class="ln">' + tabs + colourFx(line.slice(indent.length)) + '\n</span>';
        }).join('');
        editorCode.classList.add('is-ready');
    }

    /* ---------- Run formula ---------- */

    var runLink = document.getElementById('run');
    var runStatus = document.getElementById('run-status');
    if (runLink && runStatus) {
        runLink.addEventListener('click', function () {
            runStatus.textContent = 'The condition is true. Opening an email to krystof.penka@outlook.com.';
            runStatus.classList.add('is-running');
        });
    }

    /* ---------- Controls on the contact card ---------- */

    var device = document.getElementById('device');
    var pop = document.getElementById('fx-pop');
    var popProp = document.getElementById('fx-pop-prop');
    var popCode = document.getElementById('fx-pop-code');
    var controls = device ? Array.prototype.slice.call(device.querySelectorAll('.ctl')) : [];
    var shown = null;    // the control whose formula is on screen
    var pinned = null;   // the control the visitor clicked or tapped
    var touched = false; // has the visitor used the card yet?

    /* The formula goes below the control. It goes above it when the control asks for that
       (data-pop="above" in index.html, where "below" would cut through a line of text)
       or when there is no room left on the phone. data-gap is the distance in pixels. */
    function place(control) {
        var unit = device.offsetWidth / 557;
        var deviceTop = device.getBoundingClientRect().top;
        // the part you see: the control without the extra room it has for fingers
        var top = control.getBoundingClientRect().top - deviceTop + parseFloat(getComputedStyle(control).paddingTop);
        var bottom = top + parseFloat(control.style.getPropertyValue('--h')) * unit;
        var gap = parseFloat(control.dataset.gap) || 15;
        var above = control.dataset.pop === 'above' || bottom + gap + pop.offsetHeight >= device.offsetHeight - 6;
        pop.style.top = above ? 'auto' : (bottom + gap) + 'px';
        pop.style.bottom = above ? (device.offsetHeight - top + gap) + 'px' : 'auto';
    }

    function show(control) {
        if (control === shown) { return; }
        if (shown) { shown.classList.remove('is-selected'); }
        shown = control;
        if (!control) {
            pop.classList.remove('is-open');
            return;
        }
        control.classList.add('is-selected');
        popProp.textContent = control.dataset.name + '.' + control.dataset.prop;
        popCode.innerHTML = colourFx(control.dataset.fx);
        place(control);
        pop.classList.add('is-open');
    }

    controls.forEach(function (control) {
        control.addEventListener('pointerenter', function (event) {
            if (event.pointerType === 'mouse') { touched = true; show(control); }
        });
        control.addEventListener('pointerleave', function (event) {
            if (event.pointerType === 'mouse') { show(pinned); }
        });
        control.addEventListener('focus', function () { touched = true; show(control); });
        control.addEventListener('blur', function () { show(pinned); });
        control.addEventListener('click', function () {
            touched = true;
            pinned = (pinned === control && control.tagName === 'BUTTON') ? null : control;
            show(pinned);
        });
    });

    if (device) {
        document.addEventListener('click', function (event) {
            if (!event.target.closest || !event.target.closest('.ctl')) {
                pinned = null;
                show(null);
            }
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') { pinned = null; show(null); }
        });
        window.addEventListener('resize', function () {
            if (shown) { place(shown); }
        });

        /* A short demo on the first visit only, so newcomers learn the card can be
           inspected. Skipped for people who asked their device for less motion. */
        var demoControl = device.querySelector('[data-name="lblName"]');
        if (!recall('cardHint') && !calmMotion.matches && demoControl && 'IntersectionObserver' in window) {
            var observer = new IntersectionObserver(function (entries) {
                if (!entries[0].isIntersecting) { return; }
                observer.disconnect();
                setTimeout(function () {
                    if (touched) { return; }
                    remember('cardHint', '1');
                    show(demoControl);
                    setTimeout(function () {
                        if (!touched && shown === demoControl) { show(null); }
                    }, 2600);
                }, 1300);
            }, { threshold: 0.6 });
            observer.observe(device);
        }
    }

    /* ---------- Copy buttons ---------- */

    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            var area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
            document.body.appendChild(area);
            area.select();
            var done = false;
            try { done = document.execCommand('copy'); } catch (e) { /* not allowed */ }
            document.body.removeChild(area);
            if (done) { resolve(); } else { reject(); }
        });
    }

    Array.prototype.forEach.call(document.querySelectorAll('.copy'), function (button) {
        var label = button.textContent;
        var timer;
        button.setAttribute('aria-live', 'polite');
        button.addEventListener('click', function () {
            copyText(button.dataset.copy).then(function () {
                button.textContent = 'Copied';
            }, function () {
                // could not reach the clipboard: select the address so Ctrl+C or a long press works
                var text = button.previousElementSibling;
                if (text && window.getSelection) { window.getSelection().selectAllChildren(text); }
                button.textContent = 'Selected';
            }).then(function () {
                clearTimeout(timer);
                timer = setTimeout(function () { button.textContent = label; }, 2000);
            });
        });
    });

    /* ---------- "Page updated in ..." ----------
       Taken from the date the web server reports for this file, so it never goes stale. */

    var updated = document.getElementById('updated');
    var modified = new Date(document.lastModified);
    if (updated && !isNaN(modified.getTime()) && Date.now() - modified.getTime() > 60000) {
        updated.textContent = modified.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    }

    /* ---------- Which contact links get used (Google Analytics events) ---------- */

    document.addEventListener('click', function (event) {
        var link = event.target.closest ? event.target.closest('[data-cta]') : null;
        if (link && typeof window.gtag === 'function') {
            window.gtag('event', 'contact_click', { method: link.dataset.cta });
        }
    });
})();
