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
    this.commit([{ kind: 'retract', call: call('at', 'party', this.world.one('at', 'party')!) },
      { kind: 'assert', call: call('at', 'party', `${t}_${place}`) }]);
    this.r.said('look');
  }
  commit(effects: Parameters<typeof this.world.apply>[0]): void {
    (this.s.campaign as unknown as { commit(w: unknown): void }).commit(this.world.apply(effects));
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
  // Whether they come only with a company that has been down to the crypt (OR-13625).
  after(who: string): boolean { return this.s.campaign.module.rules!.some(r => r.id === `${who}_minded`); }
  // What somebody here can be asked: each question of their own, and the news of the country round as one. Not what the
  // life came to ask them (the lost sister's), which is its origin's.
  asks(who: string): string[] {
    const theirs = this.s.campaign.offered().filter(o => o.speaker === who && !o.id.startsWith('origin__')
      && (o.topic || o.schema === 'ask'));
    return [...new Set(theirs.map(o => o.topic ? o.name : 'news'))];
  }
  // A row of a talk, its pages turned until it is come to: the lost sister is asked after first, where she is.
  async turned(said: Said, label: RegExp) {
    for (let page = said, k = 0; k < 4; k++) {
      const rows = Met.rows(page), found = rows.find(x => label.test(x.label));
      const more = rows.find(x => x.label.startsWith('Something else'));
      if (found) { return found; }
      if (!more) { break; }
      page = await this.act(more.id);
    }
    throw new Error(`no row of the talk is ${label}`);
  }
  static rows(s: Said) { return [...s.offer.primary, ...s.offer.rest]; }
  static told(s: Said): string { return s.scene.lines.join(' '); }
}
// One life for all of it: each case reads on from where the last left it.
const met = Met.life('talirawe');
const where: Record<string, string> = { green: 'on the green', smithy: 'at the smithy', shop: 'at the gate',
  shrine: 'in the church', wood_edge: 'at the wood’s edge' };
describe('the people of the village a life begins in', () => {
  it('who keep a place are asked who would come along, for news and to trade, and say where one of each calling is', async () => {
    const m = await met, about = m.about(), keepers = { shop: 'merchant', smithy: 'smith', taproom: 'innkeeper',
      shrine: 'priest' };
    expect(new Set(about.map(x => x.at)).size).toBe(4);
    for (const [place, who] of Object.entries(keepers)) {
      m.to(place);
      const row = await m.turned(await m.talk(`${t}_${who}`), /who would come along$/);
      expect([who, m.asks(`${t}_${who}`).filter(x => x !== 'news')]).toEqual([who, [`Ask ${m.name(`${t}_${who}`)} who would come along`]]);
      const said = Met.told(await m.act(row.id));
      for (const x of about) {
        const place = where[x.at.slice(t.length + 1)], then = m.after(x.id) ? ', once you have been down there' : '';
        expect([who, x.id, said.includes(`${m.name(x.id)}, ${place}${then}.`)]).toEqual([who, x.id, true]);
      }
    }
  }, 60000);
  it('who would come today, two at least of the four about, say for how much, and come with the next press', async () => {
    const m = await met, about = m.about(), today = about.filter(x => m.willing(x.id) && m.hire(x.id) <= m.coin());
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
  it('who keep a place are asked what else they know by a company with no room, which has nobody to ask after', async () => {
    const m = await met, about = m.about().filter(x => x.at), full = () => m.world.test(call('companyFull', 'party'));
    m.commit([{ kind: 'assert', call: call('knows', 'party', `${t}_wood_seen`) },
      { kind: 'retract', call: call('toldMatter', `${t}_innkeeper`, 'party') }, ...about.flatMap(x => [
      { kind: 'assert' as const, call: call('willing', x.id, 'party') },
      { kind: 'set' as const, call: call('hire', x.id), value: { kind: 'number' as const, value: 0 } }])]);
    m.to('taproom');
    // Who would come along, and the woods.
    const asked = () => [/ who would come along$/, / about the old woods$/]
      .map(q => m.asks(`${t}_innkeeper`).some(x => q.test(x)));
    expect(asked()).toEqual([true, false]);
    for (const { id, at } of about) {
      m.to(at.slice(t.length + 1));
      if (!full()) { await m.s.command({ key: `recruit(party,${id},${at})` }); }
    }
    m.to('taproom');
    expect([full(), ...asked()]).toEqual([true, false, true]);
  }, 60000);
  it('who would come along have each a face of their own, of their own calling and sex', async () => {
    const { campaign } = (await met).s, ids = campaign.module.entities.map(e => e.id)
      .filter(id => new RegExp(`^${t}_hire_(${VillageFolk.callings.join('|')})(_\\d)?$`).test(id));
    expect(ids).toHaveLength(12);
    const faces = ids.map(id => ({ id, face: Sittings.of(campaign, id)!, calling: /_hire_([a-z]+)/.exec(id)![1]! }));
    expect(new Set(faces.map(f => f.face)).size).toBe(12);
    expect(faces.filter(f => !CompanySitters.stands[f.face]?.includes(f.calling))).toEqual([]);
    const she = (id: string) => CompanyPortraits.said(campaign.world, id) === 'pron_she' ? 'woman' : 'man';
    expect(faces.filter(f => Likeness.sitter(f.face)!.sex !== she(f.id))).toEqual([]);
  }, 60000);
});
