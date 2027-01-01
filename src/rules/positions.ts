import { Conditions } from '../ports/conditions';
import { AbilityShape } from './ability-shape';
import { Formations } from './formations';
import { Targeting } from './targeting';
import type { Area, ArenaAbility, Effect } from 'kyr-lang';
import type { EffectContext } from '../effect-context';
import type { Fighter, Team } from '../model';

// Where each side's fighters stand: the press, where the two sides' fronts meet hand to hand, mixed together; or a
// side's rear, behind its own front (named by the side). The three lie in a line, the company's rear, the press, the
// other side's rear.
export type Zone = 'press' | Team;

// Positions in a fight, kept abstract: every fighter stands in one of three places, set by its side's formation (see
// Formations.rear): who fights hand to hand stands in the press, who fights from a distance or stands back by calling
// stands in its side's rear; a side with nobody left in front fights from where it stands, in the press. An area
// (data/catalog/vocabulary.json combat.areas, or an ability's own `area`) is let loose where it is aimed, at a place
// one of its foes stands in, and catches whoever stands where it reaches, friend or foe, but never the one who lets it
// loose (who shapes it about themselves: one reading a scroll of fireball in the press had burned to death): a burst
// everyone in the place it bursts in; a cone every place from its source out to where it is aimed (the press it is
// breathed through, the source's own rank-mates beside it spared); a line (a lightning bolt) runs from its source
// through the one it is aimed at and on to the far end of the field, a narrow thing: it strikes that one, and in each
// other place it crosses, on the way and beyond, the first who stands there, so a bolt aimed past the company's own
// front into the press spares it, and one aimed over the press strikes whoever stands first in it. A fireball
// dropped into the press burns the company's own front with the foe's, one thrown over it into their rear catches
// only those there; a dragon in the press breathing on the company's rear catches all the company, and its own kind
// beside it. Simple, and the same wherever an area is used: a spell, a breath, a thing carried that casts one.
export class Positions {
  static readonly line: readonly Zone[] = ['fighters', 'press', 'goblins'];
  static zone(f: Fighter, fighters: readonly Fighter[]): Zone {
    if (f.statuses.some(s => Conditions.of(s.id)?.rear)) { return f.team; }
    if (f.rank) { return f.rank === 'rear' ? f.team : 'press'; }
    if (!Formations.rear(f)) { return 'press'; }
    return fighters.some(o => o.team === f.team && o.hp > 0 && (o.rank ? o.rank === 'press' : !Formations.rear(o)))
      ? f.team : 'press';
  }
  static canShift(e: Extract<Effect, { kind: 'shift' }>, actor: Fighter, target: Fighter, fighters: readonly Fighter[]) {
    const to = e.destination === 'caster' ? this.zone(actor, fighters)
      : e.destination === 'rear' ? target.team : 'press';
    return this.zone(target, fighters) !== to && !target.statuses.some(s => Conditions.of(s.id)?.rear);
  }
  static shift(e: Extract<Effect, { kind: 'shift' }>, target: Fighter, context: EffectContext) {
    const actor = context.actor!;
    // Calling away the last frontliner would otherwise collapse a natural rear onto the press.
    if (e.destination === 'caster') {
      actor.rank = this.zone(actor, context.fighters) === 'press' ? 'press' : 'rear';
      target.rank = actor.rank;
    } else { target.rank = e.destination; }
    context.events.push({ type: 'shift', actor: actor.id, target: target.id, detail: target.rank, turn: context.turn });
  }
  // Its shape, if it is an area: its own (see CanonRuntime.ability), or that of the area it casts (a scroll of
  // fireball).
  static area(ability: Pick<ArenaAbility, 'id' | 'effects' | 'area'>): Area | undefined {
    return AbilityShape.of(ability).area;
  }
  // A place in words, as one who stands on a side sees it.
  static where(zone: Zone, viewer: Fighter): string {
    return zone === 'press' ? 'the press' : zone === viewer.team ? 'your own rear' : 'their rear';
  }
  // Whether an effect falls on whoever the area catches, rather than on whom it names (the one it aims at, itself).
  static spread(effect: Effect): boolean { return AbilityShape.spread(effect); }
  // The places an area aimed from one place at another covers.
  static covered(area: Area, from: Zone, aim: Zone): Zone[] {
    if (area === 'burst' || from === aim) { return [aim]; }
    const [a, b] = [this.line.indexOf(from), this.line.indexOf(aim)], step = Math.sign(b - a);
    const path: Zone[] = [];
    for (let i = a; i !== b + step; i += step) { path.push(this.line[i]!); }
    return path.filter(z => z !== from || from === 'press');
  }
  // Whoever an area aimed at one standing somewhere catches, in the fight's order: friend or foe.
  static caught(actor: Fighter, aim: string, area: Area, fighters: readonly Fighter[]): Fighter[] {
    const at = fighters.find(f => f.id === aim);
    if (!at) { return []; }
    if (area === 'line') { return this.lined(actor, at, fighters); }
    const zones = this.covered(area, this.zone(actor, fighters), this.zone(at, fighters));
    return fighters.filter(f => f.hp > 0 && f.id !== actor.id && zones.includes(this.zone(f, fighters)));
  }
  // A line: the one aimed at, and the first standing in each place it crosses from its source (never the source's own
  // place) out to the far end, past the aim; aimed at one in its own place, it runs on toward its foes' rear.
  private static lined(actor: Fighter, at: Fighter, fighters: readonly Fighter[]): Fighter[] {
    const from = this.line.indexOf(this.zone(actor, fighters)), aim = this.zone(at, fighters);
    const step = Math.sign(this.line.indexOf(aim) - from) || (actor.team === 'fighters' ? 1 : -1);
    const standing = fighters.filter(f => f.hp > 0 && f.id !== actor.id && Targeting.reaches(actor, f));
    const struck = new Set([at.id]);
    for (let i = from + step; i >= 0 && i < this.line.length; i += step) {
      const first = this.line[i] === aim ? undefined : standing.find(f => this.zone(f, fighters) === this.line[i]);
      if (first) { struck.add(first.id); }
    }
    return standing.filter(f => struck.has(f.id));
  }
  // Who stands behind one that a shot strikes, as it goes on from its source: the first of their side in each place
  // beyond theirs.
  static behind(actor: Fighter, struck: Fighter, fighters: readonly Fighter[]): Fighter[] {
    const from = this.line.indexOf(this.zone(actor, fighters)), at = this.line.indexOf(this.zone(struck, fighters));
    const step = Math.sign(at - from) || (actor.team === 'fighters' ? 1 : -1);
    const beyond = step > 0 ? this.line.slice(at + 1) : this.line.slice(0, at).toReversed();
    return beyond.flatMap(zone => fighters.find(f => f.hp > 0 && f.team === struck.team
      && this.zone(f, fighters) === zone && Targeting.reaches(actor, f)) ?? []);
  }
  // A protective cloud can cover an allied rank. Aim a line at each visible foe (its course depends on whom it is
  // aimed at); any other area at each place a foe it can see stands in, by the first foe there; anything else at its
  // user.
  static aims(actor: Fighter, fighters: readonly Fighter[], ability: Pick<ArenaAbility, 'id' | 'effects' | 'area' | 'spell'>):
    Fighter[] {
    const area = this.area(ability);
    if (!area) { return [actor]; }
    if (ability.spell?.centered) {
      if (ability.effects.every(e => e.kind === 'damage') && !ability.spell.zoneDuration
        && !this.caught(actor, actor.id, area, fighters).some(f => Targeting.reaches(actor, f))) { return []; }
      return [actor];
    }
    const foes = Targeting.candidates('enemy', actor, [...fighters]).filter(f => Targeting.reaches(actor, f));
    const seen = new Set<Zone>();
    if (ability.effects.some(e => e.group && 'hitPoints' in e.group) || this.area(ability) === 'line') { return foes; }
    if ((ability.spell?.zoneDuration && ability.effects.every(e => e.target === 'all'))
      || ability.effects.some(e => e.kind === 'remove' && e.dispel)) {
      for (const ally of Targeting.candidates('ally', actor, [...fighters])) {
        if (ally.id !== actor.id && Targeting.reaches(actor, ally)) { foes.push(ally); }
      }
    }
    return foes.filter(f => {
      const z = this.zone(f, fighters);
      return !seen.has(z) && !!seen.add(z);
    });
  }
}
