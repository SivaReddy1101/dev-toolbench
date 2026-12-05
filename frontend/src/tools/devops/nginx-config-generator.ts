import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'nginx-config-generator',
  name: 'Nginx Config Generator',
  category: 'Config File Generators',
  description: 'Generate Nginx server blocks for reverse proxies, static SPAs, and HTTPS/SSL termination.',
  keywords: ['Nginx Config Maker', 'nginx config generator', 'nginx', 'reverse proxy', 'spa', 'ssl', 'https', 'server block'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'mode',
      label: 'Site Type',
      type: 'select',
      defaultValue: 'proxy',
      choices: [
        { value: 'proxy', label: 'Reverse Proxy' },
        { value: 'spa', label: 'Static SPA (React/Vue)' },
      ],
    },
    {
      id: 'serverName',
      label: 'Domain / Server Name',
      type: 'text',
      defaultValue: 'example.com',
    },
    {
      id: 'upstream', showWhen: { option: 'mode', is: ['proxy'] },
      label: 'Upstream URL',
      type: 'text',
      defaultValue: 'http://127.0.0.1:3000',
    },
    {
      id: 'rootPath', showWhen: { option: 'mode', is: ['spa'] },
      label: 'Static root path',
      type: 'text',
      defaultValue: '/var/www/app/dist',
    },
    {
      id: 'enableSsl',
      label: 'Enable HTTPS / SSL Redirect',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'enableGzip',
      label: 'Enable Gzip Compression',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  outputLabel: 'Generated nginx.conf',
  run(_input: string, options: ToolOptionValues) {
    const serverName = String(options.serverName || '').trim();
    if (!serverName) {
      return { output: '', error: 'Server Name is required.' };
    }

    const mode = String(options.mode || 'proxy');
    const upstream = String(options.upstream || 'http://127.0.0.1:3000').trim();
    const rootPath = String(options.rootPath || '/var/www/app/dist').trim();
    const enableSsl = Boolean(options.enableSsl ?? true);
    const enableGzip = Boolean(options.enableGzip ?? true);

    const blocks: string[] = [];

    if (enableSsl) {
      blocks.push(
        `server {\n    listen 80;\n    listen [::]:80;\n    server_name ${serverName};\n    return 301 https://$host$request_uri;\n}`,
      );
    }

    const serverLines: string[] = ['server {'];
    if (enableSsl) {
      serverLines.push(
        '    listen 443 ssl http2;',
        '    listen [::]:443 ssl http2;',
        `    server_name ${serverName};`,
        '',
        `    ssl_certificate /etc/letsencrypt/live/${serverName}/fullchain.pem;`,
        `    ssl_certificate_key /etc/letsencrypt/live/${serverName}/privkey.pem;`,
        '    ssl_protocols TLSv1.2 TLSv1.3;',
        '    ssl_prefer_server_ciphers on;',
      );
    } else {
      serverLines.push(
        '    listen 80;',
        '    listen [::]:80;',
        `    server_name ${serverName};`,
      );
    }

    serverLines.push(
      '',
      '    add_header X-Frame-Options "SAMEORIGIN" always;',
      '    add_header X-Content-Type-Options "nosniff" always;',
    );

    if (enableGzip) {
      serverLines.push(
        '',
        '    gzip on;',
        '    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;',
      );
    }

    if (mode === 'spa') {
      serverLines.push(
        '',
        `    root ${rootPath};`,
        '    index index.html;',
        '',
        '    location / {',
        '        try_files $uri $uri/ /index.html;',
        '    }',
        '',
        '    location ~* \\.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?)$ {',
        '        expires 30d;',
        '        add_header Cache-Control "public, immutable";',
        '    }',
      );
    } else {
      serverLines.push(
        '',
        '    location / {',
        `        proxy_pass ${upstream};`,
        '        proxy_http_version 1.1;',
        '        proxy_set_header Upgrade $http_upgrade;',
        '        proxy_set_header Connection "upgrade";',
        '        proxy_set_header Host $host;',
        '        proxy_set_header X-Real-IP $remote_addr;',
        '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
        '        proxy_set_header X-Forwarded-Proto $scheme;',
        '    }',
      );
    }

    serverLines.push('}');
    blocks.push(serverLines.join('\n'));

    return { output: blocks.join('\n\n') + '\n' };
  },
};

export default tool;
