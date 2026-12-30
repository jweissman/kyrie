import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { Travel } from '../../src/session/travel';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// A light gone out on a journey, another carried (OR-13689; impatient-presser-v3-14, P45, P76 and P104): a walk of four
// rooms had stopped at the second to ask for the one press that lights the next. It is lit on the way, and told.
const deep = (more: string) => `
  Place yard "the yard" is room outdoors.
  Place stair "the stair foot" is room underground. Place hall "the long hall" is room underground.
  Place cell "the cell" is room underground. Place well "the well-room" is room underground.
  Passage steps "the steps" is stair between yard and stair taking 10 minutes.
  Passage arch "the arch" is path between stair and hall taking 10 minutes.
  Passage crack "the crack" is path between hall and cell taking 10 minutes.
  Passage slope "the slope" is path between cell and well taking 10 minutes.
  Initially Assert unlit(stair). Initially Assert unlit(hall). Initially Assert unlit(cell). Initially Assert unlit(well).
  ${more}
  Company party "You" of 1 at stair. Goal false.`;
const torch = 'light_item(t__party_1__torch)', candle = 'light_item(t__party_1__candle)';
const legs = ['go(t__arch,t__hall)', 'go(t__crack,t__cell)', 'go(t__slope,t__well)'];
// Down by every room to the last, and back at the stair foot unless it stays (deepest); then by a torch with no more
// than a quarter of an hour in it. spent: its candle lit and put out for good before.
const below = async ({ more = '', spent = false, deepest = false } = {}) => {
  const t = await Tiny.start(deep(more), { horizon: ['belongings', 'inhabitants'] });
  for (const act of [...legs, ...deepest ? [] : ['travel:t__stair'],
    ...spent ? [candle, 'douse_light(t__member_party_1)'] : [], torch]) { await Played.leg(t.session, act); }
  const waits = Math.ceil((t.look().screen.expedition.flame!.left! - 15) / 10);
  for (let i = 0; i < waits; i++) { await Played.leg(t.session, 'wait'); }
  return t;
};
// The rats gone from one place to another.
const moved = (t: Tiny, from: string, to: string) => {
  const c = t.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
  const at = (place: string) => ({ kind: 'call', name: 'at', args: ['t__rats', place] });
  c.commit(c.world.apply([{ kind: 'retract', call: at(from) }, { kind: 'assert', call: at(to) }]));
};
const went = async (t: Tiny, to: string) => {
  await t.perform(`travel:${to}`);
  const j = t.session.journeyed!;
  return { at: t.where(), arrived: j.arrived, stopped: j.stopped, did: j.legs.map(l => l.command),
    way: Travel.way(j).map(w => w.text) };
};

describe('a light gone out on a journey', () => {
  it('is followed by the next the company carries, lit on the way and told, and the journey goes on', async () => {
    const t = await below(), host = new EngineHost(() => { /* no page */ });
    (host as unknown as { session: PlaySession }).session = t.session;
    const frame = await host.handle({ kind: 'travel', destination: 't__well' }) as Frame;
    expect([frame.travel!.arrived, frame.travel!.stopped, frame.screen.dark]).toEqual([true, undefined, false]);
    expect(frame.travel!.legs.map(l => [l.place, l.lines])).toEqual([['the long hall', ['Your torch gutters out.']],
      ['the long hall', ['You light a candle.']], ['the cell', []], ['the well-room', []]]);
    expect(frame.leaf.glance!.came).toStartWith('By the long hall and the cell, to the well-room: ');
  });
  it('is followed so on the way out as well, told at the journey\'s end, and by nothing where it ends', async () => {
    const t = await below({ deepest: true });
    expect(await went(t, 't__stair')).toEqual({ at: 't__stair', arrived: true, stopped: undefined, did: ['go(t__slope,t__cell)',
      candle, 'go(t__crack,t__hall)', 'go(t__arch,t__stair)'], way: ['Your torch gutters out.', 'You light a candle.'] });
    const short = await below();
    expect(await went(short, 't__hall')).toMatchObject({ arrived: true, did: [legs[0]!] });
    expect(short.screen.dark).toBe(true);
  });
  it('stops the journey as before where no other is carried, or where something there asks for the player', async () => {
    expect(await went(await below({ spent: true }), 't__well')).toEqual({ at: 't__hall', arrived: false,
      stopped: 'It is dark here, and no light burns', did: [legs[0]!], way: [] });
    const met = await below({ more: 'Place den "a den" is room underground. '
      + 'Person rats "the rats" at den { Role "rats". Species rat. Level 1. Numbers 1. Temperament savage. }' });
    moved(met, 't__den', 't__hall');
    const at = await went(met, 't__well');
    expect([at.at, at.arrived, at.did]).toEqual(['t__hall', false, [legs[0]!]]);
  });
});
