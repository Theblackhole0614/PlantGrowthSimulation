import * as THREE from 'three';

export interface TurtleState {
    position: THREE.Vector3;
    quaternion: THREE.Quaternion;
    radius: number;
    isDead: boolean;
    isCreeping: boolean;
}
