import type { CustomToolDefinition } from '../types';

const jwtToolkitTool: CustomToolDefinition = {
  id: 'jwt-toolkit',
  name: 'JWT Signer & Verifier',
  category: 'Passwords, Tokens & Auth',
  description:
    'Sign JWTs (HS256/HS384/HS512), verify JWT signatures with secret or JWK, and inspect JWKS key sets.',
  keywords: ['JWT Sign / Verify / Inspect', 'jwt toolkit', 'jwt', 'jwk', 'jwks', 'sign', 'verify', 'hs256', 'hs384', 'hs512', 'jose', 'token'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/JwtToolkitView'),
};

export default jwtToolkitTool;
