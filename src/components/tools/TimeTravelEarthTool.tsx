import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Globe2, Shuffle, Sparkles } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface TimeTravelEarthToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

interface HistoricalSite {
  id: string;
  name: string;
  eraLabel: string;
  yearNum: number; // negative = BCE
  lat: number;
  lng: number;
  civilization: string;
  monumentType: 'pyramid' | 'temple' | 'dome' | 'rocket' | 'colosseum' | 'pagoda';
  summary: string;
}

const HISTORICAL_SITES: HistoricalSite[] = [
  { id: 'giza', name: 'Giza Plateau', eraLabel: '2560 BCE', yearNum: -2560, lat: 29.979, lng: 31.134, civilization: 'Old Kingdom Egypt', monumentType: 'pyramid', summary: 'Limestone casing gleams beneath Saharan sun as 2.3 million blocks rise around Khufu’s horizon.' },
  { id: 'babylon', name: 'Babylon', eraLabel: '575 BCE', yearNum: -575, lat: 32.542, lng: 44.421, civilization: 'Neo-Babylonian Empire', monumentType: 'pyramid', summary: 'Cobalt-glazed bricks of the Ishtar Gate reflect torches along the Euphrates terraced gardens.' },
  { id: 'athens', name: 'Athens Acropolis', eraLabel: '438 BCE', yearNum: -438, lat: 37.971, lng: 23.726, civilization: 'Classical Greece', monumentType: 'temple', summary: 'Pentelic marble columns frame open-air assemblies discussing geometry, tragedy, and democracy.' },
  { id: 'rome', name: 'Imperial Rome', eraLabel: '80 CE', yearNum: 80, lat: 41.89, lng: 12.492, civilization: 'Roman Empire', monumentType: 'colosseum', summary: 'Travertine aqueducts feed thermal baths while Flavian Amphitheater spectacles open.' },
  { id: 'changan', name: "Chang'an (Xi'an)", eraLabel: '740 CE', yearNum: 740, lat: 34.341, lng: 108.939, civilization: 'Tang Dynasty', monumentType: 'pagoda', summary: 'Caravans of silk, paper, and astronomical instruments converge across symmetrical palace avenues.' },
  { id: 'samarkand', name: 'Samarkand Registan', eraLabel: '1420 CE', yearNum: 1420, lat: 39.654, lng: 66.975, civilization: 'Timurid Renaissance', monumentType: 'dome', summary: 'Ulugh Beg’s observatory measures the sidereal year beside turquoise-tiled madrasah domes.' },
  { id: 'tenochtitlan', name: 'Tenochtitlan', eraLabel: '1487 CE', yearNum: 1487, lat: 19.435, lng: -99.131, civilization: 'Mexica / Aztec Empire', monumentType: 'pyramid', summary: 'Floating chinampa gardens bloom across Lake Texcoco linked by stone causeways and aqueducts.' },
  { id: 'florence', name: 'Renaissance Florence', eraLabel: '1504 CE', yearNum: 1504, lat: 43.773, lng: 11.256, civilization: 'Italian Renaissance', monumentType: 'dome', summary: 'Brunelleschi’s herringbone brick dome crowns guilds debating optics, anatomy, and perspective.' },
  { id: 'kyoto', name: 'Edo-Era Kyoto', eraLabel: '1650 CE', yearNum: 1650, lat: 35.011, lng: 135.768, civilization: 'Tokugawa Japan', monumentType: 'pagoda', summary: 'Timber temple eaves, woodblock ateliers, and raked Zen gravel gardens thrive in quiet mastery.' },
  { id: 'apollo', name: 'Kennedy Space Pad 39A', eraLabel: '1969 CE', yearNum: 1969, lat: 28.608, lng: -80.604, civilization: 'Space Age', monumentType: 'rocket', summary: 'Saturn V umbilical towers vent cryogenic oxygen seconds before humanity departs for the Moon.' },
];

function createEarthTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c2d48';
  ctx.fillRect(0, 0, 512, 256);

  // Graticule grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  // Stylized continent silhouettes
  ctx.fillStyle = '#15803d';
  const blobs = [
    [115, 75, 42, 28], [150, 155, 24, 42], // Americas
    [255, 65, 32, 22], [265, 130, 30, 40], // Europe + Africa
    [340, 72, 68, 34], [395, 175, 26, 20], // Asia + Australia
  ];
  for (const [cx, cy, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

export const TimeTravelEarthTool: React.FC<TimeTravelEarthToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(5); // Samarkand default
  const [yearSlider, setYearSlider] = useState(1420);
  const [briefLoading, setBriefLoading] = useState(false);
  const [aiBrief, setAiBrief] = useState<string | null>(null);

  const activeSite = HISTORICAL_SITES[selectedIdx];

  const nearestBySlider = useMemo(() => {
    let best = 0;
    let bestDist = Infinity;
    HISTORICAL_SITES.forEach((s, idx) => {
      const d = Math.abs(s.yearNum - yearSlider);
      if (d < bestDist) {
        bestDist = d;
        best = idx;
      }
    });
    return best;
  }, [yearSlider]);

  const targetSiteRef = useRef(activeSite);
  useEffect(() => {
    targetSiteRef.current = activeSite;
  }, [activeSite]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 380;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(gpu);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050814');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.5, 3.6);

    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.1));
    const sun = new THREE.DirectionalLight(0xfff7ed, 1.65);
    sun.position.set(4, 2, 4);
    scene.add(sun);

    const earthTex = new THREE.CanvasTexture(createEarthTexture());
    earthTex.colorSpace = THREE.SRGBColorSpace;

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const globeGeo = new THREE.SphereGeometry(1.15, 32, 24);
    const globeMat = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.65, metalness: 0.08 });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    earthGroup.add(globe);

    const haloGeo = new THREE.SphereGeometry(1.21, 28, 20);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.BackSide });
    earthGroup.add(new THREE.Mesh(haloGeo, haloMat));

    // Plot pins on Earth
    const pinGeo = new THREE.SphereGeometry(0.035, 10, 10);
    const pinActiveMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const pinIdleMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    const pinMeshes: THREE.Mesh[] = HISTORICAL_SITES.map((site) => {
      const phi = (90 - site.lat) * (Math.PI / 180);
      const theta = (site.lng + 180) * (Math.PI / 180);
      const r = 1.17;
      const m = new THREE.Mesh(pinGeo, pinIdleMat);
      m.position.set(
        -r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      earthGroup.add(m);
      return m;
    });

    // Floating Monument Mini-Beacon next to Earth
    const monumentGroup = new THREE.Group();
    monumentGroup.position.set(1.55, -0.35, 0.4);
    scene.add(monumentGroup);
    const pedGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.06, 16);
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    monumentGroup.add(new THREE.Mesh(pedGeo, pedMat));

    const monoMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x083344, roughness: 0.35 });
    const pyramidMesh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), monoMat);
    pyramidMesh.position.y = 0.2;
    const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), monoMat);
    domeMesh.position.y = 0.12;
    const rocketMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.38, 12), monoMat);
    rocketMesh.position.y = 0.22;
    monumentGroup.add(pyramidMesh, domeMesh, rocketMesh);

    let yaw = 0;
    let pitch = 0.2;
    let dragging = false;
    let px = 0;
    let py = 0;
    const onDown = (e: PointerEvent) => { dragging = true; px = e.clientX; py = e.clientY; };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - px) * 0.01;
      pitch = Math.max(-0.8, Math.min(0.8, pitch + (e.clientY - py) * 0.008));
      px = e.clientX;
      py = e.clientY;
    };
    const onUp = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let raf = 0;
    const render = () => {
      const site = targetSiteRef.current;
      if (!dragging) yaw += 0.004;
      earthGroup.rotation.y = yaw;
      earthGroup.rotation.x = pitch;

      pinMeshes.forEach((m, idx) => {
        const isSel = HISTORICAL_SITES[idx].id === site.id;
        m.material = isSel ? pinActiveMat : pinIdleMat;
        m.scale.setScalar(isSel ? 1.7 : 1.0);
      });

      pyramidMesh.visible = site.monumentType === 'pyramid' || site.monumentType === 'temple';
      domeMesh.visible = site.monumentType === 'dome' || site.monumentType === 'colosseum';
      rocketMesh.visible = site.monumentType === 'rocket' || site.monumentType === 'pagoda';
      monumentGroup.rotation.y += 0.012;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      earthTex.dispose();
      renderer.dispose();
    };
  }, []);

  const fetchEraBrief = async () => {
    setBriefLoading(true);
    setAiBrief(null);
    try {
      const res = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolTitle: 'Time Travel Earth Dispatch',
          promptGuidance: 'Write a vivid historical immersion dispatch covering daily life, science/architecture, and a street-level observation for that exact place and year.',
          userInput: `${activeSite.name} in ${activeSite.eraLabel} (${activeSite.civilization})`,
        }),
      });
      const data = (await res.json()) as { output?: string };
      setAiBrief(data.output || activeSite.summary);
    } catch {
      setAiBrief(activeSite.summary);
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono">
          <Globe2 className="w-4 h-4 text-cyan-400" />
          <span>Selected Era: <strong>{activeSite.eraLabel}</strong> · {activeSite.name} ({activeSite.civilization})</span>
        </div>
        <button
          type="button"
          onClick={() => {
            const nextIdx = (selectedIdx + 1 + Math.floor(Math.random() * (HISTORICAL_SITES.length - 1))) % HISTORICAL_SITES.length;
            setSelectedIdx(nextIdx);
            setYearSlider(HISTORICAL_SITES[nextIdx].yearNum);
            setAiBrief(null);
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
            isDark ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-rose-600 text-white border-rose-600'
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
          Random Time Jump
        </button>
      </div>

      {/* Era Timeline Scrubber */}
      <div className={`rounded-xl border p-4 space-y-2 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
        <div className="flex justify-between text-[11px] font-mono opacity-75">
          <span>3000 BCE</span>
          <span>Scrubber Year: {yearSlider < 0 ? `${Math.abs(yearSlider)} BCE` : `${yearSlider} CE`}</span>
          <span>2026 CE</span>
        </div>
        <input
          type="range"
          min={-3000}
          max={2026}
          step={25}
          value={yearSlider}
          onChange={(e) => {
            const y = Number(e.target.value);
            setYearSlider(y);
            setSelectedIdx(nearestBySlider);
            setAiBrief(null);
          }}
          className="w-full accent-cyan-400 cursor-pointer"
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {HISTORICAL_SITES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setYearSlider(s.yearNum);
                setAiBrief(null);
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                idx === selectedIdx
                  ? isDark
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-semibold'
                    : 'bg-rose-50 border-rose-500 text-rose-800 font-semibold'
                  : isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-300'
                    : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              {s.eraLabel} · {s.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] items-start">
        <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#050814]">
          <div ref={mountRef} className="w-full h-[380px] cursor-grab active:cursor-grabbing" />
          <div className="px-4 py-2 bg-[#0B0F1A] border-t border-slate-800 text-[11px] text-slate-300 flex justify-between">
            <span>Drag Globe to Spin · Golden Beacon marks active site + 3D monument silhouette</span>
            <span className="font-mono">{activeSite.lat.toFixed(2)}°, {activeSite.lng.toFixed(2)}°</span>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 space-y-4 ${isDark ? 'bg-[#0B0D12] border-slate-800' : 'bg-stone-50 border-stone-200'}`}>
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold">
            <Compass className="w-4 h-4" />
            {activeSite.civilization}
          </div>
          <h2 className="text-xl font-display font-bold">{activeSite.name} ({activeSite.eraLabel})</h2>
          <p className="text-xs leading-relaxed opacity-85">{activeSite.summary}</p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={briefLoading}
              onClick={fetchEraBrief}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50 ${
                isDark ? 'bg-cyan-500 text-slate-950' : 'bg-rose-600 text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {briefLoading ? 'Receiving Temporal Dispatch...' : 'Generate AI Historical Dispatch'}
            </button>
            {onSaveCreation && (
              <button
                type="button"
                onClick={() => onSaveCreation(`${activeSite.name} (${activeSite.eraLabel})`, aiBrief || activeSite.summary)}
                className={`px-3 py-2 text-xs rounded-lg border cursor-pointer ${
                  isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'
                }`}
              >
                Save Log
              </button>
            )}
          </div>

          {aiBrief && (
            <div className={`rounded-xl border p-3.5 text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap ${isDark ? 'bg-slate-900/70 border-slate-800 text-slate-200' : 'bg-white border-stone-200 text-stone-800'}`}>
              {aiBrief}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
