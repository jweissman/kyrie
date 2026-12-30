import { ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../../campaign-view';
import type { Creature } from '../../creature';
import { Content } from '../../content';
import { Callings } from '../../ports/callings';
import { Conditions } from '../../ports/conditions';
import { Traits } from '../../ports/traits';
import { Advancement } from '../../rules/advancement';
import { CharacterFacts } from '../../rules/character-facts';
import { CharacterSheets, type CharacterSheet, type Bearing } from '../../presentation/character-sheet';
import { MechanicsText } from '../../presentation/mechanics-text';
import { Hurt } from '../../presentation/hurt';
import { PlayShares } from './play-shares';
import { printStyle } from './sheet-style';

const esc = PlayShares.escape;

export class PlaySheets {
  private static signed(n: number) { return n > 0 ? '+' + n : String(n); }
  private static bearings(lines: Bearing[]) {
    return lines.map(x => `<strong>${esc(x.label)}</strong> ${esc(x.value)}`);
  }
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
  private static rows(title: string, lines: string[], paired = false): string {
    return lines.length ? `<section class="${paired ? 'paired' : ''}"><h2>${esc(title)}</h2><ul>${lines.map(line =>
      `<li>${line}</li>`).join('')}</ul></section>` : '';
  }
  private static entry(name: string, detail?: string, tags: (string | undefined)[] = []) {
    const extra = tags.filter(Boolean).map(t => esc(t!)).join(' · ');
    return `<strong>${esc(name)}</strong>` + (extra ? ` <small>${extra}</small>` : '')
      + (detail ? `<div>${esc(detail)}</div>` : '');
  }
  private static abilities(s: CharacterSheet) {
    const described = new Set(s.does.map(a => a.id));
    const acts = s.does.map(a => {
      const level = a.kind === 'spell' ? `Level ${a.level}` : a.kind;
      const dice = a.dice && !a.text.includes(a.dice) ? a.dice : undefined;
      return this.entry(a.name, [dice, a.text || a.does].filter(Boolean).join(' · '), [level, a.from, a.cost, a.needs,
        a.average === undefined ? undefined : `average ${a.average}`,
        a.left === undefined ? undefined : `${a.left} uses left`, a.dc === undefined ? undefined : `DC ${a.dc}`,
        a.afield ? 'also in the field' : undefined, a.yet ? 'not yet available' : undefined]);
    });
    for (const a of s.known ?? []) {
      if (!described.has(a.id)) { acts.push(this.entry(a.name, a.does, ['known spell'])); }
    }
    const slots = s.spellcasting?.levels.map(l => {
      const count = new Map<string, number>();
      for (const slot of l.slots) {
        const label = slot.name + (slot.ready ? ' (ready)' : ' (spent)');
        count.set(label, (count.get(label) ?? 0) + 1);
      }
      const spells = [...count].map(([name, n]) => n > 1 ? name + ' × ' + n : name);
      return this.entry(`Level ${l.level}`, spells.join(' · '), [`${l.ready} ready`, `${l.spent} spent`]);
    }) ?? [];
    const dc = s.spellcasting?.dc;
    return this.rows('Spell slots' + (dc === undefined ? '' : ' · common save DC ' + dc), slots, true)
      + this.rows('Actions and spells', acts);
  }
  private static qualities(s: CharacterSheet) {
    const cells = s.qualities.map(q => `<tr><th scope="row">${esc(q.name)} <small>${esc(q.word)}</small></th>`
      + [q.base, q.score, this.signed(q.check), this.signed(q.fight)].map(n => `<td>${esc(n)}</td>`).join('') + '</tr>');
    return '<table><thead><tr><th>Quality</th><th>Base</th><th>Now</th><th>Check</th><th>Fight</th></tr></thead>'
      + '<tbody>' + cells.join('') + '</tbody></table>';
  }
  private static gifts(s: CharacterSheet) {
    return this.rows('Gifts and training', [
      ...s.specialty ? [this.entry(s.specialty.name, s.specialty.about)] : [],
      ...s.born ? [this.entry(s.born.sign, s.born.gifts.join(' · '), ['birth sign'])] : [],
      ...s.heart ? [this.entry(s.heart.name, s.heart.line)] : [],
      ...s.apart ? [this.entry(s.apart.name, s.apart.line)] : [],
      ...s.perks?.map(p => this.entry(p.name, p.lets)) ?? []])
      + (s.persona ? this.rows('Character', [esc(s.persona.told || s.persona.like),
        ...s.persona.words.map(p => this.entry(p.quarter, p.words.join(', ')))].filter(Boolean), true) : '');
  }
  private static equipment(data: ReturnType<typeof PlaySheets.read>) {
    const { sheet: s, inventory } = data;
    const empty = s.worn.filter(w => !w.item && !w.flame).map(w => w.cell.replaceAll('_', ' '));
    return this.rows('Equipment', [esc(s.burden.said), ...inventory.map(i => this.entry(i.name, undefined,
      [i.stowed ? 'stowed during transformation' : i.slot ?? (i.equipped ? 'equipped' : 'packed'), i.material,
        i.charges === undefined ? undefined : `${i.charges} charges`])),
    ...s.worn.flatMap(w => w.flame ? [esc(w.flame.said)] : []),
    ...empty.length ? [this.entry('Free slots', empty.join(', '))] : []], true);
  }
  static html(data: ReturnType<typeof PlaySheets.read>, revision: number): string {
    const { character: c, sheet: s } = data, b = s.battle;
    const facts = [`HP ${[c.maxHp, Hurt.word(c)].filter(Boolean).join(', ')}`,
      ...b ? [`AC ${b.armour}`, `Initiative ${this.signed(b.first)}`] : [],
      ...c.maxMana ? [`Power ${c.mana}/${c.maxMana}`] : [], `${c.gold} coin`,
      `${c.experience} XP` + (c.next === undefined ? '' : ` / ${c.next}`)];
    const skills = s.skills.map(x => this.entry(x.name, x.text,
      [x.check === undefined ? undefined : this.signed(x.check), x.from, x.sure ? 'automatic' : undefined]));
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + 'content="width=device-width,initial-scale=1">'
      + `<title>${esc(c.name)} · Kyrie character sheet</title><style>${printStyle}</style></head><body><main>`
      + `<header><small>Kyrie · Character record · Revision ${esc(revision)}</small><h1>${esc(c.name)}</h1>`
      + `<p>${esc(c.identity)} · Level ${esc(c.level)}</p><div class="facts">`
      + facts.map(x => `<b>${esc(x)}</b>`).join('') + '</div></header>'
      + this.qualities(s)
      + this.rows('Current effects', data.conditions.map(x => this.entry(x.name, x.rule, [x.left])))
      + this.rows('Fighting', this.bearings(s.fighting), true) + this.rows('Saves', this.bearings(s.saves))
      + this.rows('Skills', skills, true) + this.gifts(s) + this.rows('Traits and feats', data.traits.map(t =>
        this.entry(t.name, t.description, [t.category])), true)
      + this.rows('Advancement available', data.advances.map(x => esc(x)))
      + this.equipment(data) + this.abilities(s)
      + `<footer>${esc(data.note)} <span>Print or save as PDF from your browser.</span></footer></main></body></html>`;
  }
}
