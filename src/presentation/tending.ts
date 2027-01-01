import { Content } from '../content';
import { Hurt } from './hurt';
import { ItemUses } from './item-uses';
import { RowPerson } from './row-person';
import type { Choice } from './choice-list';
import type { Act, Screen } from './screen-types';

// A way to mend someone: what is done and who of the company does it (none, where the company does), and its row.
interface Means { recipient: string; what: string; by?: { id: string; name: string }; choice: Choice }
// Whoever of the company is hurt, or has something on them a remedy lifts, can be tended where the company stands:
// under their name, each spell and each thing carried that would mend them, said by who would do it. Play 9's bard
// came out of a fight at half her strength, the herbs in the pack's book and the cleric's cure on her sheet, and
// nothing on the page offered either (M17-88). Each is the engine's own offer, known by its command; a ward or a
// light laid on someone is not tending.
export class Tending {
  static choices(screen: Screen): Choice[] {
    const means = new Map<string, Means[]>();
    // And the company's own (a binding of wounds, done by the company: care.kyr's bind_wounds).
    for (const leaf of this.leaves([...screen.party.flatMap(m => m.acts), ...screen.items.flatMap(i => i.acts),
      ...screen.camp.filter(a => this.binds(a)), ...screen.unplaced.filter(a => this.binds(a))])) {
      const mend = this.mend(leaf, screen);
      if (mend && !means.get(mend.recipient)?.some(c => c.choice.label === mend.choice.label)) {
        means.set(mend.recipient, [...means.get(mend.recipient) ?? [], mend]);
      }
    }
    return screen.party.filter(m => m.ref && means.has(m.ref)).map(m => this.tend(screen, m, means.get(m.ref!)!));
  }
  // Tend someone: with one way to, that way itself, said as it is done (a fold of one had opened out of sight, and
  // "Tend Aldith" was pressed twice, opening it and closing it, with nothing tended and nothing said: cold play 9,
  // GR-16); with several, the ways under their name. None that can be done now: shut, saying why.
  // By the player on themselves, by them on another, by another, each said so ("Tend yourself: use the salve", "Tend
  // Hugh: cast Cure", "Tend Hugh: cast Cure, by Gareth", "Let Gareth tend you: cast Cure").
  private static tend(screen: Screen, m: Screen['party'][number], means: Means[]): Choice {
    const ways = means.map(x => x.choice), whom = RowPerson.is(screen, m.id) ? 'yourself' : m.name;
    const open = ways.filter(c => !c.disabled), shut = open.length ? {} : { disabled: ways[0]!.disabled! };
    const [one] = means;
    if (means.length === 1 && one) {
      const by = one.by && one.by.id !== m.id && !RowPerson.is(screen, one.by.id) ? one.by.name : undefined;
      return { ...one.choice, id: `mend:${m.id}`, label: this.said(one, whom === m.name ? m.name : undefined, by),
        note: this.state(m) };
    }
    return { id: `mend:${m.id}`, label: `Tend ${whom}`, tone: 'company' as const, note: this.state(m), children: ways,
      ...shut };
  }
  // The one way there is, said with whose hurt it is (whom; none, whoever plays) and by whom. Wounds are bound as one
  // would say it, never after a colon, which a row with no room for it leaves out: "Bind the wounds" and "Bind the
  // wounds, by Naivara" had been two rows, of two lying there (impatient-presser-v3-10, P101; OR-13160).
  private static said({ what }: Means, whom?: string, by?: string): string {
    const late = by ? `, by ${by}` : '';
    if (what === this.binding) {
      return whom ? `Bind ${whom}'s wounds${late}` : by ? `Let ${by} bind your wounds` : 'Bind your wounds';
    }
    return whom ? `Tend ${whom}: ${what}${late}` : by ? `Let ${by} tend you: ${what}` : `Tend yourself: ${what}`;
  }
  // How they are: how hurt, in a word, and what is on them.
  private static state(m: Screen['party'][number]): string {
    return [Hurt.word(m), ...m.conditions.map(c => c.toLowerCase())]
      .filter(Boolean).join(' · ');
  }
  private static leaves(acts: Act[]): Act[] {
    return acts.flatMap(a => a.children?.length ? this.leaves(a.children) : a.command ? [a] : []);
  }
  // A spell cast on them (field_spell(caster, technique, recipient)), or a thing used on them (use_item(dose,
  // recipient)), that heals or lifts something.
  private static mend(act: Act, screen: Screen): Means | undefined {
    const bound = this.bind(act, screen);
    if (bound) { return bound; }
    const [, kind, args = ''] = /^(field_spell|use_item)\((.*)\)$/.exec(act.command!) ?? [];
    const parts = args.split(','), recipient = parts.at(-1), spell = kind === 'field_spell';
    const item = spell ? undefined : screen.items.find(i => i.id === parts[0]);
    const spelt = spell ? Content.ability(parts[1]!) : undefined;
    const mends = spell ? ItemUses.mends(spelt) : !!item?.mends;
    if (!kind || !recipient || !mends) { return undefined; }
    const by = spell ? screen.party.find(m => m.ref === parts[0]) : { id: item!.owner, name: item!.ownerName };
    if (!by) { return undefined; }
    const what = spell ? `cast ${spelt!.name}` : `use ${this.thing(item!.name)}`;
    return { recipient, by, what, choice: { id: `mend:${act.command!}`, label: RowPerson.does(screen, by, what), tone: spell ? 'spell' : 'item',
      command: act.command!, ...act.minutes ? { minutes: act.minutes } : {}, ...act.about ? { about: act.about } : {},
      ...act.disabled ? { disabled: act.disabled } : {} } };
  }
  // One fallen and not dead has their wounds bound (care.kyr's bind_wounds(actor, fallen_one)): no cure reaches the
  // senseless, but this does, and it is the one tending they can have (OR-6020: "Tend Wenna" offered, and nothing for
  // Thea, down beside her).
  // By whoever would make the check, where that is not the one who plays, who may lie senseless too (OR-12803: "Tend
  // yourself", for a warrior at 0 of 12).
  private static bind(act: Act, screen: Screen): Means | undefined {
    const recipient = this.bindings.has(act.does ?? '') ? act.binds?.fallen_one : undefined;
    if (!recipient) { return undefined; }
    const by = screen.party.find(m => act.hand ? m.id === act.hand : m.hp > 0);
    return { recipient, ...by ? { by } : {}, what: this.binding, choice: { id: `mend:${act.command!}`, label: this.binding, tone: 'company',
      command: act.command!, does: act.does!,
      ...act.minutes ? { minutes: act.minutes } : {}, ...act.about ? { about: act.about } : {},
      ...act.disabled ? { disabled: act.disabled } : {} } };
  }
  private static readonly binding = 'Bind the wounds';
  // Tried in a minute, and then, where that did not come off, an hour's sitting by them (care.kyr).
  static readonly bindings: ReadonlySet<string> = new Set(['bind_wounds', 'bind_again']);
  // Whether an act binds a fallen one's wounds: under their name in "Tend …", never loose beside it too.
  static binds(a: Act): boolean { return !!a.command && this.bindings.has(a.does ?? ''); }
  // A lasting ward (see Wards), by its name: a technique whose every effect lays on an ally, unsaved, a condition that
  // lasts beyond a fight (as FieldUse.safe has it) and makes its bearer harder to hit.
  static ward(id: string): string | undefined {
    const ability = Content.ability(id);
    return ability?.effects.length && ability.effects.every(e => e.kind === 'apply' && !e.save
      && (e.target === 'ally' || e.target === 'creature' && ability.spell?.willingAllies)
      && this.turns(e.status)) ? ability.name : undefined;
  }
  // The conditions a lasting ward lays.
  private static laid?: ReadonlySet<string>;
  static wards(): ReadonlySet<string> {
    return this.laid ??= new Set(Content.abilities.filter(a => this.ward(a.id))
      .flatMap(a => a.effects.flatMap(e => e.kind === 'apply' ? [e.status] : [])));
  }
  private static turns(status: string): boolean {
    const c = Content.statuses[status];
    return c?.lifetime === 'persistent' && (!!c.modifiers?.ac || !!c.modifiers?.force);
  }
  // "the healing herbs", "a draught of healing", as the pack names it.
  private static thing(name: string): string {
    return /^[A-Z]\w*'s /.test(name) ? name : name.replace(/^(The|A|An|Some) /, m => m.toLowerCase());
  }
  // What is done with one of the company in the pack, said whom to as the scene says it (MT-18: the pack had said
  // "Carlin: Ask them to stay here" and "Carlin: Ask Carlin about home", where the engine said "Ask Carlin to stay
  // here" and "Ask Carlin about home").
  static whom(label: string, name: string): string {
    return label.includes(name) ? label : /\bthem\b/.test(label) ? label.replace(/\bthem\b/, name) : `${name}: ${label}`;
  }
}
