export const TOUR_STORAGE_KEY = 'mercury.tour.v1';

export type TourState = {
    completed: boolean;
    skipped: boolean;
    version: 1
};

export const DEFAULT_TOUR_STATE: TourState = {
    completed: false,
    skipped:false,
    version:1,
}

export function readTourState(): TourState {
    if (typeof window === 'undefined') return {...DEFAULT_TOUR_STATE};
    try{
        const raw = window.localStorage.getItem(TOUR_STORAGE_KEY);
        if(!raw) return {...DEFAULT_TOUR_STATE};
        const parsed = JSON.parse(raw) as Partial<TourState>;
        return {
            completed: Boolean(parsed.completed),
            skipped: Boolean(parsed.skipped),
            version: 1,
        };
    }catch{
        return {...DEFAULT_TOUR_STATE};
    }
}

export function writeTourState(state: TourState) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(state));
}

export function markTourDone(kind: "completed" | "skipped"){
    writeTourState({
        completed: kind === "completed",
        skipped: kind === "skipped",
        version:1,
    });
}

export function resetTourState(){
    writeTourState({...DEFAULT_TOUR_STATE});
}

export function shouldRunTour(state: TourState = readTourState()){
    return !state.completed && !state.skipped;
}

