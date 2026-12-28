import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Runner, type Said } from '../src/cli/runner';
import { CompanyPortraits } from '../src/paintings/company-portraits';
import { CompanySitters } from '../src/paintings/company-sitters';
import { Likeness } from '../src/paintings/likeness';
import { Sittings } from '../src/paintings/sittings';
import type { PlaySession } from '../src/session/play-session';
import { VillageFolk } from '../src/world/village-folk';
import { FirstHour } from './support/first-hour';
import '../src/ui/portraits';

// The village a life begins in as it is met (DR-510, OR-13291): whoever keeps a place has three things at most to be
// asked, one of them who would come along, and says where one of each calling is; whoever would come today says why and
// for how much, and is taken on with the next press; and each of the twelve has a face of their own calling.
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const call = ModuleWriter.call.bind(ModuleWriter), t = 'region__s1';
class Met {
  readonly r: Runner;
  constructor(readonly s: PlaySession) { this.r = new Runner(s); }
  static async life(seed: string) { return new Met((await FirstHour.made('warrior', undefined, seed)).s); }
  get world() { return this.s.campaign.world; }
  coin(): number { return this.world.number(call('quantity', 'party', 'gold')); }
  // Stood where they are, the way there no part of what is read here.
  to(place: string): void {
    (this.s.campaign as unknown as { commit(w: unknown): void }).commit(this.world.apply([
      { kind: 'retract', call: call('at', 'party', this.world.one('at', 'party')!) },
      { kind: 'assert', call: call('at', 'party', `${t}_${place}`) }]));
    this.r.said('look');
  }
  async act(id: string): Promise<Said> {
    const said = await this.r.ask(JSON.stringify({ act: id }));
    if ('error' in said) { throw new Error(`${id}: ${said.error}`); }
    return said;
  }
  // Turned to, whoever speaks first.
  async talk(who: string): Promise<Said> {
    const said = await this.r.ask(JSON.stringify({ act: `talk_to(${who})` }));
    return 'error' in said ? this.act(`talk:${who}`) : said;
  }
  name(who: string): string { return this.s.campaign.module.entities.find(e => e.id === who)!.name.split(',')[0]!; }
  // Those for hire in the first part of the day, which is the one a life begins in: each by their calling, and where.
  about(): { id: string; at: string }[] {
    return VillageFolk.callings.map(c => ({ id: `${t}_hire_${c}`, at: this.world.one('at', `${t}_hire_${c}`)! }));
  }
  hire(who: string): number { return this.world.number(call('hire', who)); }
  willing(who: string): boolean { return this.world.test(call('willing', who, 'party')); }
  static rows(s: Said) { return [...s.offer.primary, ...s.offer.rest]; }
  static told(s: Said): string { return s.scene.lines.join(' '); }
}
const lives = new Map<string, Promise<Met>>();
const life = (seed: string) => lives.get(seed) ?? lives.set(seed, Met.life(seed)).get(seed)!;
const where: Record<string, string> = { green: 'on the green', smithy: 'at the smithy', shop: 'at the gate',
  shrine: 'in the church', wood_edge: 'at the wood’s edge' };
describe('the people of the village a life begins in', () => {
  it('who keep a place have three things at most to be asked, and say where one of each calling is', async () => {
    const m = await life('talirawe'), about = m.about(), keepers = { shop: 'merchant', smithy: 'smith', taproom: 'innkeeper',
      shrine: 'priest' };
    expect(new Set(about.map(x => x.at)).size).toBe(4);
    for (const [place, who] of Object.entries(keepers)) {
      m.to(place);
      const talk = Met.rows(await m.talk(`${t}_${who}`)).filter(x => !/^(Take your leave|Leave it there)/.test(x.label));
      const asks = talk.filter(x => /who would come along$/.test(x.label));
      expect([who, talk.length <= 3, asks.length]).toEqual([who, true, 1]);
      const said = Met.told(await m.act(asks[0]!.id));
      for (const x of about) {
        expect([who, x.id, said.includes(`${m.name(x.id)}, ${where[x.at.slice(t.length + 1)]}.`)]).toEqual([who, x.id, true]);
      }
    }
  }, 60000);
  it('who would come today, two at least of the four about, say for how much, and come with the next press', async () => {
    const m = await life('talirawe'), about = m.about(), today = about.filter(x => m.willing(x.id) && m.hire(x.id) <= m.coin());
    expect(today.length).toBeGreaterThanOrEqual(2);
    for (const { id, at } of today) {
      m.to(at.slice(t.length + 1));
      await m.s.command({ key: `talk_to(party,${id},${at})` });
      expect(m.s.campaign.history.at(-1)!.voiced!.map(v => v.text).join(' '))
        .toMatch(new RegExp(`\\b${words[m.hire(id)]} coin`, 'i'));
    }
    const { id, at } = today.at(-1)!, coin = m.coin();
    await m.s.command({ key: `recruit(party,${id},${at})` });
    expect([m.world.test(call('travelsWith', id, 'party')), coin - m.coin()]).toEqual([true, m.hire(id)]);
  }, 60000);
  it('who would come along have each a face of their own, of their own calling and sex', async () => {
    const { campaign } = (await life('talirawe')).s, ids = campaign.module.entities.map(e => e.id)
      .filter(id => new RegExp(`^${t}_hire_(${VillageFolk.callings.join('|')})(_\\d)?$`).test(id));
    expect(ids).toHaveLength(12);
    const faces = ids.map(id => ({ id, face: Sittings.of(campaign, id)!, calling: /_hire_([a-z]+)/.exec(id)![1]! }));
    expect(new Set(faces.map(f => f.face)).size).toBe(12);
    expect(faces.filter(f => !CompanySitters.stands[f.face]?.includes(f.calling))).toEqual([]);
    const she = (id: string) => CompanyPortraits.said(campaign.world, id) === 'pron_she' ? 'woman' : 'man';
    expect(faces.filter(f => Likeness.sitter(f.face)!.sex !== she(f.id))).toEqual([]);
  }, 60000);
});
