import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { VariantId } from '../utils/toolsCatalog';
import { getTranslations, type AppLanguage } from '../utils/i18n';

interface HeroScene3DProps {
  variant: VariantId;
  lang?: AppLanguage;
  onLaunchFeatured?: () => void;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.22, 'rgba(255, 224, 165, 0.92)');
    grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.42)');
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
  uniform vec2 uPointer;
  uniform float uIsDark;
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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float ang = atan(p.y, p.x);

    float mask = smoothstep(0.245, 0.33, r) * smoothstep(0.96, 0.62, r);
    if (mask <= 0.004) discard;

    // Relativistic Doppler beaming: brighter & hotter on the approaching side
    float doppler = 0.72 + 0.44 * cos(ang + 0.55 + uPointer.x * 0.45);
    float keplerSpeed = 2.4 / pow(max(r, 0.22), 0.78);
    float swirl = ang + keplerSpeed - uTime * 2.65;

    float filaments = fbm(vec2(cos(swirl) * 3.8 + r * 5.2, sin(swirl) * 3.8 - uTime * 0.85));
    float streaks = noise(vec2(r * 19.0 - uTime * 2.4, swirl * 3.0));
    float plasma = clamp(filaments * 0.64 + streaks * 0.46, 0.0, 1.0);

    vec3 deepEmber = vec3(0.36, 0.06, 0.01);
    vec3 moltenOrange = mix(vec3(0.98, 0.42, 0.04), vec3(0.94, 0.28, 0.04), 1.0 - uIsDark);
    vec3 solarWhiteGold = vec3(1.0, 0.88, 0.56);

    vec3 col = mix(deepEmber, moltenOrange, smoothstep(0.14, 0.66, plasma));
    col = mix(col, solarWhiteGold, smoothstep(0.66, 1.0, plasma) + smoothstep(0.35, 0.24, r) * 0.75);
    col *= doppler;

    float alpha = mask * (0.58 + plasma * 0.42);
    gl_FragColor = vec4(col, alpha);
  }
`;

const WARP_VERT = /* glsl */ `
  uniform float uTime;
  varying float vDepth;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float dist = max(length(pos.xy), 0.35);
    float well = -1.45 / (dist * 1.35 + 0.45);
    float wave = sin(dist * 4.5 - uTime * 2.2) * 0.038;
    pos.z += well + wave;
    vDepth = -well;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WARP_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uAccent;
  varying float vDepth;
  varying vec2 vUv;
  void main() {
    float dist = distance(vUv, vec2(0.5));
    float fade = smoothstep(0.49, 0.12, dist);
    if (fade <= 0.004) discard;
    float rings = abs(fract(dist * 16.0 - uTime * 0.32) - 0.5);
    float line = smoothstep(0.055, 0.015, rings);
    vec3 col = uAccent * (0.24 + vDepth * 0.52);
    gl_FragColor = vec4(col, fade * (0.12 + line * 0.44));
  }
