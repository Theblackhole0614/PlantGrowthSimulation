import {type PlantConfig} from '../types/PlantConfig';

/**
 * Classe Plant
 * Gere l'état purement mathématique du L-System.
 * Elle est complètement agnostique du rendu 3D.
 */
export class Plant {
    public currentString: string;
    public generationCount: number = 0;
    public readonly config: PlantConfig;

    constructor(config: PlantConfig) {
        this.config = config;
        this.currentString = config.axiom;
    }

    // String Rewriting propre aux L-Systems
    public evaluateNextGeneration(): void {
        let nextString = "";

        for (const char of this.currentString) {
            nextString += this.config.rules[char] || char;
        }

        this.currentString = nextString;
        this.generationCount++;
    }
}

/**
 * Classe PlantFactory
 * Factory Pattern
 */
export class PlantFactory {
    public static create(config: PlantConfig): Plant {
        console.log(`Sprouting new plant: ${config.name}`);
        return new Plant(config);
    }
}
