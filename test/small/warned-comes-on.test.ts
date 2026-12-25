import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A band that warns the company comes on when its time is up (OR-11505): the page says in how many minutes it will be
// on you. A proud one with no words of its own for coming on had none given it, and temper_closes asks for some, so
// that it warned a company for as long as it stayed (the footpads at Hessel's crossways, the Wood-reeve's woodmen,
// three riggers with belaying-pins and four counting parties' leaders).
describe('whoever warns the company off', () => {
  const at = (temper: string) => Tiny.start(`
    Place lane "The lane" is room.
    Place hut "The hut" is room.
    Passage door "the hut's door" is door between lane and hut.
    Company party "You" of 1 at hut.
    Person toll "Two old rats" at lane { Role "what holds the lane". Species rat. Numbers 2. Level 1. Temperament ${temper}. }
    Goal false.`, { horizon: ['inhabitants'] });
  for (const temper of ['proud', 'territorial']) {
    it(`comes on when its time is up, ${temper} and with no words of its own for it`, async () => {
      const t = await at(temper);
      await t.play('To the lane');
      expect(t.screen.warned).toMatchObject({ id: 't__toll' });
      const warned = () => t.world.test({ kind: 'call', name: 'warned', args: ['t__toll', 'party'] });
      for (let watches = 0; watches < 2 && warned(); watches++) { await t.perform('wait(party)'); }
      expect(warned()).toBe(false);
      expect(t.campaign.history.at(-1)!.combat.length).toBeGreaterThan(0);
    }, 20000);
  }
  it('has words to come on by, whatever its temper, for one and for many', async () => {
    const t = await at('proud'), ids = new Set(t.campaign.module.entities.map(e => e.id));
    const warn = [...ids].flatMap(id => /^temper_words_(\w+?)_warning(?:_many)?$/.exec(id)?.[1] ?? []);
    expect(warn.length).toBeGreaterThan(8);
    expect(warn.filter(temper => !ids.has(`temper_words_${temper}_onslaught`))).toEqual([]);
  }, 20000);
});
