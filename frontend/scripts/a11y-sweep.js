// Accessibility sweep (development only). In the browser console of the dev server:
// (0,eval)(await (await fetch('/scripts/a11y-sweep.js')).text()); await __a11ySweep()
// __a11yCheck() checks the current page; __a11ySweep({ only, from, to }) opens each tool and checks it.
// Rules follow WCAG 2.2 AA where a script can judge them: names for controls, labels, alt text, ids, headings,
// landmarks, tab order, text contrast. It does not replace a screen reader test.

(() => {
  const VISIBLE = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  };

  const textOf = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();

  function accessibleName(el) {
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb.split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean).map(textOf).join(' ').trim();
      if (t) return t;
    }
    const al = el.getAttribute('aria-label');
    if (al && al.trim()) return al.trim();
    if (el.id) {
      const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (l && textOf(l)) return textOf(l);
    }
    const wrap = el.closest('label');
    if (wrap && wrap !== el) {
      const t = textOf(wrap);
      if (t) return t;
    }
    if (['BUTTON', 'A', 'SUMMARY', 'OPTION'].includes(el.tagName) || /^(button|link|tab|radio|menuitem|option|switch|checkbox)$/.test(el.getAttribute('role') || '')) {
      const t = textOf(el);
      if (t) return t;
      const img = el.querySelector('img[alt]');
      if (img && img.alt.trim()) return img.alt.trim();
    }
    if (el.tagName === 'INPUT' && ['button', 'submit', 'reset'].includes(el.type) && el.value) return el.value;
    const title = el.getAttribute('title');
    if (title && title.trim()) return title.trim();
    return '';
  }

  // --- contrast -----------------------------------------------------------------------------------------------
  function parse(c) {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const blend = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  });
  function background(el) {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null; // gradient or image: can't judge
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 1) break;
      }
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    const root = parse(getComputedStyle(document.body).backgroundColor);
    if (root && root.a >= 1) bg = root;
    for (let i = layers.length - 1; i >= 0; i--) bg = layers[i].a >= 1 ? layers[i] : blend(layers[i], bg);
    return bg;
  }
  function contrastIssue(el) {
    const s = getComputedStyle(el);
    let fg = parse(s.color);
    if (!fg) return null;
    const bg = background(el);
    if (!bg) return null;
    const op = Number(s.opacity);
    if (fg.a < 1) fg = blend(fg, bg);
    const a = lum(fg);
    const b = lum(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(s.fontSize);
    const bold = Number(s.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const need = large ? 3 : 4.5;
    if (op < 1 || ratio >= need) return null;
    return { ratio: Math.round(ratio * 100) / 100, need };
  }

  function describe(el) {
    let d = el.tagName.toLowerCase();
    if (el.id) d += `#${el.id}`;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    if (cls) d += `.${cls}`;
    const t = textOf(el).slice(0, 40);
    return t ? `${d} "${t}"` : d;
  }

  window.__a11yCheck = function a11yCheck(scope = document) {
    const out = {};
    const add = (rule, el, extra = '') => {
      (out[rule] ||= []);
      if (out[rule].length < 8) out[rule].push(describe(el) + (extra ? ` ${extra}` : ''));
      else out[rule].more = (out[rule].more || 0) + 1;
    };
    const root = scope === document ? document.body : scope;

    if (!document.documentElement.lang) add('html-lang', document.documentElement);
    if (!document.title.trim()) add('document-title', document.documentElement);
    if (!document.querySelector('main, [role=main]')) add('no-main-landmark', document.body);
    const h1s = [...document.querySelectorAll('h1')].filter(VISIBLE);
    if (h1s.length !== 1) add('h1-count', document.body, `(${h1s.length})`);

    let last = 0;
    for (const h of root.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
      if (!VISIBLE(h)) continue;
      const lvl = Number(h.tagName[1]);
      if (last && lvl > last + 1) add('heading-skips-level', h, `(h${last} → h${lvl})`);
      if (!textOf(h)) add('empty-heading', h);
      last = lvl;
    }

    const ids = new Map();
    for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) || 0) + 1);
    for (const [id, n] of ids) if (n > 1) add('duplicate-id', document.getElementById(id), `(${n}×)`);

    const controls = root.querySelectorAll(
      'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=radio], [role=checkbox], [role=switch], [role=menuitem], [role=option], [role=slider], [role=textbox], [role=combobox]',
    );
    for (const el of controls) {
      if (el.closest('[aria-hidden=true]')) continue;
      if (!VISIBLE(el) && !(el.tagName === 'INPUT' && el.closest('label') && VISIBLE(el.closest('label')))) continue;
      const name = accessibleName(el);
      const isField = ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) && !['button', 'submit', 'reset', 'file'].includes(el.type);
      if (!name) {
        if (isField && el.getAttribute('placeholder')) add('field-label-is-placeholder-only', el, `placeholder="${el.getAttribute('placeholder').slice(0, 30)}"`);
        else add(isField ? 'field-without-label' : 'control-without-name', el);
      }
      if (el.tagName === 'A' && !el.getAttribute('href')) add('link-without-href', el);
      if (el.tabIndex > 0) add('positive-tabindex', el, `(tabindex=${el.tabIndex})`);
      const nestedIn = el.parentElement && el.parentElement.closest('button, a[href]');
      if (nestedIn) add('nested-interactive', el, `inside ${describe(nestedIn)}`);
    }

    for (const el of root.querySelectorAll('[onclick], div[tabindex], span[tabindex]')) {
      if (!el.getAttribute('role') && el.tabIndex >= 0 && !['BUTTON', 'A', 'INPUT'].includes(el.tagName)) add('clickable-without-role', el);
    }
    for (const img of root.querySelectorAll('img')) {
      if (VISIBLE(img) && !img.hasAttribute('alt')) add('img-without-alt', img, img.src.slice(0, 50));
    }
    for (const el of root.querySelectorAll('[aria-hidden=true]')) {
      const f = el.querySelector('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (f && VISIBLE(f)) add('focusable-inside-aria-hidden', f);
    }
    for (const el of root.querySelectorAll('[role=radio], [role=tab], [role=checkbox], [role=switch]')) {
      if (!el.hasAttribute(el.getAttribute('role') === 'tab' ? 'aria-selected' : 'aria-checked')) add('role-missing-state', el);
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || seen.has(el) || !n.textContent.trim() || !VISIBLE(el)) continue;
      seen.add(el);
      if (el.closest('textarea, input, select, option, svg, [aria-hidden=true], .sr-only, [disabled]')) continue;
      const c = contrastIssue(el);
      if (c) add('low-contrast', el, `(${c.ratio}:1, needs ${c.need}:1)`);
    }
    return out;
  };

  window.__a11ySweep = async function a11ySweep({ only = null, from = 0, to = Infinity, wait = 600 } = {}) {
    const { ALL_TOOLS } = await import('/src/tools/registry.ts');
    const report = {};
    const tools = ALL_TOOLS.filter((t) => !only || only.includes(t.id)).slice(from, to);
    for (const t of tools) {
      history.pushState(null, '', '/' + encodeURIComponent(t.id)); window.dispatchEvent(new Event('devtoolbench:navigate'));
      await new Promise((r) => setTimeout(r, wait));
      const main = document.querySelector('main') || document.body;
      const res = window.__a11yCheck(main);
      delete res['h1-count'];
      if (Object.keys(res).length) report[t.id] = res;
    }
    return report;
  };
})();
