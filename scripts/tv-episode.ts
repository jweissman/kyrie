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
    for (const { beat, cut, chose, said, who } of Teleplay.staged(beats)) {
      if (beat.painting && beat.painting !== shown) { out.push({ kind: 'scene', painting: beat.painting }); shown = beat.painting; }
      if (cut) {
        const card = TvEpisode.card(cut);
        // A place is named as it is come to, not again as each talk there opens and closes.
        if (card.act || card.text !== where) { out.push(card); }
        // A day's card, then where it finds them.
        if (card.act) { out.push({ kind: 'card', text: beat.place }); }
        where = beat.place;
      } else if (chose) { out.push(...TvEpisode.choice(beat, chose)); }
      const told = said && TvEpisode.heard(said.text);
      if (told) { out.push(...TvEpisode.voiced(beat.faces ?? {}, told, who)); }
    }
    return out;
  }
  // The choice an act was, said before what came of it, so that an answer has its question and a deed its doer ("The
  // lock clicks open" had come from nowhere: OR-11197); not where the telling opens on the same deed ("You give …").
  private static choice(beat: Beat, chose: string): Cue[] {
    const text = /^You /.test(beat.said[0]?.text ?? '') ? undefined : TvEpisode.did(chose);
    return text ? [{ kind: 'choice', text }] : [];
  }
  // A row chosen, as what the company did ("Ask Tuck about the road" is "You ask Tuck about the road."): what stands
  // beside the act on its row is for the eye (its price, its odds, its risk); never an engine id (the owner, 13
  // December: the first line spoken had been one).
  static did(row: string): string | undefined {
    const act = row.replace(/ · .*$/, '').replace(/ — risk .*$/, '').trim();
    if (!act || /[#_(]/.test(act)) { return undefined; }
    const to = /^Talk to (.+?) — (.+)$/.exec(act), about = /^([A-Z][^:]*): (.+)$/.exec(act);
    if (to) { return `You talk to ${to[1]}${to[2] === `speak with ${to[1]}` ? '' : `, and ${to[2]}`}.`; }
    if (about) { return `You ask ${about[1]} ${/^(?:wh|how)/.test(about[2]!) ? '' : 'about '}${about[2]}.`; }
    if (/^(?:To|Into|Out|Down|Up|Back|On|Through|Along|Across) /.test(act)) { return `You go ${this.low(act)}.`; }
    return /^[A-Z]/.test(act) ? `You ${this.low(act)}.` : undefined;
  }
  private static low(text: string): string { return text.charAt(0).toLowerCase() + text.slice(1); }
  private static line(faces: Faces, speaker: string, text: string): Cue {
    const face = faces[speaker] ?? Object.entries(faces).find(([n]) => n.startsWith(`${speaker} `))?.[1];
    return { kind: 'line', speaker, text, ...!face ? {}
      : { ...face.cut ? { cut: face.cut } : { face: face.large }, at: [face.across ?? 50, face.focus] } };
  }
  // Told words with someone's own among them, each in its order: where one speaks (who), or where the telling names
  // each who speaks and they are there with a likeness, their words are theirs and the rest the teller's. Anyone else's
  // stay told.
  private static readonly named = '(?:the )?[\\w’]+(?: [A-Z][\\w’]*)?';
  private static readonly says = '(?:says|asks|calls|whispers|shouts|answers)';
  private static readonly speech = new RegExp(`(?:^|\\s)(${SpokenWords.quoted.source})(?: (?:${this.says} (${this.named})`
    + `|(${this.named}) ${this.says}(?: to ${this.named})?)(?:[.,]|$))?`, 'g');
  private static voiced(faces: Faces, text: string, who?: string): Cue[] {
    const parts = [...text.matchAll(this.speech)].map(p => ({ from: p.index, to: p.index + p[0].length, words: p[1]!,
      by: p[3] ?? p[4] })), names = Object.keys(faces);
    const whose = parts.map(p => who?.toUpperCase() ?? names.find(n => `${n} `.startsWith(`${p.by?.toUpperCase()} `)));
    if (who && !parts.length) { return [this.line(faces, who.toUpperCase(), text)]; }
    if (!whose[0] || parts.some((p, i) => p.by && !whose[i])) { return [{ kind: 'narration', text }]; }
    const out: Cue[] = [];
    let at = 0, speaker = whose[0], name = who ?? parts[0]!.by!;
    for (const [i, p] of parts.entries()) {
      out.push(...this.between(text.slice(at, p.from), name));
      speaker = whose[i] ?? speaker; name = who ?? p.by ?? name;
      const words = SpokenWords.lifted(p.words).words, last = out.at(-1);
      if (last?.kind === 'line' && last.speaker === speaker) { last.text += ` ${words}`; }
      else { out.push(this.line(faces, speaker, words)); }
      at = p.to;
    }
    return [...out, ...this.between(text.slice(at), name)];
  }
  // What is told about a speech, on its own: ‘Eat,’ says Honoria, and gives him a bowl: Honoria gives him a bowl. How
  // it was said ("as if she does not believe it") is the reader's of the page, and no sentence to the ear.
  private static between(text: string, name: string): Cue[] {
    const told = text.trim().replace(/^[,.;]\s*/, '').replace(/^and (?=\w+s\b)/, `${name} `);
    return !told || (/^[a-z]/.test(told) && !told.startsWith(name)) ? []
      : [{ kind: 'narration', text: `${told.charAt(0).toUpperCase()}${told.slice(1)}` }];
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
