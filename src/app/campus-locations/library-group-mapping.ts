export interface LocationGroup { group: string; child: string; }
export type LibraryGroupMapping = Readonly<Record<string, LocationGroup>>;

// Aucune correspondance métier inventée. Alimenter après validation ABES.
export const LIBRARY_GROUP_MAPPING: LibraryGroupMapping = {};
