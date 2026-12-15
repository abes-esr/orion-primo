/**
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : injecte le regroupement et le filtre par établissement dans la section Localisations de la notice.
 * Fonctionnement technique : associe le slot NDE 'nde-locations-container-after' au composant standalone CampusLocationsComponent.
 */
import { CampusLocationsComponent } from '../campus-locations/campus-locations.component';

export const selectorComponentMap = new Map<string, any>([
  ['nde-locations-container-after', CampusLocationsComponent],
]);
