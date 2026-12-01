import { describe, expect, it } from 'bun:test';
import { Gaunt, build, phases } from './support/gaunt';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 9 tests).

// A Winter in Carth's smaller journeys: the ways through the night at Carth, and the city's strands one at a time.
// Each starts at the Penitent's Cross and plays only what it needs.
const custody = ['Talk to Beadle', 'Ask the beadle what the commission', 'Take Ninian Hern into your custody'];
const reeve = ['Into the vigil-house', 'Talk to Raistrick', 'Ask Raistrick what he keeps', 'Ask Raistrick whose', 'Out to the road'];
const walk = (sorry = 'Tell him: yes. That is what love is', dead = 'Tell him: their names', fork = 'Call after him: neither') =>
  ['To the Proxy\'s Stone', sorry, dead, 'To the Drove Fork', fork, 'To the top of Carth Fell', 'To the yard at Carth', 'Into the house at Carth'];
const down = ['=139', 'Out to the yard', 'To the road across the Levels', 'To the Fell Gate'];
const paid = ['To the Row', 'To the Long Shambles', 'To the Stand', 'Hire a proxy', 'To the Long Shambles'];

describe('A Winter in Carth: the night at Carth, every way through it', () => {
  it('refused at the Cross, Hern is at Carth before you, and walks into Gaunt by himself on Shrove Monday', async () => {
    const g = await Gaunt.start();
    await g.play('Talk to Beadle', 'Ask the beadle what the commission', 'Tell the beadle you will not', 'To the Proxy\'s Stone',
      'To the Drove Fork', 'To the top of Carth Fell', 'To the yard at Carth', 'Into the house at Carth');
    expect(g.page).toMatch(/I’ll go on up; you’ll catch me up, or you won’t/);
    expect(g.at('hern')).toBe('house_place');
    // No road questions for a company that did not walk with him.
    expect(g.holds('askedSorry', 'party')).toBe(false);
    await g.until(220);
    expect(g.holds('hernGaoled', 'hern')).toBe(true);
  }, 180000);

  it('let go at the Drove Fork, he is gone; with nobody at Carth to give the child a coat, the child does not wake; the Consistory sits to an empty floor', async () => {
    const g = await Gaunt.start();
    await g.play(...custody, 'To the Proxy\'s Stone', 'Tell him: no. Sorrow is your own', 'Tell him: nothing', 'To the Drove Fork',
      'Let him go down the drovers', 'To the top of Carth Fell', 'To the yard at Carth', 'Into the house at Carth', '=139');
    expect(g.holds('hernFled', 'hern')).toBe(true);
    expect(g.holds('dowsieDead', 'dowsie')).toBe(true);
    expect(g.page).toMatch(/she is not rocking her/);
    await g.until();
    expect(g.ending()).toEqual(['the_flight']);
    expect(g.page).toMatch(/Dowsie Scaife lies in the byre at Carth beside her grandfather/);
  }, 240000);

  it('for a thief, a lie to the Ash-reeve about a child\'s fever: told well it holds, told badly it does not', async () => {
    const g = await Gaunt.start(build('thief'), 'g2');
    await g.play(...custody, ...walk('Tell him: it is a trade', 'Tell him: nothing'), '=72', 'Strike a light from the tinderbox', '=114',
      'Tell the man at the hearth the warmth is the child');
    await g.play('=120');
    const held = g.holds('reeveDeceived', 'raistrick');
    expect(g.holds('vigilBroken', 'carth_vigil')).toBe(!held);
    expect(g.page).toMatch(held ? /I’ve known a fever warm a stone/ : /A child’s fever doesn’t make a fire/);
  }, 240000);

  it('for a ranger, the beasts brought in from the byre: no fire, and enough', async () => {
    const g = await Gaunt.start(build('ranger'), 'g1');
    await g.play(...custody, ...walk(), '=72', 'Bring the cow and the calf', '=140');
    expect(g.holds('beastsIn', 'carth_vigil')).toBe(true);
    expect(g.holds('dowsieSafe', 'dowsie')).toBe(true);
    expect(g.holds('hernCoat', 'hern')).toBe(false);
    expect(g.holds('vigilBroken', 'carth_vigil')).toBe(false);
    expect(g.page).toMatch(/You can’t let a fire go out that’s a cow|That’s how it was/);
  }, 240000);

});

