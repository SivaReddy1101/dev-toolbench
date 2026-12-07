import { useRef } from 'react';
import { ExternalLink, Github, Globe, Linkedin, Lock, Mail, ShieldCheck, WifiOff, X, Zap } from 'lucide-react';
import licences from '../data/licences.json';
import { BRAND } from '../brand';
import { useDialog } from '../utils/useDialog';
import { isModifiedClick, PRIVACY_PATH } from '../utils/route';
import { isWebBuild } from '../utils/backend';

interface AboutModalProps {
  open: boolean;
  toolCount: number;
  onClose: () => void;
  onOpenPrivacy: () => void;
}

export function AboutModal({ open, toolCount, onClose, onOpenPrivacy }: AboutModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  useDialog(open, boxRef, onClose);
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={boxRef}
        className="search-modal about-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`About ${BRAND.product}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-input-row">
          <strong style={{ flex: 1 }}>About</strong>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close about">
            <X size={16} />
          </button>
        </div>
        <div className="about-body">
          <div className="about-hero">
            <span className="brand-mark brand-mark-lg">{BRAND.monogram}</span>
            <div>
              <div className="about-presents">{BRAND.studio} presents</div>
              <h2 className="about-title">{BRAND.product}</h2>
              <p className="muted" style={{ margin: 0 }}>
                {BRAND.tagline}
              </p>
            </div>
          </div>

          {isWebBuild() ? (
            <>
              <p>{toolCount} developer and support tools that run in your browser. Nothing you paste is uploaded.</p>
              <p className="muted" style={{ margin: '0 0 10px' }}>
                Built by <strong>{BRAND.developer}</strong>, {BRAND.studio}.
              </p>
              <ul className="about-web-links" aria-label="Links">
                <li>
                  <a href={BRAND.studioSite} target="_blank" rel="noreferrer">
                    <Globe size={14} aria-hidden="true" /> Portfolio <ExternalLink size={12} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
                <li>
                  <a href={BRAND.github} target="_blank" rel="noreferrer">
                    <Github size={14} aria-hidden="true" /> GitHub <ExternalLink size={12} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
                <li>
                  <a href={`mailto:${BRAND.contactEmail}`}>
                    <Mail size={14} aria-hidden="true" /> Contact: {BRAND.contactEmail}
                  </a>
                </li>
                <li>
                  <a
                    href={PRIVACY_PATH}
                    onClick={(e) => {
                      if (isModifiedClick(e)) return;
                      e.preventDefault();
                      onOpenPrivacy();
                    }}
                  >
                    <ShieldCheck size={14} aria-hidden="true" /> Privacy
                  </a>
                </li>
                <li>
                  <a href={`mailto:${BRAND.securityEmail}`}>
                    <Lock size={14} aria-hidden="true" /> Report a security issue: {BRAND.securityEmail}
                  </a>
                </li>
              </ul>
            </>
          ) : (
            <>
              <h3 className="about-h">The tool</h3>
              <p>
                {toolCount} everyday developer and support tools in one place: formatters, converters, encoders, JSON
                and SQL helpers, network checks, security and crypto, images, labels, device testers and more. Built for
                the quick jobs that otherwise send you to a dozen different websites.
              </p>
              <ul className="about-points">
                <li>
                  <WifiOff size={15} /> Runs in your browser. Once the page has loaded, almost every tool keeps working
                  even without internet.
                </li>
                <li>
                  <ShieldCheck size={15} /> Your data stays here: no accounts, no tracking, nothing uploaded. The few
                  tools that need the internet (exchange rates, HTTP requests) say so and only connect when you ask.
                  Network checks, the hosts-file editor and raw printing need the desktop app.
                </li>
                <li>
                  <Zap size={15} /> Fast to reach: press <kbd className="kbd">Ctrl+K</kbd> and type what you want to do.
                </li>
              </ul>

              <h3 className="about-h">The developer</h3>
              <div className="about-dev">
                <div className="about-avatar" aria-hidden="true">
                  SS
                </div>
                <div>
                  <strong>{BRAND.developer}</strong>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {BRAND.developerRole}
                  </div>
                  <p style={{ margin: '8px 0' }}>{BRAND.developerBio}</p>
                  <div className="about-links">
                    <a className="btn btn-ghost btn-sm" href={BRAND.website} target="_blank" rel="noreferrer">
                      <Globe size={14} /> Portfolio <ExternalLink size={12} />
                    </a>
                    <a className="btn btn-ghost btn-sm" href={BRAND.linkedin} target="_blank" rel="noreferrer">
                      <Linkedin size={14} /> LinkedIn <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}

          <details className="about-credits">
            <summary>Open-source credits ({licences.length} packages)</summary>
            <p className="muted" style={{ fontSize: 12.5 }}>
              {BRAND.product} is built on these open-source libraries. Thank you to their authors.
            </p>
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
          </details>
          <p className="muted about-foot">
            © {new Date().getFullYear()} {BRAND.developer} · {BRAND.studio}
            {!isWebBuild() && (
              <>
                {' '}
                ·{' '}
                <a
                  href={PRIVACY_PATH}
                  onClick={(e) => {
                    if (isModifiedClick(e)) return;
                    e.preventDefault();
                    onOpenPrivacy();
                  }}
                >
                  Privacy
                </a>{' '}
                · <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
