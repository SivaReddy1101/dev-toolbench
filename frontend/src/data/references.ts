import type { ReferenceSection } from '../tools/types';

/** Syntax tables shown under tools, so users know what they can type and what it means. */

export const CHMOD_REFERENCE: ReferenceSection[] = [
  {
    title: 'Digits and letters',
    columns: ['Value', 'Letters', 'Meaning'],
    rows: [
      ['4', 'r--', 'read'],
      ['2', '-w-', 'write'],
      ['1', '--x', 'execute (or enter, for a folder)'],
      ['7', 'rwx', 'read + write + execute (4+2+1)'],
      ['6', 'rw-', 'read + write (4+2)'],
      ['5', 'r-x', 'read + execute (4+1)'],
      ['0', '---', 'no access'],
    ],
    note: 'Three digits = owner, group, others. 755 = rwxr-xr-x.',
  },
  {
    title: 'Common modes and special bits',
    columns: ['Mode', 'Use'],
    rows: [
      ['644', 'Normal files: owner edits, everyone reads'],
      ['755', 'Scripts and folders: everyone can run/enter'],
      ['600', 'Private keys and secrets (owner only)'],
      ['700', 'Private folder (~/.ssh)'],
      ['4xxx', 'setuid (s in owner x position)'],
      ['2xxx', 'setgid (s in group x position)'],
      ['1xxx', 'sticky bit (t), e.g. 1777 for /tmp'],
    ],
  },
];

export const ISO_DURATION_REFERENCE: ReferenceSection[] = [
  {
    title: 'ISO 8601 duration parts',
    columns: ['Part', 'Meaning'],
    rows: [
      ['P', 'Starts every duration (period)'],
      ['nY', 'years'],
      ['nM (before T)', 'months'],
      ['nW', 'weeks (usually on its own: P2W)'],
      ['nD', 'days'],
      ['T', 'Separates date from time parts'],
      ['nH', 'hours'],
      ['nM (after T)', 'minutes'],
      ['nS', 'seconds, may have decimals: PT1.5S'],
    ],
    note: 'Examples: PT30M = 30 minutes, P1DT12H = 1.5 days, P1Y2M3DT4H5M6S.',
  },
];

export const SEMVER_REFERENCE: ReferenceSection[] = [
  {
    title: 'Range syntax (npm style)',
    columns: ['Range', 'Matches'],
    rows: [
      ['1.2.3', 'Exactly 1.2.3'],
      ['^1.2.3', '>=1.2.3 <2.0.0 (same major)'],
      ['~1.2.3', '>=1.2.3 <1.3.0 (same minor)'],
      ['>=1.2.0 <2', 'Both conditions'],
      ['1.2.x / 1.2.*', 'Any patch of 1.2'],
      ['1.0.0 - 1.5.0', 'Inclusive range'],
      ['^1.0 || ^2.0', 'Either range'],
    ],
  },
  {
    title: 'Version parts',
    columns: ['Part', 'Bump when'],
    rows: [
      ['MAJOR', 'Breaking change'],
      ['MINOR', 'New feature, backwards compatible'],
      ['PATCH', 'Bug fix'],
      ['-beta.1', 'Pre-release (sorts before the release)'],
      ['+build.5', 'Build metadata (ignored when comparing)'],
    ],
  },
];

export const JSONPATH_REFERENCE: ReferenceSection[] = [
  {
    title: 'JSONPath syntax',
    columns: ['Syntax', 'Meaning', 'Example'],
    rows: [
      ['$', 'The root of the document', '$'],
      ['.key / [\'key\']', 'A child property', '$.store.book'],
      ['[n]', 'Array item n (0-based; -1 = last)', '$.items[0]'],
      ['[*] / .*', 'Every item or property', '$.items[*].id'],
      ['..key', 'Search at any depth', '$..price'],
      ['[a,b]', 'Several items or keys', '$.items[0,2]'],
      ['[start:end]', 'Slice of an array', '$.items[0:3]'],
      ['[?(@.x > 1)]', 'Filter: @ is the current item', '$.books[?(@.price < 10)]'],
    ],
  },
];

export const XPATH_REFERENCE: ReferenceSection[] = [
  {
    title: 'XPath 1.0 basics',
    columns: ['Syntax', 'Meaning', 'Example'],
    rows: [
      ['/', 'From the root', '/catalog/book'],
      ['//', 'At any depth', '//book'],
      ['.', 'Current node', './title'],
      ['..', 'Parent node', '../@id'],
      ['@attr', 'Attribute', '//book/@id'],
      ['*', 'Any element', '/catalog/*'],
      ['[n]', 'n-th match (1-based)', '//book[1]'],
      ['[cond]', 'Filter', "//book[price > 10][@lang='en']"],
      ['text()', 'Text content', '//title/text()'],
    ],
  },
  {
    title: 'Useful functions',
    columns: ['Function', 'Example'],
    rows: [
      ['contains()', "//a[contains(@href, 'docs')]"],
      ['starts-with()', "//*[starts-with(name(), 'x')]"],
      ['count()', 'count(//book)'],
      ['last()', '//book[last()]'],
      ['normalize-space()', "//p[normalize-space()='Hi']"],
      ['local-name()', "//*[local-name()='item'] (ignores namespaces)"],
    ],
  },
];

