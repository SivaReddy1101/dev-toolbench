import { useEffect, useMemo, useState } from 'react';
import { FileArchive, FileCode2 } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import {
  STACKS,
  generateBoilerplate,
  slugifyProject,
  type StackId,
} from '../../utils/boilerplates';

interface BoilerplateViewProps {
  defaultStack?: StackId;
}

export default function BoilerplateView({ defaultStack }: BoilerplateViewProps) {
  const [stack, setStack] = useState<StackId>(defaultStack ?? 'react-vite');
  const [projectName, setProjectName] = useState('my-app');
  const [port, setPort] = useState<number>(
    () => STACKS.find((s) => s.id === (defaultStack ?? 'react-vite'))?.defaultPort ?? 3000,
  );
  const [includeDocker, setIncludeDocker] = useState(true);
  const [includeTests, setIncludeTests] = useState(true);
  const [selectedPath, setSelectedPath] = useState('');

  useEffect(() => {
    if (defaultStack) {
      setStack(defaultStack);
      setSelectedPath('');
      const meta = STACKS.find((s) => s.id === defaultStack);
      if (meta) setPort(meta.defaultPort);
    }
  }, [defaultStack]);

  const stackMeta = useMemo(
    () => STACKS.find((s) => s.id === stack) ?? STACKS[0],
    [stack],
  );

  const files = useMemo(
    () =>
      generateBoilerplate(stack, {
        projectName,
        port,
        includeDocker: stackMeta.hasDocker && includeDocker,
        includeTests: stackMeta.hasTests && includeTests,
      }),
    [stack, stackMeta, projectName, port, includeDocker, includeTests],
  );

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? files[0],
    [files, selectedPath],
  );

  const handleStackChange = (next: StackId) => {
    setStack(next);
    setSelectedPath('');
    const meta = STACKS.find((s) => s.id === next);
    if (meta) setPort(meta.defaultPort);
  };

  const handleDownloadZip = async () => {
    const { zipSync, strToU8 } = await import('fflate');
    const slug = slugifyProject(projectName);
    const entries: Record<string, Uint8Array> = {};
    for (const f of files) {
      entries[`${slug}/${f.path}`] = strToU8(f.content);
    }
    const zipped = zipSync(entries, { level: 6 });
    const blob = new Blob([zipped as BlobPart], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-${stack}.zip`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="tool-view">
      <div className="options-bar" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
        <div className="options-grid">
          {!defaultStack && (
            <label className="option-item">
              <span className="option-label">Tech stack</span>
              <select
                className="option-input"
                value={stack}
                onChange={(e) => handleStackChange(e.target.value as StackId)}
              >
                {STACKS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="option-item">
            <span className="option-label">Project name</span>
            <input
              type="text"
              className="option-input"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="my-app"
            />
          </label>
          {stackMeta.hasPort && (
            <label className="option-item">
              <span className="option-label">Port</span>
              <input
                type="number"
                className="option-input option-number"
                min={1}
                max={65535}
                value={port}
                onChange={(e) => {
                  const n = Math.floor(Number(e.target.value));
                  if (n >= 1 && n <= 65535) setPort(n);
                }}
              />
            </label>
          )}
          {stackMeta.hasDocker && (
            <label className="option-item option-checkbox">
              <input
                type="checkbox"
                checked={includeDocker}
                onChange={(e) => setIncludeDocker(e.target.checked)}
              />
              <span className="option-label">Dockerfile</span>
            </label>
          )}
          {stackMeta.hasTests && (
            <label className="option-item option-checkbox">
              <input
                type="checkbox"
                checked={includeTests}
                onChange={(e) => setIncludeTests(e.target.checked)}
              />
              <span className="option-label">Unit tests</span>
            </label>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleDownloadZip()}>
            <FileArchive size={14} />
            <span>Download ZIP ({files.length} files)</span>
          </button>
        </div>
      </div>

      <div className="panes bp-panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Files ({files.length})</span>
          </div>
          <div className="custom-scroll-pane" style={{ padding: 6 }}>
            <div className="nav-list">
              {files.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  className={`nav-item ${activeFile?.path === f.path ? 'active' : ''}`}
                  onClick={() => setSelectedPath(f.path)}
                >
                  <FileCode2 size={14} />
                  <span className="nav-item-label" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }}>
                    {f.path}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title" style={{ textTransform: 'none', fontFamily: 'ui-monospace, monospace' }}>
              {activeFile?.path ?? ''}
            </span>
            {activeFile && <CopyButton text={activeFile.content} label="Copy File" />}
          </div>
          <textarea
            className="code-textarea"
            value={activeFile?.content ?? ''}
            aria-label={`Contents of ${activeFile?.path ?? 'file'}`}
            readOnly
            wrap="off"
            spellCheck={false}
          />
        </section>
      </div>
    </div>
  );
}
