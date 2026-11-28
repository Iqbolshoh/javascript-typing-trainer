/**
 * vkeyboardhand.js
 * ---------------------------------------------------------------------------
 * Interactive touch-typing widget: an SVG keyboard + SVG hands, linked by JavaScript events.
 * Plain HTML + JS, zero dependencies, works with Vue / React / Angular and other frameworks;
 * can be included locally, from a CDN or installed from npm.
 *
 * Features:
 *  - loads / injects keyboard.svg and hand.svg inline (fetch or a markup string)
 *  - listens to real keys (KeyboardEvent): key highlight + matching hand pose
 *  - clicking a key on the drawing also plays the demo (no real keyboard needed)
 *  - three-level mapping key -> finger -> SVG id (each can be overridden)
 *  - finger label, finger colours, themes, callbacks, a full lifecycle API
 *
 * GitHub : https://github.com/ayuday/vkeyboardhand
 * Issues : https://github.com/ayuday/vkeyboardhand/issues
 * npm    : https://www.npmjs.com/package/vkeyboardhand
 * MIT License
 */

/* eslint-disable no-unused-vars */
(function (global, factory) {
  if (typeof exports === 'object' && typeof module !== 'undefined') {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define(factory);
  } else {
    global = global || self;
    global.VKeyboardHand = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ======================================================================
   * 1. Key map (data layer)
   * KeyboardEvent.code -> key name -> SVG id (letter-bg-* / hand-*)
   * ==================================================================== */

  const KEY_MAP = {
    // Letters
    KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyT: 't',
    KeyY: 'y', KeyU: 'u', KeyI: 'i', KeyO: 'o', KeyP: 'p',
    KeyA: 'a', KeyS: 's', KeyD: 'd', KeyF: 'f', KeyG: 'g',
    KeyH: 'h', KeyJ: 'j', KeyK: 'k', KeyL: 'l',
    KeyZ: 'z', KeyX: 'x', KeyC: 'c', KeyV: 'v', KeyB: 'b',
    KeyN: 'n', KeyM: 'm',

    // Digits and symbols row
    Backquote: 'tilda',
    Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5',
    Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9', Digit0: '0',
    Minus: 'minus', Equal: 'equal',

    // Middle / bottom row symbols
    BracketLeft: 'left-center-bracket',
    BracketRight: 'right-center-bracket',
    Backslash: 'backslash',
    Semicolon: 'semicolon',
    Quote: 'quote',
    Comma: 'comma',
    Period: 'dot',
    Slash: 'slash',

    // Function keys
    Tab: 'tab',
    CapsLock: 'capslock',
    Enter: 'enter',
    Backspace: 'backspace',
    Space: 'space',
    ShiftLeft: 'shift-left',
    ShiftRight: 'shift-right',
    ControlLeft: 'control',
    AltLeft: 'alt-left',
    AltRight: 'alt-right'
  };

  /**
   * Finger map: key name -> finger
   * finger values:
   *  lp left little | lr left ring | lm left middle | li left index
   *  ri right index | rm right middle | rr right ring | rp right little
   *  th thumb (space)
   */
  const FINGER_MAP = {
    tilda: 'lp', '1': 'lp', q: 'lp', a: 'lp', z: 'lp',
    tab: 'lp', capslock: 'lp', 'shift-left': 'lp', control: 'lp',

    '2': 'lr', w: 'lr', s: 'lr', x: 'lr',
    '3': 'lm', e: 'lm', d: 'lm', c: 'lm',
    '4': 'li', '5': 'li', r: 'li', t: 'li', f: 'li', g: 'li', v: 'li', b: 'li',

    '6': 'ri', '7': 'ri', y: 'ri', u: 'ri', h: 'ri', j: 'ri', n: 'ri', m: 'ri',
    '8': 'rm', i: 'rm', k: 'rm', comma: 'rm',
    '9': 'rr', o: 'rr', l: 'rr', dot: 'rr',
    '0': 'rp', minus: 'rp', equal: 'rp', p: 'rp',
    'left-center-bracket': 'rp', 'right-center-bracket': 'rp', backslash: 'rp',
    semicolon: 'rp', quote: 'rp', slash: 'rp',
    enter: 'rp', 'shift-right': 'rp', backspace: 'rp', 'alt-right': 'rp',

    space: 'th'
  };

  /** Finger names and colours (CSS variables, can be overridden as a whole) */
  const FINGERS = {
    lp: { name: 'Left little finger', color: 'var(--vk-finger-lp, #ff9f43)' },
    lr: { name: 'Left ring finger', color: 'var(--vk-finger-lr, #f368e0)' },
    lm: { name: 'Left middle finger', color: 'var(--vk-finger-lm, #17c0eb)' },
    li: { name: 'Left index finger', color: 'var(--vk-finger-li, #1dd1a1)' },
    ri: { name: 'Right index finger', color: 'var(--vk-finger-ri, #0abde3)' },
    rm: { name: 'Right middle finger', color: 'var(--vk-finger-rm, #a29bfe)' },
    rr: { name: 'Right ring finger', color: 'var(--vk-finger-rr, #fd79a8)' },
    rp: { name: 'Right little finger', color: 'var(--vk-finger-rp, #fdcb6e)' },
    th: { name: 'Thumb', color: 'var(--vk-finger-th, #6c5ce7)' }
  };

  const MODIFIER_KEYS = {
    'shift-left': true,
    'shift-right': true,
    'alt-left': true,
    'alt-right': true,
    control: true
  };

  /** Theme name -> theme class inside hand.svg's own styles (hand colours follow the theme) */
  const HAND_THEME_CLASS = {
    dark: 'theme-dark',
    robot: 'theme-robot',
    kingfish: 'theme-kingfish',
    milk: 'kb-milk',
    colorful: 'kb-milk' // hand.svg has no rainbow hands, reuse the light hand style
  };

  /** Default options */
  const DEFAULTS = {
    keyboard: './svg/keyboard.svg', // URL / SVG markup string / SVGElement
    hand: './svg/hand.svg',         // URL / SVG markup string / SVGElement
    theme: 'colorful',          // bone | dark | robot | kingfish | colorful (default: rainbow)
    listenKeyboard: true,       // listen to the real keyboard
    enableClick: true,          // allow clicking keys for a demo
    preventScroll: true,        // stop arrow keys / space from scrolling the page
    showFingerLabel: true,      // show the finger hint label
    showFingerColors: false,    // colour keys by finger (on by default in the colorful theme, optional elsewhere)
    showBanner: true,           // print a version + repository banner to the console after init
    showHandBoth: true,        // keep both hands in their resting pose while a key is pressed (true: both hands always shown; false: a left-hand key hides the right hand and vice versa)
    holdDelay: 80,              // hand pose transition delay (ms)
    keyboardClass: 'standard-kb',
    onKeyDown: null,
    onKeyUp: null,
    onKeyClick: null,
    onReady: null,
    onError: null,
    fingerMap: null,            // overrides FINGER_MAP
    keyMap: null                // overrides KEY_MAP
  };

  /* ======================================================================
   * 2. Helpers
   * ==================================================================== */

  const isString = (v) => typeof v === 'string';
  const isFn = (v) => typeof v === 'function';

  function resolveUrl(url) {
    try {
      return new URL(url, document.baseURI).href;
    } catch (e) {
      return url;
    }
  }

  function parseSvg(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const err = doc.querySelector('parsererror');
    if (err) throw new Error('Could not parse the SVG: ' + err.textContent);
    return doc.documentElement;
  }

  /** Turns an SVG markup string / URL / element into an SVGElement */
  async function loadSvg(source) {
    if (source == null) return null;
    if (typeof source === 'string') {
      const trimmed = source.trim();
      if (trimmed.indexOf('<svg') === 0 || trimmed.indexOf('<?xml') === 0) {
        const svg = parseSvg(trimmed);
        scopeSvgStyles(svg);
        return svg;
      }
      const res = await fetch(resolveUrl(trimmed));
      if (!res.ok) throw new Error('Could not load the SVG: ' + trimmed + ' (HTTP ' + res.status + ')');
      const text = await res.text();
      const svg = parseSvg(text);
      scopeSvgStyles(svg);
      return svg;
    }
    if (typeof source.querySelector === 'function') {
      const clone = source.cloneNode(true);
      scopeSvgStyles(clone);
      return clone;
    }
    throw new Error('Unknown SVG source');
  }

  function setDisplay(el, display) {
    if (!el) return;
    el.style.display = display;
  }

  /**
   * Scopes the SVG's own <style> rules to that SVG so they do not leak into the host page.
   * (Unscoped, hand.svg's `.st0 { display: none }` would hit every other
   *  class="st0" element on the page, such as the keyboard's key backgrounds.)
   */
  let svgScopeCounter = 0;
  function scopeSvgStyles(svg) {
    const scopeClass = 'vk-injected-' + (++svgScopeCounter);
    svg.classList.add(scopeClass);

    const styles = Array.prototype.slice.call(
      svg.getElementsByTagNameNS
        ? svg.getElementsByTagNameNS('http://www.w3.org/2000/svg', 'style')
        : svg.querySelectorAll('style')
    );

    styles.forEach((style) => {
      const css = style.textContent || '';
      if (!css.trim()) return;
      style.textContent = css.replace(/([^{}]+)\{/g, (match, selectors) => {
        const trimmed = selectors.trim();
        // Skip at-rule headers such as @media / @keyframes (the rules inside are still matched later)
        if (!trimmed || trimmed.charAt(0) === '@') return match;
        const scoped = trimmed
          .split(',')
          .map((s) => {
            const t = s.trim();
            if (!t) return s;
            if (t.indexOf('.' + scopeClass) === 0) return t;
            // Compound selectors that start with a class, such as `.theme-dark .st1` / `.kb-colorful .st1`:
            // the scope class is joined to the first class on the SVG root; other selectors get a descendant scope
            const m = t.match(/^(\.[A-Za-z_][\w-]*)([\s>+~].*)?$/);
            if (m) {
              return m[2] ? '.' + scopeClass + m[1] + m[2] : '.' + scopeClass + ' ' + m[1];
            }
            return '.' + scopeClass + ' ' + t;
          })
          .join(', ');
        return scoped + '{';
      });
    });
  }

  /* ======================================================================
   * 3. Main class
   * ==================================================================== */

  class VKeyboardHand {
    /**
     * @param {HTMLElement|string} container mount container (element or selector)
     * @param {Object} [options] options, see DEFAULTS
     */
    constructor(container, options) {
      this.options = Object.assign({}, DEFAULTS, options || {});
      this.keyMap = Object.assign({}, KEY_MAP, this.options.keyMap || {});
      this.fingerMap = Object.assign({}, FINGER_MAP, this.options.fingerMap || {});

      this.container = isString(container)
        ? document.querySelector(container)
        : container;
      if (!this.container) {
        throw new Error('VKeyboardHand: mount container not found ' + container);
      }

      this.root = null;       // widget root node
      this.keyboardSvg = null;
      this.handSvg = null;
      this.handGroups = {};   // id -> <g>
      this.keyPaths = {};     // key -> <path id="letter-bg-*">
      this.held = {};         // keys held down right now
      this.fingerLabel = null;
      this.pressed = false;
      this.destroyed = false;
      this._bound = {
        onKeyDown: this._onKeyDown.bind(this),
        onKeyUp: this._onKeyUp.bind(this),
        onBlur: this._onBlur.bind(this)
      };

      this._build();
      this._init();
    }

    /* ------------------------- DOM ------------------------- */

    _build() {
      this.root = document.createElement('div');
      this.root.className = 'vk-hand vk-theme-' + (this.options.theme || 'bone');
      this.root.setAttribute('role', 'application');
      this.root.setAttribute('aria-label', 'Interactive touch-typing keyboard');

      this.keyboardWrap = document.createElement('div');
      this.keyboardWrap.className = 'vk-keyboard';
      this.keyboardWrap.id = 'vk-keyboard';

      this.handWrap = document.createElement('div');
      this.handWrap.className = 'vk-hand-layer';
      this.handWrap.id = 'vk-hand-layer';

      this.root.appendChild(this.keyboardWrap);
      this.root.appendChild(this.handWrap);

      if (this.options.showFingerLabel) {
        this.fingerLabel = document.createElement('div');
        this.fingerLabel.className = 'vk-finger-label';
        this.fingerLabel.innerHTML =
          '<span class="vk-finger-dot"></span><span class="vk-finger-text">Waiting for a key…</span>';
        this.root.appendChild(this.fingerLabel);
      }

      this.container.appendChild(this.root);
    }

    async _init() {
      try {
        const [keyboardSvg, handSvg] = await Promise.all([
          loadSvg(this.options.keyboard),
          loadSvg(this.options.hand)
        ]);
        if (this.destroyed) return;
        this._mountKeyboard(keyboardSvg);
        this._mountHand(handSvg);
        this._bind();
        this._reset(true);
        if (isFn(this.options.onReady)) this.options.onReady(this);
        this._logBanner();
      } catch (err) {
        if (isFn(this.options.onError)) this.options.onError(err);
        else console.error('[VKeyboardHand]', err);
      }
    }

    _mountKeyboard(svg) {
      if (!svg) return;
      svg.classList.add(this.options.keyboardClass);
      svg.setAttribute('aria-hidden', 'true');
      this.keyboardWrap.appendChild(svg);
      this.keyboardSvg = svg;

      // Collect the key background paths: letter-bg-*
      svg.querySelectorAll('[id^="letter-bg-"]').forEach((el) => {
        const key = el.id.slice('letter-bg-'.length);
        this.keyPaths[key] = el;
        if (this.options.enableClick) {
          el.classList.add('vk-clickable');
          el.style.cursor = 'pointer';
        }
      });
      this._applyFingerColors();

      // Collect the key labels: letter-* (inverted while active)
      this.keyTexts = {};
      svg.querySelectorAll('[id^="letter-"]').forEach((el) => {
        if (el.id.indexOf('letter-bg-') === 0) return;
        if (el.id.indexOf('letter-upper-') === 0) {
          el.remove();
          return;
        }
        // letter-lower-q belongs to the same key q
        const key = el.id.slice('letter-'.length).replace(/^(upper|lower)-/, '');
        (this.keyTexts[key] = this.keyTexts[key] || []).push(el);
      });
    }

    _mountHand(svg) {
      if (!svg) return;
      svg.setAttribute('aria-hidden', 'true');
      this.handWrap.appendChild(svg);
      this.handSvg = svg;

      svg.querySelectorAll('g[id]').forEach((g) => {
        this.handGroups[g.id] = g;
      });

      const hc = HAND_THEME_CLASS[this.options.theme];
      if (hc) svg.classList.add(hc);
    }

    _bind() {
      if (this.options.listenKeyboard) {
        window.addEventListener('keydown', this._bound.onKeyDown, true);
        window.addEventListener('keyup', this._bound.onKeyUp, true);
        window.addEventListener('blur', this._bound.onBlur);
      }

      this._clickHandler = (e) => this._onKeyClick(e);
      this.setClickEnabled(this.options.enableClick);
    }

    /* ------------------------- Events ------------------------- */

    _codeToKey(code) {
      if (this.keyMap[code]) return this.keyMap[code];
      // A key name (such as 'q') may also be passed directly
      if (/^[a-z0-9]$/.test(code)) return code.toLowerCase();
      return null;
    }

    _onKeyDown(e) {
      if (this.destroyed) return;
      const key = this._codeToKey(e.code || e.key);
      if (!key) return;

      if (this.options.preventScroll) {
        const blocked = [
          'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
          'PageUp', 'PageDown', 'Home', 'End', 'Tab'
        ];
        if (blocked.indexOf(e.code) !== -1) e.preventDefault();
      }

      this.press(key, { event: e });
    }

    _onKeyUp(e) {
      if (this.destroyed) return;
      const key = this._codeToKey(e.code || e.key);
      if (!key) return;
      this.release(key, { event: e });
    }

    _onBlur() {
      if (this.destroyed) return;
      this.reset();
    }

    _onKeyClick(e) {
      const path = e.target.closest
        ? e.target.closest('[id^="letter-bg-"]')
        : null;
      if (!path) return;
      const key = path.id.slice('letter-bg-'.length);
      if (isFn(this.options.onKeyClick)) {
        this.options.onKeyClick({ key, finger: this.fingerMap[key] || '' }, this);
      }
      // Click demo: light up for 500 ms, then restore
      this.press(key, { viaClick: true });
      clearTimeout(this._clickTimer);
      this._clickTimer = setTimeout(() => this.release(key, { viaClick: true }), 450);
    }

    /* ------------------------- Core linkage ------------------------- */

    /**
     * Presses a key (key name such as 'q' / 'shift-left')
     * @param {string} key
     * @param {Object} [meta]
     */
    press(key, meta) {
      if (this.destroyed) return this;
      if (!this.keyPaths[key]) return this;
      this.held[key] = true;
      this._render(key, meta);
      if (isFn(this.options.onKeyDown)) {
        this.options.onKeyDown({
          key,
          code: key,
          finger: this.fingerMap[key] || '',
          fingerName: this._fingerName(key),
          held: Object.keys(this.held)
        }, this);
      }
      return this;
    }

    /**
     * Releases a key
     * @param {string} key
     * @param {Object} [meta]
     */
    release(key, meta) {
      if (this.destroyed) return this;
      delete this.held[key];
      this._render(null, meta);
      if (isFn(this.options.onKeyUp)) {
        this.options.onKeyUp({
          key,
          finger: this.fingerMap[key] || '',
          held: Object.keys(this.held)
        }, this);
      }
      return this;
    }

    /**
     * Resets every highlight and hand pose (both hands back to rest)
     */
    reset() {
      if (this.destroyed) return this;
      this.held = {};
      this._render(null, { viaReset: true });
      return this;
    }

    /**
     * Plays a sequence of keys (a typing demo): press each key -> hold -> release -> pause -> next key.
     * Useful with the keyboard listener off (listenKeyboard: false) to demo words / fingering from a script.
     * @param {string|string[]} keys key sequence: a string (such as 'hello', lower-cased, space becomes 'space')
     *                              or an array of key names (such as ['h','e','l','l','o'])
     * @param {Object} [options] optional settings
     * @param {number} [options.pressTime=500] how long each key is held (ms)
     * @param {number} [options.gap=150] pause after a release before the next key (ms)
     * @param {boolean} [options.loop=false] loop the sequence (default false: play once; true: loop until the widget is destroyed)
     * @param {Function} [options.onStep] per-step callback onStep(key, kb)
     * @returns {Promise<void>} resolves when playback finishes
     */
    play(keys, options) {
      const opts = options || {};
      const list = Array.isArray(keys)
        ? keys
        : String(keys).toLowerCase().split('').map((c) => (c === ' ' ? 'space' : c));
      const pressTime = opts.pressTime == null ? 500 : opts.pressTime;
      const gap = opts.gap == null ? 150 : opts.gap;
      const loop = !!opts.loop;

      const run = () => list.reduce((chain, key) => chain.then(() => new Promise((resolve) => {
        if (this.destroyed || !this.keyPaths[key]) return resolve();
        this.press(key);
        if (isFn(opts.onStep)) opts.onStep(key, this);
        setTimeout(() => {
          this.release(key);
          setTimeout(resolve, gap);
        }, pressTime);
      })), Promise.resolve()).then(() => {
        if (loop && !this.destroyed) return run();
      });

      return run();
    }

    /** Internal render: key highlight + hand pose + finger label */
    _render(activeKey, meta) {
      // 1. Key highlight
      Object.keys(this.keyPaths).forEach((k) => {
        const el = this.keyPaths[k];
        const on = !!this.held[k];
        el.classList.toggle('active', on);
        const texts = this.keyTexts[k];
        if (texts) texts.forEach((t) => t.classList.toggle('active', on));
      });

      // 2. Hand pose
      this._renderHand();

      // 3. Finger label
      if (this.fingerLabel) {
        if (activeKey) {
          const finger = this.fingerMap[activeKey] || '';
          const info = FINGERS[finger];
          this.fingerLabel.classList.add('vk-visible');
          const dot = this.fingerLabel.querySelector('.vk-finger-dot');
          const text = this.fingerLabel.querySelector('.vk-finger-text');
          if (info) {
            dot.style.background = info.color;
            text.textContent = info.name + ' presses ' + activeKey.toUpperCase();
          } else {
            dot.style.background = 'var(--vk-accent, #79bbff)';
            text.textContent = 'Key ' + activeKey.toUpperCase();
          }
        } else {
          this.fingerLabel.classList.remove('vk-visible');
        }
      }
    }

    /** Works out which hand poses to show and switches them */
    _renderHand() {
      if (!this.handSvg) return;
      const held = Object.keys(this.held);
      const show = {};

      const has = (name) => this.held[name];
      const shift = has('shift-left') || has('shift-right');
      const alt = has('alt-left') || has('alt-right');
      const ctrl = has('control');

      if (held.length === 0) {
        // Resting pose: both hands
        show['hand-neutral-left'] = true;
        show['hand-neutral-right'] = true;
      } else {
        // Which hand has a key pose (it replaces that hand's resting pose)
        let leftUsed = false;
        let rightUsed = false;
        held.forEach((k) => {
          const side = (this.fingerMap[k] || '').charAt(0);
          if (side === 'l') leftUsed = true;
          else if (side === 'r') rightUsed = true;
        });

        // showHandBoth: true keeps both resting hands as a background;
        // false hides the resting pose on the pressing side and keeps the other side
        if (this.options.showHandBoth) {
          show['hand-neutral-left'] = true;
          show['hand-neutral-right'] = true;
        } else {
          if (!leftUsed) show['hand-neutral-left'] = true;
          if (!rightUsed) show['hand-neutral-right'] = true;
        }

        // Modifier combinations (shift + alt)
        if (shift && alt) {
          if (has('shift-left') || has('alt-left')) show['hand-shift-alt-left'] = true;
          if (has('shift-right') || has('alt-right')) show['shift-alt-right'] = true;
        }

        // A non-modifier key uses the opposite hand's modifier, as touch typing teaches
        let shiftOverride = null;
        let altOverride = null;

        held.forEach((k) => {
          const gid = 'hand-' + k;
          if (this.handGroups[gid]) show[gid] = true;

          if (!MODIFIER_KEYS[k]) {
            const side = (FINGER_MAP[k] || '').charAt(0);
            if (shift && side === 'l' && this.handGroups['hand-shift-right']) {
              shiftOverride = 'hand-shift-right';
            }
            if (shift && side === 'r' && this.handGroups['hand-shift-left']) {
              shiftOverride = 'hand-shift-left';
            }
            if (alt && side === 'l' && this.handGroups['hand-alt-right']) {
              altOverride = 'hand-alt-right';
            }
            if (alt && side === 'r' && this.handGroups['hand-alt-left']) {
              altOverride = 'hand-alt-left';
            }
            if (ctrl && this.handGroups['hand-control']) show['hand-control'] = true;
          }
        });

        if (shiftOverride) {
          delete show['hand-shift-left'];
          delete show['hand-shift-right'];
          show[shiftOverride] = true;
        }
        if (altOverride) {
          delete show['hand-alt-left'];
          delete show['hand-alt-right'];
          show[altOverride] = true;
        }
      }

      // Apply visibility (keep the transition classes)
      const delay = this.options.holdDelay;
      Object.keys(this.handGroups).forEach((id) => {
        const g = this.handGroups[id];
        if (show[id]) {
          g.classList.remove('st0');
          g.style.transitionDelay = '0ms';
          setDisplay(g, 'inline');
          g.classList.add('vk-show');
        } else {
          g.classList.add('st0');
          g.style.transitionDelay = delay + 'ms';
          setDisplay(g, 'none');
          g.classList.remove('vk-show');
        }
      });
    }

    _fingerName(key) {
      const f = this.fingerMap[key];
      return f ? FINGERS[f].name : '';
    }

    /** Console banner: version + repository */
    _logBanner() {
      if (this.options.showBanner === false) return;
      const version = VKeyboardHand.version;
      const repo = 'https://github.com/ayuday/vkeyboardhand';
      if (typeof console.info === 'function') {
        console.info(
          '%c vkeyboardhand %c v' + version + ' %c ' + repo + ' ',
          'background:#4fc08d;color:#fff;border-radius:3px 0 0 3px;padding:2px 6px;font-weight:bold;',
          'background:#23272f;color:#fff;padding:2px 6px;',
          'background:#eef2f8;color:#374151;border-radius:0 3px 3px 0;padding:2px 6px;'
        );
      }
    }

    /* ------------------------- Public API ------------------------- */

    /** Switches the theme: bone | dark | robot | kingfish | colorful */
    setTheme(theme) {
      const t = theme || 'bone';
      this.root.className = 'vk-hand vk-theme-' + t;
      this.options.theme = t;
      if (this.handSvg) {
        Object.keys(HAND_THEME_CLASS).forEach((k) => {
          this.handSvg.classList.remove(HAND_THEME_CLASS[k]);
        });
        const hc = HAND_THEME_CLASS[t];
        if (hc) this.handSvg.classList.add(hc);
      }
      this._applyFingerColors();
      return this;
    }

    /** Turns colouring by finger on or off (on by default in the colorful theme) */
    _useFingerColors() {
      return !!(this.options.showFingerColors || this.options.theme === 'colorful');
    }

    /** Turns "show both resting hands while a key is pressed" on or off */
    setShowHandBoth(enabled) {
      this.options.showHandBoth = !!enabled;
      this._render(null);
      return this;
    }

    /** Adds or removes data-finger on the keycaps for the current theme / options */
    _applyFingerColors() {
      const on = this._useFingerColors();
      Object.keys(this.keyPaths).forEach((key) => {
        const el = this.keyPaths[key];
        const finger = this.fingerMap[key] || '';
        if (on && finger) {
          el.dataset.finger = finger;
        } else {
          delete el.dataset.finger;
        }
      });
      return this;
    }

    /** Turns the click-a-key demo mode on or off */
    setClickEnabled(enabled) {
      this.options.enableClick = !!enabled;
      if (this._clickHandler) {
        this.keyboardWrap.removeEventListener('click', this._clickHandler);
      }
      if (this.options.enableClick) {
        this.keyboardWrap.addEventListener('click', this._clickHandler);
      }
      Object.keys(this.keyPaths).forEach((k) => {
        const el = this.keyPaths[k];
        el.classList.toggle('vk-clickable', this.options.enableClick);
        el.style.cursor = this.options.enableClick ? 'pointer' : '';
      });
      return this;
    }

    /** Reads the current key state */
    getState() {
      return {
        held: Object.keys(this.held),
        pressed: this.pressed
      };
    }

    /** Finger info for a key */
    getFinger(key) {
      const f = this.fingerMap[key];
      return f ? Object.assign({ id: f }, FINGERS[f]) : null;
    }

    /** Destroys the widget, removes listeners and DOM */
    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      window.removeEventListener('keydown', this._bound.onKeyDown, true);
      window.removeEventListener('keyup', this._bound.onKeyUp, true);
      window.removeEventListener('blur', this._bound.onBlur);
      if (this._clickHandler) {
        this.keyboardWrap.removeEventListener('click', this._clickHandler);
      }
      clearTimeout(this._clickTimer);
      if (this.root && this.root.parentNode) {
        this.root.parentNode.removeChild(this.root);
      }
    }

    /** Resets to the initial state (optionally keeping the DOM) */
    _reset(initial) {
      this.reset();
    }
  }

  /* ======================================================================
   * 4. Factory
   * ==================================================================== */

  /**
   * Creates a widget instance
   * @param {HTMLElement|string} container
   * @param {Object} [options]
   * @returns {VKeyboardHand}
   */
  function createVKeyboardHand(container, options) {
    return new VKeyboardHand(container, options);
  }

  VKeyboardHand.create = createVKeyboardHand;
  VKeyboardHand.KEY_MAP = KEY_MAP;
  VKeyboardHand.FINGER_MAP = FINGER_MAP;
  VKeyboardHand.FINGERS = FINGERS;
  VKeyboardHand.version = '1.0.0';

  return VKeyboardHand;
});
