// The way from an entry of the books to the line it is read from (OR-9994, the owner's "rope-works", 24 December):
// an author's, drawn only where the page is served by the author's own server (scripts/author-serve.ts), which says
// where the checkout is and in which WSL distribution, at run time; never in the built site, never in the words.
// Origin: the file (from the checkout's root) and its line (from 1).
export interface Origin { file: string; line: number }
// Where the author's checkout is: its absolute path, and the WSL distribution it is in, where it is in one.
export interface Authoring { root: string; distro?: string }

export class SourceLinks {
  // The editor's address for a line: VS Code's own (vscode://file/<path>:<line>), or, in WSL, its remote form
  // (vscode://vscode-remote/wsl+<distro>/<path>:<line>), which opens the file in the distribution's window.
  static href(origin: Origin, at: Authoring): string {
    const root = at.root.replace(/\\/g, '/').replace(/\/+$/, ''), file = origin.file.replace(/^\/+/, '');
    const path = encodeURI(`${root.startsWith('/') ? '' : '/'}${root}/${file}`);
    return at.distro ? `vscode://vscode-remote/wsl+${encodeURIComponent(at.distro)}${path}:${origin.line}`
      : `vscode://file${path}:${origin.line}`;
  }
  // What a source's row says: the file's name and its line, the path within the checkout beside it.
  static label(origin: Origin): string {
    return `${origin.file.slice(origin.file.lastIndexOf('/') + 1)}:${origin.line}`;
  }
  // An author's place as the server tells it, or none where what it told is not one.
  static authoring(told: unknown): Authoring | undefined {
    const t = told as Partial<Authoring> | null;
    return t && typeof t.root === 'string' && t.root ? { root: t.root,
      ...typeof t.distro === 'string' && t.distro ? { distro: t.distro } : {} } : undefined;
  }
}
