import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { AtlasSurfaces } from '../../scripts/atlas-surfaces';
import { Grounds } from '../../src/presentation/grounds';
import { Attest } from '../../src/presentation/attest';
import { SceneModel } from '../../src/presentation/scene';
import type { Promoted } from '../../src/presentation/glance-types';

// Each colour the company is shown stands on its grounds (the owner's commission, 28 November: "Can the engine explain,
// for every colored opportunity the player sees, why this particular character is justified in seeing it?"; the census,
// doc/history/reviews/atlas-epistemology-census-2026-11-28.md (archived: docs-archive-2026-12-28)). A witness says an
// act is so; Grounds says how the
// company knows it: here a blue question, on the kernel. Put on grounds it holds, it is blue and says them; one anyone
// may put is blue and no more than may, though it be offered only for the company's not knowing what it tells; one
// whose words name what the company has never met is kept as unjustified (census) or fails the glance (strict); a claim
// with no ground at all is drawn plain (production). Someone who might join, perceived a place off and unknown, is
// perhaps that and no more, and so is the way to them (the owner's declared reach, Perception: a possible companion a
// place off, for anyone).
const world = (ground: string) => `
  Place green "the green" is room outdoors.
  Place taproom "the taproom" is room.
  Passage bell "the Bell's door" is door between green and taproom.
  Company party "You" of 1 at green.
  Entity named: fact "The barrow lies under the beeches".
  Entity rumour: fact "Something old is under the beeches".
  ${ground}
  Person eamon "Eamon" at green { Role "a woodwright". Ancestry human. Peaceable. Pronouns he. }
  Topic eamon_barrow with eamon "Ask Eamon about the king-barrow" when not knows(actor, named) once {
    Says "'Under the beeches,' says Eamon.". On discuss { Assert knows(actor, named). }
  }
  Topic eamon_beeches with eamon "Ask Eamon what is under the beeches" when knows(actor, rumour) and not knows(actor, named) once {
    Says "'The barrow,' says Eamon.". On discuss { Assert knows(actor, named). }
  }
  Topic eamon_news with eamon "Ask Eamon for any news" when true once {
    Says "'Rain,' says Eamon.". On discuss { Assert knows(actor, rumour). }
  }
  Person ysolde "Ysolde" at taproom { Role "a traveller with a pack". Ancestry human. Peaceable. Pronouns she. }
  Topic ysolde_come with ysolde "Ask Ysolde whether she would come along" when true once {
    Says "'Far enough to see the river,' says Ysolde.". On discuss { Assert willing(ysolde, actor). }
  }
  Goal false.`;
const start = async (ground = '') => (await Tiny.start(world(ground), { horizon: ['canon'],
  party: [{ name: 'Oswy', raceId: 'human', classId: 'warrior' }], unread: true })).play('Talk to Eamon');
const grounds = (t: Tiny, id: string) => t.glance.grounds?.[id] ?? [];

