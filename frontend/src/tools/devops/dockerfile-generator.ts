import type { TextToolDefinition, ToolOptionValues } from '../types';

function buildNodeDockerfile(version: string, port: number, pm: string, nonRoot: boolean): string {
  const installCmd =
    pm === 'pnpm'
      ? 'RUN corepack enable && pnpm install --frozen-lockfile'
      : pm === 'yarn'
        ? 'RUN yarn install --frozen-lockfile'
        : 'RUN npm ci';
  const buildCmd = pm === 'pnpm' ? 'RUN pnpm build' : pm === 'yarn' ? 'RUN yarn build' : 'RUN npm run build';

  const lines = [
    `# syntax=docker/dockerfile:1`,
    `FROM node:${version}-alpine AS builder`,
    `WORKDIR /app`,
    `COPY package*.json ./`,
    pm === 'pnpm' ? `COPY pnpm-lock.yaml* ./` : pm === 'yarn' ? `COPY yarn.lock* ./` : `# Using npm package-lock.json`,
    installCmd,
    `COPY . .`,
    buildCmd,
    ``,
    `FROM node:${version}-alpine AS runner`,
    `WORKDIR /app`,
    `ENV NODE_ENV=production`,
  ];

  if (nonRoot) {
    lines.push(`RUN addgroup -S appgroup && adduser -S appuser -G appgroup`);
  }

  lines.push(
    `COPY --from=builder /app/package*.json ./`,
    `COPY --from=builder /app/node_modules ./node_modules`,
    `COPY --from=builder /app/dist ./dist`,
  );

  if (nonRoot) {
    lines.push(`USER appuser`);
  }

  lines.push(`EXPOSE ${port}`, `CMD ["node", "dist/index.js"]`);
  return lines.join('\n') + '\n';
}

function buildPythonDockerfile(version: string, port: number, nonRoot: boolean): string {
  const lines = [
    `# syntax=docker/dockerfile:1`,
    `FROM python:${version}-slim AS builder`,
    `WORKDIR /app`,
    `ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1`,
    `RUN python -m venv /opt/venv`,
    `ENV PATH="/opt/venv/bin:$PATH"`,
    `COPY requirements.txt ./`,
    `RUN pip install --no-cache-dir -r requirements.txt`,
    ``,
    `FROM python:${version}-slim AS runner`,
    `WORKDIR /app`,
    `ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH="/opt/venv/bin:$PATH"`,
  ];

  if (nonRoot) {
    lines.push(`RUN groupadd -r appgroup && useradd -r -g appgroup appuser`);
  }

  lines.push(`COPY --from=builder /opt/venv /opt/venv`, `COPY . .`);

  if (nonRoot) {
    lines.push(`USER appuser`);
  }

  lines.push(`EXPOSE ${port}`, `CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "${port}"]`);
  return lines.join('\n') + '\n';
}

function buildGoDockerfile(version: string, port: number, nonRoot: boolean): string {
  const lines = [
    `# syntax=docker/dockerfile:1`,
    `FROM golang:${version}-alpine AS builder`,
    `WORKDIR /src`,
    `COPY go.mod go.sum ./`,
    `RUN go mod download`,
    `COPY . .`,
    `RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/server .`,
    ``,
    `FROM alpine:3.20 AS runner`,
    `WORKDIR /app`,
  ];

  if (nonRoot) {
    lines.push(`RUN addgroup -S appgroup && adduser -S appuser -G appgroup`);
  }

  lines.push(`COPY --from=builder /out/server /app/server`);

  if (nonRoot) {
    lines.push(`USER appuser`);
  }

  lines.push(`EXPOSE ${port}`, `CMD ["/app/server"]`);
  return lines.join('\n') + '\n';
}

function buildStaticDockerfile(version: string, port: number): string {
  return [
    `# syntax=docker/dockerfile:1`,
    `FROM node:${version}-alpine AS builder`,
    `WORKDIR /app`,
    `COPY package*.json ./`,
    `RUN npm ci`,
    `COPY . .`,
    `RUN npm run build`,
    ``,
    `FROM nginx:1.27-alpine AS runner`,
    `COPY --from=builder /app/dist /usr/share/nginx/html`,
    `EXPOSE ${port}`,
    `CMD ["nginx", "-g", "daemon off;"]`,
    '',
  ].join('\n');
}

const tool: TextToolDefinition = {
  id: 'dockerfile-generator',
  name: 'Dockerfile Generator',
  category: 'Config File Generators',
  description: 'Generate production-ready multi-stage Dockerfiles for Node, Python, Go, or Static/Nginx apps.',
  keywords: ['Dockerfile Maker', 'multi-stage dockerfile generator', 'docker', 'dockerfile', 'container', 'multi-stage', 'node', 'python', 'go', 'nginx'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'runtime',
      label: 'Runtime / Stack',
      type: 'select',
      defaultValue: 'node',
      choices: [
        { value: 'node', label: 'Node.js' },
        { value: 'python', label: 'Python' },
        { value: 'go', label: 'Go' },
        { value: 'static', label: 'Static SPA (Nginx)' },
      ],
    },
    {
      id: 'version',
      label: 'Runtime Version',
      type: 'text',
      defaultValue: '22',
      placeholder: '22 (Node), 3.12 (Python), 1.23 (Go)',
    },
    {
      id: 'packageManager',
      label: 'Node Package Manager',
      type: 'select',
      defaultValue: 'npm',
      choices: [
        { value: 'npm', label: 'npm' },
        { value: 'pnpm', label: 'pnpm' },
        { value: 'yarn', label: 'yarn' },
      ],
    },
    {
      id: 'port',
      label: 'Expose Port',
      type: 'number',
      defaultValue: 3000,
      min: 1,
      max: 65535,
    },
    {
      id: 'nonRoot',
      label: 'Run as Non-Root User',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  outputLabel: 'Generated Dockerfile',
  run(_input: string, options: ToolOptionValues) {
    const runtime = String(options.runtime || 'node');
    const port = Number(options.port ?? 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return { output: '', error: 'Port must be an integer between 1 and 65535.' };
    }

    const defaultVersions: Record<string, string> = {
      node: '22',
      python: '3.12',
      go: '1.23',
      static: '22',
    };
    const rawVersion = String(options.version || '').trim();
    const version = rawVersion || defaultVersions[runtime] || '22';
    const nonRoot = Boolean(options.nonRoot ?? true);
    const pm = String(options.packageManager || 'npm');

    switch (runtime) {
      case 'node':
        return { output: buildNodeDockerfile(version, port, pm, nonRoot) };
      case 'python':
        return { output: buildPythonDockerfile(version, port, nonRoot) };
      case 'go':
        return { output: buildGoDockerfile(version, port, nonRoot) };
      case 'static':
        return { output: buildStaticDockerfile(version, port) };
      default:
        return { output: '', error: `Unsupported runtime "${runtime}".` };
    }
  },
};

export default tool;
