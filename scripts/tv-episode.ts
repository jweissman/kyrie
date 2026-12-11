import { writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { Teleplay, type Beat } from './teleplay';

// Kyrie TV, slice 1 (OR-8137; the owner, 9 December: "an illustrated radio serial is sufficient … Do not conceal
// simulation deficiencies by inventing events"): a played run (Teleplay) staged as a serial. Each scene its painting
// as the page draws it, each line its speaker's portrait where the screen has one, the act and scene cards the
// dramatic version's headings, the words the engine's as told; the page reads each line aloud with the browser's own
// voice and moves on. Nothing is added but the staging: an [EDITOR] line stays, said as it is.
//   written beside the three scripts as <out>.tv.json and <out>.tv.html by `bun scripts/teleplay.ts … --out <dir/name>`
export interface Cue { kind: 'card' | 'scene' | 'line' | 'narration' | 'choice' | 'aside'; text?: string;
  speaker?: string; face?: string; painting?: string }
export class TvEpisode {
  static cues(beats: Beat[]): Cue[] {
    const out: Cue[] = [];
    let shown: string | undefined;
    for (const { beat, cut, line } of Teleplay.staged(beats)) {
      if (beat.painting && beat.painting !== shown) { out.push({ kind: 'scene', painting: beat.painting }); shown = beat.painting; }
      if (cut) { out.push({ kind: 'card', text: cut }); continue; }
      if (!line) { continue; }
      // The choice an act was is its command, an engine id, never shown nor said (the owner, 13 December: the first
      // line spoken had been one); what it did is told next.
      if (/^\[chooses: /.test(line)) { continue; }
      const aside = /^\[(.*)\]$/.exec(line), spoken = /^([A-Z][A-Z0-9'’ ,.-]*[A-Z])\. (.*)$/.exec(line);
      const told = TvEpisode.heard(spoken?.[2] ?? line);
      if (!told) { continue; }
      if (aside) { out.push({ kind: 'aside', text: aside[1]! }); }
      else if (spoken && spoken[1] === 'NARRATOR') { out.push({ kind: 'narration', text: told }); }
      else if (spoken) {
        const faces = beat.faces ?? {}, face = faces[spoken[1]!] ?? Object.entries(faces).find(([n]) => n.startsWith(`${spoken[1]!} `))?.[1];
        out.push({ kind: 'line', speaker: spoken[1]!, text: told, ...face ? { face } : {} });
      } else { out.push({ kind: 'narration', text: told }); }
    }
    return out;
  }
  // A line as a listener hears it: a check told as what came of it, never its dice ("Cecily fails the woodcraft check
  // (d20 6 + wisdom -1 = 5 against 16)" is "Cecily tries, and fails."); a die's working left out wherever it stands;
  // and nothing that holds an engine id (a double underscore) said at all.
  static heard(line: string): string | undefined {
    if (line.includes('__')) { return undefined; }
    const check = /^(.+?) (makes|fails) the [\w ]+ check \(.*\)\.?$/.exec(line);
    if (check) { return check[2] === 'makes' ? `${check[1]} manages it.` : `${check[1]} tries, and fails.`; }
    return line.replace(/\s*\(d\d+[^)]*\)/g, '').trim() || undefined;
  }
  // The episode and its player, the pictures read from the reader's own paintings beside the repository.
  static write(beats: Beat[], out: string): void {
    const cues = this.cues(beats), base = relative(dirname(resolve(out)), resolve('web/reader')) || '.';
    writeFileSync(`${out}.tv.json`, `${JSON.stringify(cues, null, 1)}\n`);
    writeFileSync(`${out}.tv.html`, this.page(out.replace(/^.*\//, ''), cues, base));
  }
  static page(title: string, cues: Cue[], base: string): string {
    return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kyrie TV · ${title}</title>
<style>
html,body{margin:0;height:100%;background:#07080a;color:#ece6d9;font:20px/1.5 Georgia,serif;overflow:hidden}
#paint{position:fixed;inset:0;background:#07080a center/cover no-repeat;transition:background-image 1.2s,opacity 1.2s}
#card{position:fixed;inset:0;display:none;place-items:center;background:#07080a;font:600 28px/1.3 system-ui,sans-serif;
 letter-spacing:.12em;text-transform:uppercase;text-align:center;padding:2em}
#line{position:fixed;left:50%;bottom:6vh;transform:translateX(-50%);width:min(900px,90vw);
 background:rgba(10,11,14,.86);padding:18px 22px;border-radius:6px}
#line.spoken{left:auto;right:4vw;transform:none;width:min(620px,52vw)}
/* The one who speaks, large, standing on the scene: their portrait feathered into the painting, so that it rests
   against it as a figure cut out (the owner, 13 December: "huge portraits of the characters"). */
#face{position:fixed;left:3vw;bottom:0;height:82vh;aspect-ratio:3/4;background:center/cover no-repeat;display:none;
 -webkit-mask-image:radial-gradient(ellipse 48% 56% at 50% 48%,#000 58%,transparent 100%);
 mask-image:radial-gradient(ellipse 48% 56% at 50% 48%,#000 58%,transparent 100%);
 filter:drop-shadow(0 0 40px rgba(0,0,0,.6));transition:opacity .6s}
#who{font:600 13px/1 system-ui,sans-serif;letter-spacing:.14em;opacity:.7;margin-bottom:6px}
#text.aside,#text.narration{font-style:italic}#text.choice{opacity:.75}
#go{position:fixed;top:16px;right:16px;font:14px system-ui;background:#191b21;color:#ece6d9;border:1px solid #333;
 padding:8px 14px;border-radius:4px;cursor:pointer}
</style>
<div id="paint"></div><div id="card"></div>
<div id="face"></div><div id="line"><div id="who"></div><div id="text">Press play.</div></div>
<button id="go">Play</button>
<script>
const cues=${JSON.stringify(cues)},base=${JSON.stringify(base)};
const $=id=>document.getElementById(id);let at=0,playing=false;
const src=p=>base+'/'+(p.startsWith('paintings/')?p:'paintings/'+p+'.webp');
function say(text,done){if(!('speechSynthesis'in window)){setTimeout(done,1200+text.length*45);return}
 const u=new SpeechSynthesisUtterance(text);u.rate=1.02;u.onend=done;u.onerror=done;speechSynthesis.speak(u)}
function step(){if(!playing||at>=cues.length){playing=false;$('go').textContent='Play';return}
 const c=cues[at++];
 if(c.kind==='scene'){$('paint').style.backgroundImage='url('+src(c.painting)+')';return step()}
 if(c.kind==='card'){$('card').style.display='grid';$('card').textContent=c.text;$('line').style.visibility='hidden';
  return say(c.text,()=>{$('card').style.display='none';$('line').style.visibility='visible';step()})}
 $('face').style.display=c.face?'block':'none';if(c.face)$('face').style.backgroundImage='url('+src(c.face)+')';$('line').className=c.face?'spoken':'';
 $('who').textContent=c.kind==='line'?c.speaker:'';
 $('text').className=c.kind;$('text').textContent=c.text;say(c.text,step)}
// #N shows the N-th cue still, its painting the one in force there (for a contact sheet of the serial).
function still(n){let p;for(let i=0;i<=n&&i<cues.length;i++)if(cues[i].kind==='scene')p=cues[i].painting;
 if(p){$('paint').style.transition='none';$('paint').style.backgroundImage='url('+src(p)+')'}const c=cues[n];if(!c)return;
 if(c.kind==='card'){$('card').style.display='grid';$('card').textContent=c.text;$('line').style.visibility='hidden';return}
 $('face').style.display=c.face?'block':'none';if(c.face)$('face').style.backgroundImage='url('+src(c.face)+')';$('line').className=c.face?'spoken':'';
 $('who').textContent=c.kind==='line'?c.speaker:'';$('text').className=c.kind;$('text').textContent=c.text}
const fromHash=()=>{if(location.hash)still(Number(location.hash.slice(1)))};fromHash();addEventListener('hashchange',fromHash);
$('go').onclick=()=>{playing=!playing;$('go').textContent=playing?'Pause':'Play';if(playing)step();else speechSynthesis.cancel()};
</script>
`;
  }
}
