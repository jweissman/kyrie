import { describe, expect, it } from 'bun:test';
import { AbilityCensus } from '../support/ability-census';

// The censuses of abilities and the world (OR-1098). Each number is a ratchet that may only rise: raise it when a
// change lets the language say more, or lets an ability reach the world, and never lower it.
describe('every catalog ability as an effect sentence', () => {
  const census = AbilityCensus.roundTrip();
  it('prints and parses back as many as it did', () => {
    // 215 of 411 on 26 November; 216 of 412 with Comprehend Languages, a sentence (OR-1099); 297 of 412 on 27 November,
    // with what a save that succeeds does and what resisting does said (OR-1320, OR-1321); 313 with on whom alone it
    // falls (OR-1322); 329 with a removal of any of the states named (OR-1323); of 414 with the two SRD cantrips; of
    // 418 with the mystic's four powers (OR-2440); 421 with the black cards' three techniques (OR-2580); 422 with the
    // lizardfolk's Blade and bite (OR-2628), whose blow with the body's own weapon has no sentence yet; 423 with Take
    // the high ground (OR-2630); 425 with Aphrodite's Fair Face and Winter's Long Frost (29 November, night); 426
    // with the SRD's Flare and its Dazzled condition (OR-8484); 464 with the spells' structure pass, 38 hand entries
    // standing for Orsino's at the SRD's level or school (OR-9874);
    // 512 with the SRD's breadth of 28 December (the ability-score enhancements, the mass cures, the inflictions, the
    // protections, the first-level schools and the high levels); 513 with Dispel Magic; 519 with six of
    // Orsino's techniques and cantrips adapted by hand (OR-10499);
    // 528 with the eight heavy blows and the guard that turns one (OR-3304); 529 with Long Breath, a
    // perk's own (OR-11094); 530 with Stand Between, a protector's at heart (OR-11095); 535 with the five spells a
    // first hour asks for (OR-11120); 537 with Whim, oneiromancy's (OR-9691), and the SRD's Shatter (OR-8348);
    // 539 with two of the SRD's feats that are acts: Power Attack and Combat Expertise (OR-7738); 542 with
    // the three calls: Call for Help, Call the Pack, Call the Wolves (OR-11142).
    // 543 with the distinct arcane Summon Elemental.
    // 545 with First Light and Winter Toll.
    // 625 with ten spells for each arcane school.
    // 805 with ten prayers for each domain.
    // 809 with the four mass inflictions.
    // 866 including 21 new list entries and 36 overrides of Orsino spells.
    // Four SRD entries and the lesser step of a Gatekeeper.
    // Thirty-nine wizard titles and seven more shared with other lists.
    // 1000 with the high wards, the symbols, the images, the shadow castings, the confinements and the planar bargains.
    // 1002 with the SRD's Darkvision and the Wand of Wonder's draw (DR-512 to DR-520).
    // Greater Wish is a separate Kyr spell.
    // Keen Edge, Align Weapon and Disrupting Weapon add three spells.
    // Nine more wizard spells and two cleric versions.
    // Three cantrips and two orisons for magical inscriptions.
    // Eleven orbs and five ninth-level supplement spells.
    // Eight powers beyond the first discipline.
    // Fifteen more wizard spells for combat and exploration.
    // Eleven cleric list gaps, thirteen new prayers and the arcane Break Enchantment.
    // Twenty wizard spells, two shared prayers and a Travel lesson.
    // Celerity answers a heavy blow (DR-603).
    expect(census.total).toBe(1158);
    expect(census.equal).toBeGreaterThanOrEqual(329);
  });
  it('never prints a sentence that fails to parse or comes back different', () => {
    expect(census.differs).toEqual([]);
  });
  it('names what the language lacks for the rest', () => {
    // The research's first five forms (§2.1): what resisting does, what a save does and a trait's filter are said,
    // and a removal of any of the states named; a delivery by an attack next.
    const said = ['onResist', 'save.success', 'targetTrait', 'remove.pattern'];
    expect(said.filter(form => census.lacks[form] !== undefined)).toEqual([]);
    expect(census.lacks.attack).toBeGreaterThan(0);
    expect(Object.values(census.lacks).reduce((n, x) => n + x, 0)).toBe(census.total - census.equal);
  });
});

describe('abilities and the world', () => {
  const reach = AbilityCensus.reach();
  it('counts the playable abilities with any reading outside a fight', () => {
    // 84 of 335 on 26 November; 85 of 336 with Comprehend Languages (OR-1099); 143 once any harm of an element lets
    // it loose where it lands, on one or many, and electric and thunder are elements (OR-1100).
    expect(reach.playable).toBeGreaterThanOrEqual(336);
    expect(reach.reading.length).toBeGreaterThanOrEqual(143);
    expect(reach.reading).toEqual(expect.arrayContaining(['lightning_bolt', 'stormsurge', 'maelstrom', 'firebolt']));
  });
  it('counts those that change what the world lets the company do', () => {
    // 2 on 26 November (Light, Knock); 3 with Comprehend Languages, granting lore (OR-1099); 2 again once Knock is a
    // verb tried on a door, not an hour's lockwork (the owner's ruling of 26 November; OR-1103): it is counted among
    // those that write a fact, below, which does not fall.
    expect(reach.enabling.length).toBeGreaterThanOrEqual(2);
    expect(reach.enabling).toEqual(expect.arrayContaining(['conjure_light', 'comprehend_languages']));
  });
  it('counts those that enable, or write a fact of the world its authors answer', () => {
    // 2 on 26 November; 13 once fire puts what it reaches to the flame (tried(thing, burning): OR-1100); Knock among
    // them as a verb (tried(door, opening): OR-1103); 22 once thunder breaks what is brittle (tried(pane, shattering):
    // OR-8348).
    expect(AbilityCensus.changing().length).toBeGreaterThanOrEqual(22);
    expect(AbilityCensus.changing()).toEqual(expect.arrayContaining(['firebolt', 'fireball', 'knock', 'thunderclap',
      'sound_burst']));
  });
});
