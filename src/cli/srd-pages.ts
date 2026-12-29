
// The Revised (v.3.5) SRD's monsters, spells and feats as reference values (the concordance the SRD adaptation briefing
// asks for: raw source values kept apart from live records). Read from the HTML conversion at
// github.com/olimot/srd-v3.5, downloaded into a directory of its own: bun scripts/srd-extract.ts <that directory>.
// scripts/srd-extract.ts writes data/sources/srd35/monsters.json and spells.json from it. Only what the fidelity
// census compares is kept.
export interface Attack { name: string; count: number; dice: string; plus: number; bonus: number; touch?: boolean;
  extra?: { dice: string; type: string } }
export interface Monster {
  name: string; page: string; type: string; hitDice: string; hp: number; ac: number; natural: number;
  attacks: Attack[]; specialAttacks: string[]; specialQualities: string[]; saves: Record<string, number>;
  scores: Record<string, number | null>; cr: string; reduction: { amount: number; unless: string[]; all?: true }[];
  resistance: Record<string, number>; immunity: string[]; sr?: number; regeneration?: number; fastHealing?: number;
}
export interface Spell {
  name: string; school: string; subschool?: string;
  descriptors: string[]; levels: Record<string, number>; range: string;
  targets: string; duration: string; save: string; sr: string;
  // The spell its page says it functions like, while the pages are read (see SrdPages.inherit).
  like?: string; healingLimit?: string;
  // How it is aimed, as its text says: an ordinary attack, a touch in melee, a ranged touch (a ray), or none.
  attack: 'none' | 'melee touch' | 'ranged touch' | 'attack';
  damage?: { dice: string; per?: 'level' | 'two levels'; max?: string; type: string; plus?: string };
  heal?: { dice: string; per?: 'level'; plus?: string; max?: string };
}
export interface SrdFeat {
  name: string; types: string[]; prerequisites: string; repeatable: boolean; fighterBonus: boolean;
  benefit: string; normal: string; special: string;
}
export class SrdPages {
  static text(s: string): string {
    return s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ')
      .replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  }
  static slug(s: string): string { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  static readonly sizes = ['fine', 'diminutive', 'tiny', 'small', 'medium', 'large', 'huge', 'gargantuan', 'colossal'];
  // Every stat-block table on a page, each column one creature, named by its header or the heading over it.
  static monsters(file: string, html: string): [string, Monster][] {
    const out: [string, Monster][] = [];
    const parts = html.split(/(<h[23][^>]*>[\s\S]*?<\/h[23]>|<table[\s\S]*?<\/table>)/);
    let heading = '';
    for (const part of parts) {
      if (/^<h[23]/.test(part)) { heading = SrdPages.text(part); continue; }
      if (!/^<table/.test(part) || !/Hit Dice:/.test(part)) { continue; }
      out.push(...SrdPages.table(file, heading, part));
    }
    return out;
  }
  static table(file: string, heading: string, table: string): [string, Monster][] {
    const rows = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(r => [...r[1]!
      .matchAll(/<t([hd])[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c => ({ th: c[1] === 'h', text: SrdPages.text(c[2]!) })));
    // Some tables print the names in ordinary cells above a second unlabelled row of sizes and types.
    const headers = rows[0]!.slice(1).every(c => c.th), names = headers || rows[1]?.[0]?.text === '';
    const named = names ? rows.shift()!.slice(1).map(c => c.text) : [heading];
    const kinds = rows[0]![0]!.text === '' ? rows[0]!.slice(1).map(c => c.text) : [];
    return named.map((column, i) => {
      const name = this.sizes.some(s => column.toLowerCase().startsWith(s)) && !column.toLowerCase().includes(
        heading.toLowerCase().split(' ').at(-1)!) ? `${heading} (${column})` : column;
      // Keep established ancestry keys when the newly read name adds a sample warrior's level.
      const id = !headers && name === heading + ', 1st-Level Warrior' ? heading : name;
      return [SrdPages.slug(id), SrdPages.monster(file, name, kinds[i] ?? '', label => SrdPages.row(rows, label)[i] ?? '')];
    });
  }
  static row(rows: { th: boolean; text: string }[][], label: string): string[] {
    const row = rows.find(r => r[0]?.text.startsWith(label));
    // The ettercap labels both its single attack and its full routine “Attack”.
    if (!row && label === 'Full Attack:') {
      return rows.filter(r => r[0]?.text === 'Attack:')[1]?.slice(1).map(c => c.text) ?? [];
    }
    if (!row) { return []; }
    const cells = row.slice(1).map(c => c.text), leading = row[0]!.text.slice(label.length).trim();
    // Skeletons have their first column of scores in the header and an empty final cell.
    if (leading && !cells.at(-1)) { cells.pop(); cells.unshift(leading); }
    // The average xorn's mental scores spilled into the elder's cell in the HTML transcription.
    if (label === 'Abilities:') {
      for (let i = 1; i < cells.length; i++) {
        const repeated = /(Int \d+, Wis \d+, Cha \d+) \1$/.exec(cells[i]!);
        if (repeated && cells[i - 1]!.endsWith(',')) {
          cells[i - 1] += ' ' + repeated[1];
          cells[i] = cells[i]!.replace(repeated[0], repeated[1]!);
        }
      }
    }
    return cells;
  }
  static monster(file: string, name: string, type: string, at: (label: string) => string): Monster {
    const hd = at('Hit Dice:'), ac = at('Armor Class:') || at('AC:');
    const qualities = this.list(at('Special Qualities:')), defences = this.defences(qualities.join(', '));
    const full = at('Full Attack:');
    // The HTML loses the count before the elder earth elemental's plural slams.
    // https://dnd-wiki.org/wiki/SRD%3AEarth_Elemental
    const attacks = this.attacks(name === 'Earth Elemental, Elder' ? full.replace(/^slams /, '2 slams ') : full);
    return { name, page: file, type, hitDice: (hd.match(/^([^(]+)\(/)?.[1] ?? hd).replace(/\s+/g, ''),
      hp: Number(hd.match(/\((\d+) hp\)/)?.[1] ?? 0), ac: Number(ac.match(/^(?:AC\s+)?(\d+)/i)?.[1] ?? 0),
      natural: Number(ac.match(/\+(\d+) natural/)?.[1] ?? 0), attacks,
      specialAttacks: this.list(at('Special Attacks:')), specialQualities: qualities, saves: this.saves(at('Saves:')),
      scores: this.scores(at('Abilities:')), cr: at('Challenge Rating:'), ...defences };
  }
  static list(s: string): string[] { return s && s !== '-' ? s.split(/,\s*(?![^()]*\))/).map(x => x.trim()) : []; }
  // "Bite +2 melee (1d6+1 plus paralysis) and 2 claws +0 melee (1d3 plus paralysis)": the first routine only.
  // A blow of a routine: "2 claws +0 melee (1d3 plus paralysis)", its count, its name, and what it deals.
  static readonly blow = /^(\d+)?\s*(.+?)\s*([+-]\d+(?:\/[+-]\d+)*)\s*(melee|ranged)(?: touch)?\*?,?\s*\(([^)]*)\)/;
  static attacks(s: string): Attack[] {
    // Alternatives, commas and conjunctions inside a damage clause belong to that blow.
    const first = s.replace(/\([^()]*\)/g, clause => clause.replace(/\s+(?:or|and)\s+/g, ' ').replace(/, /g, ','))
      .split(/;\s*or\s+|\bor\b/)[0]!;
    return first.split(/\s+and\s+|,\s+(?!\()/).flatMap(part => {
      // A rolled number of projectiles has no single fixed routine.
      if (/^\d+d\d+ /.test(part)) { return []; }
      const m = part.replace(/^and\s+/, '').match(SrdPages.blow);
      if (!m) { return []; }
      const dice = m[5]!.match(/^(\d+d\d+|\d+)([+-]\d+)?/);
      if (!dice) { return []; }
      const energy = m[5]!.match(/ (\d+d\d+) (fire|cold|electricity|acid|sonic)\b/i);
      const count = Number(m[1] ?? 1), name = m[2]!.trim().toLowerCase();
      const damage = m[5]!.split(',').map(d => d.match(/^(\d+d\d+|\d+)([+-]\d+)?/));
      const hits = damage.length === count && damage.every(Boolean) ? damage : [dice];
      return m[3]!.split('/').flatMap(bonus => hits.map(d => ({ name, count: count / hits.length,
        dice: d![1]!, plus: Number(d![2] ?? 0), bonus: Number(bonus),
        ...energy ? { extra: { dice: energy[1]!, type: energy[2]!.toLowerCase() } } : {},
        ...part.includes('touch') ? { touch: true } : {} })));
    });
  }
  static saves(s: string): Record<string, number> {
    return { fortitude: SrdPages.bonus(s, 'Fort'), reflex: SrdPages.bonus(s, 'Ref'), will: SrdPages.bonus(s, 'Will') };
  }
  static bonus(s: string, k: string): number { return Number(s.match(new RegExp(`${k} ([+-]\\d+)`))?.[1] ?? NaN); }
  static score(s: string, k: string): number | null {
    const m = s.match(new RegExp(`${k}[ _](\\d+|-)`));
    return m && m[1] !== '-' ? Number(m[1]) : null;
  }
  static scores(s: string): Record<string, number | null> {
    const n = ['Str', 'Dex', 'Con', 'Int', 'Wis', 'Cha'].map(k => SrdPages.score(s, k));
    return { strength: n[0]!, dexterity: n[1]!, constitution: n[2]!, intelligence: n[3]!, wisdom: n[4]!,
      charisma: n[5]! };
  }
  static defences(s: string) {
    const reduction = [...s.matchAll(/damage reduction (\d+)\/([^,;]+)/gi)].map(m => ({
      amount: Number(m[1]), unless: m[2]!.trim() === '-' ? [] : m[2]!.trim().split(/ and | or /),
      ...m[2]!.includes(' and ') ? { all: true as const } : {} }));
    const resistance: Record<string, number> = {};
    for (const part of s.toLowerCase().split('resistance to ').slice(1)) {
      const energy = /^(?:,\s*)?(?:and )?(acid|cold|electricity|fire|sonic) (\d+)/;
      let tail = part;
      for (let match = tail.match(energy); match; match = tail.match(energy)) {
        resistance[match[1]!] = Number(match[2]);
        tail = tail.slice(match[0].length).trimStart();
      }
    }
    const immunity = s.toLowerCase().split('immunity to ').slice(1).flatMap(text => {
      const parts = text.split(/,\s*(?:and )?| and /), result: string[] = [];
      for (const part of parts) {
        if (!['acid', 'cold', 'electricity', 'fire', 'sonic', 'poison', 'magic', 'critical hits', 'sleep',
          'paralysis', 'petrification', 'charm effects', 'transformation', 'disease'].includes(part)) { break; }
        result.push(part);
      }
      return result;
    });
    const sr = s.match(/spell resistance (\d+)/i), regen = s.match(/regeneration (\d+)/i);
    const fast = s.match(/fast healing (\d+)/i);
    return { reduction, resistance, immunity, ...sr ? { sr: Number(sr[1]) } : {},
      ...regen ? { regeneration: Number(regen[1]) } : {}, ...fast ? { fastHealing: Number(fast[1]) } : {} };
  }
  static spells(file: string, html: string): [string, Spell][] {
    return html.split(/<h2 id="/).slice(1).flatMap(part => {
      const id = part.slice(0, part.indexOf('"'));
      const name = SrdPages.text(part.slice(part.indexOf('>') + 1, part.indexOf('</h2>')));
      const ps = [...part.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(p => SrdPages.text(p[1]!));
      const level = SrdPages.said(ps, 'Level');
      if (!level) { return []; }
      const head = ps[0]!, school = head.match(/^([A-Za-z]+)/)?.[1]?.toLowerCase() ?? '';
      const body = ps.filter(p => !/^[A-Z][a-zA-Z ]+:/.test(p)).join(' ');
      const subschool = head.match(/^\w+\s+\(([a-z]+)\)/i)?.[1]?.toLowerCase();
      const spell: Spell = { name, school, ...subschool ? { subschool } : {},
        descriptors: [...head.matchAll(/\[([^\]]+)\]/g)].flatMap(m => m[1]!
        .split(/,\s*/).map(x => x.toLowerCase())), levels: Object.fromEntries([...level.matchAll(/([A-Za-z/]+) (\d)/g)]
        .map(m => [m[1]!, Number(m[2])])), range: SrdPages.said(ps, 'Range'),
        targets: SrdPages.said(ps, 'Target') || SrdPages.said(ps, 'Targets') || SrdPages.said(ps, 'Area') || SrdPages.said(ps, 'Effect') || SrdPages.said(ps, 'Target or Targets'),
        duration: SrdPages.said(ps, 'Duration'), save: SrdPages.said(ps, 'Saving Throw'),
        sr: SrdPages.said(ps, 'Spell Resistance'), attack: 'none' };
      Object.assign(spell, this.harm(body, spell.descriptors), { attack: SrdPages.aimed(body, spell) });
      // A list of weaker creatures in the spell body overrides a single arrival inherited from the first spell.
      if (!spell.targets && /1d[34](?:\+1)? creatures of the same kind/i.test(body)) {
        spell.targets = 'One or more summoned creatures';
      }
      const cap = body.match(/maximum number of hit points restored to each creature is (\d+)/i);
      if (cap) { spell.healingLimit = cap[1]!; }
      const like = body.match(/(?:functions|works) like ([a-z’' ]+?)(?:,| except|\.)/i)?.[1];
      return [[id, like ? { ...spell, like: like.toLowerCase().replace(/\s+([’'])/g, '$1') } : spell] as [string, Spell]];
    });
  }
  // Each feat is one h3 section. The introductory example has no real id and is discarded. Source prose remains in
  // the provenance-only extraction so later adapters can be checked against the primary benefit instead of a name.
  static feats(html: string): [string, SrdFeat][] {
    return html.split(/<h3 id="/).slice(1).flatMap(part => {
      const id = part.slice(0, part.indexOf('"'));
      if (id === 'feat-name') { return []; }
      const heading = part.slice(part.indexOf('>') + 1, part.indexOf('</h3>'));
      const name = SrdPages.text(heading.replace(/<small>[\s\S]*$/, ''));
      const types = [...heading.matchAll(/\[([^\]]+)\]/g)].flatMap(m => m[1]!.split(/,\s*/));
      if (!types.length) { return []; }
      const ps = [...part.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(p => SrdPages.text(p[1]!));
      const prerequisites = SrdPages.said(ps, 'Prerequisite') || SrdPages.said(ps, 'Prerequisites');
      const benefit = SrdPages.said(ps, 'Benefit') || SrdPages.said(ps, 'Benefits');
      const normal = SrdPages.said(ps, 'Normal');
      const special = SrdPages.said(ps, 'Special');
      return [[id, { name, types, prerequisites, repeatable: /multiple times/i.test(special),
        fighterBonus: /fighter (?:may|can) select/i.test(special), benefit, normal, special }] as [string, SrdFeat]];
    });
  }
  // A spell whose page says it "functions like" another (Cure Moderate Wounds, Cure Light Wounds) takes that one's
  // range, targets, duration, save and resistance where its own page names none: its header is the other's.
  static inherit(spells: [string, Spell][]): [string, Spell][] {
    const named = new Map(spells.map(([, s]) => [s.name.toLowerCase(), s]));
    const fields = ['range', 'targets', 'duration', 'save', 'sr'] as const;
    for (let pass = 0; pass < 4; pass++) {
      for (const [, s] of spells) {
        // Prose puts Mass first. The heading puts it last, after a comma.
        const from = s.like ? named.get(s.like) ?? named.get(s.like.replace(/^(mass|lesser|greater) (.+)$/, '$2, $1')) : undefined;
        for (const f of fields.filter(f => from && !s[f])) { s[f] = from![f]; }
        if (from?.attack === 'ranged touch' && s.attack === 'none' && /^ray\b/i.test(s.targets)) {
          s.attack = from.attack;
        }
        if (s.damage && from?.attack === 'melee touch' && s.range === 'Touch'
          && /creature/i.test(s.targets) && s.attack === 'none') {
          s.attack = from.attack;
        }
        if (from?.heal && s.healingLimit) {
          s.heal = { ...from.heal, max: s.healingLimit };
          delete s.healingLimit;
        }
        if (from?.damage?.type === 'negative' && s.damage?.type === 'untyped') { s.damage.type = 'negative'; }
      }
    }
    return spells.map(([id, { like: _like, ...s }]) => [id, s]);
  }
  // How it is aimed: by the sentences that say a touch attack is made (not one that hits an opening a burst is sent
  // through, as Fireball's bead may), by being a ray, or by being a touch that harms (the SRD's touch spells in
  // combat). Touch range alone is no attack: a cure, harmless, is touched, not struck.
  static aimed(body: string, spell: Pick<Spell, 'targets' | 'range' | 'save'> & { sr?: string }): Spell['attack'] {
    const said = body.split(/(?<=\.)\s+/)
      .filter(t => /touch attack/i.test(t) && !/opening|passage|arrow slit/i.test(t));
    if (/\bray/i.test(spell.targets) || said.some(t => /ranged touch attack/i.test(t))) { return 'ranged touch'; }
    if (said.some(t => /melee touch attack/i.test(t))) { return 'melee touch'; }
    if (!/^touch/i.test(spell.range) || /harmless/i.test(spell.save) || /harmless/i.test(spell.sr ?? '')
      || /^(willing |dead |object touched$)/i.test(spell.targets)) { return 'none'; }
    // A hostile touch can impose a curse or a disease without dealing damage. Sanctuary's save
    // belongs to a later attacker, so require resistance on the touched creature as well.
    const hostile = /^(living )?creature touched$/i.test(spell.targets) && spell.sr === 'Yes'
      && /^(Fortitude|Will) negates/i.test(spell.save);
    return hostile || /damage|negative energy|penalty to Armor Class/i.test(body) ? 'melee touch' : 'none';
  }
  static said(ps: string[], label: string): string {
    return ps.find(p => p.startsWith(`${label}:`))?.slice(label.length + 1).trim() ?? '';
  }
  static harm(body: string, descriptors: string[]): Pick<Spell, 'damage' | 'heal'> {
    if (/you deal 1 point of damage/i.test(body)) { return { damage: { dice: '1', type: 'untyped' } }; }
    const fixed = /(\d+) (hit )?points of damage per (?:caster )?level[^.]*maximum of (\d+) points/i.exec(body);
    if (fixed) {
      const scale = { dice: fixed[1]!, per: 'level' as const, max: fixed[3]! };
      return fixed[2] ? { heal: scale } : { damage: { ...scale, type: /negative energy/i.test(body) ? 'negative' : 'untyped' } };
    }
    const per = '(?: ?\\+ ?1 point per caster level \\(maximum \\+(\\d+)\\))?';
    const h = body.match(new RegExp(`cures? (\\d+d\\d+)(?:\\+(\\d+))? points of damage${per}`));
    const d = body.match(new RegExp('(\\d+d\\d+)(?: ?\\+ ?(\\d+))?(?: points?)?(?: of)? ?([a-z]+)? damage'
      + `(?: per (?:caster )?level| per two caster levels)?${per}(?:[^.(]*?\\(maximum (\\d+d\\d+)\\))?`));
    const types = ['fire', 'cold', 'electricity', 'acid', 'sonic', 'force', 'negative', 'positive'];
    const energy = /negative energy (?:that deals|spreads out)/i.test(body) ? 'negative' : 'untyped';
    const said = d?.[3] && types.includes(d[3]) ? d[3] : descriptors.find(x => types.includes(x)) ?? energy;
    const levelled = d?.[0].replace(/ ?\+ ?1 point per caster level.*$/, '').match(/ per (caster )?level| per two caster levels/)?.[0];
    if (h) { return { heal: { dice: h[1]! + (h[2] ? `+${h[2]}` : ''), ...h[3] ? { plus: `level, maximum ${h[3]}` } : {} } }; }
    return d ? { damage: { dice: d[1]! + (d[2] ? `+${d[2]}` : ''), type: said,
      ...levelled ? { per: levelled.includes('two') ? 'two levels' : 'level' } : {},
      ...d[5] ? { max: d[5] } : {}, ...d[4] ? { plus: `level, maximum ${d[4]}` } : {} } } : {};
  }
}
