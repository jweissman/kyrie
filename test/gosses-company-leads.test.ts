import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { ModuleWriter } from 'kyr-lang';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';

// Gosse and Hepzibah lead somewhere after their first lines (US-06): the week's first step is the book, in a parcel
// left with Merriman for whoever played the Fool, and the proof is Gosse's old playbill in the property chest. Each
// link is said by someone the company meets, by the labels a player sees.
const city = 'test/fixtures/gosse/city.campaign.json';
const knows = (j: Journey, fact: string) => j.holds('knows', 'party', `pentrice__${fact}`);

describe('Gosse and Hepzibah lead on from their first lines', () => {
  it('in the loft before the yard, both send the company to Merriman for the book', async () => {
    const j = await Journey.start(city, 'g1', { pages: 'read' });
    await j.play('To the Westgate', 'Into the Painted Moon', 'stable loft');
    expect(j.offers('Ask Hepzibah what she is waiting for')).toBe(true);
    await j.play('Ask Gosse what the company needs before its night');
    expect(knows(j, 'book_awaited')).toBe(true);
  }, 120000);
  it('told of the parcel for the Fool, Gosse owns to it and names the bill in Hepzibah\'s chest', async () => {
    const j = await Journey.start(city, 'g1', { pages: 'read' });
    await j.play('To the Westgate', 'Into the Painted Moon', 'Ask Merriman whether anything', 'stable loft');
    expect(j.offers('Ask Gosse what the company needs before its night')).toBe(false);
    const said = await j.play('Tell Gosse a parcel waits in the yard');
    expect(said).toMatch(/property chest/);
    await j.play('Ask Gosse whether the company needs', 'Tell Gosse you will take service');
    expect(j.offers('Ask Hepzibah to open the property chest')).toBe(true);
  }, 120000);
});

// Gosse's hat over the march (NP-19's follow-up): gone west from the green bareheaded (the players' going-on teaches
// hat_gone), he is not told asleep in the wood at Pentrice "with his hat over his ear" (rep_wood), but with his bare
// head on his arms; where the hat came home, or the green was never played, he has it. The campaign that plays both,
// its Pentrice reading the green's fact by import (players.hat_gone).
describe("Gosse's hat at Pentrice", () => {
  it('is over his ear only where the world gave it back to him', async () => {
    const s = await PlaySession.start('data/campaigns/gosses-company.campaign.json', 'hat', NodeBundleSource.shared);
    const c = s.campaign, call = ModuleWriter.call;
    c.commitWorld(c.world.apply(['e4Rested', 'e4Hunt'].map(n => ({ kind: 'assert' as const,
      call: call(`pentrice__${n}`, 'pentrice__rierdan') }))));
    const told = () => (c.module.observations ?? []).filter(o => /gosse_rested/.test(o.id) && c.world.test(o.when!))
      .map(o => o.text).join(' ');
    expect(told()).toContain('with his hat over his ear');
    c.commitWorld(c.world.apply([{ kind: 'assert', call: call('knows', 'party', 'players__hat_gone') }]));
    const bare = told();
    expect(bare).toContain('his bare head on his arms');
    expect(bare).not.toContain('his hat');
  }, 30000);
});
