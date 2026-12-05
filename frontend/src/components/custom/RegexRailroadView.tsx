import { useMemo, useRef, useState } from 'react';
import regexpTree, {
  type AssertionNode,
  type AstNode,
  type BackreferenceNode,
  type CharacterClassNode,
  type CharNode,
  type ClassRangeNode,
  type DisjunctionNode,
  type GroupNode,
  type QuantifierNode,
  type RepetitionNode,
} from 'regexp-tree';

interface DiagramBox {
  width: number;
  height: number;
  anchorY: number;
  render: (x: number, y: number, keyPrefix: string) => React.ReactNode;
}

const PRESETS: Array<{ label: string; pattern: string }> = [
  { label: 'Email', pattern: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})' },
  { label: 'URL', pattern: 'https?://([\\w.-]+)(?::(\\d+))?(/[^\\s]*)?' },
  { label: 'SemVer', pattern: '^v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([\\w.-]+))?$' },
  { label: 'IPv4', pattern: '^(?:\\d{1,3}\\.){3}\\d{1,3}$' },
  { label: 'ISO Date', pattern: '^(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$' },
];

function escapeUnescapedSlashes(pattern: string): string {
  let out = '';
  let escaped = false;
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '[' && !inClass) {
      inClass = true;
      out += ch;
      continue;
    }
    if (ch === ']' && inClass) {
      inClass = false;
      out += ch;
      continue;
    }
    if (ch === '/' && !inClass) {
      out += '\\/';
    } else {
      out += ch;
    }
  }
  return out;
}

function formatCharLabel(node: CharNode): { label: string; variant: 'literal' | 'meta' } {
  if (node.kind === 'meta') {
    const metaMap: Record<string, string> = {
      '.': 'any char',
      '\\d': 'digit (0-9)',
      '\\D': 'non-digit',
      '\\w': 'word char',
      '\\W': 'non-word',
      '\\s': 'whitespace',
      '\\S': 'non-whitespace',
    };
    return { label: metaMap[node.value] ?? node.value, variant: 'meta' };
  }
  if (node.value === ' ') {
    return { label: 'space', variant: 'meta' };
  }
  if (node.value === '\t' || node.value === '\\t') {
    return { label: 'tab', variant: 'meta' };
  }
  if (node.value === '\n' || node.value === '\\n') {
    return { label: 'newline', variant: 'meta' };
  }
  return { label: node.symbol ?? node.value, variant: 'literal' };
}

function formatClassItem(item: CharNode | ClassRangeNode): string {
  if (item.type === 'ClassRange') {
    const from = item.from.symbol ?? item.from.value;
    const to = item.to.symbol ?? item.to.value;
    return `${from}–${to}`;
  }
  return formatCharLabel(item).label;
}

function formatQuantifierLabel(q: QuantifierNode): string {
  const suffix = q.greedy ? '' : '?';
  if (q.kind === '*') return `0+ times${suffix}`;
  if (q.kind === '+') return `1+ times${suffix}`;
  if (q.kind === '?') return `optional${suffix}`;
  const from = q.from ?? 0;
  if (q.to === undefined) return `{${from},}${suffix}`;
  if (q.to === from) return `{${from}}${suffix}`;
  return `{${from},${q.to}}${suffix}`;
}

function makeTerminal(
  label: string,
  variant: 'literal' | 'meta' | 'anchor' | 'backref',
): DiagramBox {
  const text = variant === 'literal' ? `"${label}"` : label;
  const width = Math.max(44, Math.ceil(text.length * 7.6 + 22));
  const height = 30;
  const anchorY = 15;

  const fillMap: Record<typeof variant, string> = {
    literal: 'var(--bg-subtle)',
    meta: 'rgba(59, 130, 246, 0.14)',
    anchor: 'rgba(245, 158, 11, 0.16)',
    backref: 'rgba(168, 85, 247, 0.16)',
  };

  const strokeMap: Record<typeof variant, string> = {
    literal: 'var(--border)',
    meta: 'rgba(59, 130, 246, 0.55)',
    anchor: 'rgba(245, 158, 11, 0.6)',
    backref: 'rgba(168, 85, 247, 0.6)',
  };

  return {
    width,
    height,
    anchorY,
    render: (x, y, keyPrefix) => (
      <g key={keyPrefix} transform={`translate(${x}, ${y})`}>
        <rect
          x={0}
          y={0}
          width={width}
          height={height}
          rx={variant === 'literal' ? 6 : 14}
          fill={fillMap[variant]}
          stroke={strokeMap[variant]}
          strokeWidth={1.5}
        />
        <text
          x={width / 2}
          y={height / 2 + 4}
          textAnchor="middle"
          fontSize={12}
          fontFamily="ui-monospace, 'Cascadia Code', Consolas, monospace"
          fill="var(--text)"
        >
          {text}
        </text>
      </g>
    ),
  };
}

