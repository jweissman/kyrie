import { expect } from 'bun:test';
import { EngineHost } from '../../web/engine/engine-host';
import { Journey } from '../../src/session/journey';
import { GoldFollower } from './gold-follower';
import { Walked } from './walked';

// A life on a start whose country's town draws a kit (uneasy.kyrt's shape group), come by the road to that town's
// house, the kit's line told there, and the kit asked of the house's keeper (OR-8904; the pin is
// test/features/world/gold-to-the-deep's, the lower rung test/features/world/the-house-hears-the-town). Since 28
// December the kits are the town's, the village's nearest neighbour by road (DR-510): a life's gold had led to the
// house that told of them, and now leads nowhere near it.
export class HouseKit {
  // seed, the kit's installation, the house's line and the sign it teaches, its question, and what asking it teaches
  static readonly starts: [string, string, string, string, string, string][] = [
    ['heduduha', 'toll', 'shouting_told', 'shouting', 'trader_chain', 'toll_known'],
    ['tafofuwe', 'trial', 'cry_told', 'cry', 'house_ask', 'charge_known'],
    ['susuvuze', 'debt', 'come_told', 'come_for', 'house_ask', 'terms_known'],
    ['getenujo', 'stranded', 'bellow_told', 'bellow', 'house_ask', 'fed_known']];
  static async walk([seed, kit, line, sign, ask, taught]: (typeof HouseKit.starts)[number]): Promise<void> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed, origin: 'wanderer', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const c = () => host.played!.campaign, town = this.town(c().installations.map(m => m.id), kit);
    const id = (local: string) => `region${town}${kit}__${local}`, house = `region__${town}_taproom`;
    const knows = (local: string) => c().world.test({ kind: 'call', name: 'knows', args: ['party', id(local)] } as never);
    // By the road to the town, and in at its house.
    await Journey.of(host.played!).play(`>${town}_green`);
    let f = await Walked.fought(host, `go(region__${town}_inn_door,${house})`);
    const told = (f.screen.observed ?? []).some(o => o.id.split('@')[0] === id(line));
    expect({ seed, told, at: f.screen.place.id }).toEqual({ seed, told: true, at: house });
    expect([seed, knows(sign)]).toEqual([seed, true]);
    // Never led to: nothing gold names the kit.
    expect(GoldFollower.rows(f).filter(x => x.tone === 'gold' && (x.row.command ?? x.row.id).startsWith(id(''))))
      .toEqual([]);
    // Begun from there: the house's keeper spoken with, her own question answered, and the kit's asked.
    f = await Walked.fought(host, `talk_to(region__${town}_innkeeper)`);
    const command = (x: { row: { command?: string; id: string } }) => x.row.command ?? x.row.id;
    const pages = new Set<string>();
    for (let n = 0; n < 8 && !knows(taught); n++) {
      const rows = GoldFollower.rows(f), question = rows.find(x => command(x) === id(ask));
      const page = rows.find(x => command(x).startsWith('focus:page:') && !pages.has(command(x)));
      const answer = rows.find(x => !/^(take_leave|focus:)/.test(command(x)));
      const next = question ?? page ?? answer;
      expect({ seed, rows: next ? 'some' : rows.map(x => x.row.label) }).toEqual({ seed, rows: 'some' });
      pages.add(command(next!));
      f = await Walked.fought(host, command(next!));
    }
    expect([seed, knows(taught)]).toEqual([seed, true]);
  }
  // The town the kit is staged in, by its installation: another than the village.
  private static town(installed: string[], kit: string): string {
    const towns = installed.flatMap(i => new RegExp(`^region(s\\d+)${kit}$`).exec(i)?.[1] ?? []);
    expect([kit, towns.length, towns.includes('s1')]).toEqual([kit, 1, false]);
    return towns[0]!;
  }
}
