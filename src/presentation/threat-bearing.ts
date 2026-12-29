import { Attending } from './attending';
import type { Choice } from './choice-list';
import { Marks } from './marks';
import type { SceneSubject } from './scene';
import type { Screen } from './screen-types';

// The acts that bear on a threat, for its gentle way past (Affordances.threat): those whose success changes it
// (settles, avoids or answers it: the raising ended, the hobs let be), by what their effects name. Never a talk that
// only begins (its talk_to addresses whoever it is), nor a question whose answer changes nothing of them: "Ask the man
// with the black candle who he is" had been led as the danger's way past him, red, and brought none (OR-6902).
export class ThreatBearing {
  static acts(s: SceneSubject, r: { schema: Map<string, string>; touches?: Map<string, Set<string>> }): Choice[] {
    return Attending.all(s.choices).filter(c => !!c.command && r.schema.get(c.command) !== 'talk_to'
      && !!r.touches?.get(c.command)?.has(s.id));
  }
  // The way past a danger that is no blow, and whether it stands after the blow (after). Food thrown to a beast
  // (inhabitants.kyr's throw_food) is a sure way and costs a day's: it is led to where the fight could go against the
  // company (asked), and else stands after the blow, where nothing else is a way past (OR-13520).
  static past(s: SceneSubject, r: { schema: Map<string, string>; touches?: Map<string, Set<string>> }, asked: boolean,
    gentle: (open: Choice[]) => Choice | undefined): { gentle?: Choice; after: boolean } {
    const acts = this.acts(s, r), fed = acts.find(c => r.schema.get(c.command!) === 'throw_food' && !c.disabled);
    const way = asked && fed ? fed : gentle(acts.filter(c => c !== fed)) ?? fed;
    return { ...way ? { gentle: way } : {}, after: !!way && !asked && way === fed };
  }
  // Whether the page asks of a fight with them (grave, deadly, or one that could fell the one who plays): never led
  // with; the lead goes to the way back, someone to take along, or rest, and the attack stays a plain row, asked
  // (OR-412: thorn's gold-follower had been led into the vault's keeper and died at its first blow, the ask pressed
  // through).
  static asked(s: SceneSubject, screen: Pick<Screen, 'people'>): boolean {
    return Marks.asks(screen.people.find(p => p.id === s.id)?.reckoning ?? { danger: 'grave' });
  }
  // Any of the place's own ways of ending a danger here, wherever it hangs (Affordances.ending): an act of its own or
  // its author's whose success changes a threat's standing, or the price they have named, where the company has the
  // coin ("You can pay it, or you can stop here" had been said over a page that asked and fought, the paying under More
  // ways: OR-12850). None where nothing threatens.
  static readonly pays = 'pay_tribute';
  static ending(s: SceneSubject, r: { authored: Set<string>; touches?: Map<string, Set<string>> },
    threats: Set<string>): Choice[] {
    if (!threats.size) { return []; }
    return Attending.all(s.choices).filter(c => c.command && !c.disabled
      && (c.own || c.does === this.pays || r.authored.has(c.command))
      && [...r.touches?.get(c.command) ?? []].some(t => threats.has(t)));
  }
}
