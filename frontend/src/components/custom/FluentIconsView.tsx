import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '../CopyButton';

/** Common glyph names (Segoe MDL2 Assets / Segoe Fluent Icons share these code points). */
const NAMES: Record<number, string> = {
  0xe700: 'GlobalNavButton (hamburger)', 0xe70d: 'ChevronDown', 0xe70e: 'ChevronUp', 0xe710: 'Add', 0xe711: 'Cancel', 0xe713: 'Setting',
  0xe715: 'Mail', 0xe716: 'People', 0xe718: 'Pin', 0xe71c: 'Filter', 0xe71e: 'Zoom', 0xe721: 'Search', 0xe722: 'Camera', 0xe723: 'Attach',
  0xe724: 'Send', 0xe72a: 'Forward', 0xe72b: 'Back', 0xe72c: 'Refresh', 0xe72d: 'Share', 0xe72e: 'Lock', 0xe734: 'FavoriteStar',
  0xe735: 'FavoriteStarFill', 0xe738: 'Remove', 0xe73e: 'CheckMark', 0xe740: 'FullScreen', 0xe74d: 'Delete', 0xe74e: 'Save', 0xe75a: 'Volume',
  0xe76b: 'ChevronLeft', 0xe76c: 'ChevronRight', 0xe77b: 'Contact', 0xe783: 'Error', 0xe785: 'Unlock', 0xe787: 'Calendar', 0xe790: 'Color',
  0xe7c3: 'Page', 0xe7e8: 'PowerButton', 0xe7ef: 'Admin', 0xe7f4: 'TVMonitor', 0xe80f: 'Home', 0xe81c: 'History', 0xe823: 'Recent',
  0xe8a7: 'OpenInNewWindow', 0xe8b7: 'Folder', 0xe8bd: 'Message', 0xe8c8: 'Copy', 0xe8e5: 'OpenFile', 0xe8f4: 'NewFolder', 0xe896: 'Download',
  0xe898: 'Upload', 0xe8bb: 'ChromeClose', 0xe921: 'ChromeMinimize', 0xe922: 'ChromeMaximize', 0xe923: 'ChromeRestore', 0xe946: 'Info',
  0xe9ce: 'Unknown (help)', 0xe9d9: 'Diagnostic', 0xea8f: 'Ringer (bell)', 0xe7ba: 'Warning', 0xe701: 'Wifi', 0xe702: 'Bluetooth',
  0xe703: 'Connect', 0xe704: 'InternetSharing', 0xe706: 'Brightness', 0xe707: 'MapPin', 0xe708: 'QuietHours', 0xe70f: 'Edit',
  0xe712: 'More', 0xe714: 'Video', 0xe717: 'Phone', 0xe719: 'Shop', 0xe71d: 'AllApps', 0xe720: 'Microphone', 0xe728: 'FavoriteList',
  0xe72f: 'ProtectedDocument', 0xe737: 'Favicon', 0xe74a: 'Up', 0xe74b: 'Down', 0xe753: 'Cloud', 0xe768: 'Play', 0xe769: 'Pause',
  0xe77f: 'Paste', 0xe7a7: 'Undo', 0xe7a6: 'Redo', 0xe8cb: 'Sort', 0xe943: 'Code', 0xe9f5: 'Processing', 0xea80: 'Lightbulb',
  0xeb51: 'Heart', 0xeb52: 'HeartFill', 0xec92: 'DateTime', 0xed25: 'OpenFolderHorizontal', 0xe8f1: 'Library', 0xe774: 'Globe',
  0xe756: 'CommandPrompt', 0xe7e7: 'Smartphone (cellphone)', 0xe772: 'Devices', 0xe7f8: 'DeviceLaptopNoPic', 0xe8a5: 'Document',
  0xe9e9: 'Settings (gear) alt', 0xf0e3: 'ClipboardList', 0xe81e: 'MapLayers', 0xe8d4: 'MoveToFolder', 0xe8de: 'Go', 0xe8e1: 'Like',
  0xe8e0: 'Dislike', 0xe8fb: 'Accept', 0xe94d: 'ScrollUpDown', 0xe9a1: 'TouchPointer',
};

const FONTS = [
  { id: 'Segoe Fluent Icons', note: 'Windows 11' },
  { id: 'Segoe MDL2 Assets', note: 'Windows 10 and 11' },
];