describe('A Winter in Carth: the city\'s strands', () => {

  it('the widow\'s thoughts: Abel\'s fast taken over, Joan thinks harder, and on Fastens\' Eve at the Fat Lamb she says it', async () => {
    const g = await Gaunt.start(build('warrior'), 'g1');
    await g.play(...custody, ...walk(), '=90', 'Get into the box-bed', ...down, 'To the Row', 'To the Long Shambles', 'To the Stand',
      'Talk to Abel', 'Ask Abel Lumb whose', 'Ask Abel Lumb why', 'Take Abel Lumb\'s fast', 'To the Long Shambles', 'To Tanners\' Row',
      'Into Mistress Pickersgill', 'Talk to Mistress Joan', 'Ask Mistress Pickersgill about her penances', 'Ask Mistress Pickersgill why she needs',
      'Out to Tanners', 'To the Long Shambles', 'Into the Fat Lamb', 'Take a bed', '=356', 'Bring Abel Lumb to Mistress Pickersgill');
    expect(g.holds('joanThinksHarder', 'joan')).toBe(true);
    expect(g.holds('betrothed', 'joan')).toBe(true);
    expect(g.page).toMatch(/I’ve been paying you to starve for wanting you/);
    await g.until();
    expect(g.page).toMatch(/The banns of Joan Pickersgill, widow, and Abel Lumb, proxy/);
  }, 300000);

  it('the back ways into the Close, with a tally still notched: over the wall at dusk for a monk, through the masons\' lodge on Joby\'s word for a bard', async () => {
    const down = ['=139', ...phases('letter').down!, 'To the Row', 'To the Long Shambles', 'To the Bearer', 'To Gaol Lane', '=198'];
    const monk = await Gaunt.start(build('monk'), 'g1');
    await monk.play(...phases('letter').road!, ...down, 'To the foot of the north tower', 'To the Close of Saint Oswy');
    expect(monk.measure('pains', 'party')).toBeGreaterThan(0);
    expect(monk.at('party')).toBe('close_green');
    const bard = await Gaunt.start(undefined, 'g1');
    await bard.play(...phases('letter').road!, ...down);
    // Without the climb the wall is no way at all.
    expect(bard.j.find('^To the foot of the north tower')).toBeUndefined();
    // The unbuilding is seen from the lane after nine; Joby is told at the Fat Lamb before ten; the lodge is walked in
    // the morning, when the Fabric's night-men have gone from the scaffold-yard.
    await bard.play('To the Bearer', '=222', 'To Gaol Lane', 'To the Bearer', 'To the Long Shambles', 'Into the Fat Lamb', 'Talk to Old Joby', 'Tell Joby', 'Take a bed',
      'Out to the Long Shambles', 'To the Bearer', 'Into the masons\' lodge', 'To the foot of the north tower', 'To the Close of Saint Oswy');
    expect(bard.measure('pains', 'party')).toBeGreaterThan(0);
    expect(bard.at('party')).toBe('close_green');
  }, 300000);

  it('the put-outs\' fold: where the Gate of Ash leads; Hern brought to it on his way in, put out, and made room for by the fire; Joby told his son is alive', async () => {
    const g = await Gaunt.start();
    await g.fixture('fold');
    expect(g.page).toMatch(/I fasted three days for the Fabric the week he went/);
    expect(g.page).toMatch(/They never put that in the stories, do they\. The after/);
    expect(g.holds('hernHeardFold', 'hern')).toBe(true);
    expect(g.page).toMatch(/‘There’s room,’ he says, ‘if they put you out\.’/);
    expect(g.holds('jobyToFold', 'joby')).toBe(true);
    await g.until();
    expect(g.ending()).toEqual(['put_out']);
    expect(g.page).toMatch(/they made room by the fire for an old man in a grey coat/);
    expect(g.page).toMatch(/sat down by the fire there beside his son/);
  }, 400000);

  it('the tower: the unbuilding seen from Gaol Lane, Joby told, and the Master of the Fabric\'s bargain taken for the Scaifes\' rent', async () => {
    const g = await Gaunt.start();
    await g.play(...custody, ...reeve, ...walk(), 'Wait until dark', 'Make a fire of straw and thorn', '=139', 'To the house-place', ...down.slice(1), ...paid, 'To the Bearer',
      'Bring Ninian Hern up', 'To the Bearer', '=222', 'To Gaol Lane', 'To the Bearer', 'To the Close of Saint Oswy', '=294',
      'Talk to Canon', 'Tell Canon Laverock you have seen', 'Tell Canon Laverock you saw nothing');
    expect(g.knows('unbuilding')).toBe(true);
    expect(g.holds('arrearsForgiven', 'carth_vigil')).toBe(true);
    await g.until();
    expect(g.page).toMatch(/Master of the Fabric describes as charity|Fabric has forgiven the arrears/);
  }, 300000);

  it('the Lady\'s words: under the mask she gives the company what would save him, and a ring; through the bars he takes the words, and recants with the truth', async () => {
    const g = await Gaunt.start();
    await g.fixture('recant');
    expect(g.measure('pains', 'party')).toBe(0);
    expect(g.page).toMatch(/Remitted,’ he says\. He does not ask how/);
    expect(g.holds('hernHeardHawise', 'hern')).toBe(true);
    expect(g.holds('hernWillLive', 'hern')).toBe(true);
    await g.until();
    expect(g.ending()).toEqual(['the_recantation']);
    expect(g.page).toMatch(/It’s still too salt/);
  }, 400000);
});
