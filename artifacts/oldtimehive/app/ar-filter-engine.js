// Oldtime AR Filter Engine: MediaPipe FaceMesh (v0.16+) + Three.js (v0.187+) 3D AR Integration
// Reuses MediaPipe for real-time 3D facial tracking & landmarks and Three.js for high-performance 3D accessories (Glasses, Crown, Dog Ears, Wireframe Mesh, Halo).

import * as THREE from "three";
import { FaceMesh } from "@mediapipe/face_mesh";

export const AR_3D_FILTERS = [
  { id: "none", name: "Normal", icon: "✨", desc: "No 3D AR accessory" },
  { id: "glasses", name: "Cyber Glasses", icon: "🕶️", desc: "Sleek metallic 3D sunglasses" },
  { id: "crown", name: "Golden Crown", icon: "👑", desc: "Royal 3D crown with gems" },
  { id: "dog-ears", name: "Puppy Ears", icon: "🐶", desc: "Playful 3D puppy ears & nose" },
  { id: "wireframe", name: "Neon Mesh", icon: "🌐", desc: "Glowing 3D face landmarker mesh" },
  { id: "halo", name: "Angel Halo", icon: "😇", desc: "Floating 3D gold angel ring" },
];

export class OldtimeARFilterEngine {
  constructor(videoElement, canvasElement, containerElement) {
    this.video = videoElement;
    this.canvas = canvasElement;
    this.container = containerElement;
    this.activeFilterId = "none";
    this.isRunning = false;
    this.faceMesh = null;
    this.threeScene = null;
    this.threeCamera = null;
    this.threeRenderer = null;
    this.arGroup = null;
    this.animationFrameId = null;
    this.lastLandmarks = null;
    this.meshObjects = {};
  }

