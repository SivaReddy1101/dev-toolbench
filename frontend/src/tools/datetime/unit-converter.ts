import type { TextToolDefinition, ToolOptionValues } from '../types';

type UnitCategory = 'length' | 'weight' | 'temperature' | 'time' | 'angle' | 'speed';

interface LinearUnit {
  id: string;
  label: string;
  aliases: string[];
  toBase: number; // multiply by this to get base unit
}

const LINEAR_CATEGORIES: Record<Exclude<UnitCategory, 'temperature'>, LinearUnit[]> = {
  length: [
    { id: 'mm', label: 'Millimeters (mm)', aliases: ['mm', 'millimeter', 'millimeters'], toBase: 0.001 },
    { id: 'cm', label: 'Centimeters (cm)', aliases: ['cm', 'centimeter', 'centimeters'], toBase: 0.01 },
    { id: 'm', label: 'Meters (m)', aliases: ['m', 'meter', 'meters'], toBase: 1 },
    { id: 'km', label: 'Kilometers (km)', aliases: ['km', 'kilometer', 'kilometers'], toBase: 1000 },
    { id: 'in', label: 'Inches (in)', aliases: ['in', 'inch', 'inches'], toBase: 0.0254 },
    { id: 'ft', label: 'Feet (ft)', aliases: ['ft', 'foot', 'feet'], toBase: 0.3048 },
    { id: 'yd', label: 'Yards (yd)', aliases: ['yd', 'yard', 'yards'], toBase: 0.9144 },
    { id: 'mi', label: 'Miles (mi)', aliases: ['mi', 'mile', 'miles'], toBase: 1609.344 },
  ],
  weight: [
    { id: 'mg', label: 'Milligrams (mg)', aliases: ['mg', 'milligram', 'milligrams'], toBase: 0.000001 },
    { id: 'g', label: 'Grams (g)', aliases: ['g', 'gram', 'grams'], toBase: 0.001 },
    { id: 'kg', label: 'Kilograms (kg)', aliases: ['kg', 'kilogram', 'kilograms'], toBase: 1 },
    { id: 'oz', label: 'Ounces (oz)', aliases: ['oz', 'ounce', 'ounces'], toBase: 0.028349523125 },
    { id: 'lb', label: 'Pounds (lb)', aliases: ['lb', 'lbs', 'pound', 'pounds'], toBase: 0.45359237 },
  ],
  time: [
    { id: 'ms', label: 'Milliseconds (ms)', aliases: ['ms', 'millisecond', 'milliseconds'], toBase: 0.001 },
    { id: 's', label: 'Seconds (s)', aliases: ['s', 'sec', 'second', 'seconds'], toBase: 1 },
    { id: 'min', label: 'Minutes (min)', aliases: ['min', 'minute', 'minutes'], toBase: 60 },
    { id: 'h', label: 'Hours (h)', aliases: ['h', 'hr', 'hour', 'hours'], toBase: 3600 },
    { id: 'd', label: 'Days (d)', aliases: ['d', 'day', 'days'], toBase: 86400 },
    { id: 'wk', label: 'Weeks (wk)', aliases: ['wk', 'week', 'weeks'], toBase: 604800 },
  ],
  angle: [
    { id: 'deg', label: 'Degrees (deg)', aliases: ['deg', 'degree', 'degrees'], toBase: 1 },
    { id: 'rad', label: 'Radians (rad)', aliases: ['rad', 'radian', 'radians'], toBase: 180 / Math.PI },
    { id: 'grad', label: 'Gradians (grad)', aliases: ['grad', 'gradian', 'gradians'], toBase: 0.9 },
    { id: 'turn', label: 'Turns (turn)', aliases: ['turn', 'turns', 'rev'], toBase: 360 },
  ],
  speed: [
    { id: 'm/s', label: 'Meters/sec (m/s)', aliases: ['m/s', 'mps'], toBase: 1 },
    { id: 'km/h', label: 'Kilometers/hr (km/h)', aliases: ['km/h', 'kph', 'kmh'], toBase: 1 / 3.6 },
    { id: 'mph', label: 'Miles/hr (mph)', aliases: ['mph'], toBase: 0.44704 },
    { id: 'kn', label: 'Knots (kn)', aliases: ['kn', 'kt', 'knot', 'knots'], toBase: 0.5144444444 },
  ],
};

