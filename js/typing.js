/*
 * Latin + Cyrillic touch typing trainer, from itfast.uz/games/latin and
 * itfast.uz/games/cyrillic. Lessons go from the home row to words,
 * capitals, numbers, sentences and code; the on-screen keyboard with
 * hands (js/vkeyboardhand.js) shows the next key and the finger for it.
 * Progress lives in localStorage (itf_games_typing_latin / _ru).
 *
 * Needs js/core.js (window.ITF) and js/vkeyboardhand.js loaded first.
 */
(function () {
    'use strict';

    var ITF = window.ITF;
    var t = ITF.t, el = ITF.el, store = ITF.store, icon = ITF.icon, stars = ITF.stars, Sound = ITF.Sound;
    var setRoute = ITF.setRoute, updateHeaderTitle = ITF.updateHeaderTitle;
    var modal = ITF.modal, howTo = ITF.howTo, lessonBoard = ITF.lessonBoard;
    var escapeHtml = ITF.escapeHtml, clock = ITF.clock, isCyr = ITF.isCyr, normalizeChar = ITF.normalizeChar;

    /* ─────────────────────────── Keyboard layouts ─────────────────────────── */

    // Each row: [unshifted, shifted] pairs. Fingers: 0..3 left pinky..index,
    // 4..7 right index..pinky, 8 thumbs.
    var LAYOUTS = {
        latin: {
            name: 'QWERTY',
            rows: [
                ['`~', '1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+'],
                ['qQ', 'wW', 'eE', 'rR', 'tT', 'yY', 'uU', 'iI', 'oO', 'pP', '[{', ']}', '\\|'],
                ['aA', 'sS', 'dD', 'fF', 'gG', 'hH', 'jJ', 'kK', 'lL', ';:', '\'"'],
                ['zZ', 'xX', 'cC', 'vV', 'bB', 'nN', 'mM', ',<', '.>', '/?']
            ]
        },
        uz: {
            name: 'Ўзбек',
            rows: [
                ['ёЁ', '1!', '2"', '3№', '4;', '5%', '6:', '7?', '8*', '9(', '0)', 'ғҒ', 'ҳҲ'],
                ['йЙ', 'цЦ', 'уУ', 'кК', 'еЕ', 'нН', 'гГ', 'шШ', 'ўЎ', 'зЗ', 'хХ', 'ъЪ', '\\/'],
                ['фФ', 'қҚ', 'вВ', 'аА', 'пП', 'рР', 'оО', 'лЛ', 'дД', 'жЖ', 'эЭ'],
                ['яЯ', 'чЧ', 'сС', 'мМ', 'иИ', 'тТ', 'ьЬ', 'бБ', 'юЮ', '.,']
            ]
        },
        ru: {
            name: 'ЙЦУКЕН',
            rows: [
                ['ёЁ', '1!', '2"', '3№', '4;', '5%', '6:', '7?', '8*', '9(', '0)', '-_', '=+'],
                ['йЙ', 'цЦ', 'уУ', 'кК', 'еЕ', 'нН', 'гГ', 'шШ', 'щЩ', 'зЗ', 'хХ', 'ъЪ', '\\/'],
                ['фФ', 'ыЫ', 'вВ', 'аА', 'пП', 'рР', 'оО', 'лЛ', 'дД', 'жЖ', 'эЭ'],
                ['яЯ', 'чЧ', 'сС', 'мМ', 'иИ', 'тТ', 'ьЬ', 'бБ', 'юЮ', '.,']
            ]
        }
    };

    // Finger per column, per row (standard touch-typing chart).
    var FINGERS = [
        [0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7],
        [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7, 7],
        [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7],
        [0, 1, 2, 3, 3, 4, 4, 5, 6, 7]
    ];

    function keyMap(layout) {
        var map = {};
        layout.rows.forEach(function (row, r) {
            row.forEach(function (pair, c) {
                var chars = Array.from(pair);
                map[chars[0]] = { r: r, c: c, shift: false, finger: FINGERS[r][c] };
                if (chars[1] && !(chars[1] in map)) map[chars[1]] = { r: r, c: c, shift: true, finger: FINGERS[r][c] };
            });
        });
        map[' '] = { space: true, finger: 8 };
        return map;
    }

    /* ─────────────────────────────── Lessons ─────────────────────────────── */

    // kind: keys | words | caps | numbers | sentences | code. `keys` names the
    // new keys the lesson introduces (shown in its title).
    var LESSONS = {
        latin: [
            { kind: 'keys', keys: 'f j', text: 'fff jjj fjf jfj ff jj fj jf fjfj jfjf ffjj jjff fj jf fff jjj' },
            { kind: 'keys', keys: 'd k', text: 'ddd kkk dkd kdk fdf jkj dfd kjk fdk jkd dk kd fjdk kdjf dkfj' },
            { kind: 'keys', keys: 's l', text: 'sss lll sls lsl sdf lkj fds jkl sl ls sdfl lkjs dsl lsd fl sj' },
            { kind: 'keys', keys: 'a ;', text: 'aaa ;;; a;a ;a; asdf jkl; fdsa ;lkj as ;l ad ak al sa la da ka' },
            { kind: 'words', keys: 'a s d f j k l', text: 'dala sal lak asal kalla sakla dala alla jalla sakkal falsa daf' },
            { kind: 'keys', keys: 'e i', text: 'eee iii ded kik eke iki eski kel ilk sel dil kesik isk ekin silk' },
            { kind: 'keys', keys: 'r u', text: 'rrr uuu frf juj ru ur fur sur uzr kursi dars uru ruda saralash' },
            { kind: 'keys', keys: 't y', text: 'ttt yyy ftf jyj til tur yil yetti yaxshi tarix yurak yashil tez' },
            { kind: 'keys', keys: 'g h', text: 'ggg hhh fgf jhj gul hal tog\' hikoya yigit gilos ha hech galaktika' },
            { kind: 'keys', keys: 'o p', text: 'ooo ppp lol ;p; olma ota pul pod oddiy topshiriq ko\'p o\'qituvchi' },
            { kind: 'keys', keys: 'q w', text: 'qqq www aqa sws qalam qiz quyosh qor web window qadam qo\'shiq' },
            { kind: 'keys', keys: 'z x c', text: 'zzz xxx ccc aza sxs dcd zar xat choy xalq zamon chiroq xursand' },
            { kind: 'keys', keys: 'v b n m', text: 'vvv bbb nnn mmm vatan bola non men biz vaqt muhim bino narvon' },
            { kind: 'words', keys: '', text: 'kitob maktab daftar ustoz kompyuter sichqoncha ekran klaviatura internet' },
            { kind: 'caps', keys: 'Shift', text: 'Toshkent Samarqand Buxoro Xiva Andijon Farg\'ona Namangan Qarshi Termiz Nukus' },
            { kind: 'numbers', keys: '1 2 3 4 5 6 7 8 9 0', text: '12 34 56 78 90 2026 1991 365 24 60 100 404 8080 3000 1024 512' },
            { kind: 'words', keys: 'IT', text: 'kod dastur sayt server baza algoritm funksiya massiv sikl shart obyekt klass' },
            { kind: 'sentences', keys: '. ,', text: 'Men dasturlashni o\'rganaman. Har kuni yangi narsa yarataman. Bilim kuchdir, mehnat esa uning kaliti.' },
            { kind: 'sentences', keys: '', text: 'Samarqand qadimiy va go\'zal shahar. IT House talabalari zamonaviy kasblarni o\'rganadi va loyihalar yaratadi.' },
            { kind: 'code', keys: '( ) { } =', text: 'let x = 10; if (x > 5) { console.log("katta"); } else { x = x + 1; }' },
            { kind: 'code', keys: 'Python', text: 'def salom(ism): return "Salom, " + ism for i in range(5): print(i * 2)' }
        ],
        uz: [
            { kind: 'keys', keys: 'а о', text: 'ааа ооо аоа оао аа оо ао оа аоао оаоа аа оо ааоо оо аа ао' },
            { kind: 'keys', keys: 'в л', text: 'ввв ллл вав лол вол лов ава ола вало лава ал ов ла во вл лв' },
            { kind: 'keys', keys: 'қ д', text: 'қққ ддд қақ дод дала қол ода дов қовоқ даво қад лақ қода олд' },
            { kind: 'keys', keys: 'ф ж', text: 'ффф жжж фаф жож жало фал жала дафл жавоб ожа фалаж қожа жов' },
            { kind: 'words', keys: 'ф қ в а о л д ж', text: 'дала олма лола ола давлат қовоқ жавоб водий дала олд лола ола' },
            { kind: 'keys', keys: 'е и', text: 'еее иии лел вив дил ел иле дема илм вали деди ивир дилдор ила' },
            { kind: 'keys', keys: 'к р', text: 'ккк ррр ака оро кор рок кала рад кирди дарвоза кўр раққос акл' },
            { kind: 'keys', keys: 'п н', text: 'ппп ннн апа она нон пол пиёла нима пора нақд пул нур панжара' },
            { kind: 'keys', keys: 'у г', text: 'ууу ггг ула гул ун гап угил гуруҳ улуғ гилос ура гурунг узоқ' },
            { kind: 'keys', keys: 'т ь', text: 'ттт ььь ата тил тут тоғ тўрт тошкент тарих табиат тез тайёр' },
            { kind: 'keys', keys: 'ш з', text: 'шшш ззз аша аза шаҳар заргар шоир зиё шамол заводи шифо зар' },
            { kind: 'keys', keys: 'ў ҳ ғ', text: 'ўўў ҳҳҳ ғғғ ўқиш ҳаво ғалаба ўзбек ҳафта ғишт ўғил ҳунар тоғ' },
            { kind: 'keys', keys: 'с м и т б ю', text: 'сув мен бир юз сабоқ мактаб бола юлдуз самолёт мева ватан бизнес' },
            { kind: 'keys', keys: 'й ц я ч х э', text: 'йил чой ях хат эшик цирк яхши чиройли хабар эркин йўл ёз ёш' },
            { kind: 'words', keys: 'IT', text: 'дастур компьютер сайт сервер база алгоритм функция массив интернет' },
            { kind: 'caps', keys: 'Shift', text: 'Тошкент Самарқанд Бухоро Хива Андижон Фарғона Наманган Қарши Термиз' },
            { kind: 'sentences', keys: '. ,', text: 'Мен дастурлашни ўрганаман. Ҳар куни янги нарса яратаман. Билим кучдир, меҳнат эса унинг калити.' },
            { kind: 'sentences', keys: '', text: 'Самарқанд қадимий ва гўзал шаҳар. Талабалар замонавий касбларни ўрганади ва лойиҳалар яратади.' }
        ],
        ru: [
            { kind: 'keys', keys: 'а о', text: 'ааа ооо аоа оао аа оо ао оа аоао оаоа аа оо ааоо оо аа ао' },
            { kind: 'keys', keys: 'в л', text: 'ввв ллл вав лол вол лов ава ола вало лава ал ов ла во вл лв' },
            { kind: 'keys', keys: 'ы д', text: 'ыыы ддд ыды дыд вода дыл дал дол вдова лад ода лы ды лады' },
            { kind: 'keys', keys: 'ф ж', text: 'ффф жжж фаф жож жало фал жда жар фото жаль флаг жилье фаза' },
            { kind: 'words', keys: 'ф ы в а о л д ж', text: 'вода лад дола жало вал дало вдова ладья ваша вода лад дало' },
            { kind: 'keys', keys: 'е и', text: 'еее иии лел вив дел ели или дева лиза вели делили ив ивы ели' },
            { kind: 'keys', keys: 'к р', text: 'ккк ррр ака оро кора рок река рад кидал дорога крик рука кот' },
            { kind: 'keys', keys: 'п н', text: 'ппп ннн апа она нос пол пена нить парк новый план поле народ' },
            { kind: 'keys', keys: 'у г', text: 'ууу ггг уга гуу гул угол год гора утро город гусь ура гнездо' },
            { kind: 'keys', keys: 'т ь', text: 'ттт ььь ать ть ток тело путь мать тень пять пусть день ночь' },
            { kind: 'keys', keys: 'ш щ з', text: 'шшш щщщ ззз шар щука звук школа щит зима шум щедрый заря' },
            { kind: 'keys', keys: 'с м и т б ю', text: 'сон мир быт юг сила мост белый юла стол мама брат юность сад' },
            { kind: 'keys', keys: 'й ц я ч х э', text: 'чай яма хор цех эхо йога час язык хлеб центр это чистый' },
            { kind: 'words', keys: 'IT', text: 'программа компьютер сайт сервер база алгоритм функция массив цикл' },
            { kind: 'caps', keys: 'Shift', text: 'Москва Ташкент Самарканд Бухара Хива Андижан Фергана Наманган Карши' },
            { kind: 'sentences', keys: '. ,', text: 'Я изучаю программирование. Каждый день я создаю что-то новое. Знание сила, а труд её ключ.' }
        ]
    };

    // Goals grow with the lesson: early lessons are about accuracy.
    function goalFor(index, total) {
        var wpm = Math.round(8 + (index / Math.max(1, total - 1)) * 22);
        return { wpm: wpm, acc: 90 };
    }

    function lessonTitle(lesson) {
        var kind = t('kind_' + lesson.kind);
        return lesson.keys ? kind + ': ' + lesson.keys : kind;
    }



    // Lesson stages: index where each next stage begins.
    var TYPING_STAGES = { latin: [5, 13, 17], uz: [5, 14, 16], ru: [5, 13, 15] };

    /* ───────────────────────────── Typing game ───────────────────────────── */

    function TypingGame(root, opts) {
        this.root = root;
        this.id = opts.id;               // 'latin' | 'cyrillic'
        this.layoutKey = this.id === 'cyrillic' ? 'ru' : (opts.layout || 'latin');
        this.layoutChoice = null;
        this.state = null;
        this.timer = null;
        this.render();
    }

    TypingGame.prototype.progressKey = function () { return 'typing_' + (this.id === 'cyrillic' ? 'ru' : this.layoutKey); };

    TypingGame.prototype.progress = function () {
        return store.get(this.progressKey(), { unlocked: 0, stars: {}, best: {} });
    };

    TypingGame.prototype.lessons = function () { return this.id === 'cyrillic' ? LESSONS.ru : LESSONS[this.layoutKey]; };

    TypingGame.prototype.stop = function () {
        clearInterval(this.timer);
        this.timer = null;
        if (this.globalKeyFocus) window.removeEventListener('keydown', this.globalKeyFocus);
        if (this.input) this.input.blur();
        if (this.vk) {
            this.vk.destroy();
            this.vk = null;
        }
        this.state = null;
    };

    TypingGame.prototype.render = function () {
        this.stop();
        setRoute(this.id, null);
        var self = this;
        var lessons = this.lessons();
        var prog = this.progress();
        var bounds = TYPING_STAGES[this.layoutKey] || [5, 13, 15];
        var edges = [0].concat(bounds, [lessons.length]);
        var stages = [];
        for (var k = 0; k < edges.length - 1; k++) {
            stages.push({ from: edges[k], to: edges[k + 1], name: t('typ_stage_' + (k + 1) + (k === 3 && this.layoutKey !== 'latin' ? 'c' : '')) });
        }
        var items = lessons.map(function (lesson, i) {
            return { title: lessonTitle(lesson), short: t('lesson', { n: i + 1 }), open: i <= prog.unlocked, stars: prog.stars[i] || 0 };
        });
        var nodes = lessonBoard({
            items: items, stages: stages, unitLabel: t('unit_lessons'),
            extra: null,
            onOpen: function (i) { self.start(i); },
            onReset: function () { store.del(self.progressKey()); self.render(); }
        });
        this.root.replaceChildren.apply(this.root, [howTo('typing')].concat(nodes));
    };

    TypingGame.prototype.layoutSwitch = function () {
        return null;
    };

    TypingGame.prototype.start = function (index) {
        var self = this;
        var lesson = this.lessons()[index];
        var text = lesson.text;
        var layout = LAYOUTS[this.layoutKey] || LAYOUTS.latin;
        var map = keyMap(layout);
        var goal = goalFor(index, this.lessons().length);

        this.stop();
        this.state = { index: index, text: Array.from(text), pos: 0, errors: 0, wrongAt: {}, started: null, map: map, goal: goal, finished: false };

        setRoute(this.id, index + 1);
        store.set('last_level_' + this.id, index + 1);

        // Title row
        var top = el('div', { class: 'gm-play-head' }, [
            el('button', { type: 'button', class: 'gm-icon-btn', 'aria-label': t('back'), html: icon('list'), onclick: function () { Sound.play('click'); self.render(); } }),
            el('div', { class: 'gm-play-title' }, [
                el('p', { class: 'gm-kicker', text: t('lesson', { n: index + 1 }) }),
                el('p', { class: 'gm-play-name', text: lessonTitle(lesson) })
            ]),
            el('button', { type: 'button', class: 'gm-icon-btn', 'aria-label': t('retry'), html: icon('rotate'), onclick: function () { Sound.play('click'); self.start(index); } })
        ]);

        // Stats (hidden during typing so numbers don't distract; shown in modal/result on finish)
        this.statWpm = el('strong', { text: '0' });
        this.statAcc = el('strong', { text: '100%' });
        this.statTime = el('strong', { text: '0:00' });
        this.statProgress = el('span', { class: 'gm-bar-fill', style: 'width:0%' });
        var meter = function (cls, ic, valueEl, label, goalText) {
            return el('div', { class: 'gm-meter ' + cls }, [
                el('span', { class: 'gm-meter-ic', html: icon(ic) }),
                el('div', null, [valueEl, el('span', { class: 'gm-meter-label', text: label }), goalText ? el('span', { class: 'gm-meter-goal', text: goalText }) : null])
            ]);
        };
        var stats = el('div', { class: 'gm-meters-box' }, [
            el('div', { class: 'gm-meters', style: 'display:none;' }, [
                meter('is-speed', 'gauge', this.statWpm, t('wpm'), t('goal_wpm', { n: goal.wpm })),
                meter('is-acc', 'target', this.statAcc, t('accuracy'), t('goal_acc', { n: goal.acc })),
                meter('is-time', 'timer', this.statTime, t('time'), null)
            ]),
            el('div', { class: 'gm-bar gm-bar-lesson', title: t('lesson_progress') }, [this.statProgress])
        ]);

        // Text
        this.textBox = el('div', { class: 'gm-text', 'aria-live': 'off' });
        this.chars = this.state.text.map(function (ch) {
            var span = el('span', { class: 'gm-ch' + (ch === ' ' ? ' is-space' : ''), text: ch === ' ' ? ' ' : ch });
            self.textBox.appendChild(span);
            return span;
        });

        // Hidden input — what brings up the phone keyboard and catches every key.
        this.input = el('textarea', {
            class: 'gm-input', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
            'aria-label': t('tap_to_type'), rows: '1'
        });
        this.input.addEventListener('input', function () { self.onInput(); });
        this.input.addEventListener('keydown', function (e) {
            // Tab and Enter must not leave or submit; Backspace does nothing here.
            if (e.key === 'Tab' || e.key === 'Enter' || e.key === 'Backspace') e.preventDefault();
        });

        this.focusHint = el('button', { type: 'button', class: 'gm-focus', html: icon('keyboard') + '<span>' + escapeHtml(t('tap_to_type')) + '</span>', onclick: function () { self.input.focus(); } });
        this.input.addEventListener('focus', function () { self.stage.classList.add('is-focused'); });
        this.input.addEventListener('blur', function () { self.stage.classList.remove('is-focused'); });

        this.layoutWarn = el('p', { class: 'gm-warn', html: icon('alert', 'gm-ic gm-ic-sm') + '<span>' + escapeHtml(t('wrong_layout', { layout: this.layoutKey === 'latin' ? 'English (US)' : 'Русская' })) + '</span>' });
        this.layoutWarn.hidden = true;

        this.stage = el('div', { class: 'gm-stage', onclick: function () { self.input.focus(); } }, [this.textBox, this.focusHint, this.input]);

        this.kbWrap = el('div', { class: 'gm-kb-wrap gm-tc-wrap', onclick: function () { self.input.focus(); } });
        this.fingerBadge = el('div', { class: 'gm-finger-badge', style: 'display:none;' });

        this.root.replaceChildren(top, stats, this.stage, this.layoutWarn, this.fingerBadge, this.kbWrap);

        if (window.VKeyboardHand) {
            this.vk = VKeyboardHand.create(this.kbWrap, {
                // Inline markup from js/svg-assets.js (works on file://); the URLs are the fallback.
                keyboard: (window.ITF_SVG && window.ITF_SVG.keyboard) || 'images/keyboard.svg?v=2',
                hand: (window.ITF_SVG && window.ITF_SVG.hand) || 'images/hand.svg?v=2',
                theme: 'bone',
                listenKeyboard: false,
                enableClick: true,
                showHandBoth: false,
                showFingerLabel: false,
                onKeyClick: function (data) {
                    self.input.focus();
                    if (!data || !data.key) return;
                    var ch = '';
                    if (data.key === 'space') {
                        ch = ' ';
                    } else if (self.layoutKey === 'ru' || self.id === 'cyrillic') {
                        var reverseRu = {
                            'tilda': 'ё', 'q': 'й', 'w': 'ц', 'e': 'у', 'r': 'к', 't': 'е', 'y': 'н', 'u': 'г', 'i': 'ш', 'o': 'щ', 'p': 'з',
                            'left-center-bracket': 'х', 'right-center-bracket': 'ъ', 'backslash': '\\',
                            'a': 'ф', 's': 'ы', 'd': 'в', 'f': 'а', 'g': 'п', 'h': 'р', 'j': 'о', 'k': 'л', 'l': 'д', 'semicolon': 'ж', 'single-quote': 'э',
                            'z': 'я', 'x': 'ч', 'c': 'с', 'v': 'м', 'b': 'и', 'n': 'т', 'm': 'ь', 'comma': 'б', 'dot': 'ю', 'slash': '.'
                        };
                        ch = reverseRu[data.key] || data.key;
                    } else {
                        ch = data.key.length === 1 ? data.key : '';
                    }
                    if (ch) {
                        self.input.value += ch;
                        self.onInput();
                    }
                },
                onReady: function (kb) {
                    if (self.layoutKey === 'ru' || self.id === 'cyrillic') {
                        self.applyRussianLayoutToVk(kb);
                    }
                    self.paint();
                }
            });
        }
        this.paint();
        this.input.focus({ preventScroll: true });

        // Auto-focus input when user presses keys on keyboard
        if (this.globalKeyFocus) window.removeEventListener('keydown', this.globalKeyFocus);
        this.globalKeyFocus = function (e) {
            if (e.target !== self.input && !e.ctrlKey && !e.metaKey && !e.altKey && e.key && e.key.length === 1) {
                self.input.focus();
            }
        };
        window.addEventListener('keydown', this.globalKeyFocus);
    };

    function charToKey(ch, isCyrillic) {
        if (!ch) return null;
        if (ch === ' ') return { key: 'space', shift: false };

        var ruMap = {
            'ё': 'tilda',
            '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', '0': '0',
            '-': 'minus', '=': 'equal',
            'й': 'q', 'ц': 'w', 'у': 'e', 'к': 'r', 'е': 't', 'н': 'y', 'г': 'u', 'ш': 'i', 'щ': 'o', 'з': 'p',
            'х': 'left-center-bracket', 'ъ': 'right-center-bracket', '\\': 'backslash',
            'ф': 'a', 'ы': 's', 'в': 'd', 'а': 'f', 'п': 'g', 'р': 'h', 'о': 'j', 'л': 'k', 'д': 'l', 'ж': 'semicolon', 'э': 'single-quote',
            'я': 'z', 'ч': 'x', 'с': 'c', 'м': 'v', 'и': 'b', 'т': 'n', 'ь': 'm', 'б': 'comma', 'ю': 'dot', '.': 'slash'
        };

        var ruShiftMap = {
            'Ё': { key: 'tilda', shift: true }, '!': { key: '1', shift: true }, '"': { key: '2', shift: true },
            '№': { key: '3', shift: true }, ';': { key: '4', shift: true }, '%': { key: '5', shift: true },
            ':': { key: '6', shift: true }, '?': { key: '7', shift: true }, '*': { key: '8', shift: true },
            '(': { key: '9', shift: true }, ')': { key: '0', shift: true }, '_': { key: 'minus', shift: true },
            '+': { key: 'equal', shift: true }, '/': { key: 'backslash', shift: true }, ',': { key: 'slash', shift: true }
        };

        if (isCyrillic) {
            var lower = ch.toLowerCase();
            if (ruMap[lower]) {
                return { key: ruMap[lower], shift: ch !== lower };
            }
            if (ruShiftMap[ch]) return ruShiftMap[ch];
        }

        var enShiftSymbols = {
            '~': 'tilda', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0',
            '_': 'minus', '+': 'equal', '{': 'left-center-bracket', '}': 'right-center-bracket', '|': 'backslash',
            ':': 'semicolon', '"': 'single-quote', '<': 'comma', '>': 'dot', '?': 'slash'
        };
        if (enShiftSymbols[ch]) return { key: enShiftSymbols[ch], shift: true };

        var enSymbols = {
            '`': 'tilda', '-': 'minus', '=': 'equal', '[': 'left-center-bracket', ']': 'right-center-bracket', '\\': 'backslash',
            ';': 'semicolon', "'": 'single-quote', ',': 'comma', '.': 'dot', '/': 'slash'
        };
        if (enSymbols[ch]) return { key: enSymbols[ch], shift: false };

        var c = ch.toLowerCase();
        if (c >= 'a' && c <= 'z') return { key: c, shift: ch !== c };
        if (c >= '0' && c <= '9') return { key: c, shift: false };

        return null;
    }

    TypingGame.prototype.applyRussianLayoutToVk = function (kb) {
        if (!kb || !kb.keyboardSvg) return;
        var map = {
            q: ['й', 'Й'], w: ['ц', 'Ц'], e: ['у', 'У'], r: ['к', 'К'], t: ['е', 'Е'],
            y: ['н', 'Н'], u: ['г', 'Г'], i: ['ш', 'Ш'], o: ['щ', 'Щ'], p: ['з', 'З'],
            'left-center-bracket': ['х', 'Х'], 'right-center-bracket': ['ъ', 'Ъ'],
            a: ['ф', 'Ф'], s: ['ы', 'Ы'], d: ['в', 'В'], f: ['а', 'А'], g: ['п', 'П'],
            h: ['р', 'Р'], j: ['о', 'О'], k: ['л', 'Л'], l: ['д', 'Д'],
            semicolon: ['ж', 'Ж'], 'single-quote': ['э', 'Э'],
            z: ['я', 'Я'], x: ['ч', 'Ч'], c: ['с', 'С'], v: ['м', 'М'], b: ['и', 'И'],
            n: ['т', 'Т'], m: ['ь', 'Ь'], comma: ['б', 'Б'], dot: ['ю', 'Ю'],
            tilda: ['ё', 'Ё']
        };
        Object.keys(map).forEach(function (k) {
            var lowerEl = kb.keyboardSvg.querySelector('#letter-lower-' + k);
            if (lowerEl) lowerEl.textContent = map[k][0];
        });
    };


    // Two hands drawn over the on-screen keyboard (TypingClub-style):
    // Realistic anatomical human hands, translucent skin, knuckles, fingernails, palm creases;
    // the finger that presses the next key elevates and glows golden.
    // data-f = the FINGERS index: 0..3 left pinky..index, 4..7 right index..pinky, 8 thumbs.
    function handsSvg() {
        function mirrorD(d) {
            return d.replace(/([0-9.-]+)(\s+|,)([0-9.-]+)/g, function (match, x, sep, y) {
                var nx = Math.round((600 - parseFloat(x)) * 10) / 10;
                return nx + sep + y;
            });
        }

        var fingersLeft = [
            {
                f: 0, // Pinky (A key)
                body: "M 50 152 C 46 130, 44 105, 48 88 C 50 78, 52 68, 56 61 C 59 55, 66 53, 72 55 C 78 57, 82 63, 83 71 C 84 80, 83 92, 84 108 C 85 122, 86 132, 86 142 Z",
                nail: "M 57 70 C 56 62, 61 56, 68 57 C 75 58, 78 64, 77 72 C 73 74, 61 73, 57 70 Z",
                nailTip: "M 60 59 C 64 58, 71 59, 74 61",
                creases: ["M 52 82 Q 67 82 82 85", "M 50 108 Q 66 108 83 112", "M 50 142 Q 67 140 85 141"],
                pad: { cx: 68, cy: 72, r: 8 }
            },
            {
                f: 1, // Ring (S key)
                body: "M 88 140 C 90 118, 92 90, 95 72 C 97 58, 100 44, 104 37 C 107 31, 115 30, 119 32 C 124 34, 127 40, 128 48 C 129 60, 129 76, 130 96 C 131 114, 132 126, 134 134 Z",
                nail: "M 104 48 C 103 39, 108 33, 114 34 C 120 35, 124 41, 123 50 C 119 52, 108 51, 104 48 Z",
                nailTip: "M 106 36 C 110 35, 118 36, 121 38",
                creases: ["M 98 62 Q 112 61 127 63", "M 96 92 Q 112 91 128 93", "M 93 130 Q 112 128 131 128"],
                pad: { cx: 114, cy: 50, r: 8.5 }
            },
            {
                f: 2, // Middle (D key - tallest)
                body: "M 136 132 C 138 110, 139 82, 141 58 C 142 42, 145 28, 150 21 C 153 16, 161 15, 166 18 C 171 21, 174 27, 175 37 C 176 50, 176 70, 177 92 C 178 112, 179 125, 180 134 Z",
                nail: "M 150 36 C 149 26, 154 19, 160 20 C 166 21, 171 28, 170 38 C 165 40, 154 39, 150 36 Z",
                nailTip: "M 152 23 C 156 21, 164 22, 168 25",
                creases: ["M 144 50 Q 159 48 174 50", "M 143 82 Q 159 80 175 82", "M 141 124 Q 159 122 177 124"],
                pad: { cx: 160, cy: 38, r: 9 }
            },
            {
                f: 3, // Index (F key - angled slightly right)
                body: "M 182 136 C 185 114, 187 88, 191 68 C 193 54, 197 42, 201 36 C 205 31, 212 31, 217 34 C 222 37, 225 44, 226 53 C 226 66, 226 84, 225 106 C 224 124, 222 142, 220 156 Z",
                nail: "M 200 50 C 199 41, 204 35, 210 36 C 216 37, 220 44, 219 52 C 215 54, 204 53, 200 50 Z",
                nailTip: "M 202 38 C 206 37, 213 38, 217 41",
                creases: ["M 194 64 Q 209 63 223 66", "M 192 94 Q 208 93 223 96", "M 190 130 Q 207 128 221 134"],
                pad: { cx: 209, cy: 52, r: 8.5 }
            },
            {
                f: 8, // Thumb (Spacebar)
                body: "M 216 156 C 224 152, 238 148, 250 148 C 258 148, 268 153, 271 162 C 274 171, 271 180, 264 186 C 255 194, 244 204, 234 216 C 226 228, 222 238, 218 248 C 214 240, 212 225, 214 210 C 216 195, 214 175, 216 156 Z",
                nail: "M 252 163 C 250 155, 255 150, 261 152 C 267 154, 269 161, 267 168 C 262 170, 255 168, 252 163 Z",
                nailTip: "M 254 154 C 257 152, 263 153, 265 157",
                creases: ["M 238 178 Q 248 183 258 180", "M 226 215 Q 235 224 242 220"],
                pad: { cx: 260, cy: 165, r: 9 }
            }
        ];

        var palmLeft = {
            body: "M 36 270 C 35 240, 36 212, 38 190 C 40 170, 44 156, 50 148 L 88 126 L 136 120 L 182 124 L 220 148 C 222 170, 214 195, 220 216 C 228 235, 224 252, 168 270 Z",
            creases: [
                "M 218 175 C 190 200, 156 226, 125 258",
                "M 55 170 C 105 175, 155 182, 205 190",
                "M 50 158 C 95 152, 145 146, 180 152",
                "M 44 195 C 48 222, 58 245, 78 268"
            ],
            knuckles: [
                { cx: 68, cy: 148, r: 12 },
                { cx: 112, cy: 137, r: 13 },
                { cx: 158, cy: 132, r: 14 },
                { cx: 202, cy: 140, r: 13 }
            ]
        };

        var out = '<svg class="gm-hands" viewBox="0 0 600 270" aria-hidden="true">';
        out += '<defs>';
        out += '<linearGradient id="gm-skin-l" x1="0%" y1="0%" x2="100%" y2="100%">' +
               '<stop offset="0%" stop-color="#fff5ee"/>' +
               '<stop offset="20%" stop-color="#fde0cf"/>' +
               '<stop offset="60%" stop-color="#f7c8ac"/>' +
               '<stop offset="90%" stop-color="#ebad8c"/>' +
               '<stop offset="100%" stop-color="#da9570"/>' +
               '</linearGradient>';
        out += '<linearGradient id="gm-skin-r" x1="100%" y1="0%" x2="0%" y2="100%">' +
               '<stop offset="0%" stop-color="#fff5ee"/>' +
               '<stop offset="20%" stop-color="#fde0cf"/>' +
               '<stop offset="60%" stop-color="#f7c8ac"/>' +
               '<stop offset="90%" stop-color="#ebad8c"/>' +
               '<stop offset="100%" stop-color="#da9570"/>' +
               '</linearGradient>';
        out += '<linearGradient id="gm-nail-grad" x1="0%" y1="100%" x2="0%" y2="0%">' +
               '<stop offset="0%" stop-color="#f5d0c2"/>' +
               '<stop offset="40%" stop-color="#fae3da"/>' +
               '<stop offset="85%" stop-color="#fff6f2"/>' +
               '<stop offset="100%" stop-color="#ffffff"/>' +
               '</linearGradient>';
        out += '<linearGradient id="gm-skin-act" x1="0%" y1="0%" x2="0%" y2="100%">' +
               '<stop offset="0%" stop-color="#fffbeb"/>' +
               '<stop offset="20%" stop-color="#fde047"/>' +
               '<stop offset="65%" stop-color="#f59e0b"/>' +
               '<stop offset="100%" stop-color="#d97706"/>' +
               '</linearGradient>';
        out += '<radialGradient id="gm-palm-shade-l" cx="35%" cy="65%" r="60%">' +
               '<stop offset="0%" stop-color="#ffedd5" stop-opacity="0.35"/>' +
               '<stop offset="70%" stop-color="#d97706" stop-opacity="0.05"/>' +
               '<stop offset="100%" stop-color="#9a3412" stop-opacity="0.12"/>' +
               '</radialGradient>';
        out += '<linearGradient id="gm-fade-mask" x1="0" y1="0" x2="0" y2="100%">' +
               '<stop offset="0%" stop-color="#fff" stop-opacity="1"/>' +
               '<stop offset="84%" stop-color="#fff" stop-opacity="1"/>' +
               '<stop offset="100%" stop-color="#fff" stop-opacity="0"/>' +
               '</linearGradient>';
        out += '<mask id="gm-wrist-mask">' +
               '<rect x="0" y="0" width="600" height="270" fill="url(#gm-fade-mask)"/>' +
               '</mask>';
        out += '</defs>';

        out += '<g mask="url(#gm-wrist-mask)">';

        // Left Hand
        out += '<g class="gm-hand gm-hand-left">';
        out += '<path class="gm-palm" d="' + palmLeft.body + '"/>';
        out += '<path class="gm-palm-shade" d="' + palmLeft.body + '" fill="url(#gm-palm-shade-l)"/>';
        palmLeft.knuckles.forEach(function (k) {
            out += '<ellipse class="gm-knuckle-pad" cx="' + k.cx + '" cy="' + k.cy + '" rx="' + (k.rx || k.r) + '" ry="' + (k.r * 0.7) + '"/>';
        });
        palmLeft.creases.forEach(function (c) {
            out += '<path class="gm-crease gm-palm-crease" d="' + c + '"/>';
        });
        fingersLeft.forEach(function (fg) {
            out += '<g class="gm-hand-finger" data-f="' + fg.f + '">';
            out += '<path class="gm-finger-body" d="' + fg.body + '"/>';
            fg.creases.forEach(function (c) {
                out += '<path class="gm-crease" d="' + c + '"/>';
            });
            out += '<path class="gm-nail" d="' + fg.nail + '"/>';
            out += '<path class="gm-nail-tip" d="' + fg.nailTip + '"/>';
            out += '<circle class="gm-pad" cx="' + fg.pad.cx + '" cy="' + fg.pad.cy + '" r="' + fg.pad.r + '"/>';
            out += '<circle class="gm-pad-dot" cx="' + fg.pad.cx + '" cy="' + fg.pad.cy + '" r="' + (fg.pad.r * 0.45) + '"/>';
            out += '</g>';
        });
        out += '</g>';

        // Right Hand
        var rightIndexMap = { 0: 7, 1: 6, 2: 5, 3: 4, 8: 8 };
        out += '<g class="gm-hand gm-hand-right">';
        out += '<path class="gm-palm" d="' + mirrorD(palmLeft.body) + '"/>';
        palmLeft.knuckles.forEach(function (k) {
            out += '<ellipse class="gm-knuckle-pad" cx="' + (600 - k.cx) + '" cy="' + k.cy + '" rx="' + (k.rx || k.r) + '" ry="' + (k.r * 0.7) + '"/>';
        });
        palmLeft.creases.forEach(function (c) {
            out += '<path class="gm-crease gm-palm-crease" d="' + mirrorD(c) + '"/>';
        });
        fingersLeft.forEach(function (fg) {
            var rf = rightIndexMap[fg.f];
            var rcx = 600 - fg.pad.cx;
            out += '<g class="gm-hand-finger" data-f="' + rf + '">';
            out += '<path class="gm-finger-body" d="' + mirrorD(fg.body) + '"/>';
            fg.creases.forEach(function (c) {
                out += '<path class="gm-crease" d="' + mirrorD(c) + '"/>';
            });
            out += '<path class="gm-nail" d="' + mirrorD(fg.nail) + '"/>';
            out += '<path class="gm-nail-tip" d="' + mirrorD(fg.nailTip) + '"/>';
            out += '<circle class="gm-pad" cx="' + rcx + '" cy="' + fg.pad.cy + '" r="' + fg.pad.r + '"/>';
            out += '<circle class="gm-pad-dot" cx="' + rcx + '" cy="' + fg.pad.cy + '" r="' + (fg.pad.r * 0.45) + '"/>';
            out += '</g>';
        });
        out += '</g>';

        out += '</g>'; // end mask
        out += '</svg>';
        return out;
    }

    TypingGame.prototype.drawKeyboard = function (layout) {
        var kb = el('div', { class: 'gm-kb', 'aria-hidden': 'true' });
        this.keyEls = {};
        var self = this;
        layout.rows.forEach(function (row, r) {
            var rowEl = el('div', { class: 'gm-kb-row gm-kb-row-' + r });
            if (r === 3) rowEl.appendChild(self.keyShiftL = el('span', { class: 'gm-key gm-key-wide gm-f0', text: t('shift') }));
            row.forEach(function (pair, c) {
                var chars = Array.from(pair);
                var label = chars[0].toUpperCase() !== chars[0] ? chars[0].toUpperCase() : chars[0];
                var key = el('span', { class: 'gm-key gm-f' + FINGERS[r][c] + (r === 2 && (c === 3 || c === 6) ? ' is-home' : '') }, [
                    el('span', { class: 'gm-key-main', text: label }),
                    chars[1] && chars[1].toLowerCase() === chars[0] ? null : el('span', { class: 'gm-key-alt', text: chars[1] || '' })
                ]);
                self.keyEls[r + ':' + c] = key;
                rowEl.appendChild(key);
            });
            if (r === 3) rowEl.appendChild(self.keyShiftR = el('span', { class: 'gm-key gm-key-wide gm-f7', text: t('shift') }));
            kb.appendChild(rowEl);
        });
        this.keySpace = el('span', { class: 'gm-key gm-key-space gm-f8', text: t('space') });
        kb.appendChild(el('div', { class: 'gm-kb-row' }, [this.keySpace]));
        return kb;
    };

    TypingGame.prototype.paint = function () {
        var st = this.state;
        var self = this;
        this.chars.forEach(function (span, i) {
            span.classList.toggle('is-done', i < st.pos);
            span.classList.toggle('is-err', i < st.pos && !!st.wrongAt[i]);
            span.classList.toggle('is-cur', i === st.pos);
            span.classList.toggle('is-bad', i === st.pos && !!st.wrongAt[i]);
        });
        var cur = this.chars[st.pos];
        if (cur) {
            var box = this.textBox;
            var top = cur.offsetTop - box.offsetTop;
            if (top > box.scrollTop + box.clientHeight - 48 || top < box.scrollTop) box.scrollTop = Math.max(0, top - 24);
        }

        // Next key on the keyboard, with the opposite hand's Shift.
        if (this.keyEls) {
            Object.keys(this.keyEls).forEach(function (k) { self.keyEls[k].classList.remove('is-next'); });
        }
        if (this.keySpace) this.keySpace.classList.remove('is-next');
        if (this.keyShiftL) this.keyShiftL.classList.remove('is-next');
        if (this.keyShiftR) this.keyShiftR.classList.remove('is-next');

        var ch = st.text[st.pos];

        // Virtual Hands (TypingClub style)
        if (this.vk) {
            this.vk.reset();
            if (ch != null) {
                var isCy = this.layoutKey === 'ru' || this.id === 'cyrillic';
                var keyInfo = charToKey(ch, isCy);
                if (keyInfo) {
                    this.vk.press(keyInfo.key);
                    if (keyInfo.shift) {
                        var side = (VKeyboardHand.FINGER_MAP[keyInfo.key] || '').charAt(0);
                        this.vk.press(side === 'l' ? 'shift-right' : 'shift-left');
                    }
                }
            }
        }

        var info = ch != null ? st.map[ch] || st.map[ch.toLowerCase()] : null;
        // Which finger: it glows on the hands over the keyboard (and Shift's pinky with it).
        if (this.handsBox) {
            var on = info ? [info.finger] : [];
            if (info && !info.space && (info.shift || (ch !== ch.toLowerCase() && st.map[ch.toLowerCase()]))) on.push(info.finger <= 3 ? 7 : 0);
            Array.prototype.forEach.call(this.handsBox.querySelectorAll('[data-f]'), function (shape) {
                shape.classList.toggle('is-on', on.indexOf(parseInt(shape.getAttribute('data-f'), 10)) >= 0);
            });
            this.handsBox.setAttribute('title', info ? t('finger_' + info.finger) : '');
        }
        if (this.fingerBadge) {
            if (info) {
                var fName = t('finger_' + info.finger);
                if (info.shift || (ch !== ch.toLowerCase() && st.map[ch.toLowerCase()])) {
                    fName += ' + Shift (' + t('finger_' + (info.finger <= 3 ? 7 : 0)) + ')';
                }
                this.fingerBadge.innerHTML = '<svg class="gm-finger-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg><span>' + escapeHtml(fName) + '</span>';
                this.fingerBadge.style.display = 'inline-flex';
            } else {
                this.fingerBadge.style.display = 'none';
            }
        }
        // The legacy drawn keyboard (drawKeyboard) is not on the page: the vkeyboardhand
        // keyboard replaced it, so keyEls / keySpace may be missing. The original threw
        // a TypeError here on every key (and so skipped the auto-focus in start()).
        if (info && this.keyEls) {
            if (info.space) { if (this.keySpace) this.keySpace.classList.add('is-next'); }
            else {
                var keyEl = this.keyEls[info.r + ':' + info.c];
                if (keyEl) keyEl.classList.add('is-next');
                if (info.shift || (ch !== ch.toLowerCase() && st.map[ch.toLowerCase()])) {
                    (info.finger <= 3 ? this.keyShiftR : this.keyShiftL).classList.add('is-next');
                }
            }
        }
    };

    TypingGame.prototype.onInput = function () {
        var st = this.state;
        if (!st || st.finished) { this.input.value = ''; return; }
        var typed = Array.from(this.input.value);
        this.input.value = '';
        for (var i = 0; i < typed.length; i++) this.press(normalizeChar(typed[i]));
    };

    TypingGame.prototype.press = function (ch) {
        var st = this.state;
        if (!st || st.finished) return;
        if (st.started === null) {
            st.started = Date.now();
            var self = this;
            this.timer = setInterval(function () { self.tick(); }, 250);
        }
        var want = st.text[st.pos];
        if (ch === want) {
            st.pos++;
            this.layoutWarn.hidden = true;
            Sound.play('type');
        } else {
            st.errors++;
            st.wrongAt[st.pos] = true;
            Sound.play('error');
            // A Latin letter where Cyrillic is expected, or the other way round:
            // the system layout is wrong, not the finger.
            if (/\p{L}/u.test(ch) && /\p{L}/u.test(want) && isCyr(ch) !== isCyr(want)) this.layoutWarn.hidden = false;
            this.stage.classList.remove('is-shake');
            void this.stage.offsetWidth;
            this.stage.classList.add('is-shake');
        }
        this.tick();
        this.paint();
        if (st.pos >= st.text.length) this.finish();
    };

    TypingGame.prototype.metrics = function () {
        var st = this.state;
        var ms = st.started ? Date.now() - st.started : 0;
        var minutes = ms / 60000;
        // The first seconds say nothing about speed (one key in 0.1 s is 120 WPM).
        var wpm = ms >= 3000 ? Math.round((st.pos / 5) / minutes) : 0;
        var acc = st.pos + st.errors > 0 ? Math.round((st.pos / (st.pos + st.errors)) * 100) : 100;
        return { wpm: wpm, acc: acc, ms: ms };
    };

    TypingGame.prototype.tick = function () {
        if (!this.state) return;
        var m = this.metrics();
        this.statWpm.textContent = String(m.wpm);
        this.statAcc.textContent = m.acc + '%';
        this.statTime.textContent = clock(m.ms);
        this.statProgress.style.width = Math.round(this.state.pos / this.state.text.length * 100) + '%';
        this.statWpm.parentNode.parentNode.classList.toggle('is-ok', m.wpm >= this.state.goal.wpm);
        this.statAcc.parentNode.parentNode.classList.toggle('is-ok', m.acc >= this.state.goal.acc);
        this.statAcc.parentNode.parentNode.classList.toggle('is-low', m.acc < 85);
    };

    TypingGame.prototype.finish = function () {
        var self = this;
        var st = this.state;
        st.finished = true;
        clearInterval(this.timer);
        this.timer = null;
        this.input.blur();

        var m = this.metrics();
        var s = m.acc < 85 ? 0 : (m.acc >= st.goal.acc && m.wpm >= st.goal.wpm ? 3 : (m.acc >= st.goal.acc || m.wpm >= st.goal.wpm ? 2 : 1));
        var prog = this.progress();
        prog.stars[st.index] = Math.max(prog.stars[st.index] || 0, s);
        var best = prog.best[st.index] || { wpm: 0, acc: 0 };
        prog.best[st.index] = { wpm: Math.max(best.wpm, m.wpm), acc: Math.max(best.acc, m.acc) };
        if (s > 0) prog.unlocked = Math.max(prog.unlocked, Math.min(st.index + 1, this.lessons().length - 1));
        store.set(this.progressKey(), prog);

        var hasNext = st.index + 1 < this.lessons().length && s > 0;
        var card = el('div', { class: 'gm-result' });
        card.innerHTML =
            '<div class="gm-result-stars">' + stars(s, 'gm-ic gm-ic-lg') + '</div>' +
            '<p class="gm-result-title">' + escapeHtml(t('result_title')) + '</p>' +
            '<p class="gm-result-text">' + escapeHtml(t(s === 0 ? 'result_low' : (s === 3 ? 'result_great' : 'result_good'))) + '</p>' +
            '<div class="gm-result-stats">' +
                '<div><strong>' + m.wpm + '</strong><span>' + escapeHtml(t('wpm')) + '</span></div>' +
                '<div><strong>' + m.acc + '%</strong><span>' + escapeHtml(t('accuracy')) + '</span></div>' +
                '<div><strong>' + st.errors + '</strong><span>' + escapeHtml(t('errors')) + '</span></div>' +
                '<div><strong>' + clock(m.ms) + '</strong><span>' + escapeHtml(t('time')) + '</span></div>' +
            '</div>';
        var actions = el('div', { class: 'gm-result-actions' }, [
            el('button', { type: 'button', class: 'lp-btn lp-btn-ghost h-11 px-5', html: icon('rotate') + '<span>' + escapeHtml(t('retry')) + '</span>', onclick: function () { self.start(st.index); } }),
            hasNext ? el('button', { type: 'button', class: 'lp-btn lp-btn-yellow h-11 px-5', html: '<span>' + escapeHtml(t('next')) + '</span>' + icon('arrowRight'), onclick: function () { self.start(st.index + 1); } }) : null,
            el('button', { type: 'button', class: 'lp-btn lp-btn-navy h-11 px-5', html: icon('list') + '<span>' + escapeHtml(t('back')) + '</span>', onclick: function () { self.render(); } })
        ]);
        card.appendChild(actions);
        this.stage.replaceChildren(card);
        this.stage.classList.add('is-result');
        if (this.keyboard) this.keyboard.classList.add('is-dim');
        if (this.handsBox) this.handsBox.classList.add('is-dim');
        if (this.vk) this.vk.reset();

        var unlocked = s > 0 && st.index + 1 < this.lessons().length;
        modal({
            top: '<div class="gm-result-stars">' + stars(s, 'gm-ic gm-ic-xl') + '</div>',
            kicker: t('lesson', { n: st.index + 1 }),
            title: s === 0 ? t('result_try') : t('result_title'),
            text: escapeHtml(t(s === 0 ? 'result_low' : (s === 3 ? 'result_great' : 'result_good')))
                + (unlocked ? '<br><strong class="gm-unlock">' + icon('check', 'gm-ic gm-ic-sm') + ' ' + escapeHtml(t('unlocked', { name: t('lesson', { n: st.index + 2 }) })) + '</strong>' : ''),
            tone: s === 0 ? 'low' : 'win',
            stats: [[m.wpm, t('wpm')], [m.acc + '%', t('accuracy')], [st.errors, t('errors')], [clock(m.ms), t('time')]],
            actions: [
                hasNext ? { label: t('next'), icon: 'arrowRight', after: true, primary: true, run: function () { self.start(st.index + 1); } } : null,
                { label: t('retry'), icon: 'rotate', primary: !hasNext, run: function () { self.start(st.index); } },
                { label: t('back'), icon: 'list', run: function () { self.render(); } }
            ]
        });
    };


    /* ──────────────────────────────── Boot ──────────────────────────────── */

    var GAMES = ['latin', 'cyrillic'];
    var LANGS = ['uz', 'ru', 'en'];
    var HEADER_ICON = { latin: 'keyboard', cyrillic: 'languages' };

    var app = { lang: 'uz', game: 'latin', active: null };

    function pickLang() {
        var q = new URLSearchParams(location.search).get('lang');
        if (q && LANGS.indexOf(q) >= 0) return q;
        var saved = store.get('lang', null);
        return LANGS.indexOf(saved) >= 0 ? saved : 'uz';
    }

    // ?game=latin|cyrillic&level=N, or ?lesson=N, or #N.
    function readRoute() {
        var q = new URLSearchParams(location.search);
        var game = q.get('game');
        if (GAMES.indexOf(game) < 0) game = null;
        var level = parseInt(q.get('level') || q.get('lesson') || '', 10);
        if (isNaN(level) || level < 1) {
            var h = (location.hash || '').match(/^#(\d+)$/);
            level = h ? parseInt(h[1], 10) : null;
        }
        return { game: game, level: level };
    }

    // Strings come from js/i18n.js (generated from i18n/*.json by tools/build_i18n.py),
    // so the page also works from disk (file://), where fetch() is blocked.
    function loadStrings(lang) {
        var all = window.ITF_I18N || {};
        return all[lang] ? Promise.resolve(all[lang]) : Promise.reject(new Error('js/i18n.js has no "' + lang + '" strings'));
    }

    // Static labels in index.html: data-i18n (text) and data-i18n-title (title + aria-label).
    function applyStrings() {
        document.documentElement.lang = app.lang;
        Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (node) {
            node.textContent = t(node.getAttribute('data-i18n'));
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-title]'), function (node) {
            var s = t(node.getAttribute('data-i18n-title'));
            node.setAttribute('title', s);
            node.setAttribute('aria-label', s);
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (btn) {
            var on = btn.getAttribute('data-lang') === app.lang;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute('content', t('game_' + app.game + '_desc'));
    }

    function paintGameSwitch() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-game-switch]'), function (btn) {
            var on = btn.getAttribute('data-game-switch') === app.game;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var ic = document.getElementById('gm-header-icon');
        if (ic) ic.innerHTML = icon(HEADER_ICON[app.game], 'h-5 w-5');
    }

    // Opens a game on its lesson list, or straight on lesson `level` (1-based).
    function openGame(game, level) {
        if (app.active && app.active.stop) app.active.stop();
        var oldModal = document.querySelector('.gm-modal');
        if (oldModal) oldModal.remove();
        app.game = game;
        store.set('last_game', game);
        paintGameSwitch();
        applyStrings();
        var stage = document.getElementById('gm-stage');
        var box = el('div', { class: 'gm-game gm-game-' + game });
        stage.replaceChildren(box);
        var active = new TypingGame(box, { id: game, layout: game === 'cyrillic' ? 'ru' : 'latin' });
        app.active = active;
        if (level && level >= 1 && level <= active.lessons().length) active.start(level - 1);
        else active.render();
    }

    function currentLevel() {
        var g = app.active;
        return g && g.state && !g.state.finished ? g.state.index + 1 : null;
    }

    function setLang(lang) {
        if (LANGS.indexOf(lang) < 0 || lang === app.lang) return;
        loadStrings(lang).then(function (strings) {
            app.lang = lang;
            store.set('lang', lang);
            var q = new URLSearchParams(location.search);
            if (q.has('lang')) {
                q.set('lang', lang);
                try { history.replaceState(history.state, '', '?' + q.toString()); } catch (e) { /* file:// */ }
            }
            ITF.setStrings(strings);
            openGame(app.game, currentLevel());
        }).catch(function (err) { console.error(err); });
    }

    function boot() {
        ITF.initHeaderControls();
        var route = readRoute();
        var game = route.game || (GAMES.indexOf(store.get('last_game', null)) >= 0 ? store.get('last_game', null) : 'latin');
        app.lang = pickLang();

        // The address always names the game, so the first render does not push a history entry.
        var q = new URLSearchParams(location.search);
        q.set('game', game);
        if (route.level) q.set('level', String(route.level));
        q.delete('lesson');
        try { history.replaceState(null, '', '?' + q.toString()); } catch (e) { /* file:// */ }

        Array.prototype.forEach.call(document.querySelectorAll('[data-game-switch]'), function (btn) {
            btn.addEventListener('click', function () {
                var id = btn.getAttribute('data-game-switch');
                Sound.play('click');
                if (id !== app.game || currentLevel()) openGame(id, null);
            });
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (btn) {
            btn.addEventListener('click', function () { Sound.play('click'); setLang(btn.getAttribute('data-lang')); });
        });

        loadStrings(app.lang).catch(function (err) {
            console.error(err);
            app.lang = 'uz';
            return loadStrings('uz');
        }).then(function (strings) {
            ITF.setStrings(strings);
            openGame(game, route.level);
        }, function (err) {
            console.error(err);
            var stage = document.getElementById('gm-stage');
            if (stage) stage.textContent = 'Could not load the translations (js/i18n.js). Run python3 tools/build_i18n.py.';
        });
    }

    window.addEventListener('popstate', function () {
        if (!app.active) return;
        var route = readRoute();
        var game = route.game || 'latin';
        if (game !== app.game) { openGame(game, route.level); return; }
        updateHeaderTitle(game, route.level);
        if (route.level && route.level >= 1 && app.active.start) app.active.start(route.level - 1);
        else if (app.active.render) app.active.render();
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
