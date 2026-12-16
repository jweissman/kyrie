import { expect } from 'bun:test';
import { EngineHost } from '../../web/engine/engine-host';
import { GoldFollower } from './gold-follower';
import { Walked } from './walked';
import type { Frame } from '../../src/creation/protocol';

// A life on a start that draws a first town's kit (uneasy.kyrt's shape group), followed by its gold alone to the house
// its aim leads to, the kit's line told there, and the kit asked of the house's keeper (OR-8904; the pin is
// test/features/world/gold-to-the-deep's, the lower rung test/features/world/the-house-hears-the-town).
export class HouseKit {
  // seed, the kit's installation, the house's line and the sign it teaches, its question, and what asking it teaches
  static readonly starts: [string, string, string, string, string, string][] = [
    ['heduduha', 'toll', 'shouting_told', 'shouting', 'trader_chain', 'toll_known'],
    ['tafofuwe', 'trial', 'cry_told', 'cry', 'house_ask', 'charge_known'],
    ['susuvuze', 'debt', 'come_told', 'come_for', 'house_ask', 'terms_known'],
    ['getenujo', 'stranded', 'bellow_told', 'bellow', 'house_ask', 'fed_known']];
  static async walk([seed, kit, line, sign, ask, taught]: (typeof HouseKit.starts)[number]): Promise<void> {
    const host = new EngineHost(() => undefined), id = (local: string) => `regions1${kit}__${local}`;
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed, origin: 'wanderer', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const c = () => host.played!.campaign;
    const knows = (local: string) => c().world.test({ kind: 'call', name: 'knows', args: ['party', id(local)] } as never);
    expect(c().installations.some(m => m.id === `regions1${kit}`)).toBe(true);
    const told = (x: Frame) => (x.screen.observed ?? []).some(o => o.id.split('@')[0] === id(line));
    let met: number | undefined;
    for (let n = 0; n <= 4 && met === undefined; n++) {
      if (told(f)) { met = n; break; }
      f = await Walked.fought(host, GoldFollower.pick(f)!.command!);
    }
    expect({ seed, met: met !== undefined, at: f.screen.place.id }).toEqual({ seed, met: true, at: 'region__s1_taproom' });
    expect([seed, knows(sign)]).toEqual([seed, true]);
    // Never led to: nothing gold names the kit.
    expect(GoldFollower.rows(f).filter(x => x.tone === 'gold' && (x.row.command ?? x.row.id).startsWith(`regions1${kit}`)))
      .toEqual([]);
    // Begun from there: the house's keeper spoken with, her own question answered, and the kit's asked.
    f = await Walked.fought(host, 'talk_to(region__s1_innkeeper)');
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
}
