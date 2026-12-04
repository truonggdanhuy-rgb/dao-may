import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createCompatibleRenderer } from '../../engine/rendererSetup';
import { CritterCharacterRig } from '../../characters/characterRig';
import { CharacterSpecies, MountOption, OutfitConfig } from '../../types/character';
import { CreatureStageIndex } from './creatureCatalog';
import {
  animateCreatureModel,
  buildCreatureStageMesh,
  CreatureModelHandle,
} from './creatureModels';

interface CreaturePreview3DProps {
  creatureId: string;
  stage: CreatureStageIndex;
  species: CharacterSpecies;
  outfit: OutfitConfig;
  mountId: MountOption;
}

export const CreaturePreview3D: React.FC<CreaturePreview3DProps> = ({
  creatureId,
  stage,
  species,
  outfit,
  mountId,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webGLError, setWebGLError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let rig: CritterCharacterRig | null = null;
    let modelHandle: CreatureModelHandle | null = null;
    let spinYaw = stage === 3 ? 0.58 : 0.35;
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
      scene.background = new THREE.Color(
        stage === 3 ? '#DFF6F4' : stage === 2 ? '#FFF0EE' : '#FFF6EB',
      );

      const width = container.clientWidth || 260;
      const height = container.clientHeight || 190;
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);

      if (stage === 3) {
        camera.position.set(0, 3.85, 10.6);
        camera.lookAt(0, 2.02, 0);
      } else if (stage === 2) {
        camera.position.set(0, 0.85, 2.05);
        camera.lookAt(0, 0.38, 0);
      } else if (stage === 1) {
        camera.position.set(0, 0.72, 1.75);
        camera.lookAt(0, 0.32, 0);
      } else {
        camera.position.set(0, 0.68, 1.65);
        camera.lookAt(0, 0.28, 0);
      }

      const amb = new THREE.AmbientLight('#FFFDF7', 0.65);
      const hemi = new THREE.HemisphereLight('#FFFDF7', '#B8D4E8', 0.9);
      const dir = new THREE.DirectionalLight('#FFF6E3', 1.1);
      dir.position.set(2.5, 4.5, 3.2);
      scene.add(amb, hemi, dir);

      // Soft warm ground pedestal disc
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(stage === 3 ? 3.15 : 0.48, stage === 3 ? 3.25 : 0.52, 0.065, 32),
        new THREE.MeshBasicMaterial({
          color: stage === 3 ? '#B2EAE3' : '#FDE3C2',
        }),
      );
      pad.position.y = -0.03;
      scene.add(pad);

      if (stage === 3) {
        rig = new CritterCharacterRig(species, {
          ...outfit,
          mount: mountId,
        });
        scene.add(rig.root);
      } else {
        modelHandle = buildCreatureStageMesh(creatureId, stage);
        scene.add(modelHandle.root);
      }

      const onPointerDown = (e: PointerEvent) => {
        dragActive = true;
        lastX = e.clientX;
        canvas.setPointerCapture?.(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!dragActive) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        spinYaw += dx * 0.014;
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
        const h = container.clientHeight || 190;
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
          spinYaw += dt * 0.48;
        }

        if (rig) {
          rig.root.rotation.y = spinYaw;
          rig.update(
            deltaClamp(dt),
            elapsed,
            0.55,
            0,
            0.85,
            true,
            false,
            0,
            false,
            false,
            null,
            false,
            Math.sin(elapsed * 1.1) * 0.07,
          );
        } else if (modelHandle) {
          modelHandle.root.rotation.y = spinYaw;
          animateCreatureModel(
            modelHandle,
            stage === 0 ? 'idle' : 'walk',
            elapsed,
            dt,
            0.35,
            0,
            false,
          );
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
        rig?.dispose();
        if (modelHandle) {
          modelHandle.root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = obj as THREE.Mesh;
              m.geometry?.dispose();
              if (Array.isArray(m.material)) {
                m.material.forEach((mt) => mt.dispose());
              } else {
                m.material?.dispose();
              }
            }
          });
        }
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
  }, [creatureId, stage, species, outfit, mountId]);

  if (webGLError) {
    return (
      <div className="flex h-44 w-full items-center justify-center rounded-2xl border border-[#E6D5BE] bg-[#FFF8EE] text-xs font-bold text-[#7C5A3B]">
        Đang xem trước sinh vật (3D không khả dụng)
      </div>
    );
  }

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-2xl border-2 border-[#E6D4BC] bg-[#FFF6EB]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute right-2 bottom-1.5 rounded-md bg-[#2D2620]/70 px-2 py-0.5 text-[10px] font-bold text-white">
        Kéo để xoay 360°
      </div>
    </div>
  );
};

function deltaClamp(dt: number) {
  return Math.max(0.001, Math.min(0.05, dt));
}
