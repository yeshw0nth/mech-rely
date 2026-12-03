import * as THREE from 'three';

export type VisualSeverity = 'nominal' | 'warning' | 'critical';

export function severityToHex(severity: VisualSeverity): number {
  switch (severity) {
    case 'critical':
      return 0xdc2626;
    case 'warning':
      return 0xd97706;
    default:
      return 0x3b82f6;
  }
}

export function disposeObject3D(root: THREE.Object3D): void {
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Line
    ) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => materials.add(m));
      } else if (obj.material) {
        materials.add(obj.material);
      }
    }
  });
  materials.forEach((m) => m.dispose());
}

/** Creates a 3D CAD force arrow along +Y (cone at y=0 pointing -Y by default unless rotated) */
export function createForceArrow(colorHex: number): {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.25,
    roughness: 0.42,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.42, 16),
    material
  );
  shaft.position.y = 0.28;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.19, 18), material);
  cone.rotation.z = Math.PI;
  cone.position.y = 0.08;
  group.add(shaft, cone);
  return { group, material };
}

export interface Parametric3DController<TParams> {
  group: THREE.Group;
  updateParams: (next: TParams) => void;
  updateFrame: (dt: number) => void;
  setCutaway: (cutaway: boolean) => void;
  dispose: () => void;
}
