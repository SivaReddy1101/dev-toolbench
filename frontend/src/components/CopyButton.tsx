import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** Small copy-to-clipboard button used by custom tool screens. */
export function CopyButton({ text, label = 'Copy', primary = false }: { text: string; label?: string; primary?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`btn btn-sm ${primary ? 'btn-primary' : 'btn-ghost'}`}
      disabled={!text}
      // Some screens pass an empty label for an icon-only button; it still needs a name for screen readers.
      aria-label={label ? undefined : copied ? 'Copied' : 'Copy'}
      title={label ? undefined : 'Copy'}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard blocked; nothing else to do
        }
      }}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {label && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
}
