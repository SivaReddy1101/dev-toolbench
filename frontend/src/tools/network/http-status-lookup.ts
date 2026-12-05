import { httpStatusTone } from '../../utils/result-view';
import type { TextToolDefinition } from '../types';

interface HttpStatusEntry {
  code: number;
  phrase: string;
  group: '1xx' | '2xx' | '3xx' | '4xx' | '5xx';
  description: string;
}

const HTTP_STATUS_CODES: HttpStatusEntry[] = [
  { code: 100, phrase: 'Continue', group: '1xx', description: 'Client should continue with the request.' },
  { code: 101, phrase: 'Switching Protocols', group: '1xx', description: 'Server is switching protocols (e.g. WebSocket upgrade).' },
  { code: 102, phrase: 'Processing', group: '1xx', description: 'Server has received and is processing the request (WebDAV).' },
  { code: 103, phrase: 'Early Hints', group: '1xx', description: 'Used with Link header to preload resources.' },
  { code: 200, phrase: 'OK', group: '2xx', description: 'Standard response for successful HTTP requests.' },
  { code: 201, phrase: 'Created', group: '2xx', description: 'Request succeeded and a new resource was created.' },
  { code: 202, phrase: 'Accepted', group: '2xx', description: 'Request accepted for asynchronous processing.' },
  { code: 204, phrase: 'No Content', group: '2xx', description: 'Request succeeded; no content returned in body.' },
  { code: 206, phrase: 'Partial Content', group: '2xx', description: 'Delivering only part of the resource (Range header).' },
  { code: 301, phrase: 'Moved Permanently', group: '3xx', description: 'Resource permanently moved to Location URL.' },
  { code: 302, phrase: 'Found', group: '3xx', description: 'Temporary redirect to Location URL.' },
  { code: 304, phrase: 'Not Modified', group: '3xx', description: 'Cached resource is still valid (conditional GET).' },
  { code: 307, phrase: 'Temporary Redirect', group: '3xx', description: 'Temporary redirect preserving HTTP method and body.' },
  { code: 308, phrase: 'Permanent Redirect', group: '3xx', description: 'Permanent redirect preserving HTTP method and body.' },
  { code: 400, phrase: 'Bad Request', group: '4xx', description: 'Server could not understand the request due to invalid syntax.' },
  { code: 401, phrase: 'Unauthorized', group: '4xx', description: 'Authentication is required or has failed.' },
  { code: 403, phrase: 'Forbidden', group: '4xx', description: 'Client is authenticated but lacks permission.' },
  { code: 404, phrase: 'Not Found', group: '4xx', description: 'Requested resource could not be found.' },
  { code: 405, phrase: 'Method Not Allowed', group: '4xx', description: 'HTTP method is not supported for this endpoint.' },
  { code: 408, phrase: 'Request Timeout', group: '4xx', description: 'Server timed out waiting for the client request.' },
  { code: 409, phrase: 'Conflict', group: '4xx', description: 'Request conflicts with current state of the target resource.' },
  { code: 410, phrase: 'Gone', group: '4xx', description: 'Resource is permanently deleted and will not return.' },
  { code: 413, phrase: 'Content Too Large', group: '4xx', description: 'Request payload exceeds server limit.' },
  { code: 415, phrase: 'Unsupported Media Type', group: '4xx', description: 'Media format of the request body is not supported.' },
  { code: 418, phrase: "I'm a teapot", group: '4xx', description: 'HTCPCP April Fools status code (RFC 2324).' },
  { code: 422, phrase: 'Unprocessable Content', group: '4xx', description: 'Request syntax is valid, but semantic validation failed.' },
  { code: 429, phrase: 'Too Many Requests', group: '4xx', description: 'Client has exceeded rate limits.' },
  { code: 451, phrase: 'Unavailable For Legal Reasons', group: '4xx', description: 'Resource blocked due to legal demands.' },
  { code: 500, phrase: 'Internal Server Error', group: '5xx', description: 'Unexpected condition prevented the server from fulfilling the request.' },
  { code: 501, phrase: 'Not Implemented', group: '5xx', description: 'Server does not support the functionality required.' },
  { code: 502, phrase: 'Bad Gateway', group: '5xx', description: 'Gateway/proxy received an invalid response from upstream.' },
  { code: 503, phrase: 'Service Unavailable', group: '5xx', description: 'Server is temporarily overloaded or down for maintenance.' },
  { code: 504, phrase: 'Gateway Timeout', group: '5xx', description: 'Gateway/proxy did not receive a timely response from upstream.' },
];

const tool: TextToolDefinition = {
  id: 'http-status-lookup',
  name: 'HTTP Status Code Lookup',
  category: 'HTTP & APIs',
  description: 'Search and filter HTTP status codes (1xx-5xx) with descriptions.',
  keywords: ['HTTP Status Codes (404, 500…)', 'http status code reference', 'http', 'status', 'code', '404', '500', '200', 'rest', 'api'],
  kind: 'text',
  resultView: { kind: 'table', tone: httpStatusTone, searchFrom: 8, searchHint: 'e.g. 429, redirect, timeout, forbidden' },
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'HTTP Status Codes',
  outputPlaceholder: 'Matching HTTP status codes will appear here...',
  options: [
    {
      id: 'group',
      label: 'Class',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All (1xx-5xx)' },
        { value: '1xx', label: '1xx Informational' },
        { value: '2xx', label: '2xx Success' },
        { value: '3xx', label: '3xx Redirection' },
        { value: '4xx', label: '4xx Client Error' },
        { value: '5xx', label: '5xx Server Error' },
      ],
    },
  ],
  run: (_input, options) => {
    const query = String(options.query ?? '').trim().toLowerCase();
    const group = String(options.group ?? 'all');

    const matches = HTTP_STATUS_CODES.filter((entry) => {
      if (group !== 'all' && entry.group !== group) return false;
      if (!query) return true;
      return (
        String(entry.code).includes(query) ||
        entry.phrase.toLowerCase().includes(query) ||
        entry.description.toLowerCase().includes(query)
      );
    });

    if (matches.length === 0) {
      return { output: 'No matching HTTP status codes found.', info: '0 matches' };
    }

    const lines = [
      'CODE  PHRASE                          DESCRIPTION',
      '----------------------------------------------------------------------------------------------------',
      ...matches.map(
        (s) => `${String(s.code).padEnd(6)}${s.phrase.padEnd(32)}${s.description}`,
      ),
    ];

    return {
      output: lines.join('\n'),
      info: `${matches.length} ${matches.length === 1 ? 'status' : 'statuses'}`,
    };
  },
};

export default tool;