function makeEmptyRail(): DiagramBox {
  return {
    width: 24,
    height: 16,
    anchorY: 8,
    render: (x, y, keyPrefix) => (
      <line
        key={keyPrefix}
        x1={x}
        y1={y + 8}
        x2={x + 24}
        y2={y + 8}
        stroke="var(--text-muted)"
        strokeWidth={2}
      />
    ),
  };
}

function buildCharacterClassBox(node: CharacterClassNode): DiagramBox {
  const header = node.negative ? 'none of' : 'one of';
  const items = node.expressions.map(formatClassItem);
  const summary = items.join('  ');
  const maxContentWidth = Math.max(header.length * 7 + 20, summary.length * 7.2 + 22);
  const width = Math.min(340, Math.max(72, Math.ceil(maxContentWidth)));
  const displayText =
    summary.length * 7.2 + 22 > width
      ? `${summary.slice(0, Math.max(8, Math.floor((width - 28) / 7.2)))}…`
      : summary || '(empty)';
  const height = 44;
  const anchorY = 25;

  return {
    width,
    height,
    anchorY,
    render: (x, y, keyPrefix) => (
      <g key={keyPrefix} transform={`translate(${x}, ${y})`}>
        <rect
          x={0}
          y={0}
          width={width}
          height={height}
          rx={7}
          fill={node.negative ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)'}
          stroke={node.negative ? 'rgba(239, 68, 68, 0.55)' : 'rgba(34, 197, 94, 0.55)'}
          strokeWidth={1.5}
        />
        <text
          x={width / 2}
          y={14}
          textAnchor="middle"
          fontSize={10}
          fontWeight={600}
          fill={node.negative ? '#f87171' : '#4ade80'}
        >
          {header}
        </text>
        <text
          x={width / 2}
          y={32}
          textAnchor="middle"
          fontSize={12}
          fontFamily="ui-monospace, 'Cascadia Code', Consolas, monospace"
          fill="var(--text)"
        >
          {displayText}
        </text>
      </g>
    ),
  };
}

function buildSequenceBox(expressions: AstNode[]): DiagramBox {
  if (expressions.length === 0) {
    return makeEmptyRail();
  }

  // Merge consecutive simple unescaped Char nodes into a single literal pill
  const mergedBoxes: DiagramBox[] = [];
  let charBuffer = '';

  const flushChars = () => {
    if (charBuffer.length > 0) {
      mergedBoxes.push(makeTerminal(charBuffer, 'literal'));
      charBuffer = '';
    }
  };

  for (const expr of expressions) {
    if (
      expr.type === 'Char' &&
      expr.kind === 'simple' &&
      !expr.escaped &&
      expr.value !== ' '
    ) {
      charBuffer += expr.symbol ?? expr.value;
    } else {
      flushChars();
      mergedBoxes.push(buildNodeBox(expr));
    }
  }
  flushChars();

  if (mergedBoxes.length === 1) {
    return mergedBoxes[0];
  }

  const gap = 16;
  const maxAnchorY = Math.max(...mergedBoxes.map((b) => b.anchorY));
  const maxBelow = Math.max(...mergedBoxes.map((b) => b.height - b.anchorY));
  const height = maxAnchorY + maxBelow;
  const width =
    mergedBoxes.reduce((sum, b) => sum + b.width, 0) + gap * (mergedBoxes.length - 1);

  return {
    width,
    height,
    anchorY: maxAnchorY,
    render: (x, y, keyPrefix) => {
      const elements: React.ReactNode[] = [];
      let cursorX = x;
      mergedBoxes.forEach((box, idx) => {
        const boxY = y + (maxAnchorY - box.anchorY);
        elements.push(box.render(cursorX, boxY, `${keyPrefix}-seq-${idx}`));
        if (idx < mergedBoxes.length - 1) {
          const lineStartX = cursorX + box.width;
          const lineEndX = lineStartX + gap;
          const railY = y + maxAnchorY;
          elements.push(
            <line
              key={`${keyPrefix}-conn-${idx}`}
              x1={lineStartX}
              y1={railY}
              x2={lineEndX}
              y2={railY}
              stroke="var(--text-muted)"
              strokeWidth={2}
            />,
          );
        }
        cursorX += box.width + gap;
      });
      return <g key={keyPrefix}>{elements}</g>;
    },
  };
}

