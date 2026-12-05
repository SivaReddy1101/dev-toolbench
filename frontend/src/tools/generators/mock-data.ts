import type { TextToolDefinition, ToolOptionValues } from '../types';

const FIRST = ['Aarav', 'Olivia', 'Liam', 'Priya', 'Noah', 'Emma', 'Wei', 'Sofia', 'Mateo', 'Aisha', 'Lucas', 'Mia', 'Ravi', 'Chloe', 'Kenji', 'Zara', 'Omar', 'Ella', 'Diego', 'Nina'];
const LAST = ['Smith', 'Sharma', 'Garcia', 'Chen', 'Müller', 'Okafor', 'Rossi', 'Kim', 'Reddy', 'Silva', 'Novak', 'Brown', 'Tanaka', 'Haddad', 'Jensen', 'Patel', 'Lopez', 'Wilson', 'Ivanova', 'Martin'];
const CITIES = ['Hyderabad', 'London', 'New York', 'Berlin', 'Tokyo', 'São Paulo', 'Sydney', 'Toronto', 'Paris', 'Singapore', 'Nairobi', 'Madrid'];
const COUNTRIES = ['India', 'United Kingdom', 'United States', 'Germany', 'Japan', 'Brazil', 'Australia', 'Canada', 'France', 'Singapore', 'Kenya', 'Spain'];
const COMPANIES = ['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli', 'Stark', 'Wayne', 'Wonka', 'Tyrell', 'Cyberdyne'];
const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua'.split(' ');
const STREETS = ['Main St', 'High Street', 'Park Avenue', 'Oak Road', 'Lake View', 'Station Road', 'Hill Lane'];
const STATUSES = ['active', 'pending', 'inactive', 'suspended'];

/** Small seeded random generator so the same seed gives the same data. */
function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FIELD_TYPES = [
  'id', 'uuid', 'firstName', 'lastName', 'fullName', 'email', 'phone', 'username', 'company', 'city', 'country',
  'address', 'zip', 'date', 'datetime', 'int', 'decimal', 'price', 'bool', 'status', 'word', 'sentence', 'url', 'ip', 'color',
];

export function generateRows(spec: string, count: number, seed: number): Record<string, unknown>[] {
  const r = rng(seed);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const fields = spec
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean)
    .map((f) => {
      const [name, type] = f.includes(':') ? f.split(':').map((x) => x.trim()) : [f, f];
      if (!FIELD_TYPES.includes(type)) throw new Error(`Unknown type "${type}". Use one of: ${FIELD_TYPES.join(', ')}`);
      return { name, type };
    });
  if (!fields.length) throw new Error('List some fields, e.g. id, fullName, email');
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    const row: Record<string, unknown> = {};
    for (const { name, type } of fields) {
      const ascii = (s: string) => s.normalize('NFD').replace(/[^\w]/g, '').toLowerCase();
      switch (type) {
        case 'id': row[name] = i + 1; break;
        case 'uuid': row[name] = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => ((c === 'x' ? int(0, 15) : int(8, 11)).toString(16))); break;
        case 'firstName': row[name] = first; break;
        case 'lastName': row[name] = last; break;
        case 'fullName': row[name] = `${first} ${last}`; break;
        case 'email': row[name] = `${ascii(first)}.${ascii(last)}${int(1, 99)}@example.com`; break;
        case 'phone': row[name] = `+1-555-${String(int(100, 999))}-${String(int(1000, 9999))}`; break;
        case 'username': row[name] = `${ascii(first)}${int(10, 999)}`; break;
        case 'company': row[name] = `${pick(COMPANIES)} ${pick(['Ltd', 'Inc', 'GmbH', 'Pvt Ltd', 'LLC'])}`; break;
        case 'city': row[name] = pick(CITIES); break;
        case 'country': row[name] = pick(COUNTRIES); break;
        case 'address': row[name] = `${int(1, 999)} ${pick(STREETS)}`; break;
        case 'zip': row[name] = String(int(10000, 99999)); break;
        case 'date': row[name] = new Date(Date.UTC(int(2018, 2026), int(0, 11), int(1, 28))).toISOString().slice(0, 10); break;
        case 'datetime': row[name] = new Date(Date.UTC(int(2018, 2026), int(0, 11), int(1, 28), int(0, 23), int(0, 59))).toISOString(); break;
        case 'int': row[name] = int(0, 1000); break;
        case 'decimal': row[name] = Math.round(r() * 100000) / 100; break;
        case 'price': row[name] = Math.round((r() * 500 + 1) * 100) / 100; break;
        case 'bool': row[name] = r() < 0.5; break;
        case 'status': row[name] = pick(STATUSES); break;
        case 'word': row[name] = pick(WORDS); break;
        case 'sentence': row[name] = (() => { const s = Array.from({ length: int(5, 10) }, () => pick(WORDS)).join(' '); return s[0].toUpperCase() + s.slice(1) + '.'; })(); break;
        case 'url': row[name] = `https://${ascii(pick(COMPANIES))}.example.com/${pick(WORDS)}`; break;
        case 'ip': row[name] = `${int(1, 223)}.${int(0, 255)}.${int(0, 255)}.${int(1, 254)}`; break;
        case 'color': row[name] = '#' + int(0, 0xffffff).toString(16).padStart(6, '0'); break;
      }
    }
    rows.push(row);
  }
  return rows;
}