  async init() {
    if (this.isRunning) return;

    // 1. Setup Three.js Scene, Camera, Renderer
    const width = this.container?.clientWidth || window.innerWidth;
    const height = this.container?.clientHeight || window.innerHeight;

    this.threeScene = new THREE.Scene();
    this.threeCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.threeCamera.position.z = 5;

    this.threeRenderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    });
    this.threeRenderer.setSize(width, height);
    this.threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Add ambient & directional studio lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    this.threeScene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff8ee, 1.8);
    dirLight.position.set(2, 4, 3);
    this.threeScene.add(dirLight);

    this.arGroup = new THREE.Group();
    this.threeScene.add(this.arGroup);

    // Build 3D models for accessories
    this.build3DModels();

    // 2. Setup MediaPipe FaceMesh
    try {
      this.faceMesh = new FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
      });

      this.faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });

      this.faceMesh.onResults((results) => {
        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
          this.lastLandmarks = results.multiFaceLandmarks[0];
          this.update3DTransform(this.lastLandmarks);
        } else {
          this.lastLandmarks = null;
          if (this.arGroup) this.arGroup.visible = false;
        }
      });
    } catch (err) {
      console.warn("MediaPipe FaceMesh init fallback:", err);
    }

    this.isRunning = true;
    this.startRenderLoop();
  }

  build3DModels() {
    this.meshObjects = {};

    // --- 1. Glasses ---
    const glassesGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.9, roughness: 0.1 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, metalness: 0.2, roughness: 0.1, transmission: 0.6, opacity: 0.8, transparent: true });

    // Left & Right rims
    const rimGeom = new THREE.TorusGeometry(0.22, 0.03, 16, 32);
    const leftRim = new THREE.Mesh(rimGeom, frameMat);
    leftRim.position.set(-0.32, 0, 0);
    const rightRim = new THREE.Mesh(rimGeom, frameMat);
    rightRim.position.set(0.32, 0, 0);

    // Bridge
    const bridgeGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8);
    bridgeGeom.rotateZ(Math.PI / 2);
    const bridge = new THREE.Mesh(bridgeGeom, frameMat);
    bridge.position.set(0, 0.08, 0);

    // Lenses
    const lensGeom = new THREE.CircleGeometry(0.21, 32);
    const leftLens = new THREE.Mesh(lensGeom, lensMat);
    leftLens.position.set(-0.32, 0, 0.01);
    const rightLens = new THREE.Mesh(lensGeom, lensMat);
    rightLens.position.set(0.32, 0, 0.01);

    glassesGroup.add(leftRim, rightRim, bridge, leftLens, rightLens);
    glassesGroup.visible = false;
    this.arGroup.add(glassesGroup);
    this.meshObjects.glasses = glassesGroup;

    // --- 2. Golden Crown ---
    const crownGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.95, roughness: 0.15 });
    const gemMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, roughness: 0.2 });

    const bandGeom = new THREE.CylinderGeometry(0.55, 0.6, 0.35, 16, 1, true);
    const band = new THREE.Mesh(bandGeom, goldMat);
    crownGroup.add(band);

    // Spikes & gems
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spikeGeom = new THREE.ConeGeometry(0.12, 0.38, 4);
      const spike = new THREE.Mesh(spikeGeom, goldMat);
      spike.position.set(Math.cos(angle) * 0.55, 0.32, Math.sin(angle) * 0.55);
      spike.rotation.y = angle;
      crownGroup.add(spike);

      if (i % 2 === 0) {
        const gemGeom = new THREE.SphereGeometry(0.06, 16, 16);
        const gem = new THREE.Mesh(gemGeom, gemMat);
        gem.position.set(Math.cos(angle) * 0.57, 0.05, Math.sin(angle) * 0.57);
        crownGroup.add(gem);
      }
    }
    crownGroup.position.set(0, 0.85, -0.1);
    crownGroup.visible = false;
    this.arGroup.add(crownGroup);
    this.meshObjects.crown = crownGroup;

    // --- 3. Puppy Dog Ears ---
    const dogGroup = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
    const innerFurMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });

    const earGeom = new THREE.ConeGeometry(0.22, 0.7, 16);
    earGeom.translate(0, 0.35, 0);

    const leftEar = new THREE.Mesh(earGeom, furMat);
    leftEar.position.set(-0.65, 0.75, -0.2);
    leftEar.rotation.z = -0.4;
    leftEar.rotation.x = -0.3;

    const rightEar = new THREE.Mesh(earGeom, furMat);
    rightEar.position.set(0.65, 0.75, -0.2);
    rightEar.rotation.z = 0.4;
    rightEar.rotation.x = -0.3;

    // Nose
    const noseGeom = new THREE.SphereGeometry(0.12, 16, 16);
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.2 });
    const nose = new THREE.Mesh(noseGeom, noseMat);
    nose.position.set(0, -0.12, 0.28);
    nose.scale.set(1.2, 0.9, 1);

    dogGroup.add(leftEar, rightEar, nose);
    dogGroup.visible = false;
    this.arGroup.add(dogGroup);
    this.meshObjects["dog-ears"] = dogGroup;

    // --- 4. Wireframe Neon Mesh ---
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.6 });
    const sphereGeom = new THREE.SphereGeometry(0.9, 24, 24);
    const wireMesh = new THREE.Mesh(sphereGeom, wireMat);
    wireMesh.visible = false;
    this.arGroup.add(wireMesh);
    this.meshObjects.wireframe = wireMesh;

    // --- 5. Angel Halo ---
    const haloGroup = new THREE.Group();
    const haloMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.8, roughness: 0.1 });
    const haloGeom = new THREE.TorusGeometry(0.45, 0.05, 16, 48);
    const haloRing = new THREE.Mesh(haloGeom, haloMat);
    haloRing.rotation.x = Math.PI / 2;
    haloGroup.add(haloRing);
    haloGroup.position.set(0, 1.2, 0);
    haloGroup.visible = false;
    this.arGroup.add(haloGroup);
    this.meshObjects.halo = haloGroup;
  }

  setFilter(filterId) {
    this.activeFilterId = filterId;
    for (const [key, obj] of Object.entries(this.meshObjects)) {
      obj.visible = (key === filterId);
    }
  }

  update3DTransform(landmarks) {
    if (!landmarks || !this.arGroup) return;

    // Extract key landmarks for stable 3D pose estimation
    // Nose tip: 1, Left eye outer: 33, Right eye outer: 263, Chin: 152
    const nose = landmarks[1];
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    const chin = landmarks[152];

    if (!nose || !leftEye || !rightEye || !chin) return;

    // Map normalized MediaPipe coordinates (0..1) to 3D world space
    const nx = (0.5 - nose.x) * 3.5;
    const ny = (0.5 - nose.y) * -3.5;
    const nz = (nose.z || 0) * -2.0;

    this.arGroup.position.set(nx, ny, nz);

    // Compute head rotation angle from eyes
    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    const roll = Math.atan2(dy, dx);
    this.arGroup.rotation.z = -roll;

    const scale = Math.max(0.6, Math.min(2.2, 1.0 / Math.abs(dx * 2.5)));
    this.arGroup.scale.set(scale, scale, scale);

    this.arGroup.visible = (this.activeFilterId !== "none");
  }

  startRenderLoop() {
    let lastVideoTime = 0;

    const loop = async () => {
      if (!this.isRunning) return;

      if (this.video && this.video.readyState >= 2 && this.video.currentTime !== lastVideoTime) {
        lastVideoTime = this.video.currentTime;
        if (this.faceMesh) {
          try {
            await this.faceMesh.send({ image: this.video });
          } catch {}
        }
      }

      if (this.threeRenderer && this.threeScene && this.threeCamera) {
        // Floating halo / crown animation
        const t = Date.now() * 0.003;
        if (this.meshObjects.halo && this.meshObjects.halo.visible) {
          this.meshObjects.halo.position.y = 1.2 + Math.sin(t) * 0.08;
          this.meshObjects.halo.rotation.y = t * 0.5;
        }
        if (this.meshObjects.crown && this.meshObjects.crown.visible) {
          this.meshObjects.crown.rotation.y = Math.sin(t * 0.5) * 0.15;
        }

        this.threeRenderer.render(this.threeScene, this.threeCamera);
      }

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  resize(width, height) {
    if (!this.threeRenderer || !this.threeCamera) return;
    this.threeCamera.aspect = width / height;
    this.threeCamera.updateProjectionMatrix();
    this.threeRenderer.setSize(width, height);
  }

  dispose() {
    this.isRunning = false;
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    if (this.threeRenderer) {
      this.threeRenderer.dispose();
      this.threeRenderer = null;
    }
    this.faceMesh = null;
  }
}
