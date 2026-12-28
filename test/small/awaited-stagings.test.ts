import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { AwaitedStagings } from '../../src/campaign/awaited-stagings';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { EventDelta } from '../../src/record/event-delta';
import { Processes } from '../../src/process';
import type { Operator, World } from 'kyr-lang';
import { CampaignGrounding } from '../../src/campaign/campaign-grounding';
import { KeptGroundings } from '../../src/campaign/kept-groundings';
import { Twins } from '../support/twins';

// A story staged that something must happen for (Stage … at … when …; OR-10481): nothing of it is in the world until
// the command that brings it in, whose result says so, and from then it is a story like any other: its undertaking
// followed, left and taken up again, saved and undone with that command. On the kernel, with a well laid over the
// library: a bucket dropped down it, once the well has been let run dry.
class Well {
  static readonly situation = `Module well "The bucket down the well" {
  Entity party: group "You".
  Place mouth "the well" is room.
  Entity keeper: group "the keeper".
  Entity bucket: entity "the bucket". Relation raised(entity). Relation passed(group).
  Observe down at mouth as feature when not raised(bucket) "A bucket lies at the bottom of the dry well.".
  Action raise "Bring up the bucket" at mouth { Requires not raised(bucket). On success { Assert raised(bucket). }
    Result "The bucket comes up on the hook.". }
  Rule by when been(party, mouth) and not at(party, mouth) { Assert passed(party). }
  Situation lost "The bucket down the well" at mouth {
    Core bucket "the bucket at the bottom" of bucket resolved when raised(bucket).
    Turn "the bucket comes up" when raised(bucket).
    Done when raised(bucket) or passed(party).
    Left "{keeper}'s bucket is still down the well." toward mouth.
  }
  Goal false.
}`;
  static readonly manifest = { version: 1, source: 'situation.kyr', rules: ['core'], globals: ['party'],
    imports: ['party', 'mouth', 'keeper'], at: 'mouth',
    roles: { party: { type: 'group' }, mouth: { type: 'place' }, keeper: { type: 'group' } } };
  static readonly source = new OverlayBundleSource(NodeBundleSource.shared, {
    'data/situations/well/module.json': JSON.stringify(this.manifest), 'data/situations/well/situation.kyr': this.situation });
  static readonly told = 'A bucket lies at the bottom of the dry well.';
  static readonly id = 'tdry';
  static start(when = ' when run(party)', more = ''): Promise<Tiny> {
    return Tiny.start(`Module t "A farm" {
  Place yard "the yard" is room outdoors. Place green "the well-green" is room outdoors.
  Passage lane "the lane" is path between yard and green taking 5 minutes.
  Company party "You" of 1 at yard.
  Person nan "Nan Pell" at yard { Role "a farmer". Ancestry human. Peaceable. Pronouns she. }
  Relation run(group).
  Action pump "Let the well run dry" at yard { Requires not run(actor). On success { Assert run(actor). } Result "It gives out.". }
  Relation torn(entity). Entity rope: entity "the rope".
  Action mend(actor: group) "Mend the rope" { Requires able(actor) and torn(rope).
    On success { Retract torn(rope). } Result "It holds.". }
  Stage dry "the bucket down the well" of well at green${when} { keeper bound to nan. }${more}
}`, { horizon: [], base: this.source });
  }
}
type Take = (world: World, schema: Operator, actor: string | undefined, ground: () => Operator[]) => object;
// What the last command brought in; and what of the well the page shows.
const brought = (t: Tiny) => EventDelta.of(t.campaign.history.at(-1)!).installed;
const seen = (t: Tiny) => JSON.stringify(t.screen).includes(Well.told);
const waiting = (s: PlaySession) => AwaitedStagings.waiting(s.campaign).map(r => r.id);

