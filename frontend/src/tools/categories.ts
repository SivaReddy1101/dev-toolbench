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
  Globe,
  Hash,
  Image,
  MonitorSmartphone,
  Palette,
  Regex,
  Search,
  ShieldCheck,
  Tag,
  Type,
  Wrench,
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
    title: 'Data & Formats',
    categories: [
      { name: 'JSON Tools', icon: Braces, blurb: 'Diff, query, validate, sort and size JSON.' },
      { name: 'Formatters', icon: AlignLeft, blurb: 'Pretty-print and minify SQL, HTML, CSS, JS, YAML and more (JSON and XML pretty print live in their own sections).' },
      { name: 'Data Conversion', icon: ArrowLeftRight, blurb: 'Convert between JSON, YAML, XML, CSV, TOML, HTML and Markdown.' },
      { name: 'XML Workbench', icon: FileCode2, blurb: 'XPath, XSD, XSLT and XML escaping.' },
      { name: 'Code Generation', icon: Code2, blurb: 'Turn sample data into types, models and schemas.' },
    ],
  },
  {
    id: 'text',
    hue: 262,
    title: 'Text & Encoding',
    categories: [
      { name: 'Text Utilities', icon: Type, blurb: 'Sort, dedupe, wrap, split, count and clean text.' },
      { name: 'Encoding & Decoding', icon: Binary, blurb: 'Base64, URL, HTML entities, hex, Morse and more.' },
      { name: 'Regex', icon: Regex, blurb: 'Test, explain and visualise regular expressions.' },
    ],
  },
  {
    id: 'backend',
    hue: 172,
    title: 'Databases & DevOps',
    categories: [
      { name: 'SQL', icon: Database, blurb: 'IN lists, INSERTs, DDL, pagination and dialect helpers.' },
      { name: 'DevOps', icon: Container, blurb: 'Cron, Docker, Kubernetes, CI, nginx and config generators.' },
    ],
  },
  {
    id: 'security',
    hue: 350,
    title: 'Security',
    categories: [
      { name: 'Security', icon: ShieldCheck, blurb: 'Encryption, JWT, keys, certificates and 2FA.' },
      { name: 'Hashes', icon: Hash, blurb: 'MD5, SHA, BLAKE2, CRC and hash identification.' },
    ],
  },
  {
    id: 'web',
    hue: 32,
    title: 'Web & Network',
    categories: [
      { name: 'Network & API', icon: Globe, blurb: 'HTTP, cURL, DNS, IP, ports and WebSockets.' },
      { name: 'CSS & Colour', icon: Palette, blurb: 'Gradients, shadows, units, colours and contrast.' },
      { name: 'SEO', icon: Search, blurb: 'Meta tags, robots.txt and sitemaps.' },
      { name: 'Browser & Device', icon: MonitorSmartphone, blurb: 'Device info, key codes, camera, rich-text editor and timers.' },
    ],
  },
  {
    id: 'misc',
    hue: 150,
    title: 'Media, Numbers & AI',
    categories: [
      { name: 'Generators', icon: Dices, blurb: 'UUIDs, passwords, mock data, QR codes and random values.' },
      { name: 'Date & Numbers', icon: CalendarClock, blurb: 'Timestamps, time zones, bases, units and calculators.' },
      { name: 'Images & Visuals', icon: Image, blurb: 'Resize, convert, optimise SVG, barcodes and diagrams.' },
      { name: 'Labels & ZPL', icon: Tag, blurb: 'Preview thermal-printer label code.' },
      { name: 'AI Helpers', icon: Bot, blurb: 'Tokens, context windows, prompts and API requests.' },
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
