import * as THREE from 'three';
import {Engine3D} from '../core/Engine3D';
import {UIManager} from '../ui/UIManager';
import {type SimulationState} from '../types/AppState';
import {Plant, PlantFactory} from '../factories/PlantFactory';
import {PlantLoader} from '../data/PlantLoader';
import {TurtleRenderer} from '../systems/TurtleRenderer';

/**
 * Classe SimulationController
 *
 * Rôle principal : faire communiquer les systèmes isolés :
 * Le Engine3D ne sait rien du UIManager, et le Plant ne sait rien du rendu visuel.
 * Il détient l'état global (currentState) et synchronise le tout.
 */
export class SimulationController {
    private engine: Engine3D;
    private currentState!: SimulationState;
    private currentPlant: Plant | null = null;
    private availablePlantFiles: string[] = [];
    private renderer3D: TurtleRenderer;
    private readonly containerElement: HTMLElement

    private animatedBranchCount: number = 0;
    private maxBranchesForCurrentGen: number = 0;
    private readonly MAX_GENERATIONS = 5;

    constructor(containerElement: HTMLElement) {
        this.containerElement = containerElement;
        this.engine = new Engine3D(this.containerElement);
        this.renderer3D = new TurtleRenderer();
    }

    /**
     * Initialise l'application.
     * Asynchrone car repose sur la lecture dynamique des fichiers de data des plantes.
     */
    public async bootstrap(): Promise<void> {
        this.availablePlantFiles = PlantLoader.getAvailablePlantFiles();
        if (this.availablePlantFiles.length === 0) throw new Error("No plant JSON files found.");

        this.currentState = {
            plantType: this.availablePlantFiles[0],
            growthSpeed: 1.0,
            gravityWeight: 1.0,
            sun: {azimuth: 45, elevation: 45, intensity: 2.0}
        };

        new UIManager(
            this.currentState,
            this.availablePlantFiles,
            this.handleStateUpdate.bind(this),
            this.handleSimulationReset.bind(this)
        );

        this.engine.updateSun(this.currentState.sun.azimuth, this.currentState.sun.elevation, this.currentState.sun.intensity);

        // Injection de processGrowth directement dans la boucle de rendu de Three.js
        this.engine.startRenderLoop((deltaTime) => this.processGrowth(deltaTime));

        await this.handleSimulationReset();
    }

    /**
     * Callback pour quand l'utilisateur touche un slider.
     * Permet de mettre a jour en temps réel.
     */
    private handleStateUpdate(newState: SimulationState): void {
        this.currentState = newState;
        this.engine.updateSun(this.currentState.sun.azimuth, this.currentState.sun.elevation, this.currentState.sun.intensity);
    }

    /**
     * Réinitialisation complère.
     * On repart de l'axiom.
     */
    private async handleSimulationReset(): Promise<void> {
        try {
            const config = await PlantLoader.loadPlant(this.currentState.plantType);
            this.currentPlant = PlantFactory.create(config);

            this.animatedBranchCount = 0;
            this.maxBranchesForCurrentGen = 0;

            this.generateAndSwapMesh();
        } catch (error) {
            console.error("Simulation Reset Failed:", error);
        }
    }

    /**
     * Utilisation de `InstancedMesh` au lieu de faire 5000 appels a la carte
     * graphique pour dessiner 5000 branches.
     * On génere un seul objet.
     */
    private generateAndSwapMesh(): void {
        if (!this.currentPlant) return;

        // Vraie position cartésienne du soleil pour le phototropisme
        const sunPos = this.engine.activeMesh ?
            this.engine['sunMesh'].position.clone() :
            new THREE.Vector3(0, 40, 0);

        const newMesh = this.renderer3D.generateOptimizedMesh(
            this.currentPlant.config,
            this.currentPlant.currentString,
            sunPos,
            this.currentState.gravityWeight
        );

        // On masque la géométrie généré et on dessine que les branches déjà "animées", on révèle le reste frame par frame.
        this.maxBranchesForCurrentGen = newMesh.count;
        newMesh.count = Math.floor(this.animatedBranchCount);

        this.engine.setPlantMesh(newMesh);
    }

    /**
     * Game Loop
     */
    private processGrowth(deltaTime: number): void {
        if (this.currentState.growthSpeed === 0 || !this.currentPlant) return;

        const activeMesh = this.engine.activeMesh;
        if (!activeMesh) return;

        const branchesToGrow = deltaTime * this.currentState.growthSpeed * 10;
        this.animatedBranchCount += branchesToGrow;

        if (this.animatedBranchCount >= this.maxBranchesForCurrentGen) {

            if (this.currentPlant.generationCount >= this.MAX_GENERATIONS) {
                this.animatedBranchCount = this.maxBranchesForCurrentGen;
                activeMesh.count = this.maxBranchesForCurrentGen;
                return;
            }

            this.currentPlant.evaluateNextGeneration();

            this.generateAndSwapMesh();
            return;
        }

        activeMesh.count = Math.floor(this.animatedBranchCount);
    }
}
