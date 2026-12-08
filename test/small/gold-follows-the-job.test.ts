import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { Undertakings } from '../../src/presentation/undertakings';
import { CompanyGoals } from '../../web/reader/company-goals';
import type { AppState, ReaderApp } from '../../web/reader/reader-app';

// The gold follows the job taken up (OR-7985). On the cold round of 7 December Edith, following "Earn your living",
// asked Holgar about the rats in the corn-store and took the job; for the rest of the round the gold led back to the
// salt-house and every step of the job was "another aim", and her character page drew only the aim followed, so she
// could follow no other. A job asked for is followed now, the living set aside and gone back to once the job is done;
// and the company's page draws the engine's Follow row for every aim held.
const town = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place shop "the salt-house" is room at 1, 0 indoors.
  Place store "the corn-store" is room at 0, 1 indoors.
  Passage door "the salt-house door" is door between yard and shop.
  Passage hatch "the corn-store's door" is door between yard and store.
  Company party "You" of 1 at yard.
  Person holgar "Holgar" at yard { Role "the salter". Ancestry human. Peaceable. Pronouns he. }
  Measure wages(group). Relation given(group). Relation cleared(group). Relation heard(group).
  Topic holgar_rats with holgar "Ask Holgar about the rats in the corn-store" when not given(actor) once {
    Says "'Kill them,' says Holgar. 'Ten coin.'". On discuss { Assert given(actor). } }
  Topic holgar_news with holgar "Ask Holgar for news" when not heard(actor) once {
    Says "'A light at the mill, and a ford gone,' says Holgar.". On discuss { Assert heard(actor). } }
  Action clear(actor: group, site: place) "Clear the rats out" {
    Requires able(actor) and at(actor, site) and at(actor, store) and given(actor) and not cleared(actor).
    On success { Assert cleared(actor). }
  }
  Objective living when wages(party) < 20 toward shop "Earn your living at the salt-house.".
  Objective rats when given(party) and not cleared(party) toward store "Clear the rats out of the corn-store.".
  Objective mill when heard(party) toward yard "Look into the light at the mill.".
  Objective ford when heard(party) toward yard "Look into the ford.".
  Goal false.`;
const start = () => Tiny.start(town, { horizon: [], seed: 'job',
  party: [{ name: 'Edith', raceId: 'human', classId: 'warrior' }] });
describe('a job taken up', () => {
  it('is followed, the gold on its way, and the aim it was taken over is followed again once it is done', async () => {
    const t = await start(), c = t.campaign;
    t.follow('living');
    await t.play('Talk to Holgar', 'about the rats in the corn-store');
    expect(Undertakings.followed(c)?.id).toBe('t__rats');
    await t.play('Take your leave');
    expect(t.gold.map(a => a.label)).toEqual(["To the corn-store"]);
    await t.play('To the corn-store', 'Clear the rats out');
    expect(Undertakings.followed(c)?.id).toBe('t__living');
  }, 30000);
  it('is not a rumour among several that a question gave rise to', async () => {
    const t = await start(), c = t.campaign;
    t.follow('living');
    await t.play('Talk to Holgar', 'for news');
    expect(Undertakings.followed(c)?.id).toBe('t__living');
  }, 30000);
  it('can be set aside for any aim held, by the Follow rows the company\'s page draws', async () => {
    const t = await start();
    t.follow('living');
    await t.play('Talk to Holgar', 'about the rats in the corn-store', 'Take your leave');
    const frame = Glanced.of(t.session).frame(), state = { frame, view: 'here', open: [], cursor: 0 } as unknown as AppState;
    const app = { get state() { return state; } } as unknown as ReaderApp;
    const page = renderToStaticMarkup(createElement(CompanyGoals.View, { app }));
    expect(page).toContain('Following Clear the rats out of the corn-store');
    expect(page).toContain('data-act="follow:t__living"');
  }, 30000);
});
