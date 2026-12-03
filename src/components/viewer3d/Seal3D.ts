import * as THREE from 'three';
import type { SealCategory } from '../../lib/models/nswc11_seals';
import {
  createForceArrow,
  disposeObject3D,
  severityToHex,
  type Parametric3DController,
} from './utils';

export interface Seal3DParams {
  sealCategory: SealCategory;
  sealInnerDiameterIn: number;
  gasketLengthIn: number;
  gasketWidthIn: number;
  pressureDiffPsi: number;
  rotationalSpeedRpm: number;
  operatingTempF: number;
  ratedTempF: number;
  operatingPvPsiFpm: number;
  pvLimitPsiFpm?: number;
  failureRatePerMillionHours: number;
}

export function createSeal3D(
  initial: Seal3DParams
): Parametric3DController<Seal3DParams> {
  let params = { ...initial };
  let dropPhase = 0;

  const root = new THREE.Group();
  const shaftGroup = new THREE.Group();
  const housingGroup = new THREE.Group();
  const sealGroup = new THREE.Group();
  root.add(shaftGroup, housingGroup, sealGroup);

  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.72,
    roughness: 0.28,
  });
  const markMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.3,
    roughness: 0.5,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.55,
    roughness: 0.45,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.15,
    roughness: 0.65,
  });
  const interfaceMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.25,
    roughness: 0.4,
    transparent: true,
    opacity: 0.8,
  });
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    metalness: 0.1,
    roughness: 0.25,
    transparent: true,
    opacity: 0.78,
  });

  const pressureArrowTop = createForceArrow(0x3b82f6);
  const pressureArrowBot = createForceArrow(0x3b82f6);
  root.add(pressureArrowTop.group, pressureArrowBot.group);

  const droplets: THREE.Mesh[] = [];
  const dropletGroup = new THREE.Group();
  root.add(dropletGroup);

  let currentRadius = 0.45;
  let lastGeomSig = '';

  function geomSignature(p: Seal3DParams): string {
    return `${p.sealCategory}|${p.sealInnerDiameterIn.toFixed(3)}|${p.gasketLengthIn.toFixed(
      2
    )}|${p.gasketWidthIn.toFixed(2)}`;
  }

  function clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      const ch = g.children[0];
      g.remove(ch);
      if (ch instanceof THREE.Mesh) ch.geometry.dispose();
    }
  }

  function rebuildGeometry() {
    clearGroup(shaftGroup);
    clearGroup(housingGroup);
    clearGroup(sealGroup);
    clearGroup(dropletGroup);
    droplets.length = 0;

    if (params.sealCategory === 'static-gasket') {
      const wNorm = Math.min(1.8, Math.max(0.7, params.gasketLengthIn * 0.22));
      const dNorm = Math.min(1.4, Math.max(0.6, params.gasketWidthIn * 1.1));
      currentRadius = dNorm * 0.5;

      const lowerFlange = new THREE.Mesh(new THREE.BoxGeometry(wNorm, 0.26, dNorm), shaftMat);
      lowerFlange.position.y = -0.22;
      shaftGroup.add(lowerFlange);

      const upperFlange = new THREE.Mesh(new THREE.BoxGeometry(wNorm, 0.26, dNorm), housingMat);
      upperFlange.position.y = 0.22;
      housingGroup.add(upperFlange);

      const gasket = new THREE.Mesh(
        new THREE.BoxGeometry(wNorm * 0.94, 0.14, dNorm * 0.94),
        sealMat
      );
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(wNorm * 0.96, 0.05, dNorm * 0.96),
        interfaceMat
      );
      rim.position.y = 0.05;
      sealGroup.add(gasket, rim);
    } else {
      const dIn = Math.min(4.0, Math.max(0.4, params.sealInnerDiameterIn));
      const shaftR = Math.min(0.62, Math.max(0.24, 0.2 + dIn * 0.14));
      currentRadius = shaftR;

      // Horizontal shaft aligned on X axis
      const shaftGeo = new THREE.CylinderGeometry(shaftR, shaftR, 2.2, 36);
      shaftGeo.rotateZ(Math.PI / 2);
      shaftGroup.add(new THREE.Mesh(shaftGeo, shaftMat));

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.04, 0.05), markMat);
      stripe.position.set(0, shaftR + 0.004, 0);
      shaftGroup.add(stripe);

      // Stationary outer housing sleeve (hidden cleanly by Cutaway toggle)
      const hOuterR = shaftR + 0.44;
      const hInnerR = shaftR + 0.16;
      const hPts = [
        new THREE.Vector2(hInnerR, -0.58),
        new THREE.Vector2(hOuterR, -0.58),
        new THREE.Vector2(hOuterR, 0.58),
        new THREE.Vector2(hInnerR, 0.58),
        new THREE.Vector2(hInnerR, -0.58),
      ];
      const hGeo = new THREE.LatheGeometry(hPts, 42);
      hGeo.rotateZ(Math.PI / 2);
      housingGroup.add(new THREE.Mesh(hGeo, housingMat));

      if (params.sealCategory === 'mechanical') {
        // Mechanical face seal: stationary mating ring + rotating primary ring + interface glow
        const matingGeo = new THREE.CylinderGeometry(shaftR + 0.24, shaftR + 0.24, 0.16, 36);
        matingGeo.rotateZ(Math.PI / 2);
        const matingMesh = new THREE.Mesh(matingGeo, sealMat);
        matingMesh.position.x = -0.1;

        const primaryGeo = new THREE.CylinderGeometry(shaftR + 0.22, shaftR + 0.22, 0.14, 36);
        primaryGeo.rotateZ(Math.PI / 2);
        const primaryMesh = new THREE.Mesh(primaryGeo, shaftMat);
        primaryMesh.position.x = 0.08;

        const faceGlow = new THREE.Mesh(
          new THREE.TorusGeometry(shaftR + 0.12, 0.032, 12, 36),
          interfaceMat
        );
        faceGlow.rotation.y = Math.PI / 2;
        sealGroup.add(matingMesh, primaryMesh, faceGlow);
      } else {
        // Elastomeric O-ring / Dynamic lip seal
        const oRing = new THREE.Mesh(
          new THREE.TorusGeometry(shaftR + 0.08, 0.11, 18, 42),
          sealMat
        );
        oRing.rotation.y = Math.PI / 2;

        const lipGlow = new THREE.Mesh(
          new THREE.TorusGeometry(shaftR + 0.015, 0.025, 10, 36),
          interfaceMat
        );
        lipGlow.rotation.y = Math.PI / 2;
        sealGroup.add(oRing, lipGlow);
      }
    }

    // Create subtle leakage droplets positioned just downstream (+X side)
    const dropGeo = new THREE.SphereGeometry(0.038, 12, 10);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.position.set(0.15 + i * 0.16, -currentRadius - 0.06, ((i % 3) - 1) * 0.14);
      dropletGroup.add(m);
      droplets.push(m);
    }

    lastGeomSig = geomSignature(params);
  }

  function syncDynamicState() {
    const pvRatio =
      params.pvLimitPsiFpm && params.pvLimitPsiFpm > 0
        ? params.operatingPvPsiFpm / params.pvLimitPsiFpm
        : 0;
    const tempRatio = params.ratedTempF > 0 ? params.operatingTempF / params.ratedTempF : 0;

    const sev =
      tempRatio > 1.0 || pvRatio > 1.0
        ? 'critical'
        : tempRatio > 0.85 || pvRatio > 0.7 || params.failureRatePerMillionHours > 1.0
        ? 'warning'
        : 'nominal';
    const colHex = severityToHex(sev);

    interfaceMat.color.setHex(colHex);
    interfaceMat.emissive.setHex(sev === 'nominal' ? 0x000000 : colHex);
    interfaceMat.emissiveIntensity = sev === 'nominal' ? 0 : 0.45;

    // Pressure arrows pointing upstream -> downstream (+X direction)
    const pScale = Math.min(1.55, Math.max(0.5, 0.45 + params.pressureDiffPsi / 1800));
    const pColor = params.pressureDiffPsi > 2500 ? 0xd97706 : 0x3b82f6;
    [pressureArrowTop, pressureArrowBot].forEach((arr, idx) => {
      arr.material.color.setHex(pColor);
      arr.group.rotation.z = -Math.PI / 2;
      arr.group.position.set(
        -1.08,
        idx === 0 ? currentRadius + 0.16 : -currentRadius - 0.16,
        0
      );
      arr.group.scale.set(1, pScale, 1);
    });

    // Show leak droplets if failure rate > 1.0 /10^6 hr or PV/temp exceeded
    dropletGroup.visible =
      params.failureRatePerMillionHours > 1.0 || tempRatio > 1.0 || pvRatio > 1.0;
  }

  rebuildGeometry();
  syncDynamicState();

  return {
    group: root,
    updateParams(next: Seal3DParams) {
      params = { ...next };
      if (geomSignature(params) !== lastGeomSig) {
        rebuildGeometry();
      }
      syncDynamicState();
    },
    updateFrame(dt: number) {
      if (params.sealCategory === 'dynamic' || params.sealCategory === 'mechanical') {
        const omega =
          params.rotationalSpeedRpm <= 0
            ? 0
            : Math.min(14.0, Math.max(0.4, (params.rotationalSpeedRpm / 1500) * 3.0));
        shaftGroup.rotation.x -= omega * dt;
      }
      if (dropletGroup.visible) {
        dropPhase += dt * 1.4;
        droplets.forEach((d, idx) => {
          const prog = (dropPhase + idx * 0.22) % 1;
          d.position.x = 0.08 + prog * 0.95;
          d.position.y = -currentRadius - 0.02 - prog * prog * 0.28;
        });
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
