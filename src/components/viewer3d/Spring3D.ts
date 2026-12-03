import * as THREE from 'three';
import {
  disposeObject3D,
  severityToHex,
  type Parametric3DController,
} from './utils';
import type { SpringType } from '../../lib/models/nswc11_springs';

export interface Spring3DParams {
  springType: SpringType;
  wireDiameterIn: number;
  meanCoilDiameterIn: number;
  activeCoilsNa: number;
  deflectionIn: number;
  angularDeflectionRev: number;
  odIn: number;
  idIn: number;
  thicknessIn: number;
  lengthIn: number;
  cycleRateCpm: number;
  peakFactor: number;
}

class HelicalCoilCurve extends THREE.Curve<THREE.Vector3> {
  private readonly radius: number;
  private readonly turns: number;
  private readonly height: number;

  constructor(radius: number, turns: number, height: number) {
    super();
    this.radius = radius;
    this.turns = turns;
    this.height = height;
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const a = 2 * Math.PI * this.turns * t;
    return optionalTarget.set(
      this.radius * Math.cos(a),
      (t - 0.5) * this.height,
      this.radius * Math.sin(a)
    );
  }
}

export function createSpring3D(
  initial: Spring3DParams
): Parametric3DController<Spring3DParams> {
  let params = { ...initial };
  let phase = 0;

  const root = new THREE.Group();
  const coilPivot = new THREE.Group();
  const housingCapsGroup = new THREE.Group();
  root.add(coilPivot, housingCapsGroup);

  const springMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.62,
    roughness: 0.34,
  });
  const innerStressMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.35,
    roughness: 0.42,
    transparent: true,
    opacity: 0.0,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.52,
    roughness: 0.46,
  });

  let topCap: THREE.Mesh | null = null;
  let botCap: THREE.Mesh | null = null;
  let normHeight = 1.8;
  let normCoilR = 0.62;
  let normWireR = 0.07;
  let lastGeomSig = '';

  function geomSignature(p: Spring3DParams): string {
    return `${p.springType}|${p.wireDiameterIn.toFixed(4)}|${p.meanCoilDiameterIn.toFixed(
      4
    )}|${Math.round(p.activeCoilsNa)}|${p.odIn.toFixed(3)}|${p.idIn.toFixed(
      3
    )}|${p.thicknessIn.toFixed(3)}|${p.lengthIn.toFixed(3)}`;
  }

  function clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      const ch = g.children[0];
      g.remove(ch);
      if (ch instanceof THREE.Mesh) ch.geometry.dispose();
    }
  }

  function rebuildGeometry() {
    clearGroup(coilPivot);
    clearGroup(housingCapsGroup);
    topCap = null;
    botCap = null;

    const isFlatBeamOrWasher =
      params.springType === 'belleville-washer' ||
      params.springType === 'curved-washer' ||
      params.springType === 'wave-washer' ||
      params.springType === 'cantilever' ||
      params.springType === 'beam';

    if (params.springType === 'cantilever' || params.springType === 'beam') {
      const lenNorm = Math.min(2.1, Math.max(1.1, params.lengthIn * 0.9));
      const thickNorm = Math.min(0.22, Math.max(0.05, params.thicknessIn * 3.0));
      const leafGeo = new THREE.BoxGeometry(lenNorm, thickNorm, 0.52);
      leafGeo.translate(lenNorm / 2 - 0.85, 0, 0);
      coilPivot.add(new THREE.Mesh(leafGeo, springMat));

      const clampGeo = new THREE.BoxGeometry(0.35, thickNorm * 3.8, 0.72);
      const clamp = new THREE.Mesh(clampGeo, capMat);
      clamp.position.set(-0.92, 0, 0);
      housingCapsGroup.add(clamp);
      normHeight = thickNorm;
    } else if (isFlatBeamOrWasher) {
      const od = Math.max(0.2, params.odIn);
      const id = Math.min(od * 0.85, Math.max(0.05, params.idIn));
      const rOut = 0.85;
      const rIn = (id / od) * rOut;
      const t = Math.max(0.04, Math.min(0.22, (params.thicknessIn / od) * rOut * 1.8));
      const coneH = params.springType === 'belleville-washer' ? 0.22 : 0.12;
      const pts = [
        new THREE.Vector2(rIn, coneH),
        new THREE.Vector2(rOut, 0),
        new THREE.Vector2(rOut, -t),
        new THREE.Vector2(rIn, coneH - t),
        new THREE.Vector2(rIn, coneH),
      ];
      const washerGeo = new THREE.LatheGeometry(pts, 44);
      coilPivot.add(new THREE.Mesh(washerGeo, springMat));

      const seatGeo = new THREE.CylinderGeometry(rOut * 1.15, rOut * 1.15, 0.08, 36);
      botCap = new THREE.Mesh(seatGeo, capMat);
      botCap.position.y = -0.18;
      housingCapsGroup.add(botCap);
      normHeight = coneH + t;
    } else {
      // Helical Compression, Extension, or Torsion Spring
      const dc = Math.max(0.05, params.meanCoilDiameterIn);
      const dw = Math.min(dc * 0.42, Math.max(0.005, params.wireDiameterIn));
      const na = Math.min(28, Math.max(2, Math.round(params.activeCoilsNa)));

      normCoilR = Math.min(0.85, Math.max(0.38, 0.35 + Math.min(1.5, dc) * 0.35));
      normWireR = Math.max(0.024, Math.min(0.15, (dw / dc) * normCoilR * 1.15));
      const pitchFactor = params.springType === 'extension' ? 1.15 : 2.1;
      normHeight = Math.min(2.25, Math.max(0.85, normWireR * 2 * na * pitchFactor));

      const curve = new HelicalCoilCurve(normCoilR, na, normHeight);
      const segs = Math.min(440, Math.max(96, na * 24));
      const coilGeo = new THREE.TubeGeometry(curve, segs, normWireR, 12, false);
      coilPivot.add(new THREE.Mesh(coilGeo, springMat));

      // Inner Wahl curvature stress overlay core
      const stressCurve = new HelicalCoilCurve(
        Math.max(0.1, normCoilR - normWireR * 0.42),
        na,
        normHeight
      );
      const stressGeo = new THREE.TubeGeometry(
        stressCurve,
        Math.min(300, na * 16),
        normWireR * 0.74,
        8,
        false
      );
      coilPivot.add(new THREE.Mesh(stressGeo, innerStressMat));

      if (params.springType === 'extension') {
        // End hooks on extension spring
        const hookGeo = new THREE.TorusGeometry(normCoilR * 0.45, normWireR, 10, 24, Math.PI * 1.35);
        const topHook = new THREE.Mesh(hookGeo, springMat);
        topHook.position.set(0, normHeight * 0.5 + normCoilR * 0.32, 0);
        const botHook = new THREE.Mesh(hookGeo.clone(), springMat);
        botHook.rotation.z = Math.PI;
        botHook.position.set(0, -normHeight * 0.5 - normCoilR * 0.32, 0);
        coilPivot.add(topHook, botHook);
      } else if (params.springType === 'torsion') {
        // Mandrel pin (hidden by Cutaway) + Torsion legs
        const mandrel = new THREE.Mesh(
          new THREE.CylinderGeometry(normCoilR * 0.62, normCoilR * 0.62, normHeight * 1.28, 28),
          capMat
        );
        housingCapsGroup.add(mandrel);

        const legGeo = new THREE.CylinderGeometry(normWireR, normWireR, normCoilR * 1.4, 12);
        const fixedLeg = new THREE.Mesh(legGeo, springMat);
        fixedLeg.rotation.z = Math.PI / 2;
        fixedLeg.position.set(normCoilR * 0.7, -normHeight * 0.5, 0);
        coilPivot.add(fixedLeg);

        const torsionTopLeg = new THREE.Mesh(legGeo.clone(), springMat);
        torsionTopLeg.rotation.z = Math.PI / 2;
        torsionTopLeg.position.set(normCoilR * 0.7, normHeight * 0.5, 0);
        coilPivot.add(torsionTopLeg);
      } else {
        // Compression flat end platens
        const capGeo = new THREE.CylinderGeometry(
          normCoilR + normWireR * 1.65,
          normCoilR + normWireR * 1.65,
          0.08,
          36
        );
        botCap = new THREE.Mesh(capGeo, capMat);
        botCap.position.y = -normHeight * 0.5 - normWireR * 1.15;
        topCap = new THREE.Mesh(capGeo.clone(), capMat);
        topCap.position.y = normHeight * 0.5 + normWireR * 1.15;
        housingCapsGroup.add(botCap, topCap);
      }
    }

    lastGeomSig = geomSignature(params);
  }

  function syncDynamicState() {
    const sev =
      params.peakFactor > 2.5
        ? 'critical'
        : params.peakFactor > 1.5
        ? 'warning'
        : 'nominal';
    const colHex = severityToHex(sev);

    if (sev === 'nominal') {
      springMat.color.setHex(0x64748b);
      innerStressMat.opacity = 0;
    } else {
      springMat.color.setHex(colHex);
      innerStressMat.color.setHex(colHex);
      innerStressMat.opacity = 0.75;
    }
  }

  rebuildGeometry();
  syncDynamicState();

  return {
    group: root,
    updateParams(next: Spring3DParams) {
      params = { ...next };
      if (geomSignature(params) !== lastGeomSig) {
        rebuildGeometry();
      }
      syncDynamicState();
    },
    updateFrame(dt: number) {
      const freq =
        params.cycleRateCpm <= 0
          ? 0
          : Math.min(6.0, Math.max(0.8, (params.cycleRateCpm / 120) * 1.8));
      phase += freq * dt;
      const wave = 0.5 + 0.5 * Math.sin(phase);

      if (params.springType === 'torsion') {
        const twistAmp = Math.min(0.65, Math.max(0.1, params.angularDeflectionRev * 0.45));
        coilPivot.rotation.y = twistAmp * wave;
      } else if (params.springType === 'extension') {
        const stretch = Math.min(0.32, Math.max(0.05, params.deflectionIn * 0.14)) * wave;
        coilPivot.scale.set(1, 1 + stretch, 1);
      } else if (params.springType === 'cantilever' || params.springType === 'beam') {
        const flexAmp = Math.min(0.16, Math.max(0.03, params.deflectionIn * 0.08));
        coilPivot.rotation.z = -flexAmp * wave;
      } else {
        const compress = 1 - Math.min(0.34, Math.max(0.06, params.deflectionIn * 0.14)) * wave;
        coilPivot.scale.set(1, compress, 1);
        if (topCap && botCap) {
          const offset = (normHeight * compress) / 2 + normWireR * 1.15;
          topCap.position.y = offset;
          botCap.position.y = -offset;
        }
      }
    },
    setCutaway(cutaway: boolean) {
      housingCapsGroup.visible = !cutaway;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
