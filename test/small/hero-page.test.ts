import { ModuleWriter } from 'kyr-lang';
import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Campaign } from '../../src/campaign/campaign';
import { DreamOpponents } from '../../src/campaign/dream-opponents';
import type { DreamPage } from '../../src/presentation/rehearsal-view';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import { Fought } from '../../src/presentation/fought';
import { PlaySession } from '../../src/session/play-session';
import { Rehearsing } from '../support/rehearsing';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionUndertown } from '../../src/world/region-undertown';
import { HeroPage } from '../../src/frame/hero-page';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Heroes } from '../../src/presentation/hero-shown';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { HeroPage as Page } from '../../web/reader/hero-page';
import { Typography } from '../../src/presentation/typography';

// Someone of the company shown, and nothing changed (DR-377; the owner, 28 December: "a really stripped down version of
// the character page … stripped down, just the core"): the page's words and rows are the engine's (HeroPage, Heroes),
// one making of them for the end of creation and for play.
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 2 at yard.`;
let t: Tiny;
beforeAll(async () => {
  t = await Tiny.start(yard, { horizon: [], party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
    backgroundId: 'soldier' }, { name: 'Odo', raceId: 'human', classId: 'mage', level: 2, backgroundId: 'scribe' }] });
});
describe('the hero page', () => {
  it('leads to the sheet they are changed on, to a rehearsal, and back, and to nothing else', () => {
    const [wenna, odo] = t.screen.party, asked = HeroPage.of(t.screen, odo!.id)!;
    expect(HeroPage.of(t.screen)!.member).toBe(wenna!.id);
    expect(asked.hero.name).toBe('Odo');
    expect(asked.rows.map(r => [r.label, r.command])).toEqual([['Change gear and skills', `view:company:${odo!.id}`],
      ['Rehearse a fight', `view:company:${odo!.id}#asked:rehearsal`], ['Back', 'view:here']]);
    // Alone, there is no one else to draw; a development waiting is said beside the row that spends it.
    const alone = HeroPage.of({ party: [{ ...wenna!, development: { left: 1 } as never }] })!;
    expect(alone.rows.map(r => [r.label, r.note])).toEqual([['Change gear and skills', 'a development to spend'],
      ['Rehearse a fight', undefined], ['Back', undefined]]);
    expect(alone.rail).toEqual([]);
  });
  it('has the others of the company in its rail, each pressed to turn to them, and no row to turn by', () => {
    const [wenna, odo] = t.screen.party, asked = HeroPage.of(t.screen, odo!.id)!;
    expect(asked.rail.map(r => [r.label, r.note, r.command])).toEqual([['Wenna', wenna!.line, `view:hero:${wenna!.id}`]]);
    // By the one name there is room for, but where two share it.
    const named = (first: string) => HeroPage.of({ party: [first, 'Wenna Underhill'].map(name => ({ ...wenna!, id: name, name })) })!;
    expect(['Odo', 'Wenna Hale'].map(x => named(x).rail[0]!.label)).toEqual(['Wenna', 'Wenna Underhill']);
    // Among the menu's choices, for the keys; and a client with no such page opens the sheet, the company its rail.
    const frame = Glanced.of(t.session).frame();
    expect(QuestionMenu.drawn(frame, 'hero', [], { member: odo!.id }).choices.map(c => c.id)).toEqual([...asked.rows, ...asked.rail].map(c => c.id));
    expect(QuestionMenu.drawn(frame, HeroPage.sheet('hero'), [], {}).page!.rail.map(c => c.id)).toEqual([wenna!.id, odo!.id]);
  });
  it('learns a reported opponent in a dream and keeps only its first lesson', async () => {
    const lesson = yard + 'Person low_innkeeper "the innkeeper" at yard { Role "the innkeeper". Peaceable. }'
      + 'Topic low_innkeeper_matter with low_innkeeper "Ask for news" when not toldMatter(low_innkeeper, actor) once { '
      + 'Says "The drover came in tonight.". On discuss { Assert toldMatter(low_innkeeper, actor). } }'
      + KyrTemplates.written(RegionUndertown.template, 'dragon', { t: 'low', innkeeperat: 'yard' });
    const game = await Tiny.start(lesson.replace('of 2', 'of 1'), { horizon: ['discovery'] }), session = game.session;
    const r = new Rehearsing(session), dragon = 'dragon/red_lineage';
    const open = async () => (await r.page('memories')).rehearsal as DreamPage;
    expect((await open()).rows).toEqual([]);
    await game.perform('t__low_innkeeper_matter');
    const before = session.checkpoint();
    expect((await open()).rows.map(c => [c.id, c.note])).toEqual([['trial:foe:' + dragon, 'Heard of']]);
    // One who cannot be brought to mind is not fought: the list is told again, as it is.
    expect((await r.page('foe:mirror')).rehearsal).toEqual(await open());
    expect(session.checkpoint()).toEqual(before);
    const fought = async () => { await r.rehearse(dragon); return (await r.through()).combat!.after!.at(-1); };
    expect(await fought()).toContain('Earned 1 dream XP');
    const after = session.checkpoint(), again = PlaySession.resume(before);
    expect(after.save.creatures).toEqual(before.save.creatures);
    expect(after.save.state.world.relations).toEqual(before.save.state.world.relations);
    const delta = session.campaign.world.delta(PlaySession.resume(before).campaign.world);
    expect(delta.changes.map(c => [c.name, c.value])).toEqual([['dreamExperience', 1]]);
    expect(after.save.state.elapsed).toEqual(before.save.state.elapsed);
    expect(session.campaign.dreamLessons).toEqual([dragon]);
    await again.replay(session.transcript.steps.slice(before.transcript.steps.length));
    expect(again.campaign.dreamLessons).toEqual(session.campaign.dreamLessons);
    expect(PlaySession.resume(after).campaign.dreamLessons).toEqual(session.campaign.dreamLessons);
    expect((await open()).rows[0]!.note).toBe('Heard of · lesson learned');
    expect(await fought()).toContain('already learned');
    expect(session.checkpoint()).toEqual(after);
  });
  // A rehearsal offered the red dragon alone, and not the wolf the company had just agreed to kill (the careful
  // reader's P84, OR-12956): whoever its aims and its notes name by their words, and who would fight it, is brought to
  // mind; never who is its friend, nor whoever a job turns on and does not name.
  it('brings to mind whoever an aim or a thing known names, and would fight', async () => {
    const game = await Tiny.start(yard.replace('of 2', 'of 1') + `
      Place fold "the fold" is room outdoors. Passage lane "the lane" is path between yard and fold.
      Person wolf "the wolf of the fold" at fold { Species wolf. Numbers 1. }
      Person hounds "the marsh hounds" at fold { Species wolf. Numbers 2. }
      Person boar "the old boar" at fold { Species boar. Numbers 1. }
      Person hob "Hob" at yard { Role "a shepherd". Ancestry human. Peaceable. }
      Relation taken(group). Entity told: fact "Hob says {hounds} have come down.".
      Topic job with hob "Ask Hob what he wants" when not taken(actor) once {
        Says "'The wolf dead. And there are hounds.'". On discuss { Assert taken(actor). Assert knows(actor, told). } }
      Objective kill when taken(party) and able(wolf) and able(boar) toward fold "Kill {wolf} for {hob}.".`,
    { horizon: ['discovery', 'conflict'] });
    const c = game.campaign, bands = () => c.within(() => DreamOpponents.of(c)).flatMap(f => f.id.startsWith('band:') ? [f.name] : []);
    expect(bands()).toEqual([]);
    await game.play('Ask Hob what he wants');
    expect(bands().toSorted()).toEqual(['the marsh hounds', 'the wolf of the fold']);
  });
  it('unlocks the doubles only by winning the local glass and remembers the band from an ordinary fight', async () => {
    const game = await Tiny.start(yard.replace('of 2', 'of 1') + `
      Initially Set dreamExperience(party) to 3.
      Discovery gift "The glass gave a wish.".
      Action wish(actor: group, member: member) "Ask the glass for a wish" {
        Requires metReflection(actor) and dreamExperience(actor) >= 3 and memberOf(member, actor) and awake(member) and not knows(actor, gift).
        Resolve bestow(member, whims). On success { Assert knows(actor, gift). } Result "The glass yields a wish.".
      }
      Person pack "the marsh hounds" at yard { Species wolf. Numbers 2. }
      Action glass "Face the standing glass" at yard {
        Requires not metReflection(actor). Resolve reflection(actor).
        On success { Assert metReflection(actor). }
        Result "Your faces are yours again.".
      }
      Action warning "Hear a warning about the hounds" at yard {
        Requires not forewarned(actor, pack). On success { Assert forewarned(actor, pack). }
        Result "Marsh hounds have been seen on the path.".
      }
      Action meet "Meet the hounds" at yard { Resolve combat(pack). Result "The hounds give way.". }`,
    { horizon: ['discovery', 'conflict'] });
    const c = game.campaign, foes = () => c.within(() => DreamOpponents.of(c));
    const action = (name: string) => c.offered().find(o => o.name.startsWith(name))!.id;
    expect(foes()).toEqual([]);
    const glass = action('Face the standing glass');
    c.execute(glass, b => { expect(b.view.combatants.filter(f => f.team === 'goblins')[0]!.name).toContain('double'); b.close(); });
    expect(foes()).toEqual([]);
    for (let i = 0; i < 10 && !foes().length; i++) { c.execute(glass, Campaign.autofight); }
    expect(foes().map(f => f.id)).toEqual(['mirror']);
    // The fight told once it is over names the double, whom the world keeps no creature for, as the fight did, and as a
    // foe: "Double_region__party_1 falls." (OR-12143).
    const won = c.history.at(-1)!, told = Fought.told(c, [won]), { name } = c.creatureStore.peek(c.partyIds[0]!);
    expect(won.combat.flatMap(e => e.type === 'death' ? [CombatPresenter.format(e, told)] : []))
      .toContain(`${name}’s double falls.`);
    expect(told.combatants.map(f => [f.name, f.team])).toEqual([[name, 'fighters'], [`${name}’s double`, 'goblins']]);
    c.execute(action('Ask the glass for a wish'));
    expect(c.creatureStore.peek(c.partyIds[0]!).traits).toContain('whims');
    expect(c.world.number(ModuleWriter.call('dreamExperience', c.playerActor!))).toBe(3);
    expect(c.offered().some(o => o.name.startsWith('Ask the glass for a wish'))).toBe(false);
    expect(c.offered().some(o => o.id === glass)).toBe(false);
    c.execute(action('Hear a warning about the hounds'));
    expect(foes().find(f => f.name === 'the marsh hounds')).toMatchObject({ source: 'Heard of', body: { raceId: 'wolf' } });
    c.execute(action('Meet the hounds'), b => b.close());
    expect(foes().find(f => f.name === 'the marsh hounds')?.cast).toHaveLength(2);
    expect(foes().find(f => f.id === 'wolf')?.source).toBe('Faced');
  });
  it('says the core alone: six attributes, three figures, and what made them in a line', () => {
    const hero = HeroPage.of(t.screen)!.hero;
    expect(hero.line).toBe('Human warrior, level 1');
    expect(hero.bars.map(b => b.short)).toEqual(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);
    expect(hero.bars.filter(b => b.high <= 0 || b.high > 1 || !/^[+−]\d+$/.test(b.mod))).toEqual([]);
    expect(hero.figures.map(f => f.id)).toEqual(['hits', 'armour', 'hand']);
    expect(hero.made[0]?.value).toMatch(/^Once a /);
    // A bar has its words for whoever hears the page, and a figure its own under it.
    expect([...hero.bars.map(b => b.said), ...hero.figures.map(f => f.is)].filter(x => !x.trim())).toEqual([]);
  });
  it('says what they are at heart among what made them, and what that lets them do and where', async () => {
    const shown = async (role: string) => HeroPage.of((await Tiny.start(yard.replace('of 2', 'of 1'), { horizon: [],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', backgroundId: 'soldier',
        role }] })).screen)!.hero;
    const provider = await shown('provider'), persuader = await shown('persuader');
    expect([provider.made.at(-1), provider.can]).toEqual([{ id: 'heart', value: 'a provider at heart' },
      'You can find the company a day\'s food outside a town, once a day.']);
    // One whose role lets them do nothing yet (OR-11025) is still told by it.
    expect([persuader.made.at(-1), persuader.can]).toEqual([{ id: 'heart', value: 'a persuader at heart' }, undefined]);
  });
  it('has the six bars in its head beside the name (DR-389)', () => {
    const { hero } = HeroPage.of(t.screen)!, head = renderToStaticMarkup(createElement(Page.Head, { hero }));
    const told = renderToStaticMarkup(createElement(Page.Told, { hero }));
    expect([head, told].map(h => h.match(/class="hero-bar"/g)?.length)).toEqual([6, undefined]);
  });
  // The owner, 29 December: "there shouldn't be a changing text area with hints on what you're hovering over … ideally
  // the page is _self-explanatory_ without the need for hover-text/info boxes" (DR-546, OR-13511).
  it('explains itself at rest: every figure with its own words under it, and nothing kept for a hand', () => {
    for (const m of t.screen.party) {
      const { hero } = HeroPage.of(t.screen, m.id)!, parts = Page.parts(hero);
      const html = renderToStaticMarkup(createElement(Fragment, {}, parts.header, parts.narrative));
      const plain = Typography.curl([hero.can ?? '', hero.rests, ...hero.figures.map(f => f.is)].join('|')).split('|');
      expect(plain.filter(words => !html.includes(words))).toEqual([]);
      expect(hero.rests).toMatch(/^Best in \w+ \([\w-]+\): .+\. Least in \w+ \([\w-]+\): .+\.$/);
      expect(html).not.toMatch(/tabindex|aria-hidden="true">[^<]*[a-z]{4}/i);
    }
    const css = readFileSync(join(import.meta.dir, '../../web/reader/hero.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/:hover/);
  });
  it('marks what a score was born at only where it is changed now', () => {
    const m = t.screen.party[0]!, [first, ...rest] = m.sheet!.qualities;
    expect(HeroPage.of(t.screen)!.hero.bars.some(b => b.born !== undefined)).toBe(false);
    const qualities = [{ ...first!, score: 4, base: 12 }, ...rest];
    const drained = Heroes.member({ ...m, sheet: { ...m.sheet!, qualities } })!;
    expect([drained.bars[0]!.high, drained.bars[0]!.born]).toEqual([0.2, 0.6]);
    expect(drained.bars[0]!.said).toContain('4, 12 of their own');
  });
  it('holds every place of the page before the life is worked out, so that nothing moves when it is', () => {
    const begun = Heroes.begun('Wenna'), hero = HeroPage.of(t.screen)!.hero;
    expect(begun.bars.map(b => b.id)).toEqual([...CharacterSheets.srd]);
    expect(begun.figures.map(f => f.label)).toEqual(hero.figures.map(f => f.label));
  });
});
describe('the hit points of whoever is shown', () => {
  it('draws what is left of whoever is hurt as a meter under their hit points, and nothing of one who is whole', () => {
    const m = t.screen.party[0]!, told = (hp: number) => {
      const hero = Heroes.member({ ...m, hp })!;
      return [hero.figures[0]!.note, renderToStaticMarkup(createElement(Page.Told, { hero }))] as const;
    };
    const [whole, hurt] = [told(m.maxHp), told(m.maxHp / 2)];
    expect([whole[0], whole[1].includes('class="hp')]).toEqual(['unhurt', false]);
    expect(hurt[0]).toMatch(/hurt|near death/);
    expect(hurt[1]).toContain('<span class="hp" aria-hidden="true"><i style="width:50%"></i></span>');
    expect(hurt[1]).not.toMatch(/\d of \d/);
  });
});
