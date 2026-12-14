import { Identity } from '../presentation/identity';

// The door before any world's console boots (the owner, 14 December, OR-8598: "since the adventure decision makes the
// player choice, it has to come 'before' the boot of the fantasy console -- I just imagine a page with nice square-cut
// images of an actual scene rendered in both (rocketships or swords?)"): the site's front page, each world a
// square-cut painting of a scene in it and the way into its console. Then (the owner, 15 December: "It should be dark
// themed (or at least parchment; possibly changing with the selection). It should not feel like a webapp … maybe
// there's one label area somewhere on the page that itself changes"): dark, the plates bare of any card or border,
// the world held a little brighter with one thin rule, its painting dimly behind the whole page so the door takes the
// colour of the world chosen, and one label under the plates, its name and its line, changing with the hand and the
// keys (← → to choose, Enter to go). Nothing but the paintings has a colour; nothing flashes.
export interface Door { name: string; line: string; picture: string; href: string }
export class WorldDoor {
  // This game's own console first (its name and line as its title says them), then each world of its own.
  static doors(worlds: readonly { name: string; line: string; picture: string; id: string; client?: string }[]):
    Door[] {
    return [{ name: Identity.spoken(), line: Identity.line, picture: 'scene-castle-bailey', href: 'mono.html' },
      ...worlds.map(w => ({ name: w.name, line: w.line, picture: w.picture,
        href: `mono.html?campaign=${encodeURIComponent(w.id)}${w.client ? `&client=${w.client}` : ''}` }))];
  }
  static html(doors: readonly Door[]): string {
    const e = WorldDoor.escape, first = doors[0]!;
    const plates = doors.map((d, i) => `<a class="world" href="${e(d.href)}" data-name="${e(d.name)}" `
      + `data-line="${e(d.line)}" data-picture="${e(WorldDoor.picture(d))}"${i === 0 ? ' aria-current="true"' : ''}>`
      + `<img src="${e(WorldDoor.picture(d))}" alt="${e(d.name)}"></a>`).join('');
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0A0B0E"><meta name="color-scheme" content="dark"><title>Kyrie</title>
<style>${WorldDoor.style}</style></head>
<body><div class="behind" style="background-image:url('${e(WorldDoor.picture(first))}')"></div>
<span class="mark">${e(Identity.studio)}</span>
<main><nav class="worlds" aria-label="Worlds">${plates}</nav>
<p class="label" aria-live="polite"><span class="name">${e(first.name)}</span><span class="line">${e(first.line)}</span></p></main>
<script>${WorldDoor.script}</script></body></html>
`;
  }
  private static picture(d: Door): string { return `paintings/large/${d.picture}.webp`; }
  // Dark, as the console behind it; the plates bare, the chosen one brighter with one thin rule; the label one line of
  // spaced capitals and one of italic.
  static readonly style = [
    'html,body{margin:0;height:100%;background:#0a0b0e;color:#d8d6d0;overflow:hidden}',
    'body{font:16px/1.4 Georgia,"Iowan Old Style","Palatino Linotype",serif}',
    '.behind{position:fixed;inset:-40px;background-size:cover;background-position:center;opacity:.16;filter:blur(18px) grayscale(.3);transition:background-image .6s}',
    '.mark{position:fixed;top:14px;right:16px;font:11px/1 system-ui,sans-serif;letter-spacing:.18em;color:#8a8780}',
    'main{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:0 16px}',
    '.worlds{display:flex;gap:clamp(12px,3vw,36px)}',
    '.world{display:block;width:min(34vh,40vw);aspect-ratio:1/1;opacity:.5;outline:1px solid transparent;outline-offset:6px;transition:opacity .25s,outline-color .25s}',
    '.world[aria-current]{opacity:1;outline-color:#b8b4aa}',
    '.world img{display:block;width:100%;height:100%;object-fit:cover}',
    '.label{margin:0;min-height:3.4em;text-align:center}',
    '.label .name{display:block;font:13px/1.6 system-ui,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#d8d6d0}',
    '.label .line{display:block;font-style:italic;color:#a09c94;max-width:34ch}',
    '@media (prefers-reduced-motion:reduce){.behind,.world{transition:none}}',
  ].join('');
  // The hand or the keys choose; the label and the page behind follow; Enter or a press goes.
  static readonly script = [
    'const ws=[...document.querySelectorAll(".world")],n=document.querySelector(".label .name"),',
    'l=document.querySelector(".label .line"),b=document.querySelector(".behind");',
    'const pick=w=>{ws.forEach(x=>x.removeAttribute("aria-current"));w.setAttribute("aria-current","true");',
    'n.textContent=w.dataset.name;l.textContent=w.dataset.line;b.style.backgroundImage="url(\'"+w.dataset.picture+"\')";};',
    'ws.forEach(w=>{w.addEventListener("mouseenter",()=>pick(w));w.addEventListener("focus",()=>pick(w));});',
    'addEventListener("keydown",k=>{const i=ws.findIndex(w=>w.hasAttribute("aria-current"));',
    'if(k.key==="ArrowRight"||k.key==="ArrowLeft"){const w=ws[(i+(k.key==="ArrowRight"?1:ws.length-1))%ws.length];',
    'pick(w);w.focus();k.preventDefault();}else if(k.key==="Enter"&&document.activeElement===document.body){ws[i].click();}});',
  ].join('');
  private static escape(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
