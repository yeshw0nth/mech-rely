import * as THREE from 'three';
import type {
  FastenerImpactCategory,
  FastenerLoadType,
  FastenerVibrationMode,
} from '../../lib/models/nswc11_fasteners';
import {
  createForceArrow,
  disposeObject3D,
  severityToHex,
  type Parametric3DController,
} from './utils';

export interface Fastener3DParams {
  majorDiameterIn: number;
  effectiveLengthIn: number;
  threadsPerInch: number;
  loadType: FastenerLoadType;
  impactCategory: FastenerImpactCategory;
  vibrationMode: FastenerVibrationMode;
  proofUtilizationPercent: number;
  operatingTempF: number;
  maxFactor: number;
}

export function createFastener3D(
  initial: Fastener3DParams
): Parametric3DController<Fastener3DParams> {
  let params = { ...initial };
  let vibPhase = 0;

  const root = new THREE.Group();
  const assemblyPivot = new THREE.Group();
  const boltGroup = new THREE.Group();
  const nutGroup = new THREE.Group();
  const backPlatesGroup = new THREE.Group();
  const frontCutawayGroup = new THREE.Group();

  assemblyPivot.add(boltGroup, nutGroup, backPlatesGroup, frontCutawayGroup);
  root.add(assemblyPivot);

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.7,
    roughness: 0.34,
  });
  const nutMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.68,
    roughness: 0.36,
  });
  const threadAccentMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.4,
    roughness: 0.4,
  });
  const plateTopMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.45,
    roughness: 0.48,
  });
  const plateBotMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.45,
    roughness: 0.5,
  });

  const clampArrowTop = createForceArrow(0x3b82f6);
  const clampArrowBot = createForceArrow(0x3b82f6);
  assemblyPivot.add(clampArrowTop.group, clampArrowBot.group);

  let currentBoltTopY = 0.7;
  let currentNutBotY = -0.65;
  let lastGeomSig = '';

  function geomSignature(p: Fastener3DParams): string {
    return `${p.majorDiameterIn.toFixed(3)}|${p.effectiveLengthIn.toFixed(
      2
    )}|${Math.round(p.threadsPerInch)}`;
  }

  function clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      const ch = g.children[0];
      g.remove(ch);
      if (ch instanceof THREE.Mesh) ch.geometry.dispose();
    }
  }

  function rebuildGeometry() {
    clearGroup(boltGroup);
    clearGroup(nutGroup);
    clearGroup(backPlatesGroup);
    clearGroup(frontCutawayGroup);

    const dNorm = Math.min(0.32, Math.max(0.11, 0.11 + params.majorDiameterIn * 0.2));
    const gripNorm = Math.min(1.4, Math.max(0.55, 0.45 + params.effectiveLengthIn * 0.38));
    const headH = dNorm * 0.78;
    const headR = dNorm * 1.65;
    const nutH = dNorm * 0.92;
    const plateH = gripNorm * 0.42;

    currentBoltTopY = gripNorm * 0.5 + headH;
    currentNutBotY = -gripNorm * 0.5 - nutH;

    // Hex Bolt Head + Shank + Thread rings
    const head = new THREE.Mesh(new THREE.CylinderGeometry(headR, headR, headH, 6), boltMat);
    head.position.y = gripNorm * 0.5 + headH * 0.5;
    const shankLen = gripNorm + nutH + 0.24;
    const shank = new THREE.Mesh(
      new THREE.CylinderGeometry(dNorm, dNorm, shankLen, 24),
      boltMat
    );
    shank.position.y = gripNorm * 0.5 - shankLen * 0.5;
    boltGroup.add(head, shank);

    // Washers
    const washerGeo = new THREE.CylinderGeometry(headR * 1.15, headR * 1.15, 0.045, 28);
    const topWasher = new THREE.Mesh(washerGeo, plateBotMat);
    topWasher.position.y = gripNorm * 0.5 + 0.022;
    const botWasher = new THREE.Mesh(washerGeo.clone(), plateBotMat);
    botWasher.position.y = -gripNorm * 0.5 - 0.022;
    boltGroup.add(topWasher, botWasher);

    // Engaged thread highlight rings along lower shank
    const ringCount = Math.min(10, Math.max(4, Math.round(params.threadsPerInch / 3)));
    for (let i = 0; i < ringCount; i++) {
      const ty = -gripNorm * 0.5 + 0.04 - (i / ringCount) * (nutH + 0.14);
      const tRing = new THREE.Mesh(
        new THREE.TorusGeometry(dNorm * 1.03, 0.016, 8, 22),
        threadAccentMat
      );
      tRing.rotation.x = Math.PI / 2;
      tRing.position.y = ty;
      boltGroup.add(tRing);
    }

    // Hex Nut
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(headR, headR, nutH, 6), nutMat);
    nut.position.y = -gripNorm * 0.5 - nutH * 0.5 - 0.04;
    nutGroup.add(nut);

    // Two Clamped Flange Plates split into back half (-Z, always visible) & front cutaway half (+Z)
    const pWidth = 1.65;
    const pHalfDepth = 0.62;
    const topPlateBack = new THREE.Mesh(
      new THREE.BoxGeometry(pWidth, plateH, pHalfDepth),
      plateTopMat
    );
    topPlateBack.position.set(0, plateH * 0.5 + 0.01, -pHalfDepth * 0.5 - 0.01);

    const botPlateBack = new THREE.Mesh(
      new THREE.BoxGeometry(pWidth, plateH, pHalfDepth),
      plateBotMat
    );
    botPlateBack.position.set(0, -plateH * 0.5 - 0.01, -pHalfDepth * 0.5 - 0.01);
    backPlatesGroup.add(topPlateBack, botPlateBack);

    const topPlateFront = new THREE.Mesh(
      new THREE.BoxGeometry(pWidth, plateH, pHalfDepth),
      plateTopMat
    );
    topPlateFront.position.set(0, plateH * 0.5 + 0.01, pHalfDepth * 0.5 + 0.01);

    const botPlateFront = new THREE.Mesh(
      new THREE.BoxGeometry(pWidth, plateH, pHalfDepth),
      plateBotMat
    );
    botPlateFront.position.set(0, -plateH * 0.5 - 0.01, pHalfDepth * 0.5 + 0.01);
    frontCutawayGroup.add(topPlateFront, botPlateFront);

    lastGeomSig = geomSignature(params);
  }

  function syncDynamicState() {
    const isOverTorque = params.proofUtilizationPercent > 95;
    const isUnderTorque = params.proofUtilizationPercent < 30;
    const isThermal = params.operatingTempF > 400;

    const sev =
      isOverTorque || params.operatingTempF >= 600 || params.maxFactor > 3.5
        ? 'critical'
        : isUnderTorque || isThermal || params.maxFactor > 1.8
        ? 'warning'
        : 'nominal';
    const colHex = severityToHex(sev);

    threadAccentMat.color.setHex(colHex);
    threadAccentMat.emissive.setHex(sev === 'nominal' ? 0x000000 : colHex);
    threadAccentMat.emissiveIntensity = sev === 'nominal' ? 0 : 0.45;

    // Clamping force arrows at top & bottom
    const clampScale = Math.min(1.45, Math.max(0.45, params.proofUtilizationPercent / 80));
    clampArrowTop.material.color.setHex(colHex);
    clampArrowTop.group.rotation.z = 0;
    clampArrowTop.group.position.set(0, currentBoltTopY + 0.08, 0);
    clampArrowTop.group.scale.set(1, clampScale, 1);

    clampArrowBot.material.color.setHex(colHex);
    clampArrowBot.group.rotation.z = Math.PI;
    clampArrowBot.group.position.set(0, currentNutBotY - 0.08, 0);
    clampArrowBot.group.scale.set(1, clampScale, 1);
  }

  rebuildGeometry();
  syncDynamicState();

  return {
    group: root,
    updateParams(next: Fastener3DParams) {
      params = { ...next };
      if (geomSignature(params) !== lastGeomSig) {
        rebuildGeometry();
      }
      syncDynamicState();
    },
    updateFrame(dt: number) {
      const highVib =
        params.vibrationMode === 'high' ||
        params.impactCategory === 'heavy' ||
        params.impactCategory === 'very-heavy';
      vibPhase += dt * (highVib ? 34 : 10);

      if (highVib) {
        assemblyPivot.position.x = Math.sin(vibPhase) * 0.018;
        assemblyPivot.position.z = Math.cos(vibPhase * 1.15) * 0.014;
        // Subtle nut back-off oscillation under severe vibration
        nutGroup.rotation.y = Math.sin(vibPhase * 0.06) * 0.16;
      } else {
        assemblyPivot.position.set(0, 0, 0);
        nutGroup.rotation.y = 0;
      }
    },
    setCutaway(cutaway: boolean) {
      frontCutawayGroup.visible = !cutaway;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
