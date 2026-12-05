import type { TextToolDefinition } from '../types';

interface MimeEntry {
  ext: string;
  mime: string;
  category: 'text' | 'application' | 'image' | 'audio' | 'video' | 'font';
  description: string;
}

const MIME_ENTRIES: MimeEntry[] = [
  { ext: '.html, .htm', mime: 'text/html', category: 'text', description: 'HTML document' },
  { ext: '.css', mime: 'text/css', category: 'text', description: 'Cascading Style Sheets' },
  { ext: '.csv', mime: 'text/csv', category: 'text', description: 'Comma-separated values' },
  { ext: '.txt', mime: 'text/plain', category: 'text', description: 'Plain text' },
  { ext: '.md', mime: 'text/markdown', category: 'text', description: 'Markdown document' },
  { ext: '.ics', mime: 'text/calendar', category: 'text', description: 'iCalendar format' },
  { ext: '.js, .mjs', mime: 'text/javascript', category: 'text', description: 'JavaScript module/script' },
  { ext: '.ts', mime: 'text/typescript', category: 'text', description: 'TypeScript source' },
  { ext: '.json', mime: 'application/json', category: 'application', description: 'JSON data' },
  { ext: '.jsonld', mime: 'application/ld+json', category: 'application', description: 'JSON-LD linked data' },
  { ext: '.xml', mime: 'application/xml', category: 'application', description: 'XML document' },
  { ext: '.yaml, .yml', mime: 'application/yaml', category: 'application', description: 'YAML data' },
  { ext: '.toml', mime: 'application/toml', category: 'application', description: 'TOML configuration' },
  { ext: '.pdf', mime: 'application/pdf', category: 'application', description: 'Portable Document Format' },
  { ext: '.zip', mime: 'application/zip', category: 'application', description: 'ZIP archive' },
  { ext: '.gz', mime: 'application/gzip', category: 'application', description: 'GZip compressed archive' },
  { ext: '.tar', mime: 'application/x-tar', category: 'application', description: 'TAR archive' },
  { ext: '.7z', mime: 'application/x-7z-compressed', category: 'application', description: '7-Zip archive' },
  { ext: '.wasm', mime: 'application/wasm', category: 'application', description: 'WebAssembly binary' },
  { ext: '.bin', mime: 'application/octet-stream', category: 'application', description: 'Arbitrary binary data' },
  { ext: '.form', mime: 'application/x-www-form-urlencoded', category: 'application', description: 'URL-encoded form data' },
  { ext: '.doc', mime: 'application/msword', category: 'application', description: 'Microsoft Word (legacy)' },
  { ext: '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', category: 'application', description: 'Microsoft Word (OOXML)' },
  { ext: '.xls', mime: 'application/vnd.ms-excel', category: 'application', description: 'Microsoft Excel (legacy)' },
  { ext: '.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', category: 'application', description: 'Microsoft Excel (OOXML)' },
  { ext: '.png', mime: 'image/png', category: 'image', description: 'Portable Network Graphics' },
  { ext: '.jpg, .jpeg', mime: 'image/jpeg', category: 'image', description: 'JPEG image' },
  { ext: '.gif', mime: 'image/gif', category: 'image', description: 'Graphics Interchange Format' },
  { ext: '.webp', mime: 'image/webp', category: 'image', description: 'WebP image' },
  { ext: '.svg', mime: 'image/svg+xml', category: 'image', description: 'Scalable Vector Graphics' },
  { ext: '.ico', mime: 'image/x-icon', category: 'image', description: 'Icon format' },
  { ext: '.avif', mime: 'image/avif', category: 'image', description: 'AV1 Image File Format' },
  { ext: '.bmp', mime: 'image/bmp', category: 'image', description: 'Windows Bitmap' },
  { ext: '.tiff, .tif', mime: 'image/tiff', category: 'image', description: 'Tagged Image File Format' },
  { ext: '.mp3', mime: 'audio/mpeg', category: 'audio', description: 'MP3 audio' },
  { ext: '.wav', mime: 'audio/wav', category: 'audio', description: 'Waveform Audio' },
  { ext: '.ogg', mime: 'audio/ogg', category: 'audio', description: 'Ogg Vorbis/Opus audio' },
  { ext: '.flac', mime: 'audio/flac', category: 'audio', description: 'Free Lossless Audio Codec' },
  { ext: '.aac', mime: 'audio/aac', category: 'audio', description: 'Advanced Audio Coding' },
  { ext: '.mp4', mime: 'video/mp4', category: 'video', description: 'MPEG-4 video' },
  { ext: '.webm', mime: 'video/webm', category: 'video', description: 'WebM video' },
  { ext: '.mov', mime: 'video/quicktime', category: 'video', description: 'QuickTime movie' },
  { ext: '.avi', mime: 'video/x-msvideo', category: 'video', description: 'AVI video' },
  { ext: '.mkv', mime: 'video/x-matroska', category: 'video', description: 'Matroska video' },
  { ext: '.woff', mime: 'font/woff', category: 'font', description: 'Web Open Font Format' },
  { ext: '.woff2', mime: 'font/woff2', category: 'font', description: 'Web Open Font Format 2' },
  { ext: '.ttf', mime: 'font/ttf', category: 'font', description: 'TrueType font' },
  { ext: '.otf', mime: 'font/otf', category: 'font', description: 'OpenType font' },
];

const tool: TextToolDefinition = {
  id: 'mime-finder',
  name: 'MIME Type Lookup',
  category: 'HTTP & APIs',
  description: 'Search and filter common MIME types and file extensions.',
  keywords: ['File Type (MIME) ↔ Extension', 'mime type <-> extension finder', 'mime', 'content-type', 'extension', 'file', 'media type', 'http'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'Matching MIME Types',
  outputPlaceholder: 'Matching MIME types will appear here...',
  options: [
    {
      id: 'query',
      label: 'Filter',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. .png, json, video, pdf',
    },
    {
      id: 'category',
      label: 'Category',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All Categories' },
        { value: 'application', label: 'application/*' },
        { value: 'text', label: 'text/*' },
        { value: 'image', label: 'image/*' },
        { value: 'audio', label: 'audio/*' },
        { value: 'video', label: 'video/*' },
        { value: 'font', label: 'font/*' },
      ],
    },
  ],
  run: (_input, options) => {
    const query = String(options.query ?? '').trim().toLowerCase();
    const category = String(options.category ?? 'all');

    const matches = MIME_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!query) return true;
      return (
        entry.ext.toLowerCase().includes(query) ||
        entry.mime.toLowerCase().includes(query) ||
        entry.description.toLowerCase().includes(query)
      );
    });

    if (matches.length === 0) {
      return { output: 'No matching MIME types found.', info: '0 matches' };
    }

    const lines = [
      'EXTENSION       MIME TYPE                                          DESCRIPTION',
      '----------------------------------------------------------------------------------------------------',
      ...matches.map(
        (m) => `${m.ext.padEnd(16)}${m.mime.padEnd(51)}${m.description}`,
      ),
    ];

    return {
      output: lines.join('\n'),
      info: `${matches.length} ${matches.length === 1 ? 'entry' : 'entries'}`,
    };
  },
};

export default tool;
