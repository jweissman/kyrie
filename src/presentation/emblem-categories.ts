import { DrawnEmblems } from './drawn-emblems';

// Which category a thing is of, by its id and what the book says it is (its kind line, its name): the engine names it,
// every client draws its emblem. Undefined where no drawn emblem stands for its category.
export class EmblemCategories {
  // An item's, a weapon's or a mundane thing's kind by a word of its name, the first that fits (a "Longsword of
  // Flames" a sword, a "Ring of Thorns" a ring, "Darkwood Staff" a staff). Longer words before the short ones they
  // hold.
  private static readonly things: [RegExp, string][] = [
    [/\b(katana|nodachi|wakizashi)\b/i, 'weapons:katana'],
    [/\b(trident|bident)\b/i, 'weapons:trident'],
    [/\b(flail|heavy chain|morningstar|morning star)\b/i, 'weapons:flail'],
    [/\b(warhammer|war hammer|maul)\b/i, 'weapons:hammer'],
    [/\b(mace|club|greatclub)\b/i, 'weapons:mace'],
    [/\b(bow|longbow|shortbow|crossbow|sling)\b/i, 'weapons:bow'],
    [/\b(axe|battleaxe|handaxe|greataxe|halberd|glaive|bec de corbin|pick)\b/i, 'weapons:axe'],
    [/\b(staff|quarterstaff|conduit)\b/i, 'weapons:staff'],
    [/\b(sword|longsword|broadsword|shortsword|greatsword|claymore|cutlass|falchion|scimitar|rapier)\b/i, 'weapons:sword'],
    [/\b(dagger|blade|sabre)\b/i, 'weapons:sword'],
    [/\b(shield|aegis|buckler)\b/i, 'items:shield'],
    [/\b(mail|armou?r|angelmail|plate|cuirass|hauberk|brigandine)\b/i, 'items:mail'],
    [/\b(dragonhelm|helm|helmet)\b/i, 'items:helm'],
    [/\b(crown)\b/i, 'items:crown'],
    [/\b(diadem|circlet|tiara)\b/i, 'items:diadem'],
    [/\b(mask)\b/i, 'items:mask'],
    [/\b(amulet|medallion|holy symbol)\b/i, 'items:amulet'],
    [/\b(necklace|torc|pendant)\b/i, 'items:necklace'],
    [/\b(ring)\b/i, 'items:ring'],
    [/\b(belt|girdle)\b/i, 'items:belt'],
    [/\b(bracers|bracer|vambraces)\b/i, 'items:bracers'],
    [/\b(gloves|gauntlets)\b/i, 'items:gloves'],
    [/\b(boots)\b/i, 'items:boots'],
    [/\b(mantle|robe|gown)\b/i, 'items:mantle'],
    [/\b(cloak|cape)\b/i, 'items:cloak'],
    [/\b(wand|rod)\b/i, 'items:wand'],
    [/\b(charm|token|talisman)\b/i, 'items:charm'],
    [/\b(focus|wardstone|aeon stone|singing stone)\b/i, 'mundane:focus_stone'],
    [/\b(censer|thurible)\b/i, 'mundane:censer'],
    [/\b(talons?|claws?)\b/i, 'mundane:talons'],
    [/\b(jar|urn|pot|flask|bottle|vial|phial|potion|elixir|draught|tonic|philtre)\b/i, 'mundane:jar'],
    [/\b(scroll|map|letter|deed|writ)\b/i, 'mundane:scroll'],
    [/\b(glossary|book|tome|primer|almanac|ledger|breviary)\b/i, 'mundane:book'],
    [/\b(shirt|tunic|doublet|hose)\b/i, 'mundane:shirt'],
    [/\b(shoes|sandals|clogs)\b/i, 'mundane:shoes'],
    [/\b(overcoat|coat)\b/i, 'mundane:overcoat'],
    [/\b(fish|eel)\b(?! hook)/i, 'mundane:fish'],
    [/\b(key)\b/i, 'mundane:key'],
    [/\b(bread|loaf|rations?)\b/i, 'mundane:bread'],
    [/\b(purse|coins?)\b/i, 'mundane:purse'],
    [/\b(candle|lamp|lantern|torch)\b/i, 'mundane:candle'],
    [/\b(mortar|pestle|herbalism)\b/i, 'mundane:mortar'],
    [/\b(tankard|ale|mug)\b/i, 'mundane:tankard'],
    [/\b(apples?|fruit)\b/i, 'mundane:apples'],
    [/\b(gem|jewel|diamond|ruby|sapphire|emerald|opal|pearl|stone)\b/i, 'items:jewel']];
  static thing(name: string): string | undefined {
    return this.things.find(([re]) => re.test(name))?.[1];
  }
  // A creature's order by its type (the reference's demons are the owner's fiends); one with no order drawn is of the
  // ontology's living things.
  static order(type: string): string {
    const t = type.toLowerCase().replace(/s$/, '');
    const id = `orders:${t === 'demon' || t === 'devil' ? 'fiend' : t}`;
    return DrawnEmblems.of(id) ? id : 'ontology:animal';
  }
  // An entry's category: by the family its id is of, and its kind line or name where the family holds several.
  static of(e: { id: string; title: string; kind?: string }): string | undefined {
    const [family, key = ''] = e.id.split(':');
    const kind = e.kind ?? '';
    switch (family) {
      case 'class': return DrawnEmblems.of(`callings:${key}`) ? `callings:${key}` : 'ontology:calling';
      case 'species': return /\b(ward|barrier|charge|device)\b/.test(kind) ? undefined
        : this.order(kind.split(/[;,]/)[0]!.trim());
      case 'plant': return 'ontology:plant';
      case 'deity': case 'domain': return 'ontology:god';
      case 'plane': return 'ontology:plane';
      case 'ancestry': case 'skill': return 'ontology:life';
      case 'ability': return /spell/.test(kind) ? 'ontology:magic' : undefined;
      case 'trait': return /\b(perk|feat)\b/.test(kind) ? 'ontology:perk' : undefined;
      case 'item': return this.thing(e.title);
      case 'recipe': return 'mundane:mortar';
      default: return undefined;
    }
  }
}
