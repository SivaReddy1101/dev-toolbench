import { stringify as stringifyYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'k8s-yaml-generator',
  name: 'Kubernetes YAML Generator',
  category: 'Config File Generators',
  description: 'Generate Kubernetes Deployment, Service, and optional Ingress manifests.',
  keywords: ['Kubernetes YAML Maker', 'kubernetes yaml generator', 'kubernetes', 'k8s', 'deployment', 'service', 'ingress', 'yaml', 'manifest'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'appName',
      label: 'App Name',
      type: 'text',
      defaultValue: 'web-app',
    },
    {
      id: 'namespace',
      label: 'Namespace',
      type: 'text',
      defaultValue: 'default',
    },
    {
      id: 'image',
      label: 'Container Image',
      type: 'text',
      defaultValue: 'ghcr.io/example/web-app:1.0.0',
    },
    {
      id: 'replicas',
      label: 'Replicas',
      type: 'number',
      defaultValue: 2,
      min: 1,
      max: 100,
    },
    {
      id: 'containerPort',
      label: 'Container Port',
      type: 'number',
      defaultValue: 8080,
      min: 1,
      max: 65535,
    },
    {
      id: 'includeIngress',
      label: 'Include Ingress',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'host',
      label: 'Ingress Hostname',
      type: 'text',
      defaultValue: 'app.example.com',
    },
  ],
  outputLabel: 'Generated Kubernetes Manifests',
  run(_input: string, options: ToolOptionValues) {
    const appName = String(options.appName || '').trim();
    const namespace = String(options.namespace || 'default').trim() || 'default';
    const image = String(options.image || '').trim();
    const replicas = Number(options.replicas ?? 2);
    const port = Number(options.containerPort ?? 8080);

    if (!appName || !/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/.test(appName)) {
      return { output: '', error: 'App Name must be a valid DNS label (lowercase alphanumeric and hyphens).' };
    }
    if (!image) {
      return { output: '', error: 'Container Image is required.' };
    }
    if (!Number.isInteger(replicas) || replicas < 1) {
      return { output: '', error: 'Replicas must be a positive integer.' };
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return { output: '', error: 'Container Port must be between 1 and 65535.' };
    }

    const labels = { app: appName };

    const deployment = {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: appName, namespace, labels },
      spec: {
        replicas,
        selector: { matchLabels: labels },
        template: {
          metadata: { labels },
          spec: {
            containers: [
              {
                name: appName,
                image,
                ports: [{ containerPort: port }],
                resources: {
                  requests: { cpu: '100m', memory: '128Mi' },
                  limits: { cpu: '500m', memory: '512Mi' },
                },
                livenessProbe: {
                  httpGet: { path: '/healthz', port },
                  initialDelaySeconds: 15,
                  periodSeconds: 20,
                },
                readinessProbe: {
                  httpGet: { path: '/readyz', port },
                  initialDelaySeconds: 5,
                  periodSeconds: 10,
                },
              },
            ],
          },
        },
      },
    };

    const service = {
      apiVersion: 'v1',
      kind: 'Service',
      metadata: { name: appName, namespace, labels },
      spec: {
        type: 'ClusterIP',
        selector: labels,
        ports: [{ name: 'http', port: 80, targetPort: port }],
      },
    };

    const docs: unknown[] = [deployment, service];

    if (options.includeIngress ?? true) {
      const host = String(options.host || 'app.example.com').trim() || 'app.example.com';
      docs.push({
        apiVersion: 'networking.k8s.io/v1',
        kind: 'Ingress',
        metadata: {
          name: appName,
          namespace,
          annotations: { 'nginx.ingress.kubernetes.io/ssl-redirect': 'true' },
        },
        spec: {
          ingressClassName: 'nginx',
          rules: [
            {
              host,
              http: {
                paths: [
                  {
                    path: '/',
                    pathType: 'Prefix',
                    backend: {
                      service: {
                        name: appName,
                        port: { number: 80 },
                      },
                    },
                  },
                ],
              },
            },
          ],
        },
      });
    }

    const yamlOutput = docs.map((d) => stringifyYaml(d).trimEnd()).join('\n---\n') + '\n';
    return { output: yamlOutput };
  },
};

export default tool;
