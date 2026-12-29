import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _rotTarget = new THREE.Vector2(0, 0);

export function ObsidianScene({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080c12, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0.35, 6.4);

    // Cold atmospheric architectural studio lighting
    const keyLight = new THREE.DirectionalLight(0xdce5eb, 2.5);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xf1f5f7, 0x080c12, 0.72);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x8bc7d8, 2.0);
    rimLight.position.set(-4, -2, -3);
    scene.add(rimLight);

    // Composite architectural monolith group
    const monolith = new THREE.Group();
    scene.add(monolith);

    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1720,
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });

    const brushedTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0xc5d1da,
      metalness: 0.94,
      roughness: 0.22,
      anisotropy: 0.75,
    });

    const polarSteelMat = new THREE.MeshStandardMaterial({
      color: 0x477f9b,
      metalness: 0.86,
      roughness: 0.36,
    });

    const coreGeo = new THREE.OctahedronGeometry(1.15, 0);
    const core = new THREE.Mesh(coreGeo, obsidianMat);
    core.scale.set(0.92, 1.38, 0.92);
    monolith.add(core);

    const ringOuterGeo = new THREE.TorusGeometry(1.92, 0.02, 20, 96);
    const ringOuter = new THREE.Mesh(ringOuterGeo, brushedTitaniumMat);
    ringOuter.rotation.x = Math.PI * 0.36;
    ringOuter.rotation.y = Math.PI * 0.18;
    monolith.add(ringOuter);

    const ringInnerGeo = new THREE.TorusGeometry(1.52, 0.015, 16, 80);
    const ringInner = new THREE.Mesh(ringInnerGeo, polarSteelMat);
    ringInner.rotation.x = -Math.PI * 0.28;
    ringInner.rotation.z = Math.PI * 0.22;
    monolith.add(ringInner);

    // Subtle brushed titanium spine frame
    const spineGeo = new THREE.CylinderGeometry(0.014, 0.014, 3.6, 12);
    const spine = new THREE.Mesh(spineGeo, brushedTitaniumMat);
    monolith.add(spine);

    // Grounded architectural pedestal ring
    const baseGeo = new THREE.TorusGeometry(0.95, 0.016, 12, 64);
    const baseRing = new THREE.Mesh(baseGeo, brushedTitaniumMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.85;
    monolith.add(baseRing);

    // Atmospheric instanced ice-silver dust motes
    const moteCount = 36;
    const moteGeo = new THREE.OctahedronGeometry(0.02, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xc5d1da,
      emissive: 0x8bc7d8,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.85,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < moteCount; i++) {
      const angle = (i / moteCount) * Math.PI * 2;
      const radius = 2.0 + ((i * 37) % 100) / 85;
      const y = (((i * 53) % 100) / 100 - 0.5) * 3.8;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const s = 0.55 + ((i * 19) % 10) / 14;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.computeBoundingSphere();
    monolith.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      _rotTarget.set(nx * 0.25, ny * 0.16);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function renderFrame() {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(clock.getDelta(), 0.05) || 0.016;

      if (!prefersReduced) {
        core.rotation.y = elapsed * 0.16;
        ringOuter.rotation.z = elapsed * 0.11;
        ringInner.rotation.y = -elapsed * 0.14;
        motes.rotation.y = elapsed * 0.04;
        monolith.rotation.y = THREE.MathUtils.damp(
          monolith.rotation.y,
          _rotTarget.x,
          2.5,
          dt
        );
        monolith.rotation.x = THREE.MathUtils.damp(
          monolith.rotation.x,
          _rotTarget.y,
          2.5,
          dt
        );
      }

      renderer.render(scene, camera);

      if (prefersReduced) return;
      if (isSoftwareGl) {
        afterDraw(renderFrame);
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      ringOuterGeo.dispose();
      ringInnerGeo.dispose();
      spineGeo.dispose();
      baseGeo.dispose();
      moteGeo.dispose();
      obsidianMat.dispose();
      brushedTitaniumMat.dispose();
      polarSteelMat.dispose();
      moteMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
}
