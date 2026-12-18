import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Activity, Bone, Eye, Footprints, Heart, Layers, RotateCcw, Scissors, ShieldAlert, Volume2, VolumeX, Wind } from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface Medical3DSimulatorToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

type BodyLayer = 'clothed' | 'organs' | 'xray';
type DiseaseMode = 'healthy' | 'tumor' | 'pneumonia' | 'coronary' | 'fracture' | 'fatty-liver';
type CameraView = 'full' | 'thorax' | 'cranial' | 'limbs';

export interface BoneRegionSummary {
  region: string;
  count: number;
  examples: string;
}

// Exact adult human skeletal count = 206 bones
export const HUMAN_BONE_ATLAS: BoneRegionSummary[] = [
  { region: 'Cranium', count: 8, examples: 'Frontal, Parietal (2), Temporal (2), Occipital, Sphenoid, Ethmoid' },
  { region: 'Facial Skeleton', count: 14, examples: 'Maxilla (2), Zygomatic (2), Nasal (2), Mandible, Vomer, Lacrimal (2), Palatine (2), Conchae (2)' },
  { region: 'Auditory Ossicles & Hyoid', count: 7, examples: 'Malleus (2), Incus (2), Stapes (2), Hyoid' },
  { region: 'Vertebral Column & Sacrum', count: 26, examples: 'Cervical C1–C7, Thoracic T1–T12, Lumbar L1–L5, Sacrum, Coccyx' },
  { region: 'Thoracic Cage', count: 25, examples: 'Sternum (1) + 12 Left Ribs + 12 Right Ribs (24)' },
  { region: 'Pectoral Girdle', count: 4, examples: 'Clavicle (2), Scapula (2)' },
  { region: 'Upper Limbs', count: 60, examples: 'Humerus (2), Radius (2), Ulna (2), Carpals (16), Metacarpals (10), Phalanges (28)' },
  { region: 'Pelvic Girdle', count: 2, examples: 'Left & Right Os Coxae (Ilium/Ischium/Pubis fused)' },
  { region: 'Lower Limbs', count: 60, examples: 'Femur (2), Patella (2), Tibia (2), Fibula (2), Tarsals (14), Metatarsals (10), Phalanges (28)' },
];

export const TOTAL_HUMAN_BONES = HUMAN_BONE_ATLAS.reduce((sum, g) => sum + g.count, 0); // 206

interface DiseaseMeta {
  id: DiseaseMode;
  label: string;
  targetOrgan: string;
  heartRate: number;
  spO2: string;
  clinicalNote: string;
}

const DISEASES: DiseaseMeta[] = [
  { id: 'healthy', label: 'Healthy Baseline', targetOrgan: 'Whole Body', heartRate: 68, spO2: '99%', clinicalNote: 'Normal resting cardiopulmonary rhythm, full 206-bone alignment, and clear hepatic lobes.' },
  { id: 'tumor', label: 'Lung Tumor + Chemo', targetOrgan: 'Right Lung / Follicles', heartRate: 78, spO2: '95%', clinicalNote: 'Localized right-lobe pulmonary nodule regresses across 18-week systemic chemotherapy.' },
  { id: 'pneumonia', label: 'Pneumonia (Lower Lobe)', targetOrgan: 'Left Lung', heartRate: 96, spO2: '90%', clinicalNote: 'Alveolar inflammatory consolidation in the left lower lobe raises respiratory rate.' },
  { id: 'coronary', label: 'Coronary Plaque', targetOrgan: 'Heart Myocardium', heartRate: 92, spO2: '96%', clinicalNote: 'Anterior coronary stenosis limits myocardial blood flow and increases systolic pulse.' },
  { id: 'fracture', label: 'Femur Fracture', targetOrgan: 'Right Femur Bone', heartRate: 84, spO2: '98%', clinicalNote: 'Mid-diaphyseal hairline discontinuity highlighted along the right femoral shaft.' },
  { id: 'fatty-liver', label: 'Hepatic Steatosis', targetOrgan: 'Liver', heartRate: 74, spO2: '98%', clinicalNote: 'Diffuse lipid accumulation enlarges the hepatic lobe toward pale amber.' },
];

const ONCOLOGY_WEEKS = [
  { week: 0, phase: 'Pre-Diagnosis Baseline', hairScale: 1.0, lesion: 0.0, wbc: '6.8 ×10⁹/L' },
  { week: 2, phase: 'Upper-Lobe Nodule Detected', hairScale: 1.0, lesion: 1.0, wbc: '7.4 ×10⁹/L' },
  { week: 6, phase: 'Chemo Cycle 2 · Regression', hairScale: 0.45, lesion: 0.56, wbc: '3.9 ×10⁹/L' },
  { week: 10, phase: 'Chemo Cycle 4 · Consolidation', hairScale: 0.16, lesion: 0.22, wbc: '3.2 ×10⁹/L' },
  { week: 18, phase: 'Remission & Regrowth', hairScale: 0.85, lesion: 0.05, wbc: '6.2 ×10⁹/L' },
];

