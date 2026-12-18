import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { VariantId } from '../utils/toolsCatalog';
import { getTranslations, type AppLanguage } from '../utils/i18n';

interface IntroSplashProps {
  platformName: string;
  toolCount: number;
  variant: VariantId;
  lang?: AppLanguage;
  onComplete: () => void;
}

const INTRO_DURATION_MS = 2100;
const EXIT_WARP_MS = 450;

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.24, 'rgba(255, 224, 155, 0.94)');
    grad.addColorStop(0.54, 'rgba(249, 115, 22, 0.45)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const ACCRETION_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ACCRETION_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uBlast;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float ang = atan(p.y, p.x);

    float ringInner = max(0.08, 0.24 - uBlast * 0.12);
    float ringOuter = 0.96;
    float mask = smoothstep(ringInner, ringInner + 0.09, r) * smoothstep(ringOuter, ringOuter - 0.24, r);
    if (mask <= 0.004) discard;

    float swirl = ang + (3.6 / max(r, 0.15)) - uTime * (4.2 + uBlast * 5.0);
    float n1 = noise(vec2(cos(swirl) * 4.4 + r * 6.5, sin(swirl) * 4.4 - uTime * 1.1));
    float n2 = noise(vec2(r * 17.0 - uTime * 2.8, swirl * 2.5));
    float plasma = clamp(n1 * 0.65 + n2 * 0.45, 0.0, 1.0);

    vec3 deepEmber = vec3(0.45, 0.08, 0.01);
    vec3 moltenOrange = vec3(0.98, 0.44, 0.05);
    vec3 solarCore = vec3(1.0, 0.92, 0.64);

    vec3 col = mix(deepEmber, moltenOrange, smoothstep(0.16, 0.68, plasma));
    col = mix(col, solarCore, smoothstep(0.65, 1.0, plasma) + smoothstep(ringInner + 0.1, ringInner, r) * 0.72);
    col += solarCore * uBlast * 1.35;

    float fade = (1.0 - smoothstep(0.55, 1.0, uBlast) * 0.65);
    gl_FragColor = vec4(col, mask * (0.68 + plasma * 0.32) * fade);
  }
