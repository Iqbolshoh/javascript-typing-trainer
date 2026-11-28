/*
 * Shared core of the IT House (itfast.uz) games, trimmed to what the typing
 * trainer needs: translations t(), the el() DOM helper, localStorage store,
 * inline lucide icons, stars, Web Audio sound effects, the top bar controls,
 * the result modal, "how to play" and the lesson board.
 *
 * Everything is exported on window.ITF for js/typing.js.
 */
(function () {
    'use strict';

    // UI strings of the current language (i18n/<lang>.json), set by setStrings().
    var T = {};

    function setStrings(strings) { T = strings || {}; }

    function t(key, repl) {
        var s = T[key] || key;
        if (repl) {
            Object.keys(repl).forEach(function (k) { s = s.split(':' + k).join(repl[k]); });
        }
        return s;
    }

    function el(tag, attrs, children) {
        var node = document.createElement(tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (k) {
                if (k === 'class') node.className = attrs[k];
                else if (k === 'text') node.textContent = attrs[k];
                else if (k === 'html') node.innerHTML = attrs[k];
                else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
                else node.setAttribute(k, attrs[k]);
            });
        }
        (children || []).forEach(function (c) {
            if (c == null) return;
            node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
        });
        return node;
    }

    var store = {
        get: function (key, fallback) {
            try { var v = localStorage.getItem('itf_games_' + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
        },
        set: function (key, value) {
            try { localStorage.setItem('itf_games_' + key, JSON.stringify(value)); } catch (e) { /* private mode */ }
        },
        del: function (key) {
            try { localStorage.removeItem('itf_games_' + key); } catch (e) { /* private mode */ }
        }
    };

    // Lucide icons as inline SVG (the panel's rule: icons, never emoji).
    var ICON = {
        star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
        lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        play: '<polygon points="6 3 20 12 6 21 6 3"/>',
        rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
        arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
        keyboard: '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
        alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
        trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
        timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
        target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        // Top bar icon of the Cyrillic trainer (lucide "languages", as on itfast.uz).
        languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>'
    };

    function icon(name, cls) {
        return '<svg class="' + (cls || 'gm-ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + '</svg>';
    }

    function stars(n, cls) {
        var html = '';
        for (var i = 1; i <= 3; i++) {
            html += '<span class="' + (i <= n ? 'gm-star is-on' : 'gm-star') + '">' + icon('star', cls || 'gm-ic') + '</span>';
        }
        return html;
    }

    /* ────────────────────────── Web Audio Sound FX ────────────────────────── */

    var Sound = (function () {
        var ctx = null;
        var enabled = store.get('sound_enabled', true);

        function getCtx() {
            if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
                try {
                    var AC = window.AudioContext || window.webkitAudioContext;
                    ctx = new AC();
                } catch (e) {}
            }
            if (ctx && ctx.state === 'suspended') {
                ctx.resume().catch(function () {});
            }
            return ctx;
        }

        function unlock() {
            var c = getCtx();
            if (c && c.state === 'suspended') c.resume().catch(function () {});
        }
        ['keydown', 'mousedown', 'touchstart', 'pointerdown'].forEach(function (ev) {
            document.addEventListener(ev, unlock, { once: true, passive: true });
        });

        return {
            isEnabled: function () { return !!enabled; },
            toggle: function () {
                enabled = !enabled;
                store.set('sound_enabled', enabled);
                return enabled;
            },
            play: function (type) {
                if (!enabled) return;
                var c = getCtx();
                if (!c) return;
                var t = c.currentTime;

                try {
                    if (type === 'type') {
                        // High-fidelity mechanical keyboard key-click
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(420 + Math.random() * 120, t);
                        osc.frequency.exponentialRampToValueAtTime(120, t + 0.038);
                        gain.gain.setValueAtTime(0.18, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.045);
                    } else if (type === 'click') {
                        // Crisp UI button click
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(650, t);
                        osc.frequency.exponentialRampToValueAtTime(280, t + 0.032);
                        gain.gain.setValueAtTime(0.15, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.04);
                    } else if (type === 'correct') {
                        // Uplifting two-tone harmonic chime
                        var notes = [{ f: 659.25, o: 0, d: 0.12 }, { f: 880.00, o: 0.07, d: 0.22 }];
                        notes.forEach(function (n) {
                            var osc = c.createOscillator();
                            var gain = c.createGain();
                            osc.type = 'sine';
                            osc.frequency.setValueAtTime(n.f, t + n.o);
                            gain.gain.setValueAtTime(0.22, t + n.o);
                            gain.gain.exponentialRampToValueAtTime(0.001, t + n.o + n.d);
                            osc.connect(gain);
                            gain.connect(c.destination);
                            osc.start(t + n.o);
                            osc.stop(t + n.o + n.d + 0.02);
                        });
                    } else if (type === 'error') {
                        // Soft low dissonant bonk / error sound
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(140, t);
                        osc.frequency.linearRampToValueAtTime(80, t + 0.12);
                        gain.gain.setValueAtTime(0.25, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.14);
                    } else if (type === 'step') {
                        // Subtle tick for movement
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(320, t);
                        osc.frequency.exponentialRampToValueAtTime(160, t + 0.04);
                        gain.gain.setValueAtTime(0.12, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.05);
                    } else if (type === 'crash') {
                        // Arcade crash thud + crunch
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(110, t);
                        osc.frequency.linearRampToValueAtTime(35, t + 0.22);
                        gain.gain.setValueAtTime(0.35, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.24);
                    } else if (type === 'win') {
                        // Triumphant 4-note victory flourish (C5 -> E5 -> G5 -> C6)
                        var winNotes = [
                            { f: 523.25, s: 0, d: 0.11 },
                            { f: 659.25, s: 0.1, d: 0.11 },
                            { f: 783.99, s: 0.2, d: 0.13 },
                            { f: 1046.50, s: 0.32, d: 0.42 }
                        ];
                        winNotes.forEach(function (n) {
                            var osc = c.createOscillator();
                            var gain = c.createGain();
                            osc.type = 'triangle';
                            osc.frequency.setValueAtTime(n.f, t + n.s);
                            gain.gain.setValueAtTime(0.24, t + n.s);
                            gain.gain.exponentialRampToValueAtTime(0.001, t + n.s + n.d);
                            osc.connect(gain);
                            gain.connect(c.destination);
                            osc.start(t + n.s);
                            osc.stop(t + n.s + n.d + 0.05);
                        });
                    } else if (type === 'gameover') {
                        // Descending defeat notes
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(260, t);
                        osc.frequency.linearRampToValueAtTime(90, t + 0.38);
                        gain.gain.setValueAtTime(0.25, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.42);
                    } else if (type === 'star') {
                        // Sparkle crystal ping
                        var osc = c.createOscillator();
                        var gain = c.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(1174.66, t);
                        osc.frequency.exponentialRampToValueAtTime(1760, t + 0.18);
                        gain.gain.setValueAtTime(0.22, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                        osc.connect(gain);
                        gain.connect(c.destination);
                        osc.start(t);
                        osc.stop(t + 0.22);
                    }
                } catch (err) {}
            }
        };
    })();


    /* ────────────────────── Route & Header UI Controls ────────────────────── */

    function updateHeaderTitle(gameId, levelNum) {
        var titleEl = document.getElementById('gm-header-title');
        var baseTitle = t('game_' + gameId);
        if (!titleEl) return;
        if (levelNum) {
            var lvlText = (gameId === 'latin' || gameId === 'cyrillic') ? t('lesson', { n: levelNum }) : t('level_n', { n: levelNum });
            titleEl.textContent = baseTitle + ' (' + lvlText + ')';
            document.title = baseTitle + ' (' + lvlText + ') — ' + t('title') + ' | IT House';
        } else {
            titleEl.textContent = baseTitle;
            document.title = baseTitle + ' — ' + t('title') + ' | IT House';
        }
    }

    // A static site has one page, so the route lives in the query string:
    // ?game=latin|cyrillic&level=N (the original used /games/<game>/<N>).
    // Other parameters (such as ?lang=) are kept.
    function routeSearch(gameId, levelNum) {
        var q = new URLSearchParams(location.search);
        q.delete('lesson');
        q.set('game', gameId);
        if (levelNum) q.set('level', String(levelNum));
        else q.delete('level');
        return '?' + q.toString();
    }

    function setRoute(gameId, levelNum, replace) {
        if (!window.history) return;
        var search = routeSearch(gameId, levelNum);
        if (location.search !== search) {
            try {
                if (replace) {
                    history.replaceState({ game: gameId, level: levelNum }, '', search);
                } else {
                    history.pushState({ game: gameId, level: levelNum }, '', search);
                }
            } catch (e) { /* some browsers refuse history on file:// */ }
        }
        updateHeaderTitle(gameId, levelNum);
    }

    function initHeaderControls() {
        var soundBtn = document.getElementById('gm-sound-toggle');
        if (soundBtn) {
            var updateSoundIcon = function () {
                var enabled = Sound.isEnabled();
                var onIcon = soundBtn.querySelector('.gm-sound-on');
                var offIcon = soundBtn.querySelector('.gm-sound-off');
                if (onIcon) onIcon.style.display = enabled ? 'inline-block' : 'none';
                if (offIcon) offIcon.style.display = enabled ? 'none' : 'inline-block';
                soundBtn.classList.toggle('is-muted', !enabled);
            };
            updateSoundIcon();
            soundBtn.addEventListener('click', function () {
                Sound.toggle();
                updateSoundIcon();
                if (Sound.isEnabled()) Sound.play('click');
            });
        }

        var fsBtn = document.getElementById('gm-fs-toggle');
        if (fsBtn) {
            var updateFsIcon = function () {
                var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                var enterIcon = fsBtn.querySelector('.gm-fs-enter');
                var exitIcon = fsBtn.querySelector('.gm-fs-exit');
                if (enterIcon) enterIcon.style.display = isFs ? 'none' : 'inline-block';
                if (exitIcon) exitIcon.style.display = isFs ? 'inline-block' : 'none';
            };
            fsBtn.addEventListener('click', function () {
                Sound.play('click');
                if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                    var de = document.documentElement;
                    if (de.requestFullscreen) de.requestFullscreen().catch(function () {});
                    else if (de.webkitRequestFullscreen) de.webkitRequestFullscreen();
                } else {
                    if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
                    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
                }
            });
            document.addEventListener('fullscreenchange', updateFsIcon);
            document.addEventListener('webkitfullscreenchange', updateFsIcon);
        }
    }

    /* ──────────────────────────── Shared screens ─────────────────────────── */

    // The "you won" window: centred over the page, the result in big type and
    // the next step as the one bright button. Esc, the cross or the backdrop
    // close it.
    function modal(o) {
        var prev = document.querySelector('.gm-modal');
        if (prev) prev.remove();
        var close = function () {
            wrap.classList.remove('is-open');
            document.removeEventListener('keydown', onKey);
            setTimeout(function () { wrap.remove(); }, 180);
        };
        var onKey = function (e) { if (e.key === 'Escape') close(); };
        var box = el('div', { class: 'gm-modal-box' + (o.tone ? ' is-' + o.tone : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'gm-modal-title' });
        box.appendChild(el('button', { type: 'button', class: 'gm-modal-x', 'aria-label': t('close'), html: icon('x'), onclick: close }));
        if (o.top) box.appendChild(el('div', { class: 'gm-modal-top', html: o.top }));
        if (o.kicker) box.appendChild(el('p', { class: 'gm-kicker', text: o.kicker }));
        box.appendChild(el('p', { class: 'gm-modal-title', id: 'gm-modal-title', text: o.title }));
        if (o.text) box.appendChild(el('p', { class: 'gm-modal-text', html: o.text }));
        if (o.stats) {
            var st = el('div', { class: 'gm-result-stats' });
            o.stats.forEach(function (pair) { st.appendChild(el('div', null, [el('strong', { text: String(pair[0]) }), el('span', { text: pair[1] })])); });
            box.appendChild(st);
        }
        var acts = el('div', { class: 'gm-result-actions' });
        (o.actions || []).forEach(function (a) {
            if (!a) return;
            acts.appendChild(el('button', { type: 'button', class: 'lp-btn h-12 px-5 ' + (a.primary ? 'lp-btn-yellow' : (a.dark ? 'lp-btn-navy' : 'lp-btn-ghost')), html: (a.icon && !a.after ? icon(a.icon) : '') + '<span>' + escapeHtml(a.label) + '</span>' + (a.icon && a.after ? icon(a.icon) : ''), onclick: function () { Sound.play('click'); close(); a.run(); } }));
        });
        box.appendChild(acts);
        var wrap = el('div', { class: 'gm-modal', onclick: function (e) { if (e.target === wrap) { Sound.play('click'); close(); } } }, [box]);
        document.body.appendChild(wrap);
        document.addEventListener('keydown', onKey);
        requestAnimationFrame(function () { wrap.classList.add('is-open'); });
        var main = acts.querySelector('.lp-btn-yellow') || acts.querySelector('.lp-btn');
        if (main) main.focus({ preventScroll: true });

        if (o.tone === 'win') {
            Sound.play('win');
            var starEls = box.querySelectorAll('.gm-star.is-on');
            starEls.forEach(function (st, idx) {
                setTimeout(function () { Sound.play('star'); }, 200 + idx * 200);
            });
        } else if (o.tone === 'low' || o.tone === 'fail') {
            Sound.play('gameover');
        }

        return close;
    }

    // "How to play" in three numbered steps, at the top of every game.
    function howTo(id) {
        var row = el('ol', { class: 'gm-how', 'aria-label': t('how') });
        [1, 2, 3].forEach(function (n) {
            row.appendChild(el('li', null, [el('span', { class: 'gm-how-n', text: String(n) }), el('span', { text: t('how_' + id + '_' + n) })]));
        });
        return row;
    }

    // The topics screen shared by the typing and robot games: overall
    // progress, one bright "continue" button, then the lessons grouped into
    // stages, each card saying plainly what it is — done, next or locked.
    function lessonBoard(o) {
        var nodes = [];
        var doneCount = o.items.filter(function (it) { return it.stars > 0; }).length;
        var starSum = o.items.reduce(function (sum, it) { return sum + it.stars; }, 0);
        var nextIndex = o.items.findIndex(function (it) { return it.open && it.stars === 0; });
        if (nextIndex < 0) nextIndex = Math.max(0, o.items.reduce(function (last, it, i) { return it.open ? i : last; }, 0));

        var pct = Math.round(doneCount / o.items.length * 100);
        var summary = el('div', { class: 'gm-summary' }, [
            el('div', { class: 'gm-summary-main' }, [
                el('p', { class: 'gm-kicker', text: t('overall') }),
                el('p', { class: 'gm-summary-num', html: '<strong>' + doneCount + '</strong> / ' + o.items.length + ' <span>' + escapeHtml(o.unitLabel) + '</span>' }),
                el('div', { class: 'gm-bar gm-bar-lg' }, [el('span', { class: 'gm-bar-fill', style: 'width:' + pct + '%' })]),
                el('p', { class: 'gm-sub', html: '<span class="gm-star is-on">' + icon('star', 'gm-ic gm-ic-sm') + '</span> ' + starSum + ' / ' + o.items.length * 3 })
            ]),
            el('button', { type: 'button', class: 'lp-btn lp-btn-yellow h-12 px-6 gm-continue', html: icon('play') + '<span>' + escapeHtml(t('continue', { name: o.items[nextIndex].short })) + '</span>', onclick: function () { Sound.play('click'); o.onOpen(nextIndex); } })
        ]);
        nodes.push(summary);
        if (o.extra) nodes.push(o.extra);

        o.stages.forEach(function (stage, si) {
            var items = o.items.slice(stage.from, stage.to);
            var stageDone = items.filter(function (it) { return it.stars > 0; }).length;
            var sec = el('section', { class: 'gm-stage-sec' });
            sec.appendChild(el('div', { class: 'gm-stage-head' }, [
                el('span', { class: 'gm-stage-n', text: String(si + 1) }),
                el('div', null, [el('p', { class: 'gm-stage-name', text: stage.name }), el('p', { class: 'gm-sub', text: t('stage_progress', { done: stageDone, total: items.length }) })])
            ]));
            var grid = el('div', { class: 'gm-lesson-grid' });
            items.forEach(function (it, k) {
                var i = stage.from + k;
                var state = !it.open ? 'locked' : (it.stars > 0 ? 'done' : (i === nextIndex ? 'next' : 'open'));
                var card = el('button', { type: 'button', class: 'gm-lesson is-' + state, onclick: function () { if (it.open) { Sound.play('click'); o.onOpen(i); } } });
                var chip = { locked: t('locked'), done: t('status_done'), next: t('status_next'), open: t('status_open') }[state];
                card.innerHTML =
                    '<span class="gm-lesson-n">' + (it.open ? (i + 1) : icon('lock', 'gm-ic gm-ic-sm')) + '</span>' +
                    '<span class="gm-lesson-t">' + escapeHtml(it.title) + '</span>' +
                    '<span class="gm-lesson-s">' + (state === 'done' ? stars(it.stars, 'gm-ic gm-ic-sm') : '') + '<span class="gm-chip gm-chip-' + state + '">' + escapeHtml(chip) + '</span></span>';
                if (!it.open) { card.disabled = true; card.title = t('locked_hint'); }
                grid.appendChild(card);
            });
            sec.appendChild(grid);
            nodes.push(sec);
        });

        nodes.push(el('div', { class: 'gm-foot' }, [el('button', { type: 'button', class: 'gm-link', text: t('reset'), onclick: function () {
            if (window.confirm(t('reset_confirm'))) o.onReset();
        } })]));
        return nodes;
    }


    /* ─────────────────────────────── Helpers ─────────────────────────────── */

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]; });
    }

    function clock(ms) {
        var s = Math.floor(ms / 1000);
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }

    function isCyr(ch) { return /[Ѐ-ӿ]/.test(ch); }

    // Phones type curly quotes and the Uzbek ʻ/ʼ letters; the lesson has the
    // plain apostrophe.
    function normalizeChar(ch) {
        if (ch === '‘' || ch === '’' || ch === 'ʻ' || ch === 'ʼ' || ch === '`') return '\'';
        if (ch === '“' || ch === '”') return '"';
        if (ch === ' ') return ' ';
        return ch;
    }

    window.ITF = {
        setStrings: setStrings,
        t: t,
        el: el,
        store: store,
        ICON: ICON,
        icon: icon,
        stars: stars,
        Sound: Sound,
        updateHeaderTitle: updateHeaderTitle,
        setRoute: setRoute,
        initHeaderControls: initHeaderControls,
        modal: modal,
        howTo: howTo,
        lessonBoard: lessonBoard,
        escapeHtml: escapeHtml,
        clock: clock,
        isCyr: isCyr,
        normalizeChar: normalizeChar
    };
})();
