import type { TextToolDefinition, ToolOptionValues } from '../types';

interface Asn1Node {
  tagClass: number;
  constructed: boolean;
  tagNumber: number;
  headerLength: number;
  length: number;
  valueBytes: Uint8Array;
  children: Asn1Node[];
}

const OID_NAMES: Record<string, string> = {
  // Signature & Hash algorithms
  '1.2.840.113549.1.1.1': 'RSA (rsaEncryption)',
  '1.2.840.113549.1.1.5': 'SHA-1 with RSA',
  '1.2.840.113549.1.1.10': 'RSASSA-PSS',
  '1.2.840.113549.1.1.11': 'SHA-256 with RSA',
  '1.2.840.113549.1.1.12': 'SHA-384 with RSA',
  '1.2.840.113549.1.1.13': 'SHA-512 with RSA',
  '1.2.840.10045.2.1': 'EC Public Key (id-ecPublicKey)',
  '1.2.840.10045.4.3.2': 'ECDSA with SHA-256',
  '1.2.840.10045.4.3.3': 'ECDSA with SHA-384',
  '1.2.840.10045.4.3.4': 'ECDSA with SHA-512',
  '1.3.101.110': 'X25519',
  '1.3.101.112': 'Ed25519',
  '1.3.101.113': 'Ed448',
  // EC Curves
  '1.2.840.10045.3.1.7': 'P-256 (prime256v1 / secp256r1)',
  '1.3.132.0.34': 'P-384 (secp384r1)',
  '1.3.132.0.35': 'P-521 (secp521r1)',
  // Distinguished Name attributes
  '2.5.4.3': 'CN',
  '2.5.4.4': 'SN',
  '2.5.4.5': 'serialNumber',
  '2.5.4.6': 'C',
  '2.5.4.7': 'L',
  '2.5.4.8': 'ST',
  '2.5.4.9': 'STREET',
  '2.5.4.10': 'O',
  '2.5.4.11': 'OU',
  '1.2.840.113549.1.9.1': 'emailAddress',
  '0.9.2342.19200300.100.1.25': 'DC',
  // Extensions
  '2.5.29.17': 'subjectAltName',
  '1.2.840.113549.1.9.14': 'extensionRequest',
};

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array, sep = ':'): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    parts.push(bytes[i].toString(16).padStart(2, '0'));
  }
  return parts.join(sep);
}

function decodeInputBytes(raw: string): { bytes: Uint8Array; pemType: string | null } {
  const trimmed = raw.trim();
  const pemMatch = trimmed.match(
    /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]+?)-----END \1-----/,
  );
  if (pemMatch) {
    const pemType = pemMatch[1].trim();
    const b64 = pemMatch[2].replace(/\s+/g, '');
    return { bytes: base64ToBytes(b64), pemType };
  }

  const compact = trimmed.replace(/\s+/g, '');
  if (/^[0-9a-fA-F]+$/.test(compact) && compact.length % 2 === 0 && compact.length > 16) {
    const bytes = new Uint8Array(compact.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(compact.slice(i * 2, i * 2 + 2), 16);
    }
    return { bytes, pemType: null };
  }

  return { bytes: base64ToBytes(compact), pemType: null };
}

