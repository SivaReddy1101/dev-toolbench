import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  getDefaultOptions,
  optionVisible,
  type TextToolDefinition,
  type ToolOption,
  type ToolOptionValues,
  type ToolPreview,
} from '../tools/types';
import { loadToolOptions, saveToolOptions } from '../utils/storage';
import { describeFormat, encodeText, readTextFile, unstorable, type TextFileInfo } from '../utils/text-file';
import { ToolPreviewView } from './ToolPreview';
import { ResultView } from './ResultView';
import { ReferencePanel } from './ReferencePanel';

interface TextToolViewProps {
  tool: TextToolDefinition;
}

/** Saved options may come from an older version of a tool: drop values that no longer exist. */
function loadValidOptions(tool: TextToolDefinition): ToolOptionValues {
  const defaults = getDefaultOptions(tool);
  const saved = loadToolOptions(tool.id, defaults);
  const clean: ToolOptionValues = { ...defaults };
  for (const opt of tool.options) {
    const v = saved[opt.id];
    if (opt.type === 'select') {
      if (typeof v === 'string' && opt.choices.some((c) => c.value === v)) clean[opt.id] = v;
    } else if (opt.type === 'boolean') {
      if (typeof v === 'boolean') clean[opt.id] = v;
    } else if (opt.type === 'number') {
      if (typeof v === 'number' && Number.isFinite(v)) clean[opt.id] = v;
    } else if (typeof v === 'string') {
      clean[opt.id] = v;
    }
  }
  return clean;
}

function countLines(text: string): number {
  return text ? text.split(/\r?\n/).length : 0;
}

/** Text settings are as wide as their hint or value needs (within limits), so hints are not cut off. */
function textWidth(placeholder: string | undefined, value: string): CSSProperties {
  const n = Math.min(46, Math.max(14, (placeholder?.length ?? 0) * 0.92, value.length + 2));
  return { width: `calc(${Math.ceil(n)}ch + 22px)`, maxWidth: '100%' };
}

