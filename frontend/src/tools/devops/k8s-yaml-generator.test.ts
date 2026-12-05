import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import k8sYamlGenerator from './k8s-yaml-generator';

describe('k8s-yaml-generator', () => {
  it('generates Deployment, Service, and Ingress manifests', async () => {
    const res = await k8sYamlGenerator.run('', getDefaultOptions(k8sYamlGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('kind: Deployment');
    expect(res.output).toContain('kind: Service');
    expect(res.output).toContain('kind: Ingress');
    expect(res.output).toContain('---');
  });

  it('returns an error for invalid Kubernetes app names', async () => {
    const res = await k8sYamlGenerator.run('', {
      ...getDefaultOptions(k8sYamlGenerator),
      appName: 'Invalid_Name!',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