/** Does the font have a glyph here? Compare against a fallback that draws a box. */
function makeTester(font: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const draw = (ch: string, f: string) => {
    ctx.clearRect(0, 0, 24, 24);
    ctx.font = `20px ${f}`;
    ctx.fillText(ch, 2, 20);
    const d = ctx.getImageData(0, 0, 24, 24).data;
    let h = 0;
    for (let i = 3; i < d.length; i += 4) h = (h * 31 + d[i]) | 0;
    return h;
  };
  const blank = draw('\u0000', 'monospace');
  return (cp: number) => {
    const ch = String.fromCodePoint(cp);
    const a = draw(ch, `"${font}", monospace`);
    return a !== blank && a !== draw(ch, 'monospace');
  };
}

export default function FluentIconsView() {
  const [font, setFont] = useState(FONTS[0].id);
  const [query, setQuery] = useState('');
  const [onlyNamed, setOnlyNamed] = useState(false);
  const [glyphs, setGlyphs] = useState<number[] | null>(null);
  const [sel, setSel] = useState<number | null>(null);

  useEffect(() => {
    setGlyphs(null);
    const id = window.setTimeout(() => {
      const test = makeTester(font);
      const out: number[] = [];
      for (let cp = 0xe700; cp <= 0xf8ff; cp++) if (test(cp)) out.push(cp);
      setGlyphs(out);
    }, 30);
    return () => window.clearTimeout(id);
  }, [font]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^(u\+|0x|\\u|&#x)/, '');
    return (glyphs ?? []).filter((cp) => {
      if (onlyNamed && !NAMES[cp]) return false;
      if (!q) return true;
      return cp.toString(16).includes(q) || (NAMES[cp] ?? '').toLowerCase().includes(q);
    });
  }, [glyphs, query, onlyNamed]);

  const hex = sel != null ? sel.toString(16).toUpperCase() : '';
  const codes: [string, string][] =
    sel == null
      ? []
      : [
          ['XAML', `&#x${hex};`],
          ['WinUI', `<FontIcon Glyph="&#x${hex};" />`],
          ['C#', `"\\u${hex}"`],
          ['HTML', `<span style="font-family:'${font}'">&#x${hex};</span>`],
          ['CSS content', `content: "\\${hex}";`],
          ['Character', String.fromCodePoint(sel)],
        ];

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="seg">
          {FONTS.map((f) => (
            <button key={f.id} type="button" className={font === f.id ? 'seg-active' : ''} onClick={() => setFont(f.id)} title={f.note}>
              {f.id}
            </button>
          ))}
        </div>
        <input className="option-input" style={{ width: 300, maxWidth: "100%" }} type="search" aria-label="Search icons" placeholder="Search name or code (e.g. save, E74E)" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="zpl-inline">
          <input type="checkbox" checked={onlyNamed} onChange={(e) => setOnlyNamed(e.target.checked)} /> only named
        </label>
        <span className="muted" style={{ fontSize: 12 }}>
          {glyphs == null ? 'Checking which glyphs this computer has…' : glyphs.length ? `${shown.length} of ${glyphs.length} glyphs` : `${font} is not installed here (it ships with Windows).`}
        </span>
      </section>
      {sel != null && (
        <section className="options-panel fi-detail">
          <span className="fi-big" style={{ fontFamily: `'${font}'` }}>{String.fromCodePoint(sel)}</span>
          <div>
            <div className="size-heading">
              U+{hex} {NAMES[sel] ? `· ${NAMES[sel]}` : ''}
            </div>
            <table className="data-table size-table">
              <tbody>
                {codes.map(([k, v]) => (
                  <tr key={k}>
                    <td className="muted">{k}</td>
                    <td><code>{v}</code></td>
                    <td><CopyButton text={v} label="" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <div className="fi-grid" style={{ fontFamily: `'${font}'` }}>
        {shown.slice(0, 3000).map((cp) => (
          <button key={cp} type="button" className={`fi-cell${sel === cp ? ' is-active' : ''}`} onClick={() => setSel(cp)} title={`U+${cp.toString(16).toUpperCase()}${NAMES[cp] ? ` ${NAMES[cp]}` : ''}`}>
            <span className="fi-glyph">{String.fromCodePoint(cp)}</span>
            <span className="fi-code">{cp.toString(16).toUpperCase()}</span>
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 12 }}>
        These icon fonts belong to Microsoft and ship with Windows; this page only shows the copy installed on your computer, so it is empty on macOS and Linux. Names are given for common glyphs only.
      </p>
    </div>
  );
}