function parseAsn1(bytes: Uint8Array, offset = 0): { node: Asn1Node; nextOffset: number } {
  if (offset >= bytes.length) {
    throw new Error('Unexpected end of ASN.1 DER data.');
  }

  const firstByte = bytes[offset];
  const tagClass = (firstByte >> 6) & 0x03;
  const constructed = (firstByte & 0x20) !== 0;
  let tagNumber = firstByte & 0x1f;
  let cursor = offset + 1;

  if (tagNumber === 0x1f) {
    tagNumber = 0;
    while (true) {
      if (cursor >= bytes.length) {
        throw new Error('Truncated ASN.1 high-tag-number.');
      }
      const b = bytes[cursor++];
      tagNumber = (tagNumber << 7) | (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
  }

  if (cursor >= bytes.length) {
    throw new Error('Truncated ASN.1 length byte.');
  }

  const lenByte = bytes[cursor++];
  let length = 0;
  if ((lenByte & 0x80) === 0) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    if (numOctets === 0 || numOctets > 4) {
      throw new Error('Unsupported ASN.1 indefinite or oversized length.');
    }
    if (cursor + numOctets > bytes.length) {
      throw new Error('Truncated ASN.1 length octets.');
    }
    for (let i = 0; i < numOctets; i++) {
      length = (length << 8) | bytes[cursor++];
    }
  }

  const headerLength = cursor - offset;
  if (cursor + length > bytes.length) {
    throw new Error('Truncated ASN.1 element body.');
  }

  const valueBytes = bytes.subarray(cursor, cursor + length);
  const children: Asn1Node[] = [];

  if (constructed) {
    let childOffset = 0;
    while (childOffset < valueBytes.length) {
      const child = parseAsn1(valueBytes, childOffset);
      children.push(child.node);
      childOffset = child.nextOffset;
    }
  }

  return {
    node: {
      tagClass,
      constructed,
      tagNumber,
      headerLength,
      length,
      valueBytes,
      children,
    },
    nextOffset: cursor + length,
  };
}

function decodeOid(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const first = Math.floor(bytes[0] / 40);
  const second = bytes[0] % 40;
  const parts: number[] = [first, second];
  let value = 0;
  for (let i = 1; i < bytes.length; i++) {
    const b = bytes[i];
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) {
      parts.push(value);
      value = 0;
    }
  }
  return parts.join('.');
}

function formatOid(oid: string): string {
  return OID_NAMES[oid] ? `${OID_NAMES[oid]} (${oid})` : oid;
}

function decodeStringNode(node: Asn1Node): string {
  return new TextDecoder('utf-8').decode(node.valueBytes);
}

