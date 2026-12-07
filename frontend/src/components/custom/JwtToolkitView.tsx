import { useEffect, useState } from 'react';
import {
  calculateJwkThumbprint,
  importJWK,
  jwtVerify,
  SignJWT,
  type JWK,
  type JWTPayload,
} from 'jose';

type TabMode = 'sign' | 'verify' | 'jwks';
type HmacAlg = 'HS256' | 'HS384' | 'HS512';
type VerifyKeyMode = 'secret' | 'jwk';

interface InspectedJwk {
  index: number;
  kid?: string;
  kty: string;
  alg?: string;
  use?: string;
  crv?: string;
  keyOps?: string[];
  thumbprint?: string;
  thumbprintError?: string;
  raw: JWK;
}

const DEFAULT_PAYLOAD = JSON.stringify(
  {
    sub: '1234567890',
    name: 'Jane Doe',
    role: 'admin',
  },
  null,
  2,
);

const SAMPLE_JWKS = JSON.stringify(
  {
    keys: [
      {
        kty: 'EC',
        crv: 'P-256',
        x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4',
        y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM',
        use: 'sig',
        alg: 'ES256',
        kid: 'sample-ec-key-1',
      },
      {
        kty: 'oct',
        k: 'GawgguFyGrWKav7AX4VKUg',
        use: 'sig',
        alg: 'HS256',
        kid: 'sample-hmac-key-1',
      },
    ],
  },
  null,
  2,
);

function generateRandomSecretHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function formatClaimTimestamp(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  try {
    return new Date(value * 1000).toISOString();
  } catch {
    return null;
  }
}

