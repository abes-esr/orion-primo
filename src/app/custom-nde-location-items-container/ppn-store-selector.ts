import {createSelector} from "@ngrx/store";

export type Entity = {
    pnx: {
        addata: {
            oclcid: string[]
        }
    }
}

type AppState = {
    "Search": {
        entities: {
            [id: string]: Entity
        }
    },
    "full-display": {
        selectedRecordId: string,
    }
}

const selectAllEntities = (state: AppState) => state.Search.entities;
const selectFullDisplayID = (state: AppState) => state["full-display"].selectedRecordId;

export const selectFullDisplayPPN = createSelector(
    selectAllEntities,
    selectFullDisplayID,
    (entities, id: string) => {
        return entities[id];
    }
)
