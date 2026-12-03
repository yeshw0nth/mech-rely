import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBearing3D, type Bearing3DParams } from './Bearing3D';
import { createFastener3D, type Fastener3DParams } from './Fastener3D';
import { createGear3D, type Gear3DParams } from './Gear3D';
import { createSeal3D, type Seal3DParams } from './Seal3D';
import { createShaft3D, type Shaft3DParams } from './Shaft3D';
import { createSpring3D, type Spring3DParams } from './Spring3D';
import type { Parametric3DController } from './utils';

export type Viewport3DSpec =
  | { kind: 'bearing'; params: Bearing3DParams; telemetry: string }
  | { kind: 'spring'; params: Spring3DParams; telemetry: string }
  | { kind: 'seal'; params: Seal3DParams; telemetry: string }
  | { kind: 'gear'; params: Gear3DParams; telemetry: string }
  | { kind: 'fastener'; params: Fastener3DParams; telemetry: string }
  | { kind: 'shaft'; params: Shaft3DParams; telemetry: string };

interface Viewport3DProps {
  spec: Viewport3DSpec;
  cutaway: boolean;
  resetSignal: number;
  className?: string;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(2.2, 1.5, 2.8);

export function Viewport3D({
  spec,
  cutaway,
  resetSignal,
  className = 'w-full h-full min-h-[240px]',
}: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controllerRef = useRef<Parametric3DController<any> | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(220, container.clientWidth);
    const height = Math.max(180, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f4f6);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 8.0;
    controls.target.set(0, 0, 0);
    controls.update();
    controlsRef.current = controls;

    // Crisp SolidWorks / Fusion 360 light-studio illumination
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.35);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(4, 6, 5);
    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.85);
    fillLight.position.set(-5, -2, 3);
    const rimLight = new THREE.DirectionalLight(0xf8fafc, 0.65);
    rimLight.position.set(0, 3, -5);
    scene.add(hemi, keyLight, fillLight, rimLight);

    const grid = new THREE.GridHelper(6.5, 14, 0xd1d5db, 0xe5e7eb);
    grid.position.y = -1.42;
    scene.add(grid);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let ctrl: Parametric3DController<any>;
    switch (spec.kind) {
      case 'bearing':
        ctrl = createBearing3D(spec.params);
        break;
      case 'spring':
        ctrl = createSpring3D(spec.params);
        break;
      case 'seal':
        ctrl = createSeal3D(spec.params);
        break;
      case 'gear':
        ctrl = createGear3D(spec.params);
        break;
      case 'fastener':
        ctrl = createFastener3D(spec.params);
        break;
      case 'shaft':
        ctrl = createShaft3D(spec.params);
        break;
    }

    ctrl.setCutaway(cutaway);
    scene.add(ctrl.group);
    controllerRef.current = ctrl;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(160, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      ctrl.updateFrame(dt);
      controls.update();
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controllerRef.current = null;
      controls.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) {
        grid.material.forEach((m) => m.dispose());
      } else {
        grid.material.dispose();
      }
      ctrl.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Rebuild WebGL context only on module domain switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.kind]);

  useEffect(() => {
    controllerRef.current?.updateParams(spec.params);
  }, [spec]);

  useEffect(() => {
    controllerRef.current?.setCutaway(cutaway);
  }, [cutaway]);

  useEffect(() => {
    if (resetSignal > 0 && cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(DEFAULT_CAMERA_POS);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [resetSignal]);

  return (
    <div className={`relative rounded border border-[#D1D5DB] bg-[#F3F4F6] overflow-hidden ${className}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Color Legend Dot Strip */}
      <div className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-2 rounded border border-[#D1D5DB] bg-white px-2 py-0.5 text-[9.5px] font-mono text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
          Nominal
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
          Elevated Stress/Heat
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
          Limit Breach
        </span>
      </div>

      {/* Bottom-Left Live Telemetry HUD */}
      <div className="pointer-events-none absolute bottom-2 left-2 rounded border border-[#D1D5DB] bg-white px-2 py-0.5 text-[10px] font-mono font-medium text-[#0F172A] tabular-nums max-w-[94%] truncate">
        {spec.telemetry}
      </div>
    </div>
  );
}
