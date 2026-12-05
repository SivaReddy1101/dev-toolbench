/**
 * Worked examples for the troubleshooting commands: a real command line, a short sample of
 * what it prints (illustrative values), and how to read it.
 */
import type { OsName } from './troubleshooting-commands';
import { MORE_EXAMPLES } from './troubleshooting-more';

export interface CommandExample {
  os: OsName;
  cmd: string;
  output?: string;
  meaning: string;
}

const W = (cmd: string, output: string | undefined, meaning: string): CommandExample => ({ os: 'windows', cmd, output, meaning });
const L = (cmd: string, output: string | undefined, meaning: string): CommandExample => ({ os: 'linux', cmd, output, meaning });

const BASE_EXAMPLES: Record<string, CommandExample[]> = {
  'ip-config': [
    W('ipconfig', `Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . . . : 192.168.1.23
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.1.1`, 'The PC is 192.168.1.23 on a /24 network and reaches the internet through the router at 192.168.1.1.'),
    W('ipconfig /all | findstr /i "DNS Servers DHCP Physical"', `   Physical Address. . . . . . . . . : 3C-52-82-1A-7B-90
   DHCP Enabled. . . . . . . . . . . : Yes
   DNS Servers . . . . . . . . . . . : 192.168.1.1`, 'Filter the long output to the lines you care about: MAC address, whether DHCP is used, and which DNS server answers names.'),
    L('ip -br addr', `lo     UNKNOWN  127.0.0.1/8
eth0   UP       10.0.2.15/24 fe80::a00:27ff:fe4e:66a1/64`, '-br prints one line per interface: eth0 is up with 10.0.2.15.'),
    L('ip route | grep default', 'default via 10.0.2.2 dev eth0 proto dhcp metric 100', 'The gateway is 10.0.2.2, reached through eth0, learned from DHCP.'),
  ],
  ping: [
    W('ping -n 4 8.8.8.8', `Reply from 8.8.8.8: bytes=32 time=14ms TTL=117
Reply from 8.8.8.8: bytes=32 time=13ms TTL=117
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)`, 'Internet reachable by IP, ~14 ms away, no loss. Next try a name (ping google.com) to test DNS.'),
    W('ping -t 192.168.1.1', 'Request timed out.\nReply from 192.168.1.1: bytes=32 time=2ms TTL=64', 'Leave it running while you move around or wiggle a cable; timeouts show when the link drops. Stop with Ctrl+C.'),
    L('ping -c 5 -i 0.2 example.com', `5 packets transmitted, 5 received, 0% packet loss, time 812ms
rtt min/avg/max/mdev = 11.2/12.0/13.4/0.8 ms`, '-i 0.2 sends every 0.2 s. mdev is jitter: small means a steady connection.'),
    L('ping -c 3 -M do -s 1472 example.com', 'ping: local error: message too long, mtu=1400', 'Tests the path MTU: 1472 + 28 header bytes = 1500. An error means a smaller MTU somewhere (common with VPNs).'),
  ],
  traceroute: [
    W('tracert -d -h 15 example.com', `  1    1 ms    1 ms    1 ms  192.168.1.1
  2    9 ms    8 ms    9 ms  100.64.0.1
  3     *        *        *     Request timed out.
  4   14 ms   13 ms   14 ms  93.184.216.34`, 'Hop 3 ignoring probes is normal because later hops answer. If every hop after one point shows *, the problem starts there.'),
    L('mtr -rwc 20 example.com', `HOST                Loss%  Snt   Last   Avg  Best  Wrst
1. 192.168.1.1       0.0%   20    0.9   1.0   0.8   1.4
2. 100.64.0.1       15.0%   20    9.8  10.2   8.9  22.1
3. 93.184.216.34     0.0%   20   13.9  14.1  13.5  15.0`, 'Loss on a middle hop but 0% at the end is just that router de-prioritising probes. Loss that continues to the last hop is real.'),
  ],
  routes: [
    W('route print -4', `Network Destination   Netmask     Gateway       Interface     Metric
          0.0.0.0       0.0.0.0   192.168.1.1   192.168.1.23     35
         10.8.0.0   255.255.0.0      10.8.0.1       10.8.0.6      5`, 'Internet traffic goes to 192.168.1.1; 10.8.x.x goes into the VPN. The lower metric wins when two routes match.'),
    L('ip route get 8.8.8.8', '8.8.8.8 via 10.0.2.2 dev eth0 src 10.0.2.15 uid 1000', 'Shows exactly which gateway and interface would carry traffic to that address.'),
  ],
  arp: [
    W('arp -a | findstr 192.168.1.1', '  192.168.1.1           f4-92-bf-12-34-56     dynamic', 'The router\'s MAC address. If it changes unexpectedly, another device may be claiming the router\'s IP.'),
    L('ip neigh show dev eth0', '10.0.2.2 lladdr 52:54:00:12:35:02 REACHABLE', 'REACHABLE = recently confirmed. FAILED means no answer from that IP on the local network.'),
  ],
  'renew-ip': [
    W('ipconfig /release && ipconfig /renew', '   IPv4 Address. . . . . . . . . . . : 192.168.1.37', 'A new lease was received. If it stays 169.254.x.x, the router (DHCP server) is not answering.'),
    L('sudo dhclient -v -r eth0 && sudo dhclient -v eth0', 'DHCPACK of 10.0.2.15 from 10.0.2.2\nbound to 10.0.2.15 -- renewal in 41022 seconds.', '-v shows the DHCP conversation, useful to see if any server replies at all.'),
  ],
  'reset-stack': [
    W('netsh winsock reset', 'Successfully reset the Winsock Catalog.\nYou must restart the computer in order to complete the reset.', 'Fixes broken network settings left by VPNs or security software. Restart afterwards.'),
    L('sudo systemctl restart NetworkManager && nmcli general status', 'STATE      CONNECTIVITY  WIFI-HW  WIFI\nconnected  full          enabled  enabled', 'CONNECTIVITY "full" means the machine reached the internet check after the restart.'),
  ],
  wifi: [
    W('netsh wlan show interfaces | findstr /i "SSID Signal Channel Receive"', `    SSID                   : HomeNet
    Channel                : 36
    Receive rate (Mbps)    : 866.7
    Signal                 : 62%`, 'Signal 62% is fair. Below ~50% expect drops; move closer or switch to 5 GHz/2.4 GHz.'),
    L('nmcli -f SSID,CHAN,SIGNAL,SECURITY dev wifi list', `SSID       CHAN  SIGNAL  SECURITY
HomeNet    36    62      WPA2
Neighbour  6     78      WPA2`, 'Lists networks with channel and strength; many networks on your channel means interference.'),
  ],
  'dns-lookup': [
    W('nslookup example.com 1.1.1.1', `Server:  one.one.one.one
Address:  1.1.1.1
Name:    example.com
Addresses:  2606:2800:21f:cb07:6820:80da:af6b:8b2c
          93.184.216.34`, 'Asks Cloudflare\'s DNS directly. If this works but plain nslookup example.com fails, your configured DNS server is the problem.'),
    W('Resolve-DnsName example.com -Type A -DnsOnly', 'Name          Type   TTL   Section    IPAddress\n----          ----   ---   -------    ---------\nexample.com   A      3600  Answer     93.184.216.34', '-DnsOnly skips the hosts file and cache, so you see what DNS really says.'),
    L('dig +short example.com', '93.184.216.34', 'Just the answer. Empty output means no A record.'),
    L('dig example.com | grep -E "status|Query time|SERVER"', ';; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 4242\n;; Query time: 12 msec\n;; SERVER: 127.0.0.53#53(127.0.0.53)', 'status NXDOMAIN = name does not exist; SERVFAIL = the DNS server failed; NOERROR with no answer = no record of that type.'),
  ],
  'dns-records': [
    W('nslookup -type=MX gmail.com', 'gmail.com  MX preference = 5, mail exchanger = gmail-smtp-in.l.google.com', 'Mail for the domain is delivered to these servers; lower preference is tried first.'),
    L('dig +short TXT example.com', '"v=spf1 -all"', 'TXT records hold SPF, DKIM and domain-verification values.'),
    L('dig +short CNAME www.github.com', 'github.com.', 'www.github.com is an alias for github.com.'),
  ],
  'dns-flush': [
    W('ipconfig /flushdns', 'Successfully flushed the DNS Resolver Cache.', 'Run after changing a DNS record or the hosts file so the PC asks again.'),
    L('sudo resolvectl flush-caches && resolvectl statistics | grep -i "current cache size"', '  Current Cache Size: 0', 'Cache is empty; the next lookup goes to the DNS server.'),
  ],
  'hosts-file': [
    W('type C:\\Windows\\System32\\drivers\\etc\\hosts | findstr /v "^#"', '127.0.0.1   myapp.local\n10.0.0.50   api.example.com', 'Shows active entries only. Here api.example.com is forced to 10.0.0.50, which would override real DNS.'),
    L('grep -v "^#" /etc/hosts', '127.0.0.1 localhost\n127.0.1.1 myserver', 'Lines here win over DNS for those names.'),
  ],
  'listening-ports': [
    W('netstat -ano | findstr LISTENING | findstr ":80 :443 :3000"', '  TCP    0.0.0.0:443     0.0.0.0:0   LISTENING   4120\n  TCP    127.0.0.1:3000  0.0.0.0:0   LISTENING   9876', '443 is open to the network; 3000 only to this PC (127.0.0.1). The last number is the PID.'),
    L('sudo ss -tlnp', `State   Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN  0      511    0.0.0.0:80          0.0.0.0:*     users:(("nginx",pid=812,fd=6))
LISTEN  0      4096   127.0.0.1:5432      0.0.0.0:*     users:(("postgres",pid=640,fd=7))`, 'nginx accepts connections from anywhere on port 80; PostgreSQL only from this machine.'),
  ],
  'port-owner': [
    W('netstat -ano | findstr :8080', '  TCP    0.0.0.0:8080   0.0.0.0:0   LISTENING   15220', 'PID 15220 holds port 8080. Next: tasklist /fi "PID eq 15220" to get its name.'),
    W('tasklist /fi "PID eq 15220"', 'Image Name    PID   Session Name  Mem Usage\njava.exe    15220   Console       412,332 K', 'An old Java process is still running; stop it with taskkill /PID 15220 /F.'),
    L('sudo lsof -i :8080', 'COMMAND   PID  USER  FD  TYPE DEVICE SIZE/OFF NODE NAME\nnode    31337  dev   23u IPv6 123456      0t0  TCP *:8080 (LISTEN)', 'A node process (PID 31337) owns 8080.'),
  ],
  'test-port': [
    W('Test-NetConnection db.example.com -Port 5432', 'ComputerName     : db.example.com\nRemoteAddress    : 10.0.3.12\nTcpTestSucceeded : True', 'The port is reachable. False plus a ping that works usually means a firewall or the service is down.'),
    L('nc -zv -w 3 db.example.com 5432', 'Connection to db.example.com (10.0.3.12) 5432 port [tcp/postgresql] succeeded!', '-w 3 gives up after 3 s. "Connection refused" = nothing listening; "timed out" = filtered by a firewall.'),
  ],
  connections: [
    W('netstat -ano | find /c "ESTABLISHED"', '57', 'Counts open connections. Thousands may mean a leak or an attack.'),
    L('ss -s', 'TCP:   214 (estab 57, closed 120, orphaned 0, timewait 118)', 'Many TIME-WAIT is normal for busy web servers; growing "estab" without limit is not.'),
  ],
  firewall: [
    W('Get-NetFirewallRule -DisplayName "*SQL*" | Select DisplayName,Enabled,Direction,Action', 'DisplayName  Enabled Direction Action\nSQL Server   True    Inbound   Allow', 'Find existing rules by name before adding a duplicate.'),
    L('sudo ufw status numbered', 'Status: active\n     To                         Action      From\n[ 1] 22/tcp                     ALLOW IN    Anywhere\n[ 2] 443                        ALLOW IN    Anywhere', 'Only SSH and HTTPS are open. Remove a rule with sudo ufw delete 2.'),
  ],
  'http-check': [
    W('curl -sS -o NUL -w "%{http_code} %{time_total}s\\n" https://example.com', '200 0.183421s', 'Status 200 in 0.18 s. (NUL is Windows\' /dev/null.)'),
    L('curl -sSIL https://example.com | grep -iE "^HTTP|^location"', 'HTTP/2 301\nlocation: https://www.example.com/\nHTTP/2 200', '-L follows redirects so you see each hop and the final status.'),
    L('curl -v --resolve example.com:443:203.0.113.10 https://example.com', '* Connected to example.com (203.0.113.10) port 443', 'Tests one specific server behind a load balancer without changing DNS.'),
  ],
  'tls-check': [
    W('curl -vI https://example.com 2>&1 | findstr /i "expire subject issuer"', '*  subject: CN=www.example.org\n*  expire date: Mar  1 23:59:59 2026 GMT\n*  issuer: C=US; O=DigiCert Inc', 'Check the expiry date and that the subject matches the name you used.'),
    L('echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -dates', 'notBefore=Jan 13 00:00:00 2026 GMT\nnotAfter=Mar  1 23:59:59 2026 GMT', 'notAfter in the past = expired certificate; browsers will refuse it.'),
  ],
  ssh: [
    W('ssh -i C:\\Users\\me\\.ssh\\id_ed25519 deploy@203.0.113.10', 'deploy@web01:~$', 'Log in with a specific key file.'),
    L('ssh -v deploy@203.0.113.10 2>&1 | grep -iE "Offering|denied|Authenticated"', 'debug1: Offering public key: /home/me/.ssh/id_ed25519\ndeploy@203.0.113.10: Permission denied (publickey).', 'The server rejected your key: add the .pub key to ~/.ssh/authorized_keys on the server.'),
    L('ssh -L 5433:localhost:5432 deploy@203.0.113.10', undefined, 'Tunnel: connect to localhost:5433 on your machine to reach PostgreSQL on the server.'),
  ],
  download: [
    W('curl -L -o installer.exe https://example.com/download/latest', '  % Total    % Received ... 100 52.1M  100 52.1M', '-L follows redirects; -o names the file.'),
    L('wget -c https://example.com/big.iso', '2026-12-05 10:00:01 (11.2 MB/s) - ‘big.iso’ saved', '-c resumes a download that was interrupted.'),
  ],
  'public-ip': [
    W('curl -s https://ifconfig.me', '203.0.113.77', 'The address websites see. If it differs from what you expect, a VPN or proxy is in the way.'),
    L('curl -s -4 https://ifconfig.me; echo; curl -s -6 https://ifconfig.me', '203.0.113.77\n2001:db8:85a3::8a2e:370:7334', 'Your public IPv4 and IPv6 addresses.'),
  ],
  processes: [
    W('tasklist /fi "imagename eq chrome.exe" /fo table', 'Image Name   PID Session Name  Mem Usage\nchrome.exe  9012 Console       312,044 K\nchrome.exe  9180 Console        98,416 K', 'Every Chrome process with its memory use.'),
    L('ps -eo pid,user,%cpu,%mem,cmd --sort=-%cpu | head -5', '  PID USER  %CPU %MEM CMD\n 2211 www   93.0  4.1 php-fpm: pool www', 'php-fpm is using almost a whole CPU core.'),
  ],
  top: [
    W('Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 Name,Id,CPU,@{n="MB";e={[int]($_.WS/1MB)}}', 'Name     Id     CPU   MB\nMsMpEng 4120  1820.4  310\nchrome  9012   902.1  305', 'CPU is total seconds used since start; MB is current memory.'),
    L('top -b -n 1 -o %MEM | head -12', 'MiB Mem :  15890.6 total,    412.8 free,  14102.3 used\n  PID USER  %CPU %MEM COMMAND\n 3021 app    2.0 61.3 java', 'java uses 61% of memory, so it is the first suspect when the machine swaps.'),
  ],
  kill: [
    W('taskkill /IM notepad.exe /T /F', 'SUCCESS: The process with PID 7716 (child process of PID 1220) has been terminated.', '/T also ends child processes; /F forces.'),
    L('pkill -f "python manage.py runserver"', undefined, '-f matches the whole command line, so you can stop one specific script.'),
    L('kill -TERM 31337; sleep 5; kill -0 31337 && kill -9 31337', undefined, 'Ask nicely first, wait, and force only if it is still alive.'),
  ],
  memory: [
    W('Get-CimInstance Win32_OperatingSystem | Select @{n="FreeGB";e={[math]::Round($_.FreePhysicalMemory/1MB,1)}},@{n="TotalGB";e={[math]::Round($_.TotalVisibleMemorySize/1MB,1)}}', 'FreeGB TotalGB\n------ -------\n   3.2    15.8', '3.2 GB of 15.8 GB free.'),
    L('free -h', '               total   used   free  shared  buff/cache  available\nMem:            15Gi   9.1Gi  412Mi   210Mi     6.0Gi      5.9Gi\nSwap:          2.0Gi   1.4Gi  600Mi', 'Look at "available" (5.9 Gi), not "free". Heavy swap use means real memory pressure.'),
  ],
  uptime: [
    W('(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime | Select Days,Hours,Minutes', 'Days Hours Minutes\n---- ----- -------\n  23     4      17', 'Up for 23 days; pending Windows updates may need a restart.'),
    L('uptime', ' 10:02:11 up 41 days,  3:12,  2 users,  load average: 7.85, 6.10, 4.02', 'With nproc = 4, a load of 7.85 means work is queuing, and rising (7.85 > 4.02).'),
  ],
  'disk-free': [
    W('Get-PSDrive C | Select Used,Free', '        Used         Free\n        ----         ----\n 486012334080  25769803776', '25.7 GB free of ~512 GB: about 95% full, so clean up soon.'),
    L('df -hT -x tmpfs -x devtmpfs', 'Filesystem Type  Size  Used Avail Use% Mounted on\n/dev/sda1  ext4   50G   48G  2.0G  96% /', 'Root is 96% full. Logs, Docker and package caches are the usual culprits.'),
  ],
  'big-folders': [
    W('Get-ChildItem C:\\Users\\me -Directory | ForEach-Object { [pscustomobject]@{Folder=$_.Name; GB=[math]::Round((Get-ChildItem $_.FullName -Recurse -File -EA 0 | Measure-Object Length -Sum).Sum/1GB,2)} } | Sort GB -Desc | Select -First 5', 'Folder     GB\nDownloads  38.2\nAppData    21.7', 'Folder sizes under your profile, biggest first.'),
    L('sudo du -xh --max-depth=1 /var | sort -h | tail -5', '1.2G /var/cache\n9.8G /var/lib\n14G  /var/log\n25G  /var', '/var/log is 14 GB; rotate or clean old logs (journalctl --vacuum-size=500M).'),
  ],
  'find-file': [
    W('dir /s /b C:\\Projects\\*.env', 'C:\\Projects\\api\\.env\nC:\\Projects\\web\\.env', '/s searches subfolders, /b prints just paths.'),
    L('find ~/projects -name "*.log" -mtime -1 -size +10M', '/home/me/projects/api/logs/app.log', 'Log files changed in the last day and bigger than 10 MB.'),
  ],
  'search-text': [
    W('Select-String -Path .\\logs\\*.log -Pattern "ERROR" -Context 0,2 | Select -Last 3', 'logs\\app.log:812:2026-12-05 09:14:03 ERROR Connection refused\n  2026-12-05 09:14:03   at Db.Connect()', 'Last 3 errors with 2 lines of context after each.'),
    L('grep -rn --include="*.py" "TODO" src/ | wc -l', '42', 'Counts TODOs in Python files under src.'),
  ],
  'tail-log': [
    W('Get-Content .\\app.log -Tail 20 -Wait | Select-String "ERROR"', undefined, 'Follows the log live, showing only error lines.'),
    L('tail -F /var/log/nginx/error.log | grep --line-buffered -i "upstream"', undefined, '-F keeps following even when the log file is rotated.'),
  ],
  'disk-health': [
    W('Get-PhysicalDisk | Select FriendlyName,MediaType,HealthStatus,OperationalStatus', 'FriendlyName       MediaType HealthStatus OperationalStatus\nSamsung SSD 980    SSD       Healthy      OK', 'Anything other than Healthy/OK: back up now.'),
    L('sudo smartctl -H -A /dev/nvme0 | grep -iE "result|percentage used|media"', 'SMART overall-health self-assessment test result: PASSED\nPercentage Used: 7%\nMedia and Data Integrity Errors: 0', 'SSD is 7% through its rated life with no errors.'),
  ],
  'os-version': [
    W('systeminfo | findstr /B /C:"OS Name" /C:"OS Version"', 'OS Name:     Microsoft Windows 11 Pro\nOS Version:  10.0.26100 N/A Build 26100', 'Exact Windows edition and build.'),
    L('cat /etc/os-release | head -4; uname -r', 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\n6.8.0-49-generic', 'Distribution and kernel version.'),
  ],
  hardware: [
    W('Get-CimInstance Win32_Processor | Select Name,NumberOfCores,NumberOfLogicalProcessors', 'Name                          NumberOfCores NumberOfLogicalProcessors\nIntel(R) Core(TM) i7-1265U    10            12', '10 physical cores, 12 threads.'),
    L('lscpu | grep -E "Model name|^CPU\\(s\\)"; lsblk -d -o NAME,SIZE,MODEL', 'CPU(s):        8\nModel name:    AMD Ryzen 7 5700U\nNAME   SIZE MODEL\nnvme0n1 477G WD SN530', 'CPU and disks at a glance.'),
  ],
  hostname: [
    W('hostname && whoami /upn', 'LAPTOP-7Q2\nme@corp.example.com', 'Machine name and the signed-in account.'),
    L('hostnamectl --static; id -un', 'web01\ndeploy', 'Server name and current user.'),
  ],
  'env-vars': [
    W('$env:Path -split ";" | Select-String "node"', 'C:\\Program Files\\nodejs\\', 'Confirms Node is on PATH; if missing, "node is not recognized" errors follow.'),
    L('printenv | grep -i proxy', 'HTTPS_PROXY=http://proxy.corp:3128', 'A proxy variable can explain why curl or pip behave differently from the browser.'),
  ],
  which: [
    W('where python', 'C:\\Users\\me\\AppData\\Local\\Programs\\Python\\Python312\\python.exe\nC:\\Users\\me\\AppData\\Local\\Microsoft\\WindowsApps\\python.exe', 'Two pythons: the first one listed runs. The WindowsApps one is the Store stub.'),
    L('type -a python3', 'python3 is /usr/local/bin/python3\npython3 is /usr/bin/python3', 'Shows which python3 wins and what it hides.'),
  ],
  'system-files': [
    W('sfc /scannow', 'Windows Resource Protection found corrupt files and successfully repaired them.', 'If it cannot repair, run DISM /Online /Cleanup-Image /RestoreHealth and then sfc again.'),
    L('sudo apt update && apt list --upgradable 2>/dev/null | head -5', 'openssl/noble-updates 3.0.13-0ubuntu3.4 amd64 [upgradable from: 3.0.13-0ubuntu3.1]', 'Shows what would be upgraded before you run apt upgrade.'),
  ],
  services: [
    W('Get-Service | Where-Object {$_.Status -eq "Stopped" -and $_.StartType -eq "Automatic"}', 'Status   Name        DisplayName\nStopped  MSSQLSERVER SQL Server (MSSQLSERVER)', 'Automatic services that are not running are usually the broken ones.'),
    L('systemctl status nginx --no-pager -n 5', '● nginx.service - A high performance web server\n     Active: failed (Result: exit-code) since Thu 2026-12-05 09:58:12 UTC\n  nginx: [emerg] unknown directive "proxy_passs"', 'Failed because of a typo in the config; the last log lines say exactly where.'),
  ],
  'restart-service': [
    W('Restart-Service -Name Spooler -Force; Get-Service Spooler', 'Status   Name     DisplayName\nRunning  Spooler  Print Spooler', 'Restarting the print spooler fixes stuck print queues.'),
    L('sudo nginx -t && sudo systemctl reload nginx', 'nginx: configuration file /etc/nginx/nginx.conf test is successful', 'Test the config first, then reload without dropping connections.'),
  ],
  'system-logs': [
    W('Get-WinEvent -FilterHashtable @{LogName="System"; Level=1,2; StartTime=(Get-Date).AddHours(-24)} | Select -First 5 TimeCreated,ProviderName,Message', 'TimeCreated          ProviderName     Message\n12/05/2026 08:41:10  Microsoft-Windows-Kernel-Power  The system has rebooted without cleanly shutting down first.', 'Critical and error events of the last 24 hours. Kernel-Power 41 = unexpected power loss or crash.'),
    L('journalctl -u myapp --since "1 hour ago" -p warning --no-pager', 'Dec 05 09:58:01 web01 myapp[2211]: WARNING disk almost full', 'Warnings and worse from one service in the last hour.'),
  ],
  scheduled: [
    W('schtasks /query /fo LIST /tn "\\Backup\\Nightly" /v | findstr /i "Status Next Last Result"', 'Status:                 Ready\nNext Run Time:          12/06/2026 2:00:00 AM\nLast Run Time:          12/05/2026 2:00:00 AM\nLast Result:            0', 'Last Result 0 = success. Any other number is an error code from the task.'),
    L('grep CRON /var/log/syslog | tail -3', 'Dec 05 02:00:01 web01 CRON[3011]: (root) CMD (/usr/local/bin/backup.sh)', 'Proves the cron job started; check the script\'s own log for its result.'),
  ],
  reboot: [
    W('shutdown /r /t 300 /c "Restart for updates in 5 minutes"', undefined, 'Warns users and restarts in 5 minutes. Cancel with shutdown /a.'),
    L('sudo shutdown -r +5 "Rebooting for kernel update"', 'Reboot scheduled for Thu 2026-12-05 10:15:00 UTC', 'Cancel with sudo shutdown -c.'),
  ],
  'file-perms': [
    W('icacls "C:\\Data\\reports"', 'C:\\Data\\reports BUILTIN\\Administrators:(OI)(CI)(F)\n                CORP\\analysts:(OI)(CI)(RX)', 'Administrators: full control; analysts: read and execute. (OI)(CI) = inherited by files and folders inside.'),
    L('ls -l deploy.sh && chmod u+x deploy.sh && ls -l deploy.sh', '-rw-r--r-- 1 me me 812 Dec  5 10:00 deploy.sh\n-rwxr--r-- 1 me me 812 Dec  5 10:00 deploy.sh', 'Adds execute for the owner so ./deploy.sh can run.'),
  ],
  users: [
    W('net localgroup Administrators', 'Members\n-------------------------------------------------------------------------------\nAdministrator\nCORP\\Domain Admins\nme', 'Who has admin rights on this PC.'),
    L('id deploy', 'uid=1001(deploy) gid=1001(deploy) groups=1001(deploy),27(sudo),998(docker)', 'deploy can use sudo and Docker.'),
  ],
  'logged-in': [
    W('query user', ' USERNAME   SESSIONNAME  ID  STATE   IDLE TIME  LOGON TIME\n>me         console       1  Active      none   12/5/2026 8:40 AM', 'Active sessions; > marks yours.'),
    L('last -n 5 -a', 'deploy  pts/0  Thu Dec  5 09:12   still logged in  203.0.113.77', 'Recent logins with the address they came from.'),
  ],
  'run-as-admin': [
    W('Start-Process powershell -Verb RunAs -ArgumentList "-NoExit","-Command","ipconfig /flushdns"', undefined, 'Opens an elevated PowerShell (you confirm the UAC prompt) and runs the command in it.'),
    L('sudo -l', 'User deploy may run the following commands on web01:\n    (ALL : ALL) ALL', 'Lists what sudo lets you run.'),
  ],
};

export const EXAMPLES: Record<string, CommandExample[]> = { ...BASE_EXAMPLES, ...MORE_EXAMPLES };