describe('a coloured claim\'s grounds', () => {
  afterEach(() => { Grounds.mode = 'production'; });
  it('grounds a question anyone may put as no more than may, a hook among them', async () => {
    const t = await start();
    expect([grounds(t, 't__eamon_news'), grounds(t, 't__eamon_barrow')]).toMatchObject([
      [{ aspect: 'knowledge', signal: 'uncertain', said: 'Eamon may tell you something' }],
      [{ aspect: 'knowledge', signal: 'uncertain' }]]);
    const reply = (id: string) => Attest.reply(t.glance, { id, command: id, label: id, tone: 'person', teaches: true });
    expect(reply('t__eamon_news')[0]?.grounds?.[0]?.said).toBe('Eamon may tell you something');
  });
  // OR-10744, DR-369: the grounds that refuse nothing are named the Atlas's courtesy, and the census counts them apart.
  it('names a ground that refuses nothing the Atlas\'s courtesy, and one the company holds never', async () => {
    const free = await start(), held = await start('Initially Assert established(rumour). '
      + 'Initially Assert knows(party, rumour).');
    const courtesy = (t: Tiny, id: string) => grounds(t, id).map(g => g.courtesy);
    expect([courtesy(free, 't__eamon_news'), courtesy(held, 't__eamon_beeches')]).toEqual([[true], [undefined]]);
    const by = (t: Tiny) => AtlasSurfaces.of(Glanced.of(t.session).frame()).filter(d => d.aspect === 'knowledge')
      .map(d => `${d.row.replace(/^.*:/, '')} ${d.by}`);
    expect(by(free)).toContain('Ask Eamon for any news courtesy');
    expect(by(held)).toContain('Ask Eamon what is under the beeches known');
  });
  it('draws a claim with no ground plain in production, and keeps it in census mode', async () => {
    const t = await start(), scene = SceneModel.build(t.screen);
    const gold = { choice: 'gold', label: 'Onward', why: 'advance', whys: ['advance'], facets: [], tier: 1,
      aspects: ['undertaking'], marks: [] } as Promoted;
    const view = { ...t.glance, acts: [gold] };
    expect(Grounds.apply(t.campaign, t.screen, scene, view).acts[0]!.aspects).toEqual([]);
    Grounds.mode = 'census';
    expect(Grounds.apply(t.campaign, t.screen, scene, view).unjustified).toContainEqual(expect.objectContaining({
      id: 'gold', aspect: 'undertaking' }));
  });
  it('grounds a question put on what the company was told, and says so', async () => {
    const t = await start(['Initially Assert established(rumour). Initially Assert knows(party, rumour).',
      'Initially Assert toldBy(party, eamon, rumour).'].join(' '));
    expect(grounds(t, 't__eamon_beeches')).toMatchObject([{ aspect: 'knowledge', source: 'testimony',
      signal: 'inferred', said: 'Eamon told you some of it', fact: 't__rumour' }]);
  });
  it('keeps each claim with no ground in census mode, with why, and fails the glance in strict mode', async () => {
    const t = await start();
    Grounds.mode = 'census';
    expect(t.look().glance.unjustified?.map(u => [u.id, u.aspect])).toContainEqual(['t__eamon_barrow', 'knowledge']);
    Grounds.mode = 'strict';
    expect(() => t.look()).toThrow(/t__eamon_barrow knowledge "Ask about the king-barrow": names king, barrow/);
  });
  // One campaign's strict grounds are its own (OR-8435): a strict walk (a pin's, PlayTool's --strict-atlas) set the
  // process's mode and left it, and every campaign after it in the process failed its glances (the undercroft's
  // opening pin, then the contested opening's: "names get, which nothing the company has met names").
  it('holds one campaign to strict grounds, and the next in the process to its own', async () => {
    const strict = await start(), after = await start();
    strict.campaign.grounds = 'strict';
    expect(() => strict.look()).toThrow(/t__eamon_barrow knowledge/);
    expect(Grounds.mode).toBe('production');
    expect(() => after.look()).not.toThrow();
  });
  it('says one perceived a place off is perhaps someone who might go with you, the way to her no more', async () => {
    const t = await Tiny.start(world(''), { horizon: ['canon'],
      party: [{ name: 'Oswy', raceId: 'human', classId: 'warrior' }] });
    const sensed = t.glance.sensed?.find(s => s.to === 't__taproom');
    expect(sensed?.aspect).toBe('companionship');
    expect(grounds(t, 'sensed:t__taproom'))
      .toMatchObject([{ signal: 'uncertain', said: 'perhaps someone that way who might go with you' }]);
    const way = t.glance.lenses.places.promoted.find(a => a.choice.endsWith('t__taproom'))!;
    expect(way.aspects).toContain('companionship');
    expect(grounds(t, way.choice).find(g => g.aspect === 'companionship')).toMatchObject({ signal: 'uncertain' });
  });
  // Lit only by what the lens adds (the owner, 29 November: "The diamond shouldn't be blue unless it actually has
  // investigation/perception/knowledge checks you can do"): one tablet's reading is among the four, and the diamond
  // holds no blue; five, and the fifth's reading is the lens's alone, which lights it and says why.
  it('tells what the diamond\'s colour means here, and how the company knows it, from its folded lens\'s rows', async () => {
    const tablets = (n: number) => Array.from({ length: n }, (_, i) => `
      Thing tablet${i} "a wax tablet in a wooden case" at lane {
        State shut "A wax tablet in a wooden case lies on the step, its wax scratched in rows.".
        State read "Rows of notches: so many oaks, felled by night.".
        Change read "Read the strokes on the wax tablet" from shut to read.
      }
      Entity oak${i}: fact "Someone was felling the Hall's oak by night.".
      Observe tablet${i}_learned at lane of tablet${i} as reading when state(tablet${i}, read) "The count of oak cut by night." teaches oak${i}.`)
      .join('');
    const start = (n: number) => Tiny.start(`
      Place lane "the lane" is room outdoors.${tablets(n)}
      Company party "You" of 1 at lane.
      Goal false.`, { horizon: ['canon', 'probing'],
      party: [{ name: 'Oswy', raceId: 'human', classId: 'warrior', perk: 'keen_eyed' }] });
    expect((await start(1)).glance.rail?.diamond ?? []).not.toContain('knowledge');
    const t = await start(5);
    expect(t.glance.rail?.diamond).toContain('knowledge');
    expect(t.glance.rail?.why).toContainEqual({ aspect: 'knowledge', said: 'a closer look would tell you something',
      source: 'perception', signal: 'inferred' });
  });
});
