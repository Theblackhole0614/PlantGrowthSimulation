import * as THREE from 'three';

/**
 * Classe Static TropismSystem
 * Physique environnementale
 */
export class TropismSystem {
    // Optimisation: Pooling
    private static readonly _lightDir = new THREE.Vector3();
    private static readonly _forwardDir = new THREE.Vector3();
    private static readonly _targetQuat = new THREE.Quaternion();
    private static readonly _idealQuat = new THREE.Quaternion();
    private static readonly _upVector = new THREE.Vector3(0, 1, 0);
    private static readonly _downVector = new THREE.Vector3(0, -1, 0);

    /**
     * Calcule l'atraction de la branche vers la source de lumière.
     */
    public static applyPhototropism(
        currentQuat: THREE.Quaternion,
        currentPos: THREE.Vector3,
        sunPos: THREE.Vector3,
        lightAffinity: number
    ): void {
        if (lightAffinity <= 0) return;

        // On calcule le vecteur directionnel allant du bout de la branche vers le soleil
        this._lightDir.subVectors(sunPos, currentPos).normalize();
        // On récupère la direction actuelle de la branche
        this._forwardDir.copy(this._upVector).applyQuaternion(currentQuat).normalize();
        // On calcule la rotation exacte pour pointer pile vers le soleil
        this._targetQuat.setFromUnitVectors(this._forwardDir, this._lightDir);
        this._idealQuat.copy(this._targetQuat).multiply(currentQuat);

        // Courbe la branche doucement avec slerp
        currentQuat.slerp(this._idealQuat, lightAffinity);
    }

    /**
     * Calcule l'afaissement de la branche du à la gravité.
     */
    public static applyGravitropism(
        currentQuat: THREE.Quaternion,
        gravityWeight: number,
        gravityResistance: number
    ): void {
        // La résistance annule l'effet de la gravité
        const sagFactor = gravityWeight * (1.0 - gravityResistance) * 0.1;

        if (sagFactor <= 0) return;

        // Même logique que le phototropisme, mais on vise le sol
        this._forwardDir.copy(this._upVector).applyQuaternion(currentQuat).normalize();
        this._targetQuat.setFromUnitVectors(this._forwardDir, this._downVector);
        this._idealQuat.copy(this._targetQuat).multiply(currentQuat);
        currentQuat.slerp(this._idealQuat, sagFactor);
    }
}