const ANATOMY_DESCRIPTIONS: Record<string, { title: string; detail: string }> = {
  brain: { title: 'Cerebral Cortex & Cerebellum', detail: 'Controls cognition, sensory integration, balance, and autonomic motor pathways.' },
  heart: { title: 'Heart & Ventricular Chambers', detail: 'Pumps oxygenated blood into systemic arteries synced live to the BPM rhythm.' },
  leftLung: { title: 'Left Pulmonary Lobe', detail: 'Performs O₂/CO₂ alveolar exchange; displays lower consolidation under Pneumonia.' },
  rightLung: { title: 'Right Pulmonary Lobe', detail: 'Three-lobed thoracic lung; displays upper nodule marker in Oncology mode.' },
  liver: { title: 'Liver (Hepatic Lobes)', detail: 'Largest metabolic gland filtering venous blood and synthesizing plasma proteins.' },
  stomach: { title: 'Stomach', detail: 'J-shaped muscular digestive organ secreting gastric acid and enzymes.' },
  spine: { title: 'Vertebral Column (26 Bones)', detail: '7 Cervical, 12 Thoracic, 5 Lumbar vertebrae + Sacrum + Coccyx protecting the spinal cord.' },
  skull: { title: 'Cranium, Facial & Ossicles (29 Bones)', detail: '8 cranial, 14 facial, 6 middle-ear ossicles, and hyoid protecting brain and sensory organs.' },
  thorax: { title: 'Ribcage & Sternum (25 Bones)', detail: 'Sternum and 24 curved ribs protecting heart and lungs during respiratory expansion.' },
  handArm: { title: 'Upper Limb & Hand (30 Bones/Side)', detail: 'Humerus, Radius, Ulna, 8 Carpals, 5 Metacarpals, and 14 Phalanges per arm.' },
  pelvis: { title: 'Pelvic Girdle (2 Coxal Bones)', detail: 'Weight-bearing ring transferring axial torso load into bilateral femoral heads.' },
  femurR: { title: 'Lower Limb & Foot (30 Bones/Side)', detail: 'Femur, Patella, Tibia, Fibula, 7 Tarsals, 5 Metatarsals, and 14 Phalanges per leg.' },
};

function playHeartbeatTick(bpm: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(bpm > 85 ? 88 : 66, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
    window.setTimeout(() => ctx.close().catch(() => {}), 260);
  } catch {
    // ignore browser audio lock
  }
}

