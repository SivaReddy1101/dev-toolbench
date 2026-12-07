// I/O sweep: for every tool, feed each file input a suitable file and click every sample / example button,
// then report the ones where nothing visible changed or an error appeared. Development aid, like ui-sweep.js.
// (0,eval)(await (await fetch('/scripts/io-sweep.js')).text()); await __ioSweep()
window.__ioSweep = async function ioSweep({ only = null, wait = 700 } = {}) {
  const { ALL_TOOLS } = await import('/src/tools/registry.ts');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errors = [];
  const origError = console.error;
  console.error = (...a) => {
    errors.push(a.map(String).join(' ').slice(0, 200));
    origError(...a);
  };
  const png = await new Promise((r) => {
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = 80;
    const g = c.getContext('2d');
    g.fillStyle = '#3366cc';
    g.fillRect(0, 0, 120, 80);
    g.fillStyle = '#ffcc00';
    g.fillRect(30, 20, 60, 40);
    c.toBlob((b) => r(b), 'image/png');
  });
  const fileFor = (input) => {
    const accept = (input.accept || '').toLowerCase();
    if (accept.includes('image')) return new File([png], 'test.png', { type: 'image/png' });
    if (accept.includes('pdf')) return null; // needs a real PDF; checked by hand
    if (accept.includes('json')) return new File(['[{"id":1,"name":"Ann"},{"id":2,"name":"Bo"}]'], 'test.json', { type: 'application/json' });
    if (accept.includes('csv')) return new File(['name,qty\nAnn,1\nBo,2\n'], 'test.csv', { type: 'text/csv' });
    if (accept.includes('zpl')) return new File(['^XA^FO50,50^A0N,40,40^FDHello^FS^XZ'], 'test.zpl', { type: 'text/plain' });
    if (accept.includes('mmd') || accept.includes('mermaid')) return new File(['graph TD; A-->B'], 'test.mmd', { type: 'text/plain' });
    return new File(['hello from the io sweep\nsecond line 123\n'], 'test.txt', { type: 'text/plain' });
  };
  const snapshot = () => {
    const v = document.querySelector('.tool-container');
    if (!v) return '';
    const vals = [...v.querySelectorAll('textarea,input:not([type=file]),select')].map((e) => (e.type === 'checkbox' ? e.checked : e.value)).join('|');
    const imgs = [...v.querySelectorAll('img,canvas,svg')].length;
    return v.innerText + '§' + vals + '§' + imgs;
  };
  const report = {};
  const tools = ALL_TOOLS.filter((t) => !only || only.includes(t.id));
  for (const t of tools) {
    history.pushState(null, '', '/' + encodeURIComponent(t.id)); window.dispatchEvent(new Event('devtoolbench:navigate'));
    await sleep(wait + 300);
    const problems = [];
    // sample buttons
    const sampleBtns = [...document.querySelectorAll('.tool-container button')].filter((b) => /\b(load sample|sample|example|try an example|load example|demo)\b/i.test(b.textContent.trim()) && !b.disabled && b.textContent.trim().length < 40);
    for (const b of sampleBtns) {
      // clear editable boxes first so loading a sample has something to change
      for (const ta of document.querySelectorAll('.tool-container textarea:not([readonly])')) {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, '');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await sleep(150);
      const before = snapshot();
      const e0 = errors.length;
      const label = b.textContent.trim();
      if (!b.isConnected) continue;
      b.click();
      await sleep(wait);
      if (snapshot() === before) problems.push(`"${label}" changed nothing`);
      if (errors.length > e0) problems.push(`"${label}" console error: ${errors[errors.length - 1]}`);
      const err = document.querySelector('.tool-container .inline-error, .tool-container [role=alert]');
      if (err && err.textContent.trim()) problems.push(`"${label}" shows error: ${err.textContent.trim().slice(0, 120)}`);
    }
    // file inputs
    const inputs = [...document.querySelectorAll('.tool-container input[type=file]')];
    for (const [i, input] of inputs.entries()) {
      if (!input.isConnected) continue;
      const f = fileFor(input);
      if (!f) continue;
      const before = snapshot();
      const e0 = errors.length;
      const dt = new DataTransfer();
      dt.items.add(f);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(wait + 500);
      const what = `upload #${i + 1} (${f.name}${input.accept ? `, accept ${input.accept}` : ''})`;
      if (snapshot() === before) problems.push(`${what} changed nothing`);
      if (errors.length > e0) problems.push(`${what} console error: ${errors[errors.length - 1]}`);
      const err = document.querySelector('.tool-container .inline-error, .tool-container [role=alert]');
      if (err && err.textContent.trim()) problems.push(`${what} shows error: ${err.textContent.trim().slice(0, 120)}`);
    }
    if (sampleBtns.length || inputs.length) report[t.id] = problems.length ? problems : `ok (${sampleBtns.length} sample, ${inputs.length} upload)`;
    window.__ioAt = t.id;
  }
  console.error = origError;
  return report;
};
