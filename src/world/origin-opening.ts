import { ModuleParser, type VocabularyContext } from 'kyr-lang';
import { SettingPort } from '../ports/setting-port';

// An origin's opening, as its own module tells it, before any world is read (OR-23: the prologue as the loading
// screen): the chapter it names and its first beats, why the company came and how it came in, filled with the words
// the country binds it to. The same beats the opening's pages tell once the world is made (Prologue.of), so that the
// page shown while the world is made becomes the first page of the story without a cut. Nothing that needs the world
// (who is met on the road, what the aim is) is said here.
export interface OriginOpening { title: string; beats: string[] }
export class OriginOpenings {
  static readonly arrival = 'arrival';
  static of(source: string, title: string, vocabulary: VocabularyContext): OriginOpening | undefined {
    let module;
    try { module = ModuleParser.parseWithin(vocabulary.fork(), source); } catch { return undefined; }
    const said = module.observations ?? [];
    // Why: the first of its features said where it begins, not near anyone, nor the meeting; then the arrival.
    const whys = said.filter(o => o.aspect === 'feature' && o.anchor !== 'near' && o.id !== 'meeting'
      && o.id !== this.arrival);
    // Said here only as the opening's first page will say it (OR-7269; the owner's play, 2 December: "says something
    // but I completely miss it; it's way too quick but clearly different screen/options"): a why the world has yet to
    // fill (the wanderer's "{hear}") or one of several the life chooses among (a house's heir comes on its business)
    // had been passed over and the arrival shown as the first page, and the opening's real first page, the why, came
    // after it over the same painting: a world made ahead had shown the guessed page for a moment.
    const why = whys.length === 1 ? whys[0]! : undefined;
    if (!why || OriginOpenings.unfilled(why.text)) { return undefined; }
    const way = said.find(o => o.id === this.arrival);
    // A word the world has yet to give (someone's name, read from it) is not said before it is: the pages stop there.
    // The setting's introduction first, as the opening's pages tell it (Prologue.of).
    return { title, beats: [...SettingPort.introduction, why.text,
      ...way && !OriginOpenings.unfilled(way.text) ? [way.text] : []] };
  }
  static unfilled(text: string): boolean { return /\{\w+\}/.test(text); }
}
