/**
 * More everyday tasks for the troubleshooting commands tool: finding and managing files, text
 * processing, archives, packages, scheduled jobs, Git and Docker. Each has worked examples.
 */
import type { CommandEntry } from './troubleshooting-commands';
import type { CommandExample } from './troubleshooting-examples';

const W = (cmd: string, output: string | undefined, meaning: string): CommandExample => ({ os: 'windows', cmd, output, meaning });
const L = (cmd: string, output: string | undefined, meaning: string): CommandExample => ({ os: 'linux', cmd, output, meaning });

export const MORE_TOPICS = ['Find & manage files', 'Text processing', 'Archives & transfer', 'Software & packages', 'Scheduling & shell', 'Git & Docker'] as const;

export const MORE_COMMANDS: CommandEntry[] = [
  // ── Find & manage files ──────────────────────────────────────────
  {
    id: 'find-by-ext',
    topic: 'Find & manage files',
    task: 'Find files by extension or name pattern (e.g. all .zip files)',
    explain: 'Searches a folder and all its sub-folders for files whose name matches a pattern such as *.zip or report-*.csv.',
    lookFor: 'Quote the pattern ("*.zip") so the shell does not expand it first. Use -iname / no case flag on Windows for case-insensitive matches.',
    windows: [
      { cmd: 'dir /s /b *.zip', shell: 'cmd', note: '/s = sub-folders, /b = bare list of paths' },
      { cmd: 'Get-ChildItem -Recurse -File -Filter *.zip', shell: 'PowerShell' },
      { cmd: 'Get-ChildItem -Recurse -File -Include *.zip,*.7z | Select-Object FullName, Length', shell: 'PowerShell', note: 'Several extensions, with sizes' },
    ],
    linux: [
      { cmd: 'find . -type f -name "*.zip"', note: '-type f = files only' },
      { cmd: 'find . -type f -iname "*.zip"', note: 'Case-insensitive (.ZIP too)' },
      { cmd: 'find . -type f \\( -name "*.zip" -o -name "*.tar.gz" \\)', note: 'Several patterns' },
      { cmd: 'find . -maxdepth 1 -type f -name "*.log"', note: 'Only this folder, no sub-folders' },
    ],
    tags: ['find', 'dir', 'get-childitem', 'extension', 'zip', 'search files', 'wildcard'],
  },
  {
    id: 'find-by-date',
    topic: 'Find & manage files',
    task: 'Find files changed recently (or older than N days)',
    explain: 'Lists files by their last-modified time: useful to see what a deployment changed, or which old logs can be cleaned up.',
    lookFor: '-mtime -1 means "less than 1 day ago", +30 means "more than 30 days ago".',
    windows: [
      { cmd: 'Get-ChildItem -Recurse -File | Where-Object LastWriteTime -gt (Get-Date).AddDays(-1)', shell: 'PowerShell', note: 'Changed in the last day' },
      { cmd: 'forfiles /p <path> /s /m *.log /d -30 /c "cmd /c echo @path @fdate"', shell: 'cmd', note: 'Older than 30 days' },
    ],
    linux: [
      { cmd: 'find . -type f -mtime -1', note: 'Changed in the last 24 hours' },
      { cmd: 'find . -type f -mmin -30', note: 'Changed in the last 30 minutes' },
      { cmd: 'find /var/log -type f -name "*.log" -mtime +30', note: 'Older than 30 days' },
      { cmd: 'ls -lt | head', note: 'Newest files in this folder first' },
    ],
    tags: ['mtime', 'modified', 'recent', 'old files', 'forfiles'],
  },
  {
    id: 'find-delete',
    topic: 'Find & manage files',
    task: 'Delete files that match a pattern (safely)',
    explain: 'Removes many files at once, for example old .tmp or .log files. Always list them first, then delete.',
    lookFor: 'Run the command without the delete part first and read the list. Deleted files do not go to the Recycle Bin.',
    windows: [
      { cmd: 'Get-ChildItem -Recurse -Filter *.tmp | Remove-Item -WhatIf', shell: 'PowerShell', note: '-WhatIf shows what would be deleted' },
      { cmd: 'Get-ChildItem -Recurse -Filter *.tmp | Remove-Item', shell: 'PowerShell' },
      { cmd: 'forfiles /p <path> /s /m *.log /d -30 /c "cmd /c del @path"', shell: 'cmd', note: 'Logs older than 30 days' },
    ],
    linux: [
      { cmd: 'find . -type f -name "*.tmp" -print', note: 'Check the list first' },
      { cmd: 'find . -type f -name "*.tmp" -delete' },
      { cmd: 'find /var/log/app -name "*.log" -mtime +30 -exec rm -v {} +', shell: 'sudo', note: 'Logs older than 30 days' },
    ],
    tags: ['delete', 'rm', 'remove-item', 'cleanup', 'del'],
  },
  {
    id: 'copy-move',
    topic: 'Find & manage files',
    task: 'Copy, move or mirror folders',
    explain: 'Copies files or whole folder trees. robocopy and rsync can resume and only copy what changed.',
    lookFor: 'robocopy /MIR and rsync --delete also DELETE files in the target that are not in the source.',
    windows: [
      { cmd: 'robocopy <source> <target> /E', shell: 'cmd', note: 'Copy folder with sub-folders' },
      { cmd: 'robocopy <source> <target> /MIR /R:2 /W:5 /LOG:copy.log', shell: 'cmd', note: 'Mirror; 2 retries; log file' },
      { cmd: 'Move-Item <path> <target>', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'cp -a <source>/ <target>/', note: '-a keeps permissions and times' },
      { cmd: 'rsync -avh --progress <source>/ <target>/' },
      { cmd: 'rsync -avh --delete <source>/ <target>/', note: 'Mirror (deletes extras in target)' },
      { cmd: 'mv <path> <target>' },
    ],
    tags: ['robocopy', 'rsync', 'cp', 'xcopy', 'mirror', 'backup'],
  },
  {
    id: 'count-files',
    topic: 'Find & manage files',
    task: 'Count files and total size in a folder',
    explain: 'Tells you how many files a folder holds and how much space they use.',
    windows: [
      { cmd: '(Get-ChildItem -Recurse -File | Measure-Object Length -Sum) | Select-Object Count, @{n="MB";e={[math]::Round($_.Sum/1MB,1)}}', shell: 'PowerShell' },
      { cmd: 'dir /s <path> | findstr "File(s)"', shell: 'cmd', note: 'Last line is the total' },
    ],
    linux: [
      { cmd: 'find . -type f | wc -l', note: 'Number of files' },
      { cmd: 'du -sh .', note: 'Total size' },
      { cmd: 'find . -type f -name "*.zip" | wc -l', note: 'Only .zip files' },
    ],
    tags: ['count', 'wc', 'measure-object', 'du', 'size'],
  },
  {
    id: 'file-hash-cmd',
    topic: 'Find & manage files',
    task: 'Check a file’s checksum (SHA-256 / MD5)',
    explain: 'Computes a file’s hash to confirm a download is complete and untouched, or that two files are identical.',
    lookFor: 'Compare with the checksum published by the vendor; one different character means a different file.',
    windows: [
      { cmd: 'certutil -hashfile <file> SHA256', shell: 'cmd' },
      { cmd: 'Get-FileHash <file> -Algorithm SHA256', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'sha256sum <file>' }, { cmd: 'md5sum <file>' }, { cmd: 'sha256sum -c SHA256SUMS', note: 'Check against a list' }],
    tags: ['checksum', 'sha256', 'md5', 'certutil', 'get-filehash', 'verify download'],
  },
  {
    id: 'symlink',
    topic: 'Find & manage files',
    task: 'Create a shortcut-style link (symlink)',
    explain: 'Makes a path that points to another file or folder, e.g. "current" → the latest release folder.',
    windows: [
      { cmd: 'mklink /D <link> <target-folder>', shell: 'admin cmd', note: 'Folder link' },
      { cmd: 'New-Item -ItemType SymbolicLink -Path <link> -Target <target>', shell: 'PowerShell (admin)' },
    ],
    linux: [{ cmd: 'ln -s <target> <link>' }, { cmd: 'ln -sfn <new-target> <link>', note: 'Repoint an existing link' }, { cmd: 'readlink -f <link>', note: 'Where does it point?' }],
    tags: ['ln', 'mklink', 'symlink', 'shortcut'],
  },

  // ── Text processing ──────────────────────────────────────────────
  {
    id: 'grep-recursive',
    topic: 'Text processing',
    task: 'Search inside files for text, with file names and line numbers',
    explain: 'Finds every line containing a word or pattern in a folder tree: config values, error codes, IDs.',
    lookFor: 'Add -i for case-insensitive, -w for whole words, -v to show lines that do NOT match.',
    windows: [
      { cmd: 'findstr /s /n /i "<text>" *.config', shell: 'cmd' },
      { cmd: 'Select-String -Path .\\*.log -Pattern "<text>" -SimpleMatch', shell: 'PowerShell' },
      { cmd: 'Get-ChildItem -Recurse -Include *.xml | Select-String "<text>"', shell: 'PowerShell', note: 'All sub-folders' },
    ],
    linux: [
      { cmd: 'grep -rn "<text>" .', note: '-r sub-folders, -n line numbers' },
      { cmd: 'grep -rn --include="*.xml" "<text>" .', note: 'Only .xml files' },
      { cmd: 'grep -rl "<text>" .', note: 'Only the file names' },
      { cmd: 'grep -E "ERROR|FATAL" app.log', note: 'Either word (regex)' },
    ],
    tags: ['grep', 'findstr', 'select-string', 'search text', 'regex'],
  },
  {
    id: 'count-lines',
    topic: 'Text processing',
    task: 'Count lines, or count matching lines',
    explain: 'How many lines a file has, or how many times an error appears in a log.',
    windows: [
      { cmd: '(Get-Content <file>).Count', shell: 'PowerShell' },
      { cmd: '(Select-String -Path <file> -Pattern "ERROR").Count', shell: 'PowerShell' },
      { cmd: 'find /c /v "" <file>', shell: 'cmd', note: 'Line count' },
    ],
    linux: [{ cmd: 'wc -l <file>' }, { cmd: 'grep -c "ERROR" <file>' }],
    tags: ['wc', 'count', 'lines'],
  },
  {
    id: 'sort-uniq',
    topic: 'Text processing',
    task: 'Sort lines, remove duplicates, count the most common values',
    explain: 'The classic way to find the top IPs, users or errors in a log.',
    windows: [
      { cmd: 'Get-Content <file> | Sort-Object -Unique', shell: 'PowerShell' },
      { cmd: 'Get-Content <file> | Group-Object | Sort-Object Count -Descending | Select-Object -First 10 Count, Name', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'sort <file> | uniq' },
      { cmd: 'sort <file> | uniq -c | sort -rn | head', note: 'Top 10 most common lines' },
      { cmd: 'awk \'{print $1}\' access.log | sort | uniq -c | sort -rn | head', note: 'Top client IPs in a web log' },
    ],
    tags: ['sort', 'uniq', 'group-object', 'top', 'duplicates'],
  },
  {
    id: 'replace-text',
    topic: 'Text processing',
    task: 'Find and replace text in a file',
    explain: 'Changes a value in a config or data file without opening an editor.',
    lookFor: 'sed -i edits the file in place: keep a copy (sed -i.bak) the first time.',
    windows: [
      { cmd: '(Get-Content <file>) -replace "old", "new" | Set-Content <file>', shell: 'PowerShell', note: '-replace uses regex' },
    ],
    linux: [
      { cmd: 'sed -i.bak "s/old/new/g" <file>', note: 'Keeps <file>.bak' },
      { cmd: 'sed -n "10,20p" <file>', note: 'Print only lines 10–20' },
    ],
    tags: ['sed', 'replace', '-replace', 'substitute'],
  },
  {
    id: 'columns',
    topic: 'Text processing',
    task: 'Pick columns from text or CSV output',
    explain: 'Cuts out the fields you need from command output or a delimited file.',
    windows: [
      { cmd: 'Import-Csv <file.csv> | Select-Object Name, Email', shell: 'PowerShell' },
      { cmd: 'Get-Process | Select-Object Name, Id, CPU | Sort-Object CPU -Descending', shell: 'PowerShell' },
    ],
    linux: [
      { cmd: 'cut -d, -f1,3 <file.csv>', note: 'Columns 1 and 3' },
      { cmd: 'awk -F, \'{print $2}\' <file.csv>' },
      { cmd: 'awk \'$9 >= 500\' access.log', note: 'Rows where column 9 (HTTP status) is 500+' },
    ],
    tags: ['awk', 'cut', 'csv', 'import-csv', 'select-object', 'columns'],
  },
  {
    id: 'head-tail',
    topic: 'Text processing',
    task: 'Show the first or last lines of a file',
    explain: 'Peek at the start or end of a large file without loading it all.',
    windows: [
      { cmd: 'Get-Content <file> -TotalCount 20', shell: 'PowerShell', note: 'First 20' },
      { cmd: 'Get-Content <file> -Tail 50', shell: 'PowerShell', note: 'Last 50' },
    ],
    linux: [{ cmd: 'head -n 20 <file>' }, { cmd: 'tail -n 50 <file>' }, { cmd: 'less +G <file>', note: 'Open at the end; scroll up' }],
    tags: ['head', 'tail', 'less', 'more'],
  },
  {
    id: 'compare-files',
    topic: 'Text processing',
    task: 'Compare two files',
    explain: 'Shows the lines that differ between two versions of a file.',
    windows: [
      { cmd: 'fc <file1> <file2>', shell: 'cmd' },
      { cmd: 'Compare-Object (Get-Content <file1>) (Get-Content <file2>)', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'diff -u <file1> <file2>' }, { cmd: 'cmp <file1> <file2>', note: 'Binary files' }],
    tags: ['diff', 'fc', 'compare-object', 'compare'],
  },
  {
    id: 'json-cli',
    topic: 'Text processing',
    task: 'Read JSON on the command line',
    explain: 'Pretty-prints JSON or pulls one value out of an API response.',
    windows: [
      { cmd: 'Get-Content <file.json> | ConvertFrom-Json | Select-Object -ExpandProperty <name>', shell: 'PowerShell' },
      { cmd: '(Invoke-RestMethod <url>).<name>', shell: 'PowerShell', note: 'API response is parsed for you' },
    ],
    linux: [{ cmd: 'jq . <file.json>', note: 'Pretty print' }, { cmd: 'curl -s <url> | jq -r ".items[].name"' }, { cmd: 'python3 -m json.tool <file.json>', note: 'If jq is not installed' }],
    tags: ['jq', 'json', 'convertfrom-json', 'invoke-restmethod'],
  },

  // ── Archives & transfer ──────────────────────────────────────────
  {
    id: 'zip',
    topic: 'Archives & transfer',
    task: 'Zip and unzip files',
    explain: 'Packs a folder into a .zip (or .tar.gz) and extracts it again.',
    windows: [
      { cmd: 'Compress-Archive -Path <folder> -DestinationPath out.zip', shell: 'PowerShell' },
      { cmd: 'Expand-Archive out.zip -DestinationPath <folder>', shell: 'PowerShell' },
      { cmd: 'tar -a -cf out.zip <folder>', shell: 'cmd', note: 'Windows 10+ includes tar' },
    ],
    linux: [
      { cmd: 'zip -r out.zip <folder>' },
      { cmd: 'unzip out.zip -d <folder>' },
      { cmd: 'unzip -l out.zip', note: 'List contents without extracting' },
    ],
    tags: ['zip', 'unzip', 'compress-archive', 'expand-archive', 'archive'],
  },
  {
    id: 'tar',
    topic: 'Archives & transfer',
    task: 'Create or extract .tar.gz archives',
    explain: 'The usual archive format on Linux servers.',
    lookFor: 'c = create, x = extract, t = list, z = gzip, v = verbose, f = file name follows.',
    windows: [{ cmd: 'tar -xzf <file.tar.gz> -C <folder>', shell: 'cmd' }],
    linux: [{ cmd: 'tar -czvf out.tar.gz <folder>' }, { cmd: 'tar -xzvf out.tar.gz -C <folder>' }, { cmd: 'tar -tzf out.tar.gz', note: 'List contents' }],
    tags: ['tar', 'gzip', 'tgz', 'extract'],
  },
  {
    id: 'scp',
    topic: 'Archives & transfer',
    task: 'Copy files to or from a server (scp / sftp)',
    explain: 'Transfers files over SSH.',
    windows: [
      { cmd: 'scp <file> <user>@<host>:/tmp/', shell: 'cmd', note: 'OpenSSH is built into Windows 10+' },
      { cmd: 'scp <user>@<host>:/var/log/app.log .', shell: 'cmd' },
    ],
    linux: [
      { cmd: 'scp -r <folder> <user>@<host>:/opt/app/' },
      { cmd: 'rsync -avz -e ssh <folder>/ <user>@<host>:/opt/app/', note: 'Resumable, only changes' },
      { cmd: 'sftp <user>@<host>', note: 'Interactive: put, get, ls' },
    ],
    tags: ['scp', 'sftp', 'rsync', 'upload', 'download', 'ssh copy'],
  },

  // ── Software & packages ──────────────────────────────────────────
  {
    id: 'installed-software',
    topic: 'Software & packages',
    task: 'List installed software and versions',
    explain: 'Checks whether something is installed and which version.',
    windows: [
      { cmd: 'winget list', shell: 'cmd' },
      { cmd: 'Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Select-Object DisplayName, DisplayVersion | Sort-Object DisplayName', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'apt list --installed | grep <name>', note: 'Debian / Ubuntu' }, { cmd: 'rpm -qa | grep <name>', note: 'RHEL / Fedora' }, { cmd: 'dpkg -l <name>' }],
    tags: ['installed', 'winget', 'apt', 'rpm', 'dpkg', 'version'],
  },
  {
    id: 'install-package',
    topic: 'Software & packages',
    task: 'Install or update software from the command line',
    explain: 'Installs a tool with the system package manager.',
    windows: [
      { cmd: 'winget install <name>', shell: 'cmd' },
      { cmd: 'winget upgrade --all', shell: 'cmd' },
    ],
    linux: [{ cmd: 'sudo apt update && sudo apt install <name>' }, { cmd: 'sudo dnf install <name>', note: 'RHEL / Fedora' }, { cmd: 'sudo apt upgrade' }],
    tags: ['install', 'winget', 'apt', 'dnf', 'yum', 'update'],
  },
  {
    id: 'versions',
    topic: 'Software & packages',
    task: 'Check versions of Java, Python, Node, .NET, Git…',
    explain: 'Confirms which runtime version is on the PATH.',
    windows: [
      { cmd: 'java -version & python --version & node -v & git --version', shell: 'cmd' },
      { cmd: 'dotnet --list-sdks', shell: 'cmd' },
    ],
    linux: [{ cmd: 'java -version; python3 --version; node -v; git --version' }, { cmd: 'update-alternatives --list java', note: 'Which Java versions are installed' }],
    tags: ['version', 'java', 'python', 'node', 'dotnet'],
  },

  // ── Scheduling & shell ───────────────────────────────────────────
  {
    id: 'cron-jobs',
    topic: 'Scheduling & shell',
    task: 'List, add or edit scheduled jobs',
    explain: 'Shows what runs automatically and when. Use the Cron Maker tool to write the schedule.',
    windows: [
      { cmd: 'schtasks /query /fo LIST /v | findstr /i "TaskName Next Status"', shell: 'cmd' },
      { cmd: 'schtasks /create /tn "Backup" /tr "C:\\scripts\\backup.bat" /sc daily /st 02:00', shell: 'admin cmd' },
      { cmd: 'Get-ScheduledTask | Where-Object State -eq Ready', shell: 'PowerShell' },
    ],
    linux: [{ cmd: 'crontab -l', note: 'Your jobs' }, { cmd: 'crontab -e', note: 'Edit your jobs' }, { cmd: 'sudo ls /etc/cron.d /etc/cron.daily', note: 'System jobs' }, { cmd: 'systemctl list-timers' }],
    tags: ['cron', 'crontab', 'schtasks', 'scheduled task', 'timer'],
  },
  {
    id: 'history',
    topic: 'Scheduling & shell',
    task: 'See or search the commands you ran before',
    explain: 'Finds a long command you typed earlier.',
    windows: [
      { cmd: 'Get-History', shell: 'PowerShell', note: 'This session' },
      { cmd: 'Get-Content (Get-PSReadLineOption).HistorySavePath | Select-String "<text>"', shell: 'PowerShell', note: 'All sessions' },
      { cmd: 'doskey /history', shell: 'cmd' },
    ],
    linux: [{ cmd: 'history | grep <text>' }, { cmd: 'Ctrl+R', note: 'Type to search back' }],
    tags: ['history', 'previous commands', 'ctrl+r'],
  },
  {
    id: 'run-background',
    topic: 'Scheduling & shell',
    task: 'Run a long command in the background, or keep it running after logout',
    explain: 'Starts something that keeps going when you close the terminal.',
    windows: [{ cmd: 'Start-Process -WindowStyle Hidden <program> <args>', shell: 'PowerShell' }, { cmd: 'Start-Job { <command> }; Get-Job; Receive-Job <id>', shell: 'PowerShell' }],
    linux: [
      { cmd: 'nohup <command> > out.log 2>&1 &' },
      { cmd: 'jobs; fg %1', note: 'List / bring back' },
      { cmd: 'tmux new -s work', note: 'Detach with Ctrl+B then D; tmux attach -t work' },
    ],
    tags: ['nohup', 'background', 'tmux', 'screen', 'start-job'],
  },
  {
    id: 'redirect-output',
    topic: 'Scheduling & shell',
    task: 'Save command output to a file (and still see it)',
    explain: 'Captures output, including errors, into a log file.',
    lookFor: '> overwrites, >> appends. 2>&1 sends errors to the same place as normal output.',
    windows: [{ cmd: '<command> > out.txt 2>&1', shell: 'cmd' }, { cmd: '<command> | Tee-Object -FilePath out.txt', shell: 'PowerShell' }],
    linux: [{ cmd: '<command> > out.txt 2>&1' }, { cmd: '<command> 2>&1 | tee out.txt' }],
    tags: ['redirect', 'tee', 'output to file', 'log'],
  },
  {
    id: 'loop-files',
    topic: 'Scheduling & shell',
    task: 'Run a command on every file that matches',
    explain: 'Repeats one action over many files: rename, convert, compress, grep…',
    windows: [
      { cmd: 'Get-ChildItem *.log | ForEach-Object { Compress-Archive $_.FullName "$($_.BaseName).zip" }', shell: 'PowerShell' },
      { cmd: 'for %f in (*.txt) do type "%f"', shell: 'cmd' },
    ],
    linux: [
      { cmd: 'for f in *.log; do gzip "$f"; done' },
      { cmd: 'find . -name "*.zip" -exec unzip -o {} -d extracted/ \\;' },
      { cmd: 'find . -name "*.log" -print0 | xargs -0 grep -l "ERROR"' },
    ],
    tags: ['for', 'foreach', 'xargs', 'exec', 'loop', 'batch'],
  },
  {
    id: 'rename-bulk',
    topic: 'Scheduling & shell',
    task: 'Rename many files at once',
    explain: 'Changes part of many file names, e.g. .txt → .csv or adding a prefix.',
    windows: [{ cmd: 'Get-ChildItem *.txt | Rename-Item -NewName { $_.Name -replace "\\.txt$", ".csv" }', shell: 'PowerShell' }, { cmd: 'ren *.txt *.csv', shell: 'cmd' }],
    linux: [{ cmd: 'for f in *.txt; do mv "$f" "${f%.txt}.csv"; done' }, { cmd: 'rename "s/\\.txt$/.csv/" *.txt', note: 'Perl rename (Debian/Ubuntu)' }],
    tags: ['rename', 'ren', 'mv', 'bulk rename'],
  },

  // ── Git & Docker ─────────────────────────────────────────────────
  {
    id: 'git-status',
    topic: 'Git & Docker',
    task: 'Git: what changed, recent commits, who changed a line',
    explain: 'Day-to-day Git commands for finding out what happened in a repository.',
    windows: [{ cmd: 'git status', shell: 'any' }, { cmd: 'git log --oneline -n 20', shell: 'any' }, { cmd: 'git blame <file>', shell: 'any' }],
    linux: [{ cmd: 'git status' }, { cmd: 'git log --oneline --graph -n 20' }, { cmd: 'git diff HEAD~1 -- <file>' }, { cmd: 'git blame -L 40,60 <file>' }],
    tags: ['git', 'log', 'blame', 'diff', 'status'],
  },
  {
    id: 'git-undo',
    topic: 'Git & Docker',
    task: 'Git: undo local changes or the last commit',
    explain: 'Throws away uncommitted edits, or takes back a commit that was not pushed.',
    lookFor: 'restore and reset --hard discard work for good. Use git stash if you might want it back.',
    windows: [{ cmd: 'git restore <file>', shell: 'any' }, { cmd: 'git stash', shell: 'any' }],
    linux: [{ cmd: 'git restore <file>', note: 'Discard edits to one file' }, { cmd: 'git reset --soft HEAD~1', note: 'Undo last commit, keep the changes' }, { cmd: 'git revert <commit>', note: 'Undo a pushed commit safely' }],
    tags: ['git', 'undo', 'reset', 'revert', 'stash'],
  },
  {
    id: 'docker-ps',
    topic: 'Git & Docker',
    task: 'Docker: list containers, read logs, open a shell inside',
    explain: 'First checks when a containerised app misbehaves.',
    windows: [{ cmd: 'docker ps -a', shell: 'any' }, { cmd: 'docker logs --tail 100 -f <container>', shell: 'any' }],
    linux: [
      { cmd: 'docker ps -a', note: 'Status shows Exited (code) for stopped ones' },
      { cmd: 'docker logs --tail 100 -f <container>' },
      { cmd: 'docker exec -it <container> sh' },
      { cmd: 'docker stats --no-stream', note: 'CPU and memory per container' },
    ],
    tags: ['docker', 'container', 'logs', 'exec'],
  },
  {
    id: 'docker-cleanup',
    topic: 'Git & Docker',
    task: 'Docker: free disk space',
    explain: 'Removes stopped containers, unused images and build cache.',
    lookFor: 'docker system prune -a also removes images not used by a running container.',
    windows: [{ cmd: 'docker system df', shell: 'any' }, { cmd: 'docker system prune', shell: 'any' }],
    linux: [{ cmd: 'docker system df', note: 'What uses the space' }, { cmd: 'docker system prune' }, { cmd: 'docker image prune -a' }],
    tags: ['docker', 'prune', 'disk space', 'cleanup'],
  },
];

