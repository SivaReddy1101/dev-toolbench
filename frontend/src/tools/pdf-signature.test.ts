import forge from 'node-forge';
import { describe, expect, it } from 'vitest';
import { checkPdfSignatures, parsePdfDate } from '../utils/pdf-signature';

function makeSignedPdf(): Uint8Array {
  const keys = forge.pki.rsa.generateKeyPair(1024);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date('2025-01-01T00:00:00Z');
  cert.validity.notAfter = new Date('2030-01-01T00:00:00Z');
  const attrs = [{ name: 'commonName', value: 'Test Signer' }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());

  const PLACE = 8192;
  const head = '%PDF-1.7\n1 0 obj\n<< /Type /Sig /SubFilter /adbe.pkcs7.detached /Reason (Approval) /M (D:20260101120000Z) /ByteRange [0 BBBBBBBBBB CCCCCCCCCC DDDDDDDDDD] /Contents <';
  const tail = '> >>\nendobj\ntrailer\n%%EOF\n';
  const b = head.length - 1;
  const c = head.length + PLACE + 1;
  const total = head.length + PLACE + tail.length;
  const pad = (n: number) => String(n).padStart(10, '0');
  const head2 = head.replace('BBBBBBBBBB', pad(b)).replace('CCCCCCCCCC', pad(c)).replace('DDDDDDDDDD', pad(total - c));
  // the signed bytes are everything except the <hex> placeholder
  const covered = head2.slice(0, b) + tail.slice(1);

  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(covered);
  p7.addCertificate(cert);
  p7.addSigner({
    key: keys.privateKey,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date('2026-01-01T12:00:00Z') as unknown as string },
    ],
  });
  p7.sign({ detached: true });
  const hex = forge.util.bytesToHex(forge.asn1.toDer(p7.toAsn1()).getBytes());
  const pdf = head2 + hex.padEnd(PLACE, '0') + tail;
  expect(pdf.length).toBe(total);
  return Uint8Array.from(pdf, (ch) => ch.charCodeAt(0));
}

describe('PDF signature checker', () => {
  const pdf = makeSignedPdf();

  it('accepts an untouched signed PDF', async () => {
    const [s] = await checkPdfSignatures(pdf);
    expect(s.problems).toEqual([]);
    expect(s.digestOk).toBe(true);
    expect(s.signatureOk).toBe(true);
    expect(s.coversWholeFile).toBe(true);
    expect(s.signerName).toBe('Test Signer');
    expect(s.reason).toBe('Approval');
    expect(s.validAtSigning).toBe(true);
    expect(s.signingTime?.toISOString()).toBe('2026-01-01T12:00:00.000Z');
  });

  it('notices a changed byte', async () => {
    const bad = pdf.slice();
    const i = new TextDecoder('latin1').decode(pdf).indexOf('Approval');
    bad[i] = 'a'.charCodeAt(0);
    const [s] = await checkPdfSignatures(bad);
    expect(s.digestOk).toBe(false);
    expect(s.signatureOk).toBe(true);
  });

  it('parses PDF dates and rejects non-PDFs', async () => {
    expect(parsePdfDate("D:20240305101112+05'30'")?.toISOString()).toBe('2024-03-05T04:41:12.000Z');
    await expect(checkPdfSignatures(new Uint8Array([1, 2, 3]))).rejects.toThrow(/not a PDF/);
  });
});
