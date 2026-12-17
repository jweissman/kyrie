import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { PlaySession } from '../../../src/session/play-session';
import { SpeechTurns } from '../../../src/presentation/speech-turns';
import { ScreenModel } from '../../../src/ui/screen-model';
import { Narrator } from '../../../src/presentation/narrator';
import type { Frame } from '../../../src/creation/protocol';
import { Played } from '../../support/played';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Speech kept with its turn (OR-2501; the
// critical path's third gate, causal telling). "Aster puts the woundwort down. ‘My father was the last of the burners
// …’" had said its seven sentences at once: the doing was told apart from the words (OR-2103), and the words lost
// their speaker, so the exchange never counted them as the one spoken with's. Words after a doing that names the one
// spoken with are theirs, in turns; and what the player saw is the committed command's, kept in the conversation with
// its speaker and the turn of the history that caused it, never worked out again by a client: saved, restored and
// gone on from, it reads the same, and nothing is told twice.
const green = `
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Person aster "Aster" at green { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Topic aster_burners with aster "Ask Aster about the burners" when true once {
    Says "Aster puts the woundwort down. ‘My father was the last of the burners. He went up the ride every autumn. He cut the oak and stacked it. He slept by the clamp a week. He came down black to the eyes. The year he did not come down, nobody went to look.’".
  }
  Topic aster_wort with aster "Ask Aster about the woundwort" when true once {
    Says "‘It grows where an oak came down,’ says Aster.".
  }
  Goal false.`;
const framed = (t: Tiny) => MenuTree.framed({ title: '', screen: t.screen, entries: [], leaf: t.leaf, opening: [],
  chronicle: [], transcript: { steps: [] } } as unknown as Frame);
const topic = (t: Tiny, name: string) => t.campaign.offered().find(o => o.id.startsWith(`t__${name}(`))!.id;
const told = async () => {
  const t = await Tiny.start(green, { horizon: [] });
  await t.perform('focus:talk:t__aster');
  QuestionAsked.settle(t.session, framed(t));
  await t.perform(topic(t, 'aster_burners'));
  QuestionAsked.settle(t.session, framed(t));
  return t;
};
describe('Interface › Speech kept with its turn', () => {
  it('gives the words after Aster\'s doing to her, three things in her turn and the rest hers to ask for', async () => {
    const t = await told();
    const lines = t.session.conversation!.lines, turn = t.campaign.history.length - 1;
    expect(lines.slice(-2).map(l => [l.kind, l.by])).toEqual([['telling', undefined], ['speech', 'Aster']]);
    expect(SpeechTurns.said(lines.at(-1)!.text)).toBe(3);
    expect(lines.slice(-3).every(l => l.turn === turn)).toBe(true);
    expect(t.session.focus.owed?.by).toBe('Aster');
    expect(t.campaign.history.at(-1)!.voiced?.[0]?.actor).toBe('t__aster');
  });
  it('keeps what was told by the command that caused it, the same after a save, a restore and the world gone on, with nothing told twice', async () => {
    const t = await told();
    const turn = t.campaign.history.length - 1, kept = t.session.said(turn)!;
    expect(kept.map(l => [l.kind, l.by])).toEqual([['telling', undefined], ['speech', 'Aster']]);
    expect(kept[1]!.text).toBe(t.session.conversation!.lines.at(-1)!.text);
    const lines = structuredClone(t.session.conversation!.lines);
    const resumed = PlaySession.resume(structuredClone(t.session.checkpoint()));
    expect(resumed.conversation!.lines).toEqual(lines);
    expect(resumed.focus.owed?.by).toBe('Aster');
    // A frame told on taking the game up again tells nothing of it again.
    const frame = (s: PlaySession) => {
      const screen = ScreenModel.build(s.campaign);
      return { title: '', screen, entries: [], leaf: Narrator.leaf(s.campaign, screen), opening: [], chronicle: [],
        transcript: { steps: [] } } as unknown as Frame;
    };
    QuestionAsked.settle(resumed, MenuTree.framed(frame(resumed)));
    expect(resumed.conversation!.lines).toEqual(lines);
    expect(resumed.said(turn)).toEqual(kept);
    // Her rest asked for after the save is hers, the same turn's, kept with the command that owed it.
    const rest = (await Played.perform(resumed, 'focus:on')).response!;
    expect(SpeechTurns.said(rest)).toBe(3);
    expect(resumed.conversation!.lines.at(-1)).toEqual({ kind: 'speech', text: rest, by: 'Aster',
      turn: lines.at(-1)!.turn });
    expect(resumed.said(turn)).toEqual([...kept, { kind: 'speech', text: rest, by: 'Aster' }]);
    // The world goes on (her talk left by waiting), and the history of that turn reads as it was told, whole.
    await Played.perform(resumed, 'wait');
    QuestionAsked.settle(resumed, MenuTree.framed(frame(resumed)));
    const after = resumed.said(turn)!;
    expect(after).toEqual([...kept, { kind: 'speech', text: rest, by: 'Aster' }]);
    expect(after.filter(l => l.text === kept[1]!.text)).toHaveLength(1);
    // And a save of it keeps it so.
    const again = PlaySession.resume(structuredClone(resumed.checkpoint()));
    expect(again.said(turn)).toEqual(after);
  });
});
