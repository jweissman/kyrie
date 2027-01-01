import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Pursuit } from '../../src/session/pursuit';

// What is done about somebody without a word is no row of their talk (OR-8659), so the talk is never led for it
// (OR-12970). In three of six lives read past their eightieth press the aim was a lamp to hang over a fisher's door,
// or a miller's dish to look over: the row said "Hang the lamp in the ring", in gold, and pressed it opened his talk,
// where there was nothing but to take leave; the company went out and home for it a hundred presses.
const hut = `
  Place hut "the fishing-hut" is room indoors.
  Company party "You" of 1 at hut.
  Person fisher "Ivel" at hut { Role "a fisher". Ancestry human. Peaceable. Pronouns he. }
  Relation asked(group). Relation hung(group).
  Topic fisher_ring with fisher "Ask Ivel about the empty ring" when true once {
    Says "'It held a lamp,' says Ivel.". On discuss { Assert asked(actor). } }
  Action hang(actor: group, site: place) "Hang the lamp in the ring" before fisher {
    Requires able(actor) and at(actor, site) and at(actor, hut) and asked(actor) and not hung(fisher).
    On success { Assert hung(fisher). }
  }
  Objective lamp when asked(party) and not hung(fisher) toward hut "Take the lamp back to Ivel.".
  Goal false.`;
describe('a deed about somebody that the aim waits on', () => {
  it('is led for itself, once, and done when it is pressed', async () => {
    const t = await Tiny.start(hut, { horizon: [], unread: true });
    await t.play('Talk to Ivel', 'about the empty ring', 'Take your leave');
    Pursuit.follow(t.campaign, 't__lamp'); t.look();
    const rows = t.leaf.glance!.acts;
    expect(rows.filter(a => a.for?.startsWith('t__hang'))).toEqual([]);
    expect(rows.filter(a => a.command?.startsWith('t__hang')).map(a => [a.label, a.aspects.includes('undertaking')]))
      .toEqual([['Hang the lamp in the ring', true]]);
    await t.play('Hang the lamp in the ring');
    expect(t.world.test(ModuleWriter.call('t__hung', 't__fisher'))).toBe(true);
  });
});
