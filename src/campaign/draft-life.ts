import { Content, type CreatureGenerationContext } from '../content';
import type { Creature } from '../creature';
import { ItemCatalog } from '../item-catalog';
import { Creation } from '../rules/creation';
import { Formations } from '../rules/formations';
import { CompanyChoices } from './company-choices';
import { ModuleBundle } from './module-bundle';

// The life a making has come to, made before it sets out as it will be when it does (DR-377: "a clean way to preview
// the character during creation"): its scores with its people's and its trade's, its hit points, what it holds and
// knows. One making for both (CompanyChoices.life, from the seed a drawn country gives its first companion), so that
// the page shown at the end of a making is of the very life the country begins with (test/set-out-ready).
export class DraftLife {
  // A drawn country's first companion, by its module and its place in it.
  private static readonly at = { module: 'region', member: 'party_1' };
  static of(seed: string, chosen: CreatureGenerationContext): Creature {
    const catalog = ItemCatalog.canon, { module, member } = this.at;
    const formations = Formations.recognize([{ raceId: chosen.raceId, classId: Creation.classId(chosen.classId ?? '') }]);
    const life = CompanyChoices.life(chosen, CompanyChoices.gear(chosen, catalog), formations);
    const own = `${ModuleBundle.seeded(seed, module, { id: module, bundle: '' })}:creature:${member}`;
    return new Content(own).createCreature(catalog, `${module}__${member}`, life, 'self');
  }
}