export const MORE_EXAMPLES: Record<string, CommandExample[]> = {
  'find-by-ext': [
    L('find . -type f -name "*.zip"', './downloads/report-2026-11.zip\n./backup/site.zip', 'Every .zip file under the current folder, with its path.'),
    L('find /opt -type f -name "*.zip" -size +100M -exec ls -lh {} +', '-rw-r--r-- 1 app app 312M Nov 30 02:00 /opt/backup/db.zip', 'Only .zip files bigger than 100 MB, shown with sizes.'),
    L('find . -type f -name "*.zip" -newer deploy.marker', undefined, 'Only .zip files changed after the file deploy.marker was last touched.'),
    W('dir /s /b *.zip', 'C:\\Users\\me\\Downloads\\report-2026-11.zip\nC:\\Users\\me\\backup\\site.zip', 'Full paths of every .zip in this folder and below.'),
    W('Get-ChildItem C:\\data -Recurse -File -Filter *.zip | Sort-Object Length -Descending | Select-Object -First 5 FullName, @{n="MB";e={[int]($_.Length/1MB)}}', 'FullName                     MB\n--------                     --\nC:\\data\\backup\\db.zip       312', 'The five largest .zip files, biggest first.'),
  ],
  'find-by-date': [
    L('find /etc -type f -mtime -1', '/etc/nginx/sites-enabled/app.conf', 'Only one config file changed in the last day: a good first suspect after an outage.'),
    W('Get-ChildItem C:\\inetpub -Recurse -File | Where-Object LastWriteTime -gt (Get-Date).AddHours(-2) | Select-Object FullName, LastWriteTime', undefined, 'Files changed in the last two hours.'),
  ],
  'find-delete': [
    L('find /tmp -type f -name "*.tmp" -mtime +7 -print', '/tmp/upload-1234.tmp\n/tmp/upload-5678.tmp', 'Check first: these two week-old temp files would be removed.'),
    L('find /tmp -type f -name "*.tmp" -mtime +7 -delete', undefined, 'Same filter, now deleting.'),
    W('Get-ChildItem C:\\Temp -Recurse -Filter *.tmp | Remove-Item -WhatIf', 'What if: Performing the operation "Remove File" on target "C:\\Temp\\a.tmp".', '-WhatIf only reports; run again without it to delete.'),
  ],
  'copy-move': [
    W('robocopy D:\\site \\\\backup01\\site /MIR /R:2 /W:5', '   Total    Copied   Skipped  Mismatch    FAILED    Extras\n Files :   1520        12      1508         0         0         3', '12 changed files copied, 1508 were already up to date, 3 extra files in the target were deleted by /MIR.'),
    L('rsync -avh --dry-run src/ /mnt/backup/src/', 'sending incremental file list\napp/config.yml\nsent 1.2K bytes  received 35 bytes', '--dry-run lists what would be copied without copying.'),
  ],
  'count-files': [
    L('find . -type f -name "*.zip" | wc -l', '42', '42 zip files under this folder.'),
    L('du -sh /var/log/*  | sort -h | tail -3', '120M /var/log/journal\n310M /var/log/app\n1.2G /var/log/nginx', 'The three biggest items in /var/log.'),
  ],
  'file-hash-cmd': [
    W('certutil -hashfile setup.exe SHA256', 'SHA256 hash of setup.exe:\n9f2c…e41a\nCertUtil: -hashfile command completed successfully.', 'Compare this value with the one on the download page.'),
    L('echo "9f2c…e41a  setup.iso" | sha256sum -c', 'setup.iso: OK', 'OK means the file matches the published checksum.'),
  ],
  symlink: [L('ln -sfn /opt/app/releases/2026-12-05 /opt/app/current', undefined, 'Point "current" at the new release in one step (rollback = point it back).')],
  'grep-recursive': [
    L('grep -rn --include="*.properties" "db.url" /opt/app', '/opt/app/conf/app.properties:12:db.url=jdbc:sqlserver://db01:1433', 'Which config file sets db.url, and on which line.'),
    L('grep -rn -C2 "OutOfMemoryError" /var/log/app/', undefined, '-C2 shows two lines before and after each hit for context.'),
    W('Select-String -Path C:\\logs\\*.log -Pattern "ORA-\\d+" | Select-Object Filename, LineNumber, Line -First 5', 'Filename  LineNumber Line\napp.log         2041 ORA-12541: TNS:no listener', 'Regex search for Oracle error codes across all logs.'),
  ],
  'count-lines': [L('grep -c " 500 " access.log', '37', '37 requests returned HTTP 500.'), W('(Select-String -Path app.log -Pattern "ERROR").Count', '128', '128 lines contain ERROR.')],
  'sort-uniq': [
    L("awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -3", '   9120 203.0.113.7\n    412 198.51.100.20\n    301 192.0.2.44', 'One address sent far more requests than the rest: a bot, a load balancer health check or an attack.'),
  ],
  'replace-text': [L('sed -i.bak "s/db01/db02/g" app.properties', undefined, 'Points the app at db02; the original is saved as app.properties.bak.')],
  columns: [L("awk '$9 >= 500 {print $4, $7, $9}' access.log | tail -3", '[05/Dec/2026:10:01:12 /api/orders 502', 'Time, URL and status of the latest server errors.')],
  'head-tail': [W('Get-Content C:\\logs\\app.log -Tail 20 -Wait', undefined, 'Last 20 lines, then keeps showing new lines as they are written (like tail -f).')],
  'compare-files': [L('diff -u app.conf.bak app.conf', '-timeout=30\n+timeout=300', 'The timeout was changed from 30 to 300.')],
  'json-cli': [L('curl -s https://api.github.com/repos/nodejs/node | jq -r ".stargazers_count"', '108000', 'Pull one number out of a JSON API response.')],
  zip: [W('Compress-Archive -Path .\\logs\\* -DestinationPath logs-2026-12-05.zip', undefined, 'Zips everything in the logs folder to send to support.'), L('unzip -l release.zip', '  Length      Date    Time    Name\n     2048  12-05-2026 10:00   app/config.yml', 'Look inside without extracting.')],
  tar: [L('tar -czvf logs.tar.gz /var/log/app', 'tar: Removing leading `/\' from member names\n/var/log/app/app.log', 'Packs the app logs into one compressed file.')],
  scp: [W('scp .\\patch.zip deploy@10.0.0.5:/tmp/', 'patch.zip    100%  2048KB   3.1MB/s   00:00', 'Uploaded to /tmp on the server.')],
  'installed-software': [W('winget list --name Java', 'Name               Id                  Version\nEclipse Temurin JDK EclipseAdoptium.Temurin.17.JDK 17.0.9.9', 'Java 17 (Temurin) is installed.')],
  'install-package': [L('sudo apt install -y jq', undefined, 'Installs jq without asking for confirmation.')],
  versions: [W('where java', 'C:\\Program Files\\Eclipse Adoptium\\jdk-17\\bin\\java.exe\nC:\\Program Files\\Common Files\\Oracle\\Java\\javapath\\java.exe', 'Two Javas on the PATH: the first one listed is the one that runs.')],
  'cron-jobs': [L('crontab -l', '0 2 * * * /opt/scripts/backup.sh >> /var/log/backup.log 2>&1', 'A backup runs every day at 02:00 and appends its output to a log.')],
  history: [L('history | grep docker | tail -3', ' 501  docker ps -a\n 502  docker logs app\n 503  docker restart app', 'Re-run one with !502.')],
  'run-background': [L('nohup ./import.sh > import.log 2>&1 &', '[1] 48211', 'Runs with PID 48211 and keeps going after logout; watch it with tail -f import.log.')],
  'redirect-output': [W('ipconfig /all > C:\\Temp\\net.txt 2>&1', undefined, 'Saves the full network configuration into a file you can attach to a ticket.')],
  'loop-files': [L('find . -name "*.zip" -exec unzip -o {} -d extracted/ \\;', undefined, 'Extracts every zip found into one folder.')],
  'rename-bulk': [W('Get-ChildItem *.txt | Rename-Item -NewName { "2026-" + $_.Name }', undefined, 'Adds a 2026- prefix to every .txt file.')],
  'git-status': [L('git log --oneline -n 3', 'a1b2c3d Fix carrier rate lookup\n9f8e7d6 Add EDI 214 parser\n5c4b3a2 Bump version', 'The three latest commits, newest first.')],
  'git-undo': [L('git reset --soft HEAD~1', undefined, 'The last commit is undone, its changes stay staged so you can fix and commit again.')],
  'docker-ps': [L('docker ps -a --format "table {{.Names}}\\t{{.Status}}"', 'NAMES   STATUS\nweb     Up 3 hours\nworker  Exited (137) 5 minutes ago', 'Exit code 137 usually means the container was killed for using too much memory.')],
  'docker-cleanup': [L('docker system df', 'TYPE           TOTAL  ACTIVE  SIZE    RECLAIMABLE\nImages         34     5       18.2GB  15.9GB (87%)', 'Almost 16 GB of images are unused and can be removed.')],
};

