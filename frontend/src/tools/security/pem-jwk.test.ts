import { describe, expect, it } from 'vitest';
import keypairGeneratorTool from './keypair-generator';
import pemJwkTool from './pem-jwk';

describe('pem-jwk', () => {
  it('converts SPKI/PKCS8 PEM to JWK and back to PEM', async () => {
    const generated = await keypairGeneratorTool.run('', { algorithm: 'ECDSA-P256' });
    expect(generated.error).toBeUndefined();

    const [publicPem, privatePem] = generated.output.split('\n\n');

    const pubJwkRes = await pemJwkTool.run(publicPem, { mode: 'pem-to-jwk', alg: 'auto' });
    expect(pubJwkRes.error).toBeUndefined();
    const pubJwk = JSON.parse(pubJwkRes.output);
    expect(pubJwk.kty).toBe('EC');
    expect(pubJwk.crv).toBe('P-256');
    expect(pubJwk.d).toBeUndefined();

    const backToPubPem = await pemJwkTool.run(pubJwkRes.output, {
      mode: 'jwk-to-pem',
      alg: 'auto',
    });
    expect(backToPubPem.error).toBeUndefined();
    expect(backToPubPem.output.trim()).toBe(publicPem.trim());

    const privJwkRes = await pemJwkTool.run(privatePem, { mode: 'auto', alg: 'ES256' });
    expect(privJwkRes.error).toBeUndefined();
    const privJwk = JSON.parse(privJwkRes.output);
    expect(privJwk.d).toBeTypeOf('string');

    const backToPrivPem = await pemJwkTool.run(privJwkRes.output, {
      mode: 'auto',
      alg: 'auto',
    });
    expect(backToPrivPem.error).toBeUndefined();
    expect(backToPrivPem.output).toContain('-----BEGIN PRIVATE KEY-----');
  });

  it('returns an error on invalid PEM or symmetric oct JWK', async () => {
    const badPem = await pemJwkTool.run('-----BEGIN RSA PRIVATE KEY-----\nabc\n-----END RSA PRIVATE KEY-----', {
      mode: 'pem-to-jwk',
      alg: 'auto',
    });
    expect(badPem.output).toBe('');
    expect(badPem.error).toMatch(/Unsupported PEM format/);

    const octJwk = await pemJwkTool.run('{"kty":"oct","k":"AQID"}', {
      mode: 'jwk-to-pem',
      alg: 'auto',
    });
    expect(octJwk.output).toBe('');
    expect(octJwk.error).toMatch(/Symmetric/);
  });
});