describe('a story staged until something happens', () => {
  it('is no part of the world until the command that brings it in, and that command says so', async () => {
    const t = await Well.start();
    expect([t.campaign.installed, waiting(t.session)]).toEqual([['t'], [Well.id]]);
    await t.play('To the well-green');
    expect([brought(t), seen(t)]).toEqual([undefined, false]);
    await t.play('To the yard', 'Let the well run dry');
    expect([brought(t), waiting(t.session)]).toEqual([[Well.id], []]);
    await t.play('To the well-green');
    expect([brought(t), seen(t), t.journey.offers('Bring up the bucket')]).toEqual([undefined, true, true]);
  });
  // What is brought up of a company that has stopped (a favour, a pleasure) is asked on a page of its own: a letter to
  // be read had come on the heels of a horse and a herb, and its four hours with it (OR-12853).
  it('is left for the next act by whoever brings it up at leisure, where the page has a story on it', async () => {
    const story = `'A horse went by,' says Nan. 'Nobody was on it. Into the ditch I went.'`;
    const t = await Well.start(' when lingered(party) >= 1', ` Relation heard(group). Relation sat(group). Relation up(group).
  Action sit "Sit a while" at yard { Requires able(actor). Time 2. On success { Assert sat(actor). } Result "You sit.". }
  Rule rise when sat(party) and not up(party) { Assert up(party). }
  Event horse near nan when up(party) and not heard(party) "${story}" then { Assert heard(party). }`);
    await t.play('Sit a while');
    expect([JSON.stringify(t.campaign.history.at(-1)!.perceptions).includes('A horse went by'), brought(t)]).toEqual([true, undefined]);
    await t.play('Sit a while');
    expect(brought(t)).toEqual([Well.id]);
  });
  // What the world offers is kept from the module it was joined to (OR-11167): the story's own acts are asked, and
  // those that read what it wrote; an act of the farm's that waits on something else is not asked over again.
  it('has asked again no act that nothing it wrote has touched, and offers what is offered afresh', async () => {
    const t = await Well.start(), c = t.campaign, before = c.module, asked: string[] = [];
    const kept = KeptGroundings.prototype as unknown as { take: Take }, take = kept.take;
    c.offered();
    kept.take = function (world, schema, actor, ground) {
      return take.call(this, world, schema, actor, () => { asked.push(schema.id); return ground(); });
    };
    try { await t.play('Let the well run dry'); c.offered(); } finally { kept.take = take; }
    expect([brought(t), c.module === before]).toEqual([[Well.id], false]);
    expect(asked).toContain('t__pump');
    expect(asked).not.toContain('t__mend');
    expect(c.offered().map(a => a.id)).toEqual(await Twins.afresh(() => CampaignGrounding.cold(c).map(a => a.id)));
  });
  it('is seen by the command that brings it in, where the company stands by it', async () => {
    const t = await Well.start(' when been(party, green)');
    await t.play('To the well-green');
    const told = t.campaign.history.at(-1)!.perceptions ?? [];
    expect([brought(t), told.filter(p => p.text === Well.told).length, seen(t)]).toEqual([[Well.id], 1, true]);
  });
  it('is an undertaking like any other: left, held as an aim, taken up again and met', async () => {
    const t = await Well.start(), lost = () => Processes.situations(t.campaign)[0]!;
    const held = () => t.screen.aims?.map(a => a.text) ?? [];
    await t.play('Let the well run dry', 'To the well-green');
    expect([lost().phase, held()]).toEqual(['bucket', []]);
    await t.play('To the yard');
    expect([lost().phase, held()]).toEqual(['left', ['Nan Pell\'s bucket is still down the well.']]);
    await t.session.command({ key: `follow:${t.screen.aims![0]!.id}` });
    await t.play('To the well-green');
    expect(t.gold.map(g => g.label)).toEqual(['Bring up the bucket']);
    await t.play('Bring up the bucket');
    expect([lost().phase, held()]).toEqual(['done', []]);
    expect(lost().history.at(-1)?.resolved).toEqual(['bucket']);
  });
  it('waits in a game kept, and is brought into the one taken up again; undone with its command, it waits still',
    async () => {
      const t = await Well.start(), mark = t.session.mark();
      const again = Journey.of(PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())))
        .extend(new AwaitedStagings(Well.source)), true);
      await t.play('Let the well run dry');
      await again.play('Let the well run dry');
      expect(again.session.campaign.installed).toEqual(['t', Well.id]);
      expect(again.session.canonical()).toBe(t.session.canonical());
      t.session.retract(mark, 'pump');
      expect([t.campaign.installed, waiting(t.session)]).toEqual([['t'], [Well.id]]);
    });
  it('is there from the first frame where nothing need happen, or what it waits for is so', async () => {
    for (const when of ['', ' when at(party, yard)']) {
      const t = await Well.start(when);
      expect([t.campaign.installed, waiting(t.session)]).toEqual([['t', Well.id], []]);
    }
  });
  it('is refused where what it waits for is nothing the module can ask', async () => {
    await expect(Well.start(' when dried(party)')).rejects.toThrow('dried');
  });
});
