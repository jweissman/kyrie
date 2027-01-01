import { describe, expect, it } from 'bun:test';
import { Doable } from '../../src/presentation/doable';
import { Tiny } from '../support/tiny';

// What whoever is in a place says to the company as it comes in raises a question of them, and while the company stays
// the page has a row that asks it (OR-12177; TalkWeight.raised). "Colin Brook's party is not up", said Alarion, and the
// rows were for a man who would come along, an old woman with a price and a notice: of eight led lives none asked.
const inn = `
  Place yard "the yard" is room outdoors.
  Place inn "the inn" is room indoors.
  Place mill "the mill" is room indoors.
  Passage door "the inn's door" is doorway between yard and inn.
  Passage lane "the lane" is path between yard and mill taking 5 minutes.
  Company party "You" of 1 at yard.
  Person alarion "Alarion" at inn { Role "innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Person aelric "Aelric" at inn { Role "fiddler". Ancestry human. Peaceable. Pronouns he. }
  Person brook "Old Brook" at inn { Role "old hand". Ancestry human. Peaceable. Pronouns she. }
  Entity unup: fact "Colin Brook is not up.".
  Entity boots: fact "A pair of boots stands at the stair-foot.".
  Relation told(group). Relation stood(group). Relation milled(group).
  Rule hail heard at inn when at(party, inn) and not told(party) says "'Colin Brook went down three days ago and is not up,' says {alarion}." said by alarion teaches unup { Assert told(party). }
  Observe boots_seen at inn as fixture when true "A pair of boots stands at the stair-foot." teaches boots.
  Topic whose with alarion "Ask {alarion} whose boots those are" when knows(actor, boots) once { Says "'A guest's.'". }
  Topic after with alarion "Ask {alarion} after Colin Brook" when knows(actor, unup) and not stood(actor) once {
    Says "'He was to wait at the foot of the stair.'". On discuss { Assert stood(actor). } }
  Topic aelric_brings with aelric "Ask {aelric} whether he would come along" when not willing(aelric, actor) once {
    Says "'I would.'". On discuss { Assert willing(aelric, actor). } }
  Topic brook_brings with brook "Ask {brook} whether she would come along" when not willing(brook, actor) once {
    Says "'For a price.'". On discuss { Assert willing(brook, actor). } }
  Objective grind when not milled(party) toward mill "Get to the mill.".
  Objective find when stood(party) toward yard "Find Colin Brook.".
  Goal false.`;
const asks = 'Talk to Alarion — ask after Colin Brook';
// The rows among the four, as the page draws them.
const drawn = (t: Tiny): string[] => {
  const { glance, screen } = t.look(), rows = new Map(Doable.of(glance, screen).map(r => [r.id, r.called ?? r.label]));
  return glance.acts.map(a => rows.get(a.choice) ?? a.label);
};
describe('a question raised as the company comes in', () => {
  it('is a row of the page, another aim followed, while the company stays and has not asked', async () => {
    const t = await Tiny.start(inn, { horizon: ['people'], follow: 'grind', unread: true });
    await t.play('>t__inn');
    // The followed aim's step leads still, and it is this question and not whose boots those are, which gives no aim.
    expect(drawn(t).slice(0, 2)).toEqual(['To the yard', asks]);
    await t.play('^Wait a while');
    expect(drawn(t)).toContain(asks);
    // Asked, his answer gives an aim, and that is the row now: it had been in the notes alone (OR-12187).
    await t.play('^Ask Alarion after Colin Brook');
    expect(drawn(t).filter(r => r.includes('Colin Brook'))).toEqual(['Resolve to find Colin Brook']);
  });
  // However much else there is to ask of them: a storekeeper led for the man her counter remembers had opened on twelve
  // other things of hers, one a press, and he was on her second page (OR-13283).
  it('is what their talk opens on, whatever else there is to ask of them', async () => {
    const more = ['bell', 'well', 'mill_race', 'toll'].map(x => `Topic ${x} with alarion "Ask {alarion} about the ${x}" when true once {
    Says "'Old as the inn.'". }`).join('\n  ');
    const t = await Tiny.start(inn.replace('Topic whose with', `${more}\n  Topic whose with`), { horizon: ['people'], follow: 'grind', unread: true });
    await t.play('>t__inn');
    expect(t.look().glance.acts.find(a => a.subject === 't__alarion')?.for).toMatch(/after/);
  });
  // Met already, and still down there: asking would give no aim the company does not hold (OR-12186). The aim itself
  // is what there is to take up, beside the step of the one followed.
  const met = inn.replace('says "\'Colin Brook went down', 'says "\'{colin} went down')
    .replace('"Colin Brook is not up."', '"{colin} is not up."')
    .replace('Goal false.', `Person colin "Colin Brook" at yard { Role "delver". Ancestry human. Peaceable. Pronouns he. }
  Relation brought(group).
  Objective lift when not brought(party) toward colin "Get Colin Brook up, and bring him in.".
  Goal false.`);
  it('is the aim itself where the company holds it, whatever it follows, till it is taken up', async () => {
    const t = await Tiny.start(met, { horizon: ['people'] }), lift = 'Resolve to get Colin Brook up';
    t.follow('grind');
    expect(drawn(t)).not.toContain(lift);
    await t.play('>t__inn');
    expect(drawn(t).slice(0, 1)).toEqual(['To the yard']);
    expect(drawn(t)).toContain(lift);
    await t.play('^Wait a while');
    expect(drawn(t)).toContain(lift);
    t.follow('lift');
    expect(drawn(t)).not.toContain(lift);
  });
  // Nor another aim, of whoever is here, for a word that names them: "a careful hand drew the map by Elara's door" had
  // offered pufopude's warrior the draught Elara steeps, on the page where she asked for Wilkin Pike.
  it('is of whoever is spoken of, not of whoever is here to be named', async () => {
    const t = await Tiny.start(met.replace('"A pair of boots stands at the stair-foot.".\n  Relation', `"A map is pinned up by {alarion}'s door.".
  Relation steeped(group). Objective draught when not steeped(party) toward alarion "Find a draught: ask Alarion.".
  Topic herbs with alarion "Ask {alarion} for a draught" when not steeped(actor) once {
    Says "'Bring me herbs.'". On discuss { Assert steeped(actor). } }
  Relation`), { horizon: ['people'], follow: 'grind', unread: true });
    await t.play('>t__inn');
    expect(drawn(t).filter(r => r.startsWith('Resolve'))).toEqual(['Resolve to get Colin Brook up']);
  });
});
