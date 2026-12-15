/**
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : extrait le nom d'établissement et le libellé de bibliothèque à partir du titre affiché dans la notice.
 * Fonctionnement technique : consulte LIBRARY_GROUP_MAPPING si un code est fourni, sinon découpe la chaîne au premier ':' (heuristique d'affichage).
 */
import { LibraryGroupMapping, LocationGroup } from './library-group-mapping';

export function splitLocationTitle(title: string): LocationGroup | null {
  const index = title.indexOf(':');
  if (index < 0) return null;
  const group = title.slice(0, index).trim();
  const child = title.slice(index + 1).trim();
  return group && child ? { group, child } : null;
}
export function resolveLocationGroup(title: string, code: string | undefined, mapping: LibraryGroupMapping): LocationGroup | null {
  return code && Object.prototype.hasOwnProperty.call(mapping, code)
    ? { ...mapping[code] } : splitLocationTitle(title);
}
