/**
 * Tests for the tools added on 2026-12-05: one real input/output pair and one bad input each.
 */
import { describe, expect, it } from 'vitest';
import { getDefaultOptions, type TextToolDefinition, type ToolOptionValues } from './types';
import morse from './encoding/morse-code';
import nato from './encoding/nato-phonetic';
import roman from './datetime/roman-numerals';
import findReplace from './text/find-replace';
import lineFilter from './text/line-filter';
import wordFreq from './text/word-frequency';
import extractor from './text/text-extractor';
import plural from './text/pluralise';
import toWords from './datetime/number-to-words';
import emiTool from './datetime/loan-emi';
import percent from './datetime/percentage-calculator';
import numFmt from './datetime/number-formatter';
import duration from './datetime/duration-converter';
import dateFormat from './datetime/date-format';
import b64hex from './encoding/base64-hex';
import puny from './encoding/punycode';
import qp from './encoding/quoted-printable';
import unicode from './encoding/unicode-inspector';
import hexdump from './encoding/hex-dump';
import regexEscape from './regex/regex-escape';
import paging from './sql/sql-pagination';
import createTable from './sql/data-to-create-table';
import cronBuilder from './devops/cron-builder';
import editorconfig from './devops/editorconfig-generator';
import toolSchema from './ai/tool-schema';
import aiRequest from './ai/ai-request-builder';
import goTags from './codegen/go-struct-tags';
import hashId from './hashes/hash-identifier';
import basicAuth from './network/basic-auth';
import headers from './network/http-headers-parser';
import colourBlind from './css/colour-blindness';
import placeholder from './images/placeholder-image';
import svgUri from './images/svg-data-uri';
import mock from './generators/mock-data';

async function run(tool: TextToolDefinition, input: string, opts: ToolOptionValues = {}) {
  return tool.run(input, { ...getDefaultOptions(tool), ...opts });
}

