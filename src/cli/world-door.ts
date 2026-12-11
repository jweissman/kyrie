import { Identity } from '../presentation/identity';

// The door before any world's console boots (the owner, 14 December, OR-8598: "since the adventure decision makes the
// player choice, it has to come 'before' the boot of the fantasy console -- I just imagine a page with nice square-cut
// images of an actual scene rendered in both (rocketships or swords?)"): the site's front page, each world a
// square-cut painting of a scene in it, its name and its line, and the way into its console. Dressed in the untheme
// (OR-8599: "what the 'themeless theme' of the pre-fantasy console is"): no setting's look, one neutral type and ink
// on paper, plain rules, no colour but the paintings', nothing lit, nothing moving.
export interface Door { name: string; line: string; picture: string; href: string }
export class WorldDoor {
  // This game's own console first (its name and line as its title says them), then each world of its own.
  static doors(worlds: readonly { name: string; line: string; picture: string; id: string }[]): Door[] {
    return [{ name: Identity.spoken(), line: Identity.line, picture: 'scene-castle-bailey', href: 'mono.html' },
      ...worlds.map(w => ({ name: w.name, line: w.line, picture: w.picture,
        href: `mono.html?campaign=${encodeURIComponent(w.id)}` }))];
  }
  static html(doors: readonly Door[]): string {
    const rows = doors.map(d => `<li><a href="${WorldDoor.escape(d.href)}">`
      + `<img src="paintings/large/${WorldDoor.escape(d.picture)}.webp" alt="">`
      + `<span class="name">${WorldDoor.escape(d.name)}</span>`
      + `<span class="line">${WorldDoor.escape(d.line)}</span></a></li>`).join('');
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light"><title>Kyrie</title>
<style>${WorldDoor.style}</style></head>
<body><header><span class="mark">${WorldDoor.escape(Identity.studio)}</span></header>
<main><h1>Which world?</h1><ul>${rows}</ul></main></body></html>
`;
  }
  // The untheme: the system's own face, ink on paper, rules where things part.
  static readonly style = [
    'html,body{margin:0;background:#f4f4f2;color:#1b1b1b;font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}',
    'header{display:flex;justify-content:flex-end;padding:12px 16px;border-bottom:1px solid #cfcfcb}',
    '.mark{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#555}',
    'main{max-width:880px;margin:0 auto;padding:48px 16px}',
    'h1{font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#555;margin:0 0 20px}',
    'ul{list-style:none;margin:0;padding:0;display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}',
    'li{display:flex}',
    'a{flex:1;display:block;color:inherit;text-decoration:none;border:1px solid #cfcfcb;background:#fff}',
    'a:hover,a:focus-visible{border-color:#1b1b1b;outline:none}',
    'img{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;filter:none}',
    '.name{display:block;padding:12px 14px 2px;font-size:18px;font-weight:600}',
    '.line{display:block;padding:0 14px 14px;color:#555}',
  ].join('');
  private static escape(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