export const REGEX_REFERENCE: ReferenceSection[] = [
  {
    title: 'Characters and classes',
    columns: ['Token', 'Matches'],
    rows: [
      ['.', 'Any character except a line break'],
      ['\\d  \\D', 'A digit / not a digit'],
      ['\\w  \\W', 'Word character [A-Za-z0-9_] / not one'],
      ['\\s  \\S', 'Whitespace / not whitespace'],
      ['[abc]', 'One of a, b or c'],
      ['[^abc]', 'Anything except a, b or c'],
      ['[a-z]', 'A character in the range'],
      ['\\.', 'A literal dot (escape special characters)'],
    ],
  },
  {
    title: 'Quantifiers, anchors, groups',
    columns: ['Token', 'Meaning'],
    rows: [
      ['*  +  ?', '0 or more / 1 or more / 0 or 1'],
      ['{n} {n,} {n,m}', 'Exactly n / n or more / n to m'],
      ['*? +?', 'Lazy: as few as possible'],
      ['^  $', 'Start / end of line (with m flag) or text'],
      ['\\b', 'Word boundary'],
      ['(abc)', 'Capture group ($1 in replace)'],
      ['(?<name>abc)', 'Named group ($<name> in replace)'],
      ['(?:abc)', 'Group without capturing'],
      ['a|b', 'a or b'],
      ['(?=x) (?!x)', 'Followed by x / not followed by x'],
      ['(?<=x) (?<!x)', 'Preceded by x / not preceded by x'],
    ],
  },
  {
    title: 'Flags',
    columns: ['Flag', 'Effect'],
    rows: [
      ['g', 'Find every match, not just the first'],
      ['i', 'Ignore upper/lower case'],
      ['m', '^ and $ match at each line'],
      ['s', '. also matches line breaks'],
      ['u', 'Unicode mode (\\p{L} etc.)'],
      ['y', 'Sticky: match at lastIndex only'],
    ],
  },
];

export const SPECIFICITY_REFERENCE: ReferenceSection[] = [
  {
    title: 'How specificity is counted (a, b, c)',
    columns: ['Selector part', 'Adds to'],
    rows: [
      ['#id', 'a (IDs)'],
      ['.class, [attr], :hover', 'b (classes, attributes, pseudo-classes)'],
      ['div, ::before', 'c (elements, pseudo-elements)'],
      ['*, combinators > + ~', 'nothing'],
      [':is() / :not() / :has()', 'the most specific selector inside'],
      [':where()', 'always zero'],
    ],
    note: 'Compare a first, then b, then c. Inline styles and !important beat all selectors.',
  },
];

export const UNIX_TIME_REFERENCE: ReferenceSection[] = [
  {
    title: 'What you can type',
    columns: ['Input', 'Read as'],
    rows: [
      ['1700000000', 'Seconds since 1970-01-01 UTC (10 digits)'],
      ['1700000000000', 'Milliseconds (13 digits) — JavaScript Date.now()'],
      ['2025-03-15T14:30:00Z', 'ISO 8601 date-time, converted to a timestamp'],
      ['(empty)', 'The current time'],
    ],
    note: '32-bit signed seconds overflow on 2038-01-19 03:14:07 UTC (2147483647).',
  },
];

export const DATE_FORMAT_REFERENCE: ReferenceSection[] = [
  {
    title: 'Same date, different libraries',
    columns: ['Part', 'strftime (Python/C)', 'Java / .NET', 'date-fns / Day.js / moment'],
    rows: [
      ['4-digit year', '%Y', 'yyyy', 'yyyy / YYYY'],
      ['Month 01-12', '%m', 'MM', 'MM'],
      ['Month name', '%B', 'MMMM', 'MMMM'],
      ['Day 01-31', '%d', 'dd', 'dd / DD'],
      ['Weekday name', '%A', 'EEEE / dddd', 'EEEE / dddd'],
      ['Hour 00-23', '%H', 'HH', 'HH'],
      ['Hour 01-12', '%I', 'hh', 'hh'],
      ['Minute', '%M', 'mm', 'mm'],
      ['Second', '%S', 'ss', 'ss'],
      ['AM/PM', '%p', 'a / tt', 'a / A'],
      ['Time zone offset', '%z', 'XXX / zzz', 'xxx / Z'],
    ],
    note: 'Watch out: MM is month but mm is minutes; in moment YYYY is the year but in date-fns use yyyy.',
  },
];
