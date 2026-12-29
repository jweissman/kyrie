import type { Campaign } from '../../campaign/campaign';
import { CharacterSheets } from '../../presentation/character-sheet';
import { Hurt } from '../../presentation/hurt';
import { PlayShares } from './play-shares';

export class PlaySheets {
  static read(campaign: Campaign, memberId?: string) {
    const ids = campaign.partyIds;
    if (!memberId && ids.length !== 1) { throw new Error('Choose a company memberId'); }
    const id = memberId ?? ids[0];
    if (!id || !ids.includes(id)) { throw new Error('No such company member'); }
    const c = campaign.creatureStore.get(id), sheet = CharacterSheets.of(campaign, c, {}).sheet;
    return { ruleset: 'Kyrie', note: 'Kyrie rules; not a D&D 3.5 character sheet.',
      character: { id, name: c.name, ancestry: c.raceId, calling: c.classId, level: c.base.level,
        hp: c.state.hp, maxHp: sheet.battle?.maxHp ?? c.base.maxHp, gold: c.state.gold },
      inventory: (c.state.inventory ?? []).map(i => ({ name: campaign.catalog.get(i.definition).name,
        equipped: !!i.equipped, ...i.charges !== undefined ? { charges: i.charges } : {},
        ...i.material ? { material: i.material } : {} })), sheet };
  }
  private static list(title: string, lines: string[]): string {
    return lines.length ? `<section><h2>${PlayShares.escape(title)}</h2><ul>${lines.map(line =>
      `<li>${PlayShares.escape(line)}</li>`).join('')}</ul></section>` : '';
  }
  static html(data: ReturnType<typeof PlaySheets.read>, revision: number): string {
    const { character: c, sheet: s } = data;
    const qualities = s.qualities.map(q => `${q.name}: ${q.score} (check ${q.check}, fight ${q.fight})`);
    const acts = s.does.map(a => [a.name, a.dice ?? a.does, a.text, a.cost, a.needs,
      a.left === undefined ? undefined : `${a.left} uses left`, a.dc === undefined ? undefined : `DC ${a.dc}`,
      a.yet ? 'not yet available' : undefined].filter(Boolean).join('; '));
    const slots = s.spellcasting?.levels.map(l =>
      `Level ${l.level}: ${l.ready} ready, ${l.spent} spent${l.slots.length ? ` (${l.slots.map(x =>
        `${x.name}: ${x.ready ? 'ready' : 'spent'}`).join(', ')})` : ''}`) ?? [];
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + 'content="width=device-width,initial-scale=1"><title>Kyrie character sheet</title>'
      + '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}'
      + 'h1,h2{line-height:1.2}section{break-inside:avoid}li{margin:.2rem 0}'
      + '@media print{body{font-size:10pt;margin:0}section{break-inside:auto}}</style></head><body><main>'
      + `<h1>${PlayShares.escape(c.name)}</h1><p>${PlayShares.escape(c.ancestry)} ${PlayShares.escape(c.calling ?? '')}, level ${c.level}`
      + ` · HP ${[c.maxHp, Hurt.word(c)].filter(Boolean).join(', ')} · ${c.gold} coin</p><p>${PlayShares.escape(data.note)} Snapshot at revision ${revision}; `
      + 'print or save as PDF from your browser.</p>'
      + this.list('Qualities', qualities)
      + this.list('Fighting', s.fighting.map(x => `${x.label}: ${x.value}`))
      + this.list('Saves', s.saves.map(x => `${x.label}: ${x.value}`))
      + this.list('Skills', s.skills.map(x => `${x.name}${x.check === undefined ? '' : `: ${x.check}`}; ${x.text}`))
      + this.list('Actions and spells', acts) + this.list('Spell slots', slots)
      + this.list('Known spells', s.known?.map(x => `${x.name}: ${x.does}`) ?? [])
      + this.list('Equipment', [...data.inventory.map(i => `${i.name}${i.material ? ` (${i.material})` : ''}`
        + `${i.equipped ? ' (worn)' : ''}${i.charges === undefined ? '' : `; ${i.charges} charges`}`), s.burden.said])
      + this.list('Specialization', s.specialty ? [`${s.specialty.name}: ${s.specialty.about}`] : [])
      + this.list('Gifts', [...s.born ? [`Sign: ${s.born.sign}`, ...s.born.gifts] : [],
        ...s.heart ? [`${s.heart.name}${s.heart.line ? `: ${s.heart.line}` : ''}`] : [],
        ...s.apart ? [`${s.apart.name}: ${s.apart.line}`] : [],
        ...s.perks?.map(p => `${p.name}: ${p.lets}`) ?? []])
      + '</main></body></html>';
  }
}
