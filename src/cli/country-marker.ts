import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SceneTexts } from './scene-texts';

// A country is known to be in the world already by one entity that only it declares (its marker, countries.json;
// Frontier). The Bumping at Fendley's was Mabyn, whom the Lull has too: a world that held the Lull would never have
// offered Fendley, and only a long spec said so (26 December). `kyrie verify` says it to the author.
interface Listed { id: string; bundle: string; marker: string }
export class CountryMarker {
  private static readonly declares = 'Person|Place|Thing|Item|Entity|Company|Hazard|Passage|Discovery';
  static shared(root: string, adventure: string): string[] {
    const dir = join(root, 'data/adventures'), file = join(dir, 'countries.json');
    if (!existsSync(file)) { return []; }
    const { countries } = JSON.parse(readFileSync(file, 'utf8')) as { countries: Listed[] };
    return countries.filter(c => c.bundle.split('/')[0] === adventure).flatMap(({ marker }) => {
      const others = readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== adventure)
        .map(d => d.name).filter(other => this.has(join(dir, other), marker, root));
      return others.length ? [`its country is known by ${marker} (countries.json, marker), whom ${others.join(' and ')} `
        + `${others.length > 1 ? 'have' : 'has'} too: a world that holds one would never offer the other; name another`] : [];
    });
  }
  // Read as it is written first: few folders say the word at all, and a folder's scenes are long to lower.
  private static has(dir: string, marker: string, root: string): boolean {
    const word = new RegExp(`\\b${marker}\\b`), declared = new RegExp(`^\\s*(?:${this.declares})\\s+${marker}\\b`, 'm');
    return readdirSync(dir).filter(f => /\.(kyr|scene)$/.test(f)).some(f => word.test(readFileSync(join(dir, f), 'utf8')))
      && SceneTexts.declared(dir, root).some(text => declared.test(text));
  }
}
