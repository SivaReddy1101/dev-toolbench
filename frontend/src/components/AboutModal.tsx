import { X } from 'lucide-react';
import licences from '../data/licences.json';

interface AboutModalProps {
  open: boolean;
  toolCount: number;
  onClose: () => void;
}

export function AboutModal({ open, toolCount, onClose }: AboutModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="About Dev Toolbench">
      <div className="search-modal about-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-row">
          <strong style={{ flex: 1 }}>About Dev Toolbench</strong>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close about">
            <X size={16} />
          </button>
        </div>
        <div className="about-body">
          <p>
            <strong>Dev Toolbench</strong> — {toolCount} offline developer utilities running locally on your PC.
            No telemetry, no accounts, and inputs are never stored unless you opt in.
          </p>
          <div className="pane-subtitle" style={{ marginTop: 12 }}>
            Third-Party Open Source Licences
          </div>
          <div className="licence-list">
            {licences.map((pkg) => (
              <div key={pkg.name} className="licence-row">
                <span>
                  <code>{pkg.name}</code> <span className="muted-hint">v{pkg.version}</span>
                </span>
                <span className="muted-hint">{pkg.license}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