export function TextToolView({ tool }: TextToolViewProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [info, setInfo] = useState<string | undefined>(undefined);
  const [preview, setPreview] = useState<ToolPreview | undefined>(undefined);
  const [plain, setPlain] = useState(false);
  const [options, setOptions] = useState<ToolOptionValues>(() => loadValidOptions(tool));
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileInfo, setFileInfo] = useState<(TextFileInfo & { name: string }) | null>(null);
  const runIdRef = useRef(0);
  // Errors are not shown while the user is typing (a pause is not "done"). They are held and shown
  // when the user asks: Check button, Ctrl+Enter, leaving the input box. Pasting, loading a file,
  // picking an example or changing an option counts as finished input and shows errors at once.
  const [heldError, setHeldError] = useState<string | undefined>(undefined);
  const revealNextRef = useRef(true);

  const showError = useCallback((message: string | undefined) => {
    if (!message) {
      setError(undefined);
      setHeldError(undefined);
    } else if (revealNextRef.current) {
      setError(message);
      setHeldError(undefined);
    } else {
      setError(undefined);
      setHeldError(message);
    }
  }, []);

  /** Show the error being held back for the current input, and keep showing errors until the next keystroke. */
  const revealError = useCallback(() => {
    revealNextRef.current = true;
    setHeldError((held) => {
      if (held) setError(held);
      return undefined;
    });
  }, []);

  /** Typing: hide errors for half-finished input. */
  const typeInput = (value: string) => {
    revealNextRef.current = false;
    setInput(value);
  };

  /** Pasted, loaded or chosen input is complete: show errors straight away. */
  const setCompleteInput = (value: string) => {
    revealNextRef.current = true;
    setInput(value);
    setFileInfo(null); // loadFile sets it again right after
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = input.slice(0, start) + '\t' + input.slice(end);
      typeInput(next);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + 1, start + 1);
      });
      return;
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      revealError();
    }
  };

  // Reset state when switching tools
  useEffect(() => {
    setInput('');
    setOutput('');
    setError(undefined);
    setHeldError(undefined);
    revealNextRef.current = true;
    setInfo(undefined);
    setPreview(undefined);
    setCopied(false);
    setOptions(loadValidOptions(tool));
  }, [tool]);

  const executeTool = useCallback(
    async (currentInput: string, currentOptions: ToolOptionValues) => {
      const id = ++runIdRef.current;
      try {
        const result = await tool.run(currentInput, currentOptions);
        if (id !== runIdRef.current) return;
        setOutput(result.output);
        // An empty input box is not a mistake: don't greet the user with an error.
        const blank = !tool.generatorMode && currentInput.trim() === '';
        showError(blank ? undefined : result.error);
        setInfo(result.info);
        setPreview(result.error ? undefined : result.preview);
      } catch (err) {
        if (id !== runIdRef.current) return;
        const message = err instanceof Error ? err.message : 'Something went wrong.';
        setOutput('');
        showError(message);
        setInfo(undefined);
        setPreview(undefined);
      }
    },
    [tool, showError],
  );

  // Debounced execution when input or options change
  useEffect(() => {
    if (tool.generatorMode) {
      void executeTool('', options);
      return;
    }
    const timer = window.setTimeout(() => {
      void executeTool(input, options);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [input, options, tool.generatorMode, executeTool]);

  const updateOptions = (patch: ToolOptionValues) => {
    revealNextRef.current = true;
    setOptions((prev) => {
      const next = { ...prev, ...patch };
      saveToolOptions(tool.id, next);
      return next;
    });
  };

  const handleResetOptions = () => {
    const defaults = getDefaultOptions(tool);
    setOptions(defaults);
    saveToolOptions(tool.id, defaults);
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  const handleSwap = () => {
    if (!output) return;
    setCompleteInput(output);
  };

  const handleClear = () => {
    setInput('');
    setFileInfo(null);
    if (!tool.generatorMode) {
      setOutput('');
      setError(undefined);
      setInfo(undefined);
    }
  };

  // opened files keep their encoding (UTF-8, UTF-16, Windows-1252, BOM) and line endings when the output is saved
  const loadFile = async (file: File) => {
    try {
      const d = await readTextFile(file);
      setCompleteInput(d.text);
      setFileInfo({ ...d, name: file.name });
    } catch {
      setError(`Could not read file "${file.name}".`);
    }
  };
  const handleLoadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void loadFile(file);
    e.target.value = '';
  };
  // dropping a file on the input box opens it (otherwise the browser would leave the app to show the file)
  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      if (e.dataTransfer.types.includes('Files')) e.preventDefault();
    },
    onDrop: (e: React.DragEvent) => {
      const file = e.dataTransfer.files[0];
      if (!file) return;
      e.preventDefault();
      void loadFile(file);
    },
  };

  const handleSaveFile = () => {
    if (!output) return;
    if (fileInfo) {
      const lost = unstorable(output, fileInfo.encoding);
      if (lost.length && !window.confirm(`The file was ${describeFormat(fileInfo)}, which cannot store ${lost.slice(0, 8).join(' ')}. Those characters will be saved as "?". Save anyway?`)) return;
    }
    const blob = fileInfo ? new Blob([encodeText(output, fileInfo)], { type: 'application/octet-stream' }) : new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileInfo ? fileInfo.name.replace(/(\.[^.]+)?$/, (ext) => `-output${ext || '.txt'}`) : `${tool.id}-output.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const showSwap = !tool.generatorMode && tool.allowSwap !== false;
  const mode = tool.generatorMode ? 'generator' : (tool.inputMode ?? 'split');

  const sample = useMemo(() => {
    const ex = tool.examples?.[0];
    if (ex) return { input: ex.input, options: ex.options };
    const ph = tool.inputPlaceholder?.trim() ?? '';
    if (!ph || /^(paste|enter|type|leave|drop|write|add|put|e\.g|optional|one |input)/i.test(ph) || /(\.\.\.|…)$/.test(ph)) return null;
    // "755 or rwxr-xr-x" → the first alternative is the sample
    return { input: ph.split(/\s+or\s+/i)[0].trim(), options: undefined };
  }, [tool]);

  const optionGroups = useMemo(() => {
    const groups: { name: string; options: ToolOption[] }[] = [];
    for (const opt of tool.options) {
      // an option that does nothing with the current settings (e.g. a JSON → .env setting while converting .env → JSON) is hidden
      if (!optionVisible(opt, options)) continue;
      const name = opt.group ?? '';
      let g = groups.find((x) => x.name === name);
      if (!g) {
        g = { name, options: [] };
        groups.push(g);
      }
      g.options.push(opt);
    }
    return groups;
  }, [tool, options]);

  const activePreset = tool.presets?.findIndex((p) =>
    Object.entries(p.values).every(([k, v]) => options[k] === v),
  );

  const inputActions = (
    <div className="pane-actions">
      {/* Opened by the Load file button below, so it stays out of the tab order and away from screen readers. */}
      <input ref={fileInputRef} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={handleLoadFile} />
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => fileInputRef.current?.click()}
        title="Load input from a file"
      >
        <Upload size={14} />
        <span>Load file</span>
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={handleClear}
        disabled={!input}
        title="Clear input"
      >
        <Trash2 size={14} />
        <span>Clear</span>
      </button>
    </div>
  );

  const inputPane =
    mode === 'line' ? (
      <section className="line-input-row">
        <label className="line-input-label" htmlFor={`${tool.id}-input`}>
          {tool.inputLabel ?? 'Input'}
        </label>
        <input
          id={`${tool.id}-input`}
          className={`line-input ${(tool.inputPlaceholder?.length ?? 0) > 26 ? 'has-hint' : ''}`}
          {...dropProps}
          value={input}
          onChange={(e) => typeInput(e.target.value)}
          onPaste={() => (revealNextRef.current = true)}
          onBlur={revealError}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              revealError();
            }
          }}
          placeholder={tool.inputPlaceholder ?? 'Type input here...'}
          spellCheck={false}
          autoComplete="off"
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear} disabled={!input}>
          <Trash2 size={14} />
          <span>Clear</span>
        </button>
        {/* on phones a long hint does not fit in the box, so it is shown in full under it */}
        {!input && (tool.inputPlaceholder?.length ?? 0) > 26 && <div className="line-hint">{tool.inputPlaceholder}</div>}
      </section>
    ) : mode === 'generator' ? null : (
      <section className={`pane ${mode === 'compact' ? 'pane-compact' : ''}`}>
        <div className="pane-header">
          <div className="pane-title-group">
            <span className="pane-title">{tool.inputLabel ?? 'Input'}</span>
            {input && (
              <span className="pane-info">
                {countLines(input)} lines · {input.length} chars
              </span>
            )}
            {fileInfo && input && (
              <span className="pane-info file-format" title={`Opened ${fileInfo.name}. Saved output keeps this encoding and line ending.`}>
                {fileInfo.name} · {describeFormat(fileInfo)}
              </span>
            )}
          </div>
          {inputActions}
        </div>
        <textarea
          className="code-textarea"
          {...dropProps}
          value={input}
          onChange={(e) => typeInput(e.target.value)}
          onPaste={() => (revealNextRef.current = true)}
          onBlur={revealError}
          onKeyDown={onInputKeyDown}
          placeholder={tool.inputPlaceholder ?? 'Paste or type input here...'}
          spellCheck={false}
          aria-label={tool.inputLabel ?? 'Input'}
        />
      </section>
    );


  const outputPane = (
    <section className="pane">
      <div className="pane-header">
        <div className="pane-title-group">
          <span className="pane-title">{tool.outputLabel ?? 'Output'}</span>
          {info && <span className="pane-info">{info}</span>}
        </div>
        <div className="pane-actions">
          {tool.resultView && output && !error && (
            <div className="seg seg-sm" role="group" aria-label="Output view">
              <button type="button" className={!plain ? 'seg-active' : ''} onClick={() => setPlain(false)}>
                Formatted
              </button>
              <button type="button" className={plain ? 'seg-active' : ''} onClick={() => setPlain(true)}>
                Plain text
              </button>
            </div>
          )}
          {tool.random && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void executeTool(input, options)} title="Make a new random result">
              <RefreshCw size={14} />
              <span>Generate new</span>
            </button>
          )}
          {showSwap && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleSwap}
              disabled={!output}
              title="Move output into input"
            >
              <ArrowLeftRight size={14} />
              <span>Swap</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleSaveFile}
            disabled={!output}
            title="Save output to a file"
          >
            <Download size={14} />
            <span>Save</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleCopy}
            disabled={!output}
            title="Copy output to clipboard"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      {!input && !output && !error && mode !== 'generator' ? (
        <div className="out-empty">
          <p>
            {mode === 'line' || mode === 'compact' ? 'Type above' : 'Paste or type in the Input box'} and the result appears here straight away.
          </p>
          {sample && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setCompleteInput(sample.input);
                if (sample.options) updateOptions(sample.options);
              }}
            >
              <Sparkles size={14} /> Try an example
            </button>
          )}
        </div>
      ) : tool.resultView && output && !error && !plain ? (
        <ResultView text={output} config={tool.resultView} fallback={
      <textarea
        className="code-textarea"
        value={output}
        readOnly
        placeholder={tool.outputPlaceholder ?? 'Output will appear here...'}
        spellCheck={false}
        aria-label={tool.outputLabel ?? 'Output'}
        wrap={tool.noWrapOutput ? 'off' : undefined}
      />
        } />
      ) : (
      <textarea
        className="code-textarea"
        value={output}
        readOnly
        placeholder={tool.outputPlaceholder ?? 'Output will appear here...'}
        spellCheck={false}
        aria-label={tool.outputLabel ?? 'Output'}
        wrap={tool.noWrapOutput ? 'off' : undefined}
      />
      )}
    </section>
  );

  return (
    <div className="tool-view">
      {tool.presets && tool.presets.length > 0 && (
        <section className="presets-bar" aria-label="Output presets">
          <span className="presets-label">
            <Sparkles size={14} /> Quick presets
          </span>
          <div className="chip-row">
            {tool.presets.map((p, i) => (
              <button
                key={p.label}
                type="button"
                className={`chip chip-code ${activePreset === i ? 'chip-active' : ''}`}
                onClick={() => updateOptions(p.values)}
                title={p.description ?? p.label}
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {tool.options.length > 0 && (
        <section className="options-panel tt-options" aria-label="Tool options">
          <div className="options-groups">
            {optionGroups.map((g) => (
              <div key={g.name || 'default'} className="options-group">
                {g.name && <div className="options-group-title">{g.name}</div>}
                <div className="options-grid">
                  {g.options.map((opt) => (
                    <OptionControl
                      key={opt.id}
                      option={opt}
                      value={options[opt.id] ?? opt.defaultValue}
                      onChange={(val) => updateOptions({ [opt.id]: val })}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm options-reset"
            onClick={handleResetOptions}
            title="Reset options to defaults"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </section>
      )}

      {tool.examples && tool.examples.length > 0 && !tool.generatorMode && (
        <div className="examples-row">
          <span className="presets-label">Examples</span>
          <div className="chip-row">
            {tool.examples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                className="chip"
                onClick={() => {
                  setCompleteInput(ex.input);
                  if (ex.options) updateOptions(ex.options);
                }}
                title={ex.input}
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {heldError && !error && (
        <div className="input-pending">
          <span className="muted">Not a complete input yet.</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={revealError}>
            Check input
          </button>
          <span className="muted">or press {mode === 'line' ? 'Enter' : 'Ctrl+Enter'}</span>
        </div>
      )}
      {error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      {preview && <ToolPreviewView preview={preview} />}

      {mode === 'split' ? (
        <div className="panes">
          {inputPane}
          {outputPane}
        </div>
      ) : (
        <div className={`panes-stacked panes-stacked-${mode}`}>
          {inputPane}
          {outputPane}
        </div>
      )}

      {tool.reference && <ReferencePanel sections={tool.reference} />}
    </div>
  );
}

interface OptionControlProps {
  option: ToolOption;
  value: string | boolean | number;
  onChange: (value: string | boolean | number) => void;
}

/** A CSS colour as "#rrggbb" for the native picker (hex and rgb()/rgba() are read; anything else shows black). */
function colourToHex(v: string): string {
  const t = v.trim();
  const hex = t.match(/^#([0-9a-f]{3}|[0-9a-f]{6})/i);
  if (hex) return '#' + (hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1]).toLowerCase();
  const rgb = t.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
  if (rgb) return '#' + [rgb[1], rgb[2], rgb[3]].map((n) => Math.min(255, +n).toString(16).padStart(2, '0')).join('');
  return '#000000';
}

/** Picked colour in the same form as before: an rgba() value keeps its transparency. */
function withSameAlpha(before: string, hex: string): string {
  const a = before.trim().match(/^rgba\([^)]*?[,/]\s*([\d.]+%?)\s*\)$/i);
  if (!a) return hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${a[1]})`;
}

function OptionControl({ option, value, onChange }: OptionControlProps) {
  if (option.type === 'boolean') {
    return (
      <label className="option-item option-checkbox" title={option.description}>
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        <span className="option-label">{option.label}</span>
      </label>
    );
  }

  let control: React.ReactNode;
  if (option.type === 'select') {
    control = (
      <select className="option-input" value={String(value)} onChange={(e) => onChange(e.target.value)}>
        {option.choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
    );
  } else if (option.type === 'number') {
    control = (
      <input
        type="number"
        className="option-input option-number"
        value={Number(value)}
        min={option.min}
        max={option.max}
        step={option.step ?? 1}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) {
            const clamped =
              option.min !== undefined && parsed < option.min
                ? option.min
                : option.max !== undefined && parsed > option.max
                  ? option.max
                  : parsed;
            onChange(clamped);
          }
        }}
      />
    );
  } else if (/colou?r\b/i.test(option.label) || /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(String(value).trim())) {
    // colour settings get a picker next to the text box, so nobody has to type hex codes
    const text = String(value);
    control = (
      <div className="option-colour">
        <input
          type="color"
          className="option-colour-swatch"
          value={colourToHex(text)}
          onChange={(e) => onChange(withSameAlpha(text, e.target.value))}
          aria-label={`Pick ${option.label}`}
          title="Pick a colour"
        />
        <input type="text" className="option-input" style={textWidth(option.placeholder, text)} value={text} placeholder={option.placeholder} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  } else {
    control = (
      <input
        type="text"
        className="option-input"
        style={textWidth(option.placeholder, String(value))}
        value={String(value)}
        placeholder={option.placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <label className="option-item option-stacked" title={option.description}>
      <span className="option-label">{option.label}</span>
      {control}
    </label>
  );
}
