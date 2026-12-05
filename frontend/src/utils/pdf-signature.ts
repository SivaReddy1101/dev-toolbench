/**
 * Check digital signatures inside a PDF: find each /ByteRange, hash the signed bytes, compare with the
 * PKCS#7 / CMS messageDigest, and verify the signer's signature with WebCrypto (RSA, RSA-PSS, ECDSA).
 * Trust (is the signer's certificate issued by a trusted authority?) is NOT checked here.
 */
import type * as Forge from 'node-forge';
import { loadForge } from './rsa';

type Asn1 = Forge.asn1.Asn1;

export interface CertInfo {
  subject: string;
  issuer: string;
  serial: string;
  notBefore: Date;
  notAfter: Date;
  keyType: string;
  selfSigned: boolean;
}

export interface PdfSignature {
  index: number;
  fieldName: string;
  signerName: string;
  reason: string;
  location: string;
  subFilter: string;
  pdfDate: string;
  byteRange: [number, number, number, number];
  coversWholeFile: boolean;
  bytesAfter: number;
  digestAlgorithm: string;
  digestOk: boolean | null;
  signatureOk: boolean | null;
  signingTime: Date | null;
  hasTimestamp: boolean;
  certs: CertInfo[];
  signer: CertInfo | null;
  validAtSigning: boolean | null;
  problems: string[];
}

const OIDS: Record<string, string> = {
  '2.5.4.3': 'CN', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.5': 'serialNumber',
  '1.2.840.113549.1.9.1': 'E', '2.5.4.97': 'organizationIdentifier', '2.5.4.4': 'SN', '2.5.4.42': 'GN',
};
const DIGESTS: Record<string, string> = {
  '1.3.14.3.2.26': 'SHA-1', '2.16.840.1.101.3.4.2.1': 'SHA-256', '2.16.840.1.101.3.4.2.2': 'SHA-384', '2.16.840.1.101.3.4.2.3': 'SHA-512',
  '1.2.840.113549.1.1.5': 'SHA-1', '1.2.840.113549.1.1.11': 'SHA-256', '1.2.840.113549.1.1.12': 'SHA-384', '1.2.840.113549.1.1.13': 'SHA-512',
};
const CURVES: Record<string, [string, number]> = { '1.2.840.10045.3.1.7': ['P-256', 32], '1.3.132.0.34': ['P-384', 48], '1.3.132.0.35': ['P-521', 66] };

const latin1 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return s;
};
const toBytes = (bin: string) => Uint8Array.from(bin, (c) => c.charCodeAt(0));
const hexOf = (bin: string) => [...bin].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');

function pdfString(dict: string, key: string): string {
  const lit = dict.match(new RegExp(`/${key}\\s*\\(((?:\\\\.|[^\\\\)])*)\\)`));
  if (lit) {
    const raw = lit[1].replace(/\\([nrtbf()\\]|\d{1,3})/g, (_, e: string) => (/^\d/.test(e) ? String.fromCharCode(parseInt(e, 8)) : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[e] ?? e));
    if (raw.startsWith('þÿ')) {
      let out = '';
      for (let i = 2; i + 1 < raw.length; i += 2) out += String.fromCharCode((raw.charCodeAt(i) << 8) | raw.charCodeAt(i + 1));
      return out;
    }
    try {
      return decodeURIComponent(escape(raw));
    } catch {
      return raw;
    }
  }
  const hex = dict.match(new RegExp(`/${key}\\s*<([0-9a-fA-F\\s]*)>`));
  if (hex) {
    const h = hex[1].replace(/\s/g, '');
    if (/^feff/i.test(h)) {
      let out = '';
      for (let i = 4; i + 3 < h.length; i += 4) out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
      return out;
    }
    return h.match(/../g)?.map((b) => String.fromCharCode(parseInt(b, 16))).join('') ?? '';
  }
  return '';
}

