import type { Finding } from './kyr-lint';
import { PlaceCensus } from '../topology/place-census';
import { PlaceInheriting, type Tables, type Templates } from '../topology/place-inheriting';
import { PlaceTemplates, type PlaceMaking } from '../topology/place-templates';

// A file of Deem's templates linted (OR-13782): what a template would keep of the one it is drawn in; and of each that
// draws a place by itself, whether it has a plain shape for a life whose every draw is refused, whether that is sound,
// and whether it is wanted oftener than once in a hundred lives.
interface TemplateFile extends PlaceMaking { tables?: Tables; templates?: Templates }
export class PlaceLint {
  static findings(path: string, text: string): Finding[] {
    const { tables = {}, templates = {}, goings, laid, traditions } = JSON.parse(text) as TemplateFile;
    const kept = PlaceInheriting.wrong(tables, templates);
    if (kept.length) { return kept.map(m => this.said(path, m)); }
    const plain = Object.keys(templates).filter(t => PlaceTemplates.plain in templates[t]!);
    const bare = PlaceInheriting.alone(tables, templates).filter(t => !plain.includes(t)
      && [PlaceTemplates.key, `>${PlaceTemplates.key}`].some(k => k in templates[t]!));
    const none = bare.map(t => this.said(path, `${t} is drawn by itself and has no "${PlaceTemplates.plain}", the one`
      + ' shape a life has where every draw is refused'));
    if (!plain.length) { return none; }
    try {
      const places = new PlaceTemplates(tables, templates, { goings, laid, traditions });
      return [...none, ...plain.flatMap(t => this.counted(path, t, places))];
    } catch (e) { return [...none, this.said(path, (e as Error).message)]; }
  }
  private static counted(path: string, template: string, places: PlaceTemplates): Finding[] {
    const { keys, fell, why } = PlaceCensus.of(places, template, {}, PlaceCensus.most);
    if (!fell.length) { return []; }
    const over = fell.length > PlaceCensus.most;
    return [this.said(path, `${template} falls to its plain shape ${fell.length} times in ${keys} (${fell.join(', ')}):`
      + ` ${why.slice(0, 3).map(([reason, n]) => `${reason} (${n})`).join('; ')}`, over ? 'error' : 'warning')];
  }
  private static said(path: string, message: string, level: Finding['level'] = 'error'): Finding {
    return { level, check: 'template', where: path, message: `${path}: ${message}` };
  }
}
