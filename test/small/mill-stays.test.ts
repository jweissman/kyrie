import { describe, expect, it } from 'bun:test';
import { MillAlone } from '../support/mill-alone';
import { Wounded } from '../support/wounded';

// Who stays with the company after the pit stays for a reason (OR-8533; the owner, 13 December: freed, Wenna stayed
// "to watch that face", a reason the story never gave). Morrow beaten in the yard and his riders gone, Wenna names the
// town they rode for and says she is coming, the road the story takes next; her father, with no such reason, stays by
// his mill.
// On the mill alone (MillAlone), its town the slot's own name.
describe('who stays with the company once the mill is won', () => {
  it('has Wenna say the road the riders took as her reason, and Aled stay by his mill', async () => {
    const t = await MillAlone.freed();
    const company = () => t.world.related('travelsWith').map(f => f.args[0]).sort();
    expect(company()).toEqual(['oubliette__miller', 'oubliette__wenna']);
    await t.play('To the wheel cellar', 'Up to the mill yard');
    ['captain', 'riders'].forEach(foe => Wounded.at(t.campaign, `oubliette__${foe}`));
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    const won = t.journey.latest;
    expect(won).toMatch(/His riders splash away over the ford.*'They rode for Ford\. I'm coming\.'/s);
    expect(won).toContain('Aled cuts the noose down, and stays by his mill.');
    expect(won).not.toContain('watch that face');
    expect(company()).toEqual(['oubliette__wenna']);
  });
});