function nameOf(forge: typeof Forge, name: Asn1): string {
  const parts: string[] = [];
  for (const rdn of name.value as Asn1[]) {
    for (const atv of rdn.value as Asn1[]) {
      const [oid, val] = atv.value as Asn1[];
      const key = OIDS[forge.asn1.derToOid(oid.value as string)] ?? forge.asn1.derToOid(oid.value as string);
      let v = val.value as string;
      if (val.type === forge.asn1.Type.BMPSTRING) {
        let out = '';
        for (let i = 0; i + 1 < v.length; i += 2) out += String.fromCharCode((v.charCodeAt(i) << 8) | v.charCodeAt(i + 1));
        v = out;
      } else if (val.type === forge.asn1.Type.UTF8) {
        try {
          v = forge.util.decodeUtf8(v);
        } catch {
          // keep raw
        }
      }
      parts.push(`${key}=${v}`);
    }
  }
  return parts.join(', ');
}

const cn = (dn: string) => dn.match(/(?:^|, )CN=([^,]+)/)?.[1] ?? dn;

function asnTime(forge: typeof Forge, t: Asn1): Date {
  return t.type === forge.asn1.Type.UTCTIME ? forge.asn1.utcTimeToDate(t.value as string) : forge.asn1.generalizedTimeToDate(t.value as string);
}

interface RawCert {
  info: CertInfo;
  issuerDer: string;
  serialHex: string;
  spkiDer: string;
  keyOid: string;
  curveOid: string;
}

function readCert(forge: typeof Forge, cert: Asn1): RawCert {
  const tbs = (cert.value as Asn1[])[0].value as Asn1[];
  let i = 0;
  if (tbs[0].tagClass === forge.asn1.Class.CONTEXT_SPECIFIC) i = 1;
  const serial = tbs[i];
  const issuer = tbs[i + 2];
  const validity = tbs[i + 3].value as Asn1[];
  const subject = tbs[i + 4];
  const spki = tbs[i + 5];
  const alg = ((spki.value as Asn1[])[0].value as Asn1[]);
  const keyOid = forge.asn1.derToOid(alg[0].value as string);
  const curveOid = alg[1] && alg[1].type === forge.asn1.Type.OID ? forge.asn1.derToOid(alg[1].value as string) : '';
  const subj = nameOf(forge, subject);
  const iss = nameOf(forge, issuer);
  const keyType = keyOid === '1.2.840.10045.2.1' ? `ECDSA ${CURVES[curveOid]?.[0] ?? curveOid}` : keyOid.startsWith('1.2.840.113549.1.1') ? 'RSA' : keyOid;
  return {
    info: { subject: subj, issuer: iss, serial: hexOf(serial.value as string), notBefore: asnTime(forge, validity[0]), notAfter: asnTime(forge, validity[1]), keyType, selfSigned: subj === iss },
    issuerDer: forge.asn1.toDer(issuer).getBytes(),
    serialHex: hexOf(serial.value as string),
    spkiDer: forge.asn1.toDer(spki).getBytes(),
    keyOid,
    curveOid,
  };
}

/** DER ECDSA signature (SEQUENCE of two INTEGERs) → raw r||s for WebCrypto. */
function ecdsaRaw(forge: typeof Forge, der: string, size: number): Uint8Array {
  const seq = forge.asn1.fromDer(der);
  const out = new Uint8Array(size * 2);
  (seq.value as Asn1[]).forEach((n, k) => {
    const b = toBytes(n.value as string);
    const trimmed = b.subarray(Math.max(0, b.length - size));
    out.set(trimmed, k * size + (size - trimmed.length));
  });
  return out;
}

async function verifySig(raw: RawCert, sigAlgOid: string, hash: string, data: Uint8Array, sigBin: string, forge: typeof Forge): Promise<boolean> {
  const subtle = globalThis.crypto.subtle;
  const spki = toBytes(raw.spkiDer);
  if (raw.keyOid === '1.2.840.10045.2.1') {
    const [curve, size] = CURVES[raw.curveOid] ?? [];
    if (!curve) throw new Error(`curve ${raw.curveOid} not supported`);
    const key = await subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: curve }, false, ['verify']);
    return subtle.verify({ name: 'ECDSA', hash }, key, ecdsaRaw(forge, sigBin, size), data);
  }
  if (sigAlgOid === '1.2.840.113549.1.1.10') {
    const key = await subtle.importKey('spki', spki, { name: 'RSA-PSS', hash }, false, ['verify']);
    const saltLength = { 'SHA-1': 20, 'SHA-256': 32, 'SHA-384': 48, 'SHA-512': 64 }[hash] ?? 32;
    return subtle.verify({ name: 'RSA-PSS', saltLength }, key, toBytes(sigBin), data);
  }
  // rsaEncryption keys can sit in a cert with a PSS / plain OID; import as plain RSA
  const key = await subtle.importKey('spki', spki, { name: 'RSASSA-PKCS1-v1_5', hash }, false, ['verify']);
  return subtle.verify('RSASSA-PKCS1-v1_5', key, toBytes(sigBin), data);
}

