import * as THREE from 'three';
import type { GearModelKind } from '../../lib/models/nswc11_gears';
import {
  disposeObject3D,
  severityToHex,
  type Parametric3DController,
} from './utils';

export interface Gear3DParams {
  modelKind: GearModelKind;
  teethPinion: number;
  teethGear: number;
  faceWidthScale: number;
  operatingSpeedRpm: number;
  designSpeedRpm: number;
  operatingLoadLbs: number;
  designLoadLbs: number;
  misalignmentDeg: number;
  maxFactor: number;
}

/**
 * Procedural spur gear geometry adapted from mechanisms.wiki (MIT) spurGear outline.
 */
function buildProceduralSpurGeometry(
  teeth: number,
  moduleSize: number,
  width: number,
  boreR: number
): THREE.ExtrudeGeometry {
  const rp = (teeth * moduleSize) / 2;
  const ra = rp + moduleSize * 0.92;
  const rf = Math.max(boreR + 0.04, rp - 1.15 * moduleSize);
  const st = (2 * Math.PI) / teeth;

  const shape = new THREE.Shape();
  const pt = (r: number, ang: number, first = false) => {
    const x = r * Math.cos(ang);
    const y = r * Math.sin(ang);
    if (first) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  };

  for (let i = 0; i < teeth; i++) {
    const a = i * st;
    pt(rf, a - 0.27 * st, i === 0);
    pt(ra, a - 0.11 * st);
    pt(ra, a + 0.11 * st);
    pt(rf, a + 0.27 * st);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -width / 2);
  return geo;
}

