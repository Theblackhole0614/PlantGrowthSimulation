export interface PlantConfig {
    id: string;
    name: string;

    growthRate: number;
    gravityResistance: number;
    lightAffinity: number;

    axiom: string;
    rules: Record<string, string>;
    turnAngleDegrees: number;
    randomnessDegrees: number;

    lengthRandomness: number;
    minRadius: number;
    radiusDecay: number;

    segmentLength: number;
    segmentRadius: number;
    colorHex: string;
}