function decodeTimeNode(node: Asn1Node): string {
  const raw = new TextDecoder('ascii').decode(node.valueBytes);
  // UTCTime: YYMMDDHHMMSSZ
  if (node.tagNumber === 23 && /^\d{12}Z$/.test(raw)) {
    const yy = parseInt(raw.slice(0, 2), 10);
    const yyyy = yy >= 50 ? 1900 + yy : 2000 + yy;
    return `${yyyy}-${raw.slice(2, 4)}-${raw.slice(4, 6)}T${raw.slice(6, 8)}:${raw.slice(8, 10)}:${raw.slice(10, 12)}Z`;
  }
  // GeneralizedTime: YYYYMMDDHHMMSSZ
  if (node.tagNumber === 24 && /^\d{14}Z$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}T${raw.slice(8, 10)}:${raw.slice(10, 12)}:${raw.slice(12, 14)}Z`;
  }
  return raw;
}

function decodeName(nameNode: Asn1Node): string {
  const parts: string[] = [];
  for (const rdnSet of nameNode.children) {
    for (const attrSeq of rdnSet.children) {
      if (attrSeq.children.length >= 2) {
        const oid = decodeOid(attrSeq.children[0].valueBytes);
        const label = OID_NAMES[oid] ?? oid;
        const val = decodeStringNode(attrSeq.children[1]);
        parts.push(`${label}=${val}`);
      }
    }
  }
  return parts.join(', ') || '(empty)';
}

function decodePublicKeyInfo(spkiNode: Asn1Node): { algorithm: string; keySizeBits?: number; curve?: string } {
  const algSeq = spkiNode.children[0];
  const bitString = spkiNode.children[1];
  const algOid = algSeq?.children[0] ? decodeOid(algSeq.children[0].valueBytes) : '';
  const result: { algorithm: string; keySizeBits?: number; curve?: string } = {
    algorithm: formatOid(algOid),
  };

  if (algOid === '1.2.840.10045.2.1' && algSeq.children[1]?.tagNumber === 6) {
    const curveOid = decodeOid(algSeq.children[1].valueBytes);
    result.curve = formatOid(curveOid);
  }

  if (algOid === '1.2.840.113549.1.1.1' && bitString && bitString.valueBytes.length > 1) {
    try {
      const rsaKey = parseAsn1(bitString.valueBytes.subarray(1)).node;
      const modulus = rsaKey.children[0]?.valueBytes;
      if (modulus) {
        const effectiveBytes = modulus[0] === 0 ? modulus.length - 1 : modulus.length;
        result.keySizeBits = effectiveBytes * 8;
      }
    } catch {
      // Ignore inner RSA parse failure
    }
  }

  return result;
}

function decodeSanExtension(extnBytes: Uint8Array): string[] {
  const seq = parseAsn1(extnBytes).node;
  const sans: string[] = [];
  for (const entry of seq.children) {
    if (entry.tagClass !== 2) continue;
    if (entry.tagNumber === 2) {
      sans.push(`DNS:${new TextDecoder('ascii').decode(entry.valueBytes)}`);
    } else if (entry.tagNumber === 1) {
      sans.push(`email:${new TextDecoder('ascii').decode(entry.valueBytes)}`);
    } else if (entry.tagNumber === 6) {
      sans.push(`URI:${new TextDecoder('ascii').decode(entry.valueBytes)}`);
    } else if (entry.tagNumber === 7) {
      if (entry.valueBytes.length === 4) {
        sans.push(`IP:${Array.from(entry.valueBytes).join('.')}`);
      } else if (entry.valueBytes.length === 16) {
        const groups: string[] = [];
        for (let i = 0; i < 16; i += 2) {
          groups.push(((entry.valueBytes[i] << 8) | entry.valueBytes[i + 1]).toString(16));
        }
        sans.push(`IP:${groups.join(':')}`);
      }
    }
  }
  return sans;
}

function extractSansFromExtensions(extSeq: Asn1Node): string[] {
  for (const ext of extSeq.children) {
    const oidNode = ext.children[0];
    if (!oidNode || oidNode.tagNumber !== 6) continue;
    const oid = decodeOid(oidNode.valueBytes);
    if (oid === '2.5.29.17') {
      const octetNode = ext.children[ext.children.length - 1];
      if (octetNode && octetNode.tagNumber === 4) {
        return decodeSanExtension(octetNode.valueBytes);
      }
    }
  }
  return [];
}

function decodeCertificate(root: Asn1Node): Record<string, unknown> {
  const tbs = root.children[0];
  const sigAlgNode = root.children[1];
  if (!tbs || tbs.tagNumber !== 16) {
    throw new Error('Invalid X.509 certificate structure.');
  }

  let idx = 0;
  let version = 1;
  if (tbs.children[0]?.tagClass === 2 && tbs.children[0]?.tagNumber === 0) {
    const verInt = tbs.children[0].children[0]?.valueBytes[0] ?? 0;
    version = verInt + 1;
    idx++;
  }

  const serialNode = tbs.children[idx++];
  const tbsSigAlg = tbs.children[idx++];
  const issuerNode = tbs.children[idx++];
  const validityNode = tbs.children[idx++];
  const subjectNode = tbs.children[idx++];
  const spkiNode = tbs.children[idx++];

  let sans: string[] = [];
  for (let i = idx; i < tbs.children.length; i++) {
    const child = tbs.children[i];
    if (child.tagClass === 2 && child.tagNumber === 3 && child.children[0]) {
      sans = extractSansFromExtensions(child.children[0]);
    }
  }

  const sigOidNode = (sigAlgNode ?? tbsSigAlg)?.children[0];
  const sigAlg = sigOidNode ? formatOid(decodeOid(sigOidNode.valueBytes)) : 'Unknown';

  const notBefore = validityNode?.children[0]
    ? decodeTimeNode(validityNode.children[0])
    : 'Unknown';
  const notAfter = validityNode?.children[1]
    ? decodeTimeNode(validityNode.children[1])
    : 'Unknown';

  return {
    type: 'X.509 Certificate',
    version: `v${version}`,
    serialNumber: serialNode ? bytesToHex(serialNode.valueBytes) : 'Unknown',
    signatureAlgorithm: sigAlg,
    issuer: issuerNode ? decodeName(issuerNode) : 'Unknown',
    subject: subjectNode ? decodeName(subjectNode) : 'Unknown',
    validity: {
      notBefore,
      notAfter,
    },
    publicKey: spkiNode ? decodePublicKeyInfo(spkiNode) : 'Unknown',
    subjectAltNames: sans,
  };
}

function decodeCsr(root: Asn1Node): Record<string, unknown> {
  const info = root.children[0];
  const sigAlgNode = root.children[1];
  if (!info || info.tagNumber !== 16) {
    throw new Error('Invalid PKCS#10 CSR structure.');
  }

  const versionInt = info.children[0]?.valueBytes[0] ?? 0;
  const subjectNode = info.children[1];
  const spkiNode = info.children[2];

  let sans: string[] = [];
  const attrsNode = info.children[3];
  if (attrsNode && attrsNode.tagClass === 2 && attrsNode.tagNumber === 0) {
    for (const attr of attrsNode.children) {
      const oid = attr.children[0] ? decodeOid(attr.children[0].valueBytes) : '';
      if (oid === '1.2.840.113549.1.9.14') {
        const valSet = attr.children[1];
        const extSeq = valSet?.children[0];
        if (extSeq) {
          sans = extractSansFromExtensions(extSeq);
        }
      }
    }
  }

  const sigOidNode = sigAlgNode?.children[0];
  const sigAlg = sigOidNode ? formatOid(decodeOid(sigOidNode.valueBytes)) : 'Unknown';

  return {
    type: 'PKCS#10 Certificate Signing Request (CSR)',
    version: `v${versionInt + 1}`,
    signatureAlgorithm: sigAlg,
    subject: subjectNode ? decodeName(subjectNode) : 'Unknown',
    publicKey: spkiNode ? decodePublicKeyInfo(spkiNode) : 'Unknown',
    subjectAltNames: sans,
  };
}

const x509DecoderTool: TextToolDefinition = {
  id: 'x509-decoder',
  name: 'SSL Certificate & CSR Decoder',
  category: 'Encryption & Keys',
  description:
    'Decode PEM or DER-encoded X.509 certificates and PKCS#10 CSRs (subject, issuer, serial, validity, public key, SANs).',
  keywords: ['Read an SSL Certificate / CSR', 'x.509 certificate & csr decoder', 'x509', 'certificate', 'csr', 'pem', 'der', 'asn1', 'ssl', 'tls', 'san'],
  kind: 'text',
  inputLabel: 'PEM / Base64 / Hex DER',
  outputLabel: 'Decoded Certificate / CSR',
  inputPlaceholder: 'Paste -----BEGIN CERTIFICATE----- or -----BEGIN CERTIFICATE REQUEST----- PEM...',
  outputPlaceholder: 'Decoded X.509 fields will appear here...',
  allowSwap: false,
  options: [
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'json',
      choices: [
        { value: 'json', label: 'JSON' },
        { value: 'text', label: 'Readable Summary' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const { bytes, pemType } = decodeInputBytes(trimmed);
      const { node: root } = parseAsn1(bytes, 0);

      if (root.tagClass !== 0 || root.tagNumber !== 16 || root.children.length < 3) {
        return {
          output: '',
          error: 'Input is not a valid ASN.1 DER X.509 Certificate or PKCS#10 CSR.',
        };
      }

      const isCsrByPem = pemType?.includes('CERTIFICATE REQUEST') ?? false;
      const firstInner = root.children[0];
      // In a Certificate, tbsCertificate.children[0] is [0] version or serial INTEGER, and children[4] is validity SEQUENCE.
      // In a CSR, certificationRequestInfo.children[0] is version INTEGER, children[1] is subject Name, children[2] is SPKI.
      const looksLikeCert =
        !isCsrByPem &&
        firstInner.children.length >= 6 &&
        (firstInner.children[0]?.tagClass === 2 || firstInner.children[1]?.tagNumber === 16);

      const decoded = looksLikeCert ? decodeCertificate(root) : decodeCsr(root);

      const output =
        options.format === 'text'
          ? Object.entries(decoded)
              .map(([k, v]) =>
                typeof v === 'object' && v !== null
                  ? `${k}: ${JSON.stringify(v)}`
                  : `${k}: ${String(v)}`,
              )
              .join('\n')
          : JSON.stringify(decoded, null, 2);

      return {
        output,
        info: String(decoded.type),
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unable to decode ASN.1 DER data.';
      return {
        output: '',
        error: `Failed to decode X.509/CSR: ${detail}`,
      };
    }
  },
};

export default x509DecoderTool;
