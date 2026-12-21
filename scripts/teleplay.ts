import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import type { Journey } from '../src/session/journey';
import type { Said } from '../src/session/said-record';
import { ScreenModel } from '../src/ui/screen-model';
import { Scenery } from '../src/ui/scenery';
import { TvEpisode } from './tv-episode';

// A played run as a radio script (the owner, 6 December: "backwards from the teleplay"; "Westernesse Radio"): one run
// replayed headlessly, written three ways. Who speaks is the engine's (each line's `by` in the session's SaidRecord,
// else the act's speaker in the history), never guessed from the prose; scenes are cut where the engine says one
// thing ended (the place changed, a talk opened or closed, a fight began, a day turned). Nothing is invented: what the
// dramatic version adds of its own is marked [EDITOR: …].
//   bun scripts/teleplay.ts <steps> --world <seed> --as <race/calling/Name> [--opening id] [--out dir/name]
// <steps>: a cold run's lines.txt (the runner's JSON acts), or plain labels, one a line, as `kyrie play` takes them.
// Without --out the three are printed one after another.
// painting: the scene's painting as the page draws it (Scenery.seen); faces: the portraits of those present, by their
// name in capitals as a speaker is tagged (Kyrie TV, OR-8137: the serial's pictures, read from the screen, none made).
export interface Beat {
  turn: number; chose: string; said: Said; place: string; day: number; talk?: string; fight: boolean;
  painting?: string; faces?: Record<string, string>;
}
type Row = { id: string; label: string; does?: string };
export class Teleplay {
  static async play(lines: string[], args: string[]): Promise<Beat[]> {
    const { journey: j } = await PlayTool.start(PlayTool.parse(args));
    const runner = new Runner(j.session), beats: Beat[] = [];
    let offer = this.offered(await runner.ask('{"look":true}'));
    for (const line of lines) {
      const from = j.session.campaign.history.length;
      let act: string | undefined;
      // A recording that no longer replays on today's tree stops where it stops, said, and what it played is kept.
      try { act = line.startsWith('{') ? line : this.asked(line, offer); } catch (error) {
        console.error(`teleplay stopped at "${line}": ${(error as Error).message.slice(0, 200)}`); break;
      }
      if (!act) { continue; }
      const id = JSON.parse(act) as { act?: string; follow?: string };
      let said = await runner.ask(act);
      // A fight begun by a label is fought through, as a player who leaves it to the company does (fight-reading).
      while (!line.startsWith('{') && (said as { moment?: string }).moment === 'fight') {
        said = await runner.ask('{"act":"fight:through"}');
      }
      const asked = id.act ?? `follow:${id.follow ?? ''}`, chose = this.label(offer, asked);
      offer = this.offered(said);
      beats.push(...this.beats(j, from, chose));
    }
    return beats;
  }
  // A life followed by the engine's own lead for so many moves (Kyrie TV, OR-8137: an autoplay life watched): each
  // turn the first of the four led toward the aim's next step (the runner's led), else the first offered; a fight
  // fought through; stopped where nothing is offered. No recording to go stale.
  static async follow(moves: number, args: string[]): Promise<Beat[]> {
    const { journey: j } = await PlayTool.start(PlayTool.parse(args));
    const runner = new Runner(j.session), beats: Beat[] = [];
    let said = await runner.ask('{"look":true}');
    for (let n = 0; n < moves && j.session.campaign.running; n++) {
      const offer = this.offered(said), led = (said as { led?: string[] }).led ?? [];
      const id = led[0] ?? offer[0]?.id;
      if (!id) { break; }
      const from = j.session.campaign.history.length, chose = this.label(offer, id);
      said = await runner.ask(JSON.stringify({ act: id }));
      while ((said as { moment?: string }).moment === 'fight') { said = await runner.ask('{"act":"fight:through"}'); }
      beats.push(...this.beats(j, from, chose));
    }
    return beats;
  }
  // A led way may be the command under the row. Use the same resolution as the act itself.
  static label(offer: Row[], id: string): string { return Runner.row(offer, id)?.label ?? id; }
  private static offered(said: unknown): Row[] {
    const o = (said as { offer?: { primary?: Row[]; rest?: Row[] } }).offer;
    return [...o?.primary ?? [], ...o?.rest ?? []];
  }
  // A label, as a player reads it, asked as the runner's act of the row it names (a ?label is passed over when no row
  // matches it, as `kyrie play` passes it).
  private static asked(line: string, offer: { id: string; label: string }[]): string | undefined {
    const optional = line.startsWith('?'), label = (optional ? line.slice(1) : line).toLowerCase();
    const rows = offer.map(o => ({ id: o.id, low: o.label.toLowerCase() }));
    const row = rows.find(o => o.low === label) ?? rows.find(o => o.low.startsWith(label))
      ?? rows.find(o => o.low.includes(label));
    if (!row && !optional) { throw new Error(`No row ${line} among ${offer.map(o => o.label).join(' | ')}`); }
    return row && JSON.stringify({ act: row.id });
  }
  private static beats(j: Journey, from: number, chose: string): Beat[] {
    const c = j.session.campaign, place = c.world.one('at', 'party') ?? '';
    const day = Math.floor((j.watch() * 10 + 8 * 60) / 1440), screen = ScreenModel.build(c);
    const painting = Scenery.seen(screen), faces = Object.fromEntries([...screen.people, ...screen.party]
      .filter(p => p.portrait).map(p => [p.name.split(', ')[0]!.toUpperCase(), p.portrait!.src]));
    return c.history.slice(from).map((e, i) => {
      const talk = this.named(j, e.speaker);
      return { turn: from + i, chose: i ? '' : chose, said: j.session.said(from + i) ?? [], place: this.named(j, place) ?? place,
        day, fight: e.combat.some(x => x.type === 'initiative'), ...talk ? { talk } : {}, ...painting ? { painting } : {},
        faces };
    });
  }
  private static named(j: Journey, id?: string): string | undefined {
    return id ? j.session.campaign.module.entities.find(e => e.id === id)?.name.split(', ')[0] : undefined;
  }
  // The first version: everything told, as told, under the choice it answered.
  static full(beats: Beat[]): string {
    return beats.map(b => [...b.chose ? [`> ${b.chose}`] : [], ...b.said.map(l => l.text)].join('\n')).join('\n\n');
  }
  // A speech's words, lifted out of its quotation marks; what is around them (the "says Finnan", an act between) is
  // returned apart, as a bracketed indication.
  static lifted(text: string): { words: string; around: string } {
    const words = [...text.matchAll(/‘([^’]*(?:’\w[^’]*)*)’/g)].map(m => m[1]!.trim().replace(/,$/, '.')).join(' ');
    const around = text.replace(/‘[^’]*(?:’\w[^’]*)*’/g, ' ')
      .replace(/(?:^|[\s,.])(?:\w+ )?(?:says|asks|calls|whispers)(?: (?:the )?[A-Za-z]\w*(?: [A-Z]\w*)?)?(?:[,.]|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return { words: words || text, around: words ? around.replace(/^[,.\s]+/, '') : '' };
  }
  private static readonly observable = new Set(['event', 'change', 'arrival', 'combat', 'sound', 'roll', 'telling', 'revelation']);
  private static spoken(b: Beat, l: Said[number], indications: boolean): string[] {
    // Speech, or a line revealed that someone said (Morrow's threat, OR-7919: by its speaker).
    if (l.kind === 'speech' || (l.by && /^‘/.test(l.text))) {
      const { words, around } = this.lifted(l.text), who = (l.by ?? b.talk ?? 'VOICE').toUpperCase();
      return [`${who}. ${words}`, ...indications && around ? [`[${around}]`] : []];
    }
    if (!indications) { return [`NARRATOR. ${l.text}`]; }
    return this.observable.has(l.kind) || b.fight ? [`[${l.text}]`] : [];
  }
  // The second version: who said what, the choices made, and the observable events in brackets; no description.
  static dialogue(beats: Beat[]): string {
    return beats.flatMap(b => [...b.chose ? [`[chooses: ${b.chose}]`] : [], ...b.said.flatMap(l => this.spoken(b, l, true))])
      .join('\n');
  }
  // Where a scene is cut, by the engine's own semantics (no reading of prose).
  static cut(was: Beat | undefined, b: Beat): string | undefined {
    if (!was || b.day !== was.day) { return `ACT. DAY ${b.day + 1}`; }
    if (b.place !== was.place) { return `SCENE. ${b.place}`; }
    if (b.fight && !was.fight) { return `SCENE. ${b.place}: a fight`; }
    if (b.talk !== was.talk) { return b.talk ? `SCENE. ${b.place}, with ${b.talk}` : `SCENE. ${b.place}`; }
    return undefined;
  }
  // The third version: the dialogue with the narration kept, cut into acts and scenes; the only words added are the
  // headings, and an [EDITOR] line where a scene opens on no told line at all.
  static dramatic(beats: Beat[]): string {
    const out: string[] = [];
    beats.forEach((b, i) => {
      const cut = this.cut(beats[i - 1], b);
      if (cut) { out.push('', cut.startsWith('ACT') ? `== ${cut} ==` : `-- ${cut} --`); }
      if (b.chose) { out.push(`[chooses: ${b.chose}]`); }
      const said = b.said.flatMap(l => this.spoken(b, l, l.kind === 'speech'));
      out.push(...said.length || !cut ? said : ['[EDITOR: nothing is told here.]']);
    });
    return out.filter((l, i, a) => l || a[i - 1]).join('\n').trim();
  }
  static write(beats: Beat[], out?: string): void {
    const three = { full: this.full(beats), dialogue: this.dialogue(beats), dramatic: this.dramatic(beats) };
    if (!out) { for (const [k, v] of Object.entries(three)) { console.log(`# ${k}\n\n${v}\n`); } return; }
    mkdirSync(out.replace(/\/[^/]*$/, ''), { recursive: true });
    for (const [k, v] of Object.entries(three)) { writeFileSync(`${out}.${k}.txt`, `${v}\n`); }
    TvEpisode.write(beats, out);
  }
  // The dramatic version's lines with the beat each came from, for the serial (TvEpisode).
  static staged(beats: Beat[]): { beat: Beat; cut?: string; line?: string }[] {
    return beats.flatMap((b, i) => {
      const cut = this.cut(beats[i - 1], b), said = b.said.flatMap(l => this.spoken(b, l, l.kind === 'speech'));
      return [...cut ? [{ beat: b, cut }] : [], ...b.chose ? [{ beat: b, line: `[chooses: ${b.chose}]` }] : [],
        ...said.map(line => ({ beat: b, line }))];
    });
  }
}

if (import.meta.main) {
  const [file, ...rest] = process.argv.slice(2);
  // `--gold <moves>` in place of the steps: the life followed by the engine's lead (Teleplay.follow).
  const gold = file === '--gold' ? Number(rest.shift()) : undefined;
  const at = rest.indexOf('--out'), out = at >= 0 ? rest[at + 1] : undefined;
  const args = at >= 0 ? [...rest.slice(0, at), ...rest.slice(at + 2)] : rest;
  const lines = gold === undefined
    ? readFileSync(file!, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')) : [];
  Teleplay.write(gold === undefined ? await Teleplay.play(lines, args) : await Teleplay.follow(gold, args), out);
}
