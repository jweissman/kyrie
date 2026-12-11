import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Consequence } from 'kyr-lang';
import { CampaignLint } from '../../src/cli/campaign-lint';
import { AuthorLint } from '../../src/cli/author-lint';

// Acts that change nothing that matters (the owner, 24 November, AU-56): an act or topic whose words are all it does,
// or that writes only what nothing else asks after (no rule, act, topic, observation, aim, ending or query, nor the
// shared rules and the engine), or only what its own condition asks. Counted over every authored adventure and held
// to a baseline that can only fall: a few set-pieces are the author's (the seals sung to on the skerry), and the
// plotting stays tight. A yard with a dog in it shows each kind; kyrie lint gives an act of them as advice. Every
// authored adventure read whole against the baseline is test/inert-acts-corpus-1 to 4 (a part each, for CI's shards).
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
  Entity dog: entity "the dog". Entity cat: entity "the cat".
  Relation stroked(entity). Relation sung(entity). Relation fed(entity). Measure regard(entity).
  Action pat(actor: group) "Pat the dog" { Requires at(actor, yard). Result "He leans on you.". }
  Action stroke(actor: group) "Stroke the dog" { Requires at(actor, yard). On success { Assert stroked(dog). } }
  Action sing(actor: group) "Sing to the dog" { Requires at(actor, yard) and not sung(dog). On success { Assert sung(dog). } }
  Action feed(actor: group) "Feed the dog" { Requires at(actor, yard). On success { Assert fed(dog). } }
  Observe fed_dog at yard when fed(dog) "The dog is asleep in the sun.".
  Action praise(actor: group) "Praise the dog" { Requires at(actor, yard). On success { Increase regard(dog) by 1. } }
  Observe cat_fond at yard when regard(cat) >= 1 "The cat watches you.".`;
describe('acts that change nothing that matters', () => {
  it('tells words only, a fact nobody asks after, and one only its own condition asks, from an act that matters', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    expect(Consequence.census(t.campaign.module).map(x => `${x.why} ${x.id}`)).toEqual(['words t__pat',
      'unread t__stroke', 'self t__sing', 'unread t__praise']);
  });
  it('is told by kyrie lint as advice', async () => {
    const l = new CampaignLint('tiny', (await Tiny.start(yard, { horizon: [] })).session);
    AuthorLint.inert(l);
    expect(l.findings.map(f => `${f.level} ${f.check}`)).toEqual(Array(4).fill('advice inert'));
    expect(l.findings[1]!.message).toMatch(/Action t__stroke writes only what nothing asks after \(t__stroked\)/);
  });
  it('records a speaker as acquainted on every topic, even when its check fails', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
      Person bran "Bran" at yard { Role "a hearer". Peaceable. }
      Topic ask with bran "Ask Bran the way" when true { Resolve check(actor, woodcraft, dc_hard).
        Says "North.". Otherwise "He does not know.". } Goal false.`, { horizon: [], seed: 'topic-memory' });
    const topic = t.campaign.module.actions.find(a => a.topic)!;
    expect(topic.success).toContainEqual({ kind: 'assert',
      call: { kind: 'call', name: 'acquainted', args: ['t__bran', 'actor'] } });
    expect(topic.failure).toContainEqual({ kind: 'assert',
      call: { kind: 'call', name: 'acquainted', args: ['t__bran', 'actor'] } });
    expect(Consequence.census(t.campaign.module).some(x => x.id === 't__ask')).toBe(false);
  }, 60000);
});
