import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim that only somebody the company does not know could move on (AimAside.stranger, OR-13145). Promised that the
// seven names would be cast on the new bell, a cleric read on five pages of a small town that what it waited on was
// still to be found, and was led to other work; the road out to the bell-founder's foundry stood on the page, untaken.
const town = `
  Place town "Quillet" is settlement.
  Place cottage "the cottage" is room within town indoors.
  Place green "the green" is room within town outdoors.
  Place taproom "the taproom" is room within town indoors.
  Place foundry "the foundry" is room within town indoors.
  Passage step "the step" is doorway between cottage and green.
  Passage door "the inn door" is doorway between green and taproom.
  Passage bank "the sea-bank road" is path between green and foundry.
  Relation cutNames(entity). Relation cutPlain(entity). Relation washed(group).
  Entity bell: thing "the bell".
  Person greave "Maudlin Greave" at cottage { Role "a widow". Peaceable. }
  Person sount "Perpetua Sount" at foundry { Role "a bell-founder". Peaceable. }
  Topic names with greave "Promise the seven names" when not promiseMade(names_promise) once {
    Says "Put his name on it.". On discuss { Assert promiseMade(names_promise). }
  }
  Topic cut with sount "Tell her to cut the seven names" when not cutNames(bell) once {
    Says "She cuts them.". On discuss { Assert cutNames(bell). }
  }
  Promise names_promise "to have the seven names cast on the bell" to greave
    kept when cutNames(bell) "Somewhere a woman puts down a broom." { }
    broken when cutPlain(bell) "Somewhere a woman shuts a drawer." { }.
  Objective wash when not washed(party) toward taproom "Wash your hands at {taproom}.".
  Action wash_hands(actor: group, site: place) "Wash your hands" at taproom {
    Requires not washed(actor). On success { Assert washed(actor). }
  }
  Company party "You" of 1 at cottage.
  Goal false.`;
const promised = async () => {
  const t = await Tiny.start(town, { horizon: ['inhabitants', 'needs'] });
  return (await t.play('Promise the seven names')).follow('names_promise_aim');
};

describe('an aim that waits on somebody not met yet', () => {
  it('says so, and is not left for other work while a way here was never taken', async () => {
    const t = await promised();
    await t.play('To the green');
    expect(t.glance.continuance?.said).toBe('Your aim waits for somebody you have not met yet.');
    // The promise is the aim still, and nothing is led to for it. Both ways never taken are offered, either of which
    // may come to whoever it waits for. The taproom's has the mark of the other aim, to wash, whose step it is: it had
    // stood here as "Take up this aim", which does not say that it is another, nor which. It waits
    // under More (OR-14399).
    expect([t.gold, t.glance.acts.map(a => [a.label, a.note])]).toEqual([[],
      [['To the taproom', 'another aim'], ['To the foundry', undefined]]]);
    expect(t.glance.offer?.rest.map(a => a.label)).toContain('Take up this aim');
    expect(t.screen.aims?.find(a => a.followed)?.id).toBe('t__names_promise_aim');
  });
  it('is led to them once they are met', async () => {
    const t = await promised();
    await t.play('To the green', 'To the foundry');
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Perpetua Sount']);
  });
});
