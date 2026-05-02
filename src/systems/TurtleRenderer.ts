import * as THREE from 'three';
import {type PlantConfig} from '../types/PlantConfig';
import {type TurtleState} from "../types/TurtleState.ts";
import {TropismSystem} from './TropismSystem';

/**
 * Classe TurtleRenderer
 * Pattern Interpreter du Turtle Graphics.
 * Lit la chaîne L-System et la traduit en matrices de transformation 3D.
 */
export class TurtleRenderer {
    private readonly baseGeometry: THREE.CylinderGeometry;
    private readonly material: THREE.MeshStandardMaterial;

    constructor() {
        this.baseGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
        this.baseGeometry.translate(0, 0.5, 0);

        this.material = new THREE.MeshStandardMaterial({
            roughness: 0.8,
            metalness: 0.1
        });
    }

    /**
     * Genere l'arbre entier avec un seul InstancedMesh.
     */
    public generateOptimizedMesh(
        config: PlantConfig,
        lSystemString: string,
        sunPosition: THREE.Vector3,
        gravityWeight: number
    ): THREE.InstancedMesh {

        const segmentCount = (lSystemString.match(/F/g) || []).length;
        if (segmentCount === 0) return new THREE.InstancedMesh(this.baseGeometry, this.material, 0);

        this.material.color.setHex(parseInt(config.colorHex.replace('#', '0x'), 16));

        const instancedMesh = new THREE.InstancedMesh(this.baseGeometry, this.material, segmentCount);
        instancedMesh.castShadow = true;
        instancedMesh.receiveShadow = true;

        this.executeTurtlePath(instancedMesh, config, lSystemString, sunPosition, gravityWeight);

        return instancedMesh;
    }

    /**
     * Le coeur de la State Machine de la tortu.
     */
    private executeTurtlePath(
        instancedMesh: THREE.InstancedMesh,
        config: PlantConfig,
        sequence: string,
        sunPosition: THREE.Vector3,
        gravityWeight: number
    ): void {
        const stack: TurtleState[] = [];
        const baseTurnAngle = THREE.MathUtils.degToRad(config.turnAngleDegrees);
        const angleRandomness = THREE.MathUtils.degToRad(config.randomnessDegrees || 0);
        const lengthRandomness = config.lengthRandomness || 0;

        let currentState: TurtleState = {
            position: new THREE.Vector3(0, 0, 0),
            quaternion: new THREE.Quaternion(),
            radius: config.segmentRadius,
            isDead: false,
            isCreeping: false
        };

        const transformMatrix = new THREE.Matrix4();
        const branchVector = new THREE.Vector3(0, 1, 0);
        let instanceIndex = 0;

        // Solution deterministique
        let prngSeed = 1;
        const getSeededRandom = (): number => {
            const randomVariance = Math.sin(prngSeed++) * 10000;
            return randomVariance - Math.floor(randomVariance);
        };

        const getJitteredAngle = (): number => {
            const jitter = (getSeededRandom() - 0.5) * 2 * angleRandomness;
            return baseTurnAngle + jitter;
        };

        const getJitteredLength = (baseLength: number): number => {
            const jitter = (getSeededRandom() - 0.5) * 2 * lengthRandomness;
            return baseLength * (1.0 + jitter);
        };

        for (const char of sequence) {
            // Si la branche est déclarée morte,
            // on ignore tout le calcul spatial et on cherche juste la prochaine accolade ']' pour remonter dans la pile.
            if (currentState.isDead && char !== '[' && char !== ']') continue;

            switch (char) {
                case 'F':
                    if (currentState.radius < config.minRadius) {
                        currentState.isDead = true;
                        break;
                    }

                    TropismSystem.applyPhototropism(currentState.quaternion, currentState.position, sunPosition, config.lightAffinity);
                    TropismSystem.applyGravitropism(currentState.quaternion, gravityWeight, config.gravityResistance);

                    const movementDir = branchVector.clone().applyQuaternion(currentState.quaternion);
                    let length = getJitteredLength(config.segmentLength);

                    // Si la branche a touche le sol precedemment, je force son vecteur Y à 0.
                    // Ensuite je l'allonge parfaitement sur le plan x z (le sol).
                    if (currentState.isCreeping) {
                        movementDir.y = 0;

                        if (movementDir.lengthSq() < 0.0001) {
                            movementDir.set(1, 0, 0);
                        } else {
                            movementDir.normalize();
                        }

                        currentState.quaternion.setFromUnitVectors(branchVector, movementDir);
                        currentState.position.y = 0;
                    }

                    // Allonge physiquement les branches qui pendent, et tasse celles qui lutte contre la gravité.
                    const gravityDot = movementDir.y * -1;
                    const lengthGravityMod = 1.0 + (gravityDot * gravityWeight * (1.0 - config.gravityResistance) * 0.3);
                    length *= Math.max(0.2, lengthGravityMod);

                    // Detection de collision (raycasting simplifier)
                    if (!currentState.isCreeping) {
                        if (movementDir.y < 0) {
                            const distanceToGround = -currentState.position.y / movementDir.y;

                            if (distanceToGround < length) {
                                length = distanceToGround;
                                currentState.isCreeping = true;
                            }
                        }
                    }

                    // Composition de la matrice (Scale -> Rotation -> Position)
                    const scale = new THREE.Vector3(currentState.radius, length, currentState.radius);
                    transformMatrix.compose(currentState.position, currentState.quaternion, scale);

                    // Enregistrement dans la mémoire GPU
                    if (instanceIndex < instancedMesh.count) {
                        instancedMesh.setMatrixAt(instanceIndex, transformMatrix);
                        instanceIndex++;
                    }

                    // Avancé de la tortu pour le prochain segment
                    const movement = movementDir.multiplyScalar(length);
                    currentState.position.add(movement);
                    break;

                case '+': this.applyRotation(currentState.quaternion, new THREE.Vector3(0, 0, 1), -getJitteredAngle()); break;
                case '-': this.applyRotation(currentState.quaternion, new THREE.Vector3(0, 0, 1), getJitteredAngle()); break;
                case '&': this.applyRotation(currentState.quaternion, new THREE.Vector3(1, 0, 0), -getJitteredAngle()); break;
                case '^': this.applyRotation(currentState.quaternion, new THREE.Vector3(1, 0, 0), getJitteredAngle()); break;
                case '\\': this.applyRotation(currentState.quaternion, new THREE.Vector3(0, 1, 0), -getJitteredAngle()); break;
                case '/': this.applyRotation(currentState.quaternion, new THREE.Vector3(0, 1, 0), getJitteredAngle()); break;

                case '[':
                    stack.push({
                        position: currentState.position.clone(),
                        quaternion: currentState.quaternion.clone(),
                        radius: currentState.radius * config.radiusDecay,
                        isDead: currentState.isDead,
                        isCreeping: currentState.isCreeping
                    });
                    break;

                case ']':
                    const previousState = stack.pop();
                    if (previousState) {
                        currentState = previousState;
                    }
                    break;
            }
        }

        instancedMesh.count = instanceIndex;
        instancedMesh.instanceMatrix.needsUpdate = true;
    }

    private applyRotation(targetQuat: THREE.Quaternion, axis: THREE.Vector3, radians: number): void {
        const localRotation = new THREE.Quaternion().setFromAxisAngle(axis, radians);
        targetQuat.multiply(localRotation);
    }
}