function flattenDisjunction(node: DisjunctionNode): Array<AstNode | null> {
  const branches: Array<AstNode | null> = [];
  const visit = (n: AstNode | null) => {
    if (n && n.type === 'Disjunction') {
      visit(n.left);
      visit(n.right);
    } else {
      branches.push(n);
    }
  };
  visit(node);
  return branches;
}

function buildDisjunctionBox(node: DisjunctionNode): DiagramBox {
  const branches = flattenDisjunction(node);
  const childBoxes = branches.map((b) => (b ? buildNodeBox(b) : makeEmptyRail()));
  const railPad = 26;
  const vGap = 14;

  const maxChildWidth = Math.max(...childBoxes.map((b) => b.width));
  const width = maxChildWidth + railPad * 2;
  const height =
    childBoxes.reduce((sum, b) => sum + b.height, 0) + vGap * (childBoxes.length - 1);
  const anchorY = childBoxes[0].anchorY;

  return {
    width,
    height,
    anchorY,
    render: (x, y, keyPrefix) => {
      const elements: React.ReactNode[] = [];
      const mainY = y + anchorY;
      let cursorY = y;

      childBoxes.forEach((box, idx) => {
        const childX = x + (width - box.width) / 2;
        const childRailY = cursorY + box.anchorY;
        const childLeft = childX;
        const childRight = childX + box.width;

        if (idx === 0) {
          // Straight top rail
          elements.push(
            <line
              key={`${keyPrefix}-in-${idx}`}
              x1={x}
              y1={mainY}
              x2={childLeft}
              y2={mainY}
              stroke="var(--text-muted)"
              strokeWidth={2}
            />,
            <line
              key={`${keyPrefix}-out-${idx}`}
              x1={childRight}
              y1={mainY}
              x2={x + width}
              y2={mainY}
              stroke="var(--text-muted)"
              strokeWidth={2}
            />,
          );
        } else {
          const curveIn = `M ${x} ${mainY} C ${x + 14} ${mainY}, ${x + 12} ${childRailY}, ${x + railPad} ${childRailY} L ${childLeft} ${childRailY}`;
          const curveOut = `M ${childRight} ${childRailY} L ${x + width - railPad} ${childRailY} C ${x + width - 12} ${childRailY}, ${x + width - 14} ${mainY}, ${x + width} ${mainY}`;
          elements.push(
            <path
              key={`${keyPrefix}-in-${idx}`}
              d={curveIn}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth={2}
            />,
            <path
              key={`${keyPrefix}-out-${idx}`}
              d={curveOut}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth={2}
            />,
          );
        }

        elements.push(box.render(childX, cursorY, `${keyPrefix}-br-${idx}`));
        cursorY += box.height + vGap;
      });

      return <g key={keyPrefix}>{elements}</g>;
    },
  };
}

function buildRepetitionBox(node: RepetitionNode): DiagramBox {
  const inner = buildNodeBox(node.expression);
  const q = node.quantifier;
  const hasBypass =
    q.kind === '*' || q.kind === '?' || (q.kind === 'Range' && (q.from ?? 0) === 0);
  const hasLoop =
    q.kind === '*' ||
    q.kind === '+' ||
    (q.kind === 'Range' && (q.to === undefined || q.to > 1));

  const label = formatQuantifierLabel(q);
  const padX = 24;
  const topPad = hasBypass ? 22 : 0;
  const bottomPad = hasLoop ? 26 : 0;
  const width = Math.max(inner.width + padX * 2, label.length * 7 + 44);
  const height = topPad + inner.height + bottomPad;
  const anchorY = topPad + inner.anchorY;

  return {
    width,
    height,
    anchorY,
    render: (x, y, keyPrefix) => {
      const innerX = x + (width - inner.width) / 2;
      const innerY = y + topPad;
      const railY = y + anchorY;
      const elements: React.ReactNode[] = [];

      // Main horizontal connectors
      elements.push(
        <line
          key={`${keyPrefix}-lead`}
          x1={x}
          y1={railY}
          x2={innerX}
          y2={railY}
          stroke="var(--text-muted)"
          strokeWidth={2}
        />,
        <line
          key={`${keyPrefix}-trail`}
          x1={innerX + inner.width}
          y1={railY}
          x2={x + width}
          y2={railY}
          stroke="var(--text-muted)"
          strokeWidth={2}
        />,
      );

      // Bypass arc above
      if (hasBypass) {
        const bypassY = y + 8;
        const d = `M ${x + 4} ${railY} Q ${x + 12} ${bypassY}, ${x + 22} ${bypassY} L ${x + width - 22} ${bypassY} Q ${x + width - 12} ${bypassY}, ${x + width - 4} ${railY}`;
        elements.push(
          <path
            key={`${keyPrefix}-bypass`}
            d={d}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth={1.8}
            strokeDasharray={q.kind === '?' ? '4 3' : undefined}
          />,
        );
      }

      // Loop-back arc below
      if (hasLoop) {
        const loopY = y + topPad + inner.height + 12;
        const d = `M ${innerX + inner.width + 6} ${railY} Q ${innerX + inner.width + 14} ${loopY}, ${innerX + inner.width} ${loopY} L ${innerX} ${loopY} Q ${innerX - 14} ${loopY}, ${innerX - 6} ${railY}`;
        elements.push(
          <path
            key={`${keyPrefix}-loop`}
            d={d}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.8}
          />,
          <polygon
            key={`${keyPrefix}-arrow`}
            points={`${innerX + inner.width / 2 - 4},${loopY} ${innerX + inner.width / 2 + 4},${loopY - 4} ${innerX + inner.width / 2 + 4},${loopY + 4}`}
            fill="var(--accent)"
          />,
        );
      }

      elements.push(inner.render(innerX, innerY, `${keyPrefix}-rep-inner`));

      // Quantifier badge
      elements.push(
        <text
          key={`${keyPrefix}-qlabel`}
          x={x + width / 2}
          y={hasLoop ? y + height - 2 : y + 10}
          textAnchor="middle"
          fontSize={10}
          fontWeight={600}
          fill="var(--accent)"
        >
          {label}
        </text>,
      );

      return <g key={keyPrefix}>{elements}</g>;
    },
  };
}

