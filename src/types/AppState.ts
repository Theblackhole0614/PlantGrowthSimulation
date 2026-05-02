export interface SunData {
    azimuth: number;
    elevation: number;
    intensity: number;
}

export interface SimulationState {
    plantType: string;
    growthSpeed: number;
    gravityWeight: number;
    sun: SunData;
}