// Second example for each task, so every task shows both Windows and Linux.
const EXTRA: Record<string, CommandExample> = {
  'count-files': W('(Get-ChildItem C:\\data -Recurse -File -Filter *.zip | Measure-Object Length -Sum).Count', '42', '42 zip files under C:\\data.'),
  symlink: W('mklink /D C:\\app\\current C:\\app\\releases\\2026-12-05', 'symbolic link created for C:\\app\\current <<===>> C:\\app\\releases\\2026-12-05', 'C:\\app\\current now opens the new release folder.'),
  'sort-uniq': W('Get-Content access.log | ForEach-Object { ($_ -split " ")[0] } | Group-Object | Sort-Object Count -Descending | Select-Object -First 3 Count, Name', 'Count Name\n----- ----\n 9120 203.0.113.7', 'Top client IP addresses in a web log.'),
  'replace-text': W('(Get-Content app.properties) -replace "db01", "db02" | Set-Content app.properties', undefined, 'Points the app at db02 (copy the file first if you may need to undo).'),
  columns: W('Import-Csv orders.csv | Where-Object Status -eq "FAILED" | Select-Object OrderId, Carrier', 'OrderId Carrier\n------- -------\n10045   UPS', 'Filter and pick columns from a CSV like a small database.'),
  'head-tail': L('tail -f /var/log/app/app.log | grep --line-buffered ERROR', undefined, 'Follow the log live, showing only error lines.'),
  'compare-files': W('fc /n app.conf.bak app.conf', '***** app.conf.bak\n    3:  timeout=30\n***** app.conf\n    3:  timeout=300', 'Line 3 changed: timeout went from 30 to 300.'),
  'json-cli': W('(Invoke-RestMethod https://api.github.com/repos/nodejs/node).stargazers_count', '108000', 'PowerShell parses the JSON response, so you can read fields directly.'),
  tar: W('tar -tzf logs.tar.gz', 'var/log/app/app.log\nvar/log/app/app.log.1', 'Windows 10+ has tar built in: list a .tar.gz without extracting.'),
  scp: L('scp -P 2222 deploy@10.0.0.5:/var/log/app/app.log ./', 'app.log    100%   18MB  11.2MB/s   00:01', 'Download a log from a server that uses SSH port 2222.'),
  'installed-software': L('dpkg -l | grep -i openjdk', 'ii  openjdk-17-jre-headless:amd64  17.0.9+9-1  amd64  OpenJDK Java runtime', '"ii" means installed; version 17.0.9.'),
  'install-package': W('winget install --id Git.Git -e', 'Found Git [Git.Git] Version 2.47.0\nSuccessfully installed', 'Installs Git; -e matches the ID exactly.'),
  versions: L('which -a java && java -version', '/usr/bin/java\nopenjdk version "17.0.9" 2023-10-17', 'Shows which java runs and its version.'),
  'cron-jobs': W('schtasks /query /tn "Backup" /fo LIST /v | findstr /i "Next Last Status"', 'Next Run Time:  06-12-2026 02:00:00\nStatus:         Ready\nLast Result:    0', 'Last result 0 means the last run succeeded.'),
  history: W('Get-Content (Get-PSReadLineOption).HistorySavePath | Select-String "robocopy" | Select-Object -Last 3', undefined, 'Find the robocopy command you ran last week, from any PowerShell window.'),
  'run-background': W('Start-Job { robocopy D:\\site \\\\backup01\\site /MIR }; Get-Job', 'Id Name  State\n-- ----  -----\n1  Job1  Running', 'The copy runs in the background; Receive-Job 1 shows its output.'),
  'redirect-output': L('./deploy.sh 2>&1 | tee deploy-$(date +%F).log', undefined, 'See the output live and keep a dated log file.'),
  'loop-files': W('Get-ChildItem *.zip | ForEach-Object { Expand-Archive $_ -DestinationPath extracted -Force }', undefined, 'Extract every zip in the folder.'),
  'rename-bulk': L('for f in *.txt; do mv "$f" "2026-$f"; done', undefined, 'Adds a 2026- prefix to every .txt file.'),
  'git-status': W('git log --since="2 days ago" --pretty="%h %an %s"', 'a1b2c3d Priya Fix carrier rate lookup', 'Who committed what in the last two days.'),
  'git-undo': W('git stash; git stash list', 'stash@{0}: WIP on main: a1b2c3d Fix carrier rate lookup', 'Your edits are put aside; git stash pop brings them back.'),
  'docker-ps': W('docker logs --since 10m web', undefined, 'Only the last 10 minutes of the web container’s log.'),
  'docker-cleanup': W('docker system prune -f', 'Total reclaimed space: 2.3GB', 'Removed stopped containers, unused networks and dangling images.'),
};
for (const [id, ex] of Object.entries(EXTRA)) MORE_EXAMPLES[id] = [...(MORE_EXAMPLES[id] ?? []), ex];
