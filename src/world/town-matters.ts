import type { Settlement } from './region-writer';
import { ModuleSource } from './kyr-values';
import type { Asked } from './region-news';

// What is the matter here: the broad question a stranger can put to whoever keeps a town's travellers, its merchant
// and its priest (the owner, OR-423: "the player knows too much";
// doc/design/conversation-and-combat.md (archived: docs-prune-2026-12-28) §1). A new
// life had been offered at once some seventeen questions about things it had never heard of: the quarry, the drain,
// the scholar upstairs, the king-barrow. Each of those is asked of someone only once they have told the company what
// the matter is (toldMatter(them, actor), the discovery rules'); this is the asking, in their own words, and the few
// broad questions besides (what is out in the country round, a room, news) stay open from the first.
export class TownMatters {
  static readonly q = JSON.stringify;
  // The first town's have the undertown and its lodgers to speak of; every other's, what there is of a place of its
  // kind (own: RegionNews.own).
  static lines(s: Settlement, own?: Record<Asked, string>, unless = ''): string[] {
    return this.told(s, own).flatMap(([who, says]) => TownMatters.asked(who, TownMatters.label(s, who), says, unless));
  }
  // The same in a country's town, whose keepers say it unasked as well (bonds.kyr's firstWord), and to a champion who
  // offers them help in place of asking (roles.kyr's offer_help).
  static withFirstWords(s: Settlement, own?: Record<Asked, string>): string[] {
    return [...this.lines(s, own, this.helped),
      ...this.told(s, own).flatMap(([who, says]) => TownMatters.firstWord(who, says))];
  }
  private static label(s: Settlement, who: string): string { return `Ask {${who}} what the matter is in ${s.name}`; }
  // Each of its three, and the words they have for it.
  private static told(s: Settlement, own?: Record<Asked, string>): [string, string][] {
    const keeper = `${s.id}_innkeeper`, merchant = `${s.id}_merchant`, priest = `${s.id}_priest`;
    return [
      [keeper, own ? this.said(own.innkeeper, keeper)
        : `'Who owes the house, who lodges upstairs, and what is under the town that nobody goes near,' says {${keeper}}. 'Ask me.'`],
      [merchant, own ? this.said(own.merchant, merchant)
        : `'Trade is poor,' says {${merchant}}. 'Folk talk of the old places out in the country, and of trouble under the town.'`],
      [priest, own ? this.said(own.priest, priest)
        : `'The dead do not all lie quiet here,' says {${priest}}, 'and the living bring me their quarrels.'`]];
  }
  // A piece of news said by somebody: its first sentence, who says it, and the rest.
  private static said(news: string, who: string): string {
    const [, first, end, rest] = /^(.*?)([.?!])(?:\s+(.*))?$/.exec(news)!;
    return `'${first}${end === '.' ? ',' : end}' says {${who}}.${rest ? ` '${rest}'` : ''}`;
  }
  // In the reference game's town, thin and mundane (the owner, 26 November: "extremely simple and mostly mundane, and
  // very thin for the first town, so that plot hooks stand out as you uncover them"): there is no lodger, debt or
  // cellar to ask after, and its three say so in their own words (OR-1082).
  // Each archetype's three say it in their own words (SettlementArchetypes: the woods' and the coast's).
  static plain(s: Settlement, said: [string, string, string]): string[] {
    const keeper = `${s.id}_innkeeper`, merchant = `${s.id}_merchant`, priest = `${s.id}_priest`;
    return [keeper, merchant, priest].flatMap((who, i) => {
      const says = said[i]!.replace('{keeper}', `{${keeper}}`).replace('{merchant}', `{${merchant}}`)
        .replace('{priest}', `{${priest}}`);
      return [...TownMatters.asked(who, TownMatters.label(s, who), says, this.helped),
        ...TownMatters.firstWord(who, says)];
    });
  }
  private static firstWord(who: string, says: string): string[] {
    return [ModuleSource.entity(this.provenance, `${who}_word`, 'fact', says.replaceAll(`{${who}}`, '{?g}')),
      ModuleSource.asserted(this.provenance, 'firstWord', who, `${who}_word`)];
  }
  private static readonly provenance = { generator: 'town-matters', construct: 'Initially' };
  private static readonly helped = ' and not companyHolds(actor, born_champion)';
  private static asked(who: string, label: string, says: string, unless: string): string[] {
    const q = TownMatters.q, then = [ModuleSource.change('assert', 'toldMatter', who, 'actor')];
    const kyr = [`  Topic ${who}_matter with ${who} ${q(label)} when not toldMatter(${who}, actor)${unless} once {\n`
      + `    Says ${q(says)}.\n    On discuss { Assert toldMatter(${who}, actor). }\n  }`];
    // The Topic its lines make, as a value (OR-8067): its Kyr one line of the writer's, as it was.
    return ModuleSource.topic({ id: `${who}_matter`, keeper: who, title: label, says, knows: [], once: true, then,
      when: `not toldMatter(${who}, actor)${unless}` }, kyr, { generator: 'town-matters', construct: 'Topic' });
  }
}
