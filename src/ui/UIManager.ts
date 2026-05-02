import {type SimulationState} from '../types/AppState';

type StateChangeCallback = (newState: SimulationState) => void;
type ResetCallback = () => void;

/**
 * Classe UIManager
 * Couche "Vue" du MVC.
 * Directement en html css au lieu librairie extern.
 */
export class UIManager {
    private readonly state: SimulationState;
    private readonly onStateChange: StateChangeCallback;
    private readonly onResetRequest: ResetCallback;

    constructor(
        initialState: SimulationState,
        availablePlants: string[],
        onStateChange: StateChangeCallback,
        onResetRequest: ResetCallback
    ) {
        this.state = { ...initialState };
        this.onStateChange = onStateChange;
        this.onResetRequest = onResetRequest;

        this.populateDropdown(availablePlants);
        this.bindEvents();
        this.updateDisplays();
    }

    /**
     * Generation dynamique du dropdown. (a partir des fichier)
     */
    private populateDropdown(plants: string[]): void {
        const select = document.getElementById('plantSelect') as HTMLSelectElement;
        plants.forEach(plant => {
            const option = document.createElement('option');
            option.value = plant;
            option.textContent = plant.replace('.json', '').replace('_', ' ').toUpperCase();
            if (plant === this.state.plantType) option.selected = true;
            select.appendChild(option);
        });
    }

    /**
     * Centralise le binding des events.
     */
    private bindEvents(): void {
        document.getElementById('plantSelect')?.addEventListener('change', (e) => {
            this.state.plantType = (e.target as HTMLSelectElement).value;
            this.broadcastState();
        });

        document.getElementById('resetBtn')?.addEventListener('click', () => {
            this.onResetRequest();
        });

        this.bindSlider('speedSlider', 'growthSpeed');
        this.bindSlider('gravitySlider', 'gravityWeight');

        this.bindSunSlider('azimuthSlider', 'azimuth');
        this.bindSunSlider('elevationSlider', 'elevation');
        this.bindSunSlider('intensitySlider', 'intensity');
    }

    private bindSlider(id: string, stateKey: keyof SimulationState): void {
        const slider = document.getElementById(id) as HTMLInputElement;
        if (!slider) return;

        slider.value = this.state[stateKey].toString();
        slider.addEventListener('input', (e) => {
            (this.state as any)[stateKey] = parseFloat((e.target as HTMLInputElement).value);
            this.updateDisplays();
            this.broadcastState();
        });
    }

    /**
     * Version specifique du bind pour les nested objects de l'etat du Soleil.
     */
    private bindSunSlider(id: string, sunKey: keyof SimulationState['sun']): void {
        const slider = document.getElementById(id) as HTMLInputElement;
        if (!slider) return;

        slider.value = this.state.sun[sunKey].toString();
        slider.addEventListener('input', (e) => {
            this.state.sun[sunKey] = parseFloat((e.target as HTMLInputElement).value);
            this.updateDisplays();
            this.broadcastState();
        });
    }

    /**
     * Met a jour les labels textuels a coté des curseurs dans le HTML.
     */
    private updateDisplays(): void {
        const setVal = (id: string, val: number) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val.toFixed(1);
        };

        setVal('speedVal', this.state.growthSpeed);
        setVal('gravityVal', this.state.gravityWeight);

        const setIntVal = (id: string, val: number) => {
            const el = document.getElementById(id);
            if (el) el.textContent = Math.round(val).toString();
        };
        setIntVal('azimuthVal', this.state.sun.azimuth);
        setIntVal('elevationVal', this.state.sun.elevation);
        setVal('intensityVal', this.state.sun.intensity);
    }

    private broadcastState(): void {
        this.onStateChange(this.state);
    }
}
