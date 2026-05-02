import './style.css';
import {SimulationController} from './app/SimulationController';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('simulation-container');

    if (!container) {
        throw new Error("CRITICAL: Simulation container not found in DOM.");
    }

    const app = new SimulationController(container);
    app.bootstrap().catch(error => {
        console.error("Failed to start application:", error);
    });
});
