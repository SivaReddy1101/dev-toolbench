import { describe, expect, it } from 'vitest';
import { formats, nearestName, parseColour, toHex } from './colour-convert';

const v = (input: string, label: string) => formats(parseColour(input)!).find((f) => f.label === label)?.value;

describe('colour converter', () => {
  it('reads every common way of writing a colour', () => {
    const blue = { r: 59, g: 130, b: 246, a: 1 };
    expect(parseColour('#3b82f6')).toEqual(blue);
    expect(parseColour('3B82F6')).toEqual(blue);
    expect(parseColour('rgb(59, 130, 246)')).toEqual(blue);
    expect(parseColour('rgb(59 130 246)')).toEqual(blue);
    expect(parseColour('59, 130, 246')).toEqual(blue);
    expect(parseColour('#3b82f680')?.a).toBeCloseTo(0.5, 1);
    expect(parseColour('rgba(59, 130, 246, 0.5)')?.a).toBe(0.5);
    expect(parseColour('rgb(59 130 246 / 25%)')?.a).toBe(0.25);
    expect(parseColour('#f00')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColour('rebeccapurple')).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(parseColour('0x803B82F6')?.a).toBeCloseTo(0.5, 1);
    expect(toHex(parseColour('hsl(217, 91%, 60%)')!)).toBe('#3c83f6');
    expect(toHex(parseColour('hsla(0, 100%, 50%, .3)')!)).toBe('#ff0000');
    expect(toHex(parseColour('hsv(0, 100%, 100%)')!)).toBe('#ff0000');
    expect(toHex(parseColour('hwb(120 0% 0%)')!)).toBe('#00ff00');
    expect(toHex(parseColour('cmyk(0%, 100%, 100%, 0%)')!)).toBe('#ff0000');
    expect(parseColour('not a colour')).toBeNull();
    expect(parseColour('rgb(1,2)')).toBeNull();
  });

  it('writes all formats, keeping transparency', () => {
    expect(v('#3b82f6', 'RGB')).toBe('rgb(59, 130, 246)');
    expect(v('rgba(59,130,246,0.5)', 'RGBA')).toBe('rgba(59, 130, 246, 0.5)');
    expect(v('rgba(59,130,246,0.5)', 'HEX with alpha')).toBe('#3b82f680');
    expect(v('#3b82f6', 'HSL')).toBe('hsl(217, 91%, 60%)');
    expect(v('#ff0000', 'HSV / HSB')).toBe('hsv(0, 100%, 100%)');
    expect(v('#ff0000', 'CMYK')).toBe('cmyk(0%, 100%, 100%, 0%)');
    expect(v('#3b82f6', 'Android / Flutter')).toBe('0xFF3B82F6');
    expect(v('#3b82f6', '.NET')).toBe('Color.FromArgb(255, 59, 130, 246)');
    expect(v('#ffffff', 'Decimal')).toBe('16777215');
    expect(v('red', 'CSS name')).toBe('red');
  });

  it('finds the nearest colour name', () => {
    expect(nearestName(parseColour('#fe0101')!)).toEqual({ name: 'red', exact: false });
    expect(nearestName(parseColour('#6495ed')!).exact).toBe(true);
  });
});
