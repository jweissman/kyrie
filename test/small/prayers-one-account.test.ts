import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { CreationSpells } from '../../src/creation/creation-spells';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { SheetPage } from '../../src/frame/sheet-menu';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';

// One account of what a caster has by heart: creation gave a cleric "Aquatic Bolt, Shield of Faith and Cure Light
// Wounds by heart", and her sheet's "What Gytha can do now" was Comprehend Languages and Obscuring Mist, both under
// "Heal, cleanse, ward or raise at the usual cost" (careful-reader-v3-15, P21-P37; OR-13159). What is offered says
// what it does, and what is not offered says why.
class Cleric {
  static async start(): Promise<Tiny> {
    return Tiny.start('Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.', { party: [{
      name: 'Gytha', raceId: 'human', classId: 'cleric', traits: ['vitalist'], spells: ['aqua_bolt', 'shield', 'cure',
      'cure_moderate', 'minor_restoration', 'cure_serious'] }],
    horizon: ['care', 'canon'] });
  }
  static now(t: Tiny): SheetPage {
    const frame = Glanced.of(t.session).frame(), member = t.screen.party[0]!.id;
    return QuestionMenu.drawn(frame, 'company', [], { member, page: 'acts' }).page!;
  }
  static state(t: Tiny, change: (state: { hp: number; ready?: string[][]; slots?: number[] }) => void): void {
    const lease = t.campaign.creatureStore.acquire([...t.campaign.readout.partyIds]);
    try { change(lease.creatures[0]!.state); lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    t.look();
  }
}
describe('what a caster can cast now', () => {
  it('is said spell by spell, each with its own line, and why each other waits', async () => {
    const t = await Cleric.start();
    const said = () => { const p = Cleric.now(t); return [p.says, p.rows.map(r => r.label).slice(0, -1)]; };
    expect(said()).toEqual([['For a fight: Aquatic Bolt and Shield of Faith.', 'Nobody needs Cure Light Wounds now.'],
      ['Comprehend Languages', 'Obscuring Mist']]);
    expect(Cleric.now(t).rows.slice(0, -1).map(r => /^Let an ally read|^Shroud an ally/.exec(r.about ?? '')?.[0]))
      .toEqual(['Let an ally read', 'Shroud an ally']);
    Cleric.state(t, s => { s.hp = 1; });
    expect(said()).toEqual([['For a fight: Aquatic Bolt and Shield of Faith.'],
      ['Cure Light Wounds', 'Cure Minor Wounds', 'Comprehend Languages', 'Obscuring Mist']]);
    // Spent, they are said to be, with what is still cast at will.
    Cleric.state(t, s => { s.ready = [[]]; s.slots = [0]; });
    expect(said()).toEqual([['No slot is left for Comprehend Languages, Obscuring Mist, Aquatic Bolt, Shield of Faith or '
      + 'Cure Light Wounds until a rest.'], ['Cure Minor Wounds']]);
  });
  // Every spell the first level can cast is one or the other, offered or said to wait, whichever calling's.
  it('leaves none of them out, for any caster', async () => {
    const t = await Cleric.start(), all = t.screen.party[0]!.sheet!.does.filter(d => d.kind === 'spell' && !d.yet);
    const page = Cleric.now(t), told = [...page.says, ...page.rows.map(r => r.label)].join(' ');
    expect([all.length, all.filter(d => !told.includes(d.name)).map(d => d.name)]).toEqual([5, []]);
  });
});
describe('what creation says a caster has by heart', () => {
  it('names what every one of the calling knows, beside what is chosen', () => {
    const catalog = Creation.catalog(), cleric = catalog.callings.find(c => c.id === 'cleric')!;
    const mage = catalog.callings.find(c => c.id === 'mage')!;
    type Made = Parameters<typeof CreationSpells.heart>[0];
    const heart = (calling: typeof cleric, way: string) =>
      CreationSpells.heart({ classId: calling.id, traits: [way] } as Made, calling);
    expect(heart(cleric, 'vitalist'))
      .toEndWith(' by heart, besides every cleric\'s Comprehend Languages and Obscuring Mist.');
    expect(heart(mage, 'evoker')).toEndWith(' by heart.');
  });
});
