import { EntityIndex } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { Guarded } from '../../src/presentation/guarded';
import { Knowing } from '../../src/presentation/knowing';
import { LedAgain } from '../../src/presentation/led-again';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import type { Glanced } from './glanced';
import { GoldBreach } from './gold-breach';

// The rooms of a site that the gold led into and straight out of again, back the way it came, with nothing done in
// them (OR-13521). passed: the way that the page's own rows called deeper from where it was led in, open, not yet gone
// by and into no fight that the company could fall in, that it was led past for it.
export interface Peek { site: string; room: string; passed?: string }
export class GoldPeeks {
  readonly found: Peek[] = [];
  // The second such room of one site, or any after it, that the gold was led past an open way deeper for: one look is
  // the page's own allowance, and with no such way every room left may want looking into.
  static twice(found: readonly Peek[]): string[] {
    return found.filter((p, n) => p.passed && found.slice(0, n).some(q => q.site === p.site)).map(p =>
      `${p.room} looked into and left, a second room of ${p.site} to be, with ${p.passed} the way deeper`);
  }
  private readonly been = new Set<string>();
  private was: { at: string; gold: boolean; mark: number; passed?: string } | undefined;
  private into: { site: string; room: string; from: string; mark: number; passed?: string } | undefined;
  // Each page of a life, as it is come to.
  turn(c: Campaign, glanced: Glanced) {
    const at = Knowing.here(c) ?? '', { was, into } = this, mark = LedAgain.of(c).mark;
    const site = SiteOutsides.siteOf(EntityIndex.of(c.module.entities).byId, at);
    if (into && at !== into.room) {
      if (was?.gold && mark === into.mark && this.been.has(at) && SiteOutsides.siteOf(EntityIndex.of(c.module.entities)
        .byId, at) === into.site) {
        this.found.push({ site: into.site, room: into.room, ...into.passed ? { passed: into.passed } : {} });
      }
      this.into = undefined;
    }
    if (was?.gold && site && at !== was.at && !this.been.has(at)) {
      this.into = { site, room: at, from: was.at, mark,
        ...was.passed && was.passed !== at ? { passed: was.passed } : {} };
    }
    this.been.add(at);
    const deeper = glanced.screen.exits.find(e => e.deeper && !e.blocked && !this.been.has(e.destination.id)
      && !Guarded.hostile(c, e.destination.id) && !Guarded.dreading(c, e.destination.id));
    this.was = { at, mark, gold: !!GoldBreach.led(c, glanced.glance).gold,
      ...deeper ? { passed: deeper.destination.id } : {} };
  }
}