function buildGroupBox(node: GroupNode | AssertionNode, label: string, innerAst: AstNode | null): DiagramBox {
  const inner = innerAst ? buildNodeBox(innerAst) : makeEmptyRail();
  const padX = 14;
  const headerH = 18;
  const padBottom = 10;
  const width = Math.max(inner.width + padX * 2, label.length * 6.8 + 20);
  const height = headerH + inner.height + padBottom;
  const anchorY = headerH + inner.anchorY;

  const isNegAssertion = node.type === 'Assertion' && Boolean(node.negative);

  return {
    width,
    height,
    anchorY,
    render: (x, y, keyPrefix) => {
      const innerX = x + (width - inner.width) / 2;
      const innerY = y + headerH;
      const railY = y + anchorY;

      return (
        <g key={keyPrefix}>
          <rect
            x={x + 2}
            y={y + 2}
            width={width - 4}
            height={height - 4}
            rx={8}
            fill="rgba(148, 163, 184, 0.05)"
            stroke={isNegAssertion ? 'rgba(239, 68, 68, 0.55)' : 'var(--border)'}
            strokeWidth={1.5}
            strokeDasharray="5 3"
          />
          <text
            x={x + 10}
            y={y + 13}
            fontSize={10}
            fontWeight={600}
            fill={isNegAssertion ? '#f87171' : 'var(--text-muted)'}
          >
            {label}
          </text>
          <line
            x1={x}
            y1={railY}
            x2={innerX}
            y2={railY}
            stroke="var(--text-muted)"
            strokeWidth={2}
          />
          <line
            x1={innerX + inner.width}
            y1={railY}
            x2={x + width}
            y2={railY}
            stroke="var(--text-muted)"
            strokeWidth={2}
          />
          {inner.render(innerX, innerY, `${keyPrefix}-grp`)}
        </g>
      );
    },
  };
}

function buildAssertionBox(node: AssertionNode): DiagramBox {
  if (node.kind === 'Lookahead' || node.kind === 'Lookbehind') {
    const dir = node.kind === 'Lookahead' ? 'Lookahead' : 'Lookbehind';
    const sign = node.negative ? 'Negative ' : '';
    return buildGroupBox(node, `${sign}${dir}`, node.assertion ?? null);
  }
  const map: Record<string, string> = {
    '^': 'start of line (^)',
    $: 'end of line ($)',
    '\\b': 'word boundary',
    '\\B': 'non-word boundary',
  };
  return makeTerminal(map[node.kind] ?? node.kind, 'anchor');
}

function buildBackreferenceBox(node: BackreferenceNode): DiagramBox {
  const label =
    node.kind === 'name'
      ? `backref "${node.reference ?? ''}"`
      : `backref #${node.number ?? 1}`;
  return makeTerminal(label, 'backref');
}

