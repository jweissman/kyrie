import text from '../../../data/generation/deep/argument.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import argument from '../../../data/generation/deep/argument.json';
import type { DeepLayout } from './deep-layout';
import type { DeepPurpose } from './deep-purposes';
import { DeepRooms } from './deep-rooms';

// What the town's shrine holds about the deep site: that its makers' wall must stay shut. Its priest says so, and
// says they will not pray for whoever opens it; the company can argue it out. What the makers cut in the wall, if
// read, is evidence that carries the argument easily; without it the argument is hard; insight into the priest
// shows a grief that can be spoken to; a lie (that the keepers sent you) or a threat may move them, at a price.
// Won over, the priest tells what the shrine has always known of what is below, and what it cannot bear; a promise
// to wall the stair up again is a commitment, kept or broken. Defied, the shrine is shut to the company: no healing,
// no raising of the dead, for as long as the world lasts. Each way of arguing is tried once; rolls only where it
// could go either way. Every word of it, and the ways of arguing, are public content
// (data/generation/deep/argument.json); here they are bound to each deep site with a seal: the priest, the site's
// name, and what its purpose calls the seal, what it opens, what is cut round it, and what the shrine keeps of the bane
// (a jar of noonlight, the Wardens' oath-tablet, a dirge bell).
interface Move {
  id: string; label: string; needs?: string; check: string; won?: boolean; learn?: string; caught?: boolean;
  always?: boolean; yes: string; no: string;
}
type Words = Record<string, string>;
export class DeepArgument {
  static readonly q = JSON.stringify;
  static readonly said = argument as Omit<typeof argument, 'moves'> & { moves: Move[] };
  // A line of the argument with its names bound ({priest} as the priest is named, {opened} as the site's purpose says).
  static fill(words: Words, text: string): string {
    return text.replace(/\{(\w+)\}/g, (all, key: string) => words[key] ?? all);
  }
  static lines(layout: DeepLayout, values: Record<string, string>, purpose: DeepPurpose): string[] {
    const seal = layout.links.find(l => l.mechanism === 'seal'), words = purpose.mechanisms.seal;
    if (!seal || !words || !values.priest || !values.town) { return []; }
    const w = values.w!, p = values.priest, wall = `${seal.id}_wall`;
    const b = purpose.bane, carry = b ? b.like?.name ?? DeepRooms.called(b.item, purpose) : '', bane = b?.fact ?? '';
    const said: Words = { priest: `{${p}}`, name: values.name!, noun: words.noun, opened: words.opened, cut: words.words,
      carry, bane: `${layout.site}_bane`, grief: `${w}_grief`, bane_said: `${bane.charAt(0).toLowerCase()}${bane.slice(1)}` };
    said.told = this.fill(said, this.said.told);
    return [...this.kyr('relations', { w, grief: this.q(this.fill(said, this.said.grief)) }),
      ...this.stand(w, p, said, seal.a), ...this.said.moves.flatMap(m => this.move(w, p, m, said)),
      ...this.promise(w, p, said),
      ...this.after({ w, p, wall, holy: values.holy ?? `${values.town}_shrine`, said })];
  }
  static readonly template = KyrTemplates.parse(text);
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep argument');
  }
  // What the priest holds, and says once asked; and what they say once won over.
  private static stand(w: string, p: string, said: Words, above: string): string[] {
    const q = this.q, f = this.fill.bind(this, said);
    return this.kyr('stand', { w, p, above, ask: q(f(this.said.ask)), stand: q(f(this.said.stand)),
      again: q(f(this.said.again)), careful: q(`${f(this.said.careful)}${said.carry ? f(this.said.carry) : ''}`) });
  }
  // A way of arguing it, tried once: what it needs to be tried, how hard it is, what comes of it.
  private static move(w: string, p: string, m: Move, said: Words): string[] {
    const q = this.q, f = this.fill.bind(this, said), { id } = m;
    const latch = `${w}_argued(${p}, ${w}_move_${id})`, shut = `Assert refusesService(${p}, actor).`;
    const gain = [m.won ? `Assert ${w}_won(${p}). Assert knows(actor, ${w}_bane).` : '',
      m.learn ? `Assert knows(actor, ${f(m.learn)}).` : '', m.always ? shut : ''].filter(Boolean).join(' ');
    // Won over, the priest says what the shrine has always known of what is below.
    const yes = m.won && !m.always ? `${f(m.yes)} ${said.told}` : f(m.yes);
    return this.kyr('move', { w, p, id, label: q(f(m.label)), latch, needs: m.needs ? ` and ${f(m.needs)}` : '',
      check: m.check, gain, caught: m.caught ? ` ${shut}` : '', yes: q(yes), no: q(f(m.no)) });
  }
  // A commitment: to wall the stair up again on the way back. It is taken at the priest's word, no roll.
  private static promise(w: string, p: string, said: Words): string[] {
    const q = this.q, f = this.fill.bind(this, said);
    return this.kyr('promise', { w, p, label: q(f(this.said.promise.label)), yes: q(f(this.said.promise.yes)) });
  }
  // What follows: the stair opened against the priest's word, or a promise broken once the heart is brought up,
  // shuts the shrine to the company; it is seen there, and said.
  private static after(at: { w: string; p: string; wall: string; holy: string; said: Words }): string[] {
    const { w, p, wall, holy, said } = at, q = this.q, f = this.fill.bind(this, said);
    return this.kyr('after', { w, p, wall, holy, broken: q(f(this.said.broken)), shut: q(f(this.said.shut)) });
  }
}
