/**
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : définit le contrat de correspondance métier code bibliothèque -> établissement.
 * Fonctionnement technique : table volontairement vide ({}) tant que le DOM NDE n'expose pas de libraryCode exploitable.
 */
export interface LocationGroup { group: string; child: string; }
export type LibraryGroupMapping = Readonly<Record<string, LocationGroup>>;

// Aucune correspondance métier inventée. Alimenter après validation ABES.
export const LIBRARY_GROUP_MAPPING: LibraryGroupMapping = {};