export async function checkPdfSignatures(pdf: Uint8Array): Promise<PdfSignature[]> {
  const forge = await loadForge();
  const text = latin1(pdf);
  if (!text.startsWith('%PDF')) throw new Error('This is not a PDF file (it does not start with %PDF).');
  const out: PdfSignature[] = [];
  const re = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const br = [m[1], m[2], m[3], m[4]].map(Number) as [number, number, number, number];
    const [a, b, c, d] = br;
    const problems: string[] = [];
    const objStart = Math.max(text.lastIndexOf(' obj', m.index), 0);
    let objEnd = text.indexOf('endobj', Math.max(c, m.index));
    if (objEnd < 0) objEnd = Math.min(text.length, m.index + 4000);
    const dict = text.slice(objStart, Math.min(a + b, objEnd)) + text.slice(Math.max(c, objStart), objEnd);
    if (out.some((s) => s.byteRange.join() === br.join())) continue;

    const sig: PdfSignature = {
      index: out.length + 1,
      fieldName: '',
      signerName: pdfString(dict, 'Name'),
      reason: pdfString(dict, 'Reason'),
      location: pdfString(dict, 'Location'),
      subFilter: dict.match(/\/SubFilter\s*\/([\w.]+)/)?.[1] ?? '',
      pdfDate: pdfString(dict, 'M'),
      byteRange: br,
      coversWholeFile: c + d === pdf.length,
      bytesAfter: pdf.length - (c + d),
      digestAlgorithm: '',
      digestOk: null,
      signatureOk: null,
      signingTime: null,
      hasTimestamp: false,
      certs: [],
      signer: null,
      validAtSigning: null,
      problems,
    };
    // find the field name: a /T (...) in the widget that points at this signature is hard to resolve; take the nearest one before
    const tMatch = text.slice(Math.max(0, objStart - 3000), objStart).match(/\/T\s*\(([^)]*)\)(?![\s\S]*\/T\s*\()/);
    if (tMatch) sig.fieldName = tMatch[1];
    out.push(sig);

    if (a !== 0 || c + d > pdf.length || a + b > c) {
      problems.push('The byte range is malformed, so the signature cannot be checked.');
      continue;
    }
    const hex = text.slice(a + b, c).replace(/[<>\s]/g, '');
    if (!/^[0-9a-fA-F]*$/.test(hex)) {
      problems.push('The /Contents value is not hex.');
      continue;
    }
    if (sig.subFilter === 'adbe.x509.rsa_sha1') {
      problems.push('Old adbe.x509.rsa_sha1 signatures are not supported by this checker.');
      continue;
    }
    try {
      const der = forge.util.hexToBytes(hex.replace(/(00)+$/, '') || '00');
      const content = forge.asn1.fromDer(der, { strict: false, parseAllBytes: false } as unknown as boolean);
      const signedData = (((content.value as Asn1[])[1].value as Asn1[])[0].value as Asn1[]);
      let k = 3;
      const raws: RawCert[] = [];
      if (signedData[k] && signedData[k].tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && signedData[k].type === 0) {
        for (const ce of signedData[k].value as Asn1[]) {
          try {
            raws.push(readCert(forge, ce));
          } catch {
            // not an X.509 certificate (e.g. attribute certificate)
          }
        }
        k++;
      }
      if (signedData[k] && signedData[k].tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && signedData[k].type === 1) k++;
      sig.certs = raws.map((r) => r.info);
      const signerInfos = signedData[k].value as Asn1[];
      const si = signerInfos[0].value as Asn1[];
      if (signerInfos.length > 1) problems.push(`This signature has ${signerInfos.length} signers; only the first is checked.`);
      const sid = si[1];
      let raw: RawCert | undefined;
      if (sid.type === forge.asn1.Type.SEQUENCE) {
        const [iss, ser] = sid.value as Asn1[];
        const issDer = forge.asn1.toDer(iss).getBytes();
        raw = raws.find((r) => r.issuerDer === issDer && r.serialHex === hexOf(ser.value as string));
      } else {
        raw = raws[0];
      }
      raw ??= raws[0];
      sig.signer = raw?.info ?? null;

      const digOid = forge.asn1.derToOid(((si[2].value as Asn1[])[0].value as string));
      const hash = DIGESTS[digOid];
      sig.digestAlgorithm = hash ?? digOid;
      let idx = 3;
      let signedAttrs: Asn1 | null = null;
      if (si[idx].tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && si[idx].type === 0) {
        signedAttrs = si[idx];
        idx++;
      }
      const sigAlgOid = forge.asn1.derToOid(((si[idx].value as Asn1[])[0].value as string));
      const sigBin = si[idx + 1].value as string;
      const unsigned = si[idx + 2];
      if (unsigned) {
        for (const attr of unsigned.value as Asn1[]) {
          if (forge.asn1.derToOid((attr.value as Asn1[])[0].value as string) === '1.2.840.113549.1.9.16.2.14') sig.hasTimestamp = true;
        }
      }
      if (!hash) {
        problems.push(`Digest algorithm ${digOid} is not supported.`);
        continue;
      }
      const signed = new Uint8Array(b + d);
      signed.set(pdf.subarray(a, a + b), 0);
      signed.set(pdf.subarray(c, c + d), b);
      const docDigest = hexOf(latin1(new Uint8Array(await globalThis.crypto.subtle.digest(hash, signed))));

      let toVerify: Uint8Array = signed;
      if (signedAttrs) {
        for (const attr of signedAttrs.value as Asn1[]) {
          const [oid, set] = attr.value as Asn1[];
          const id = forge.asn1.derToOid(oid.value as string);
          const v = (set.value as Asn1[])[0];
          if (id === '1.2.840.113549.1.9.4') sig.digestOk = hexOf(v.value as string) === docDigest;
          if (id === '1.2.840.113549.1.9.5') sig.signingTime = asnTime(forge, v);
        }
        if (sig.digestOk === null) problems.push('The signature has no messageDigest attribute.');
        const asSet = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SET, true, signedAttrs.value as Asn1[]);
        toVerify = toBytes(forge.asn1.toDer(asSet).getBytes());
      }
      if (!raw) {
        problems.push('The signer’s certificate is not included, so the signature cannot be verified.');
      } else {
        try {
          sig.signatureOk = await verifySig(raw, sigAlgOid, hash, toVerify, sigBin, forge);
          if (!signedAttrs) sig.digestOk = sig.signatureOk;
        } catch (e) {
          problems.push(`Could not verify the signature: ${e instanceof Error ? e.message : e}`);
        }
      }
      const when = sig.signingTime ?? (sig.pdfDate ? parsePdfDate(sig.pdfDate) : null);
      if (sig.signer && when) sig.validAtSigning = when >= sig.signer.notBefore && when <= sig.signer.notAfter;
      if (sig.signer && !sig.signerName) sig.signerName = cn(sig.signer.subject);
    } catch (e) {
      problems.push(`Could not read the signature data: ${e instanceof Error ? e.message : e}`);
    }
  }
  return out;
}

export function parsePdfDate(s: string): Date | null {
  const m = s.match(/^D?:?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?(Z|[+-]\d{2}'?\d{2}'?)?/);
  if (!m) return null;
  const [, y, mo = '01', d = '01', h = '00', mi = '00', se = '00', tz] = m;
  let iso = `${y}-${mo}-${d}T${h}:${mi}:${se}`;
  if (!tz || tz === 'Z') iso += 'Z';
  else iso += `${tz.slice(0, 3)}:${tz.replace(/'/g, '').slice(3, 5) || '00'}`;
  const dt = new Date(iso);
  return Number.isNaN(dt.getTime()) ? null : dt;
}
