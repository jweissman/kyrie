import { ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../../campaign-view';
import type { Creature } from '../../creature';
import { Content } from '../../content';
import { Callings } from '../../ports/callings';
import { Conditions } from '../../ports/conditions';
import { Traits } from '../../ports/traits';
import { Advancement } from '../../rules/advancement';
import { CharacterFacts } from '../../rules/character-facts';
import { CharacterSheets } from '../../presentation/character-sheet';
import { MechanicsText } from '../../presentation/mechanics-text';
import { ScreenModel } from '../../ui/screen-model';
import { PlayImages } from './play-images';
import { SheetPage, type SheetFace } from './sheet-page';

export class PlaySheets {
  private static conditions(c: Creature) {
    return c.state.conditions.filter(s => !Conditions.law(s.id)).map(s => {
      const name = Conditions.name(s.id), rule = MechanicsText.condition(s.id)?.slice(name.length + 2);
      const unit = s.clock === 'world-time' ? (s.remaining === 1 ? 'watch' : 'watches')
        : s.remaining === 1 ? 'round' : 'rounds';
      const left = s.clock === 'until-removed' ? 'until removed'
        : `${s.remaining} ${unit} left`;
      return { name, left, rule };
    });
  }
  static read(campaign: CampaignView, memberId?: string) {
    const ids = campaign.partyIds;
    if (!memberId && ids.length !== 1) { throw new Error('Choose a company memberId'); }
    const id = memberId ?? ids[0];
    if (!id || !ids.includes(id)) { throw new Error('No such company member'); }
    const c = campaign.creatureStore.peek(id), { world, catalog } = campaign;
    const ref = campaign.module.entities.find(e => e.creatureId === id)?.id;
    const here = campaign.playerActor && world.one('at', campaign.playerActor);
    const unlit = !!here && world.relates('unlit') && world.test(ModuleWriter.call('unlit', here));
    const { sheet } = CharacterSheets.of(campaign, c, { ref, unlit });
    const slots = new Map(sheet.worn.flatMap(w => w.item ? [[w.item.id, w] as const] : []));
    const next = Advancement.threshold(c.base.level + 1);
    const identity = [Content.race(catalog, c.raceId)?.name ?? c.raceId,
      c.classId && (Callings.of(c.classId)?.name ?? c.classId), sheet.specialty?.name,
      c.backgroundId && CharacterFacts.given.backgrounds()[c.backgroundId]?.name, c.alignment]
      .filter(Boolean).join(' · ');
    const traits = (c.traits ?? []).flatMap(key => {
      const t = Traits.declared(key);
      return t && !['specialization', 'perk'].includes(t.category)
        ? [{ name: t.name, category: t.category, description: t.description }] : [];
    });
    const advances = Object.entries(c.state.advances ?? {}).flatMap(([key, n]) =>
      n ? [`${key === 'qualities' ? 'Developments' : key} · ${n}`] : []);
    return { ruleset: 'Kyrie', note: 'This sheet uses Kyrie rules. Some numbers differ from D&D 3.5.',
      character: { id, name: c.name, ancestry: c.raceId, calling: c.classId, level: c.base.level, identity,
        hp: c.state.hp, maxHp: sheet.battle?.maxHp ?? c.base.maxHp, gold: c.state.gold,
        mana: c.state.mana, maxMana: c.base.maxMana, experience: c.state.experience,
        ...Number.isFinite(next) ? { next } : {} },
      inventory: (c.state.inventory ?? []).map(i => {
        const item = catalog.get(i.definition), charges = i.charges ?? item.charges;
        const cell = slots.get(i.id), slot = cell?.cell.replaceAll('_', ' ');
        return { name: item.name, equipped: !!i.equipped, slot, ...cell?.item?.stowed ? { stowed: true } : {},
          ...charges !== undefined ? { charges } : {}, ...i.material ? { material: i.material } : {} };
      }), traits, advances, conditions: this.conditions(c), sheet };
  }
  // The portrait they have wherever they are drawn (Portraits), for a page that calls for nothing: its bytes in it.
  static async face(campaign: CampaignView, memberId: string): Promise<SheetFace | undefined> {
    const member = ScreenModel.build(campaign).party.find(m => m.id === memberId);
    const path = member?.portrait?.large ?? member?.face?.src;
    if (!path) { return undefined; }
    const { credit, focus, paint } = member?.portrait ?? {};
    return { src: await PlayImages.address(path), focus: focus ?? Math.round((member?.face?.at?.[1] ?? .3) * 100),
      ...credit ? { credit } : {}, ...paint ? { part: this.part(paint) } : {} };
  }
  // A sitter fills the frame from a little above the crown, as wide as they were painted.
  private static part({ left, right, crown }: { left: number; right: number; crown: number }) {
    const side = Math.min(1, Math.max(.55, right - left + .04)), most = 1 - side;
    return { side, x: Math.min(most, Math.max(0, (left + right - side) / 2)),
      y: Math.min(most, Math.max(0, crown - .05)) };
  }
  static html(data: ReturnType<typeof PlaySheets.read>, revision: number, face?: SheetFace): string {
    return SheetPage.html(data, revision, face);
  }
}
