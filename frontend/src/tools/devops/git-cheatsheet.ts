import type { TextToolDefinition } from '../types';

interface GitEntry {
  cmd: string;
  what: string;
}

const SECTIONS: { title: string; items: GitEntry[] }[] = [
  {
    title: 'Set up',
    items: [
      { cmd: 'git config --global user.name "Your Name"', what: 'Set the name on your commits' },
      { cmd: 'git config --global user.email "you@example.com"', what: 'Set the email on your commits' },
      { cmd: 'git init', what: 'Start a repository in the current folder' },
      { cmd: 'git clone <url>', what: 'Copy a remote repository' },
      { cmd: 'git config --global init.defaultBranch main', what: 'Name new repositories\' first branch "main"' },
    ],
  },
  {
    title: 'Everyday work',
    items: [
      { cmd: 'git status', what: 'What changed, what is staged' },
      { cmd: 'git add <file>', what: 'Stage a file for the next commit' },
      { cmd: 'git add -p', what: 'Stage changes piece by piece' },
      { cmd: 'git commit -m "message"', what: 'Commit what is staged' },
      { cmd: 'git commit --amend', what: 'Change the last commit (message or content) — only if not pushed' },
      { cmd: 'git diff', what: 'Changes not yet staged' },
      { cmd: 'git diff --staged', what: 'Changes staged for the next commit' },
      { cmd: 'git restore <file>', what: 'Throw away unstaged changes to a file' },
      { cmd: 'git restore --staged <file>', what: 'Unstage a file (keep the changes)' },
      { cmd: 'git rm --cached <file>', what: 'Stop tracking a file but keep it on disk' },
    ],
  },
  {
    title: 'Branches',
    items: [
      { cmd: 'git branch', what: 'List local branches' },
      { cmd: 'git switch -c <branch>', what: 'Create a branch and move to it' },
      { cmd: 'git switch <branch>', what: 'Move to a branch' },
      { cmd: 'git merge <branch>', what: 'Merge a branch into the current one' },
      { cmd: 'git rebase <branch>', what: 'Replay your commits on top of another branch' },
      { cmd: 'git branch -d <branch>', what: 'Delete a merged branch (-D to force)' },
      { cmd: 'git branch -m <new-name>', what: 'Rename the current branch' },
    ],
  },
  {
    title: 'Remote',
    items: [
      { cmd: 'git remote -v', what: 'Show remotes' },
      { cmd: 'git fetch', what: 'Download new commits without changing your files' },
      { cmd: 'git pull', what: 'Fetch and merge the remote branch' },
      { cmd: 'git pull --rebase', what: 'Fetch and rebase your commits on top' },
      { cmd: 'git push', what: 'Upload your commits' },
      { cmd: 'git push -u origin <branch>', what: 'Push a new branch and track it' },
      { cmd: 'git push --force-with-lease', what: 'Force-push safely after a rebase (fails if someone else pushed)' },
    ],
  },
  {
    title: 'History',
    items: [
      { cmd: 'git log --oneline --graph --all', what: 'Compact history graph' },
      { cmd: 'git log -p <file>', what: 'History of one file with changes' },
      { cmd: 'git blame <file>', what: 'Who last changed each line' },
      { cmd: 'git show <commit>', what: 'One commit in full' },
      { cmd: 'git log -S "text"', what: 'Find commits that added or removed some text' },
    ],
  },
  {
    title: 'Undo',
    items: [
      { cmd: 'git reset --soft HEAD~1', what: 'Undo the last commit, keep its changes staged' },
      { cmd: 'git reset HEAD~1', what: 'Undo the last commit, keep its changes unstaged' },
      { cmd: 'git reset --hard HEAD~1', what: 'Undo the last commit and DELETE its changes' },
      { cmd: 'git revert <commit>', what: 'Make a new commit that undoes an old one (safe after pushing)' },
      { cmd: 'git reflog', what: 'Every place HEAD has been — rescue "lost" commits' },
      { cmd: 'git clean -fd', what: 'Delete untracked files and folders (-n first to preview)' },
    ],
  },
  {
    title: 'Stash',
    items: [
      { cmd: 'git stash', what: 'Put uncommitted changes aside' },
      { cmd: 'git stash -u', what: 'Also stash untracked files' },
      { cmd: 'git stash list', what: 'List stashes' },
      { cmd: 'git stash pop', what: 'Bring back the latest stash' },
      { cmd: 'git stash drop', what: 'Delete the latest stash' },
    ],
  },
  {
    title: 'Tags & more',
    items: [
      { cmd: 'git tag v1.2.0', what: 'Tag the current commit' },
      { cmd: 'git push --tags', what: 'Push tags' },
      { cmd: 'git cherry-pick <commit>', what: 'Copy one commit onto the current branch' },
      { cmd: 'git bisect start', what: 'Binary-search for the commit that broke something' },
      { cmd: 'git worktree add ../dir <branch>', what: 'Check out another branch in a second folder' },
    ],
  },
];

const tool: TextToolDefinition = {
  id: 'git-cheatsheet',
  name: 'Git Cheat Sheet',
  category: 'Shell, Git & Scheduling',
  description: 'Everyday Git commands with what each does: set up, commit, branch, remote, history, undo, stash and tags. Type to filter.',
  keywords: ['Git Commands Cheat Sheet', 'git cheatsheet', 'git', 'commands', 'undo commit', 'stash', 'rebase', 'reset', 'branch', 'reflog'],
  kind: 'text',
  resultView: { kind: 'commands' },
  generatorMode: true,
  allowSwap: false,
  inputMode: 'line',
  inputLabel: 'Filter',
  inputPlaceholder: 'Type to filter, e.g. undo, branch, stash (empty = everything)',
  examples: [
    { label: 'undo', input: 'undo' },
    { label: 'branch', input: 'branch' },
    { label: 'stash', input: 'stash' },
  ],
  reference: SECTIONS.map((s) => ({ title: s.title, columns: ['Command', 'What it does'], rows: s.items.map((i) => [i.cmd, i.what]) })),
  options: [],
  run(input) {
    const q = input.trim().toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    const blocks: string[] = [];
    let count = 0;
    for (const s of SECTIONS) {
      const items = s.items.filter((i) => terms.every((t) => `${s.title} ${i.cmd} ${i.what}`.toLowerCase().includes(t)));
      if (!items.length) continue;
      count += items.length;
      const w = Math.max(...items.map((i) => i.cmd.length));
      blocks.push(`# ${s.title}\n${items.map((i) => `${i.cmd.padEnd(w)}   # ${i.what}`).join('\n')}`);
    }
    return { output: blocks.join('\n\n') || 'No command matches.', info: `${count} commands` };
  },
};

export default tool;
