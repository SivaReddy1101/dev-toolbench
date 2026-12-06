import type { CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AlignLeft,
  ArrowLeftRight,
  Binary,
  Bot,
  Braces,
  CalendarClock,
  Code2,
  Container,
  Database,
  Dices,
  FileCode2,
  FolderKanban,
  Globe,
  Hash,
  Image,
  MonitorSmartphone,
  Palette,
  Regex,
  Search,
  Type,
  Wrench,
  Table2,
  GitCompare,
  Smile,
  TerminalSquare,
  Lock,
  KeyRound,
  Send,
  QrCode,
  Calculator,
} from 'lucide-react';

export interface CategoryMeta {
  name: string;
  icon: LucideIcon;
  blurb: string;
}

export interface CategorySection {
  id: string;
  title: string;
  /** Colour hue (0-360) used to tint this section's icons. */
  hue: number;
  categories: CategoryMeta[];
}

/**
 * The sidebar and home page are laid out from this list, in this order.
 * A tool whose category is not listed here still shows up, under "Other".
 */
export const CATEGORY_SECTIONS: CategorySection[] = [
  {
    id: 'data',
    hue: 217,
    title: 'Data & Code',
    categories: [
      { name: 'JSON Tools', icon: Braces, blurb: 'Format and validate JSON, see it as a tree or table, compare, query, sort, merge and check it against a schema.' },
      { name: 'XML Tools', icon: FileCode2, blurb: 'Format and validate XML, run XPath queries, make and check XSD schemas and run XSLT.' },
      { name: 'Data Conversion', icon: ArrowLeftRight, blurb: 'Convert between JSON, YAML, XML, CSV, TOML, .env, .properties, query strings and PHP output.' },
      { name: 'HTML, Markdown & Tables', icon: Table2, blurb: 'Make HTML and Markdown tables from data, convert HTML to Markdown or JSX, and edit Markdown and rich text.' },
      { name: 'Code Formatters', icon: AlignLeft, blurb: 'Format and minify SQL, HTML, CSS, JavaScript, TypeScript, Python, Java, PHP, C#, YAML and more.' },
      { name: 'Code Generation', icon: Code2, blurb: 'Classes and types from JSON, code arrays from lists, escaped strings, Go struct tags, substring code and Excel formulas from examples.' },
    ],
  },
  {
    id: 'text',
    hue: 262,
    title: 'Text',
    categories: [
      { name: 'Text Editing', icon: Type, blurb: 'Change case, sort, remove duplicates, find and replace, split, join, wrap and clean up text.' },
      { name: 'Text Analysis & Compare', icon: GitCompare, blurb: 'Compare texts and lists, count words, find duplicates and hidden characters, pull out emails and links.' },
      { name: 'Characters & Symbols', icon: Smile, blurb: 'Symbols, bullets, emoji, fancy fonts, Unicode, the ASCII table, ASCII art, Chinese pinyin and dummy text.' },
      { name: 'Encoding & Decoding', icon: Binary, blurb: 'Base64, URL, HTML entities, hex, binary, GZip, Morse, Punycode, slugs and more.' },
      { name: 'Regex', icon: Regex, blurb: 'Test, explain and draw regular expressions, make them from examples (including find & replace), escape text, and copy ready-made patterns.' },
    ],
  },
  {
    id: 'backend',
    hue: 172,
    title: 'SQL, Shell & DevOps',
    categories: [
      { name: 'SQL', icon: Database, blurb: 'Build queries and tables, make IN lists and INSERTs, convert data to and from SQL, and map types between databases.' },
      { name: 'Shell, Git & Scheduling', icon: TerminalSquare, blurb: 'Windows and Linux commands, cron schedules, file permissions, Git, version numbers and the hosts file.' },
      { name: 'Config File Generators', icon: Container, blurb: 'Dockerfile, Docker Compose, Kubernetes, GitHub Actions, Nginx, systemd, SSH, .gitignore and more.' },
    ],
  },
  {
    id: 'boilerplates',
    hue: 100,
    title: 'Boilerplates',
    categories: [
      { name: 'Tech Stack Boilerplates', icon: FolderKanban, blurb: 'Ready-to-run starter projects to download as a ZIP: HTML, React, Next.js, Node.js, Python, Go, Rust, Java, Spring Boot, C, C++, .NET and Chrome extensions.' },
    ],
  },
  {
    id: 'security',
    hue: 350,
    title: 'Security',
    categories: [
      { name: 'Encryption & Keys', icon: Lock, blurb: 'Encrypt and decrypt (AES, RSA, PGP and more), make key pairs, read certificates and check PDF signatures.' },
      { name: 'Passwords, Tokens & Auth', icon: KeyRound, blurb: 'Make and check passwords, bcrypt, HMAC, 2FA codes, JWTs and Basic Auth headers.' },
      { name: 'Hashes', icon: Hash, blurb: 'MD5, SHA, BLAKE2 and CRC hashes of text and files, and identify an unknown hash.' },
    ],
  },
  {
    id: 'web',
    hue: 32,
    title: 'Web & Network',
    categories: [
      { name: 'HTTP & APIs', icon: Send, blurb: 'Test APIs and WebSockets, convert cURL, read URLs, headers and user agents, look up status codes and MIME types.' },
      { name: 'IP & Network', icon: Globe, blurb: 'DNS, port and SSL checks, subnet calculator, IPv4 and IPv6 tools, MAC addresses and port numbers.' },
      { name: 'SEO & Website', icon: Search, blurb: 'Meta tags, robots.txt, sitemaps and favicons for your website.' },
    ],
  },
  {
    id: 'design',
    hue: 48,
    title: 'Design & Images',
    categories: [
      { name: 'CSS & Colour', icon: Palette, blurb: 'Pick and convert colours, check contrast, and make gradients, shadows and flexbox or grid layouts.' },
      { name: 'Images', icon: Image, blurb: 'Resize, convert and crop images, optimise SVG, draw diagrams, make code screenshots and placeholders.' },
    ],
  },
  {
    id: 'devices',
    hue: 150,
    title: 'Devices, Barcodes & Labels',
    categories: [
      { name: 'Device Tests', icon: MonitorSmartphone, blurb: 'Test your microphone, speakers, webcam, keyboard and mouse, and see device details.' },
      { name: 'Barcodes, QR & Labels', icon: QrCode, blurb: 'Make and scan barcodes and QR codes, and design, preview and print labels (ZPL, EPL, TSPL).' },
    ],
  },
  {
    id: 'numbers',
    hue: 200,
    title: 'Time, Numbers & IDs',
    categories: [
      { name: 'Date & Time', icon: CalendarClock, blurb: 'Timestamps, time zones, date formats, days between dates, durations and timers.' },
      { name: 'Numbers & Maths', icon: Calculator, blurb: 'Calculator, number bases, units, file sizes, currency, loans, percentages and numbers in words.' },
      { name: 'Generators & IDs', icon: Dices, blurb: 'UUIDs, ULIDs, random strings, random picks and fake test data.' },
    ],
  },
  {
    id: 'ai',
    hue: 290,
    title: 'AI',
    categories: [
      { name: 'AI Helpers', icon: Bot, blurb: 'Count tokens, check context windows, compare models and prices, build prompts and API requests.' },
    ],
  },
];

const OTHER: CategoryMeta = { name: 'Other', icon: Wrench, blurb: 'Everything else.' };

const BY_NAME = new Map<string, CategoryMeta>();
for (const section of CATEGORY_SECTIONS) {
  for (const cat of section.categories) BY_NAME.set(cat.name, cat);
}

const HUE = new Map<string, number>();
for (const section of CATEGORY_SECTIONS) {
  for (const cat of section.categories) HUE.set(cat.name, section.hue);
}

/** CSS custom property that tints a category icon with its section colour. */
export function categoryStyle(name: string): CSSProperties {
  return { ['--cat-hue' as string]: HUE.get(name) ?? 220 } as CSSProperties;
}

export function getCategoryMeta(name: string): CategoryMeta {
  return BY_NAME.get(name) ?? { ...OTHER, name };
}

/** Position of a category in the layout; unknown categories go last. */
export function categoryOrder(name: string): number {
  let i = 0;
  for (const section of CATEGORY_SECTIONS) {
    for (const cat of section.categories) {
      if (cat.name === name) return i;
      i++;
    }
  }
  return Number.MAX_SAFE_INTEGER;
}
