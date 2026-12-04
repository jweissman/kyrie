import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SceneModel } from '../../src/presentation/scene';
import type { Choice } from '../../src/presentation/choice-list';
import { GlanceStage } from '../../web/reader/stage/glance';
import type { ReaderApp } from '../../web/reader/reader-app';

// AR-05's reading acts: the place's own offer to learn something (the notice on the well-post, unread) is met on the
// scene by what its act does, that it teaches the company what it does not yet know (Act.teaches, the engine's), never
// by "Read " at the head of its label. Read, it teaches nothing more and is offered no longer.
const world = `
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Entity jobs: fact "The miller wants his weir cleared.".
  Action study(actor: group) "Study the notice on the well-post" {
    Requires able(actor) and at(actor, green) and not knows(actor, jobs).
    Time 1. On success { Assert knows(actor, jobs). } Result "The miller wants his weir cleared.".
  }
  Relation rung(group).
  Action ring(actor: group) "Read the bell-rope's knots by touch" {
    Requires able(actor) and at(actor, green) and not rung(actor).
    Time 1. On success { Assert rung(actor). } Result "Knots, and nothing in them.".
  }
  Goal false.`;
const party = [{ name: 'Aud', raceId: 'human' as const, classId: 'warrior' as const }];
const app = (you: Choice[]) => ({ menu: { scene: { you } } }) as unknown as ReaderApp;

describe('a reading act, typed', () => {
  it('meets the place\'s own act that teaches on the scene, whatever its words, and no other', async () => {
    const t = await Tiny.start(world, { party, horizon: [] });
    const you = SceneModel.build(t.screen).you;
    const study = you.find(c => /^Study the notice/.test(c.label))!, ring = you.find(c => /bell-rope/.test(c.label))!;
    expect(study.teaches).toBe(true);
    expect(ring.teaches).toBeUndefined();
    expect(GlanceStage.posted(app(you))?.id).toBe(study.id);
    expect(GlanceStage.posted(app(you.filter(c => c !== study)))).toBeUndefined();
    await t.perform(t.campaign.offered().find(a => /^Study the notice/.test(a.name))!.id);
    expect(GlanceStage.posted(app(SceneModel.build(t.screen).you))).toBeUndefined();
  });
  it('reads no "Read " in a label: an own act that says it and teaches nothing is not met (mutation-checked)', () => {
    const own = { id: 'company/0:Read the sign', label: 'Read the sign', tone: 'company' as const, command: 'sign',
      own: true, deed: true };
    expect(GlanceStage.posted(app([own]))).toBeUndefined();
    expect(GlanceStage.posted(app([{ ...own, teaches: true }]))?.id).toBe(own.id);
    expect(GlanceStage.posted(app([{ ...own, teaches: true, disabled: 'Not now' }]))).toBeUndefined();
  });
});
