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
