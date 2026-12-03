import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import type { Reading } from './affordances';
import { Attending } from './attention';
import { SceneModel, type Scene, type SceneSubject } from './scene';
import { TalkFocus } from './talk-focus';

// Whom a place is about (OR-7260; the architecture review the owner adopted, 3 December: promotion obligations before
// score): a shop's seller, a shrine's keeper, an inn's host, whoever serves there. Read from what the world lets the
// company have of them here, by the kinds of act the rules declare (Choice.does: a ware bought, a bed, care, a rite, a
// lesson), never from their words, nor from a priority an author gives; so a ware is still no reason to talk to them
// (Affordances.opened), only who they are here. A place under the open sky (a yard), or the heart a quarter of the town
// is walked to (heartOf: its green, its waterside), is about no one: a tinker on the green is not its keeper (the
// census walks, 3 December: Sabine had led on Porthalen's landing beside the drove's way). Where several serve, the one
// who keeps the house (a bed, care, rites), else none: no one is chosen by a guess. Pure.
export class Keeper {
  // What is had of someone for coin or work: TalkFocus.services, and a ware bought, an offering made, a rite.
  static readonly serving: ReadonlySet<string> = new Set([...TalkFocus.services, 'buy_item', 'buy_goods',
    'make_offering', 'take_raising', 'take_restoration']);
  // What only the house's own gives: a bed, care, rites.
  static readonly house: ReadonlySet<string> = new Set([...TalkFocus.lodging, 'take_healing', 'make_offering',
    'take_raising', 'take_restoration']);
  static of(scene: Scene, screen: Pick<Screen, 'place' | 'quarters'>): string | undefined {
    if (screen.place.open || screen.quarters?.some(q => q.heart === screen.place.id)) { return undefined; }
    const serving = scene.subjects.filter(s => s.kind === 'person' && !s.state && !SceneModel.threat(s))
      .map(s => ({ id: s.id, does: this.does(s) })).filter(x => x.does.some(d => this.serving.has(d)));
    if (serving.length <= 1) { return serving[0]?.id; }
    const house = serving.filter(x => x.does.some(d => this.house.has(d)));
    return house.length === 1 ? house[0]!.id : undefined;
  }
  // Their talk, led for who they are here (a reason of its own: Promotion's keeper): on a first visit, before the
  // company has spoken with them; and on every return while they have something for it now, a ware it can pay for and
  // does not carry (or more light where it has none to burn, more food where it is short), said on their row ("sells
  // a lantern — 5 coin"): the reference game's loop is coming back to its two traders. Once spoken with, a keeper with
  // nothing for the company now is not owed a row: led every visit, a walker had talked to them for nothing new each
  // time (the repetition census's turns with nothing new, 63 to 65 a hundred: four-1203's CI, 3 December). What else
  // they have for it (a bed, care, the aim's errand) leads them by its own reason (Affordances.opened).
  static led(scene: Scene, screen: Pick<Screen, 'place' | 'quarters' | 'items'>,
    r: Pick<Reading, 'talked' | 'needs'>, cands: Candidate[]): Candidate[] {
    const keeper = this.of(scene, screen), ware = keeper && this.ware(scene, keeper, screen, r);
    if (!keeper || (r.talked.has(keeper) && !ware)) { return cands; }
    return cands.map(c => c.kind === 'talk' && c.subject === keeper && !c.whys.includes('keeper')
      ? { ...c, whys: [...c.whys, 'keeper' as const], ...ware ? { notes: { ...c.notes, keeper: ware } } : {} } : c);
  }
  // The first ware of theirs the company can pay for and wants, in their row's words; none, where none is.
  private static ware(scene: Scene, keeper: string, screen: Pick<Screen, 'items'>, r: Pick<Reading, 'needs'>):
    string | undefined {
    const carried = new Set(screen.items.map(i => i.kind));
    const wares = Attending.all(scene.subjects.find(s => s.id === keeper)?.choices ?? [])
      .filter(c => (c.does === 'buy_item' || c.does === 'buy_goods') && !c.disabled);
    const wanted = wares.find(c => {
      const kind = c.targets?.[1] ?? '';
      return !carried.has(kind) || !!r.needs.unlit?.has(kind) || (kind === 'rations' && r.needs.rations < 2);
    });
    return wanted && `sells ${wanted.label.charAt(0).toLowerCase()}${wanted.label.slice(1)}`;
  }
  private static does(s: SceneSubject): string[] {
    return Attending.all(s.choices).flatMap(c => c.does ? [c.does] : []);
  }
}