function sqlValue(v: unknown): string {
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return `'${String(v).replace(/'/g, "''")}'`;
}

const tool: TextToolDefinition = {
  id: 'mock-data',
  name: 'Fake Data Generator',
  category: 'Generators & IDs',
  description: 'Generate realistic fake rows (names, emails, dates, prices…) as JSON, CSV, SQL INSERT or NDJSON. Same seed = same data.',
  keywords: ['Fake Test Data Generator', 'mock data generator', 'mock', 'fake', 'faker', 'test data', 'dummy', 'seed', 'sample', 'random data', 'fixtures'],
  kind: 'text',
  random: true,
  generatorMode: true,
  outputLabel: 'Mock data',
  options: [
    {
      id: 'fields',
      label: 'Fields (name:type, …)',
      type: 'text',
      defaultValue: 'id, name:fullName, email, city, signup:date, plan:status, spend:price',
      placeholder: 'id, name:fullName, email',
      description: `Types: ${FIELD_TYPES.join(', ')}`,
    },
    { id: 'count', label: 'Rows', type: 'number', defaultValue: 10, min: 1, max: 10000 },
    {
      id: 'format',
      label: 'Format',
      type: 'select',
      defaultValue: 'json',
      choices: [
        { value: 'json', label: 'JSON array' },
        { value: 'ndjson', label: 'JSON Lines' },
        { value: 'csv', label: 'CSV' },
        { value: 'sql', label: 'SQL INSERT' },
      ],
    },
    { id: 'table', label: 'SQL table', type: 'text', defaultValue: 'users' },
    { id: 'seed', label: 'Seed', type: 'number', defaultValue: 42, min: 0 },
  ],
  reference: [
    {
      title: 'Field types',
      columns: ['Type', 'Example'],
      rows: [
        ['id', '1, 2, 3…'], ['uuid', 'a3f1…-4…'], ['fullName / firstName / lastName', 'Priya Sharma'], ['email', 'priya.sharma12@example.com'],
        ['phone', '+1-555-123-4567'], ['username', 'priya451'], ['company', 'Globex Ltd'], ['city / country / address / zip', 'Hyderabad'],
        ['date / datetime', '2024-05-17'], ['int / decimal / price', '742, 315.27'], ['bool', 'true'], ['status', 'active'],
        ['word / sentence', 'Lorem ipsum dolor.'], ['url / ip / color', 'https://…, 10.2.3.4, #a1b2c3'],
      ],
      note: 'Write "column:type". A bare type (e.g. email) uses the type as the column name.',
    },
  ],
  run(_input: string, o: ToolOptionValues) {
    const count = Math.min(10000, Math.max(1, Math.trunc(Number(o.count) || 1)));
    let rows: Record<string, unknown>[];
    try {
      rows = generateRows(String(o.fields ?? ''), count, Number(o.seed) || 1);
    } catch (e) {
      return { output: '', error: (e as Error).message };
    }
    const cols = Object.keys(rows[0]);
    switch (o.format) {
      case 'ndjson':
        return { output: rows.map((r) => JSON.stringify(r)).join('\n') };
      case 'csv':
        return {
          output: [cols.join(','), ...rows.map((r) => cols.map((c) => { const s = String(r[c]); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(','))].join('\n'),
        };
      case 'sql':
        return {
          output: `INSERT INTO ${String(o.table || 'my_table')} (${cols.join(', ')}) VALUES\n${rows.map((r) => `  (${cols.map((c) => sqlValue(r[c])).join(', ')})`).join(',\n')};`,
        };
      default:
        return { output: JSON.stringify(rows, null, 2), info: `${rows.length} rows` };
    }
  },
};

export default tool;