export function createGear3D(
  initial: Gear3DParams
): Parametric3DController<Gear3DParams> {
  let params = { ...initial };
  const root = new THREE.Group();

  const gear1Group = new THREE.Group();
  const gear2Group = new THREE.Group();
  const housingCoverGroup = new THREE.Group();
  root.add(gear1Group, gear2Group, housingCoverGroup);

  const steelPinionMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.68,
    roughness: 0.32,
  });
  const steelGearMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.64,
    roughness: 0.38,
  });
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.4,
    roughness: 0.5,
    transparent: true,
    opacity: 0.55,
  });
  const meshZoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.25,
    roughness: 0.4,
    transparent: true,
    opacity: 0.85,
  });

  let meshZoneHalo: THREE.Mesh | null = null;
  let lastGeomSig = '';

  function geomSignature(p: Gear3DParams): string {
    return `${p.modelKind}|${p.teethPinion}|${p.teethGear}|${p.faceWidthScale.toFixed(2)}`;
  }

  function clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      const ch = g.children[0];
      g.remove(ch);
      if (ch instanceof THREE.Mesh) ch.geometry.dispose();
    }
  }

  function rebuildGeometry() {
    clearGroup(gear1Group);
    clearGroup(gear2Group);
    clearGroup(housingCoverGroup);
    if (meshZoneHalo) {
      root.remove(meshZoneHalo);
      meshZoneHalo.geometry.dispose();
      meshZoneHalo = null;
    }

    const z1 = Math.max(10, Math.round(params.teethPinion));
    const z2 = Math.max(12, Math.round(params.teethGear));
    const width = Math.min(0.65, Math.max(0.24, 0.34 * params.faceWidthScale));

    if (params.modelKind === 'spline') {
      // Spline coupling: internal splined hub + external splined shaft
      const hubGeo = buildProceduralSpurGeometry(16, 0.085, width * 1.4, 0.32);
      const innerSplineGeo = buildProceduralSpurGeometry(16, 0.06, width * 2.2, 0.14);
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.82, 0.82, width * 1.5, 32),
        coverMat
      );
      sleeve.rotation.x = Math.PI / 2;

      gear1Group.add(new THREE.Mesh(innerSplineGeo, steelPinionMat));
      gear1Group.position.set(0, 0, 0);
      gear2Group.add(new THREE.Mesh(hubGeo, steelGearMat));
      gear2Group.position.set(0, 0, 0);
      housingCoverGroup.add(sleeve);

      meshZoneHalo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.036, 12, 32), meshZoneMat);
      meshZoneHalo.position.set(0, 0, width * 0.72);
      root.add(meshZoneHalo);
    } else {
      // Auto-scale module so total dual-gear assembly fits comfortably in [-1.5, 1.5]
      const mod = 1.9 / (z1 + z2);
      const rp1 = (z1 * mod) / 2;
      const rp2 = (z2 * mod) / 2;
      const centerDist = rp1 + rp2;

      const geo1 = buildProceduralSpurGeometry(z1, mod, width, Math.max(0.08, rp1 * 0.3));
      const geo2 = buildProceduralSpurGeometry(z2, mod, width, Math.max(0.1, rp2 * 0.28));

      const shaft1 = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.max(0.075, rp1 * 0.29), Math.max(0.075, rp1 * 0.29), width * 1.9, 20),
        steelPinionMat
      );
      shaft1.rotation.x = Math.PI / 2;
      gear1Group.add(new THREE.Mesh(geo1, steelPinionMat), shaft1);

      const shaft2 = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.max(0.095, rp2 * 0.27), Math.max(0.095, rp2 * 0.27), width * 1.9, 20),
        steelGearMat
      );
      shaft2.rotation.x = Math.PI / 2;
      gear2Group.add(new THREE.Mesh(geo2, steelGearMat), shaft2);

      // Center pinion and driven gear symmetrically around origin at exact pitch distance
      const midOffset = (rp2 - rp1) / 2;
      gear1Group.position.set(-rp1 - midOffset, 0, 0);
      gear2Group.position.set(rp2 - midOffset, 0, 0);
      // Align tooth-into-space phase on initial mesh (when teeth2 is even/odd)
      gear2Group.rotation.z = Math.PI / z2;

      // Translucent front housing shield (toggled off with Cutaway)
      const guard = new THREE.Mesh(
        new THREE.BoxGeometry(centerDist * 1.42, Math.max(rp1, rp2) * 2.25, 0.05),
        coverMat
      );
      guard.position.set(-midOffset, 0, width * 0.65);
      housingCoverGroup.add(guard);

      // Meshing contact zone highlight sphere/ring at exact pitch point (-midOffset, 0, 0)
      meshZoneHalo = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(0.09, mod * 2.2), 18, 14),
        meshZoneMat
      );
      meshZoneHalo.scale.set(0.75, 1.4, 1.6);
      meshZoneHalo.position.set(-midOffset, 0, 0);
      root.add(meshZoneHalo);
    }

    lastGeomSig = geomSignature(params);
  }

  function syncDynamicState() {
    const loadRatio =
      params.designLoadLbs > 0 ? params.operatingLoadLbs / params.designLoadLbs : 0;
    const sev =
      params.maxFactor > 2.5 || loadRatio > 1.0
        ? 'critical'
        : params.maxFactor > 1.5 || loadRatio > 0.75
        ? 'warning'
        : 'nominal';
    const colHex = severityToHex(sev);

    meshZoneMat.color.setHex(colHex);
    meshZoneMat.emissive.setHex(sev === 'nominal' ? 0x000000 : colHex);
    meshZoneMat.emissiveIntensity = sev === 'nominal' ? 0 : 0.45;

    // Tilt Gear 2 or spline hub slightly by misalignment A_E
    const tiltRad = Math.min(0.18, Math.max(0, (params.misalignmentDeg * Math.PI) / 180 * 2.5));
    gear2Group.rotation.y = tiltRad;
  }

  rebuildGeometry();
  syncDynamicState();

  return {
    group: root,
    updateParams(next: Gear3DParams) {
      params = { ...next };
      if (geomSignature(params) !== lastGeomSig) {
        rebuildGeometry();
      }
      syncDynamicState();
    },
    updateFrame(dt: number) {
      const omega1 =
        params.operatingSpeedRpm <= 0
          ? 0
          : Math.min(10.0, Math.max(0.3, (params.operatingSpeedRpm / 1450) * 2.4));
      if (params.modelKind === 'spline') {
        gear1Group.rotation.z -= omega1 * dt;
        gear2Group.rotation.z -= omega1 * dt;
      } else {
        const z1 = Math.max(10, Math.round(params.teethPinion));
        const z2 = Math.max(12, Math.round(params.teethGear));
        const omega2 = -(omega1 * z1) / z2;
        gear1Group.rotation.z += omega1 * dt;
        gear2Group.rotation.z += omega2 * dt;
      }
    },
    setCutaway(cutaway: boolean) {
      housingCoverGroup.visible = !cutaway;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
