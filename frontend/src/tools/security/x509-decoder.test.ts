import { describe, expect, it } from 'vitest';
import x509DecoderTool from './x509-decoder';

function derLen(len: number): number[] {
  if (len < 128) return [len];
  const bytes: number[] = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return [0x80 | bytes.length, ...bytes];
}

function derTlv(tag: number, content: number[]): number[] {
  return [tag, ...derLen(content.length), ...content];
}

function derSeq(children: number[][]): number[] {
  return derTlv(0x30, children.flat());
}

function derSet(children: number[][]): number[] {
  return derTlv(0x31, children.flat());
}

function derOid(oidBytes: number[]): number[] {
  return derTlv(0x06, oidBytes);
}

function derUtf8(text: string): number[] {
  return derTlv(0x0c, Array.from(new TextEncoder().encode(text)));
}

function derUtcTime(utc: string): number[] {
  return derTlv(0x17, Array.from(new TextEncoder().encode(utc)));
}

function derBitString(bytes: number[]): number[] {
  return derTlv(0x03, [0x00, ...bytes]);
}

function toPem(bytes: number[], label: string): string {
  const binary = String.fromCharCode(...bytes);
  const b64 = btoa(binary);
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

describe('x509-decoder', () => {
  it('decodes a PEM X.509 v3 certificate with SANs', async () => {
    // OID 1.2.840.10045.4.3.2 (ecdsa-with-SHA256)
    const ecdsaSha256Oid = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02];
    // OID 1.2.840.10045.2.1 (ecPublicKey) & 1.2.840.10045.3.1.7 (P-256)
    const ecPubOid = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01];
    const p256Oid = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07];
    // OID 2.5.4.3 (CN)
    const cnOid = [0x55, 0x04, 0x03];
    // OID 2.5.29.17 (subjectAltName)
    const sanOid = [0x55, 0x1d, 0x11];

    const nameCn = (cn: string) => derSeq([derSet([derSeq([derOid(cnOid), derUtf8(cn)])])]);
    const sigAlg = derSeq([derOid(ecdsaSha256Oid)]);
    const spki = derSeq([
      derSeq([derOid(ecPubOid), derOid(p256Oid)]),
      derBitString([0x04, 0x01, 0x02]),
    ]);
    const sanExtValue = derTlv(
      0x04,
      derSeq([derTlv(0x82, Array.from(new TextEncoder().encode('example.com')))]),
    );
    const extensions = derTlv(0xa3, derSeq([derSeq([derOid(sanOid), sanExtValue])]));

    const tbsCert = derSeq([
      derTlv(0xa0, derTlv(0x02, [0x02])), // v3
      derTlv(0x02, [0x12, 0x34]), // serial
      sigAlg,
      nameCn('Test CA'),
      derSeq([derUtcTime('250101000000Z'), derUtcTime('260101000000Z')]),
      nameCn('example.com'),
      spki,
      extensions,
    ]);

    const certDer = derSeq([tbsCert, sigAlg, derBitString([0x00])]);
    const certPem = toPem(certDer, 'CERTIFICATE');

    const res = await x509DecoderTool.run(certPem, { format: 'json' });
    expect(res.error).toBeUndefined();

    const parsed = JSON.parse(res.output);
    expect(parsed.type).toBe('X.509 Certificate');
    expect(parsed.version).toBe('v3');
    expect(parsed.serialNumber).toBe('12:34');
    expect(parsed.issuer).toBe('CN=Test CA');
    expect(parsed.subject).toBe('CN=example.com');
    expect(parsed.validity.notBefore).toBe('2025-01-01T00:00:00Z');
    expect(parsed.subjectAltNames).toEqual(['DNS:example.com']);
  });

  it('decodes a PEM PKCS#10 CSR', async () => {
    const ecdsaSha256Oid = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02];
    const ecPubOid = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01];
    const p256Oid = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07];
    const cnOid = [0x55, 0x04, 0x03];

    const csrInfo = derSeq([
      derTlv(0x02, [0x00]), // v1
      derSeq([derSet([derSeq([derOid(cnOid), derUtf8('csr.example.com')])])]),
      derSeq([derSeq([derOid(ecPubOid), derOid(p256Oid)]), derBitString([0x04, 0x01])]),
      derTlv(0xa0, []),
    ]);

    const csrDer = derSeq([
      csrInfo,
      derSeq([derOid(ecdsaSha256Oid)]),
      derBitString([0x00]),
    ]);
    const csrPem = toPem(csrDer, 'CERTIFICATE REQUEST');

    const res = await x509DecoderTool.run(csrPem, { format: 'json' });
    expect(res.error).toBeUndefined();
    const parsed = JSON.parse(res.output);
    expect(parsed.type).toBe('PKCS#10 Certificate Signing Request (CSR)');
    expect(parsed.subject).toBe('CN=csr.example.com');
  });

  it('returns a plain-language error on invalid input', async () => {
    const res = await x509DecoderTool.run('not-valid-pem-or-der', { format: 'json' });
    expect(res.output).toBe('');
    expect(res.error).toMatch(/Failed to decode X\.509\/CSR:/);
  });
});
