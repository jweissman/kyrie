import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Content } from '../content';
import { Conditions } from '../ports/conditions';
import { RuleConstants } from '../ports/rule-constants';
import { GearWork } from '../rules/gear-work';
import type { GearUse } from './gear-uses';

// The words of the work plain things do (GearWork: a camp slept in, a door made fast), one line for each work and every
// kind that does it, its numbers read from the rule or the procedure that has them.
export class GearWorks {
  // How each of them begins (GearUses.said).
  static readonly begins = 'Slept in|Pitched|Burned at|With water|Made fast|Blown|At a ford|With a line|The line|Carried to a rest';
  static of(work: string): GearUse | undefined {
    const said = GearWork.known(work) ? this.words()[work] : undefined;
    return said && { by: work, use: said[0], limits: said[1], rule: said[2] };
  }
  private static words(): Record<string, [use: string, limits: string[], rule: string]> {
    const mends = this.found(/Heal \(([^)]+)\)/, this.procedure('beddedRest'));
    const fish = `catches a day's food in ${this.hours('rules/roles.kyr', /Action cast_line[^]*?Time (\d+)\./)}`;
    const none = 'A second adds nothing.', bed = 'A bed is still better.', once = 'Once a day, and by daylight.';
    return {
      cooking: [`A ration cooked in it lasts the company ${this.hours('rules/needs.kyr',
        /carriesFor\(\?g, cooking\).*Increase nextMeal\(\?g\) by (\d+)/)} longer.`, [none], 'needs.kyr\'s meal, care.kyr\'s rest_meal'],
      camp_bedding: [`Slept in at a camp, it mends ${mends} more health and gives back one more spell.`,
        ['One to a sleeper, the worst hurt first.', bed], 'GearWork.bedded; vocabulary.json\'s bedded_rest'],
      camp_shelter: [`Pitched at a camp, it mends all the company ${mends} more health, and keeps the cold of a pass off them.`,
        [none, bed], 'GearWork.bedded; services.kyr\'s underCanvas'],
      camp_fuel: ['Burned at a camp on a pass, it keeps off the night\'s cold.', ['Then it is spent.'],
        'services.kyr\'s byFire; roads.kyrt\'s fire'],
      drinking_water: [`With water to drink, the company below ground eats after ${this.hours('generation/deep/sites.kyrt',
        /_gone_down.*Set nextMeal\(party\) to watch\(clock\) \+ (\d+)/)}, and not after 1.`, [none],
      'sites.kyrt\'s gone_down'],
      door_fastening: ['Made fast on the door where you rest below ground, it keeps wanderers out.',
        ['Only while you sleep.', 'It is kept.'], 'passages.kyr\'s barredIn; sites.kyrt\'s wanders'],
      loud_call: ['Blown, it brings a savage creature out of its room to you.',
        ['Only from a room you have been in.', 'What lives in water stays there.'], 'inhabitants.kyr\'s rouse'],
      fish_catching: [`At a ford or a waterside, it ${fish}.`, [once], 'roles.kyr\'s cast_line'],
      fish_hooking: [`With a line of twine to it, it ${fish} at a ford or a waterside.`, [once], 'roles.kyr\'s cast_line'],
      fish_lining: ['The line that a fish hook wants.', ['By itself it catches nothing.'], 'roles.kyr\'s cast_line'],
      blade_whetting: [this.whetted(), ['Only in close fighting.', none], 'GearWork.bladed; vocabulary.json\'s whetted_blades'],
    };
  }
  private static procedure(id: 'beddedRest' | 'whetted'): string {
    return Content.abilities.find(a => a.id === RuleConstants.combat.ids[id])!.description!;
  }
  private static whetted(): string {
    const effect = this.procedure('whetted'), id = this.found(/Apply (\w+)/, effect);
    return `Carried to a rest, it gives each cutting or stabbing blade +${Conditions.of(id)!.modifiers?.bonusMeleeDamage} damage`
      + ` for ${this.found(/for (\d+ hours)/, effect)} after.`;
  }
  // A rule's count of tens of minutes, as hours.
  private static hours(file: string, at: RegExp): string {
    const n = Number(this.found(at, readFileSync(join(process.cwd(), 'data', file), 'utf8'))) / 6;
    return `${n} hours`;
  }
  private static found(at: RegExp, text: string): string {
    const found = at.exec(text)?.[1];
    if (!found) { throw new Error(`The rule a thing's entry is read from has changed: ${at.source}`); }
    return found;
  }
}
