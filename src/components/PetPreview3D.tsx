import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Pause, Rotate3D } from 'lucide-react';
import { createCompatibleRenderer } from '../engine/rendererSetup';
import { PetCompanion } from '../characters/petCompanion';

interface PetPreview3DProps {
  petId: string;
  category?: 'ground' | 'flying';
  heightClass?: string;
}

export const PetPreview3D: React.FC<PetPreview3DProps> = ({
  petId,
  category,
  heightClass = 'h-48',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webGLError, setWebGLError] = useState(false);
  const [moving, setMoving] = useState(false);
  const movingRef = useRef(moving);

  useEffect(() => {
    movingRef.current = moving;
  }, [moving]);

  useEffect(() => {
    setMoving(false);
    movingRef.current = false;
  }, [petId]);

  const isFlying = category === 'flying' || petId.startsWith('pet_fly_');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let petRig: PetCompanion | null = null;
    let spinYaw = 0.42;
    let dragActive = false;
    let lastX = 0;

    try {
      const init = createCompatibleRenderer(container);
      renderer = init.renderer;
      const { canvas } = init;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.touchAction = 'none';

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(isFlying ? '#E6F5FE' : '#FFF6EA');

      const width = container.clientWidth || 260;
      const height = container.clientHeight || 192;
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);

      if (petId === 'pet_duck_family') {
        camera.position.set(0, 0.94, 2.38);
        camera.lookAt(0, 0.25, -0.32);
      } else if (isFlying) {
        camera.position.set(0, 0.9, 1.92);
        camera.lookAt(0, 0.56, 0);
      } else if (petId === 'pet_banana_monkey') {
        camera.position.set(0, 0.84, 1.96);
        camera.lookAt(0, 0.36, 0);
      } else {
        camera.position.set(0, 0.72, 1.62);
        camera.lookAt(0, 0.24, 0);
      }

      const amb = new THREE.AmbientLight('#FFFDF7', 0.68);
      const hemi = new THREE.HemisphereLight('#FFFDF7', '#B8D4E8', 0.92);
      const dir = new THREE.DirectionalLight('#FFF5E0', 1.15);
      dir.position.set(2.4, 4.4, 3.0);
      scene.add(amb, hemi, dir);

      const padRadius = petId === 'pet_duck_family' ? 0.96 : 0.48;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(padRadius, padRadius + 0.04, 0.055, 32),
        new THREE.MeshBasicMaterial({
          color: isFlying ? '#BAE6FD' : '#FDE3C2',
        }),
      );
      pad.position.set(0, -0.028, petId === 'pet_duck_family' ? -0.32 : 0);
      scene.add(pad);

      petRig = new PetCompanion(petId);
      scene.add(petRig.root);

      const onPointerDown = (e: PointerEvent) => {
        dragActive = true;
        lastX = e.clientX;
        canvas.setPointerCapture?.(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!dragActive) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        spinYaw += dx * 0.015;
      };
      const onPointerUp = (e: PointerEvent) => {
        dragActive = false;
        canvas.releasePointerCapture?.(e.pointerId);
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);

      const handleResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || 260;
        const h = container.clientHeight || 192;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      window.addEventListener('resize', handleResize);

      let prevTime = performance.now();
      let elapsed = 0;

      const tick = () => {
        if (disposed || !renderer) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        elapsed += dt;

        if (!dragActive) {
          spinYaw += dt * 0.55;
        }

        if (petRig) {
          petRig.root.rotation.y = spinYaw;
          petRig.updatePreview(dt, elapsed, movingRef.current);
        }

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(tick);
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        petRig?.dispose();
        pad.geometry.dispose();
        (pad.material as THREE.Material).dispose();
        if (renderer) {
          const gl = renderer.getContext();
          renderer.dispose();
          try {
            gl.getExtension('WEBGL_lose_context')?.loseContext();
          } catch {
            // ignore
          }
        }
        if (canvas.parentElement === container) {
          container.removeChild(canvas);
        }
      };
    } catch {
      setWebGLError(true);
    }
  }, [petId, isFlying]);

  if (webGLError) {
    return (
      <div
        className={`flex ${heightClass} w-full items-center justify-center rounded-2xl border border-[#E6D5BE] bg-[#FFF8EE] text-xs font-bold text-[#7C5A3B]`}
      >
        Xem trước 3D không khả dụng trên thiết bị này
      </div>
    );
  }

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden rounded-2xl border-2 ${
        isFlying ? 'border-[#BAE6FD] bg-[#E6F5FE]' : 'border-[#E6D4BC] bg-[#FFF6EA]'
      }`}
    >
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      <button
        type="button"
        onClick={() => setMoving((m) => !m)}
        className={`absolute bottom-2 left-2 flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[10px] font-extrabold shadow-xs active:scale-95 ${
          moving
            ? 'border-[#0284C7] bg-[#0EA5E9] text-white'
            : 'border-[#DFD2BD] bg-[#FFFDF7] text-[#3D3127]'
        }`}
      >
        {moving ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
        <span>{moving ? (isFlying ? 'Đang bay' : 'Đang đi') : 'Đứng yên'}</span>
      </button>

      <div className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-lg bg-[#2D2620]/75 px-2 py-1 text-[10px] font-bold text-white">
        <Rotate3D className="h-3 w-3" />
        <span>Kéo xoay 360°</span>
      </div>
    </div>
  );
};
