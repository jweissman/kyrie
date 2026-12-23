import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The page reads a field, never words (AR-05, MT-18's remainder): every place web/reader decides behaviour or styling
// from a label, a note or prose (a regex over its words, a startsWith on it), or from the spelling of an id that stands
// for a kind (`travel:`, `exit:`, `#talk`), is counted, so that the counts only fall. A rewording in the engine had
// silently broken what the page read back from the words: "Noted: " and "Aim: " on its notes, "seen through", "reaches
// level", a roll's sum, a panorama's bearings, "Ready for level" (all now typed: Exchange.noted,
// ExchangeLine.ended/levelled/roll/sight, Exchange.struck, MemberRow.toward). 46 word reads and 32 id spellings at the
// census of 21 November, 20 and 32 after it; 17 and 18 once the four's words were the engine's (OR-2223: FourWords);
// 14 and 17 once a talk's aims were known by their ids (Note.aim, the screen aim's folds) and a question asked again by
// its own field (Choice.again), not its command's "_again" (AR-05's talk roles); 13 once the notice met on the scene
// was the place's own act that teaches (Act.teaches), not one whose label begins "Read " (its reading acts); 12 once a
// led row's note that is only the aim's was the engine's field (Promoted.aimSaid), not "your aim" matched. 11 and 1
// once the ids were the engine's to read (OR-5200): a journey and a way's rows by ChoiceIds (journey, under), a fold
// by ChoiceIds.folded, a book by MenuModel.book, a row's request by MenuModel.request, an opener by Choice.opens, a
// sale by Attending.ware, a wait and a bed by SceneModel (waits, lodges); and a save's quality by Bearing's fields. 6
// once a swap of prepared spells was set by what it puts out (Choice.instead), an act at a way or in a group said
// apart from the words joined before it (Choice.apart), a game taken up again told in the engine's line (its recap's
// line), and the blow no longer matched against an "Attack…" no rule names (OR-5201, page-1215). 5 once what a group's
// act is called standing alone was the engine's alone (Choice.alone), not guessed from a pronoun in its label (OR-5201,
// page-1219: test/small/alone-set). 0 once the map's signs were the world's: what each place is on the land
// (LandChart.signs, forms), never guessed from its name (OR-5201, typed-1221).
// Lower these as each moves into a field the engine sets; what is left of the words includes a few that only set type
// (a sentence's first, a stop added), which may stay.
const field = '(label|text|note|notes|said|name|title|about|alone|aside|says|words|response|line|stage|progress|told'
  + '|seen|place)';
const words = [new RegExp(`\\.(test|exec)\\(\\s*[^)]*\\b${field}\\b`),
  new RegExp(`\\.${field}\\??\\)?\\s*\\??\\.(startsWith|endsWith|includes|match|search|indexOf)\\(`),
  /\.(test|exec)\(\s*n\s*\)/];
const ids = [/\.(id|command|choice|act|does)\??\.(startsWith|endsWith|includes)\(/,
  /\/\^?[a-z_]+[:#(_][^/\n]*\/[gimsuy]*\.(test|exec)\([^)]*\b(id|command|choice|act|does)\b/];
// Classified outside semantic inference (the owner's review of 21 December, item 3: "if it is punctuation or
// grammatical formatting only, classify it outside semantic inference"), each by what it reads and why it decides
// nothing: they are named here, never silently skipped, and the census's counts are of what is left.
const formatting: [file: string, read: RegExp, why: string][] = [
  ['web/reader/route-card.tsx', /way\.name\.endsWith/, 'a stretch of road\'s title cut from its context, the towns it lies '
    + 'between: the words the engine made, said in two parts; nothing is chosen by them'],
  ['web/reader/stage/place-stage.tsx', /s\.note\?\.startsWith\(first\)/, 'a why not said again where the note already '
    + 'begins with it: a comparison of two strings the engine made, for wording alone'],
  ['web/reader/board/board.ts', /\^hex:/, 'the map\'s own selection key for a cell, the page\'s and no engine id'],
];
class Census {
  static classified(f: string, line: string): boolean {
    return formatting.some(([file, read]) => f === file && read.test(line));
  }
  static of(): { words: string[]; ids: string[] } {
    const root = join(import.meta.dir, '../..'), out = { words: [] as string[], ids: [] as string[] };
    for (const f of [...new Glob('web/reader/**/*.{ts,tsx}').scanSync(root)].sort()) {
      readFileSync(join(root, f), 'utf8').split('\n').forEach((line, i) => {
        if (line.trim().startsWith('//') || Census.classified(f, line)) { return; }
        if (words.some(r => r.test(line))) { out.words.push(`${f}:${i + 1}`); } else if (ids.some(r => r.test(line))) {
          out.ids.push(`${f}:${i + 1}`);
        }
      });
    }
    return out;
  }
}

describe('the page\'s reads of words', () => {
  it('are no more than they were', () => {
    const { words: w, ids: d } = Census.of();
    // None left (21 December): the map's signs are the world's (LandChart.signs and forms: a way into wild country,
    // a landmark's kind, a march-stone, a province's gate, a tower's shape), no longer read from a place's name.
    expect(w).toEqual([]);
    expect(d).toEqual([]);
  });
  it('still sees a read of words, where one is only classified', () => {
    // The census's own patterns catch the reads named as formatting, so that its zero is of the page and not of them.
    const root = join(import.meta.dir, '../..');
    for (const [file, read] of formatting) {
      const line = readFileSync(join(root, file), 'utf8').split('\n').find(l => read.test(l)) ?? '';
      expect([...words, ...ids].some(r => r.test(line))).toBe(true);
    }
  });
  it('read no note, moment, roll, panorama or level from its words', () => {
    const root = join(import.meta.dir, '../..');
    const read = ['news.tsx', '../../src/frame/talk-lines.ts', 'character-page.tsx', 'stage/moments.tsx', 'stage/check.tsx',
      'stage/panorama.tsx', 'stage/talk-stage.tsx', 'stage/told.tsx', 'stage/glance.tsx']
      .map(f => readFileSync(join(root, 'web/reader', f), 'utf8')).join('\n');
    for (const gone of ['Words.noted', 'Words.aimed', 'Words.label', 'Moments.ending', 'Moments.levelled',
      'Check.read', 'Told.harm', 'Ready for level', ' of [\\d,]+ experience', 'Panorama.sight', '_again',
      'about?.includes(', 'about.has(', '/^Read /', 'aimWords',
      '/^Against ', "startsWith('travel:')", "endsWith('#talk')"]) {
      expect(read).not.toContain(gone);
    }
  });
  // And the engine reads none of its own sentences back for what a line is (OR-5201): a roll, something seen through
  // and a level gained are said as they are told (LineMoments.told, ActionFeedback.moments), never parsed out of them.
  it('in the engine, read no roll, level or thing seen through out of a line\'s words', () => {
    const moments = readFileSync(join(import.meta.dir, '../../src/presentation/line-moments.ts'), 'utf8');
    for (const gone of ['(makes|fails) the', '(passes|fails) the', 'reaches level (', 'seen through\\.$',
      'needs no luck for it|']) {
      expect(moments).not.toContain(gone);
    }
  });
  // Nor any part of a view from up high out of its words (OR-5204): a sight, the knowing of it, whose knowledge, the
  // way and what lies beyond are each its observation's (ObservationView) or the feedback's, as their generator said.
  it('in the engine, read no part of a view from up high out of a line\'s words', () => {
    const root = join(import.meta.dir, '../..');
    const read = ['src/presentation/line-moments.ts', 'src/presentation/spoken.ts', 'src/presentation/narrator.ts',
      'src/presentation/feedback-sights.ts'].map(f => readFileSync(join(root, f), 'utf8')).join('\n');
    for (const gone of ['sightAt', 'static typed(', '^To the (north', 'You know it by its look: that is (',
      '^It is .+ that makes it out', '^The way to .+?', '^Beyond it, over the march']) {
      expect(read).not.toContain(gone);
    }
  });
  // Nor a question asked again by its command's suffix, nor a lesson out of its row's words (OR-5201): each is the
  // row's own field (Operator.recalls, Act.lesson).
  it('in the engine, know no question asked again by "_again" and no lesson by a row\'s words', () => {
    const root = join(import.meta.dir, '../..');
    const read = ['src/presentation/promotion.ts', 'src/presentation/affordances.ts', 'src/presentation/choice-ids.ts', 'src/presentation/choice-price.ts']
      .map(f => readFileSync(join(root, f), 'utf8')).join('\n');
    for (const gone of ["endsWith('_again')", '/_again', 'static lesson(', '^Train ']) {
      expect(read).not.toContain(gone);
    }
  });
  // Nor several who each gain the same merged by their words, nor what a line is joined to it by its words: each line
  // made with what it is and gained (ActionFeedback.immediate, Narration.gain), tidied as such (OR-5203).
  it('in the engine, merge no gains by their words and join no moment to a line by its words', () => {
    const root = join(import.meta.dir, '../..');
    const read = ['src/presentation/narration.ts', 'src/presentation/line-moments.ts']
      .map(f => readFileSync(join(root, f), 'utf8')).join('\n');
    for (const gone of ['gains (\\d+) experience', 'each gain|gains', 'static keyed(', 'moments.get(',
      // Nor a condensed fight's dice cut out of its words, experience known by its sentence, or who gained it split
      // out of the words that said them together (OR-5203: CombatPresenter.undiced and .experience).
      'd20 |rolled', 'experience${gained.what}', "split(/, | and /)",
      // Nor harm on the way in known by "takes N damage" in a line's words: by the line's damage event (harm).
      'static readonly harm', 'this.harm.test(',
      // Nor a thing got said already by its who and what matched in another line's words, nor a line said again in
      // other articles by its gist: by the thing the act's words name (names) and the thing a condition's use began
      // it with (used) (OR-5203).
      'o.text.includes(m.who)', 'static gist(', 'ScreenEconomy.update(']) {
      expect(read).not.toContain(gone);
    }
  });
  // Nor an engine update known by its words, nor parted by its sentences read again (OR-5203, OR-6306): by what the
  // line was made as (Typed's update and parted), set where each is made (test/small/update-typed holds the readings
  // deleted, as its oracle).
  it('in the engine, know no update by a line\'s words and part none by its sentences', () => {
    const root = join(import.meta.dir, '../..');
    const read = ['src/presentation/screen-economy.ts', 'src/presentation/narrator.ts', 'src/ui/combat-telling.ts']
      .map(f => readFileSync(join(root, f), 'utf8')).join('\n');
    for (const gone of ['static readonly updates', 'static update(text', 'Sentences.split(line.text)',
      'reaches level \\d+', 'You know this level now\\b', 'damage\\b/.test(line.text)']) {
      expect(read).not.toContain(gone);
    }
  });
});

