import { stringify as stringifyYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function tokenizeShellArgs(command: string): string[] {
  const normalized = command.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else if (ch === '\\' && quote === '"' && i + 1 < normalized.length) {
        current += normalized[++i];
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }

  if (quote) {
    throw new Error('Unterminated quote in docker run command.');
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

const VALUE_FLAGS = new Set([
  '--name',
  '-p',
  '--publish',
  '-v',
  '--volume',
  '-e',
  '--env',
  '--env-file',
  '--restart',
  '--network',
  '--net',
  '-w',
  '--workdir',
  '-u',
  '--user',
  '--entrypoint',
  '-h',
  '--hostname',
  '--memory',
  '-m',
  '--cpus',
]);

const BOOLEAN_FLAGS = new Set([
  '-d',
  '--detach',
  '-i',
  '--interactive',
  '-t',
  '--tty',
  '-it',
  '--rm',
  '--privileged',
  '--init',
]);

const tool: TextToolDefinition = {
  id: 'docker-run-to-compose',
  name: 'docker run to Compose Converter',
  category: 'Config File Generators',
  description: 'Convert a docker run CLI command into a structured compose.yml service definition.',
  keywords: ['docker run Command → Compose File', 'docker run to compose.yml', 'docker', 'run', 'compose', 'yaml', 'convert', 'cli'],
  kind: 'text',
  options: [
    {
      id: 'defaultServiceName',
      label: 'Fallback Service Name',
      type: 'text',
      defaultValue: 'app',
      description: 'Used when --name is not specified in the docker run command.',
    },
  ],
  inputLabel: 'docker run Command',
  outputLabel: 'Generated compose.yml',
  inputPlaceholder: 'docker run -d --name redis -p 6379:6379 -v redis_data:/data --restart unless-stopped redis:7-alpine',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please paste a docker run command.' };
    }

    try {
      const tokens = tokenizeShellArgs(trimmed);
      let idx = 0;
      if (tokens[0] === 'docker') idx++;
      if (tokens[idx] === 'run') idx++;
      else {
        return { output: '', error: 'Command must start with "docker run ...".' };
      }

      let serviceName = '';
      let image = '';
      const ports: string[] = [];
      const volumes: string[] = [];
      const environment: string[] = [];
      const envFiles: string[] = [];
      const networks: string[] = [];
      const commandArgs: string[] = [];
      let restart = '';
      let workdir = '';
      let user = '';
      let entrypoint = '';
      let hostname = '';
      let privileged = false;
      let tty = false;
      let stdinOpen = false;

      while (idx < tokens.length) {
        const tok = tokens[idx];
        if (!image && tok.startsWith('-')) {
          let flag = tok;
          let inlineVal: string | undefined;
          const eqPos = tok.indexOf('=');
          if (eqPos !== -1) {
            flag = tok.slice(0, eqPos);
            inlineVal = tok.slice(eqPos + 1);
          }

          if (BOOLEAN_FLAGS.has(flag)) {
            if (flag === '-t' || flag === '--tty' || flag === '-it') tty = true;
            if (flag === '-i' || flag === '--interactive' || flag === '-it') stdinOpen = true;
            if (flag === '--privileged') privileged = true;
            idx++;
            continue;
          }

          const val = inlineVal !== undefined ? inlineVal : tokens[++idx];
          if (val === undefined && VALUE_FLAGS.has(flag)) {
            return { output: '', error: `Flag "${flag}" is missing its value.` };
          }

          switch (flag) {
            case '--name':
              serviceName = val;
              break;
            case '-p':
            case '--publish':
              ports.push(val);
              break;
            case '-v':
            case '--volume':
              volumes.push(val);
              break;
            case '-e':
            case '--env':
              environment.push(val);
              break;
            case '--env-file':
              envFiles.push(val);
              break;
            case '--restart':
              restart = val;
              break;
            case '--network':
            case '--net':
              networks.push(val);
              break;
            case '-w':
            case '--workdir':
              workdir = val;
              break;
            case '-u':
            case '--user':
              user = val;
              break;
            case '--entrypoint':
              entrypoint = val;
              break;
            case '-h':
            case '--hostname':
              hostname = val;
              break;
            default:
              break;
          }
          idx++;
        } else if (!image) {
          image = tok;
          idx++;
        } else {
          commandArgs.push(tok);
          idx++;
        }
      }

      if (!image) {
        return { output: '', error: 'Could not find a container image in the docker run command.' };
      }

      const fallbackName = String(options.defaultServiceName || 'app').trim() || 'app';
      const resolvedName =
        serviceName ||
        image
          .split('/')
          .pop()!
          .split(':')[0]
          .replace(/[^a-zA-Z0-9_-]/g, '-') ||
        fallbackName;

      const service: Record<string, unknown> = { image };
      if (serviceName) service.container_name = serviceName;
      if (restart) service.restart = restart;
      if (ports.length > 0) service.ports = ports;
      if (volumes.length > 0) service.volumes = volumes;
      if (environment.length > 0) service.environment = environment;
      if (envFiles.length > 0) service.env_file = envFiles;
      if (networks.length > 0) service.networks = networks;
      if (workdir) service.working_dir = workdir;
      if (user) service.user = user;
      if (entrypoint) service.entrypoint = entrypoint;
      if (hostname) service.hostname = hostname;
      if (privileged) service.privileged = true;
      if (tty) service.tty = true;
      if (stdinOpen) service.stdin_open = true;
      if (commandArgs.length > 0) service.command = commandArgs.join(' ');

      const doc: Record<string, unknown> = {
        services: {
          [resolvedName]: service,
        },
      };

      const namedVolumes = volumes
        .map((v) => v.split(':')[0])
        .filter((src) => src && !src.startsWith('.') && !src.startsWith('/') && !/^[A-Za-z]:\\/.test(src));
      if (namedVolumes.length > 0) {
        const volObj: Record<string, unknown> = {};
        for (const nv of namedVolumes) volObj[nv] = {};
        doc.volumes = volObj;
      }

      return { output: stringifyYaml(doc) };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse docker run command.';
      return { output: '', error: msg };
    }
  },
};

export default tool;
