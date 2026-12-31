import '../src/boot/preload';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import type { Journey } from '../src/session/journey';
import type { Portrait } from '../src/ports/presentation-resources';
import { ScreenModel } from '../src/ui/screen-model';
import { Scenery } from '../src/ui/scenery';
import { SpokenWords } from './tv/spoken-words';
import { TvEpisode } from './tv-episode';
import { TvStory, type Told } from './tv/story';

// A played run as a radio script (the owner, 6 December: "backwards from the teleplay"; "Westernesse Radio"): one run
// replayed headlessly, written three ways. Who speaks is the engine's (each line's `by` in the session's SaidRecord,
// else the act's speaker in the history), never guessed from the prose; scenes are cut where the engine says one
// thing ended (the place changed, a talk opened or closed, a fight began, a day turned). Nothing is invented: what the
// dramatic version adds of its own is marked [EDITOR: …].
//   bun scripts/teleplay.ts <steps> --world <seed> --as <race/calling/Name> [--opening id] [--out dir/name]
//   bun scripts/teleplay.ts --story <instance> <moves> --world … : one story of a life (fever), played to its end
// <steps>: a cold run's lines.txt (the runner's JSON acts), or plain labels, one a line, as `kyrie play` takes them.
// Without --out the three are printed one after another.
// painting: the scene's painting as the page draws it (Scenery.seen); faces: the portraits of those present, by their
// name in capitals as a speaker is tagged (Kyrie TV, OR-8137: the serial's pictures, read from the screen, none made);
// people: those of them who go by a name of their own (scripts/heard-lint.ts asks whether it was said who they are).
// act: the command as the history has it; led: chosen for the aim followed (TvStory).
export interface Beat {
  turn: number; chose: string; act?: string; led?: true; said: Told[]; place: string; day: number; talk?: string;
  fight: boolean; painting?: string; faces?: Record<string, Portrait>; people?: string[]; title?: string;
}
// What the runner answers, as far as a script reads it: where the page stands, and what it tells of the place.
type Answer = { moment?: string; led?: string[]; offer?: { primary?: Row[]; rest?: Row[] };
  scene?: { lines?: string[]; prose?: string[] }; aims?: { id: string; story?: string; followed?: true }[] };
