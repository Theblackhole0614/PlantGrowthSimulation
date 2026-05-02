import {type PlantConfig} from '../types/PlantConfig';

/**
 * Classe PlantLoader
 * C'est un Repository pour les plantes
 */
export class PlantLoader {
    private static readonly BASE_PATH = '/plants/';

    public static getAvailablePlantFiles(): string[] {
        const files = import.meta.glob('/public/plants/*.json');

        return Object.keys(files).map(path => {
            const parts = path.split('/');
            return parts[parts.length - 1];
        });
    }

    public static async loadPlant(filename: string): Promise<PlantConfig> {
        const response = await fetch(`${this.BASE_PATH}${filename}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        this.validateConfig(data);

        return data as PlantConfig;
    }

    private static validateConfig(data: any): void {
        if (!data.axiom || !data.rules || typeof data.turnAngleDegrees !== 'number') {
            throw new Error("Invalid PlantConfig: Missing critical L-System parameters.");
        }
    }
}