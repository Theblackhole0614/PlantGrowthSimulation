export interface PlantConfig {
    id: string;
    name: string;

    growthRate: number; // Multiplicateur pour animer plus ou moins vite
    gravityResistance: number; // Definit la rigidité. Plus on est proche de 1, moins le vecteur (0, -1, 0) a d'impact.
    lightAffinity: number; // Le poids utilisé dans slerp vers le soleil.

    axiom: string; // Le point de depart logique de la fractale
    rules: Record<string, string>;
    turnAngleDegrees: number; // L'angle de base utilisé pour les Pitch/Yaw/Roll

    // Bruit via PRNG.
    randomnessDegrees: number;
    lengthRandomness: number;

    minRadius: number; // Empeche l'algorithme de calculer des matrices pour des branches microscopiques
    radiusDecay: number; // Reduction du rayon les branches

    // baseGeometry du InstancedMesh
    segmentLength: number;
    segmentRadius: number;
    colorHex: string;
}
