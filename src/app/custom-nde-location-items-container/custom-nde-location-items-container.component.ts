import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
} from '@angular/core';

import { Subject, takeUntil } from 'rxjs';

import {
  RcrHoldingInfo,
  RcrHoldingInfoService
} from './rcr-holding-info.service';
import {PpnStoreService} from "./ppn-store-service";

@Component({
  selector: 'custom-nde-location',
  standalone: true,
  imports: [],
  templateUrl:
    './custom-nde-location-items-container.component.html',
  styleUrl:
    './custom-nde-location-items-container.component.scss'
})
export class CustomNdeLocationItemsContainerComponent
  implements OnInit, OnDestroy {

  @Input() hostComponent!: any;

  public holdingInfo: RcrHoldingInfo | null = null;
  public holdingInfoLoading = false;
  public holdingInfoError: string | null = null;

  private readonly destroyed$ =
    new Subject<void>();

  constructor(
    private readonly elementRef:
      ElementRef<HTMLElement>,

    private readonly rcrHoldingInfoService:
      RcrHoldingInfoService,

    private readonly ppnStoreService:
        PpnStoreService,

    private readonly changeDetectorRef:
      ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const location =
      this.hostComponent?.location;

    console.log(
      'CustomNdeLocationItemsContainerComponent',
      location
    );

    if (!location) {
      console.warn(
        'Aucune localisation disponible dans hostComponent'
      );

      return;
    }

    this.loadHoldingInfo();
  }

  ngOnDestroy(): void {
    this.destroyed$.next();
    this.destroyed$.complete();
  }

  private loadHoldingInfo(): void {
    const location =
      this.hostComponent?.location;

    if (!location) {
      return;
    }

    /*
     * libraryCode doit correspondre au RCR.
     *
     * ilsApiId correspond généralement au MMS ID
     * bibliographique. Il n'est donc qu'un fallback.
     */
    const rcr =
      location.libraryCode;

    const mmsId =
      location.ilsApiId;
    console.log(this.hostComponent)

    this.holdingInfoLoading = true;
    this.holdingInfoError = null;

    const ppn = this.ppnStoreService.getSelectedPPN()

    this.rcrHoldingInfoService
      .findLibrary(rcr, mmsId)
      .pipe(
        takeUntil(this.destroyed$)
      )
      .subscribe({
        next: holdingInfo => {
            console.log("PPN" + ppn)
          if (holdingInfo?.deeplink && ppn) {
              console.log('coucou')
            holdingInfo.deeplink = holdingInfo.deeplink?.replaceAll(/#ppn#/gi, ppn)
          }

          this.holdingInfo =
            holdingInfo;

          this.holdingInfoLoading = false;

          if (holdingInfo) {
            console.log(
              'Informations trouvées pour le holding',
              {
                libraryCode: rcr,
                ilsApiId: mmsId,
                holdingInfo
              }
            );
          } else {
            console.warn(
              'Aucune information complémentaire trouvée',
              {
                libraryCode: rcr,
                ilsApiId: mmsId
              }
            );
          }

          /*
           * Nécessaire si la détection de changements
           * du package NDE ne prend pas automatiquement
           * en compte l'émission du service.
           */
          this.changeDetectorRef.detectChanges();
        },

        error: error => {
          /*
           * Normalement, le service transforme déjà
           * l'erreur HTTP en collection vide.
           *
           * Ce bloc reste présent par sécurité.
           */
          console.error(
            'Erreur pendant la recherche de la bibliothèque',
            error
          );

          this.holdingInfo = null;
          this.holdingInfoLoading = false;

          this.holdingInfoError =
            'Les informations complémentaires sont indisponibles.';

          this.changeDetectorRef.detectChanges();
        }
      });
  }

  public getMapUrl(
    info: RcrHoldingInfo
  ): string | null {

    const latitude =
      this.normalizeCoordinate(info.latitude);

    const longitude =
      this.normalizeCoordinate(info.longitude);

    if (
      latitude === null ||
      longitude === null
    ) {
      return null;
    }

    return (
      'https://www.openstreetmap.org/' +
      '?mlat=' +
      encodeURIComponent(String(latitude)) +
      '&mlon=' +
      encodeURIComponent(String(longitude)) +
      '#map=17/' +
      encodeURIComponent(String(latitude)) +
      '/' +
      encodeURIComponent(String(longitude))
    );
  }

  public getTelephoneUrl(
    phoneNumber: string | null
  ): string | null {

    if (!phoneNumber) {
      return null;
    }

    const normalized =
      phoneNumber.replace(/[^\d+]/g, '');

    return normalized
      ? `tel:${normalized}`
      : null;
  }

  public getEmailUrl(
    email: string | null
  ): string | null {

    if (!email) {
      return null;
    }

    const normalized =
      email.trim();

    return normalized
      ? `mailto:${normalized}`
      : null;
  }

  private normalizeCoordinate(
    value:
      | string
      | number
      | null
      | undefined
  ): number | null {

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return null;
    }

    const numberValue = Number(
      String(value).replace(',', '.')
    );

    return Number.isFinite(numberValue)
      ? numberValue
      : null;
  }
}
