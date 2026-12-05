declare module 'regexp-tree' {
  export interface RegExpAstNode {
    type: 'RegExp';
    body: AstNode | null;
    flags: string;
  }

  export interface AlternativeNode {
    type: 'Alternative';
    expressions: AstNode[];
  }

  export interface DisjunctionNode {
    type: 'Disjunction';
    left: AstNode | null;
    right: AstNode | null;
  }

  export interface QuantifierNode {
    type: 'Quantifier';
    kind: '+' | '*' | '?' | 'Range';
    greedy: boolean;
    from?: number;
    to?: number;
  }

  export interface RepetitionNode {
    type: 'Repetition';
    expression: AstNode;
    quantifier: QuantifierNode;
  }

  export interface GroupNode {
    type: 'Group';
    capturing: boolean;
    number?: number;
    name?: string;
    nameRaw?: string;
    expression: AstNode | null;
  }

  export interface CharNode {
    type: 'Char';
    value: string;
    kind: 'simple' | 'meta' | 'control' | 'hex' | 'unicode' | 'decimal' | 'oct';
    symbol?: string;
    codePoint?: number;
    escaped?: boolean;
  }

  export interface ClassRangeNode {
    type: 'ClassRange';
    from: CharNode;
    to: CharNode;
  }

  export interface CharacterClassNode {
    type: 'CharacterClass';
    negative?: boolean;
    expressions: Array<CharNode | ClassRangeNode>;
  }

  export interface AssertionNode {
    type: 'Assertion';
    kind: '^' | '$' | '\\b' | '\\B' | 'Lookahead' | 'Lookbehind';
    negative?: boolean;
    assertion?: AstNode | null;
  }

  export interface BackreferenceNode {
    type: 'Backreference';
    kind: 'number' | 'name';
    number?: number;
    reference?: string;
    referenceRaw?: string;
  }

  export type AstNode =
    | RegExpAstNode
    | AlternativeNode
    | DisjunctionNode
    | RepetitionNode
    | GroupNode
    | CharNode
    | ClassRangeNode
    | CharacterClassNode
    | AssertionNode
    | BackreferenceNode;

  export function parse(regexp: string, options?: Record<string, unknown>): RegExpAstNode;
  export function generate(ast: AstNode): string;

  const regexpTree: {
    parse: typeof parse;
    generate: typeof generate;
  };

  export default regexpTree;
}