`;

export const IntroSplash: React.FC<IntroSplashProps> = ({
  platformName,
  toolCount,
  variant,
  lang = 'en',
  onComplete,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const exitingRef = useRef(false);
  const exitStartRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [exiting, setExiting] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);

  const triggerExit = () => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    exitStartRef.current = performance.now();
    setExiting(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, EXIT_WARP_MS);
  };

  const autoTimerRef = useRef<number | null>(null);
  const shakeStartRef = useRef<number | null>(null);
  const shakeEndRef = useRef<number | null>(null);

  const scheduleAutoExit = () => {
    if (autoTimerRef.current !== null || exitingRef.current) return;
    setSceneReady(true);
    shakeStartRef.current = window.setTimeout(() => setShaking(true), 840);
    shakeEndRef.current = window.setTimeout(() => setShaking(false), 1460);
    autoTimerRef.current = window.setTimeout(() => {
      triggerExit();
    }, INTRO_DURATION_MS);
  };

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onCompleteRef.current();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (autoTimerRef.current !== null) window.clearTimeout(autoTimerRef.current);
      if (shakeStartRef.current !== null) window.clearTimeout(shakeStartRef.current);
      if (shakeEndRef.current !== null) window.clearTimeout(shakeEndRef.current);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param) || '');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      scheduleAutoExit();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    const width = Math.max(window.innerWidth, 320);
    const height = Math.max(window.innerHeight, 320);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030305);
    scene.fog = new THREE.FogExp2(0x030305, 0.028);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 140);
    camera.position.set(0, 1.15, 9.2);

    const blackHoleGroup = new THREE.Group();
    scene.add(blackHoleGroup);

    // 1. Pitch-black Event Horizon Sphere
    const horizonGeo = new THREE.SphereGeometry(1.12, 48, 36);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    blackHoleGroup.add(horizonMesh);

    // 2. Photon Lensing Rim + Crisp White Relativistic Halo
    const photonGeo = new THREE.TorusGeometry(1.18, 0.045, 24, 120);
    const photonMat = new THREE.MeshBasicMaterial({
      color: 0xffa726,
      transparent: true,
      opacity: 0.96,
    });
    const photonMesh = new THREE.Mesh(photonGeo, photonMat);
    blackHoleGroup.add(photonMesh);

    const whiteHaloGeo = new THREE.TorusGeometry(1.14, 0.025, 20, 120);
    const whiteHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const whiteHaloMesh = new THREE.Mesh(whiteHaloGeo, whiteHaloMat);
    blackHoleGroup.add(whiteHaloMesh);

    // 2b. Relativistic White Polar Jets (blazing bright on detonation)
    const jetGeo = new THREE.CylinderGeometry(0.02, 0.34, 6.2, 20, 1, true);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const northJet = new THREE.Mesh(jetGeo, jetMat);
    northJet.position.y = 3.2;
    northJet.rotation.x = Math.PI;
    blackHoleGroup.add(northJet);
    const southJet = new THREE.Mesh(jetGeo, jetMat);
    southJet.position.y = -3.2;
    blackHoleGroup.add(southJet);

    // 3. Swirling Molten Orange Accretion Disk
    const diskGeo = new THREE.PlaneGeometry(8.2, 8.2, 1, 1);
    const diskMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBlast: { value: 0 },
      },
      vertexShader: ACCRETION_VERT,
      fragmentShader: ACCRETION_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const diskMesh = new THREE.Mesh(diskGeo, diskMat);
    diskMesh.rotation.x = -Math.PI / 2 + 0.24;
    blackHoleGroup.add(diskMesh);

    const lensMesh = new THREE.Mesh(diskGeo, diskMat);
    lensMesh.scale.set(0.55, 0.55, 0.55);
    blackHoleGroup.add(lensMesh);

    // 4. Supernova Shockwave Ring + Crisp White Core Blast Flash Sphere
    const shockGeo = new THREE.RingGeometry(0.95, 1.56, 72);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockMesh = new THREE.Mesh(shockGeo, shockMat);
    blackHoleGroup.add(shockMesh);

    const orangeShockGeo = new THREE.RingGeometry(0.92, 1.72, 72);
    const orangeShockMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orangeShockMesh = new THREE.Mesh(orangeShockGeo, orangeShockMat);
    blackHoleGroup.add(orangeShockMesh);

    const flashGeo = new THREE.SphereGeometry(1.2, 32, 24);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashMesh = new THREE.Mesh(flashGeo, flashMat);
    blackHoleGroup.add(flashMesh);

    // 5. Ejecta / Supernova Debris Circular Sprite Sparks
    const glowSprite = createGlowSpriteTexture();
    const sparkCount = isSoftwareGl ? 240 : 540;
    const sparkGeo = new THREE.BufferGeometry();
    const sparkAngles = new Float32Array(sparkCount);
    const sparkRadii = new Float32Array(sparkCount);
    const sparkHeights = new Float32Array(sparkCount);
    const sparkVel = new Float32Array(sparkCount * 3);
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkCol = new Float32Array(sparkCount * 3);
    const c = new THREE.Color();
    const palette = [0xfffbeb, 0xfde68a, 0xfbbf24, 0xf97316, 0xea580c];

    for (let i = 0; i < sparkCount; i++) {
      const a = i * 2.39996;
      const r = 1.35 + (((i * 37) % 100) / 100) * 3.6;
      const y = ((((i * 53) % 100) / 100) - 0.5) * 0.52;
      sparkAngles[i] = a;
      sparkRadii[i] = r;
      sparkHeights[i] = y;

      const theta = ((i * 71) % 360) * (Math.PI / 180);
      const phi = ((((i * 19) % 100) / 100) - 0.5) * Math.PI * 0.95;
      const spd = 6.8 + (((i * 89) % 100) / 100) * 16.5;
      sparkVel[i * 3] = Math.cos(theta) * Math.cos(phi) * spd;
      sparkVel[i * 3 + 1] = Math.sin(phi) * spd * 0.88;
      sparkVel[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * spd;

      sparkPos[i * 3] = Math.cos(a) * r;
      sparkPos[i * 3 + 1] = y;
      sparkPos[i * 3 + 2] = Math.sin(a) * r;

      c.setHex(palette[i % palette.length]);
      sparkCol[i * 3] = c.r;
      sparkCol[i * 3 + 1] = c.g;
      sparkCol[i * 3 + 2] = c.b;
    }
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.24,
      map: glowSprite,
      alphaTest: 0.01,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparks);

    const handleResize = () => {
      const w = Math.max(window.innerWidth, 320);
      const h = Math.max(window.innerHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let frameId = 0;
    const introStart = performance.now();
    let pointerX = 0;
    let pointerY = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 55);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 55);
      }
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const elapsed = (now - introStart) * 0.001;
      const isExiting = exitingRef.current;
      const exitElapsed = isExiting ? (now - exitStartRef.current) * 0.001 : 0;

      // Fast 2-stage flow: 0..0.85s high-speed implosion -> 0.85s..2.1s Supernova blast!
      const implodeT = Math.min(elapsed / 0.85, 1);
      const blastT = isExiting
        ? Math.min(1, exitElapsed * 2.6 + 0.45)
        : THREE.MathUtils.clamp((elapsed - 0.85) / 1.15, 0, 1);

      diskMat.uniforms.uTime.value = elapsed;
      diskMat.uniforms.uBlast.value = blastT;

      pointerX += (pointerTargetRef.current.x - pointerX) * 0.09;
      pointerY += (pointerTargetRef.current.y - pointerY) * 0.09;

      const camZ = THREE.MathUtils.lerp(9.6, 4.9, implodeT) - blastT * 1.9;
      camera.position.set(pointerX * 0.65, 1.0 - pointerY * 0.35, Math.max(2.4, camZ));
      camera.lookAt(0, 0, 0);

      photonMesh.lookAt(camera.position);
      whiteHaloMesh.lookAt(camera.position);
      lensMesh.lookAt(camera.position);

      // Rapid compression during implosion -> violent expansion on supernova blast
      const squeeze = 1.0 - implodeT * 0.28;
      const preScale = squeeze + Math.sin(elapsed * 22) * 0.03 * (1 - blastT);
      blackHoleGroup.scale.setScalar(preScale * (1 + blastT * 0.82));

      // Relativistic white polar jets flare intensely during supernova blast
      const jetPower = 0.45 + implodeT * 0.35 + Math.sin(blastT * Math.PI) * 1.1;
      jetMat.opacity = Math.min(1, jetPower * (1 - Math.max(0, blastT - 0.65) * 2.2));
      const jetScale = 1 + blastT * 1.8;
      northJet.scale.set(1 + blastT * 2.2, jetScale, 1 + blastT * 2.2);
      southJet.scale.set(1 + blastT * 2.2, jetScale, 1 + blastT * 2.2);

      // Expanding dual white/orange shockwave rings & supernova core flash
      if (blastT > 0) {
        shockMesh.lookAt(camera.position);
        shockMesh.scale.setScalar(0.5 + blastT * 16.5);
        shockMat.opacity = Math.sin(blastT * Math.PI) * 0.98;

        orangeShockMesh.lookAt(camera.position);
        orangeShockMesh.scale.setScalar(0.4 + blastT * 12.8);
        orangeShockMat.opacity = Math.sin(blastT * Math.PI) * 0.86;

        flashMesh.scale.setScalar(0.8 + blastT * 9.2);
        flashMat.opacity = Math.max(0, Math.sin(blastT * Math.PI) * 0.95);
      } else {
        shockMat.opacity = 0;
        orangeShockMat.opacity = 0;
        flashMat.opacity = 0;
      }

      // Orbiting particles spiral inward before detonation, then blast outward radially
      const posAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const pull = 1.0 - implodeT * 0.42;
      const blastDist = blastT * blastT * 3.1;

      for (let i = 0; i < sparkCount; i++) {
        const theta = sparkAngles[i] + elapsed * (2.4 + (1.0 / sparkRadii[i]) * 2.2);
        const r = sparkRadii[i] * pull;
        arr[i * 3] = Math.cos(theta) * r + sparkVel[i * 3] * blastDist;
        arr[i * 3 + 1] = sparkHeights[i] * pull + sparkVel[i * 3 + 1] * blastDist;
        arr[i * 3 + 2] = Math.sin(theta) * r + sparkVel[i * 3 + 2] * blastDist;
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
      scheduleAutoExit();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    renderer.render(scene, camera);
    scheduleAutoExit();
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      glowSprite.dispose();
      horizonGeo.dispose();
      horizonMat.dispose();
      photonGeo.dispose();
      photonMat.dispose();
      whiteHaloGeo.dispose();
      whiteHaloMat.dispose();
      jetGeo.dispose();
      jetMat.dispose();
      diskGeo.dispose();
      diskMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      orangeShockGeo.dispose();
      orangeShockMat.dispose();
      flashGeo.dispose();
      flashMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      renderer.dispose();
    };
  }, [isDark]);

  return (
    <div
      role="dialog"
      aria-label="Melord Black Hole Supernova Intro"
      onPointerMove={(e) => {
        pointerTargetRef.current = {
          x: (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2,
          y: (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2,
        };
      }}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-opacity duration-500 bg-[#030305] text-white ${
        shaking ? 'bh-shake' : ''
      } ${exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <div
        ref={canvasMountRef}
        data-testid="intro-3d-canvas"
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
      />

      {fallbackMode && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_46%,rgba(249,115,22,0.34),rgba(3,3,5,0.98)_65%)]"
        />
      )}

      <div className="relative z-10 pt-6 sm:pt-8 px-6 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-mono tracking-wider uppercase bg-[#09090D]/90 border-orange-500/40 text-orange-300">
          <Sparkles className="w-3.5 h-3.5 text-orange-400" />
          {tr.introBadge}
        </div>

        <button
          type="button"
          onClick={triggerExit}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer bg-[#09090D]/90 border-neutral-800 text-neutral-300 hover:border-orange-400 hover:text-white"
        >
          {tr.skipIntro}
        </button>
      </div>

      <div className="relative z-10 pb-8 sm:pb-10 pt-10 px-6 w-full text-center bh-rise-in bg-gradient-to-t from-[#030305]/95 via-[#030305]/60 to-transparent">
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-4xl sm:text-6xl font-display font-bold tracking-tight text-white drop-shadow">
              {platformName}
            </h1>
            <p className="text-xs sm:text-sm text-orange-200/80">
              {toolCount}+ AI Studios, Simulators &amp; Interactive Worlds
            </p>
          </div>

          <div className="max-w-sm mx-auto">
            <div className="h-1 w-full rounded-full overflow-hidden bg-neutral-800/90">
              <div
                className={`h-full w-full rounded-full ${sceneReady ? 'bh-intro-fill' : 'scale-x-0'} bg-gradient-to-r from-orange-600 via-amber-400 to-orange-500`}
              />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={triggerExit}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-transform hover:scale-[1.03] cursor-pointer bg-gradient-to-r from-orange-500 to-amber-500 text-neutral-950 hover:from-orange-400 hover:to-amber-400 shadow-lg shadow-orange-500/20"
            >
              {tr.enterPlatform}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
