import { writeFileSync } from 'node:fs';
import type { Cue, Episode } from '../src/presentation/serial';
import { Teleplay, type Beat } from './teleplay';
import { SpokenWords } from './tv/spoken-words';

// Kyrie TV, slice 1 (OR-8137; the owner, 9 December: "an illustrated radio serial is sufficient … Do not conceal
// simulation deficiencies by inventing events"): a played run (Teleplay) staged as a serial. Each scene its painting
// as the page draws it, each line its speaker's portrait where the screen has one, the act and scene cards the
// dramatic version's headings, the words the engine's as told. Nothing is added but the staging: an [EDITOR] line
// stays, said as it is. The game's own player shows it (SerialStage, DR-393).
//   written beside the three scripts as <out>.tv.json by `bun scripts/teleplay.ts … --out <dir/name>`
type Faces = NonNullable<Beat['faces']>;
export class TvEpisode {
  static cues(beats: Beat[]): Cue[] {
    const out: Cue[] = [];
    let shown: string | undefined, where: string | undefined;
    for (const { beat, cut, line } of Teleplay.staged(beats)) {
      if (beat.painting && beat.painting !== shown) { out.push({ kind: 'scene', painting: beat.painting }); shown = beat.painting; }
      if (cut) {
        const card = TvEpisode.card(cut);
        // A place is named as it is come to, not again as each talk there opens and closes.
        if (card.act || card.text !== where) { out.push(card); }
        // A day's card, then where it finds them.
        if (card.act) { out.push({ kind: 'card', text: beat.place }); }
        where = beat.place;
      } else if (line) { out.push(...TvEpisode.told(beat, line)); }
    }
    return out;
  }
  private static told(beat: Beat, line: string): Cue[] {
    const chose = /^\[chooses: (.*)\]$/.exec(line);
    if (chose) { return TvEpisode.choice(beat, chose[1]!); }
    const aside = /^\[(.*)\]$/.exec(line), spoken = /^([A-Z][A-Z0-9'’ ,.-]*[A-Z])\. (.*)$/.exec(line);
    const told = TvEpisode.heard(spoken?.[2] ?? line);
    if (!told) { return []; }
    if (aside) { return [{ kind: 'aside', text: aside[1]! }]; }
    if (spoken && spoken[1] !== 'NARRATOR') { return [TvEpisode.line(beat.faces ?? {}, spoken[1]!, told)]; }
    return TvEpisode.voiced(beat.faces ?? {}, told);
  }
  // The choice an act was, shown where it is answered in speech (‘A share?’ says the wagoner), as a player's own part
  // of the talk; never an engine id (the owner, 13 December: the first line spoken had been one).
  private static choice(beat: Beat, chose: string): Cue[] {
    const answered = /^‘/.test(beat.said[0]?.text ?? '') && beat.said[0]?.kind !== 'speech';
    return answered && !/[#_(]/.test(chose) ? [{ kind: 'choice', text: `${chose.replace(/ · .*$/, '')}.` }] : [];
  }
  private static line(faces: Faces, speaker: string, text: string): Cue {
    const face = faces[speaker] ?? Object.entries(faces).find(([n]) => n.startsWith(`${speaker} `))?.[1];
    return { kind: 'line', speaker, text, ...face?.cut ? { cut: face.cut }
      : face ? { face: face.large, at: [face.across ?? 50, face.focus] } : {} };
  }
  // Told words with someone's own among them, where the telling names each who speaks and they are there with a
  // likeness: their words theirs, the rest the teller's. Anyone else's stay told.
  private static readonly named = '(?:the )?[\\w’]+(?: [A-Z][\\w’]*)?';
  private static readonly speech = new RegExp(`(?:^|\\s)(${SpokenWords.quoted.source})(?: (?:(?:says|asks|calls) (${this.named})`
    + `|(${this.named}) (?:says|asks|calls)(?: to ${this.named})?)[.,])?`, 'g');
  private static voiced(faces: Faces, text: string): Cue[] {
    const parts = [...text.matchAll(this.speech)].map(p => ({ from: p.index, to: p.index + p[0].length, words: p[1]!,
      by: p[3] ?? p[4] }));
    const names = Object.keys(faces), who = parts.map(p => names.find(n => `${n} `.startsWith(`${p.by?.toUpperCase()} `)));
    if (!who[0] || parts.some((p, i) => p.by && !who[i])) { return [{ kind: 'narration', text }]; }
    const out: Cue[] = [];
    let at = 0, speaker = who[0];
    for (const [i, p] of parts.entries()) {
      out.push({ kind: 'narration', text: text.slice(at, p.from).trim() });
      speaker = who[i] ?? speaker;
      out.push(this.line(faces, speaker, SpokenWords.lifted(p.words).words));
      at = p.to;
    }
    // ‘Eat,’ says Honoria, and gives him a bowl: told on its own, Honoria gives him a bowl.
    const rest = text.slice(at).trim().replace(/^and (?=\w+s )/, `${parts.findLast(p => p.by)!.by!} `);
    return [...out, { kind: 'narration' as const, text: `${rest.charAt(0).toUpperCase()}${rest.slice(1)}` }].filter(c => c.text);
  }
  // A heading as the stage shows it: a day has a card of its own, a place is named over its painting; a talk or a fight
  // within a place is seen, not announced.
  private static card(cut: string): Cue {
    const act = /^ACT\. DAY (\d+)$/.exec(cut)?.[1];
    return act ? { kind: 'card', act: true, text: `Day ${act}` }
      : { kind: 'card', text: cut.replace(/^SCENE\. /, '').replace(/(?:, with .*|: a fight)$/, '') };
  }
  // A line as a listener hears it: a check told as what came of it, never its dice ("Cecily fails the woodcraft check
  // (d20 6 + wisdom -1 = 5 against 16)" is "Cecily tries, and fails."); a die's working left out wherever it stands;
  // and nothing that holds an engine id (a double underscore) said at all, nor the page's own word of an aim met.
  static heard(line: string): string | undefined {
    if (line.includes('__') || line === 'Your aim is met.') { return undefined; }
    const check = /^(.+?) (makes|fails) the [\w ]+ check \(.*\)\.?$/.exec(line);
    if (check) { return check[2] === 'makes' ? `${check[1]} manages it.` : `${check[1]} tries, and fails.`; }
    return line.replace(/\s*\((?:d\d+[^)]*|-?\d+ HP left)\)/g, '').trim() || undefined;
  }
  // The episode as the game's own player stages it (SerialStage), beside the scripts: put in data/serial and named in
  // Serials, it is on the title's set.
  static write(beats: Beat[], out: string, title = beats.find(b => b.title)?.title ?? 'A life'): void {
    writeFileSync(`${out}.tv.json`, `${JSON.stringify(this.episode(beats, title), null, 1)}\n`);
  }
  static episode(beats: Beat[], title: string): Episode {
    return { id: title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), title, cues: this.cues(beats) };
  }
}
