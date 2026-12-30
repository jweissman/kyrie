import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ComposedWorlds } from '../../scripts/story-graph/composed-worlds';
import { Campaign } from '../../src/campaign/campaign';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { TemplatePlaces } from '../../src/cli/template-places';
import { WhySources } from '../../src/cli/why-sources';
import { KyrTemplates } from '../../src/world/kyr-template';
import { WrittenModule } from '../../src/world/written-module';

// One name, ask_wagoner, in three modules of a small campaign, two of them scripts and one filled from a template in
// data: for what is asked of where a declaration is written (OR-13740) and of an edit there (OR-13784).
export class ThreeWagoners {
  static readonly template = 'data/origins/prologue.kyrt';
  static readonly scenario = resolve('three-wagoners.campaign.json');
  // near and far: the same question, on two lines; far's waits on a fact that nothing teaches, and its module holds a
  // thing of a kind the canon declares, which its files are read again among (The Long Man's had stopped the reading).
  static script(id: string, before: string, when = ''): string {
    return [`---`, `id: ${id}`, `title: ${id}`, 'cast: mara (Mara Venn)', 'facts: the toll (Nobody pays the toll.)', '---',
      '## Glossary', 'the toll is known: knows(you, toll)', '---', ...before ? [before, '---'] : [],
      'PERSON mara: Mara Venn, at yard', 'Role "a keeper". Ancestry human. Peaceable. Pronouns she. Manner stoic.', '---',
      `SCENE ${id}-talk with mara`, `> [id ask_wagoner] ${when}[once] Ask at the ${id} gate`, 'MARA. Ask him yourself.', '']
      .join('\n');
  }
  private static manifest(...imports: string[]) {
    return { rules: ['world'], imports,
      roles: Object.fromEntries(imports.map(n => [n, { type: n === 'party' ? 'group' : 'place' }])) };
  }
  // open: whether the wagoner's lane may be come to, where the company begins. prologue: the template, as an author
  // has it now.
  static files(open: boolean, prologue = readFileSync(this.template, 'utf8')): Record<string, string> {
    const files: Record<string, string> = {}, values = { approach: 'lane', inn: 'inn', home: 'Ferry', folk: 'human' };
    const [near, far] = [this.script('near', ''), this.script('far', 'SITUATION mist at yard\n*Mist.*', '[when the toll is known] ')];
    const { sections } = KyrTemplates.parse(prologue);
    const said = sections.filter(s => s.group === 'base' || s.option === 'carter');
    WrittenModule.put(files, 'drawn/origin.kyr', () => ['Module drawn "Drawn" {',
      '  Entity party: group "You". Entity lane: place "the lane". Entity inn: place "the inn".',
      ...KyrTemplates.runs(KyrTemplates.lines(said), values, 'prologue'), '}'],
      this.manifest('party', 'lane', 'inn'));
    files['near/story.scene'] = near; files['far/story.scene'] = far;
    files['near/land.kyr'] = `Module near "Near" { Place yard "the yard" is wilderness.
      Place lane "the lane" is wilderness. Place inn "the inn" is wilderness.
      Company party "You" of 1 at ${open ? 'lane' : 'yard'}. }`;
    files['near/module.json'] = JSON.stringify({ version: 1, source: ['land.kyr', 'story.scene'], rules: ['world'],
      globals: ['party'], exports: { party: 'party', lane: 'lane', inn: 'inn' } });
    files['far/land.kyr'] = `Module far "Far" { Place yard "the far yard" is wilderness. Entity party: group "You".
      Item rod "a notched rod" is sluice_rod at yard. }`;
    files['far/module.json'] = JSON.stringify({ version: 1, source: ['land.kyr', 'story.scene'],
      ...this.manifest('party') });
    const given = (...names: string[]) => Object.fromEntries(names.map(n => [n, `near.${n}`]));
    files['three-wagoners.campaign.json'] = JSON.stringify({ version: 1, name: 'Three wagoners', modules: [
      { id: 'near', bundle: 'near/module.json' }, { id: 'far', bundle: 'far/module.json', imports: given('party') },
      { id: 'drawn', bundle: 'drawn/module.json', imports: given('party', 'lane', 'inn') }],
      party: ComposedWorlds.party });
    return files;
  }
  // The world made of them, its lines kept or not.
  static async made(open: boolean, kept = true, prologue?: string) {
    const draw = () => Promise.resolve(this.files(open, prologue));
    const files = await (kept ? TemplatePlaces.during(draw) : draw());
    const source = new OverlayBundleSource(NodeBundleSource.shared, files);
    return { files, source, campaign: await Campaign.load(this.scenario, 'story', source),
      written: new WhySources(this.scenario, source, 'story') };
  }
  // The line of a file of an author's that a pattern is on, counted from one.
  static line(text: string, of: RegExp): number { return text.split('\n').findIndex(l => of.test(l)) + 1; }
}
