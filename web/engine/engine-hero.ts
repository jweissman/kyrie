import type { Starting } from './engine-starts';
import type { Face } from '../../src/ports/presentation-resources';
import type { Setting } from '../../src/creation/protocol';
import { Origins } from '../../src/world/origins';
import { Standings } from '../../src/world/standings';
import { DraftLife } from '../../src/campaign/draft-life';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { Persona } from '../../src/ports/persona';
import { CharacterFacts } from '../../src/rules/character-facts';
import { BackgroundCatalog } from '../../src/rules/background-catalog';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { Heroes, type HeroShown } from '../../src/presentation/hero-shown';

// The life a making has come to, as the company's own page will show it once it has set out (HeroShown, DR-377): made
// from the start its set-out asks for (DraftLife), with the trade and the pack its reason for coming gives it and as
// its standing outfits it (WorldAssembler.assemble's own steps), and called as the family it comes home to is
// (Origins.called), so that its name, its ways, its scores and its weapon are the
// ones it has.
export class EngineHero {
  static of(start: Starting, at: { face?: Face; origin?: NonNullable<Setting['origins']>[number] }): HeroShown {
    const chosen = start.party[0]!, { face, origin } = at;
    const member = origin ? Standings.kit(Origins.called(Origins.member(origin, chosen, true), origin.family)) : chosen;
    const c = DraftLife.of(start.seed, member);
    const sheet = CharacterSheets.sheet(ItemCatalog.canon, c);
    const race = Content.race(ItemCatalog.canon, c.raceId)?.name ?? c.raceId;
    const calling = Content.classes[c.classId ?? '']?.name ?? c.classId ?? '';
    const trade = CharacterFacts.given.backgrounds()[c.backgroundId ?? ''], name = member.name ?? c.name;
    const persona = c.persona && CharacterSheets.told(ItemCatalog.canon, c, Persona.unpack(c.persona),
      { name, pronouns: member.pronouns });
    return Heroes.of({ name, line: `${race} ${calling}`.trim().toLowerCase(), level: c.base.level,
      hp: c.state.hp, maxHp: c.base.maxHp, ...face ? { face } : {},
      ...trade ? { background: BackgroundCatalog.called(trade, member.pronouns) } : {} },
    persona ? { ...sheet, persona } : sheet);
  }
}