`;

export const HeroScene3D: React.FC<HeroScene3DProps> = ({
  variant,
  lang = 'en',
  onLaunchFeatured,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const [fallbackActive, setFallbackActive] = useState(false);

  const isDark = variant === 'midnight';
  const tr = getTranslations(lang);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const gl = renderer.getContext() as WebGL2RenderingContext;
    const debugInfo = gl?.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software/i.test(rendererStr);

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(0, 0.78, 5.45);
    camera.lookAt(0, 0, 0);

    // 1. Gargantua Black Hole Assembly
    const blackHoleGroup = new THREE.Group();
    scene.add(blackHoleGroup);

    const horizonGeo = new THREE.SphereGeometry(0.84, 52, 40);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    blackHoleGroup.add(horizonMesh);

    const photonGeo = new THREE.TorusGeometry(0.89, 0.032, 24, 128);
    const photonMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.96,
    });
    const photonMesh = new THREE.Mesh(photonGeo, photonMat);
    blackHoleGroup.add(photonMesh);

    // White-hot relativistic inner photon ring halo
    const whiteRingGeo = new THREE.TorusGeometry(0.865, 0.018, 20, 128);
    const whiteRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const whiteRingMesh = new THREE.Mesh(whiteRingGeo, whiteRingMat);
    blackHoleGroup.add(whiteRingMesh);

    // Outer Corona Glow Ring
    const coronaGeo = new THREE.TorusGeometry(0.97, 0.09, 18, 96);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    blackHoleGroup.add(coronaMesh);

    // Relativistic White Polar Jets (north & south quasar beams)
    const jetGeo = new THREE.CylinderGeometry(0.015, 0.22, 3.6, 20, 1, true);
    const jetMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float fade = pow(1.0 - vUv.y, 1.55) * smoothstep(0.0, 0.14, vUv.y);
          float pulse = 0.8 + 0.2 * sin(vUv.y * 22.0 - uTime * 9.0);
          vec3 col = mix(vec3(1.0, 0.86, 0.65), vec3(1.0, 1.0, 1.0), smoothstep(0.0, 0.45, 1.0 - vUv.y));
          gl_FragColor = vec4(col, fade * pulse * 0.72);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const jetCoreGeo = new THREE.CylinderGeometry(0.008, 0.065, 3.9, 14, 1, true);
    const jetCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const northJet = new THREE.Mesh(jetGeo, jetMat);
    northJet.position.y = 2.05;
    northJet.rotation.x = Math.PI;
    blackHoleGroup.add(northJet);
    const southJet = new THREE.Mesh(jetGeo, jetMat);
    southJet.position.y = -2.05;
    blackHoleGroup.add(southJet);
    const northCore = new THREE.Mesh(jetCoreGeo, jetCoreMat);
    northCore.position.y = 2.12;
    northCore.rotation.x = Math.PI;
    blackHoleGroup.add(northCore);
    const southCore = new THREE.Mesh(jetCoreGeo, jetCoreMat);
    southCore.position.y = -2.12;
    blackHoleGroup.add(southCore);

    const diskGeo = new THREE.PlaneGeometry(5.1, 5.1, 1, 1);
    const diskMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uIsDark: { value: isDark ? 1.0 : 0.0 },
      },
      vertexShader: ACCRETION_VERT,
      fragmentShader: ACCRETION_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mainDisk = new THREE.Mesh(diskGeo, diskMat);
    mainDisk.rotation.x = -Math.PI / 2 + 0.26;
    blackHoleGroup.add(mainDisk);

    const lensDisk = new THREE.Mesh(diskGeo, diskMat);
    lensDisk.scale.set(0.54, 0.54, 0.54);
    blackHoleGroup.add(lensDisk);

    // 2. Gravitational Spacetime Well Floor
    const warpGeo = new THREE.PlaneGeometry(8.2, 8.2, isSoftwareGl ? 28 : 48, isSoftwareGl ? 28 : 48);
    const warpMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(0xf97316) },
      },
      vertexShader: WARP_VERT,
      fragmentShader: WARP_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const warpMesh = new THREE.Mesh(warpGeo, warpMat);
    warpMesh.rotation.x = -Math.PI / 2;
    warpMesh.position.set(0, -1.24, 0);
    scene.add(warpMesh);

    // 3. Smooth Circular Sprite Keplerian Embers (zero square pixels!)
    const glowSprite = createGlowSpriteTexture();
    const starCount = isSoftwareGl ? 130 : 280;
    const starRadii = new Float32Array(starCount);
    const starAngles = new Float32Array(starCount);
    const starSpeeds = new Float32Array(starCount);
    const starHeights = new Float32Array(starCount);
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const c = new THREE.Color();
    const palette = [0xfffbeb, 0xfde68a, 0xfbbf24, 0xf97316, 0xea580c];

    for (let i = 0; i < starCount; i++) {
      const r = 1.18 + (((i * 29) % 100) / 100) * 2.55;
      const a = i * 2.39996;
      const h = ((((i * 47) % 100) / 100) - 0.5) * 0.85 * (r / 2.8);
      starRadii[i] = r;
      starAngles[i] = a;
      starSpeeds[i] = 0.72 / Math.pow(r, 0.85);
      starHeights[i] = h;

      starPositions[i * 3] = Math.cos(a) * r;
      starPositions[i * 3 + 1] = h;
      starPositions[i * 3 + 2] = Math.sin(a) * r;

      c.setHex(palette[i % palette.length]);
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.145,
      map: glowSprite,
      alphaTest: 0.01,
      vertexColors: true,
      transparent: true,
      opacity: isDark ? 0.92 : 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const handleResize = () => {
      if (!container || !renderer) return;
      const nextW = Math.max(container.clientWidth, 280);
      const nextH = Math.max(container.clientHeight, 240);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let rafHandle = 0;
    let timeoutHandle = 0;
    const startTime = performance.now();

    const afterDraw = (fn: () => void) => {
      if (isSoftwareGl) {
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              timeoutHandle = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              timeoutHandle = window.setTimeout(fn, 75);
            }
          };
          timeoutHandle = window.setTimeout(poll, 6);
        } else {
          timeoutHandle = window.setTimeout(fn, 75);
        }
      } else {
        rafHandle = requestAnimationFrame(fn);
      }
    };

    const renderFrame = (elapsedSec: number) => {
      pointerSmoothRef.current.x += (pointerTargetRef.current.x - pointerSmoothRef.current.x) * 0.08;
      pointerSmoothRef.current.y += (pointerTargetRef.current.y - pointerSmoothRef.current.y) * 0.08;
      const px = pointerSmoothRef.current.x;
      const py = pointerSmoothRef.current.y;

      diskMat.uniforms.uTime.value = elapsedSec;
      diskMat.uniforms.uPointer.value.set(px, -py);
      jetMat.uniforms.uTime.value = elapsedSec;
      warpMat.uniforms.uTime.value = elapsedSec;

      camera.position.set(px * 0.48, 0.78 - py * 0.28, 5.45);
      camera.lookAt(0, 0, 0);

      photonMesh.lookAt(camera.position);
      whiteRingMesh.lookAt(camera.position);
      coronaMesh.lookAt(camera.position);
      lensDisk.lookAt(camera.position);
      blackHoleGroup.rotation.z = Math.sin(elapsedSec * 0.48) * 0.07 + px * 0.14;

      // Differential Keplerian orbital flow for every circular sprite particle
      const posAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < starCount; i++) {
        const theta = starAngles[i] + elapsedSec * starSpeeds[i] + px * 0.22;
        const r = starRadii[i];
        arr[i * 3] = Math.cos(theta) * r;
        arr[i * 3 + 1] = starHeights[i] + Math.sin(elapsedSec * 1.4 + i) * 0.03;
        arr[i * 3 + 2] = Math.sin(theta) * r;
      }
      posAttr.needsUpdate = true;

      renderer?.render(scene, camera);
    };

    if (prefersReducedMotion) {
      renderFrame(1.1);
    } else {
      const tick = () => {
        if (disposed) return;
        renderFrame((performance.now() - startTime) * 0.001);
        afterDraw(tick);
      };
      renderFrame(0.01);
      afterDraw(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafHandle);
      clearTimeout(timeoutHandle);
      window.removeEventListener('resize', handleResize);
      renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
      glowSprite.dispose();
      horizonGeo.dispose();
      horizonMat.dispose();
      photonGeo.dispose();
      photonMat.dispose();
      whiteRingGeo.dispose();
      whiteRingMat.dispose();
      coronaGeo.dispose();
      coronaMat.dispose();
      jetGeo.dispose();
      jetMat.dispose();
      jetCoreGeo.dispose();
      jetCoreMat.dispose();
      diskGeo.dispose();
      diskMat.dispose();
      warpGeo.dispose();
      warpMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer?.dispose();
    };
  }, [isDark]);

  if (fallbackActive) {
    return (
      <div className="relative w-full h-full min-h-[260px] flex items-center justify-center overflow-hidden bg-[#050507]">
        <svg viewBox="0 0 320 220" className="w-full h-full" aria-label="Black hole fallback">
          <defs>
            <radialGradient id="bhCore" cx="50%" cy="50%" r="50%">
              <stop offset="35%" stopColor="#000000" />
              <stop offset="52%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#050507" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="bhFallbackJet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="157" y="4" width="6" height="212" fill="url(#bhFallbackJet)" opacity="0.85" />
          <ellipse cx="160" cy="110" rx="125" ry="34" fill="none" stroke="#f97316" strokeWidth="6" opacity="0.8" />
          <circle cx="160" cy="110" r="48" fill="url(#bhCore)" />
          <circle cx="160" cy="110" r="30" fill="#000000" stroke="#ffffff" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full min-h-[260px] select-none overflow-hidden cursor-pointer ${
        isDark
          ? 'bg-[radial-gradient(circle_at_54%_48%,rgba(249,115,22,0.14),#050507_74%)]'
          : 'bg-[radial-gradient(circle_at_54%_48%,rgba(249,115,22,0.16),#0E0C0A_78%)]'
      }`}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerTargetRef.current = {
            x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
            y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
          };
        }
      }}
      onPointerLeave={() => {
        pointerTargetRef.current = { x: 0, y: 0 };
      }}
      onClick={() => onLaunchFeatured?.()}
    >
      <div ref={containerRef} className="w-full h-full min-h-[260px]" />
      {/* Soft vignette eliminating any rectangular canvas edge seam on left/right/top/bottom */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isDark
            ? 'bg-[radial-gradient(circle_at_54%_50%,transparent_44%,#07080D_94%)]'
            : 'bg-[radial-gradient(circle_at_54%_50%,transparent_44%,#120F0B_94%)]'
        }`}
      />
      <div className="pointer-events-none absolute bottom-3 right-3 text-[11px] font-mono px-2.5 py-1 rounded border bg-[#07070A]/90 border-orange-500/35 text-orange-300">
        {tr.heroHint}
      </div>
    </div>
  );
};
