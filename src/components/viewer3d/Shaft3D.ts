import * as THREE from 'three';
import {
  createForceArrow,
  disposeObject3D,
  severityToHex,
  type Parametric3DController,
} from './utils';

export interface Shaft3DParams {
  smallDiameterIn: number;
  largeDiameterIn: number;
  primaryLengthIn: number;
  shoulderLengthIn: number;
  filletRadiusIn: number;
  hasGrooves: boolean;
  rpm: number;
  radialLoadLb: number;
  cantileverDeflectionIn: number;
  allowableDeflectionIn: number;
  torsionalShearStressPsi: number;
  stressConcentrationCSC: number;
}

export function createShaft3D(
  initial: Shaft3DParams
): Parametric3DController<Shaft3DParams> {
  let params = { ...initial };
  const root = new THREE.Group();

  const shaftRotGroup = new THREE.Group();
  const housingGroup = new THREE.Group();
  root.add(shaftRotGroup, housingGroup);

  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.72,
    roughness: 0.28,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.3,
    roughness: 0.5,
  });
  const filletMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.35,
    roughness: 0.4,
    transparent: true,
    opacity: 0.85,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.55,
    roughness: 0.45,
    transparent: true,
    opacity: 0.75,
  });

  const radialArrow = createForceArrow(0x3b82f6);
  root.add(radialArrow.group);

  let filletRing: THREE.Mesh | null = null;
  let twistStripeMesh: THREE.Mesh | null = null;
  let currentSmallR = 0.28;
  let currentTotalHalfL = 1.1;
  let lastGeomSig = '';

  function geomSignature(p: Shaft3DParams): string {
    return `${p.smallDiameterIn.toFixed(3)}|${p.largeDiameterIn.toFixed(
      3
    )}|${p.primaryLengthIn.toFixed(2)}|${p.shoulderLengthIn.toFixed(
      2
    )}|${p.filletRadiusIn.toFixed(3)}|${p.hasGrooves}`;
  }

  function clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      const ch = g.children[0];
      g.remove(ch);
      if (ch instanceof THREE.Mesh) ch.geometry.dispose();
    }
  }

  function rebuildGeometry() {
    clearGroup(shaftRotGroup);
    clearGroup(housingGroup);
    filletRing = null;
    twistStripeMesh = null;

    const d = Math.max(0.25, params.smallDiameterIn);
    const D = Math.max(d * 1.01, params.largeDiameterIn);
    const l1Raw = Math.max(1.0, params.primaryLengthIn);
    const l2Raw = Math.max(0, params.shoulderLengthIn);
    const totalRaw = l1Raw + l2Raw;

    const totalLenNorm = 2.3;
    const halfL = totalLenNorm / 2;
    currentTotalHalfL = halfL;
    const l1Norm = (l1Raw / totalRaw) * totalLenNorm;
    const xStep = -halfL + l1Norm;

    const smallR = Math.min(0.46, Math.max(0.18, 0.2 + d * 0.1));
    currentSmallR = smallR;
    const largeR = Math.min(0.76, Math.max(smallR + 0.02, smallR * (D / d)));
    const rFillet = Math.min(
      Math.min(l1Norm * 0.35, largeR - smallR + 0.06),
      Math.max(0.03, (params.filletRadiusIn / d) * smallR * 1.5)
    );

    // Lathe points around Y axis, later rotated to horizontal X axis
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0, -halfL),
      new THREE.Vector2(smallR, -halfL),
    ];

    if (params.hasGrooves && l1Norm > 0.45) {
      const gx = -halfL + l1Norm * 0.45;
      pts.push(
        new THREE.Vector2(smallR, gx - 0.05),
        new THREE.Vector2(smallR * 0.84, gx - 0.03),
        new THREE.Vector2(smallR * 0.84, gx + 0.03),
        new THREE.Vector2(smallR, gx + 0.05)
      );
    }

    if (l2Raw > 0.05) {
      pts.push(
        new THREE.Vector2(smallR, xStep - rFillet),
        new THREE.Vector2(smallR + (largeR - smallR) * 0.35, xStep - rFillet * 0.35),
        new THREE.Vector2(largeR, xStep),
        new THREE.Vector2(largeR, halfL)
      );
    } else {
      pts.push(new THREE.Vector2(smallR, halfL));
    }
    pts.push(new THREE.Vector2(0, halfL));

    const shaftGeo = new THREE.LatheGeometry(pts, 44);
    shaftGeo.rotateZ(-Math.PI / 2);
    shaftRotGroup.add(new THREE.Mesh(shaftGeo, shaftMat));

    // Alignment stripe along primary journal span so spin & torsion twist are readable
    const stripeGeo = new THREE.BoxGeometry(l1Norm * 0.9, 0.032, 0.045);
    twistStripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    twistStripeMesh.position.set(-halfL + l1Norm * 0.46, smallR + 0.008, 0);
    shaftRotGroup.add(twistStripeMesh);

    // Shoulder fillet highlight ring
    filletRing = new THREE.Mesh(
      new THREE.TorusGeometry(smallR + (largeR - smallR) * 0.25, 0.03, 10, 32),
      filletMat
    );
    filletRing.rotation.y = Math.PI / 2;
    filletRing.position.set(l2Raw > 0.05 ? xStep - rFillet * 0.25 : 0, 0, 0);
    shaftRotGroup.add(filletRing);

    // Outer journal bearing half-sleeve (Cutaway hides this to expose step & fillet)
    const sleeveGeo = new THREE.CylinderGeometry(
      smallR + 0.16,
      smallR + 0.16,
      l1Norm * 0.36,
      32,
      1,
      false,
      Math.PI * 0.5,
      Math.PI
    );
    sleeveGeo.rotateZ(Math.PI / 2);
    const sleeve = new THREE.Mesh(sleeveGeo, housingMat);
    sleeve.position.set(-halfL + l1Norm * 0.22, 0, 0);
    housingGroup.add(sleeve);

    lastGeomSig = geomSignature(params);
  }

  function syncDynamicState() {
    const deflBreach = params.cantileverDeflectionIn > params.allowableDeflectionIn;
    const sev =
      params.stressConcentrationCSC > 2.8 || deflBreach
        ? 'critical'
        : params.stressConcentrationCSC > 2.2
        ? 'warning'
        : 'nominal';
    const colHex = severityToHex(sev);

    filletMat.color.setHex(colHex);
    filletMat.emissive.setHex(sev === 'nominal' ? 0x000000 : colHex);
    filletMat.emissiveIntensity = sev === 'nominal' ? 0 : 0.45;

    // Radial force arrow at overhung section (-X)
    const fScale = Math.min(1.5, Math.max(0.45, 0.45 + params.radialLoadLb / 700));
    radialArrow.material.color.setHex(deflBreach ? 0xdc2626 : 0x3b82f6);
    radialArrow.group.position.set(-currentTotalHalfL * 0.65, currentSmallR + 0.1, 0);
    radialArrow.group.scale.set(1, fScale, 1);

    // Exaggerated slight downward bend flex from radial load & deflection ratio
    const bendRad = Math.min(
      0.08,
      Math.max(0, (params.cantileverDeflectionIn / Math.max(0.001, params.allowableDeflectionIn)) * 0.03)
    );
    shaftRotGroup.rotation.z = bendRad;

    // Subtle visual torsional slant on alignment stripe
    if (twistStripeMesh) {
      twistStripeMesh.rotation.y = Math.min(
        0.22,
        Math.max(0, (params.torsionalShearStressPsi / 15000) * 0.12)
      );
    }
  }

  rebuildGeometry();
  syncDynamicState();

  return {
    group: root,
    updateParams(next: Shaft3DParams) {
      params = { ...next };
      if (geomSignature(params) !== lastGeomSig) {
        rebuildGeometry();
      }
      syncDynamicState();
    },
    updateFrame(dt: number) {
      const omega =
        params.rpm <= 0
          ? 0
          : Math.min(14.0, Math.max(0.35, (params.rpm / 1450) * 3.0));
      shaftRotGroup.rotation.x -= omega * dt;
    },
    setCutaway(cutaway: boolean) {
      housingGroup.visible = !cutaway;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