type Row = { id: string; label: string; does?: string };
export class Teleplay {
  private readonly runner: Runner;
  private readonly beats: Beat[] = [];
  // What the page has told already, so that a place come back to is not described twice.
  private readonly told = new Set<string>();
  private constructor(private readonly j: Journey) { this.runner = new Runner(j.session); }
  private static async begun(args: string[]): Promise<Teleplay> {
    return new Teleplay((await PlayTool.start(PlayTool.parse(args))).journey);
  }
  static async play(lines: string[], args: string[]): Promise<Beat[]> {
    const played = await this.begun(args);
    let said = await played.opened();
    for (const line of lines) {
      const offer = this.offered(said);
      let act: string | undefined;
      // A recording that no longer replays on today's tree stops where it stops, said, and what it played is kept.
      try { act = line.startsWith('{') ? line : this.asked(line, offer); } catch (error) {
        console.error(`teleplay stopped at "${line}": ${(error as Error).message.slice(0, 200)}`); break;
      }
      if (!act) { continue; }
      const id = JSON.parse(act) as { act?: string; follow?: string };
      said = await played.act(act, this.label(offer, id.act ?? `follow:${id.follow ?? ''}`), { through: !line.startsWith('{') });
    }
    return played.beats;
  }
  // A life followed by the engine's own lead for so many moves (Kyrie TV, OR-8137: an autoplay life watched): each
  // turn the first of the four led toward the aim's next step (the runner's led), else the first offered; a fight
  // fought through; stopped where nothing is offered. No recording to go stale.
  // Curious (--curious), the same life by someone who stops to ask: whoever is met first spoken with, and what they can
  // be asked asked, before the lead is taken up again (the owner, 28 December: "another round of westernesse tv").
  static async follow(moves: number, args: string[], curious = false): Promise<Beat[]> {
    const played = await this.begun(args), asked: string[] = [];
    let said = await played.opened();
    for (let n = 0; n < moves && played.j.session.campaign.running; n++) {
      const offer = this.offered(said), id = curious && this.toAsk(offer, asked) || (said.led?.[0] ?? offer[0]?.id);
      if (!id) { break; }
      asked.push(id);
      said = await played.act(JSON.stringify({ act: id }), this.label(offer, id), { through: true, led: true });
    }
    return played.beats;
  }
  // One story of a life, by its module's instance (OR-11197): its aim followed by the engine's lead, step by step, and
  // then whoever is in it spoken with once more, each thing of its own done once; ended when nothing more of it is
  // offered. Only its own beats are an episode's (TvStory.of).
  static async story(id: string, moves: number, args: string[]): Promise<Beat[]> {
    const played = await this.begun(args), done = new Set<string>(), story = new TvStory(id);
    let said = await played.opened();
    for (let n = 0; n < moves && played.j.session.campaign.running; n++) {
      const aim = said.aims?.find(a => story.own(a.id));
      if (aim?.story) { played.beats[0]!.title = aim.story; }
      if (aim && !aim.followed) { said = await played.runner.ask(JSON.stringify({ follow: aim.id })) as Answer; }
      const offer = this.offered(said), own = offer.find(o => story.acts(o) && !done.has(o.does!));
      const next = (aim && said.led?.[0]) ?? own?.id;
      if (!next) { break; }
      if (own && next === own.id) { done.add(own.does!); }
      said = await played.act(JSON.stringify({ act: next }), this.label(offer, next), { through: true, led: true });
    }
    return story.of(played.beats);
  }
  // The first page, as the player reads it: its title, what it tells of how they came there, and the place about them.
  private async opened(): Promise<Answer> {
    const said = await this.runner.ask('{"look":true}') as Answer, lines = said.scene?.lines ?? [];
    const until = lines.findIndex(l => / · .* · /.test(l)), page = lines.slice(1, Math.max(1, until));
    const title = said.aims?.[0]?.story ?? (until > 0 ? lines[0] : undefined);
    this.beats.push({ ...this.stage(), turn: -1, chose: '', fight: false,
      said: this.fresh([...page, ...said.scene?.prose ?? []]), ...title ? { title } : {} });
    return said;
  }
  // One act, and what was told of it; coming to a place, what the page tells there too. A fight begun by a label is
  // fought through, as a player who leaves it to the company does (fight-reading).
  private async act(act: string, chose: string, { through, led }: { through?: boolean; led?: true }): Promise<Answer> {
    const from = this.j.session.campaign.history.length;
    let said = await this.runner.ask(act) as Answer;
    while (through && said.moment === 'fight') { said = await this.runner.ask('{"act":"fight:through"}') as Answer; }
    const made = this.since(from, chose, led), last = made.at(-1);
    const known = new Set(made.flatMap(b => b.said.map(l => l.text)));
    if (last && said.moment === 'arrive') {
      last.said = [...this.fresh((said.scene?.prose ?? []).filter(l => !known.has(l))), ...last.said];
    }
    this.beats.push(...made);
    return said;
  }
  private fresh(lines: string[]): Told[] {
    return TvStory.sources(this.j.session.campaign, lines.filter(l => !/^\[.*\]$/.test(l)
      && ![...this.told].some(t => t.startsWith(l)) && !!this.told.add(l)).map(text => ({ kind: 'place', text })));
  }
  // The next thing a curious player asks: a question not yet put to whoever they are speaking with, three at most; else
  // someone here not yet spoken with, two at a place. Nothing bought, and no one asked twice.
  private static toAsk(offer: Row[], asked: string[]): string | undefined {
    const last = asked.at(-1)?.split(/[#/]/)[0], put = asked.filter(id => id.startsWith(`${last}/`)).length;
    const question = offer.find(o => put < 3 && o.id.startsWith(`${last}/`) && !asked.includes(o.id));
    const met = offer.filter(o => o.id.endsWith('#talk') && !/^Buy/.test(o.label)), fresh = met.find(o => !asked.includes(o.id));
    return (/#talk$|\//.test(asked.at(-1) ?? '') ? question?.id : undefined)
      ?? (met.length - met.filter(o => !asked.includes(o.id)).length < 2 ? fresh?.id : undefined);
  }
  // A led way may be the command under the row. Use the same resolution as the act itself.
  static label(offer: Row[], id: string): string { return Runner.row(offer, id)?.label ?? id; }
  private static offered({ offer: o }: Answer): Row[] { return [...o?.primary ?? [], ...o?.rest ?? []]; }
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
  // The page as it stands: the place, the day, its painting, and who is there with a likeness.
  private stage(): Pick<Beat, 'place' | 'day' | 'painting' | 'faces' | 'people'> {
    const { j } = this, c = j.session.campaign, place = c.world.one('at', 'party') ?? '';
    const screen = ScreenModel.build(c), painting = Scenery.seen(screen);
    const there = [...screen.people, ...screen.party].flatMap(({ name, portrait }) =>
      portrait ? [[name.split(', ')[0]!.toUpperCase(), portrait] as const] : []);
    return { place: Teleplay.named(j, place) ?? place, day: Math.floor((j.watch() * 10 + 8 * 60) / 1440),
      faces: Object.fromEntries(there), ...painting ? { painting } : {},
      people: screen.people.map(p => p.name.split(', ')[0]!).filter(n => /^(?!The )[A-Z]/.test(n)) };
  }
  private since(from: number, chose: string, led?: true): Beat[] {
    const { j } = this, stage = this.stage();
    return j.session.campaign.history.slice(from).map((e, i) => {
      const talk = Teleplay.named(j, e.speaker);
      return { ...stage, turn: from + i, chose: i ? '' : chose, act: e.action, ...led ? { led } : {},
        said: TvStory.sources(j.session.campaign, j.session.said(from + i) ?? [], e), fight: e.combat.some(x => x.type === 'initiative'),
        ...talk ? { talk } : {} };
    });
  }
  private static named(j: Journey, id?: string): string | undefined {
    return id ? j.session.campaign.module.entities.find(e => e.id === id)?.name.split(', ')[0] : undefined;
  }
  // The first version: everything told, as told, under the choice it answered.
  static full(beats: Beat[]): string {
    return beats.map(b => [...b.chose ? [`> ${b.chose}`] : [], ...b.said.map(l => l.text)].join('\n')).join('\n\n');
  }
  private static readonly observable = new Set(['event', 'change', 'arrival', 'combat', 'sound', 'roll', 'telling', 'revelation']);
  private static spoken(b: Beat, l: Told, indications: boolean): string[] {
    if (this.speaks(l)) {
      const { words, around } = SpokenWords.lifted(l.text), who = (l.by ?? b.talk ?? 'VOICE').toUpperCase();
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
  // What was told with the beat each line came from, its speaker, and where a scene is cut, for the serial (TvEpisode).
  static staged(beats: Beat[]): { beat: Beat; cut?: string; chose?: string; said?: Told; who?: string }[] {
    return beats.flatMap((b, i) => {
      const cut = this.cut(beats[i - 1], b);
      return [...cut ? [{ beat: b, cut }] : [], ...b.chose ? [{ beat: b, chose: b.chose }] : [], ...b.said.map(said =>
        ({ beat: b, said, ...this.speaks(said) ? { who: said.by ?? b.talk ?? 'a voice' } : {} }))];
    });
  }
  // Speech, or a line revealed that someone said (Morrow's threat, OR-7919: by its speaker).
  private static speaks(l: Told): boolean { return l.kind === 'speech' || (!!l.by && /^‘/.test(l.text)); }
}

if (import.meta.main) {
  const [file, ...rest] = process.argv.slice(2);
  // `--gold <moves>` in place of the steps: the life followed by the engine's lead (Teleplay.follow); `--curious
  // <moves>`, the same by someone who stops to ask; `--story <instance> <moves>`, one story of it (Teleplay.story).
  const story = file === '--story' ? rest.shift() : undefined;
  const followed = story || file === '--gold' || file === '--curious' ? Number(rest.shift()) : undefined;
  const at = rest.indexOf('--out'), out = at >= 0 ? rest[at + 1] : undefined;
  const args = at >= 0 ? [...rest.slice(0, at), ...rest.slice(at + 2)] : rest;
  const lines = followed === undefined
    ? readFileSync(file!, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')) : [];
  Teleplay.write(followed === undefined ? await Teleplay.play(lines, args)
    : story ? await Teleplay.story(story, followed, args) : await Teleplay.follow(followed, args, file === '--curious'), out);
}
