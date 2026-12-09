import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { RunnerFidelity } from '../../src/cli/runner-fidelity';
import { PlaySession } from '../../src/session/play-session';

// A mark's promise read whole (the Atlas's honesty census, OR-8299): a press is read by every event it brought, and a
// telling's payoff by what the hearer it moves then does.
// OR-8304: the starstone seam kindled, and the badger in the drift fell on the company at once; only the fight's event,
// the press's last, had been read, so a wonder woken read as none.
const glade = `
  Place glade "the glade" is room at 0, 0 outdoors.
  Company party "You" of 1 at glade.
  Thing wonder_stone "a standing stone humming" at glade is scenery {
    Marvel.
    State unwoken "A standing stone hums, very low, a note you feel in your teeth.".
    State woken "The stone is quiet, and warm to the hand.".
    Change meet "Lay a hand on the humming stone" from unwoken to woken.
  }
  Person boar "an old boar" at glade { Role "an old boar". Species boar. Numbers 1. Level 1. Temperament territorial. }
  Rule roused when state(wonder_stone, woken) and not assails(boar, party) once { Assert assails(boar, party). }
  Goal false.`;
// OR-8303: the reeve, told how Mardle counts the droves, takes his book (a telling that sways: CL-31, Aspects: its
// payoff); the census had read a payoff only as an item, coin or a member come to the company.
const green = `
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Person reeve "the reeve" at green { Role "the reeve". Ancestry human. Peaceable. Pronouns she. }
  Entity clerk: group "Mardle". Entity book: thing "Mardle's tally-book".
  Entity forged: fact "The count written over".
  Initially Assert established(forged). Initially Assert knows(party, forged). Initially Assert keeps(clerk, book).
  Topic mardle with reeve "Tell the reeve how Mardle counts the droves" when knows(actor, forged) and keeps(clerk, book) and not covets(reeve, book) once {
    Says "'He keeps the Rì's book, and I keep the Rì's march,' says the reeve.".
    On discuss { Assert covets(reeve, book). }
  }
  Rule reeve_has_book when covets(reeve, book) and not keeps(reeve, book) {
    Retract covets(reeve, book). Retract keeps(clerk, book). Assert keeps(reeve, book).
  }
  Goal false.`;
const read = async (kyr: string, label: RegExp, horizon: string[]) => {
  const t = await Tiny.start(kyr, { horizon }), save = t.campaign.save();
  const glance = { ...t.glance, acts: t.glance.acts.filter(a => label.test(a.label)) };
  expect(glance.acts.length).toBe(1);
  const fork = () => PlaySession.fromSave(structuredClone(save));
  return { act: glance.acts[0]!, fidelity: await RunnerFidelity.of(glance, fork) };
};

describe('a mark\'s promise, read whole', () => {
  it('a wonder woken and a fight it rouses at the same press: the wonder kept', async () => {
    const { act, fidelity } = await read(glade, /standing stone/, ['inhabitants']);
    expect(act.aspects).toContain('wonder');
    expect(fidelity.drawn).toContain('wonder');
    expect(fidelity.broken).toEqual([]);
  });
  it('a telling that sways its hearer: the payoff kept by what the hearer does', async () => {
    const { act, fidelity } = await read(green, /reeve/i, ['inhabitants']);
    expect(act.aspects).toContain('payoff');
    expect(fidelity.drawn).toContain('payoff');
    expect(fidelity.broken).toEqual([]);
  });
});
