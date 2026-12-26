import { CatalogSymbols } from '../../canon/catalog-symbols';
import { ReferenceCatalog } from '../../../web/engine/reference-catalog';

export class PlayHandbook {
  static info(symbol: string) {
    const found = CatalogSymbols.info(symbol);
    const entry = ReferenceCatalog.entry(found.type === 'calling' ? `class:${found.id}` : found.key);
    return { ...found, entry };
  }
  static abilities() { return CatalogSymbols.abilities(); }
}
