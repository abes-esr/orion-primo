import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  catchError,
  map,
  Observable,
  of,
  shareReplay
} from 'rxjs';

export interface RcrHoldingInfo {
  mms_id: string | number | null;
  library_name: string | null;
  rcr: string | null;
  iln: string | null;
  deeplink: string | null;
  email: string | null;
  address: string | null;
  phone_number: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  open_days: string | null;
  close_days: string | null;
}

interface RcrHoldingCollectionResponse {
  collection: RcrHoldingInfo[];
}

interface RcrHoldingIndexes {
  collection: RcrHoldingInfo[];
  byRcr: Map<string, RcrHoldingInfo>;
  byMmsId: Map<string, RcrHoldingInfo>;
}

@Injectable({
  providedIn: 'root'
})
export class RcrHoldingInfoService {

  /*
   * Utiliser ici l'URL de production du Webhook LoW.
   *
   * Ne pas conserver /webhook-test/ dans le build publié.
   */
    //private readonly collectionUrl = 'https://eu-workflows.hosted.exlibrisgroup.com/77a0f859-bb8f-4a60-8f92-44e1e8c93448/webhook-test/rcr2holdingInfos';
    /*'URL_WEBHOOK_PRODUCTION';*/
  private readonly collectionUrl = 'https://eu-workflows.hosted.exlibrisgroup.com/77a0f859-bb8f-4a60-8f92-44e1e8c93448/webhook/rcr2holdingInfos';

  /*
   * L'observable est créé une seule fois par le service singleton.
   *
   * shareReplay conserve le résultat en mémoire pour les autres
   * instances de custom-custom-nde-location-after.
   */
  private readonly indexes$: Observable<RcrHoldingIndexes> =
    this.http
      .get<RcrHoldingCollectionResponse | RcrHoldingInfo[]>(
        this.collectionUrl
      )
      .pipe(
        //map(response => this.extractCollection(response)),
        map(response => {
            console.log('RAW RESPONSE LoW:', response);

            const collection = this.extractCollection(response);

            console.log('COLLECTION LoW:', collection);
            console.log('PREMIERE LIGNE LoW:', collection[0]);

            return collection;
        }),
        map(collection => this.createIndexes(collection)),

        catchError(error => {
          console.error(
            'Impossible de charger la collection rcr2holdingInfos',
            error
          );

          return of(this.createIndexes([]));
        }),

        shareReplay({
          bufferSize: 1,
          refCount: false
        })
      );

  constructor(
    private readonly http: HttpClient
  ) {}

  /**
   * Retourne la collection complète mise en cache.
   */
  getCollection(): Observable<RcrHoldingInfo[]> {
    return this.indexes$.pipe(
      map(indexes => indexes.collection)
    );
  }

  /**
   * Recherche dans la collection mise en cache.
   *
   * La recherche se fait en priorité par RCR.
   * Le MMS ID n'est utilisé qu'en fallback.
   */
  findLibrary(
    rcr: string | number | null | undefined,
    mmsId: string | number | null | undefined
  ): Observable<RcrHoldingInfo | null> {

    const normalizedRcr =
      this.normalizeIdentifier(rcr);

    const normalizedMmsId =
      this.normalizeIdentifier(mmsId);

    return this.indexes$.pipe(
      map(indexes => {
        if (normalizedRcr) {
            const resultByRcr =
            indexes.byRcr.get(normalizedRcr);

            if (resultByRcr) {

                console.log(
                'MATCH RCR:',
                normalizedRcr,
                resultByRcr
                );

                return resultByRcr;
            }
        }

        if (normalizedMmsId) {
          const resultByMmsId =
            indexes.byMmsId.get(normalizedMmsId);

          if (resultByMmsId) {
            return resultByMmsId;
          }
        }

        return null;
      })
    );
  }

  private extractCollection(
    response:
      | RcrHoldingCollectionResponse
      | RcrHoldingInfo[]
      | null
      | undefined
  ): RcrHoldingInfo[] {

    if (Array.isArray(response)) {
      return response;
    }

    if (
      response &&
      Array.isArray(response.collection)
    ) {
      return response.collection;
    }

    console.warn(
      'Format inattendu retourné par le Webhook LoW',
      response
    );

    return [];
  }

  private createIndexes(
    collection: RcrHoldingInfo[]
  ): RcrHoldingIndexes {

    const byRcr =
      new Map<string, RcrHoldingInfo>();

    const byMmsId =
      new Map<string, RcrHoldingInfo>();

    for (const item of collection) {
      const rcr =
        this.normalizeIdentifier(item.rcr);

      const mmsId =
        this.normalizeIdentifier(item.mms_id);

      if (rcr) {
        byRcr.set(rcr, item);
      }

      if (mmsId) {
        byMmsId.set(mmsId, item);
      }
    }

    console.log(
      'Collection rcr2holdingInfos mise en cache',
      {
        lignes: collection.length,
        rcrIndexes: byRcr.size,
        mmsIdIndexes: byMmsId.size
      }
    );

    return {
      collection,
      byRcr,
      byMmsId
    };
  }

  private normalizeIdentifier(
    value: string | number | null | undefined
  ): string | null {

    if (
      value === null ||
      value === undefined
    ) {
      return null;
    }

    const normalized =
      String(value).trim();

    return normalized || null;
  }
}