describe('new tools 2026-12-05', () => {
  it('morse code', async () => {
    expect((await run(morse, 'SOS')).output).toBe('... --- ...');
    expect((await run(morse, '... --- ...')).output).toBe('SOS');
    expect((await run(morse, '.-.-.-.-.-', { mode: 'decode' })).error).toBeTruthy();
  });

  it('nato phonetic', async () => {
    expect((await run(nato, 'a1', { markCase: false })).output).toBe('Alfa One');
  });

  it('roman numerals', async () => {
    expect((await run(roman, '2026\nMCMXCIX')).output).toBe('2026 = MMXXVI\nMCMXCIX = 1999');
    expect((await run(roman, 'IIII')).error).toContain('not a valid');
  });

  it('find & replace with several rules and regex groups', async () => {
    expect((await run(findReplace, 'colour centre', { rules: 'colour => color ;; centre => center' })).output).toBe('color center');
    expect((await run(findReplace, 'a@b', { rules: '(\\w)@(\\w) => $2 at $1', regex: true })).output).toBe('b at a');
    expect((await run(findReplace, 'x', { rules: '( => y', regex: true })).error).toBeTruthy();
  });

  it('line filter', async () => {
    const log = 'INFO ok\nERROR bad\nWARN hmm';
    expect((await run(lineFilter, log, { pattern: 'error|warn' })).output).toBe('ERROR bad\nWARN hmm');
    expect((await run(lineFilter, log, { pattern: 'info', action: 'remove' })).output).toBe('ERROR bad\nWARN hmm');
    expect((await run(lineFilter, log, { match: 'regex', pattern: '(' })).error).toBeTruthy();
  });

  it('word frequency', async () => {
    const r = await run(wordFreq, 'apple banana apple the', { format: 'csv' });
    expect(r.output.split('\n')[1]).toBe('"apple",2,50.0');
  });

  it('text extractor', async () => {
    const text = 'Mail a@x.com or b@y.org, see https://ex.com/p. IP 10.0.0.1 and a@x.com';
    expect((await run(extractor, text)).output).toBe('a@x.com\nb@y.org');
    expect((await run(extractor, text, { what: 'url' })).output).toBe('https://ex.com/p');
    expect((await run(extractor, text, { what: 'ipv4' })).output).toBe('10.0.0.1');
    expect((await run(extractor, 'id="7" id="9"', { what: 'between', start: 'id="', end: '"' })).output).toBe('7\n9');
    expect((await run(extractor, 'x', { what: 'custom', start: '[' })).error).toBeTruthy();
  });

  it('pluralise / singularise', async () => {
    expect((await run(plural, 'category\nperson\nbox\nUser')).output).toBe('categories\npeople\nboxes\nUsers');
    expect((await run(plural, 'categories\nchildren', { direction: 'singular' })).output).toBe('category\nchild');
  });

  it('number to words', async () => {
    expect((await run(toWords, '1234567')).output).toBe('one million two hundred and thirty-four thousand five hundred and sixty-seven');
    expect((await run(toWords, '1500000', { system: 'indian' })).output).toBe('fifteen lakh');
    expect((await run(toWords, 'abc')).error).toContain('not a number');
  });

  it('loan EMI', async () => {
    const r = await run(emiTool, '', { principal: 100000, rate: 12, years: 1, schedule: 'none' });
    expect(r.output).toContain('8,884.88');
    expect((await run(emiTool, '', { principal: 0 })).error).toBeTruthy();
  });

  it('percentage calculator', async () => {
    const r = await run(percent, '', { x: 10, y: 200 });
    expect(r.output).toContain('= 20');
    expect(r.output).toContain('= 220');
  });

  it('number formatter', async () => {
    const r = await run(numFmt, '1234567');
    expect(r.output).toContain('1,234,567');
    expect(r.output).toContain('12,34,567');
    expect((await run(numFmt, 'abc')).error).toBeTruthy();
  });

  it('duration converter', async () => {
    const r = await run(duration, '1h 30m');
    expect(r.output).toContain('01:30:00');
    expect(r.output).toContain('PT1H30M');
    expect((await run(duration, '5 parsecs')).error).toContain('Unknown unit');
  });

  it('date format', async () => {
    const r = await run(dateFormat, '2025-03-15T14:30:05Z', { pattern: "dd MMM yyyy 'at' HH:mm", utc: true });
    expect(r.output).toContain('15 Mar 2025 at 14:30');
    expect((await run(dateFormat, 'not a date')).error).toBeTruthy();
  });

  it('base64 ↔ hex', async () => {
    expect((await run(b64hex, 'SGVsbG8=')).output).toBe('48656c6c6f');
    expect((await run(b64hex, '48656c6c6f')).output).toBe('SGVsbG8=');
    expect((await run(b64hex, 'abc', { mode: 'hex-b64' })).error).toBeTruthy();
  });

  it('punycode', async () => {
    expect((await run(puny, 'münchen.de')).output).toBe('münchen.de  →  xn--mnchen-3ya.de');
    expect((await run(puny, 'xn--bcher-kva.example')).output).toBe('xn--bcher-kva.example  →  bücher.example');
  });

  it('quoted-printable', async () => {
    expect((await run(qp, 'Caf=C3=A9')).output).toBe('Café');
    expect((await run(qp, 'a=b', { mode: 'encode' })).output).toBe('a=3Db');
  });

  it('unicode inspector', async () => {
    const r = await run(unicode, 'é');
    expect(r.output).toContain('U+00E9');
    expect(r.output).toContain('C3 A9');
  });

  it('hex dump', async () => {
    expect((await run(hexdump, 'AB')).output.split('\n')[0]).toContain('41 42');
  });

  it('regex escape', async () => {
    expect((await run(regexEscape, '$9.99?')).output).toBe('\\$9\\.99\\?');
    expect((await run(regexEscape, 'a\nab', { mode: 'list' })).output).toBe('(?:ab|a)');
  });

  it('sql pagination', async () => {
    expect((await run(paging, 'SELECT * FROM t', { page: 3, size: 10 })).output).toBe('SELECT * FROM t\nORDER BY id\nLIMIT 10 OFFSET 20;');
    expect((await run(paging, 'SELECT * FROM t ORDER BY x', { dialect: 'mssql' })).output).toContain('OFFSET 0 ROWS FETCH NEXT 25 ROWS ONLY');
    expect((await run(paging, 'DELETE FROM t')).error).toBeTruthy();
  });

  it('JSON / CSV → CREATE TABLE', async () => {
    const r = await run(createTable, '[{"id":1,"userName":"a","price":2.5,"active":true},{"id":2,"userName":null,"price":3,"active":false}]');
    expect(r.output).toContain('"id" INTEGER NOT NULL');
    expect(r.output).toContain('"user_name" TEXT');
    expect(r.output).not.toContain('"user_name" TEXT NOT NULL');
    expect(r.output).toContain('"price" NUMERIC');
    expect(r.output).toContain('PRIMARY KEY ("id")');
    const csv = await run(createTable, 'id,joined\n1,2024-01-02', { dialect: 'mysql' });
    expect(csv.output).toContain('`joined` DATE');
    expect((await run(createTable, '[1,2]')).error).toBeTruthy();
  });

  it('cron builder', async () => {
    expect((await run(cronBuilder, '', { frequency: 'weekdays', hour: 9, minute: 30 })).output.split('\n')[0]).toBe('30 9 * * 1-5');
    expect((await run(cronBuilder, '', { frequency: 'weekly', days: 'Mon, Fri' })).output.split('\n')[0]).toBe('0 9 * * 1,5');
  });

  it('editorconfig', async () => {
    expect((await run(editorconfig, '')).output).toContain('indent_size = 2');
  });

  it('AI tool schema', async () => {
    const r = JSON.parse((await run(toolSchema, '{"city":"X","days":3}')).output);
    expect(r.input_schema.properties.days.type).toBe('integer');
    expect(r.input_schema.required).toEqual(['city', 'days']);
    expect((await run(toolSchema, '[1]')).error).toBeTruthy();
  });

  it('AI request builder', async () => {
    const r = await run(aiRequest, 'Hi');
    expect(r.output).toContain('https://api.anthropic.com/v1/messages');
    expect(r.output).toContain('$ANTHROPIC_API_KEY');
    expect((await run(aiRequest, 'Hi', { provider: 'openai', lang: 'json' })).output).toContain('"role": "user"');
  });

  it('go struct tags', async () => {
    const r = await run(goTags, 'type U struct {\n\tFirstName string\n\tID int `json:"uid"`\n}');
    expect(r.output).toContain('FirstName string `json:"first_name" db:"first_name"`');
    expect(r.output).toContain('`json:"uid" db:"id"`');
  });

  it('hash identifier', async () => {
    expect((await run(hashId, '5d41402abc4b2a76b9719d911017c592')).output).toContain('MD5');
    expect((await run(hashId, 'xyz')).output).toContain('Unknown');
  });

  it('basic auth', async () => {
    expect((await run(basicAuth, 'user:pass')).output).toContain('Basic dXNlcjpwYXNz');
    expect((await run(basicAuth, 'Basic dXNlcjpwYXNz')).output).toContain('Password: pass');
    expect((await run(basicAuth, 'nocolon')).error).toBeTruthy();
  });

  it('http headers parser', async () => {
    const r = await run(headers, 'HTTP/2 200\nContent-Type: text/html\nSet-Cookie: a=1\nSet-Cookie: b=2');
    const json = JSON.parse(r.output.split('\n\n#')[0]);
    expect(json['set-cookie']).toEqual(['a=1', 'b=2']);
    expect(r.output).toContain('missing strict-transport-security');
    expect((await run(headers, 'nothing here')).error).toBeTruthy();
  });

  it('colour blindness', async () => {
    expect((await run(colourBlind, '#ff0000')).output.split('\n')[1].startsWith('#ff0000')).toBe(true);
    expect((await run(colourBlind, 'red')).error).toBeTruthy();
  });

  it('placeholder image', async () => {
    expect((await run(placeholder, '', { width: 300, height: 200, format: 'svg' })).output).toContain('300 × 200');
  });

  it('svg data uri', async () => {
    expect((await run(svgUri, '<svg><path d="M0 0"/></svg>', { format: 'uri' })).output).toMatch(/^data:image\/svg\+xml,%3Csvg xmlns='http/);
    expect((await run(svgUri, '<div/>')).error).toBeTruthy();
  });

  it('mock data is repeatable and supports formats', async () => {
    const a = await run(mock, '', { fields: 'id, email', count: 3 });
    const b = await run(mock, '', { fields: 'id, email', count: 3 });
    expect(a.output).toBe(b.output);
    expect(JSON.parse(a.output)).toHaveLength(3);
    expect((await run(mock, '', { fields: 'id', count: 2, format: 'sql', table: 't' })).output).toBe('INSERT INTO t (id) VALUES\n  (1),\n  (2);');
    expect((await run(mock, '', { fields: 'x:nope' })).error).toContain('Unknown type');
  });
});