function buildNodeBox(node: AstNode): DiagramBox {
  switch (node.type) {
    case 'RegExp':
      return node.body ? buildNodeBox(node.body) : makeEmptyRail();
    case 'Alternative':
      return buildSequenceBox(node.expressions);
    case 'Disjunction':
      return buildDisjunctionBox(node);
    case 'Repetition':
      return buildRepetitionBox(node);
    case 'Group': {
      let label = 'Non-capturing';
      if (node.capturing) {
        label = node.name
          ? `Group #${node.number ?? ''} (${node.name})`
          : `Group #${node.number ?? ''}`;
      }
      return buildGroupBox(node, label, node.expression);
    }
    case 'CharacterClass':
      return buildCharacterClassBox(node);
    case 'Char': {
      const { label, variant } = formatCharLabel(node);
      return makeTerminal(label, variant);
    }
    case 'Assertion':
      return buildAssertionBox(node);
    case 'Backreference':
      return buildBackreferenceBox(node);
    default:
      return makeTerminal('unknown', 'meta');
  }
}

export default function RegexRailroadView() {
  const [pattern, setPattern] = useState(PRESETS[0].pattern);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const diagram = useMemo(() => {
    if (!pattern) {
      return { box: null as DiagramBox | null, error: undefined };
    }
    try {
      const escaped = escapeUnescapedSlashes(pattern);
      const ast = regexpTree.parse('/' + escaped + '/');
      const box = buildNodeBox(ast);
      return { box, error: undefined };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid regular expression.';
      return {
        box: null as DiagramBox | null,
        error: `Could not parse regular expression: ${detail}`,
      };
    }
  }, [pattern]);

  const handleCopySvg = async () => {
    if (!svgRef.current) return;
    try {
      const serializer = new XMLSerializer();
      const svgText = serializer.serializeToString(svgRef.current);
      await navigator.clipboard.writeText(svgText);
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const padX = 36;
  const padY = 24;
  const svgWidth = diagram.box ? diagram.box.width + padX * 2 : 300;
  const svgHeight = diagram.box ? diagram.box.height + padY * 2 : 100;
  const railY = diagram.box ? padY + diagram.box.anchorY : 50;

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div className="options-grid" style={{ width: '100%' }}>
          <label className="option-item" style={{ flex: 1, minWidth: 240 }}>
            <span className="option-label">Pattern</span>
            <input
              type="text"
              className="option-input"
              style={{ width: '100%', fontFamily: 'ui-monospace, monospace' }}
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Enter regular expression, e.g. ^(foo|bar)+$"
            />
          </label>
          <div className="option-item" style={{ gap: 6, flexWrap: 'wrap' }}>
            <span className="option-label">Presets:</span>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="btn btn-sm"
                onClick={() => setPattern(preset.pattern)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {diagram.error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {diagram.error}
        </div>
      )}

      <section className="pane" style={{ flex: 'none' }}>
        <div className="pane-header">
          <div className="pane-title-group">
            <span className="pane-title">Railroad Diagram</span>
            {diagram.box && (
              <span className="pane-info">
                {Math.round(svgWidth)} &times; {Math.round(svgHeight)} px
              </span>
            )}
          </div>
          <div className="pane-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleCopySvg}
              disabled={!diagram.box}
            >
              {copiedSvg ? 'Copied SVG' : 'Copy SVG'}
            </button>
          </div>
        </div>

        <div className="custom-scroll-pane" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', minHeight: 160 }}>
          {!pattern ? (
            <div className="muted-hint">Enter a regular expression above to render its railroad diagram.</div>
          ) : diagram.box ? (
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              width={svgWidth}
              height={svgHeight}
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              // grow small diagrams to the box width (up to 1.7×) so they are easy to read
              style={{ width: '100%', maxWidth: Math.round(svgWidth * 1.7), height: 'auto' }}
            >
              {/* Start node */}
              <circle cx={14} cy={railY} r={5} fill="var(--accent)" />
              <line
                x1={19}
                y1={railY}
                x2={padX}
                y2={railY}
                stroke="var(--text-muted)"
                strokeWidth={2}
              />

              {diagram.box.render(padX, padY, 'root')}

              {/* End node */}
              <line
                x1={padX + diagram.box.width}
                y1={railY}
                x2={svgWidth - 20}
                y2={railY}
                stroke="var(--text-muted)"
                strokeWidth={2}
              />
              <circle
                cx={svgWidth - 13}
                cy={railY}
                r={6}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
              />
              <circle cx={svgWidth - 13} cy={railY} r={2.5} fill="var(--accent)" />
            </svg>
          ) : null}
        </div>
      </section>
    </div>
  );
}
