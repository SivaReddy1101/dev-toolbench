import { stringify as stringifyYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'docker-compose-generator',
  name: 'Docker Compose Generator',
  category: 'Config File Generators',
  description: 'Generate compose.yml for web applications with optional PostgreSQL, Redis, and Nginx presets.',
  keywords: ['Docker Compose File Maker', 'docker compose generator', 'docker', 'compose', 'yaml', 'postgres', 'redis', 'nginx'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'appName',
      label: 'App Service Name',
      type: 'text',
      defaultValue: 'web',
    },
    {
      id: 'appPort',
      label: 'App Port',
      type: 'number',
      defaultValue: 3000,
      min: 1,
      max: 65535,
    },
    {
      id: 'includePostgres',
      label: 'Include PostgreSQL',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'includeRedis',
      label: 'Include Redis',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'includeNginx',
      label: 'Include Nginx Reverse Proxy',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  outputLabel: 'Generated compose.yml',
  run(_input: string, options: ToolOptionValues) {
    const appName = String(options.appName || 'web').trim() || 'web';
    const appPort = Number(options.appPort ?? 3000);
    if (!Number.isInteger(appPort) || appPort < 1 || appPort > 65535) {
      return { output: '', error: 'App port must be an integer between 1 and 65535.' };
    }

    const includePostgres = Boolean(options.includePostgres ?? true);
    const includeRedis = Boolean(options.includeRedis ?? false);
    const includeNginx = Boolean(options.includeNginx ?? false);

    const services: Record<string, unknown> = {};
    const volumes: Record<string, unknown> = {};
    const dependsOn: Record<string, { condition: string }> = {};
    const env: Record<string, string> = {
      NODE_ENV: 'production',
      PORT: String(appPort),
    };

    if (includePostgres) {
      env.DATABASE_URL = 'postgres://postgres:postgres@postgres:5432/app';
      dependsOn.postgres = { condition: 'service_healthy' };
      services.postgres = {
        image: 'postgres:16-alpine',
        restart: 'unless-stopped',
        environment: {
          POSTGRES_USER: 'postgres',
          POSTGRES_PASSWORD: 'postgres',
          POSTGRES_DB: 'app',
        },
        ports: ['5432:5432'],
        volumes: ['postgres_data:/var/lib/postgresql/data'],
        healthcheck: {
          test: ['CMD-SHELL', 'pg_isready -U postgres'],
          interval: '10s',
          timeout: '5s',
          retries: 5,
        },
      };
      volumes.postgres_data = {};
    }

    if (includeRedis) {
      env.REDIS_URL = 'redis://redis:6379';
      dependsOn.redis = { condition: 'service_healthy' };
      services.redis = {
        image: 'redis:7-alpine',
        restart: 'unless-stopped',
        ports: ['6379:6379'],
        volumes: ['redis_data:/data'],
        healthcheck: {
          test: ['CMD', 'redis-cli', 'ping'],
          interval: '10s',
          timeout: '5s',
          retries: 5,
        },
      };
      volumes.redis_data = {};
    }

    const webService: Record<string, unknown> = {
      build: { context: '.', dockerfile: 'Dockerfile' },
      restart: 'unless-stopped',
      ports: [`${appPort}:${appPort}`],
      environment: env,
    };
    if (Object.keys(dependsOn).length > 0) {
      webService.depends_on = dependsOn;
    }

    services[appName] = webService;

    if (includeNginx) {
      services.nginx = {
        image: 'nginx:1.27-alpine',
        restart: 'unless-stopped',
        ports: ['80:80', '443:443'],
        volumes: ['./nginx.conf:/etc/nginx/conf.d/default.conf:ro'],
        depends_on: [appName],
      };
    }

    const doc: Record<string, unknown> = { services };
    if (Object.keys(volumes).length > 0) {
      doc.volumes = volumes;
    }

    return { output: stringifyYaml(doc) };
  },
};

export default tool;
