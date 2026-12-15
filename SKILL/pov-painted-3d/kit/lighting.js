// Measured 4-Mood Lighting & Practical Light Controller
// Calibrated directly to the 6-video Lockdown quantitative targets:
//   daylight : ~62 lum, ~5% shadow, ~24% sat
//   lockdown : ~24 lum, ~70% shadow, ~48% sat (deep indigo + practical lights)
//   hallway  : ~56 lum wide / ~31 CU, high contrast backlit silhouette + red radio LED
//   exterior : ~61 lum fresh grass/sky -> twist: ~43 lum, desaturated cold slate
import * as THREE from "three";

export const MOOD_PRESETS = {
  daylight: {
    bg: 0xdad7cc,
    fogColor: 0xdad7cc,
    fogDensity: 0.005,
    ambColor: 0xfaf7ef,
    ambInt: 2.35,
    hemiSky: 0xfffef8,
    hemiGround: 0xc8ced8,
    hemiInt: 2.65,
    keyColor: 0xfff9ec,
    keyInt: 2.15,
    keyPos: [-2.8, 5.6, 3.8],
    fillColor: 0xe8f1ff,
    fillInt: 1.25,
    exposure: 1.18,
    saturation: 0.84,
    contrast: 0.96,
    vignette: 0.09,
    tint: 0xffffff,
    darkEyeBoost: 0.0,
  },
  lockdown: {
    bg: 0x333c60,
    fogColor: 0x333c60,
    fogDensity: 0.013,
    ambColor: 0x727eb3,
    ambInt: 2.45,
    hemiSky: 0x8292cc,
    hemiGround: 0x545e8e,
    hemiInt: 2.35,
    keyColor: 0x8898d4,
    keyInt: 0.72,
    keyPos: [3.8, 3.2, 2.0],
    fillColor: 0x6270a8,
    fillInt: 0.58,
    exposure: 1.06,
    saturation: 0.72,
    contrast: 1.02,
    vignette: 0.24,
    tint: 0xe0e4f6,
    darkEyeBoost: 0.36,
  },
  hallway: {
    bg: 0xc8d4e6,
    fogColor: 0xbbc9de,
    fogDensity: 0.008,
    ambColor: 0xd0def2,
    ambInt: 1.55,
    hemiSky: 0xeaf2ff,
    hemiGround: 0x9aa8c2,
    hemiInt: 2.15,
    keyColor: 0xf7faff,
    keyInt: 1.65,
    keyPos: [0.0, 4.8, -10.0],
    fillColor: 0xc0d2ee,
    fillInt: 0.90,
    exposure: 1.08,
    saturation: 0.86,
    contrast: 1.16,
    vignette: 0.20,
    tint: 0xf4f8ff,
    darkEyeBoost: 0.16,
  },
  exterior: {
    bg: 0x95c9f2,
    fogColor: 0xc2e1fa,
    fogDensity: 0.004,
    ambColor: 0xe4f3ff,
    ambInt: 1.35,
    hemiSky: 0xeaf6ff,
    hemiGround: 0x7ec66a,
    hemiInt: 2.05,
    keyColor: 0xfff8e6,
    keyInt: 2.10,
    keyPos: [8.0, 13.0, 9.0],
    fillColor: 0xd4e8ff,
    fillInt: 0.65,
    exposure: 1.05,
    saturation: 1.02,
    contrast: 1.02,
    vignette: 0.10,
    tint: 0xffffff,
    darkEyeBoost: 0.0,
  },
  twist: {
    bg: 0x788594,
    fogColor: 0x6e7b8a,
    fogDensity: 0.011,
    ambColor: 0x94a0ae,
    ambInt: 0.95,
    hemiSky: 0xb6c2cf,
    hemiGround: 0x5c6775,
    hemiInt: 1.45,
    keyColor: 0xd4dde8,
    keyInt: 1.15,
    keyPos: [4.0, 9.0, 6.0],
    fillColor: 0x8694a4,
    fillInt: 0.50,
    exposure: 0.82,
    saturation: 0.52,
    contrast: 1.04,
    vignette: 0.40,
    tint: 0xd8e2ec,
    darkEyeBoost: 0.10,
  },
  warmNight: {
    bg: 0x2a2320,
    fogColor: 0x2c2420,
    fogDensity: 0.012,
    ambColor: 0xb09986,
    ambInt: 1.55,
    hemiSky: 0xffd9b0,
    hemiGround: 0x52453d,
    hemiInt: 1.85,
    keyColor: 0xffcf94,
    keyInt: 1.25,
    keyPos: [-2.5, 3.6, 2.5],
    fillColor: 0x6c7aa6,
    fillInt: 0.55,
    exposure: 1.05,
    saturation: 0.68,
    contrast: 1.03,
    vignette: 0.22,
    tint: 0xfff2e4,
    darkEyeBoost: 0.18,
  },
  sunset: {
    bg: 0xd67c52,
    fogColor: 0xc26e58,
    fogDensity: 0.008,
    ambColor: 0xe69f7a,
    ambInt: 1.55,
    hemiSky: 0xffa66b,
    hemiGround: 0x513b66,
    hemiInt: 2.05,
    keyColor: 0xff8c42,
    keyInt: 2.15,
    keyPos: [-8.0, 5.2, 6.0],
    fillColor: 0x7c5ca6,
    fillInt: 0.72,
    exposure: 1.02,
    saturation: 1.06,
    contrast: 1.06,
    vignette: 0.18,
    tint: 0xffe6d8,
    darkEyeBoost: 0.04,
  },
  neon: {
    bg: 0x161c36,
    fogColor: 0x1a2040,
    fogDensity: 0.014,
    ambColor: 0x6278b0,
    ambInt: 1.55,
    hemiSky: 0x62c4e8,
    hemiGround: 0x5a2d5e,
    hemiInt: 1.75,
    keyColor: 0x8be4ff,
    keyInt: 0.95,
    keyPos: [2.5, 4.2, 2.0],
    fillColor: 0xff5c9a,
    fillInt: 0.78,
    exposure: 1.05,
    saturation: 1.02,
    contrast: 1.06,
    vignette: 0.24,
    tint: 0xe6eeff,
    darkEyeBoost: 0.22,
  },
  emergency: {
    bg: 0x261016,
    fogColor: 0x2c1218,
    fogDensity: 0.018,
    ambColor: 0x8a3440,
    ambInt: 1.45,
    hemiSky: 0xd94252,
    hemiGround: 0x331218,
    hemiInt: 1.55,
    keyColor: 0xff3b4e,
    keyInt: 1.15,
    keyPos: [0.0, 3.8, 1.5],
    fillColor: 0x542230,
    fillInt: 0.45,
    exposure: 1.02,
    saturation: 0.94,
    contrast: 1.08,
    vignette: 0.34,
    tint: 0xffd8de,
    darkEyeBoost: 0.30,
  },
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();

export function createLighting(engine) {
  const { scene, setPost } = engine;

  const fog = new THREE.FogExp2(0xd8d5ca, 0.006);
  scene.fog = fog;

  const amb = new THREE.AmbientLight(0xf7f4eb, 1.05);
  scene.add(amb);

  const hemi = new THREE.HemisphereLight(0xfffdf5, 0xb6becb, 1.95);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff4de, 1.02);
  key.position.set(-3.5, 6.2, 4.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 28;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.025;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdbe8ff, 0.30);
  fill.position.set(5.0, 2.5, 2.0);
  scene.add(fill);

  // Practical 1: Sweeping Red/Blue Police Siren Lights (outside right classroom blinds)
  const sirenRed = new THREE.PointLight(0xff2244, 0, 14, 1.4);
  sirenRed.position.set(4.5, 2.2, 0.2);
  scene.add(sirenRed);

  const sirenBlue = new THREE.PointLight(0x1e62ff, 0, 14, 1.4);
  sirenBlue.position.set(4.5, 2.2, -1.6);
  scene.add(sirenBlue);

  // Practical 2: Under-door warm-white hallway light beam
  const doorSpot = new THREE.SpotLight(0xfff1d0, 0, 7.2, Math.PI * 0.42, 0.68, 1.3);
  doorSpot.position.set(0.8, 0.08, -4.65);
  doorSpot.target.position.set(0.8, 0.02, -0.4);
  doorSpot.castShadow = true;
  doorSpot.shadow.mapSize.set(1024, 1024);
  doorSpot.shadow.bias = -0.001;
  scene.add(doorSpot);
  scene.add(doorSpot.target);

  // Practical 3: POV Phone Screen Practical Bounce Light
  const phoneLight = new THREE.PointLight(0x88c0ff, 0, 1.8, 1.7);
  scene.add(phoneLight);

  // Practical 4: Police Radio Blinking Red LED
  const radioLight = new THREE.PointLight(0xff2036, 0, 2.8, 1.7);
  scene.add(radioLight);

  // Practical 5: Hallway EXIT Double-Door Blinding Backlight
  const exitBacklight = new THREE.SpotLight(0xdceeff, 0, 18.0, Math.PI * 0.45, 0.55, 1.0);
  exitBacklight.position.set(0, 1.5, -18.8);
  exitBacklight.target.position.set(0, 0.2, -5.0);
  scene.add(exitBacklight);
  scene.add(exitBacklight.target);

  let currentDarkEyeBoost = 0;

  function applyMoodBlend(moodA, moodB = moodA, alpha = 0) {
    const A = MOOD_PRESETS[moodA] || MOOD_PRESETS.daylight;
    const B = MOOD_PRESETS[moodB] || A;
    const k = Math.max(0, Math.min(1, alpha));
    const lerp = (a, b) => a + (b - a) * k;

    _cA.setHex(A.bg).lerp(_cB.setHex(B.bg), k);
    scene.background.copy(_cA);

    _cA.setHex(A.fogColor).lerp(_cB.setHex(B.fogColor), k);
    fog.color.copy(_cA);
    fog.density = lerp(A.fogDensity, B.fogDensity);

    amb.color.setHex(A.ambColor).lerp(_cB.setHex(B.ambColor), k);
    amb.intensity = lerp(A.ambInt, B.ambInt);

    hemi.color.setHex(A.hemiSky).lerp(_cB.setHex(B.hemiSky), k);
    hemi.groundColor.setHex(A.hemiGround).lerp(_cB.setHex(B.hemiGround), k);
    hemi.intensity = lerp(A.hemiInt, B.hemiInt);

    key.color.setHex(A.keyColor).lerp(_cB.setHex(B.keyColor), k);
    key.intensity = lerp(A.keyInt, B.keyInt);
    key.position.set(
      lerp(A.keyPos[0], B.keyPos[0]),
      lerp(A.keyPos[1], B.keyPos[1]),
      lerp(A.keyPos[2], B.keyPos[2])
    );

    fill.color.setHex(A.fillColor).lerp(_cB.setHex(B.fillColor), k);
    fill.intensity = lerp(A.fillInt, B.fillInt);

    _cA.setHex(A.tint).lerp(_cB.setHex(B.tint), k);
    setPost({
      exposure: lerp(A.exposure, B.exposure),
      saturation: lerp(A.saturation, B.saturation),
      contrast: lerp(A.contrast, B.contrast),
      vignette: lerp(A.vignette, B.vignette),
      tint: _cA,
    });

    currentDarkEyeBoost = lerp(A.darkEyeBoost, B.darkEyeBoost);
    return currentDarkEyeBoost;
  }

  /**
   * Simulates the iconic 3-frame fluorescent light-switch snap from daylight -> lockdown.
   * Returns ceiling panel emissive multiplier (0..1) and applies blended mood.
   */
  function applyLightSnap(t, snapTime) {
    const dt = t - snapTime;
    if (dt < 0) {
      applyMoodBlend("daylight");
      return 1.0;
    }
    if (dt < 0.035) {
      applyMoodBlend("daylight", "lockdown", 0.85);
      return 0.12;
    }
    if (dt < 0.07) {
      applyMoodBlend("daylight", "lockdown", 0.25);
      return 0.72;
    }
    applyMoodBlend("lockdown");
    return 0.0;
  }

  function setSirens(intensity, t, posRightX = 4.3, zCenter = -0.6) {
    if (intensity <= 0.001) {
      sirenRed.intensity = 0;
      sirenBlue.intensity = 0;
      return;
    }
    const wave = Math.sin(t * Math.PI * 2 * 1.45);
    const rAmp = Math.pow(Math.max(0, wave), 1.6);
    const bAmp = Math.pow(Math.max(0, -wave), 1.6);
    sirenRed.position.set(posRightX, 2.1, zCenter + 1.0 + Math.sin(t * 2.2) * 0.6);
    sirenBlue.position.set(posRightX, 2.1, zCenter - 1.0 - Math.sin(t * 2.2) * 0.6);
    sirenRed.intensity = intensity * (0.35 + rAmp * 5.2);
    sirenBlue.intensity = intensity * (0.35 + bAmp * 5.2);
  }

  function setDoorUnderglow(intensity, doorPos = [1.05, 0.08, -4.62], targetPos = [1.05, 0.02, -0.5]) {
    doorSpot.position.set(...doorPos);
    doorSpot.target.position.set(...targetPos);
    doorSpot.intensity = intensity * 4.4;
  }

  function setPhoneLight(worldPos, intensity) {
    if (worldPos) phoneLight.position.copy(worldPos);
    phoneLight.intensity = intensity * 1.8;
  }

  function setRadioLight(pos, t, active = true) {
    if (!active) {
      radioLight.intensity = 0;
      return 0;
    }
    radioLight.position.set(pos[0], pos[1], pos[2]);
    const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.25), 2.2);
    radioLight.intensity = 2.6 * pulse;
    return pulse;
  }

  function setExitBacklight(intensity, doorPos = [0, 1.5, -18.8], targetPos = [0, 0.2, -5.0]) {
    exitBacklight.position.set(...doorPos);
    exitBacklight.target.position.set(...targetPos);
    exitBacklight.intensity = intensity * 6.5;
  }

  // Practical 6: Emergency Red Overhead Strobe (bunker / sci-fi / elevator / alarm)
  const emergencyLight = new THREE.PointLight(0xff2838, 0, 14, 1.4);
  emergencyLight.position.set(0, 2.9, 0);
  scene.add(emergencyLight);

  function setEmergencyStrobe(intensity, t, pos = [0, 2.8, 0]) {
    emergencyLight.position.set(pos[0], pos[1], pos[2]);
    const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.1), 2.0);
    emergencyLight.intensity = intensity * 5.0 * pulse;
  }

  function registerMood(name, cfg) {
    MOOD_PRESETS[name] = { ...MOOD_PRESETS.daylight, ...cfg };
  }

  return {
    amb,
    hemi,
    key,
    fill,
    fog,
    sirenRed,
    sirenBlue,
    doorSpot,
    phoneLight,
    radioLight,
    exitBacklight,
    emergencyLight,
    applyMoodBlend,
    applyLightSnap,
    setSirens,
    setDoorUnderglow,
    setPhoneLight,
    setRadioLight,
    setExitBacklight,
    setEmergencyStrobe,
    registerMood,
    getDarkEyeBoost: () => currentDarkEyeBoost,
  };
}
