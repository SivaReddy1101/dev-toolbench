import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { searchTools } from '../tools/registry';
import { useDialog } from '../utils/useDialog';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTool: (id: string) => void;
}

export function SearchModal({ open, onClose, onSelectTool }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useDialog(open, boxRef, onClose);

  const results = useMemo(() => searchTools(query), [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (results.length > 0 ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) =>
        results.length > 0 ? (i - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      onSelectTool(results[selectedIndex].id);
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={boxRef} className="search-modal" role="dialog" aria-modal="true" aria-label="Search tools" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className="search-input-row">
          <Search size={18} className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools by name, category, or keyword..."
            aria-label="Search tools"
          />
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close search">
            <X size={16} />
          </button>
        </div>

        <div className="search-results">
          {results.length === 0 ? (
            <div className="search-empty">No matching tools found for "{query}".</div>
          ) : (
            results.map((tool, index) => (
              <button
                key={tool.id}
                type="button"
                className={`search-result-item ${index === selectedIndex ? 'selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(index)}
                onClick={() => {
                  onSelectTool(tool.id);
                  onClose();
                }}
              >
                <div className="search-result-main">
                  <span className="search-result-name">{tool.name}</span>
                  <span className="search-result-desc">{tool.description}</span>
                </div>
                <span className="search-result-cat">{tool.category}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
