/**
 * Reference data for the "Windows & Linux Troubleshooting Commands" tool.
 * Each entry is one task, with the command(s) for each OS, what it does and what to look for.
 */

import { MORE_COMMANDS, MORE_TOPICS } from './troubleshooting-more';

export type OsName = 'windows' | 'linux';

export interface CommandLine {
  /** The command to type. Placeholders are written in <angle brackets>. */
  cmd: string;
  /** Where to run it, e.g. "cmd", "PowerShell", "admin", "sudo". */
  shell?: string;
  /** Short note on this variant. */
  note?: string;
}

export interface CommandEntry {
  id: string;
  topic: string;
  task: string;
  explain: string;
  lookFor?: string;
  windows: CommandLine[];
  linux: CommandLine[];
  tags?: string[];
}

export interface Playbook {
  id: string;
  title: string;
  symptom: string;
  steps: { title: string; why: string; entryIds: string[] }[];
}

export const TOPICS = [
  'Network basics',
  'DNS',
  'Ports & connections',
  'Remote & HTTP',
  'Processes & performance',
  'Disk & files',
  'System info',
  'Services & logs',
  'Users & permissions',
  ...MORE_TOPICS,
] as const;

const BASE_COMMANDS: CommandEntry[] = [
  // ── Network basics ────────────────────────────────────────────────
  {
    id: 'ip-config',
    topic: 'Network basics',
    task: 'Show my IP address, gateway and DNS servers',
    explain:
      'Lists every network adapter with its IP address, subnet mask, default gateway (your router) and the DNS servers it uses.',
    lookFor:
      'An address starting 169.254.x.x means the machine got no address from DHCP. No default gateway means it cannot leave the local network.',
    windows: [
      { cmd: 'ipconfig', shell: 'cmd', note: 'Short summary' },
      { cmd: 'ipconfig /all', shell: 'cmd', note: 'Adds MAC address, DHCP server, DNS servers, lease times' },
      { cmd: 'Get-NetIPConfiguration', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'ip addr', note: 'Short form: ip a' },
      { cmd: 'ip route', note: 'The "default via" line is your gateway' },
      { cmd: 'resolvectl status', note: 'DNS servers (systemd-resolved); otherwise cat /etc/resolv.conf' },
    ],
    tags: ['ifconfig', 'address', 'mac', 'subnet', 'gateway', 'adapter'],
  },
  {
    id: 'ping',
    topic: 'Network basics',
    task: 'Check if a host is reachable (ping)',
    explain:
      'Sends small ICMP echo packets and times the replies. Proves basic reachability and shows latency and packet loss.',
    lookFor:
      '"Request timed out" / 100% loss = no reply (host down, or firewall blocks ICMP). High or jumping times = congestion or Wi-Fi trouble.',
    windows: [
      { cmd: 'ping <host>', shell: 'cmd', note: 'Sends 4 packets' },
      { cmd: 'ping -t <host>', shell: 'cmd', note: 'Keeps going until Ctrl+C' },
      { cmd: 'ping -n 20 -l 1400 <host>', shell: 'cmd', note: '20 packets of 1400 bytes' },
      { cmd: 'Test-Connection <host> -Count 4', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'ping -c 4 <host>', note: 'Without -c it runs until Ctrl+C' },
      { cmd: 'ping -c 20 -s 1400 <host>', note: '20 packets of 1400 bytes' },
      { cmd: 'ping -6 <host>', note: 'Force IPv6' },
    ],
    tags: ['latency', 'icmp', 'reachable', 'packet loss', 'up', 'down'],
  },
  {
    id: 'traceroute',
    topic: 'Network basics',
    task: 'See the route packets take (traceroute)',
    explain:
      'Lists each router (hop) between you and the destination with the time to reach it. Shows where along the path traffic slows down or stops.',
    lookFor:
      'The last hop that answers is roughly where the problem starts. A few "* * *" lines in the middle are normal (some routers ignore probes).',
    windows: [
      { cmd: 'tracert <host>', shell: 'cmd' },
      { cmd: 'tracert -d <host>', shell: 'cmd', note: 'Skip name lookups (faster)' },
      { cmd: 'pathping <host>', shell: 'cmd', note: 'Route plus packet loss per hop (takes a few minutes)' },
    ],
    linux: [
      { cmd: 'traceroute <host>', note: 'Install the traceroute package if missing' },
      { cmd: 'tracepath <host>', note: 'Usually preinstalled; no root needed' },
      { cmd: 'mtr <host>', note: 'Live route plus loss per hop' },
    ],
    tags: ['tracert', 'hops', 'route', 'path', 'mtr', 'pathping'],
  },
  {
    id: 'routes',
    topic: 'Network basics',
    task: 'Show the routing table',
    explain: 'Shows which gateway or interface the machine uses for each destination network.',
    lookFor: 'More than one default route (0.0.0.0/0), or a VPN route that captures traffic it should not.',
    windows: [
      { cmd: 'route print', shell: 'cmd' },
      { cmd: 'Get-NetRoute -AddressFamily IPv4', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'ip route' },
      { cmd: 'ip route get <ip>', note: 'Which route a given address would use' },
    ],
    tags: ['gateway', 'vpn', 'default route'],
  },
  {
    id: 'arp',
    topic: 'Network basics',
    task: 'List devices seen on the local network (ARP table)',
    explain: 'Shows the IP-to-MAC address mappings the machine has learned from devices on the same network.',
    lookFor: 'Two IPs with the same MAC, or the gateway IP with an unexpected MAC (IP conflict or spoofing).',
    windows: [
      { cmd: 'arp -a', shell: 'cmd' },
      { cmd: 'Get-NetNeighbor', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'ip neigh' }, { cmd: 'arp -n', note: 'Older net-tools' }],
    tags: ['mac', 'neighbour', 'lan', 'conflict'],
  },
  {
    id: 'renew-ip',
    topic: 'Network basics',
    task: 'Get a fresh IP address from DHCP',
    explain: 'Gives up the current address and asks the DHCP server (usually the router) for a new one.',
    lookFor: 'If no address comes back, check the cable / Wi-Fi and the router.',
    windows: [
      { cmd: 'ipconfig /release', shell: 'cmd' },
      { cmd: 'ipconfig /renew', shell: 'cmd' },
    ],
    linux: [
      { cmd: 'sudo dhclient -r && sudo dhclient', shell: 'sudo', note: 'Systems using dhclient' },
      { cmd: 'nmcli connection down <name> && nmcli connection up <name>', note: 'NetworkManager' },
    ],
    tags: ['dhcp', 'release', 'renew', 'reconnect'],
  },
  {
    id: 'reset-stack',
    topic: 'Network basics',
    task: 'Reset the network stack',
    explain: 'Last-resort reset of the network settings when connections fail for no clear reason.',
    lookFor: 'Restart the machine afterwards on Windows. Note down static IP settings first; they may be cleared.',
    windows: [
      { cmd: 'netsh winsock reset', shell: 'admin' },
      { cmd: 'netsh int ip reset', shell: 'admin' },
    ],
    linux: [
      { cmd: 'sudo systemctl restart NetworkManager', shell: 'sudo' },
      { cmd: 'sudo systemctl restart systemd-networkd', shell: 'sudo', note: 'Servers using networkd' },
    ],
    tags: ['winsock', 'reset', 'network manager'],
  },
  {
    id: 'wifi',
    topic: 'Network basics',
    task: 'Show Wi-Fi signal and nearby networks',
    explain: 'Shows the connected Wi-Fi network, signal strength and channel, and lists networks in range.',
    lookFor: 'Signal under about 50% (or worse than -70 dBm) is weak. Many networks on the same channel cause interference.',
    windows: [
      { cmd: 'netsh wlan show interfaces', shell: 'cmd' },
      { cmd: 'netsh wlan show networks mode=bssid', shell: 'cmd' },
      { cmd: 'netsh wlan show wlanreport', shell: 'admin', note: 'HTML report of recent disconnects' },
    ],
    linux: [
      { cmd: 'nmcli device wifi list' },
      { cmd: 'iw dev <iface> link', note: 'Signal of the current connection' },
    ],
    tags: ['wireless', 'wlan', 'signal', 'ssid', 'channel'],
  },

  // ── DNS ───────────────────────────────────────────────────────────
  {
    id: 'dns-lookup',
    topic: 'DNS',
    task: 'Look up the IP address of a domain',
    explain: 'Asks a DNS server which IP address a name points to. Tells you whether name resolution is the problem.',
    lookFor:
      '"Non-existent domain" / NXDOMAIN = the name does not exist. If ping by IP works but by name fails, the problem is DNS.',
    windows: [
      { cmd: 'nslookup <domain>', shell: 'cmd' },
      { cmd: 'nslookup <domain> 8.8.8.8', shell: 'cmd', note: 'Ask a specific DNS server' },
      { cmd: 'Resolve-DnsName <domain>', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'dig <domain> +short' },
      { cmd: 'dig @8.8.8.8 <domain>', note: 'Ask a specific DNS server' },
      { cmd: 'host <domain>' },
      { cmd: 'getent hosts <domain>', note: 'Uses the same lookup path as applications, including /etc/hosts' },
    ],
    tags: ['nslookup', 'dig', 'resolve', 'name', 'domain'],
  },
  {
    id: 'dns-records',
    topic: 'DNS',
    task: 'Check MX, TXT, CNAME and other DNS records',
    explain: 'Queries one record type: MX for mail servers, TXT for SPF/verification, CNAME for aliases, NS for name servers.',
    windows: [
      { cmd: 'nslookup -type=MX <domain>', shell: 'cmd' },
      { cmd: 'Resolve-DnsName <domain> -Type TXT', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'dig <domain> MX +short' },
      { cmd: 'dig <domain> TXT +short' },
      { cmd: 'dig <domain> NS +short' },
      { cmd: 'dig +trace <domain>', note: 'Follow the lookup from the root servers' },
    ],
    tags: ['mx', 'txt', 'cname', 'ns', 'spf', 'record'],
  },
  {
    id: 'dns-flush',
    topic: 'DNS',
    task: 'Clear the DNS cache',
    explain: 'Forgets cached name lookups, so a recently changed DNS record is fetched again.',
    windows: [
      { cmd: 'ipconfig /flushdns', shell: 'cmd' },
      { cmd: 'ipconfig /displaydns', shell: 'cmd', note: 'See what is cached first' },
      { cmd: 'Clear-DnsClientCache', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'sudo resolvectl flush-caches', shell: 'sudo', note: 'systemd-resolved' }],
    tags: ['flush', 'cache', 'stale'],
  },
  {
    id: 'hosts-file',
    topic: 'DNS',
    task: 'Check the hosts file',
    explain: 'The hosts file overrides DNS for the names listed in it. A forgotten entry can send a site to the wrong IP.',
    windows: [{ cmd: 'notepad C:\\Windows\\System32\\drivers\\etc\\hosts', shell: 'admin' }],
    linux: [{ cmd: 'cat /etc/hosts' }, { cmd: 'sudo nano /etc/hosts', shell: 'sudo', note: 'Edit' }],
    tags: ['hosts', 'override'],
  },

  // ── Ports & connections ───────────────────────────────────────────
  {
    id: 'listening-ports',
    topic: 'Ports & connections',
    task: 'See which ports are open and listening',
    explain: 'Lists the ports that programs on this machine are listening on, with the process that owns each.',
    lookFor: 'A service bound to 127.0.0.1 is reachable only from this machine; 0.0.0.0 or :: means all interfaces.',
    windows: [
      { cmd: 'netstat -ano | findstr LISTENING', shell: 'cmd', note: 'Last column is the PID' },
      { cmd: 'Get-NetTCPConnection -State Listen', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'sudo ss -tulpn', shell: 'sudo', note: 't=TCP u=UDP l=listening p=process n=numbers' },
      { cmd: 'sudo netstat -tulpn', shell: 'sudo', note: 'Older net-tools' },
    ],
    tags: ['netstat', 'ss', 'listen', 'open port'],
  },
  {
    id: 'port-owner',
    topic: 'Ports & connections',
    task: 'Find what is using a port ("port already in use")',
    explain: 'Finds the process holding a port so you can stop it or move your app to another port.',
    windows: [
      { cmd: 'netstat -ano | findstr :<port>', shell: 'cmd', note: 'Then look up the PID in Task Manager or tasklist' },
      { cmd: 'Get-Process -Id (Get-NetTCPConnection -LocalPort <port>).OwningProcess', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'sudo lsof -i :<port>', shell: 'sudo' },
      { cmd: 'sudo ss -ltnp "sport = :<port>"', shell: 'sudo' },
      { cmd: 'sudo fuser <port>/tcp', shell: 'sudo' },
    ],
    tags: ['address already in use', 'eaddrinuse', 'pid', 'lsof', 'port in use'],
  },
  {
    id: 'test-port',
    topic: 'Ports & connections',
    task: 'Test if a remote port is open',
    explain: 'Tries a TCP connection to host:port. Tells you whether a firewall or a stopped service is blocking access.',
    lookFor: '"Connection refused" = reached the host but nothing listens there. A timeout usually means a firewall drops it.',
    windows: [
      { cmd: 'Test-NetConnection <host> -Port <port>', shell: 'PowerShell', note: 'Check TcpTestSucceeded' },
      { cmd: 'tnc <host> -p <port>', shell: 'PowerShell', note: 'Short alias' },
    ],
    linux: [
      { cmd: 'nc -zv <host> <port>' },
      { cmd: 'timeout 3 bash -c "</dev/tcp/<host>/<port>" && echo open', note: 'When nc is not installed' },
      { cmd: 'nmap -p <port> <host>', note: 'Scan only machines you are allowed to' },
    ],
    tags: ['telnet', 'nc', 'netcat', 'firewall', 'reachable port', 'tnc'],
  },
  {
    id: 'connections',
    topic: 'Ports & connections',
    task: 'List active connections',
    explain: 'Shows established connections to and from this machine, with the remote address and owning process.',
    windows: [
      { cmd: 'netstat -ano', shell: 'cmd' },
      { cmd: 'netstat -b', shell: 'admin', note: 'Shows program names' },
      { cmd: 'Get-NetTCPConnection -State Established', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'ss -tnp' }, { cmd: 'ss -s', note: 'Summary counts per state' }],
    tags: ['established', 'time_wait', 'sockets'],
  },
  {
    id: 'firewall',
    topic: 'Ports & connections',
    task: 'Check and open the firewall',
    explain: 'Shows whether the firewall is on and lets you allow a port through it.',
    windows: [
      { cmd: 'netsh advfirewall show allprofiles state', shell: 'cmd' },
      {
        cmd: 'New-NetFirewallRule -DisplayName "Allow <port>" -Direction Inbound -Protocol TCP -LocalPort <port> -Action Allow',
        shell: 'admin',
      },
    ],
    linux: [
      { cmd: 'sudo ufw status verbose', shell: 'sudo', note: 'Ubuntu / Debian' },
      { cmd: 'sudo ufw allow <port>/tcp', shell: 'sudo' },
      { cmd: 'sudo firewall-cmd --list-all', shell: 'sudo', note: 'RHEL / Fedora' },
      { cmd: 'sudo firewall-cmd --add-port=<port>/tcp --permanent && sudo firewall-cmd --reload', shell: 'sudo' },
    ],
    tags: ['ufw', 'firewalld', 'iptables', 'allow', 'block'],
  },

  // ── Remote & HTTP ─────────────────────────────────────────────────
  {
    id: 'http-check',
    topic: 'Remote & HTTP',
    task: 'Check a website or API from the command line',
    explain: 'Makes an HTTP request and shows the status code and headers. Separates "server is down" from "browser problem".',
    lookFor: '2xx = OK, 3xx = redirect, 4xx = your request (auth, path), 5xx = the server failed.',
    windows: [
      { cmd: 'curl -I https://<host>', shell: 'cmd', note: 'curl ships with Windows 10+' },
      { cmd: 'curl -v https://<host>', shell: 'cmd', note: 'Full request, TLS handshake and response' },
      { cmd: 'Invoke-WebRequest https://<host> -Method Head', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'curl -I https://<host>' },
      { cmd: 'curl -v https://<host>' },
      { cmd: 'curl -o /dev/null -s -w "%{http_code} %{time_total}s\\n" https://<host>', note: 'Status and total time only' },
    ],
    tags: ['curl', 'wget', 'status', 'headers', 'website down'],
  },
  {
    id: 'tls-check',
    topic: 'Remote & HTTP',
    task: 'Check an SSL/TLS certificate',
    explain: 'Connects with TLS and prints the certificate: who it was issued to, by whom, and when it expires.',
    windows: [
      { cmd: 'curl -vI https://<host>', shell: 'cmd', note: 'Certificate details appear in the handshake output' },
    ],
    linux: [
      {
        cmd: 'openssl s_client -connect <host>:443 -servername <host> </dev/null | openssl x509 -noout -subject -issuer -dates',
      },
    ],
    tags: ['ssl', 'https', 'certificate', 'expiry', 'openssl'],
  },
  {
    id: 'ssh',
    topic: 'Remote & HTTP',
    task: 'Connect to a remote machine (SSH)',
    explain: 'Opens a secure shell on a remote server. -v shows each step, which helps when login fails.',
    windows: [
      { cmd: 'ssh <user>@<host>', shell: 'cmd', note: 'OpenSSH ships with Windows 10+' },
      { cmd: 'ssh -v <user>@<host>', shell: 'cmd', note: 'Verbose: see why login fails' },
      { cmd: 'mstsc /v:<host>', shell: 'cmd', note: 'Remote Desktop to a Windows machine' },
    ],
    linux: [
      { cmd: 'ssh <user>@<host>' },
      { cmd: 'ssh -v -p <port> <user>@<host>' },
      { cmd: 'scp <file> <user>@<host>:/path/', note: 'Copy a file to the server' },
    ],
    tags: ['remote', 'rdp', 'scp', 'login'],
  },
  {
    id: 'download',
    topic: 'Remote & HTTP',
    task: 'Download a file',
    explain: 'Fetches a file over HTTP(S) to the current folder.',
    windows: [
      { cmd: 'curl -LO https://<url>', shell: 'cmd' },
      { cmd: 'Invoke-WebRequest https://<url> -OutFile <file>', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'curl -LO https://<url>' }, { cmd: 'wget https://<url>' }],
    tags: ['wget', 'curl', 'fetch'],
  },
  {
    id: 'public-ip',
    topic: 'Remote & HTTP',
    task: 'Find my public (internet) IP address',
    explain: 'Asks an outside service which address your traffic comes from (your router or VPN exit, not your local IP).',
    windows: [{ cmd: 'curl ifconfig.me', shell: 'cmd' }],
    linux: [{ cmd: 'curl ifconfig.me' }, { cmd: 'dig +short myip.opendns.com @resolver1.opendns.com' }],
    tags: ['external ip', 'wan', 'what is my ip'],
  },

  // ── Processes & performance ───────────────────────────────────────
  {
    id: 'processes',
    topic: 'Processes & performance',
    task: 'List running processes',
    explain: 'Shows what is running, with process IDs (PIDs) and memory use.',
    windows: [
      { cmd: 'tasklist', shell: 'cmd' },
      { cmd: 'tasklist /fi "imagename eq <name>.exe"', shell: 'cmd' },
      { cmd: 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 15', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'ps aux' }, { cmd: 'ps aux | grep <name>' }, { cmd: 'pgrep -a <name>' }],
    tags: ['ps', 'tasklist', 'pid', 'running'],
  },
  {
    id: 'top',
    topic: 'Processes & performance',
    task: 'Find what is using CPU or memory',
    explain: 'Live view of the busiest processes. Use it when the machine is slow or the fans are loud.',
    windows: [
      { cmd: 'taskmgr', shell: 'cmd', note: 'Task Manager (Ctrl+Shift+Esc)' },
      { cmd: 'resmon', shell: 'cmd', note: 'Resource Monitor: per-process disk and network' },
      { cmd: 'Get-Process | Sort-Object WS -Descending | Select-Object -First 10 Name,Id,WS', shell: 'PowerShell', note: 'Top memory users' },
    ],
    linux: [
      { cmd: 'top', note: 'Press P for CPU order, M for memory order, q to quit' },
      { cmd: 'htop', note: 'Friendlier, if installed' },
      { cmd: 'ps aux --sort=-%mem | head', note: 'Top memory users' },
    ],
    tags: ['cpu', 'memory', 'slow', 'htop', 'task manager', 'ram'],
  },
  {
    id: 'kill',
    topic: 'Processes & performance',
    task: 'Stop a stuck process',
    explain: 'Ends a process by PID or name. Try a normal stop first; force it only if it does not exit.',
    windows: [
      { cmd: 'taskkill /PID <pid>', shell: 'cmd' },
      { cmd: 'taskkill /F /IM <name>.exe', shell: 'cmd', note: '/F forces it' },
      { cmd: 'Stop-Process -Id <pid> -Force', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'kill <pid>', note: 'Polite stop (SIGTERM)' },
      { cmd: 'kill -9 <pid>', note: 'Force (SIGKILL); last resort' },
      { cmd: 'pkill <name>' },
    ],
    tags: ['taskkill', 'kill', 'end task', 'hung', 'frozen'],
  },
  {
    id: 'memory',
    topic: 'Processes & performance',
    task: 'Check free memory',
    explain: 'Shows total, used and available RAM (and swap / page file).',
    lookFor: 'On Linux look at "available", not "free". Cache counts as used but is given back when needed.',
    windows: [
      { cmd: 'systeminfo | findstr Memory', shell: 'cmd' },
      { cmd: 'Get-CimInstance Win32_OperatingSystem | Select-Object FreePhysicalMemory,TotalVisibleMemorySize', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'free -h' }, { cmd: 'vmstat 1 5', note: 'Memory, swap and CPU every second, 5 times' }],
    tags: ['ram', 'swap', 'free', 'out of memory'],
  },
  {
    id: 'uptime',
    topic: 'Processes & performance',
    task: 'Check uptime and load',
    explain: 'How long since the last reboot, and (on Linux) the load average over 1, 5 and 15 minutes.',
    lookFor: 'A Linux load average well above the number of CPU cores (nproc) means work is queuing.',
    windows: [
      { cmd: 'systeminfo | findstr /C:"Boot Time"', shell: 'cmd' },
      { cmd: '(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'uptime' }, { cmd: 'nproc', note: 'Number of CPU cores, to compare with load' }],
    tags: ['load average', 'boot', 'reboot'],
  },

  // ── Disk & files ──────────────────────────────────────────────────
  {
    id: 'disk-free',
    topic: 'Disk & files',
    task: 'Check free disk space',
    explain: 'Shows size, used and free space for each drive or mounted filesystem.',
    lookFor: 'Above about 90% used, apps and databases start failing to write. On Linux also check inodes (df -i).',
    windows: [
      { cmd: 'Get-PSDrive -PSProvider FileSystem', shell: 'PowerShell' },
      { cmd: 'wmic logicaldisk get caption,freespace,size', shell: 'cmd', note: 'Older Windows' },
    ],
    linux: [{ cmd: 'df -h' }, { cmd: 'df -i', note: 'Inodes: "disk full" with free space left' }],
    tags: ['df', 'disk full', 'space', 'storage', 'no space left'],
  },
  {
    id: 'big-folders',
    topic: 'Disk & files',
    task: 'Find what is taking up space',
    explain: 'Lists the biggest folders or files so you know what to clean up.',
    windows: [
      {
        cmd: 'Get-ChildItem <path> -Recurse -File -ErrorAction SilentlyContinue | Sort-Object Length -Descending | Select-Object -First 20 FullName,Length',
        shell: 'PowerShell',
        note: 'Biggest files',
      },
      { cmd: 'cleanmgr', shell: 'cmd', note: 'Windows Disk Clean-up' },
    ],
    linux: [
      { cmd: 'du -sh * | sort -h', note: 'Folder sizes in the current directory' },
      { cmd: 'sudo du -xh / --max-depth=2 | sort -h | tail -20', shell: 'sudo' },
      { cmd: 'find / -xdev -type f -size +500M 2>/dev/null', note: 'Files over 500 MB' },
    ],
    tags: ['du', 'large files', 'cleanup', 'space'],
  },
  {
    id: 'find-file',
    topic: 'Disk & files',
    task: 'Find a file by name',
    explain: 'Searches folders for files that match a name pattern.',
    windows: [
      { cmd: 'dir /s /b <path>\\*<name>*', shell: 'cmd' },
      { cmd: 'Get-ChildItem <path> -Recurse -Filter "*<name>*"', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'find <path> -iname "*<name>*"' }, { cmd: 'locate <name>', note: 'Fast; uses an index' }],
    tags: ['search', 'locate', 'where'],
  },
  {
    id: 'search-text',
    topic: 'Disk & files',
    task: 'Search inside files for text',
    explain: 'Finds every line containing a word or pattern, for example an error message in log files.',
    windows: [
      { cmd: 'findstr /s /i "<text>" <path>\\*.log', shell: 'cmd' },
      { cmd: 'Select-String -Path <path>\\*.log -Pattern "<text>"', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'grep -rin "<text>" <path>' }, { cmd: 'grep -rin --include="*.log" "<text>" <path>' }],
    tags: ['grep', 'findstr', 'select-string'],
  },
  {
    id: 'tail-log',
    topic: 'Disk & files',
    task: 'Follow a log file live',
    explain: 'Prints new lines as they are written. Run it, then reproduce the problem.',
    windows: [{ cmd: 'Get-Content <file> -Tail 50 -Wait', shell: 'PowerShell' }],
    linux: [{ cmd: 'tail -f <file>' }, { cmd: 'tail -n 200 <file> | less' }],
    tags: ['tail', 'follow', 'watch log'],
  },
  {
    id: 'disk-health',
    topic: 'Disk & files',
    task: 'Check a disk for errors',
    explain: 'Scans the filesystem (and, on Linux, the drive\'s SMART data) for errors.',
    windows: [
      { cmd: 'chkdsk C:', shell: 'admin', note: 'Read-only scan' },
      { cmd: 'chkdsk C: /f', shell: 'admin', note: 'Fix errors (may need a reboot)' },
      { cmd: 'Get-PhysicalDisk | Select-Object FriendlyName,HealthStatus', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'sudo smartctl -H /dev/<disk>', shell: 'sudo', note: 'smartmontools package' },
      { cmd: 'lsblk -f', note: 'Disks, partitions and filesystems' },
    ],
    tags: ['chkdsk', 'fsck', 'smart', 'bad sectors'],
  },

  // ── System info ───────────────────────────────────────────────────
  {
    id: 'os-version',
    topic: 'System info',
    task: 'Show OS version and hardware summary',
    explain: 'Prints the operating system, version, build and basic hardware details.',
    windows: [
      { cmd: 'winver', shell: 'cmd', note: 'Version dialog' },
      { cmd: 'systeminfo', shell: 'cmd', note: 'OS, BIOS, RAM, hotfixes, network cards' },
    ],
    linux: [
      { cmd: 'cat /etc/os-release' },
      { cmd: 'uname -a', note: 'Kernel version' },
      { cmd: 'hostnamectl' },
    ],
    tags: ['version', 'build', 'kernel', 'distro', 'systeminfo'],
  },
  {
    id: 'hardware',
    topic: 'System info',
    task: 'Show CPU, disks and devices',
    explain: 'Lists the processor, drives and attached hardware.',
    windows: [
      { cmd: 'Get-CimInstance Win32_Processor | Select-Object Name,NumberOfCores', shell: 'PowerShell' },
      { cmd: 'devmgmt.msc', shell: 'cmd', note: 'Device Manager: look for yellow warnings' },
    ],
    linux: [{ cmd: 'lscpu' }, { cmd: 'lsblk' }, { cmd: 'lspci' }, { cmd: 'lsusb' }],
    tags: ['cpu', 'device', 'drivers', 'usb', 'pci'],
  },
  {
    id: 'hostname',
    topic: 'System info',
    task: 'Show the computer name and current user',
    explain: 'The machine\'s name on the network and the account you are signed in as.',
    windows: [{ cmd: 'hostname', shell: 'cmd' }, { cmd: 'whoami', shell: 'cmd' }],
    linux: [{ cmd: 'hostname' }, { cmd: 'whoami' }],
    tags: ['computer name', 'user', 'who am i'],
  },
  {
    id: 'env-vars',
    topic: 'System info',
    task: 'Show environment variables (PATH etc.)',
    explain: 'Prints environment variables. Useful when "command not found" means a folder is missing from PATH.',
    windows: [
      { cmd: 'set', shell: 'cmd' },
      { cmd: 'echo %PATH%', shell: 'cmd' },
      { cmd: '$env:Path -split ";"', shell: 'PowerShell', note: 'One PATH entry per line' },
    ],
    linux: [{ cmd: 'env' }, { cmd: 'echo $PATH | tr ":" "\\n"', note: 'One PATH entry per line' }],
    tags: ['path', 'env', 'variable', 'command not found'],
  },
  {
    id: 'which',
    topic: 'System info',
    task: 'Find where a command is installed',
    explain: 'Shows the full path of the program that runs when you type a command name.',
    windows: [{ cmd: 'where <command>', shell: 'cmd' }, { cmd: 'Get-Command <command>', shell: 'PowerShell' }],
    linux: [{ cmd: 'which <command>' }, { cmd: 'type -a <command>', note: 'Every match, including aliases' }],
    tags: ['where', 'which', 'path'],
  },
  {
    id: 'system-files',
    topic: 'System info',
    task: 'Repair system files / update packages',
    explain: 'Windows: checks and repairs corrupted system files. Linux: brings installed packages up to date.',
    windows: [
      { cmd: 'sfc /scannow', shell: 'admin' },
      { cmd: 'DISM /Online /Cleanup-Image /RestoreHealth', shell: 'admin', note: 'Run before sfc if sfc cannot repair' },
    ],
    linux: [
      { cmd: 'sudo apt update && sudo apt upgrade', shell: 'sudo', note: 'Debian / Ubuntu' },
      { cmd: 'sudo dnf upgrade', shell: 'sudo', note: 'Fedora / RHEL' },
    ],
    tags: ['sfc', 'dism', 'corrupt', 'repair', 'apt', 'dnf', 'update'],
  },

  // ── Services & logs ───────────────────────────────────────────────
  {
    id: 'services',
    topic: 'Services & logs',
    task: 'Check if a service is running',
    explain: 'Shows a background service\'s state (running, stopped, failed).',
    windows: [
      { cmd: 'sc query <service>', shell: 'cmd' },
      { cmd: 'Get-Service <name>*', shell: 'PowerShell' },
      { cmd: 'services.msc', shell: 'cmd', note: 'Services window' },
    ],
    linux: [
      { cmd: 'systemctl status <service>' },
      { cmd: 'systemctl --failed', note: 'Every service that failed' },
    ],
    tags: ['systemctl', 'service', 'daemon', 'sc'],
  },
  {
    id: 'restart-service',
    topic: 'Services & logs',
    task: 'Start, stop or restart a service',
    explain: 'Restarts a background service, often the quickest fix after a config change.',
    windows: [
      { cmd: 'Restart-Service <name>', shell: 'admin' },
      { cmd: 'net stop <service> && net start <service>', shell: 'admin' },
    ],
    linux: [
      { cmd: 'sudo systemctl restart <service>', shell: 'sudo' },
      { cmd: 'sudo systemctl enable --now <service>', shell: 'sudo', note: 'Start now and at every boot' },
    ],
    tags: ['restart', 'start', 'stop', 'enable'],
  },
  {
    id: 'system-logs',
    topic: 'Services & logs',
    task: 'Read system and error logs',
    explain: 'Shows recent system events and errors. Start here after a crash, failed boot or service failure.',
    windows: [
      { cmd: 'eventvwr.msc', shell: 'cmd', note: 'Event Viewer: Windows Logs → System / Application' },
      { cmd: 'Get-WinEvent -LogName System -MaxEvents 50 | Where-Object Level -le 2', shell: 'PowerShell', note: 'Recent critical and error events' },
    ],
    linux: [
      { cmd: 'journalctl -p err -b', note: 'Errors since the last boot' },
      { cmd: 'journalctl -u <service> -n 100 --no-pager', note: 'One service\'s log' },
      { cmd: 'journalctl -f', note: 'Follow live' },
      { cmd: 'sudo dmesg -T | tail -50', shell: 'sudo', note: 'Kernel and hardware messages' },
    ],
    tags: ['event viewer', 'journalctl', 'dmesg', 'crash', 'error log', 'syslog'],
  },
  {
    id: 'scheduled',
    topic: 'Services & logs',
    task: 'List scheduled tasks / cron jobs',
    explain: 'Shows jobs that run automatically on a schedule.',
    windows: [
      { cmd: 'schtasks /query /fo LIST /v', shell: 'cmd' },
      { cmd: 'taskschd.msc', shell: 'cmd', note: 'Task Scheduler' },
    ],
    linux: [
      { cmd: 'crontab -l', note: 'Your cron jobs' },
      { cmd: 'ls /etc/cron.*', note: 'System cron folders' },
      { cmd: 'systemctl list-timers' },
    ],
    tags: ['cron', 'schtasks', 'timer', 'schedule'],
  },
  {
    id: 'reboot',
    topic: 'Services & logs',
    task: 'Restart or shut down',
    explain: 'Restarts or powers off the machine from the command line.',
    windows: [
      { cmd: 'shutdown /r /t 0', shell: 'cmd', note: 'Restart now' },
      { cmd: 'shutdown /s /t 0', shell: 'cmd', note: 'Shut down now' },
    ],
    linux: [{ cmd: 'sudo reboot', shell: 'sudo' }, { cmd: 'sudo shutdown -h now', shell: 'sudo' }],
    tags: ['restart', 'shutdown', 'reboot'],
  },

  // ── Users & permissions ───────────────────────────────────────────
  {
    id: 'file-perms',
    topic: 'Users & permissions',
    task: 'Check and change file permissions',
    explain: 'Shows who can read or write a file. Fixes "Access denied" / "Permission denied" errors.',
    windows: [
      { cmd: 'icacls <path>', shell: 'cmd' },
      { cmd: 'icacls <path> /grant <user>:F', shell: 'admin', note: 'F = full control' },
    ],
    linux: [
      { cmd: 'ls -l <path>' },
      { cmd: 'chmod 644 <file>', note: 'See the chmod calculator tool' },
      { cmd: 'sudo chown <user>:<group> <path>', shell: 'sudo' },
    ],
    tags: ['permission denied', 'access denied', 'chmod', 'chown', 'icacls', 'acl'],
  },
  {
    id: 'users',
    topic: 'Users & permissions',
    task: 'List users and groups',
    explain: 'Shows local accounts and which groups (e.g. Administrators, sudo) a user belongs to.',
    windows: [
      { cmd: 'net user', shell: 'cmd' },
      { cmd: 'net localgroup Administrators', shell: 'cmd' },
      { cmd: 'whoami /groups', shell: 'cmd' },
    ],
    linux: [{ cmd: 'id <user>' }, { cmd: 'getent passwd' }, { cmd: 'groups <user>' }],
    tags: ['account', 'group', 'admin', 'sudo'],
  },
  {
    id: 'logged-in',
    topic: 'Users & permissions',
    task: 'See who is logged in',
    explain: 'Lists users signed in now and recent sign-ins.',
    windows: [{ cmd: 'query user', shell: 'cmd' }],
    linux: [{ cmd: 'who' }, { cmd: 'last -n 20', note: 'Recent sign-ins' }],
    tags: ['session', 'login', 'who'],
  },
  {
    id: 'run-as-admin',
    topic: 'Users & permissions',
    task: 'Run a command as administrator',
    explain: 'Many fixes need elevated rights. This is how to get them.',
    windows: [
      { cmd: 'Start-Process powershell -Verb RunAs', shell: 'PowerShell', note: 'Opens an elevated PowerShell' },
      { cmd: 'runas /user:<user> cmd', shell: 'cmd' },
    ],
    linux: [{ cmd: 'sudo <command>' }, { cmd: 'sudo -i', note: 'Root shell; exit when done' }],
    tags: ['sudo', 'admin', 'elevated', 'root', 'runas'],
  },
];

export const COMMANDS: CommandEntry[] = [...BASE_COMMANDS, ...MORE_COMMANDS];

export const PLAYBOOKS: Playbook[] = [
  {
    id: 'no-internet',
    title: 'No internet',
    symptom: 'Nothing loads, or the network icon shows no internet.',
    steps: [
      { title: 'Do I have an IP address and a gateway?', why: '169.254.x.x or no gateway = DHCP / cable / Wi-Fi problem.', entryIds: ['ip-config'] },
      { title: 'Can I reach the router?', why: 'Ping the default gateway. Fails = local network problem.', entryIds: ['ping'] },
      { title: 'Can I reach the internet by IP?', why: 'ping 8.8.8.8 or 1.1.1.1. Works = internet is fine, so suspect DNS.', entryIds: ['ping'] },
      { title: 'Does DNS answer?', why: 'nslookup google.com. Fails while ping by IP works = DNS problem.', entryIds: ['dns-lookup', 'dns-flush'] },
      { title: 'Still stuck: renew and reset', why: 'Get a fresh address, then reset the stack as a last resort.', entryIds: ['renew-ip', 'reset-stack'] },
    ],
  },
  {
    id: 'site-down',
    title: 'A website or API is not loading',
    symptom: 'Other sites work, but one site or service fails or times out.',
    steps: [
      { title: 'Does the name resolve?', why: 'Wrong or missing IP = DNS record or hosts file problem.', entryIds: ['dns-lookup', 'hosts-file'] },
      { title: 'Is the port open?', why: 'Refused = service down. Timeout = firewall.', entryIds: ['test-port'] },
      { title: 'What does the server answer?', why: 'The HTTP status code says whose fault it is.', entryIds: ['http-check'] },
      { title: 'Is the certificate valid?', why: 'Expired or wrong-name certificates break HTTPS.', entryIds: ['tls-check'] },
      { title: 'Where does the route break?', why: 'If the server is far away, find the hop where traffic stops.', entryIds: ['traceroute'] },
    ],
  },
  {
    id: 'port-in-use',
    title: '"Port already in use" when starting an app',
    symptom: 'EADDRINUSE, "address already in use" or "only one usage of each socket address".',
    steps: [
      { title: 'Find who holds the port', why: 'Get the PID of the process listening on it.', entryIds: ['port-owner'] },
      { title: 'Decide: stop it or change your port', why: 'Often an old copy of your own app is still running.', entryIds: ['processes', 'kill'] },
    ],
  },
  {
    id: 'cannot-connect-server',
    title: 'Cannot connect to my server / service',
    symptom: 'Your app runs on a server or VM but other machines cannot reach it.',
    steps: [
      { title: 'Is the service running?', why: 'Check its status and recent log lines.', entryIds: ['services', 'system-logs'] },
      { title: 'Is it listening on the right address?', why: '127.0.0.1 only accepts local connections; it must listen on 0.0.0.0 or the server IP.', entryIds: ['listening-ports'] },
      { title: 'Is the firewall letting it in?', why: 'Open the port on the server firewall (and any cloud security group).', entryIds: ['firewall'] },
      { title: 'Test from the other machine', why: 'Confirm the port answers from outside.', entryIds: ['test-port'] },
    ],
  },
  {
    id: 'slow-machine',
    title: 'Computer or server is slow',
    symptom: 'Everything is sluggish, fans are loud, or requests take a long time.',
    steps: [
      { title: 'What is using CPU and memory?', why: 'One runaway process is the usual cause.', entryIds: ['top', 'memory'] },
      { title: 'Is the disk full?', why: 'A full disk makes apps hang or crash.', entryIds: ['disk-free'] },
      { title: 'Any errors in the logs?', why: 'Disk or driver errors show up here first.', entryIds: ['system-logs'] },
      { title: 'How long since the last reboot?', why: 'Long uptimes can hide leaks; a restart may be the quickest fix.', entryIds: ['uptime', 'reboot'] },
    ],
  },
  {
    id: 'disk-full',
    title: 'Disk full / "No space left on device"',
    symptom: 'Writes fail, downloads stop, or databases refuse to start.',
    steps: [
      { title: 'Which drive is full?', why: 'On Linux also check inodes: full inodes give the same error.', entryIds: ['disk-free'] },
      { title: 'What is taking the space?', why: 'Usually logs, caches, Docker images or old downloads.', entryIds: ['big-folders'] },
      { title: 'Check the disk itself', why: 'Rule out a failing drive.', entryIds: ['disk-health'] },
    ],
  },
  {
    id: 'permission-denied',
    title: '"Access denied" / "Permission denied"',
    symptom: 'A command or app cannot read or write a file or folder.',
    steps: [
      { title: 'Who am I running as?', why: 'Compare your user and groups with the file owner.', entryIds: ['hostname', 'users'] },
      { title: 'Who may access the file?', why: 'Check and fix the file permissions.', entryIds: ['file-perms'] },
      { title: 'Does it need admin rights?', why: 'System folders and ports below 1024 need elevation.', entryIds: ['run-as-admin'] },
    ],
  },
];