function formatVal(n: number): string {
  if (Object.is(n, -0) || n === 0) return '0';
  if (Math.abs(n) >= 1e9 || Math.abs(n) < 1e-6) return n.toExponential(4);
  return Number(n.toPrecision(7)).toString();
}

function convertTemperature(value: number, unitAlias: string): string | null {
  const lower = unitAlias.toLowerCase();
  let celsius: number;
  if (lower === 'c' || lower === 'celsius' || lower === '°c') {
    celsius = value;
  } else if (lower === 'f' || lower === 'fahrenheit' || lower === '°f') {
    celsius = ((value - 32) * 5) / 9;
  } else if (lower === 'k' || lower === 'kelvin') {
    celsius = value - 273.15;
  } else {
    return null;
  }

  const fahrenheit = (celsius * 9) / 5 + 32;
  const kelvin = celsius + 273.15;

  return [
    `Celsius (°C):    ${formatVal(celsius)} °C`,
    `Fahrenheit (°F): ${formatVal(fahrenheit)} °F`,
    `Kelvin (K):      ${formatVal(kelvin)} K`,
  ].join('\n');
}

const unitConverterTool: TextToolDefinition = {
  id: 'unit-converter',
  name: 'Unit Converter',
  category: 'Numbers & Maths',
  description: 'Convert engineering and developer units across length, weight, temperature, time, angle, and speed.',
  keywords: ['Unit Converter (length, weight, temperature…)', 'unit converter', 'unit', 'convert', 'length', 'weight', 'temperature', 'time', 'angle', 'speed', 'km', 'mph'],
  kind: 'text',
  inputMode: 'line',
  inputPlaceholder: 'Enter a value with unit (e.g. "100 km", "25 C", "90 deg", "60 mph")...',
  outputPlaceholder: 'Converted values will appear here...',
  options: [
    {
      id: 'category',
      label: 'Category',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect from unit' },
        { value: 'length', label: 'Length' },
        { value: 'weight', label: 'Weight / Mass' },
        { value: 'temperature', label: 'Temperature' },
        { value: 'time', label: 'Time' },
        { value: 'angle', label: 'Angle' },
        { value: 'speed', label: 'Speed' },
      ],
    },
    {
      id: 'fromUnit',
      label: 'Fallback unit (if omitted)',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. km, C, deg',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '' };
      }

      const match = /^([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*(.*)$/i.exec(trimmed);
      if (!match) {
        return {
          output: '',
          error: 'Enter a number followed by a unit, e.g. "100 km" or "32 F".',
        };
      }

      const value = Number(match[1]);
      if (!Number.isFinite(value)) {
        return {
          output: '',
          error: 'Input number is not finite.',
        };
      }

      const unitStr = (match[2] || String(options.fromUnit ?? '')).trim();
      if (!unitStr) {
        return {
          output: '',
          error: 'Include a unit in the input (e.g. "100 km", "25 C", "90 deg").',
        };
      }

      const catOption = String(options.category ?? 'auto');
      const lowerUnit = unitStr.toLowerCase();

      if (catOption === 'auto' || catOption === 'temperature') {
        const tempOut = convertTemperature(value, lowerUnit);
        if (tempOut !== null) {
          return { output: tempOut, info: `${value} ${unitStr} (Temperature)` };
        }
        if (catOption === 'temperature') {
          return {
            output: '',
            error: `Unknown temperature unit "${unitStr}". Use C, F, or K.`,
          };
        }
      }

      const categoriesToSearch: Array<Exclude<UnitCategory, 'temperature'>> =
        catOption === 'auto'
          ? ['length', 'weight', 'time', 'angle', 'speed']
          : [catOption as Exclude<UnitCategory, 'temperature'>];

      for (const cat of categoriesToSearch) {
        const units = LINEAR_CATEGORIES[cat];
        if (!units) continue;
        const found = units.find((u) => u.aliases.includes(lowerUnit));
        if (found) {
          const baseValue = value * found.toBase;
          const lines = units.map((target) => {
            const converted = baseValue / target.toBase;
            return `${target.label.padEnd(22)} ${formatVal(converted)} ${target.id}`;
          });
          return {
            output: lines.join('\n'),
            info: `${value} ${found.id} (${cat})`,
          };
        }
      }

      return {
        output: '',
        error: `Unknown unit "${unitStr}". Try units like km, mi, kg, lb, C, F, h, deg, rad, mph.`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert units.',
      };
    }
  },
};

export default unitConverterTool;
