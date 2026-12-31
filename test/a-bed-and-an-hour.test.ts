import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// A company that has sat the night up, led by the page alone in two adventures whose aim has its hour that night (ten
// o'clock, both): led to a bed that would be over in time, and never to one that would sleep past the hour, nor past
// what is then to be done and will not wait for the morning (OR-11755, OR-12095; OR-13924). A bed taken before one in
// the afternoon is slept in for eight hours, and one taken from then on until seven.
const at = async (led: AdventureLed, hour: string) => {
  const { acts, continuance } = (await led.choose(`=${hour}`)).page;
  const gold = acts.filter(a => a.continues).map(a => a.label);
  return { gold, beds: acts.filter(a => /\bbed\b/.test(a.label)).length, said: continuance?.said ?? '' };
};
const bed = expect.stringMatching(/bed/), rest = 'You are weary: rest before you go on.';
describe('a weary company whose aim has its hour that night', () => {
  it('sits with Perdita till ten, and lights the orchard\'s tree', async () => {
    const led = await (await AdventureLed.start('gaddow')).until('light_trunk');
    expect(await at(led, 'day 2 12:30')).toEqual({ gold: [bed], beds: 1, said: rest });
    for (const hour of ['day 2 13:30', 'day 2 21:30']) {
      expect(await at(led, hour)).toEqual({ gold: ['Sit with Perdita until ten'], beds: 0, said: '' });
    }
    expect((await led.until('call_red')).reached).toEqual(['e_apart']);
  }, 60000);
  it('is told at Tolt what a bed would cost it, and has the calf out by the tide', async () => {
    const led = await (await AdventureLed.start('tailrace')).until('waric_oil');
    expect(await at(led, 'day 3 06:40')).toEqual({ gold: [bed], beds: 1, said: rest });
    expect(await at(led, 'day 3 13:30')).toEqual({ gold: [], beds: 0, said: 'Your aim waits until 10:00 p.m., 8 hours and '
      + '30 minutes from now. Sleep now, and you would wake at 7:00 a.m. tomorrow, too late for it.' });
    expect((await led.until('agnel_told')).reached).toEqual(['lit_water']);
  }, 120000);
});