export default function JwtToolkitView() {
  const [tab, setTab] = useState<TabMode>('sign');

  // Sign state
  const [alg, setAlg] = useState<HmacAlg>('HS256');
  const [signSecret, setSignSecret] = useState('dev-toolbench-super-secret-key-2026');
  const [expiration, setExpiration] = useState('1h');
  const [includeIat, setIncludeIat] = useState(true);
  const [payloadText, setPayloadText] = useState(DEFAULT_PAYLOAD);
  const [signedToken, setSignedToken] = useState('');
  const [signError, setSignError] = useState<string | undefined>(undefined);
  const [copiedSigned, setCopiedSigned] = useState(false);

  // Verify state
  const [verifyToken, setVerifyToken] = useState('');
  const [verifyKeyMode, setVerifyKeyMode] = useState<VerifyKeyMode>('secret');
  const [verifySecret, setVerifySecret] = useState('dev-toolbench-super-secret-key-2026');
  const [verifyJwkText, setVerifyJwkText] = useState('');
  const [expectedIssuer, setExpectedIssuer] = useState('');
  const [expectedAudience, setExpectedAudience] = useState('');
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    header?: Record<string, unknown>;
    payload?: JWTPayload;
    error?: string;
  } | null>(null);

  // JWKS state
  const [jwksText, setJwksText] = useState(SAMPLE_JWKS);
  const [jwksKeys, setJwksKeys] = useState<InspectedJwk[]>([]);
  const [jwksError, setJwksError] = useState<string | undefined>(undefined);

  const handleSign = async () => {
    setSignError(undefined);
    setCopiedSigned(false);

    if (!signSecret) {
      setSignError('Please enter an HMAC secret.');
      setSignedToken('');
      return;
    }

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(payloadText);
    } catch (err) {
      setSignError(
        `Invalid payload JSON: ${err instanceof Error ? err.message : 'Syntax error.'}`,
      );
      setSignedToken('');
      return;
    }

    if (
      parsedPayload === null ||
      typeof parsedPayload !== 'object' ||
      Array.isArray(parsedPayload)
    ) {
      setSignError('JWT payload must be a JSON object.');
      setSignedToken('');
      return;
    }

    try {
      const secretBytes = new TextEncoder().encode(signSecret);
      let builder = new SignJWT(parsedPayload as JWTPayload).setProtectedHeader({
        alg,
        typ: 'JWT',
      });

      if (includeIat) {
        builder = builder.setIssuedAt();
      }
      if (expiration !== 'none') {
        builder = builder.setExpirationTime(expiration);
      }

      const jwt = await builder.sign(secretBytes);
      setSignedToken(jwt);
    } catch (err) {
      setSignError(err instanceof Error ? err.message : 'Failed to sign JWT.');
      setSignedToken('');
    }
  };

  const handleVerify = async () => {
    setVerifyResult(null);
    const token = verifyToken.trim();
    if (!token) {
      setVerifyResult({ valid: false, error: 'Please paste a JWT to verify.' });
      return;
    }

    try {
      let key: Uint8Array | CryptoKey;
      if (verifyKeyMode === 'secret') {
        if (!verifySecret) {
          setVerifyResult({ valid: false, error: 'Please enter an HMAC secret.' });
          return;
        }
        key = new TextEncoder().encode(verifySecret);
      } else {
        if (!verifyJwkText.trim()) {
          setVerifyResult({ valid: false, error: 'Please paste a JWK JSON object.' });
          return;
        }
        const jwk = JSON.parse(verifyJwkText) as JWK;
        const imported = await importJWK(jwk);
        if (imported instanceof Uint8Array || imported instanceof CryptoKey) {
          key = imported;
        } else {
          setVerifyResult({ valid: false, error: 'Unsupported key object returned by importJWK.' });
          return;
        }
      }

      const options: { issuer?: string; audience?: string } = {};
      if (expectedIssuer.trim()) options.issuer = expectedIssuer.trim();
      if (expectedAudience.trim()) options.audience = expectedAudience.trim();

      const { payload, protectedHeader } = await jwtVerify(token, key, options);
      setVerifyResult({
        valid: true,
        header: protectedHeader as Record<string, unknown>,
        payload,
      });
    } catch (err) {
      setVerifyResult({
        valid: false,
        error: err instanceof Error ? err.message : 'JWT verification failed.',
      });
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function inspectJwks() {
      const trimmed = jwksText.trim();
      if (!trimmed) {
        setJwksKeys([]);
        setJwksError(undefined);
        return;
      }

      try {
        const parsed = JSON.parse(trimmed) as { keys?: unknown } | JWK;
        let rawKeys: JWK[];

        if (parsed && typeof parsed === 'object' && 'keys' in parsed) {
          if (!Array.isArray(parsed.keys)) {
            setJwksError('JWKS "keys" property must be an array.');
            setJwksKeys([]);
            return;
          }
          rawKeys = parsed.keys as JWK[];
        } else if (parsed && typeof parsed === 'object' && 'kty' in parsed) {
          rawKeys = [parsed as JWK];
        } else {
          setJwksError('Expected a JWKS object with a "keys" array or a single JWK with "kty".');
          setJwksKeys([]);
          return;
        }

        const inspected = await Promise.all(
          rawKeys.map(async (k, index): Promise<InspectedJwk> => {
            let thumbprint: string | undefined;
            let thumbprintError: string | undefined;
            try {
              thumbprint = await calculateJwkThumbprint(k);
            } catch (err) {
              thumbprintError =
                err instanceof Error ? err.message : 'Could not compute thumbprint.';
            }
            return {
              index,
              kid: typeof k.kid === 'string' ? k.kid : undefined,
              kty: typeof k.kty === 'string' ? k.kty : 'unknown',
              alg: typeof k.alg === 'string' ? k.alg : undefined,
              use: typeof k.use === 'string' ? k.use : undefined,
              crv: typeof k.crv === 'string' ? k.crv : undefined,
              keyOps: Array.isArray(k.key_ops) ? k.key_ops.map(String) : undefined,
              thumbprint,
              thumbprintError,
              raw: k,
            };
          }),
        );

        if (!cancelled) {
          setJwksKeys(inspected);
          setJwksError(undefined);
        }
      } catch (err) {
        if (!cancelled) {
          setJwksKeys([]);
          setJwksError(
            `Invalid JWKS JSON: ${err instanceof Error ? err.message : 'Syntax error.'}`,
          );
        }
      }
    }

    void inspectJwks();
    return () => {
      cancelled = true;
    };
  }, [jwksText]);

  const handleCopySigned = async () => {
    if (!signedToken) return;
    try {
      await navigator.clipboard.writeText(signedToken);
      setCopiedSigned(true);
      window.setTimeout(() => setCopiedSigned(false), 1500);
    } catch {
      setSignError('Could not copy to clipboard.');
    }
  };

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div className="options-grid">
          <button
            type="button"
            className={`btn btn-sm ${tab === 'sign' ? 'btn-primary' : ''}`}
            onClick={() => setTab('sign')}
          >
            Sign JWT
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'verify' ? 'btn-primary' : ''}`}
            onClick={() => setTab('verify')}
          >
            Verify JWT
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'jwks' ? 'btn-primary' : ''}`}
            onClick={() => setTab('jwks')}
          >
            Inspect JWKS
          </button>
        </div>
      </div>

      {tab === 'sign' && (
        <>
          <div className="options-bar">
            <div className="options-grid" style={{ width: '100%' }}>
              <label className="option-item">
                <span className="option-label">Algorithm</span>
                <select
                  className="option-input"
                  value={alg}
                  onChange={(e) => setAlg(e.target.value as HmacAlg)}
                >
                  <option value="HS256">HS256</option>
                  <option value="HS384">HS384</option>
                  <option value="HS512">HS512</option>
                </select>
              </label>

              <label className="option-item">
                <span className="option-label">Expires in</span>
                <select
                  className="option-input"
                  value={expiration}
                  onChange={(e) => setExpiration(e.target.value)}
                >
                  <option value="15m">15 minutes</option>
                  <option value="1h">1 hour</option>
                  <option value="24h">24 hours</option>
                  <option value="7d">7 days</option>
                  <option value="none">No expiration</option>
                </select>
              </label>

              <label className="option-item option-checkbox">
                <input
                  type="checkbox"
                  checked={includeIat}
                  onChange={(e) => setIncludeIat(e.target.checked)}
                />
                <span className="option-label">Include iat</span>
              </label>

              <label className="option-item" style={{ flex: 1, minWidth: 220 }}>
                <span className="option-label">Secret</span>
                <input
                  type="text"
                  className="option-input"
                  style={{ width: '100%', fontFamily: 'ui-monospace, monospace' }}
                  value={signSecret}
                  onChange={(e) => setSignSecret(e.target.value)}
                  placeholder="HMAC secret..."
                />
              </label>

              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setSignSecret(generateRandomSecretHex(32))}
              >
                Random Secret
              </button>

              <button type="button" className="btn btn-sm btn-primary" onClick={handleSign}>
                Sign JWT
              </button>
            </div>
          </div>

          {signError && (
            <div className="inline-error" role="alert">
              <strong>Error:</strong> {signError}
            </div>
          )}

          <div className="panes">
            <section className="pane">
              <div className="pane-header">
                <span className="pane-title">Payload (JSON)</span>
              </div>
              <textarea
                className="code-textarea"
                value={payloadText}
                aria-label="Payload (JSON)"
                onChange={(e) => setPayloadText(e.target.value)}
                spellCheck={false}
              />
            </section>

            <section className="pane">
              <div className="pane-header">
                <span className="pane-title">Signed JWT</span>
                <div className="pane-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!signedToken}
                    onClick={() => {
                      setVerifyToken(signedToken);
                      setVerifyKeyMode('secret');
                      setVerifySecret(signSecret);
                      setTab('verify');
                    }}
                  >
                    Verify this JWT
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!signedToken}
                    onClick={handleCopySigned}
                  >
                    {copiedSigned ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <textarea
                className="code-textarea"
                value={signedToken}
                aria-label="Signed JWT"
                readOnly
                placeholder="Click Sign JWT to generate a token..."
                spellCheck={false}
              />
            </section>
          </div>
        </>
      )}

      {tab === 'verify' && (
        <>
          <div className="options-bar">
            <div className="options-grid" style={{ width: '100%' }}>
              <label className="option-item">
                <span className="option-label">Key Type</span>
                <select
                  className="option-input"
                  value={verifyKeyMode}
                  onChange={(e) => setVerifyKeyMode(e.target.value as VerifyKeyMode)}
                >
                  <option value="secret">HMAC Secret</option>
                  <option value="jwk">Public JWK (JSON)</option>
                </select>
              </label>

              <label className="option-item">
                <span className="option-label">Issuer (iss)</span>
                <input
                  type="text"
                  className="option-input"
                  value={expectedIssuer}
                  onChange={(e) => setExpectedIssuer(e.target.value)}
                  placeholder="Optional"
                />
              </label>

              <label className="option-item">
                <span className="option-label">Audience (aud)</span>
                <input
                  type="text"
                  className="option-input"
                  value={expectedAudience}
                  onChange={(e) => setExpectedAudience(e.target.value)}
                  placeholder="Optional"
                />
              </label>

              <button type="button" className="btn btn-sm btn-primary" onClick={handleVerify}>
                Verify JWT
              </button>
            </div>
          </div>

          {verifyResult && !verifyResult.valid && (
            <div className="inline-error" role="alert">
              <strong>Invalid JWT:</strong> {verifyResult.error}
            </div>
          )}

          <div className="panes">
            <section className="pane">
              <div className="pane-header">
                <span className="pane-title">JWT &amp; Verification Key</span>
              </div>
              <div className="custom-scroll-pane" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="pane-subtitle">JWT Token</div>
                <textarea
                  className="code-textarea"
                  style={{ minHeight: 110, border: '1px solid var(--border)', borderRadius: 6 }}
                  value={verifyToken}
                  onChange={(e) => setVerifyToken(e.target.value)}
                  placeholder="Paste JWT (header.payload.signature)..."
                  spellCheck={false}
                />

                <div className="pane-subtitle">
                  {verifyKeyMode === 'secret' ? 'HMAC Secret' : 'Public JWK JSON'}
                </div>
                {verifyKeyMode === 'secret' ? (
                  <input
                    type="text"
                    className="option-input"
                    style={{ width: '100%', fontFamily: 'ui-monospace, monospace' }}
                    value={verifySecret}
                    onChange={(e) => setVerifySecret(e.target.value)}
                    placeholder="Enter HMAC secret..."
                  />
                ) : (
                  <textarea
                    className="code-textarea"
                    style={{ minHeight: 120, border: '1px solid var(--border)', borderRadius: 6 }}
                    value={verifyJwkText}
                    onChange={(e) => setVerifyJwkText(e.target.value)}
                    placeholder='{"kty":"EC","crv":"P-256",...}'
                    spellCheck={false}
                  />
                )}
              </div>
            </section>

            <section className="pane">
              <div className="pane-header">
                <span className="pane-title">Verification Result</span>
                {verifyResult?.valid && (
                  <span className="pane-info" style={{ color: '#22c55e', fontWeight: 600 }}>
                    Signature Valid
                  </span>
                )}
              </div>
              <div className="custom-scroll-pane">
                {!verifyResult ? (
                  <div className="muted-hint">
                    Paste a JWT and key, then click <strong>Verify JWT</strong>.
                  </div>
                ) : verifyResult.valid ? (
                  <>
                    <div className="pane-subtitle">Protected Header</div>
                    <pre className="diff-output" style={{ marginBottom: 14 }}>
                      {JSON.stringify(verifyResult.header, null, 2)}
                    </pre>
                    <div className="pane-subtitle">Verified Payload</div>
                    <pre className="diff-output" style={{ marginBottom: 14 }}>
                      {JSON.stringify(verifyResult.payload, null, 2)}
                    </pre>
                    {verifyResult.payload && (
                      <div className="hash-table">
                        {(['iat', 'nbf', 'exp'] as const).map((claim) => {
                          const iso = formatClaimTimestamp(verifyResult.payload?.[claim]);
                          if (!iso) return null;
                          return (
                            <div key={claim}>
                              <span className="muted-hint">{claim}: </span>
                              <code>{iso}</code>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="muted-hint">Verification failed. See error banner above.</div>
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'jwks' && (
        <>
          {jwksError && (
            <div className="inline-error" role="alert">
              <strong>Error:</strong> {jwksError}
            </div>
          )}

          <div className="panes">
            <section className="pane">
              <div className="pane-header">
                <span className="pane-title">JWKS / JWK JSON</span>
                <div className="pane-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setJwksText(SAMPLE_JWKS)}
                  >
                    Load Sample
                  </button>
                </div>
              </div>
              <textarea
                className="code-textarea"
                value={jwksText}
                onChange={(e) => setJwksText(e.target.value)}
                placeholder='Paste JWKS JSON, e.g. { "keys": [...] }'
                spellCheck={false}
              />
            </section>

            <section className="pane">
              <div className="pane-header">
                <span className="pane-title">Inspected Keys</span>
                <span className="pane-info">{jwksKeys.length} key(s)</span>
              </div>
              <div className="custom-scroll-pane">
                {jwksKeys.length === 0 ? (
                  <div className="muted-hint">No valid JWK entries found.</div>
                ) : (
                  <div className="hash-table">
                    {jwksKeys.map((item) => (
                      <div
                        key={`${item.index}-${item.kid ?? ''}`}
                        style={{
                          padding: 10,
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          background: 'var(--bg-subtle)',
                        }}
                      >
                        <div style={{ fontWeight: 600, marginBottom: 6 }}>
                          Key #{item.index + 1} {item.kid ? `(${item.kid})` : ''}
                        </div>
                        <div>
                          <span className="muted-hint">Type (kty): </span>
                          <code>{item.kty}</code>
                          {item.crv && (
                            <>
                              {' '}
                              <span className="muted-hint">Curve: </span>
                              <code>{item.crv}</code>
                            </>
                          )}
                        </div>
                        {(item.alg || item.use) && (
                          <div>
                            {item.alg && (
                              <>
                                <span className="muted-hint">Algorithm (alg): </span>
                                <code>{item.alg}</code>{' '}
                              </>
                            )}
                            {item.use && (
                              <>
                                <span className="muted-hint">Use: </span>
                                <code>{item.use}</code>
                              </>
                            )}
                          </div>
                        )}
                        {item.keyOps && item.keyOps.length > 0 && (
                          <div>
                            <span className="muted-hint">Key Ops: </span>
                            <code>{item.keyOps.join(', ')}</code>
                          </div>
                        )}
                        <div>
                          <span className="muted-hint">SHA-256 Thumbprint: </span>
                          {item.thumbprint ? (
                            <code>{item.thumbprint}</code>
                          ) : (
                            <span className="muted-hint">{item.thumbprintError ?? 'N/A'}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
