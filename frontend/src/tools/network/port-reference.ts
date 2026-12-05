import type { TextToolDefinition } from '../types';

interface PortEntry {
  port: number;
  protocol: 'TCP' | 'UDP' | 'TCP/UDP';
  service: string;
  description: string;
}

const PORT_ENTRIES: PortEntry[] = [
  { port: 20, protocol: 'TCP', service: 'FTP-DATA', description: 'File Transfer Protocol (data channel)' },
  { port: 21, protocol: 'TCP', service: 'FTP', description: 'File Transfer Protocol (control)' },
  { port: 22, protocol: 'TCP', service: 'SSH', description: 'Secure Shell / SFTP / SCP' },
  { port: 23, protocol: 'TCP', service: 'Telnet', description: 'Unencrypted remote terminal' },
  { port: 25, protocol: 'TCP', service: 'SMTP', description: 'Simple Mail Transfer Protocol' },
  { port: 53, protocol: 'TCP/UDP', service: 'DNS', description: 'Domain Name System' },
  { port: 67, protocol: 'UDP', service: 'DHCP Server', description: 'Dynamic Host Configuration Protocol (server)' },
  { port: 68, protocol: 'UDP', service: 'DHCP Client', description: 'Dynamic Host Configuration Protocol (client)' },
  { port: 69, protocol: 'UDP', service: 'TFTP', description: 'Trivial File Transfer Protocol' },
  { port: 80, protocol: 'TCP', service: 'HTTP', description: 'Hypertext Transfer Protocol' },
  { port: 110, protocol: 'TCP', service: 'POP3', description: 'Post Office Protocol v3' },
  { port: 123, protocol: 'UDP', service: 'NTP', description: 'Network Time Protocol' },
  { port: 143, protocol: 'TCP', service: 'IMAP', description: 'Internet Message Access Protocol' },
  { port: 161, protocol: 'UDP', service: 'SNMP', description: 'Simple Network Management Protocol' },
  { port: 162, protocol: 'UDP', service: 'SNMPTRAP', description: 'SNMP Trap notifications' },
  { port: 389, protocol: 'TCP/UDP', service: 'LDAP', description: 'Lightweight Directory Access Protocol' },
  { port: 443, protocol: 'TCP/UDP', service: 'HTTPS / QUIC', description: 'HTTP over TLS (and HTTP/3 QUIC over UDP)' },
  { port: 445, protocol: 'TCP', service: 'SMB', description: 'Server Message Block / Windows file sharing' },
  { port: 465, protocol: 'TCP', service: 'SMTPS', description: 'SMTP over implicit TLS' },
  { port: 514, protocol: 'UDP', service: 'Syslog', description: 'System logging protocol' },
  { port: 587, protocol: 'TCP', service: 'SMTP Submission', description: 'Email message submission (STARTTLS)' },
  { port: 636, protocol: 'TCP', service: 'LDAPS', description: 'LDAP over TLS' },
  { port: 993, protocol: 'TCP', service: 'IMAPS', description: 'IMAP over TLS' },
  { port: 995, protocol: 'TCP', service: 'POP3S', description: 'POP3 over TLS' },
  { port: 1433, protocol: 'TCP', service: 'MSSQL', description: 'Microsoft SQL Server' },
  { port: 1521, protocol: 'TCP', service: 'Oracle DB', description: 'Oracle Database listener' },
  { port: 2049, protocol: 'TCP/UDP', service: 'NFS', description: 'Network File System' },
  { port: 3306, protocol: 'TCP', service: 'MySQL', description: 'MySQL / MariaDB database' },
  { port: 3389, protocol: 'TCP/UDP', service: 'RDP', description: 'Remote Desktop Protocol' },
  { port: 5432, protocol: 'TCP', service: 'PostgreSQL', description: 'PostgreSQL database' },
  { port: 5672, protocol: 'TCP', service: 'AMQP', description: 'RabbitMQ / AMQP messaging' },
  { port: 6379, protocol: 'TCP', service: 'Redis', description: 'Redis in-memory data store' },
  { port: 8000, protocol: 'TCP', service: 'HTTP Alt', description: 'Common local dev server port' },
  { port: 8080, protocol: 'TCP', service: 'HTTP Alt', description: 'Alternative HTTP / proxy port' },
  { port: 8443, protocol: 'TCP', service: 'HTTPS Alt', description: 'Alternative HTTPS port' },
  { port: 9092, protocol: 'TCP', service: 'Kafka', description: 'Apache Kafka broker' },
  { port: 27017, protocol: 'TCP', service: 'MongoDB', description: 'MongoDB database' },
];

const tool: TextToolDefinition = {
  id: 'port-reference',
  name: 'Port Number Lookup',
  category: 'IP & Network',
  description: 'Search and filter common TCP/UDP network ports and services.',
  keywords: ['Common Port Numbers', 'well-known port reference', 'port', 'tcp', 'udp', 'ssh', 'http', 'https', 'dns', 'postgres', 'redis', 'network'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'Port Reference',
  outputPlaceholder: 'Matching ports will appear here...',
  options: [
    {
      id: 'query',
      label: 'Filter',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. 443, ssh, postgres, mail',
    },
    {
      id: 'protocol',
      label: 'Protocol',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All Protocols' },
        { value: 'TCP', label: 'TCP' },
        { value: 'UDP', label: 'UDP' },
        { value: 'TCP/UDP', label: 'TCP/UDP' },
      ],
    },
  ],
  run: (_input, options) => {
    const query = String(options.query ?? '').trim().toLowerCase();
    const protocol = String(options.protocol ?? 'all');

    const matches = PORT_ENTRIES.filter((entry) => {
      if (protocol !== 'all' && entry.protocol !== protocol) return false;
      if (!query) return true;
      return (
        String(entry.port).includes(query) ||
        entry.service.toLowerCase().includes(query) ||
        entry.description.toLowerCase().includes(query) ||
        entry.protocol.toLowerCase().includes(query)
      );
    });

    if (matches.length === 0) {
      return { output: 'No matching ports found.', info: '0 matches' };
    }

    const lines = [
      'PORT    PROTOCOL  SERVICE           DESCRIPTION',
      '----------------------------------------------------------------------------------',
      ...matches.map(
        (p) =>
          `${String(p.port).padEnd(8)}${p.protocol.padEnd(10)}${p.service.padEnd(18)}${p.description}`,
      ),
    ];

    return {
      output: lines.join('\n'),
      info: `${matches.length} ${matches.length === 1 ? 'port' : 'ports'}`,
    };
  },
};

export default tool;
