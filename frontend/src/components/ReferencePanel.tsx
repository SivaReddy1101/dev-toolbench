import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight } from 'lucide-react';
import type { ReferenceSection } from '../tools/types';
import { loadReferenceOpen, saveReferenceOpen } from '../utils/storage';

/** Collapsible "how to write the input" tables shown under a tool. */
export function ReferencePanel({ sections }: { sections: ReferenceSection[] }) {
  const [open, setOpen] = useState(() => loadReferenceOpen());
  if (sections.length === 0) return null;

  const toggle = () => {
    setOpen((o) => {
      saveReferenceOpen(!o);
      return !o;
    });
  };

  return (
    <section className="reference-panel" aria-label="Syntax reference">
      <button type="button" className="reference-toggle" onClick={toggle} aria-expanded={open}>
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        <BookOpen size={15} />
        <span>Syntax reference</span>
      </button>
      {open && (
        <div className="reference-grid">
          {sections.map((section) => (
            <div key={section.title} className="reference-card">
              <h3>{section.title}</h3>
              <table className="reference-table">
                {section.columns && (
                  <thead>
                    <tr>
                      {section.columns.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {section.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j}>{j === 0 ? <code>{cell}</code> : cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {section.note && <p className="reference-note">{section.note}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
