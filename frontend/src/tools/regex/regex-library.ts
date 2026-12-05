import type { TextToolDefinition, ToolOptionValues } from '../types';

export interface RegexLibraryEntry {
  id: string;
  name: string;
  category: 'web' | 'network' | 'identifiers' | 'dates' | 'numbers';
  pattern: string;
  flags: string;
  description: string;
  example: string;
}

export const REGEX_LIBRARY_ENTRIES: RegexLibraryEntry[] = [
  {
    id: 'email',
    name: 'Email Address',
    category: 'web',
    pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
    flags: '',
    description: 'Standard practical email address validation.',
    example: 'user.name+tag@example.com',
  },
  {
    id: 'url',
    name: 'HTTP/HTTPS URL',
    category: 'web',
    pattern: '^https?:\\/\\/(?:[a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,}(?::\\d{1,5})?(?:\\/[^\\s]*)?$',
    flags: '',
    description: 'Matches HTTP or HTTPS URLs with domain, optional port, and path.',
    example: 'https://api.example.com:8443/v1/users?active=true',
  },
  {
    id: 'slug',
    name: 'URL Slug',
    category: 'web',
    pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
    flags: '',
    description: 'Lowercase alphanumeric words separated by single hyphens.',
    example: 'dev-toolbench-v2',
  },
  {
    id: 'hex-color',
    name: 'Hex Colour (#RGB / #RRGGBB / #RRGGBBAA)',
    category: 'web',
    pattern: '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$',
    flags: '',
    description: 'CSS hexadecimal colour code with 3, 6, or 8 hex digits.',
    example: '#1E90FF',
  },
  {
    id: 'jwt',
    name: 'JSON Web Token (JWT)',
    category: 'web',
    pattern: '^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$',
    flags: '',
    description: 'Three Base64URL-encoded segments separated by dots.',
    example: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.signature_part',
  },
  {
    id: 'ipv4',
    name: 'IPv4 Address',
    category: 'network',
    pattern: '^(?:(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)$',
    flags: '',
    description: 'Validates dotted-quad IPv4 addresses (0.0.0.0 to 255.255.255.255).',
    example: '192.168.1.254',
  },
  {
    id: 'ipv6',
    name: 'IPv6 Address (Full)',
    category: 'network',
    pattern: '^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$',
    flags: '',
    description: 'Matches uncompressed 8-group IPv6 addresses.',
    example: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
  },
  {
    id: 'mac-address',
    name: 'MAC Address',
    category: 'network',
    pattern: '^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$',
    flags: '',
    description: 'IEEE 802 MAC address separated by colons or hyphens.',
    example: '00:1A:2B:3C:4D:5E',
  },
  {
    id: 'uuid',
    name: 'UUID (v1–v5 / v7)',
    category: 'identifiers',
    pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
    flags: '',
    description: 'Standard 36-character hyphenated UUID.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  },
  {
    id: 'semver',
    name: 'Semantic Version (SemVer 2.0.0)',
    category: 'identifiers',
    pattern: '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$',
    flags: '',
    description: 'Matches SemVer strings with optional pre-release and build metadata.',
    example: '1.2.3-beta.1+build.42',
  },
  {
    id: 'iso-date',
    name: 'Date Format Converter (ISO, RFC)',
    category: 'dates',
    pattern: '^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$',
    flags: '',
    description: 'Calendar date in YYYY-MM-DD format.',
    example: '2025-03-15',
  },
  {
    id: 'iso-datetime',
    name: 'ISO 8601 DateTime (UTC / Offset)',
    category: 'dates',
    pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,6})?(?:Z|[+-]\\d{2}:\\d{2})$',
    flags: '',
    description: 'ISO 8601 timestamp with optional fractional seconds and Z or ±HH:MM offset.',
    example: '2025-03-15T14:30:00.123Z',
  },
  {
    id: 'integer',
    name: 'Signed Integer',
    category: 'numbers',
    pattern: '^[+-]?\\d+$',
    flags: '',
    description: 'Matches positive or negative whole numbers.',
    example: '-42',
  },
  {
    id: 'decimal',
    name: 'Decimal Number',
    category: 'numbers',
    pattern: '^[+-]?(?:\\d+\\.\\d*|\\.\\d+|\\d+)$',
    flags: '',
    description: 'Matches integers or floating-point numbers.',
    example: '3.14159',
  },
];

const regexLibraryTool: TextToolDefinition = {
  id: 'regex-library',
  name: 'Regex Pattern Library',
  category: 'Regex',
  description: 'Searchable library of common verified regular expression patterns (Email, URL, IPv4, IPv6, UUID, ISO Date, SemVer, JWT, Slug, Hex Colour).',
  keywords: ['Ready-Made Regex Patterns', 'ISO 8601 Date (YYYY-MM-DD)', 'regex pattern library', 'regex', 'library', 'patterns', 'email', 'url', 'ipv4', 'ipv6', 'uuid', 'semver', 'jwt', 'slug'],
  kind: 'text',
  generatorMode: true,
  outputLabel: 'Matching Regex Patterns',
  options: [
    {
      id: 'category',
      label: 'Category',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All categories' },
        { value: 'web', label: 'Web & Auth (Email, URL, JWT, Slug, Hex)' },
        { value: 'network', label: 'Network (IPv4, IPv6, MAC)' },
        { value: 'identifiers', label: 'Identifiers (UUID, SemVer)' },
        { value: 'dates', label: 'Dates & Times (ISO Date, DateTime)' },
        { value: 'numbers', label: 'Numbers (Integer, Decimal)' },
      ],
    },
    {
      id: 'search',
      label: 'Search filter',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. email, ipv4, uuid, jwt...',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const cat = String(options.category ?? 'all');
      const query = (String(options.search ?? '') || input).trim().toLowerCase();

      const filtered = REGEX_LIBRARY_ENTRIES.filter((entry) => {
        if (cat !== 'all' && entry.category !== cat) return false;
        if (!query) return true;
        const haystack = `${entry.name} ${entry.id} ${entry.category} ${entry.description} ${entry.pattern}`.toLowerCase();
        return haystack.includes(query);
      });

      if (filtered.length === 0) {
        return {
          output: 'No regex patterns matched your filter.',
          info: '0 patterns',
        };
      }

      const blocks = filtered.map((entry) =>
        [
          `[${entry.name}] (${entry.category})`,
          `Pattern:     /${entry.pattern}/${entry.flags}`,
          `Description: ${entry.description}`,
          `Example:     ${entry.example}`,
        ].join('\n'),
      );

      return {
        output: blocks.join('\n\n'),
        info: `${filtered.length} pattern${filtered.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to load regex library.',
      };
    }
  },
};

export default regexLibraryTool;
