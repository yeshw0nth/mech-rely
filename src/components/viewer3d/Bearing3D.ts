import * as THREE from 'three';
import {
  createForceArrow,
  disposeObject3D,
  severityToHex,
  type Parametric3DController,
} from './utils';

export interface Bearing3DParams {
  bearingKind: 'ball' | 'roller';
  boreMm: number;
  odMm: number;
  widthMm: number;
  rpm: number;
  limitingSpeedRpm: number;
  equivalentLoadP_kN: number;
  radialLoadFR_kN?: number;
  axialLoadFA_kN?: number;
  staticLoadRatingC0_kN: number;
  staticSafetyFactorS0: number;
  contaminationEc: number;
}

export function createBearing3D(
  initial: Bearing3DParams
): Parametric3DController<Bearing3DParams> {
  let params = { ...initial };
  const root = new THREE.Group();
  root.rotation.x = 0.1;

  // Reusable matte CAD materials
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.65,
    roughness: 0.36,
  });
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.6,
    roughness: 0.42,
  });
  const elemMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.22,
  });
  const cageMat = new THREE.MeshStandardMaterial({
    color: 0xb59449,
    metalness: 0.55,
    roughness: 0.44,
  });
  const markMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.3,
    roughness: 0.5,
  });
  const contactZoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.25,
    roughness: 0.42,
    transparent: true,
    opacity: 0.78,
  });

  const radialArrow = createForceArrow(0x3b82f6);
  const axialArrow = createForceArrow(0x1d4ed8);
  root.add(radialArrow.group, axialArrow.group);

  const innerGroup = new THREE.Group();
  const cageGroup = new THREE.Group();
  const housingGroup = new THREE.Group();
  root.add(innerGroup, cageGroup, housingGroup);

  let contactArcMesh: THREE.Mesh | null = null;
  let rollingMeshes: THREE.Mesh[] = [];
  let contaminationPoints: THREE.Points | null = null;

  let currentOuterR = 1.2;
  let currentHalfW = 0.28;
  let lastGeomSig = '';

  function geomSignature(p: Bearing3DParams): string {
    return `${p.bearingKind}|${p.boreMm.toFixed(2)}|${p.odMm.toFixed(2)}|${p.widthMm.toFixed(2)}`;
  }

  function clearGroupGeometries(g: THREE.Group) {
    while (g.children.length > 0) {
      const child = g.children[0];
      g.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
        child.geometry.dispose();
      }
    }
  }

  function rebuildGeometry() {
    clearGroupGeometries(innerGroup);
    clearGroupGeometries(cageGroup);
    clearGroupGeometries(housingGroup);
    if (contactArcMesh) {
      root.remove(contactArcMesh);
      contactArcMesh.geometry.dispose();
      contactArcMesh = null;
    }
    if (contaminationPoints) {
      root.remove(contaminationPoints);
      contaminationPoints.geometry.dispose();
      contaminationPoints = null;
    }
    rollingMeshes = [];

    // Normalize OD into [0.95, 1.32] while preserving true d/D and B/D ratios
    const od = Math.max(20, params.odMm);
    const bore = Math.min(od * 0.78, Math.max(8, params.boreMm));
    const width = Math.min(od * 0.65, Math.max(6, params.widthMm));

    const outerR = Math.min(1.32, Math.max(0.95, 0.8 + (od / 200) * 0.45));
    const innerR = Math.max(0.28, (bore / od) * outerR);
    const halfW = Math.max(0.14, ((width / od) * outerR * 2) / 2);
    const pitchR = (innerR + outerR) / 2;
    const radialSpace = outerR - innerR;
    const elementR = Math.min(halfW * 0.76, radialSpace * 0.27);
    const count = Math.max(7, Math.min(16, Math.round((Math.PI * pitchR) / (elementR * 1.45))));

    currentOuterR = outerR;
    currentHalfW = halfW;

    // Inner ring profile
    const innerPts = [
      new THREE.Vector2(innerR, -halfW),
      new THREE.Vector2(pitchR - elementR * 0.72, -halfW),
      new THREE.Vector2(pitchR - elementR * 0.72, -halfW * 0.5),
      new THREE.Vector2(pitchR - elementR * 0.96, 0),
      new THREE.Vector2(pitchR - elementR * 0.72, halfW * 0.5),
      new THREE.Vector2(pitchR - elementR * 0.72, halfW),
      new THREE.Vector2(innerR, halfW),
      new THREE.Vector2(innerR, -halfW),
    ];
    const innerGeo = new THREE.LatheGeometry(innerPts, 48);
    innerGeo.rotateX(Math.PI / 2);
    innerGroup.add(new THREE.Mesh(innerGeo, innerMat));

    const mark = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.06, (pitchR - elementR - innerR) * 0.65), 0.036, 0.02),
      markMat
    );
    mark.position.set((innerR + pitchR - elementR) / 2, 0, halfW + 0.008);
    innerGroup.add(mark);

    // Outer housing ring (Cutaway hides housingGroup)
    const outerPts = [
      new THREE.Vector2(pitchR + elementR * 0.72, -halfW),
      new THREE.Vector2(outerR, -halfW),
      new THREE.Vector2(outerR, halfW),
      new THREE.Vector2(pitchR + elementR * 0.72, halfW),
      new THREE.Vector2(pitchR + elementR * 0.72, halfW * 0.5),
      new THREE.Vector2(pitchR + elementR * 0.96, 0),
      new THREE.Vector2(pitchR + elementR * 0.72, -halfW * 0.5),
      new THREE.Vector2(pitchR + elementR * 0.72, -halfW),
    ];
    const outerGeo = new THREE.LatheGeometry(outerPts, 52);
    outerGeo.rotateX(Math.PI / 2);
    housingGroup.add(new THREE.Mesh(outerGeo, outerMat));

    // Rolling elements + Brass Cage
    const elemGeo =
      params.bearingKind === 'ball'
        ? new THREE.SphereGeometry(elementR, 22, 16)
        : new THREE.CylinderGeometry(elementR * 0.86, elementR * 0.86, halfW * 1.18, 22);
    if (params.bearingKind === 'roller') {
      elemGeo.rotateX(Math.PI / 2);
    }

    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2;
      const m = new THREE.Mesh(elemGeo, elemMat);
      m.position.set(pitchR * Math.cos(th), pitchR * Math.sin(th), 0);
      if (params.bearingKind === 'roller') m.rotation.z = th;
      cageGroup.add(m);
      rollingMeshes.push(m);
    }

    const cageRingGeo = new THREE.TorusGeometry(pitchR, Math.max(0.02, elementR * 0.2), 10, 48);
    const frontCage = new THREE.Mesh(cageRingGeo, cageMat);
    frontCage.position.z = halfW * 0.58;
    const backCage = new THREE.Mesh(cageRingGeo.clone(), cageMat);
    backCage.position.z = -halfW * 0.58;
    cageGroup.add(frontCage, backCage);

    // Loaded bottom contact-zone stress halo (centered at -Y = 3π/2)
    const arcGeo = new THREE.TorusGeometry(
      pitchR - elementR * 0.86,
      Math.max(0.028, elementR * 0.25),
      10,
      28,
      Math.PI * 0.45
    );
    contactArcMesh = new THREE.Mesh(arcGeo, contactZoneMat);
    contactArcMesh.rotation.z = -Math.PI * 0.725;
    root.add(contactArcMesh);

    // Suspended contamination grit particles inside raceway gap
    const pCount = 52;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2 + (i % 5) * 0.17;
      const r = pitchR + (((i * 19) % 100) / 100 - 0.5) * elementR * 1.3;
      const z = (((i * 31) % 100) / 100 - 0.5) * halfW * 1.15;
      pPos[i * 3] = r * Math.cos(a);
      pPos[i * 3 + 1] = r * Math.sin(a);
      pPos[i * 3 + 2] = z;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    contaminationPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0x1e293b,
        size: 0.045,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
      })
    );
    root.add(contaminationPoints);

    lastGeomSig = geomSignature(params);
  }

  function syncDynamicState() {
    const radialKn = params.radialLoadFR_kN ?? params.equivalentLoadP_kN;
    const axialKn = params.axialLoadFA_kN ?? 0;
    const c0 = Math.max(0.01, params.staticLoadRatingC0_kN);
    const loadRatio = params.equivalentLoadP_kN / c0;

    // 1. Loaded contact zone tint by static safety s0 (= C0 / P)
    const s0 = params.staticSafetyFactorS0;
    const loadSev = s0 <= 1.0 || loadRatio > 0.8 ? 'critical' : s0 <= 1.5 || loadRatio > 0.5 ? 'warning' : 'nominal';
    const loadHex = severityToHex(loadSev);
    contactZoneMat.color.setHex(loadHex);
    radialArrow.material.color.setHex(loadHex);

    // Radial force vector pointing down at bearing crown, pressing into bottom contact zone
    const rScale = Math.min(1.6, Math.max(0.55, 0.55 + (radialKn / c0) * 1.1));
    radialArrow.group.position.set(0, currentOuterR + 0.12, 0);
    radialArrow.group.scale.set(1, rScale, 1);

    // 2. Axial load vector along Z onto inner ring
    axialArrow.group.visible = axialKn > 0.01;
    if (axialKn > 0.01) {
      const aScale = Math.min(1.5, Math.max(0.5, 0.5 + (axialKn / c0) * 1.4));
      axialArrow.group.rotation.x = -Math.PI / 2;
      axialArrow.group.position.set(0, 0, currentHalfW + 0.12);
      axialArrow.group.scale.set(1, aScale, 1);
      axialArrow.material.color.setHex(axialKn > radialKn * 0.3 ? 0xd97706 : 0x3b82f6);
    }

    // 3. Thermal glow when speed > 80% of limiting speed
    const speedFrac = params.limitingSpeedRpm > 0 ? params.rpm / params.limitingSpeedRpm : 0;
    if (speedFrac >= 1.0) {
      cageMat.emissive.setHex(0xdc2626);
      cageMat.emissiveIntensity = 0.55;
      innerMat.emissive.setHex(0xdc2626);
      innerMat.emissiveIntensity = 0.25;
    } else if (speedFrac > 0.8) {
      cageMat.emissive.setHex(0xd97706);
      cageMat.emissiveIntensity = 0.45;
      innerMat.emissive.setHex(0xd97706);
      innerMat.emissiveIntensity = 0.18;
    } else {
      cageMat.emissive.setHex(0x000000);
      cageMat.emissiveIntensity = 0;
      innerMat.emissive.setHex(0x000000);
      innerMat.emissiveIntensity = 0;
    }

    // 4. Grit contamination particles when e_C < 0.4
    if (contaminationPoints) {
      contaminationPoints.visible = params.contaminationEc < 0.4;
    }
  }

  rebuildGeometry();
  syncDynamicState();

  return {
    group: root,
    updateParams(next: Bearing3DParams) {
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
          : Math.min(14.0, Math.max(0.35, (params.rpm / 1500) * 3.2));
      innerGroup.rotation.z -= omega * dt;
      cageGroup.rotation.z -= omega * 0.42 * dt;
      for (const m of rollingMeshes) {
        m.rotation.z += omega * 1.15 * dt;
      }
      if (contaminationPoints && contaminationPoints.visible) {
        contaminationPoints.rotation.z -= omega * 0.55 * dt;
      }
    },
    setCutaway(cutaway: boolean) {
      housingGroup.visible = !cutaway;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
