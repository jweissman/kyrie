import { describe, expect, it } from 'bun:test';
import { GlanceLeads } from '../../src/presentation/glance-leads';
import { GlancePage, type GlancePass } from '../../src/presentation/glance-page';
import { GlanceRows } from '../../src/presentation/glance-rows';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';

// A page is made by named passes in one order (GlanceRows, GlanceLeads; DR-429): each takes what the one before left,
// so that which comes after which is read in the lists and nowhere else, and what the page reads is read once.
const green = `
  Place green "the green" is room outdoors.
  Place mill "the mill" is room outdoors.
  Passage lane "the lane" is path between green and mill.
  Company party "You" of 1 at green.
  Objective on when not been(party, mill) toward mill "Go to {mill}.".
  Goal false.`;
describe('the page made in passes', () => {
  it('names each pass once, and puts what holds a row back before what leads, and the safe going last', () => {
    const names = [...GlanceRows.held, ...GlanceRows.about, ...GlanceLeads.passes].map(p => p.name);
    expect(new Set(names).size).toBe(names.length);
    const order = ['drawn', 'again', 'unchosen', 'spent', 'aimed', 'asked', 'past', 'folded', 'pulled', 'readied'];
    expect(names.filter(n => order.includes(n))).toEqual(order);
    // After it, what is said of the rows alone (OR-13722).
    expect(names.slice(-2)).toEqual(['readied', 'offered']);
  });
  it('gives each pass what the one before it left', async () => {
    const t = await Tiny.start(green, { horizon: [] }), page = new GlancePage(t.campaign,
      ScreenModel.build(t.campaign), undefined, { kept: [], known: false, changed: [] });
    const add = (name: string): GlancePass<string[]> => ({ name, of: made => [...made, name] });
    expect(page.through([add('first'), add('second')], ['start'])).toEqual(['start', 'first', 'second']);
  });
  it('reads each part of the page once, whoever asks', async () => {
    const t = await Tiny.start(green, { horizon: [] });
    t.follow('on');
    const page = new GlancePage(t.campaign, ScreenModel.build(t.campaign), undefined,
      { kept: [], known: false, changed: [] });
    expect(page.reading).toBe(page.reading);
    expect(page.leads.acts.find(a => a.continues)?.exit).toBeDefined();
    expect(page.rows.cands.length).toBeGreaterThanOrEqual(page.rows.leadable.length);
  });
});