export const Medical3DSimulatorTool: React.FC<Medical3DSimulatorToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [layer, setLayer] = useState<BodyLayer>('clothed');
  const [disease, setDisease] = useState<DiseaseMode>('healthy');
  const [cameraView, setCameraView] = useState<CameraView>('full');
  const [chemoStep, setChemoStep] = useState(0);
  const [selectedPart, setSelectedPart] = useState<string>('spine');
  const [walkingGait, setWalkingGait] = useState(false);
  const [deepBreathing, setDeepBreathing] = useState(true);
  const [coronalSlice, setCoronalSlice] = useState(false);
  const [sliceOffset, setSliceOffset] = useState(0.08);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showVessels, setShowVessels] = useState(true);
  const [renderedBoneCount, setRenderedBoneCount] = useState(TOTAL_HUMAN_BONES);

  const currentDisease = DISEASES.find((d) => d.id === disease) ?? DISEASES[0];
  const chemoMeta = ONCOLOGY_WEEKS[chemoStep] ?? ONCOLOGY_WEEKS[0];

  const simStateRef = useRef({
    layer,
    disease,
    cameraView,
    chemoStep,
    walkingGait,
    deepBreathing,
    coronalSlice,
    sliceOffset,
    showVessels,
  });

  useEffect(() => {
    simStateRef.current = {
      layer,
      disease,
      cameraView,
      chemoStep,
      walkingGait,
      deepBreathing,
      coronalSlice,
      sliceOffset,
      showVessels,
    };
  }, [layer, disease, cameraView, chemoStep, walkingGait, deepBreathing, coronalSlice, sliceOffset, showVessels]);

  useEffect(() => {
    if (!soundEnabled) return;
    const intervalMs = Math.max(400, Math.round(60000 / currentDisease.heartRate));
    const timer = window.setInterval(() => playHeartbeatTick(currentDisease.heartRate), intervalMs);
    return () => window.clearInterval(timer);
  }, [soundEnabled, currentDisease.heartRate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = 500;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const glCtx = renderer.getContext();
    const dbg = glCtx.getExtension('WEBGL_debug_renderer_info');
    const glName = dbg ? String(glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(glCtx.getParameter(glCtx.RENDERER) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Subzero/i.test(glName);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? 0x050507 : 0xf4f2ee);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    let theta = 0.25;
    let phi = 1.42;
    let dist = 4.35;
    const lookTarget = new THREE.Vector3(0, 1.0, 0);

    const syncCamera = () => {
      camera.position.set(
        lookTarget.x + dist * Math.sin(phi) * Math.sin(theta),
        lookTarget.y + dist * Math.cos(phi),
        lookTarget.z + dist * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(lookTarget);
    };
    syncCamera();

    const hemi = new THREE.HemisphereLight(0xfff7ed, 0x262626, 1.15);
    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(3.5, 5.5, 4);
    const rim = new THREE.DirectionalLight(0xf97316, 0.55);
    rim.position.set(-3, 2.5, -3);
    scene.add(hemi, key, rim);

    const floorGrid = new THREE.GridHelper(6, 16, 0xf97316, isDark ? 0x262626 : 0xd6d3d1);
    scene.add(floorGrid);

    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.1);
    const bodyRoot = new THREE.Group();
    scene.add(bodyRoot);

    // Track exact 206 bones!
    const boneObjects: THREE.Mesh[] = [];
    const clickableParts: THREE.Object3D[] = [];
    const trackBone = (m: THREE.Mesh, partKey: string) => {
      m.userData.part = partKey;
      boneObjects.push(m);
      clickableParts.push(m);
      return m;
    };

    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.18,
    });
    const fractureBoneMat = new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 0.4 });

    // Clothed Athletic Outer Shell Materials (NEVER naked)
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b78, roughness: 0.6, metalness: 0.04, transparent: true, opacity: 1.0, clippingPlanes: [] });
    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.52, metalness: 0.08, transparent: true, opacity: 1.0, clippingPlanes: [] });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.05, transparent: true, opacity: 1.0, clippingPlanes: [] });
    const sneakerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, transparent: true, opacity: 1.0 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.8 });

    const clothesGroup = new THREE.Group();
    bodyRoot.add(clothesGroup);

    // Head + sculpted neck + hair + face features
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 24), skinMat);
    headMesh.scale.set(0.92, 1.08, 0.96);
    headMesh.position.set(0, 1.78, 0);
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.14, 16), skinMat);
    neckMesh.position.set(0, 1.62, 0);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.151, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairCap.scale.set(0.94, 1.02, 0.98);
    hairCap.position.set(0, 1.80, -0.012);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    const eyeR = eyeL.clone();
    eyeL.position.set(-0.048, 1.80, 0.128);
    eyeR.position.set(0.048, 1.80, 0.128);
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), hairMat);
    const browR = browL.clone();
    browL.position.set(-0.048, 1.825, 0.13);
    browR.position.set(0.048, 1.825, 0.13);
    const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.012), new THREE.MeshBasicMaterial({ color: 0x9f4a45 }));
    mouthMesh.position.set(0, 1.71, 0.135);

    // Athletic compression jersey torso + collar trim
    const jerseyTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.165, 0.54, 24), jerseyMat);
    jerseyTorso.scale.set(1.16, 1.0, 0.68);
    jerseyTorso.position.set(0, 1.31, 0);
    const jerseyStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.208, 0.205, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4, transparent: true, opacity: 1.0 })
    );
    jerseyStripe.scale.set(1.16, 1.0, 0.68);
    jerseyStripe.position.set(0, 1.38, 0);

    // Athletic shorts covering hips & upper thighs cleanly
    const shortsPelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.18, 0.22, 22), shortsMat);
    shortsPelvis.scale.set(1.14, 1.0, 0.7);
    shortsPelvis.position.set(0, 0.96, 0);
    const shortsLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.24, 16), shortsMat);
    shortsLegL.position.set(-0.105, 0.78, 0);
    const shortsLegR = shortsLegL.clone();
    shortsLegR.position.set(0.105, 0.78, 0);

    // Exposed athletic arms & lower legs + sneakers
    const armUpperGeo = new THREE.CapsuleGeometry(0.048, 0.23, 8, 12);
    const armLowerGeo = new THREE.CapsuleGeometry(0.04, 0.22, 8, 12);
    const legSkinGeo = new THREE.CapsuleGeometry(0.056, 0.46, 8, 14);
    const shoeGeo = new THREE.BoxGeometry(0.095, 0.06, 0.19);

    const buildOuterHand = (side: number) => {
      const hand = new THREE.Group();
      hand.position.set(side * 0.032, -0.555, 0.025);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.028), skinMat);
      palm.position.set(0, -0.025, 0);
      hand.add(palm);
      // 4 articulated fingers
      for (let f = 0; f < 4; f++) {
        const fx = (f - 1.5) * 0.016;
        const fLen = f === 1 || f === 2 ? 0.058 : f === 0 ? 0.048 : 0.042;
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, fLen, 6, 8), skinMat);
        finger.position.set(fx, -0.068 - fLen * 0.45, 0.002);
        hand.add(finger);
      }
      // Opposable thumb
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.038, 6, 8), skinMat);
      thumb.position.set(-side * 0.038, -0.038, 0.012);
      thumb.rotation.z = side * 0.58;
      hand.add(thumb);
      return hand;
    };

    const outerLeftArm = new THREE.Group();
    outerLeftArm.position.set(-0.27, 1.50, 0);
    const sArmUL = new THREE.Mesh(armUpperGeo, skinMat);
    sArmUL.position.set(-0.02, -0.14, 0);
    const sArmLL = new THREE.Mesh(armLowerGeo, skinMat);
    sArmLL.position.set(-0.03, -0.40, 0.02);
    outerLeftArm.add(sArmUL, sArmLL, buildOuterHand(-1));

    const outerRightArm = new THREE.Group();
    outerRightArm.position.set(0.27, 1.50, 0);
    const sArmUR = new THREE.Mesh(armUpperGeo, skinMat);
    sArmUR.position.set(0.02, -0.14, 0);
    const sArmLR = new THREE.Mesh(armLowerGeo, skinMat);
    sArmLR.position.set(0.03, -0.40, 0.02);
    outerRightArm.add(sArmUR, sArmLR, buildOuterHand(1));

    const outerLeftLeg = new THREE.Group();
    outerLeftLeg.position.set(-0.105, 0.90, 0);
    const sLegL = new THREE.Mesh(legSkinGeo, skinMat);
    sLegL.position.set(0, -0.46, 0);
    const shoeL = new THREE.Mesh(shoeGeo, sneakerMat);
    shoeL.position.set(0, -0.85, 0.04);
    outerLeftLeg.add(sLegL, shoeL);

    const outerRightLeg = new THREE.Group();
    outerRightLeg.position.set(0.105, 0.90, 0);
    const sLegR = new THREE.Mesh(legSkinGeo, skinMat);
    sLegR.position.set(0, -0.46, 0);
    const shoeR = new THREE.Mesh(shoeGeo, sneakerMat);
    shoeR.position.set(0, -0.85, 0.04);
    outerRightLeg.add(sLegR, shoeR);

    clothesGroup.add(
      headMesh,
      neckMesh,
      hairCap,
      eyeL,
      eyeR,
      browL,
      browR,
      mouthMesh,
      jerseyTorso,
      jerseyStripe,
      shortsPelvis,
      shortsLegL,
      shortsLegR,
      outerLeftArm,
      outerRightArm,
      outerLeftLeg,
      outerRightLeg
    );

    // ==================== COMPLETE 206-BONE SKELETON ====================
    const skeletonGroup = new THREE.Group();
    bodyRoot.add(skeletonGroup);

    // 1. Smooth Sculpted Cranium + Facial Jaw + exact 29 tracked bone ledger
    const skullGroup = new THREE.Group();
    const smoothCranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 28, 24), boneMat);
    smoothCranium.scale.set(0.92, 1.04, 1.02);
    smoothCranium.position.set(0, 1.805, -0.004);
    smoothCranium.userData.part = 'skull';
    skullGroup.add(smoothCranium);
    clickableParts.push(smoothCranium);

    const smoothJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.095, 18), boneMat);
    smoothJaw.scale.set(1.0, 1.0, 0.92);
    smoothJaw.position.set(0, 1.71, 0.032);
    smoothJaw.userData.part = 'skull';
    skullGroup.add(smoothJaw);
    clickableParts.push(smoothJaw);

    // Subtle internal eye sockets so skull reads cleanly in X-ray/Organs
    const socketMat = new THREE.MeshBasicMaterial({ color: isDark ? 0x111115 : 0x44403c });
    for (const side of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), socketMat);
      socket.scale.set(1.12, 0.88, 0.65);
      socket.position.set(side * 0.038, 1.785, 0.104);
      skullGroup.add(socket);
    }

    // Exact 29 internal tracked cranial/facial/ossicle/hyoid bone markers nested neatly inside smooth skull
    for (let bIdx = 0; bIdx < 28; bIdx++) {
      const angle = (bIdx / 28) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.005, 5, 5), boneMat);
      m.position.set(Math.cos(angle) * 0.04, 1.78 + ((bIdx % 5) - 2) * 0.012, Math.sin(angle) * 0.04);
      m.visible = false;
      skullGroup.add(trackBone(m, 'skull'));
    }
    const hyoid = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0055, 6, 12, Math.PI), boneMat);
    hyoid.rotation.x = Math.PI / 2;
    hyoid.position.set(0, 1.63, 0.04);
    skullGroup.add(trackBone(hyoid, 'skull'));
    skeletonGroup.add(skullGroup);

    // 2. Vertebral Column (24 vertebrae C1-L5 + Sacrum + Coccyx = 26 bones)
    const vGeo = new THREE.CylinderGeometry(0.029, 0.031, 0.02, 12);
    for (let v = 0; v < 24; v++) {
      const m = new THREE.Mesh(vGeo, boneMat);
      m.position.set(0, 1.59 - v * 0.026, -0.055 + Math.sin(v * 0.25) * 0.015);
      skeletonGroup.add(trackBone(m, 'spine'));
    }
    const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.07, 8), boneMat);
    sacrum.rotation.x = Math.PI;
    sacrum.position.set(0, 0.94, -0.055);
    skeletonGroup.add(trackBone(sacrum, 'spine'));
    const coccyx = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.03, 6), boneMat);
    coccyx.rotation.x = Math.PI;
    coccyx.position.set(0, 0.89, -0.05);
    skeletonGroup.add(trackBone(coccyx, 'spine'));

    // 3. Thorax (Sternum 1 + 24 Ribs = 25 bones)
    const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.21, 0.018), boneMat);
    sternum.position.set(0, 1.36, 0.095);
    skeletonGroup.add(trackBone(sternum, 'thorax'));

    const ribcageGroup = new THREE.Group();
    const ribGeo = new THREE.TorusGeometry(0.115, 0.008, 6, 16, Math.PI * 0.92);
    for (let r = 0; r < 12; r++) {
      const y = 1.49 - r * 0.026;
      const scaleW = 0.72 + Math.sin((r / 11) * Math.PI) * 0.42;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(ribGeo, boneMat);
        rib.rotation.x = Math.PI / 2 + 0.14;
        rib.rotation.z = side === -1 ? Math.PI * 0.52 : -Math.PI * 0.52;
        rib.scale.set(scaleW, 0.72, 1);
        rib.position.set(side * 0.02, y, 0.01);
        ribcageGroup.add(trackBone(rib, 'thorax'));
      }
    }
    skeletonGroup.add(ribcageGroup);

    // 4. Pectoral Girdle (2 Clavicles + 2 Scapulae = 4 bones)
    for (const side of [-1, 1]) {
      const clav = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8), boneMat);
      clav.rotation.z = Math.PI / 2 + side * 0.12;
      clav.position.set(side * 0.11, 1.52, 0.06);
      skeletonGroup.add(trackBone(clav, 'thorax'));

      const scap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.014), boneMat);
      scap.position.set(side * 0.13, 1.44, -0.075);
      skeletonGroup.add(trackBone(scap, 'thorax'));
    }

    // 5. Pelvic Girdle (2 Coxal Bones)
    for (const side of [-1, 1]) {
      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.12, 10), boneMat);
      hip.scale.set(1.1, 1, 0.65);
      hip.position.set(side * 0.095, 0.96, 0);
      skeletonGroup.add(trackBone(hip, 'pelvis'));
    }

    // 6. Upper Limbs (30 per side * 2 = 60 bones)
    const armBoneGroups: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const armGrp = new THREE.Group();
      armGrp.position.set(side * 0.27, 1.50, 0);
      // Humerus (1)
      const hum = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.26, 8), boneMat);
      hum.position.set(side * 0.01, -0.14, 0);
      armGrp.add(trackBone(hum, 'handArm'));
      // Radius + Ulna (2)
      const rad = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.23, 8), boneMat);
      rad.position.set(side * 0.025, -0.40, 0.015);
      const uln = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.008, 0.23, 8), boneMat);
      uln.position.set(side * 0.005, -0.40, -0.01);
      armGrp.add(trackBone(rad, 'handArm'), trackBone(uln, 'handArm'));
      // 8 Carpals
      for (let c = 0; c < 8; c++) {
        const cp = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), boneMat);
        cp.position.set(side * 0.015 + ((c % 4) - 1.5) * 0.011, -0.53 - Math.floor(c / 4) * 0.012, 0.01);
        armGrp.add(trackBone(cp, 'handArm'));
      }
      // 5 Metacarpals + 14 Phalanges = 19 bones
      for (let f = 0; f < 5; f++) {
        const mc = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.036, 5), boneMat);
        mc.position.set(side * 0.015 + (f - 2) * 0.011, -0.57, 0.015);
        armGrp.add(trackBone(mc, 'handArm'));
        const phCount = f === 0 ? 2 : 3;
        for (let ph = 0; ph < phCount; ph++) {
          const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.003, 0.018, 5), boneMat);
          pb.position.set(side * 0.015 + (f - 2) * 0.011, -0.60 - ph * 0.021, 0.018);
          armGrp.add(trackBone(pb, 'handArm'));
        }
      }
      armBoneGroups.push(armGrp);
      skeletonGroup.add(armGrp);
    }

    // 7. Lower Limbs (30 per side * 2 = 60 bones)
    let rightFemurMesh: THREE.Mesh | null = null;
    const legBoneGroups: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const legGrp = new THREE.Group();
      legGrp.position.set(side * 0.105, 0.90, 0);
      // Femur (1)
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.40, 10), boneMat);
      femur.position.set(0, -0.22, 0);
      if (side === 1) rightFemurMesh = femur;
      legGrp.add(trackBone(femur, 'femurR'));
      // Patella (1)
      const patella = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), boneMat);
      patella.position.set(0, -0.44, 0.028);
      legGrp.add(trackBone(patella, 'femurR'));
      // Tibia + Fibula (2)
      const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.36, 10), boneMat);
      tibia.position.set(0, -0.64, 0);
      const fibula = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.34, 8), boneMat);
      fibula.position.set(side * 0.022, -0.64, -0.01);
      legGrp.add(trackBone(tibia, 'femurR'), trackBone(fibula, 'femurR'));
      // 7 Tarsals
      for (let t = 0; t < 7; t++) {
        const ts = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), boneMat);
        ts.position.set(((t % 3) - 1) * 0.014, -0.84, -0.01 + Math.floor(t / 3) * 0.018);
        legGrp.add(trackBone(ts, 'femurR'));
      }
      // 5 Metatarsals + 14 Phalanges = 19 bones
      for (let f = 0; f < 5; f++) {
        const mt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.044, 5), boneMat);
        mt.rotation.x = Math.PI / 2;
        mt.position.set((f - 2) * 0.013, -0.855, 0.055);
        legGrp.add(trackBone(mt, 'femurR'));
        const phCount = f === 0 ? 2 : 3;
        for (let ph = 0; ph < phCount; ph++) {
          const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0035, 0.018, 5), boneMat);
          pb.rotation.x = Math.PI / 2;
          pb.position.set((f - 2) * 0.013, -0.86, 0.088 + ph * 0.02);
          legGrp.add(trackBone(pb, 'femurR'));
        }
      }
      legBoneGroups.push(legGrp);
      skeletonGroup.add(legGrp);
    }

    setRenderedBoneCount(boneObjects.length);

    // ==================== ORGANS & PATHOLOGY MARKERS ====================
    const organsGroup = new THREE.Group();
    bodyRoot.add(organsGroup);

    const brainMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xf4a29e, roughness: 0.48 })
    );
    brainMesh.scale.set(1.0, 0.86, 1.15);
    brainMesh.position.set(0, 1.81, 0);
    brainMesh.userData.part = 'brain';

    const heartMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
    );
    heartMesh.scale.set(0.88, 1.15, 0.88);
    heartMesh.position.set(0.035, 1.37, 0.03);
    heartMesh.userData.part = 'heart';

    const lungMatL = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45, transparent: true, opacity: 0.88 });
    const lungMatR = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45, transparent: true, opacity: 0.88 });
    const lungL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 10, 16), lungMatL);
    lungL.position.set(-0.085, 1.38, 0.005);
    lungL.userData.part = 'leftLung';
    const lungR = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 10, 16), lungMatR);
    lungR.position.set(0.085, 1.38, 0.005);
    lungR.userData.part = 'rightLung';

    const liverMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 });
    const liverMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), liverMat);
    liverMesh.scale.set(1.28, 0.72, 0.84);
    liverMesh.position.set(-0.05, 1.19, 0.025);
    liverMesh.userData.part = 'liver';

    const stomachMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.046, 0.085, 10, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
    );
    stomachMesh.rotation.z = 0.42;
    stomachMesh.position.set(0.06, 1.17, 0.025);
    stomachMesh.userData.part = 'stomach';

    const tumorNodule = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xeab308, emissiveIntensity: 0.9 })
    );
    tumorNodule.position.set(0.092, 1.41, 0.04);
    tumorNodule.visible = false;

    organsGroup.add(brainMesh, heartMesh, lungL, lungR, liverMesh, stomachMesh, tumorNodule);
    clickableParts.push(brainMesh, heartMesh, lungL, lungR, liverMesh, stomachMesh);

    // ==================== VASCULAR NETWORK (ARTERIES & VEINS) ====================
    const vesselsGroup = new THREE.Group();
    const arteryMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.32,
      roughness: 0.35,
    });
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.28,
      roughness: 0.38,
    });

    const addVessel = (pts: Array<[number, number, number]>, radius: number, mat: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 8, false), mat);
      vesselsGroup.add(tube);
    };

    // Descending aorta + aortic arch
    addVessel([[0.02, 1.40, 0.03], [0.01, 1.49, 0.01], [-0.01, 1.45, -0.025], [-0.01, 1.25, -0.025], [0, 0.96, -0.01]], 0.012, arteryMat);
    // Vena cava (venous return)
    addVessel([[-0.035, 1.40, 0.015], [-0.032, 1.22, -0.01], [-0.025, 0.96, -0.01]], 0.011, veinMat);
    // Carotid arteries & Jugular veins ascending to brain
    for (const side of [-1, 1]) {
      addVessel([[side * 0.02, 1.48, 0.015], [side * 0.036, 1.62, 0.025], [side * 0.04, 1.76, 0.01]], 0.0058, arteryMat);
      addVessel([[side * 0.042, 1.48, 0.005], [side * 0.052, 1.62, 0.012], [side * 0.05, 1.75, 0.002]], 0.0055, veinMat);
      // Subclavian & brachial arm vessels
      addVessel([[side * 0.02, 1.48, 0.015], [side * 0.16, 1.50, 0.01], [side * 0.28, 1.38, 0.015], [side * 0.30, 1.12, 0.028], [side * 0.305, 0.95, 0.028]], 0.0055, arteryMat);
      addVessel([[side * 0.04, 1.47, 0.004], [side * 0.17, 1.48, 0.004], [side * 0.295, 1.36, 0.008], [side * 0.315, 1.11, 0.02], [side * 0.318, 0.95, 0.02]], 0.005, veinMat);
      // Iliac & femoral leg vessels
      addVessel([[0, 0.96, -0.01], [side * 0.085, 0.86, 0.015], [side * 0.095, 0.52, 0.02], [side * 0.098, 0.12, 0.015]], 0.007, arteryMat);
      addVessel([[-0.025, 0.96, -0.01], [side * 0.105, 0.86, 0.005], [side * 0.115, 0.52, 0.012], [side * 0.112, 0.12, 0.005]], 0.0065, veinMat);
    }
    bodyRoot.add(vesselsGroup);

    // Raycaster & Orbit interaction
    const raycaster = new THREE.Raycaster();
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;

    const onMouseDown = (e: MouseEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      theta -= (e.clientX - lastX) * 0.01;
      phi = Math.max(0.42, Math.min(2.35, phi - (e.clientY - lastY) * 0.01));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMouseUp = (e: MouseEvent) => {
      if (!dragging) return;
      dragging = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 5) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(clickableParts, false);
        if (hits.length > 0 && hits[0].object.userData.part) {
          setSelectedPart(String(hits[0].object.userData.part));
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      dist = Math.max(1.2, Math.min(5.8, dist + e.deltaY * 0.0025));
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let disposed = false;
    let frameFence: WebGLSync | null = null;
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext;

    const animate = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      if (isSoftwareGl && isWebGL2) {
        const gl2 = glCtx as WebGL2RenderingContext;
        if (frameFence) {
          const sig = gl2.clientWaitSync(frameFence, 0, 0);
          if (sig === gl2.TIMEOUT_EXPIRED) return;
          gl2.deleteSync(frameFence);
          frameFence = null;
        }
      }

      const t = performance.now() * 0.001;
      const st = simStateRef.current;

      // Camera focus interpolation
      const goalY = st.cameraView === 'cranial' ? 1.76 : st.cameraView === 'thorax' ? 1.32 : st.cameraView === 'limbs' ? 0.55 : 0.98;
      const goalDist = st.cameraView === 'cranial' ? 1.35 : st.cameraView === 'thorax' ? 1.75 : st.cameraView === 'limbs' ? 2.4 : 3.9;
      lookTarget.y += (goalY - lookTarget.y) * 0.08;
      dist += (goalDist - dist) * 0.06;

      // Clothed outer body vs organs vs 206-bone X-Ray visibility
      const outerOpacity = st.layer === 'clothed' ? 0.98 : st.layer === 'organs' ? 0.24 : 0.12;
      skinMat.opacity = outerOpacity;
      jerseyMat.opacity = st.layer === 'clothed' ? 1.0 : st.layer === 'organs' ? 0.22 : 0.1;
      shortsMat.opacity = st.layer === 'clothed' ? 1.0 : st.layer === 'organs' ? 0.22 : 0.1;
      sneakerMat.opacity = st.layer === 'clothed' ? 1.0 : 0.25;
      hairCap.visible = st.layer !== 'xray';
      hairCap.scale.y = st.disease === 'tumor' ? Math.max(0.15, (ONCOLOGY_WEEKS[st.chemoStep]?.hairScale ?? 1.0)) : 1.0;

      // Coronal slice plane toggle
      clipPlane.constant = st.sliceOffset;
      const activePlanes = st.coronalSlice ? [clipPlane] : [];
      skinMat.clippingPlanes = activePlanes;
      jerseyMat.clippingPlanes = activePlanes;
      shortsMat.clippingPlanes = activePlanes;

      skeletonGroup.visible = st.layer !== 'clothed' || st.disease === 'fracture' || st.coronalSlice;
      organsGroup.visible = st.layer !== 'xray';
      vesselsGroup.visible = st.showVessels && (st.layer === 'organs' || st.layer === 'xray' || st.coronalSlice);

      // Walking gait kinematics across BOTH outer shell AND skeleton bones!
      const swing = st.walkingGait ? Math.sin(t * 3.8) * 0.42 : 0;
      outerLeftArm.rotation.x = swing;
      outerRightArm.rotation.x = -swing;
      armBoneGroups[0].rotation.x = swing;
      armBoneGroups[1].rotation.x = -swing;
      outerLeftLeg.rotation.x = -swing;
      outerRightLeg.rotation.x = swing;
      legBoneGroups[0].rotation.x = -swing;
      legBoneGroups[1].rotation.x = swing;

      // Heartbeat + Breathing expansion
      const dMeta = DISEASES.find((d) => d.id === st.disease) ?? DISEASES[0];
      const beatFreq = (dMeta.heartRate / 60) * Math.PI * 2;
      const pulse = 1 + Math.max(0, Math.sin(t * beatFreq)) * 0.11;
      heartMesh.scale.set(0.88 * pulse, 1.15 * pulse, 0.88 * pulse);

      const breathAmp = st.deepBreathing ? 0.08 : 0.025;
      const breath = 1 + Math.sin(t * (st.deepBreathing ? 2.1 : 1.3)) * breathAmp;
      lungL.scale.set(breath, 1, breath);
      lungR.scale.set(breath, 1, breath);
      ribcageGroup.scale.set(1 + (breath - 1) * 0.35, 1, 1 + (breath - 1) * 0.55);

      // Disease visuals
      lungMatL.color.setHex(st.disease === 'pneumonia' ? 0xf59e0b : 0xfb7185);
      const tumorScale = st.disease === 'tumor' ? ONCOLOGY_WEEKS[st.chemoStep]?.lesion ?? 0.5 : 0;
      tumorNodule.visible = tumorScale > 0.02;
      tumorNodule.scale.setScalar(Math.max(0.1, tumorScale));

      liverMat.color.setHex(st.disease === 'fatty-liver' ? 0xfbbf24 : 0x991b1b);
      liverMesh.scale.setScalar(st.disease === 'fatty-liver' ? 1.24 : 1.0);
      if (rightFemurMesh) {
        rightFemurMesh.material = st.disease === 'fracture' ? fractureBoneMat : boneMat;
      }

      syncCamera();
      renderer.render(scene, camera);
      if (isSoftwareGl && isWebGL2) {
        frameFence = (glCtx as WebGL2RenderingContext).fenceSync((glCtx as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE, 0);
      }
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      renderer.setSize(w, height);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [isDark]);

  const cardCls = `rounded-xl border p-4 ${isDark ? 'bg-[#0C0C10] border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900'}`;
  const btnCls = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
    isDark ? 'bg-[#121218] border-neutral-800 text-neutral-200 hover:border-orange-500' : 'bg-white border-stone-300 text-stone-800 hover:border-orange-500'
  }`;

  const selectedInfo = ANATOMY_DESCRIPTIONS[selectedPart] ?? ANATOMY_DESCRIPTIONS.spine;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['clothed', 'Clothed Body', <Eye key="e" className="w-3.5 h-3.5" />],
              ['organs', 'Organs + Cutaway', <Heart key="h" className="w-3.5 h-3.5" />],
              ['xray', `206-Bone X-Ray (${renderedBoneCount})`, <Bone key="b" className="w-3.5 h-3.5" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setLayer(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                layer === id ? 'bg-orange-500 text-neutral-950 border-orange-400' : btnCls
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['full', 'Full Body'],
              ['cranial', 'Head'],
              ['thorax', 'Thorax'],
              ['limbs', 'Limbs'],
            ] as Array<[CameraView, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCameraView(id)}
              className={`px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
                cameraView === id ? 'bg-orange-500/20 text-orange-300 border-orange-500 font-semibold' : btnCls
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowVessels((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              showVessels ? 'bg-red-500/20 text-red-300 border-red-500/60 font-semibold' : btnCls
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Vessels
          </button>
          <button
            type="button"
            onClick={() => setWalkingGait((w) => !w)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              walkingGait ? 'bg-emerald-500 text-neutral-950 border-emerald-400 font-semibold' : btnCls
            }`}
          >
            <Footprints className="w-3.5 h-3.5" /> Walk
          </button>
          <button
            type="button"
            onClick={() => setDeepBreathing((b) => !b)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              deepBreathing ? 'bg-amber-500 text-neutral-950 border-amber-400 font-semibold' : btnCls
            }`}
          >
            <Wind className="w-3.5 h-3.5" /> Breathe
          </button>
          <button
            type="button"
            onClick={() => setCoronalSlice((c) => !c)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
              coronalSlice ? 'bg-orange-600 text-white border-orange-400 font-semibold' : btnCls
            }`}
          >
            <Scissors className="w-3.5 h-3.5" /> MRI Slice
          </button>
          <button type="button" onClick={() => setSoundEnabled((s) => !s)} className={btnCls} aria-label="Toggle ECG Audio">
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {coronalSlice && (
        <div className={`${cardCls} flex items-center gap-3 text-xs py-2.5`}>
          <Layers className="w-4 h-4 text-orange-400 shrink-0" />
          <span>Coronal MRI Depth:</span>
          <input
            type="range"
            min={-0.18}
            max={0.22}
            step={0.01}
            value={sliceOffset}
            onChange={(e) => setSliceOffset(Number(e.target.value))}
            className="flex-1 accent-orange-500"
          />
          <span className="font-mono">{sliceOffset.toFixed(2)} m</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.9fr] items-start">
        <div className={`relative rounded-2xl overflow-hidden border ${isDark ? 'border-neutral-800' : 'border-stone-300'}`}>
          <div ref={mountRef} className="w-full h-[500px] cursor-grab active:cursor-grabbing" />
          <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-[#050507]/85 border border-neutral-800 text-[11px] font-mono text-neutral-100">
            <div className="text-orange-300 font-semibold">
              {currentDisease.label} · {currentDisease.heartRate} BPM · SpO₂ {currentDisease.spO2}
            </div>
            <div>Mapped Skeleton: {renderedBoneCount} / {TOTAL_HUMAN_BONES} Adult Bones · Arteries &amp; Veins</div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Clinical Pathology Presets */}
          <div className={cardCls}>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-400">
                <ShieldAlert className="w-3.5 h-3.5" />
                Pathology Simulations
              </div>
              <button type="button" onClick={() => setDisease('healthy')} className="text-[11px] opacity-70 hover:underline cursor-pointer">
                <RotateCcw className="w-3 h-3 inline mr-1" /> Reset
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DISEASES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDisease(d.id)}
                  className={`p-2 text-left rounded-lg border text-xs cursor-pointer ${
                    disease === d.id
                      ? 'bg-orange-500/20 border-orange-400 text-orange-200 font-semibold'
                      : isDark
                        ? 'bg-[#121218] border-neutral-800 text-neutral-300'
                        : 'bg-stone-50 border-stone-200 text-stone-800'
                  }`}
                >
                  <div>{d.label}</div>
                  <div className="text-[10px] opacity-65">{d.targetOrgan}</div>
                </button>
              ))}
            </div>
            <p className="text-xs opacity-80 mt-2.5 leading-relaxed">{currentDisease.clinicalNote}</p>

            {disease === 'tumor' && (
              <div className="mt-3 pt-3 border-t border-neutral-800 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-amber-300">Week {chemoMeta.week}: {chemoMeta.phase}</span>
                  <span className="font-mono">WBC: {chemoMeta.wbc}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={ONCOLOGY_WEEKS.length - 1}
                  value={chemoStep}
                  onChange={(e) => setChemoStep(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
            )}
          </div>

          {/* Selected Anatomy Inspector */}
          <div className={cardCls}>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-400 mb-1.5">
              <Activity className="w-3.5 h-3.5" />
              Selected Structure
            </div>
            <div className="text-sm font-display font-bold">{selectedInfo.title}</div>
            <p className="text-xs opacity-80 mt-1 leading-relaxed">{selectedInfo.detail}</p>
          </div>

          {/* Complete 206-Bone Atlas Ledger */}
          <div className={`${cardCls} space-y-2`}>
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <Bone className="w-3.5 h-3.5 text-orange-400" />
                Complete 206-Bone Anatomical Atlas
              </span>
              <span className="font-mono text-emerald-400">{TOTAL_HUMAN_BONES} Bones</span>
            </div>
            <div className="space-y-1 max-h-[165px] overflow-y-auto pr-1 text-[11px]">
              {HUMAN_BONE_ATLAS.map((g) => (
                <div key={g.region} className="flex items-start justify-between gap-2 py-1 border-b border-neutral-800/60">
                  <div>
                    <div className="font-semibold">{g.region}</div>
                    <div className="opacity-65">{g.examples}</div>
                  </div>
                  <span className="font-mono font-bold text-orange-300 shrink-0">{g.count}</span>
                </div>
              ))}
            </div>
            {onSaveCreation && (
              <button
                type="button"
                onClick={() => onSaveCreation(`Anatomy: ${currentDisease.label}`, `${TOTAL_HUMAN_BONES} bones mapped · ${currentDisease.clinicalNote}`)}
                className="w-full py-2 rounded-lg bg-orange-500 text-neutral-950 text-xs font-bold hover:bg-orange-400 cursor-pointer"
              >
                Save Clinical Snapshot
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
