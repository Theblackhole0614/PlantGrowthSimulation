import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Classe Engine3D
 * Encapsule toute la logique purement graphique (Three.js).
 * Gere la Scene, la Camera, et la Game Loop.
 */
export class Engine3D {
    private readonly scene: THREE.Scene;
    private readonly camera: THREE.PerspectiveCamera;
    private readonly renderer: THREE.WebGLRenderer;
    private readonly controls: OrbitControls;
    private sunLight!: THREE.DirectionalLight; // La lumiere generer par le soleil
    private sunMesh!: THREE.Mesh; // La sphere pour que l'utilisateur puisse voir la position de la source de lumiere

    private animationFrameId: number | null = null;

    private currentPlantMesh: THREE.Object3D | null = null;

    constructor(canvasContainer: HTMLElement) {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e);

        const aspectRatio = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(45, aspectRatio, 0.1, 1000);
        this.camera.position.set(0, 10, 30);

        this.renderer = new THREE.WebGLRenderer({antialias: true});
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        canvasContainer.appendChild(this.renderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;

        this.setupEnvironment();

        window.addEventListener('resize', this.handleWindowResize.bind(this));
    }

    private setupEnvironment(): void {
        const gridHelper = new THREE.GridHelper(50, 50, 0x444444, 0x222222);
        this.scene.add(gridHelper);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        this.sunLight = new THREE.DirectionalLight(0xfff5b6, 2.0);
        this.sunLight.castShadow = true;
        this.scene.add(this.sunLight);

        const sunGeometry = new THREE.SphereGeometry(1.5, 16, 16);
        const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xfff5b6 }); // MeshBasicMaterial car pas affecté par la lumière
        this.sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
        this.scene.add(this.sunMesh);
    }

    /**
     * Convertit les commandes de la ui en coordonnee 3D.
     */
    public updateSun(azimuthDegrees: number, elevationDegrees: number, intensity: number): void {
        const orbitRadius = 30;

        const phi = THREE.MathUtils.degToRad(90 - elevationDegrees);
        const theta = THREE.MathUtils.degToRad(azimuthDegrees);

        const newPos = new THREE.Vector3().setFromSphericalCoords(orbitRadius, phi, theta);

        this.sunLight.position.copy(newPos);
        this.sunMesh.position.copy(newPos);

        this.sunLight.intensity = intensity;

        const material = this.sunMesh.material as THREE.MeshBasicMaterial; // Feedback visuel du changement
        material.color.setHSL(0.15, 1.0, 0.4 + (intensity * 0.1));
    }

    /**
     * Run la Game Loop asynchrone.
     */
    public startRenderLoop(onUpdateTick: (deltaTime: number) => void): void {
        let lastTime = performance.now();

        const tick = (currentTime: number) => {
            const deltaTime = (currentTime - lastTime) / 1000;
            lastTime = currentTime;

            this.controls.update();
            onUpdateTick(deltaTime);
            this.renderer.render(this.scene, this.camera);

            this.animationFrameId = requestAnimationFrame(tick);
        };

        this.animationFrameId = requestAnimationFrame(tick);
    }

    public stopRenderLoop(): void {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    private handleWindowResize(): void {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    /**
     * Met a jour la plante dans la scene graphique.
     */
    public setPlantMesh(newMesh: THREE.Object3D): void {
        if (this.currentPlantMesh) {
            this.scene.remove(this.currentPlantMesh);

            if (this.currentPlantMesh instanceof THREE.InstancedMesh) {
                this.currentPlantMesh.dispose();
            }
        }

        this.currentPlantMesh = newMesh;
        this.scene.add(this.currentPlantMesh);
    }

    public get activeMesh(): THREE.InstancedMesh | null {
        if (this.currentPlantMesh instanceof THREE.InstancedMesh) {
            return this.currentPlantMesh;
        }
        return null;
    }
}
