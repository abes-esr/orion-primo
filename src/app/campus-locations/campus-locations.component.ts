/**
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : active le regroupement et le filtre par établissement uniquement sur TESTCAMPUSUI (et en local).
 * Fonctionnement technique : monte CampusLocationsController sur le conteneur des localisations (nde-get-it / .locations-container) hors zone Angular.
 */
import { Component, ElementRef, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CampusLocationsController } from './campus-locations.controller';

@Component({
  selector: 'app-campus-locations', standalone: true, template: '',
  styles: [':host { display: none; }']
})
export class CampusLocationsComponent implements OnInit, OnDestroy {
  private controller = new CampusLocationsController();
  constructor(private element: ElementRef<HTMLElement>, private zone: NgZone) {}
  ngOnInit(): void {
    // Garde-fou : démonstration locale ou vue dédiée uniquement ; jamais TEST distante.
    const view = new URLSearchParams(location.search).get('vid');
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    if (!local && view !== '33CATESR_INST:TESTCAMPUSUI') return;
    const root = this.element.nativeElement.closest<HTMLElement>('nde-get-it')
      || this.element.nativeElement.closest<HTMLElement>('.locations-container')
      || this.element.nativeElement.parentElement;
    if (root) this.zone.runOutsideAngular(() => this.controller.start(root));
  }
  ngOnDestroy(): void { this.controller.destroy(); }
}
