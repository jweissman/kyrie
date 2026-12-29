import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Owed } from '../../src/narrative/owed';
import { PlayerView } from '../../src/presentation/player-view';
import { Voice } from '../../src/narrative/voice';
import { VoiceContext } from '../../src/narrative/voice-context';

// What is green inside a talk is green outside it (the owner, 18 November: the wagoner's thanks, two coins, drawn green
// in his talk, and neither his likeness nor his row in the scene said so): someone with something for the company now
// (Owed) is a payoff where the place leads with them, on their likeness and in the people lens, as the act inside is.
// The prologue's wagoner in the ditch, alone on a road (OR-7494: a1 had drawn a whole country for him).
const ditch = `
  Place road "the road in" is room outdoors.
  Company party "You" of 1 at road.
  Relation wayIn(fact).
  Entity cart_righted: fact "On the way in you got a wagoner's wheel out of the ditch.".
  Person carter "the wagoner" at road {
    Role "a wagoner hauling meal". Peaceable. Pronouns he. Manner grim.
    Greets "The wagoner wipes his hands on his coat. 'Thank you,' he says." when state(cart, righted).
  }
  Thing cart "the cart" at road {
    State ditched "Sacks of meal are roped on the cart.".
    State righted "The cart is back on the road, and the horse stands quiet.".
    Change heave "Heave the wheel out with him" from ditched to righted.
  }
  Topic carter_thanks with carter "Hear the wagoner's thanks" when state(cart, righted) and not wayIn(cart_righted) once {
    Says "'Eat at the inn tonight at my cost,' says the wagoner. He gives you two coins as well.".
    On discuss { Assert wayIn(cart_righted). Increase quantity(actor, gold) by 2. }
  }
  Goal false.`;
describe('a payoff inside a talk is borne outside it', () => {
  it('and never by one with something to sell, for the coin it takes', async () => {
    const sold = (coin: string) => Tiny.start(ditch.replace('Goal false.', `
      Topic meal with carter "Have a meal of the wagoner" when quantity(party, gold) >= 2 once {
        Says "'There,' says the wagoner.". On discuss { ${coin} Increase quantity(actor, rations) by 1. } }
      Topic shop with carter "Talk shop with the wagoner" when craft(actor, craft_mechanisms) once {
        Says "'You know wheels,' says the wagoner.". On discuss { Increase quantity(actor, rations) by 1. } }
      Initially Set quantity(party, gold) to 20. Goal false.`), { horizon: ['inhabitants', 'probing'], earned: true });
    expect((await sold('')).screen.paying).toEqual(['t__meal']);
    const bought = await sold('Decrease quantity(actor, gold) by 2.');
    expect(bought.screen.paying ?? []).toEqual([]);
    // Nor is what anyone of a trade is given owed for something done, as his thanks are for the wheel: thorn's first
    // act on coming in had been to talk shop, before the way that its aim goes (29 December).
    expect(['carter_thanks', 'shop', 'meal'].map(id => Owed.due(bought.campaign.module, `t__${id}`))).toEqual([true, false, false]);
  });
  it('by the wagoner, once his wheel is out of the ditch', async () => {
    const t = await Tiny.start(ditch, { horizon: ['inhabitants', 'probing'], earned: true });
    const heave = PlayerView.choices(t.campaign).find(c => /heave/.test(c.choice.id))!;
    await t.perform(heave.choice.id);
    const glance = t.glance, owed = t.screen.people.filter(p => p.owed).map(p => p.id);
    expect(owed).toEqual(['t__carter']);
    expect(t.screen.paying).toEqual(['t__carter_thanks']);
    for (const who of owed) {
      expect(glance.likenesses?.[who]?.aspects).toContain('payoff');
      expect(glance.lenses.people.promoted.find(a => a.subject === who)?.aspects).toContain('payoff');
      // And its row is the act that pays, done at one press (it had been his talk, the act inside: OR-12946).
      expect(glance.acts.find(a => a.subject === who)?.command).toBe('t__carter_thanks');
      // And spoken to, they take it as that, not as a stranger with a question (cold play 3, CL-22: Leif grinning
      // "before you have said anything at all" after the solemn reckoning he had paid for).
      const context = VoiceContext.of(t.campaign, { kind: 'address', actor: who }, new Set());
      expect(context.owing).toBe('yes');
      expect(Voice.tiers('address', context)[0]!.map(l => l.id).every(id => id.startsWith('address.owing.'))).toBe(true);
    }
  });
});
