import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  type TextToolDefinition,
  type ToolOption,
  type ToolOptionValues,
} from '../tools/types';
import { loadToolOptions, saveToolOptions } from '../utils/storage';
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

export function TextToolView({ tool }: TextToolViewProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [info, setInfo] = useState<string | undefined>(undefined);
  const [options, setOptions] = useState<ToolOptionValues>(() => loadValidOptions(tool));
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
  };

  const onInputKeyDown = (e: React.KeyboardEvent) => {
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
      } catch (err) {
        if (id !== runIdRef.current) return;
        const message = err instanceof Error ? err.message : 'Something went wrong.';
        setOutput('');
        showError(message);
        setInfo(undefined);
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
    if (!tool.generatorMode) {
      setOutput('');
      setError(undefined);
      setInfo(undefined);
    }
  };

  const handleLoadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCompleteInput(reader.result);
      }
    };
    reader.onerror = () => {
      setError(`Could not read file "${file.name}".`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveFile = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tool.id}-output.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const showSwap = !tool.generatorMode && tool.allowSwap !== false;
  const mode = tool.generatorMode ? 'generator' : (tool.inputMode ?? 'split');

  const optionGroups = useMemo(() => {
    const groups: { name: string; options: ToolOption[] }[] = [];
    for (const opt of tool.options) {
      const name = opt.group ?? '';
      let g = groups.find((x) => x.name === name);
      if (!g) {
        g = { name, options: [] };
        groups.push(g);
      }
      g.options.push(opt);
    }
    return groups;
  }, [tool]);

  const activePreset = tool.presets?.findIndex((p) =>
    Object.entries(p.values).every(([k, v]) => options[k] === v),
  );

  const inputActions = (
    <div className="pane-actions">
      <input ref={fileInputRef} type="file" className="sr-only" onChange={handleLoadFile} />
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
          className="line-input"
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
          </div>
          {inputActions}
        </div>
        <textarea
          className="code-textarea"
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
          {tool.generatorMode && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void executeTool('', options)}>
              <RefreshCw size={14} />
              <span>Generate</span>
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
      <textarea
        className="code-textarea"
        value={output}
        readOnly
        placeholder={tool.outputPlaceholder ?? 'Output will appear here...'}
        spellCheck={false}
        aria-label={tool.outputLabel ?? 'Output'}
      />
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
        <section className="options-panel" aria-label="Tool options">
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
  } else {
    control = (
      <input
        type="text"
        className="option-input"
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
