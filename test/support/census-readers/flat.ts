import { type Choice, ChoiceList } from '../../../src/presentation/choice-list';
import { ChoiceWords } from '../../../src/presentation/choice-words';
import { ScreenModel } from '../../../src/ui/screen-model';
import { CensusReader, type Turn } from './census-reader';

// Only a fight, a store and creation unfold (the owner's ruling of 20 November, PB-29): every group the scene, the
// company and the pack offer is a store's or the Book's (ChoiceWords.unfolds): "To the old corn-store — look at the
// corn-store padlock" had opened on "Push and pull at it" and "Listen at it", fragments of acts, and "Take", "Put in",
// "Give to" and "Risk the pit" had opened on whom or what. Each is a row of its own now, in whole words. The pack's
// things are subjects, as a person or a thing in the scene is: what is under them is checked, not the thing itself.
export class Flat extends CensusReader {
  override read({ s, turn }: Turn) {
    const screen = ScreenModel.build(s.campaign);
    const scene = ChoiceList.explore(screen).flatMap(x => x.choices);
    const pack = ChoiceList.pack(screen).flatMap(x => x.choices).flatMap(c => c.children ?? []);
    this.looked += scene.length + pack.length;
    for (const c of Flat.of([...scene, ...pack])) {
      this.wrong.push(`${turn}: ${c.label} › ${c.children!.map(k => k.label).join(' / ')}`);
    }
  }
  private static of(cs: Choice[]): Choice[] {
    return cs.flatMap(c => c.children?.length ? [...this.kept(c) ? [] : [c], ...this.of(c.children)] : []);
  }
  private static kept(c: Choice): boolean {
    return this.leaves([c]).every(k => !!k.does && ChoiceWords.unfolds.has(k.does));
  }
  private static leaves(cs: Choice[]): Choice[] { return cs.flatMap(c => c.children ? this.leaves(c.children) : [c]); }
}
