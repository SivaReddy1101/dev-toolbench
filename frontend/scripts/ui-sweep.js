// UI sweep: paste into the browser console on the dev server (or run from the browser pane) to open every
// tool and report layout problems. It is a development aid, not part of the app.
// window.__uiSweep(opts) → { tool id: [problems] }
window.__uiSweep = async function uiSweep({ wait = 900, only = null, tryExample = true, from = 0 } = {}) {
  const { ALL_TOOLS } = await import('/src/tools/registry.ts');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const canvas = document.createElement('canvas').getContext('2d');
  const errors = [];
  const origError = console.error;
  console.error = (...a) => {
    errors.push(a.map(String).join(' ').slice(0, 200));
    origError(...a);
  };
  window.addEventListener('error', (e) => errors.push('uncaught: ' + e.message));
  const visible = (el) => !!(el.offsetParent || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
  const textWidth = (text, el, pseudo) => {
    const cs = getComputedStyle(el, pseudo);
    canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return canvas.measureText(text).width;
  };

  const check = (id) => {
    const out = [];
    const main = document.querySelector('.main-content');
    const view = document.querySelector('.tool-container');
    if (!view) return ['tool page did not open'];
    if (document.querySelector('[data-tool-crash]')) out.push('CRASH: ' + document.querySelector('[data-tool-crash]').textContent.slice(0, 160));
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push(`page wider than screen (${document.documentElement.scrollWidth}px)`);
    if (main && main.scrollWidth > main.clientWidth + 1) out.push(`content wider than its area by ${main.scrollWidth - main.clientWidth}px`);
    // things sticking out of their panel
    const W = view.getBoundingClientRect().right;
    const inScroller = (e) => {
      for (let p = e.parentElement; p && p !== view; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.clientWidth <= view.clientWidth) return true;
      return false;
    };
    const sticking = [...view.querySelectorAll('button, input, select, textarea, label, .seg')].filter((e) => visible(e) && e.type !== 'file' && e.getBoundingClientRect().right > W + 2 && !inScroller(e));
    if (sticking.length) out.push('controls past the right edge: ' + sticking.slice(0, 3).map((e) => e.textContent?.trim().slice(0, 20) || e.getAttribute('aria-label') || e.tagName).join(', '));
    const boxes = [...view.querySelectorAll('div, section, table, pre, aside, details')].filter((e) => visible(e) && e.getBoundingClientRect().right > W + 3 && !inScroller(e));
    const outer = boxes.filter((e) => !boxes.includes(e.parentElement));
    if (outer.length) out.push('box past the right edge: ' + outer.slice(0, 3).map((e) => '.' + String(e.className).split(' ')[0] + ' +' + Math.round(e.getBoundingClientRect().right - W) + 'px').join(', '));
    for (const inp of view.querySelectorAll('input[placeholder]:not([type=checkbox]):not([type=color]):not([type=range]), textarea[placeholder]')) {
      if (!visible(inp) || inp.value || getComputedStyle(inp, '::placeholder').color === 'rgba(0, 0, 0, 0)') continue;
      const cs = getComputedStyle(inp);
      if (inp.tagName === 'INPUT') {
        const avail = inp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const w = textWidth(inp.placeholder, inp, '::placeholder');
        if (w > avail + 2) out.push(`placeholder cut off: "${inp.placeholder.slice(0, 40)}" (${Math.round(w)}px in ${Math.round(avail)}px)`);
      }
      if (parseFloat(getComputedStyle(inp, '::placeholder').fontSize) > 15) out.push(`large placeholder text (${getComputedStyle(inp, '::placeholder').fontSize}) "${inp.placeholder.slice(0, 30)}"`);
    }
    for (const el of view.querySelectorAll('input:not([type=checkbox]):not([type=color]), select')) {
      if (visible(el) && el.clientWidth < 40 && el.type !== 'radio' && el.type !== 'file' && el.type !== 'range') out.push(`squashed field ${el.getAttribute('aria-label') || el.name || el.type} (${el.clientWidth}px)`);
    }
    for (const ta of view.querySelectorAll('textarea[readonly]')) {
      if (!visible(ta) || !ta.value) continue;
      const lines = ta.value.split('\n').length;
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20;
      const need = lines * lh + 40;
      if (ta.clientHeight > 300 && ta.clientHeight > need * 2.5) out.push(`output box ${ta.clientHeight}px tall for ${lines} line(s)`);
    }
    for (const pane of view.querySelectorAll('.pane, .options-panel')) {
      if (!visible(pane)) continue;
      const h = pane.getBoundingClientRect().height;
      const txt = (pane.innerText || '').replace(/\s+/g, ' ').trim();
      const hasMedia = pane.querySelector('canvas, img, video, svg:not(.lucide), iframe, textarea, table, [class*=preview], [class*=stage]');
      if (h > 420 && txt.length < 120 && !hasMedia) out.push(`large mostly-empty panel (${Math.round(h)}px): "${txt.slice(0, 50)}"`);
    }
    // panels whose content uses only part of their area (an empty half, or a big gap under the content)
    for (const panel of view.querySelectorAll('.tool-view > section, .tool-view > .panes > section, .tool-view > div > section')) {
      if (!visible(panel)) continue;
      const pb = panel.getBoundingClientRect();
      if (pb.width < 600 || pb.height < 200) continue;
      let right = pb.left, bottom = pb.top;
      for (const el of panel.querySelectorAll('*')) {
        if (!visible(el) || el.children.length) continue;
        const has = (el.textContent || '').trim() || /^(INPUT|SELECT|TEXTAREA|CANVAS|IMG|SVG|VIDEO|BUTTON|IFRAME)$/i.test(el.tagName) || getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)';
        if (!has) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        // a full-width text box counts only as wide as its text needs
        if (el.tagName === 'TEXTAREA') {
          const lines = (el.value || el.placeholder || '').split(String.fromCharCode(10));
          const w = Math.max(0, ...lines.map((l) => textWidth(l, el)));
          right = Math.max(right, Math.min(r.right, r.left + 28 + w));
        } else right = Math.max(right, r.right);
        bottom = Math.max(bottom, r.bottom);
      }
      const usedW = (right - pb.left) / pb.width;
      if (usedW < 0.55 && pb.height > 260) out.push(`panel content uses only ${Math.round(usedW * 100)}% of the width (${Math.round(pb.width)}px): "${(panel.innerText || '').trim().slice(0, 40)}"`);
      const gap = pb.bottom - bottom;
      if (gap > 160) out.push(`empty space of ${Math.round(gap)}px under "${(panel.innerText || '').trim().slice(0, 40)}"`);
    }
    const err = view.querySelector('.inline-error:not([data-tool-crash])');
    if (err && visible(err)) out.push('error shown on open: ' + err.textContent.slice(0, 120));
    return out;
  };

  const report = {};
  const tools = ALL_TOOLS.filter((t) => !only || only.includes(t.id)).slice(from);
  window.__sweepPartial = report;
  let n = 0;
  for (const t of tools) {
    window.__sweepAt = `${from + n++}/${from + tools.length} ${t.id}`;
    errors.length = 0;
    history.pushState(null, '', '/' + encodeURIComponent(t.id)); window.dispatchEvent(new Event('devtoolbench:navigate'));
    await sleep(wait);
    const probs = check(t.id);
    if (tryExample) {
      const btn = [...document.querySelectorAll('.out-empty button')].find((b) => /example/i.test(b.textContent));
      if (btn) {
        btn.click();
        await sleep(wait);
        for (const p of check(t.id)) if (!probs.includes(p)) probs.push('after example: ' + p);
        const err = document.querySelector('.tool-container .inline-error');
        if (err && visible(err)) probs.push('example gives an error: ' + err.textContent.slice(0, 120));
      }
    }
    if (errors.length) probs.push('console errors: ' + [...new Set(errors)].slice(0, 2).join(' | '));
    if (probs.length) report[t.id] = probs;
    sessionStorage.setItem('uiSweep', JSON.stringify({ next: from + n, report: { ...JSON.parse(sessionStorage.getItem('uiSweep') || '{}').report, ...report } }));
  }
  console.error = origError;
  return report;
};
