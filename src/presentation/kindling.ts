import { ItemNames } from 'kyr-lang';
import type { Choice } from './choice-list';
import { RowPerson } from './row-person';
import type { Screen } from './screen-types';
import { SpellSchools } from './spell-schools';
import { FictionalTime } from '../time';

// What would light the dark the company stands in: a lantern filled, a light carried, a spell of light.
export class Kindling {
  // The flame the company goes by somewhere dark is in its last minutes (time goes by tens of them, so that ten left
  // may be one), and so is every other that burns: the next is lit from it, not after it (AimRelit, OR-12836). By the
  // brightest alone, a warrior's friend was asked to light a candle too, straight after he had.
  static failing(screen: Pick<Screen, 'expedition'>): boolean {
    const { flame, alight = [] } = screen.expedition;
    return !!flame && [flame, ...alight].every(f => f.left !== undefined && f.left <= FictionalTime.minutesPerTick);
  }
  // In the dark, whoever carries a light can light it: the first thing anyone would do. The choice is the act that
  // lights it, known by its command, not whichever of the thing's acts comes first (Thrume's B1 set the torch down):
  // a torch is lit, and a flask of lamp oil is spent on whoever carries it.
  static choices(screen: Screen): Choice[] {
    if (!screen.dark && !this.failing(screen)) { return []; }
    // The lantern first, then the brightest: a torch before the candle packed before it. Each a row of the place the
    // light would show (Choice.kindles, PlaceRest.ofPlace): a torch bought for the deep had stood on the company's own
    // page alone, behind the candle in the four (careful-reader-v3-11, P90).
    const carried = screen.items.filter(i => i.light).sort((a, b) => (a.bright ?? 0) - (b.bright ?? 0));
    return this.lamps(screen).concat(carried.flatMap((i): Choice[] => {
      const acts = i.acts.flatMap(a => a.children ?? [a]);
      const own = acts.find(a => a.command && a.does === 'light_item')
        ?? acts.find(a => a.command && a.does === 'use_item' && a.bound?.includes(i.ownerName));
      // "a torch", "the lantern", but "Garth's spare torch" as it is named, and "your torch" as it is (it had read
      // "light a your torch").
      const name = /^(the|a|an|your) /i.test(i.name) ? i.name.toLowerCase() : ItemNames.called(i.name);
      return own?.command ? [{ id: `light:${i.id}`, label: RowPerson.does(screen, { id: i.owner, name: i.ownerName }, `light ${name}`), tone: 'item' as const,
        command: own.command, about: i.description }] : [];
    }).filter((c, n, all) => all.findIndex(o => o.label === c.label) === n), this.castLight(screen))
      .map(c => ({ ...c, kindles: true }));
  }
  // A lantern, filled from a flask of its oil and lit: never offered in the dark, so a lantern given for the rats with
  // two flasks of oil could not be lit when a torch died in a barrow (Mission 20's third round, D 136).
  private static lamps(screen: Screen): Choice[] {
    const lamp = [...screen.items.flatMap(i => i.acts), ...screen.camp, ...screen.unplaced]
      .flatMap(a => a.children ?? [a]).find(a => a.command && a.does === 'light_lamp');
    return lamp ? [{ id: 'light:lamp', label: 'Fill a lantern and light it', tone: 'item' as const,
      command: lamp.command! }] : [];
  }
  // And a caster with a spell that gives light casts it there, if it can now (see Illumination): on the first it may be
  // cast on, for it goes about with them and lights the company, and on another is no other thing to do (a place's page
  // had held a row for each of them, OR-13338).
  private static castLight(screen: Screen): Choice[] {
    const cast = new Set<string>();
    return screen.party.flatMap(m => m.acts.filter(a => a.light).flatMap((a): Choice[] => {
      const can = [a, ...a.children ?? []].find(x => x.command && !x.disabled);
      const spell = `${m.id}|${can?.binds?.technique ?? a.key}`;
      if (!can || cast.has(spell)) { return []; }
      cast.add(spell);
      return [{ id: `light:${m.id}:${a.key}`, label: RowPerson.does(screen, m, `cast ${a.label}`), tone: 'spell',
        command: can.command!, ...can.does ? { does: can.does } : {}, ...can.binds ? { binds: can.binds } : {},
        ...a.about ? { about: a.about } : {}, ...SpellSchools.field(can.targets) }];
    }));
  }
}
