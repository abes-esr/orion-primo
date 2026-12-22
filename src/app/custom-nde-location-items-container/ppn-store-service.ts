import {inject, Injectable, Signal} from "@angular/core";
import {Store} from "@ngrx/store";
import {Entity, selectFullDisplayPPN} from "./ppn-store-selector";

@Injectable({
    providedIn: 'root'
})
export class PpnStoreService {
    private store: Store<any> = inject(Store)
    private selectedEntitySignal: Signal<Entity> = this.store.selectSignal(selectFullDisplayPPN);

    getSelectedPPN(): string {
        return this.selectedEntitySignal()
            .pnx.addata.oclcid[0]
            .replaceAll(/[^\dxX]/g,'')
            .padStart(9,'0')
    }
}
