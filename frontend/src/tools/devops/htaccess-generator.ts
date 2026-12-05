import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'htaccess-generator',
  name: '.htaccess Generator',
  category: 'Config File Generators',
  description: 'Generate Apache .htaccess rules for HTTPS redirects, SPA fallback routing, browser caching, and CORS.',
  keywords: ['Apache .htaccess Maker', 'apache .htaccess generator', 'apache', 'htaccess', 'redirect', 'https', 'spa', 'caching', 'cors'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'httpsRedirect',
      label: 'Force HTTPS Redirect',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'spaFallback',
      label: 'SPA Fallback (index.html)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'enableCaching',
      label: 'Static Asset Caching (mod_expires)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'enableCors',
      label: 'Enable CORS Headers',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'corsOrigin',
      label: 'CORS Allow Origin',
      type: 'text',
      defaultValue: '*',
    },
  ],
  outputLabel: 'Generated .htaccess',
  run(_input: string, options: ToolOptionValues) {
    const httpsRedirect = Boolean(options.httpsRedirect ?? true);
    const spaFallback = Boolean(options.spaFallback ?? true);
    const enableCaching = Boolean(options.enableCaching ?? true);
    const enableCors = Boolean(options.enableCors ?? false);
    const corsOrigin = String(options.corsOrigin || '*').trim() || '*';

    if (!httpsRedirect && !spaFallback && !enableCaching && !enableCors) {
      return { output: '', error: 'Enable at least one .htaccess rule option.' };
    }

    const sections: string[] = [];

    if (httpsRedirect || spaFallback) {
      const rewriteLines = ['<IfModule mod_rewrite.c>', '  RewriteEngine On'];
      if (httpsRedirect) {
        rewriteLines.push(
          '  # Force HTTPS',
          '  RewriteCond %{HTTPS} !=on',
          '  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]',
        );
      }
      if (spaFallback) {
        rewriteLines.push(
          '  # Single Page Application Fallback',
          '  RewriteBase /',
          '  RewriteRule ^index\\.html$ - [L]',
          '  RewriteCond %{REQUEST_FILENAME} !-f',
          '  RewriteCond %{REQUEST_FILENAME} !-d',
          '  RewriteRule . /index.html [L]',
        );
      }
      rewriteLines.push('</IfModule>');
      sections.push(rewriteLines.join('\n'));
    }

    if (enableCaching) {
      sections.push(
        [
          '<IfModule mod_expires.c>',
          '  ExpiresActive On',
          '  ExpiresByType text/html "access plus 0 seconds"',
          '  ExpiresByType text/css "access plus 1 month"',
          '  ExpiresByType application/javascript "access plus 1 month"',
          '  ExpiresByType image/svg+xml "access plus 1 year"',
          '  ExpiresByType image/png "access plus 1 year"',
          '  ExpiresByType image/jpeg "access plus 1 year"',
          '</IfModule>',
        ].join('\n'),
      );
    }

    if (enableCors) {
      sections.push(
        [
          '<IfModule mod_headers.c>',
          `  Header set Access-Control-Allow-Origin "${corsOrigin}"`,
          '  Header set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"',
          '  Header set Access-Control-Allow-Headers "Content-Type, Authorization"',
          '</IfModule>',
        ].join('\n'),
      );
    }

    return { output: sections.join('\n\n') + '\n' };
  },
};

export default tool;
