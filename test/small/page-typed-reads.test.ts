import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlaySession } from '../../src/session/play-session';
import { ScreenModel } from '../../src/ui/screen-model';
import { SceneModel } from '../../src/presentation/scene';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { Words } from '../../src/presentation/words';
import { Typography } from '../../src/presentation/typography';
import { CharacterSheet } from '../../src/frame/character-sheet';
import { Told } from '../../web/reader/stage/told';
import { CharacterDoes } from '../../web/reader/character-does';
import { Act } from '../../web/reader/stage/act';
import { Tiny } from '../support/tiny';

// The page reads a field the engine sets, never the words (OR-5201, test/small/text-inference-ratchet's census): each
// family moved, held to the words the page drew before by the deleted reading, kept here alone as the oracle.
const all = (cs: Choice[]): Choice[] => cs.flatMap(c => [c, ...all(c.children ?? [])]);
describe('the page reads the engine\'s fields, not its words', () => {
  // A thing done at a way, or one of a group's acts laid out, is said by its own words apart from the way's or the
  // group's (Choice.apart, set where the engine joins them by a dash), never cut from " — " in its label: what is at
  // hand and the attention's rows say the same, over three fixtures' walks (every choice of every screen).
  it('says an act apart from the words joined before it as the dash\'s tail said it', async () => {
    const tail = (c: Choice) => c.alone || Words.upper(/ — (.+)$/.exec(c.label)?.[1] ?? c.label);
    let apart = 0;
    for (const f of ['counting-house', 'strongroom', 'ford-road']) {
      const s = await PlaySession.start(`test/fixtures/${f}/campaign.json`, 'page-typed', NodeBundleSource.shared);
      for (let i = 0; i < 25 && s.campaign.running; i++) {
        const screen = ScreenModel.build(s.campaign), scene = SceneModel.build(screen);
        const cs = all([...ChoiceList.explore(screen), ...ChoiceList.party(screen), ...ChoiceList.pack(screen)]
          .flatMap(x => x.choices).concat(scene.near, scene.far, scene.you,
            ...[...scene.subjects, ...scene.still ?? []].map(x => x.choices)));
        for (const c of cs) {
          expect([f, c.label, c.alone || Words.upper(c.apart ?? c.label)]).toEqual([f, c.label, tail(c)]);
          apart += c.apart ? 1 : 0;
        }
        const commands = cs.filter(c => c.command && !c.disabled).map(c => c.command!);
        if (!commands.length) { break; }
        await s.perform(commands[(i * 7) % commands.length]!);
      }
    }
    expect(apart).toBeGreaterThan(100);
  }, 30000);
  // What was done when a game is taken up again, said as one with what came of it: the frame's line (SceneTold's
  // recap, Words.recalled), its stop added where the act's words had none, as the page had added it.
  it('takes up a game again in the words the page had joined', () => {
    for (const [said, told] of [['To the old corn-store', 'You stand by the door.'], ['Ask "Who are you?"', 'She laughs.'],
      ['Wait an hour', ''], ['Rest!', 'Night falls.']] as const) {
      const line = Words.recalled(said, told), was = `${said}${/[.!?]$/.test(said) ? '' : '.'} ${told}`.trim();
      const html = renderToStaticMarkup(createElement(Told.Recap, { recap: { kind: 'recap', last: { said, told, at: '8:00 a.m.', line } } }));
      expect(html).toContain(`</span> ${renderToStaticMarkup(createElement('i', null, Typography.curl(was))).slice(3, -4)}</p>`);
    }
  });
  // Each slot of prepared spells has what could be prepared in place of it beside it: the swap whose acts put that
  // spell out (Choice.instead, prepare_spell's outgoing), never the group whose words begin "In place of <its name> (".
  it('sets each swap beside the slot whose spell it puts out', async () => {
    const yard = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.';
    for (const level of [1, 5]) {
      const t = await Tiny.start(yard, { horizon: ['care'], party: [{ name: 'Averil', raceId: 'elf', classId: 'mage', level,
        backgroundId: 'sage',
        // Keep this presentation contract on a living caster with prepared spells, independent of changes to the
        // calling's authored ability placement (the SRD arithmetic slice raises the mage's Constitution).
        rolled: { strength: 8, dexterity: 12, constitution: 14, intelligence: 16, wisdom: 13, charisma: 10 } }] });
      const m = t.screen.party[0]!, swaps = CharacterSheet.character(t.screen).find(s => s.id === 'prepare')?.choices ?? [];
      const levels = m.sheet!.spellcasting!.levels;
      expect(swaps.length).toBe(levels.flatMap(l => l.slots).length);
      for (const l of levels) {
        const said = new Set<Choice>(), was = new Set<Choice>();
        for (const s of l.slots) {
          const words = swaps.find(c => c.label.startsWith(`In place of ${s.name} (`) && !was.has(c));
          const field = swaps.find(c => !said.has(c) && (c.instead ?? c.children?.[0]?.instead) === s.id);
          if (words) { was.add(words); } if (field) { said.add(field); }
          expect([s.id, field?.id]).toEqual([s.id, words?.id]);
          expect(field).toBeDefined();
        }
      }
      const html = renderToStaticMarkup(createElement(CharacterDoes.View, { member: m, swaps,
        draw: Act.draw({ state: { open: [] }, menu: { choices: [], sections: [] } } as never) }));
      expect(html.match(/Or prepare instead/g)).toHaveLength(levels.flatMap(l => l.slots).length);
    }
  }, 20000);
});
