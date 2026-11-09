import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RunRecord } from '../../types/game';
import { sound } from '../../services/audio';

export interface DropFeedback {
  type: 'perfect' | 'slice' | 'gameover' | 'surge';
  height: number;
  score: number;
  combo: number;
  accuracy: number;
  sliceSize?: number;
}

interface ActiveBlockState {
  mesh: THREE.Mesh;
  axis: 'x' | 'z';
  direction: number; // 1 or -1
  speed: number;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: THREE.Color;
}

interface TowerBlock {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
}

interface DebrisItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVy: number;
  rotVz: number;
  alpha: number;
  createdAt: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const BLOCK_HEIGHT = 0.55;
const INITIAL_SIZE = 3.0;
const PERFECT_TOLERANCE = 0.12;
const MAX_SIZE = 3.2;

export class StackEngine {
  private container: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private pmremGenerator: THREE.PMREMGenerator | null = null;

  private isSoftwareGl: boolean = false;
  private animationFrameId: number = 0;
  private syncTimeoutId: number = 0;
  private isRunning: boolean = false;
  private isPaused: boolean = false;

  // Stacking state
  private tower: TowerBlock[] = [];
  private activeBlock: ActiveBlockState | null = null;
  private debrisList: DebrisItem[] = [];
  private sparks: SparkParticle[] = [];
  private backgroundStars: THREE.Points | null = null;

  // Camera tracking
  private cameraTargetY: number = 2.5;
  private currentCameraY: number = 2.5;
  private shakeIntensity: number = 0;

  // Game metrics
  private height: number = 0;
  private score: number = 0;
  private combo: number = 0;
  private maxCombo: number = 0;
  private perfectDrops: number = 0;
  private totalDrops: number = 0;
  private startTime: number = 0;

  // Callbacks
  private onGameOverCb: ((record: RunRecord) => void) | null = null;
  private onFeedbackCb: ((fb: DropFeedback) => void) | null = null;

  // Reusable math objects for GC-free loop
  private readonly _vec3 = new THREE.Vector3();
  private readonly _color = new THREE.Color();

  constructor() {
    this.detectSoftwareGl();
  }

  private detectSoftwareGl() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) {
        this.isSoftwareGl = true;
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.isSoftwareGl = false;
    }
  }

  public init(
    container: HTMLElement,
    onGameOver: (record: RunRecord) => void,
    onFeedback: (fb: DropFeedback) => void
  ) {
    this.container = container;
    this.onGameOverCb = onGameOver;
    this.onFeedbackCb = onFeedback;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Initialize WebGLRenderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // Initialize Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d16);
    this.scene.fog = new THREE.FogExp2(0x090d16, 0.032);

    // Studio Environment map via RoomEnvironment for realistic PBR sheen
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    // Isometric-angled perspective camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.updateCameraPosition(true);

    // Setup Lighting Rig
    this.setupLighting();

    // Setup Background Stars
    this.setupBackground();

    // Setup Ground Pedestal Base
    this.setupBasePedestal();

    // Bind resize
    window.addEventListener('resize', this.handleResize);

    // Start simulation loop
    this.isRunning = true;
    this.loop();
  }

  private setupLighting() {
    if (!this.scene) return;

    // Warm Key Light with directional shadow
    const keyLight = new THREE.DirectionalLight(0xfffaed, 2.2);
    keyLight.position.set(10, 18, 12);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 45;
      const d = 8;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    // Cool Sky / Earth Hemisphere fill light
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 1.4);
    this.scene.add(hemiLight);

    // Cyber Cyan / Magenta rim backlight
    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.3);
    rimLight.position.set(-10, 8, -10);
    this.scene.add(rimLight);
  }

  private setupBasePedestal() {
    if (!this.scene) return;

    const baseGroup = new THREE.Group();
    baseGroup.name = 'pedestal';

    // 1. Dark graphite foundation plinth
    const plinthGeo = new THREE.BoxGeometry(4.2, 0.8, 4.2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.35,
      metalness: 0.6,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.4;
    plinth.receiveShadow = !this.isSoftwareGl;
    baseGroup.add(plinth);

    // 2. Recessed neon conduit border
    const ringGeo = new THREE.BoxGeometry(4.35, 0.08, 4.35);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.8,
      roughness: 0.1,
      metalness: 0.9,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.02;
    baseGroup.add(ring);

    // 3. Anchor corner pillars
    const pylonGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.9, 8);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.2,
      metalness: 0.8,
    });
    const offsets = [
      [-1.9, -1.9],
      [1.9, -1.9],
      [-1.9, 1.9],
      [1.9, 1.9],
    ];
    offsets.forEach(([px, pz]) => {
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      pylon.position.set(px, -0.35, pz);
      baseGroup.add(pylon);
    });

    // 4. Contact shadow plane
    const shadowGeo = new THREE.PlaneGeometry(8, 8);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.79;
    baseGroup.add(shadowPlane);

    this.scene.add(baseGroup);

    // Initial base block on top of pedestal
    this.addBaseBlock();
  }

  private addBaseBlock() {
    if (!this.scene) return;

    const baseColor = this.getTowerColor(0);
    const geo = new THREE.BoxGeometry(INITIAL_SIZE, BLOCK_HEIGHT, INITIAL_SIZE);
    const mat = this.createBlockMaterial(baseColor);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, BLOCK_HEIGHT / 2, 0);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = !this.isSoftwareGl;
    this.scene.add(mesh);

    this.tower.push({
      mesh,
      x: 0,
      y: BLOCK_HEIGHT / 2,
      z: 0,
      width: INITIAL_SIZE,
      depth: INITIAL_SIZE,
      height: BLOCK_HEIGHT,
    });
  }

  private setupBackground() {
    if (!this.scene) return;

    // Atmospheric starry cosmic field
    const count = 350;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = 25 + Math.random() * 35;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.2) * Math.PI;

      positions[i * 3] = radius * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.random() * 80 - 15;
      positions[i * 3 + 2] = radius * Math.cos(phi) * Math.sin(theta);

      // Cyber cyan & warm gold stars
      const isGold = Math.random() > 0.6;
      colors[i * 3] = isGold ? 1.0 : 0.25;
      colors[i * 3 + 1] = isGold ? 0.85 : 0.8;
      colors[i * 3 + 2] = isGold ? 0.5 : 1.0;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.45,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true,
    });

    this.backgroundStars = new THREE.Points(geometry, material);
    this.scene.add(this.backgroundStars);
  }

  public start() {
    this.reset();
    this.spawnNextBlock();
  }

  public reset() {
    if (!this.scene) return;

    // Clear previous tower blocks (keep base block only)
    for (let i = 1; i < this.tower.length; i++) {
      this.scene.remove(this.tower[i].mesh);
      this.tower[i].mesh.geometry.dispose();
      (this.tower[i].mesh.material as THREE.Material).dispose();
    }
    this.tower = [this.tower[0]];

    // Clear active block
    if (this.activeBlock) {
      this.scene.remove(this.activeBlock.mesh);
      this.activeBlock.mesh.geometry.dispose();
      (this.activeBlock.mesh.material as THREE.Material).dispose();
      this.activeBlock = null;
    }

    // Clear debris
    this.debrisList.forEach((d) => {
      this.scene?.remove(d.mesh);
      d.mesh.geometry.dispose();
      (d.mesh.material as THREE.Material).dispose();
    });
    this.debrisList = [];

    // Clear sparks
    this.sparks.forEach((s) => {
      this.scene?.remove(s.mesh);
      s.mesh.geometry.dispose();
      (s.mesh.material as THREE.Material).dispose();
    });
    this.sparks = [];

    // Reset stats
    this.height = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.perfectDrops = 0;
    this.totalDrops = 0;
    this.startTime = Date.now();
    this.cameraTargetY = 2.5;
    this.currentCameraY = 2.5;
    this.shakeIntensity = 0;
  }

  private spawnNextBlock() {
    if (!this.scene || this.tower.length === 0) return;

    const top = this.tower[this.tower.length - 1];
    const nextHeight = this.height + 1;
    const nextY = top.y + BLOCK_HEIGHT;
    const axis = nextHeight % 2 === 1 ? 'x' : 'z';

    const color = this.getTowerColor(nextHeight);
    const geo = new THREE.BoxGeometry(top.width, BLOCK_HEIGHT, top.depth);
    const mat = this.createBlockMaterial(color);
    const mesh = new THREE.Mesh(geo, mat);

    // Initial starting position outside visible tower bounds
    const spawnDistance = 4.2;
    const startX = axis === 'x' ? -spawnDistance : top.x;
    const startZ = axis === 'z' ? -spawnDistance : top.z;
    mesh.position.set(startX, nextY, startZ);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = !this.isSoftwareGl;

    this.scene.add(mesh);

    // Movement speed increases smoothly with tower height
    const speed = 2.2 + Math.min(nextHeight * 0.04, 2.5);

    this.activeBlock = {
      mesh,
      axis,
      direction: 1,
      speed,
      x: startX,
      y: nextY,
      z: startZ,
      width: top.width,
      depth: top.depth,
      height: BLOCK_HEIGHT,
      color,
    };
  }

  public dropBlock(): boolean {
    if (!this.activeBlock || !this.scene || this.tower.length === 0) return false;

    const top = this.tower[this.tower.length - 1];
    const active = this.activeBlock;
    const axis = active.axis;
    this.totalDrops += 1;

    let delta = 0;
    let size = 0;

    if (axis === 'x') {
      delta = active.x - top.x;
      size = top.width;
    } else {
      delta = active.z - top.z;
      size = top.depth;
    }

    const absDelta = Math.abs(delta);

    // Check for PERFECT DROP
    if (absDelta <= PERFECT_TOLERANCE) {
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.perfectDrops += 1;
      this.height += 1;

      // Base score per layer + combo bonus
      const layerScore = 100 + this.combo * 40;
      this.score += layerScore;

      // Snap active block cleanly to top block position
      let finalWidth = top.width;
      let finalDepth = top.depth;

      // Combo Surge: consecutive perfects restore or expand block dimension slightly!
      let triggeredSurge = false;
      if (this.combo >= 3 && (finalWidth < MAX_SIZE || finalDepth < MAX_SIZE)) {
        finalWidth = Math.min(MAX_SIZE, finalWidth + 0.2);
        finalDepth = Math.min(MAX_SIZE, finalDepth + 0.2);
        triggeredSurge = true;
      }

      active.mesh.position.set(top.x, active.y, top.z);
      if (triggeredSurge) {
        active.mesh.geometry.dispose();
        active.mesh.geometry = new THREE.BoxGeometry(finalWidth, BLOCK_HEIGHT, finalDepth);
      }

      // Add to tower
      this.tower.push({
        mesh: active.mesh,
        x: top.x,
        y: active.y,
        z: top.z,
        width: finalWidth,
        depth: finalDepth,
        height: BLOCK_HEIGHT,
      });

      // Sound & feedback
      sound.playPerfect(this.combo);
      if (triggeredSurge) {
        sound.playComboSurge();
      }

      this.triggerSparks(top.x, active.y, top.z, finalWidth, finalDepth, active.color);
      this.shakeIntensity = 0.08;

      this.activeBlock = null;
      this.cameraTargetY = active.y + 2.5;

      const accuracy = Math.round((this.perfectDrops / this.totalDrops) * 100);
      this.onFeedbackCb?.({
        type: triggeredSurge ? 'surge' : 'perfect',
        height: this.height,
        score: this.score,
        combo: this.combo,
        accuracy,
      });

      this.spawnNextBlock();
      return true;
    }

    // Check for Partial Overlap (SLICE)
    const overlap = size - absDelta;

    if (overlap > 0) {
      this.combo = 0; // Combo broken
      this.height += 1;
      this.score += 70; // Standard placement score

      let newWidth = top.width;
      let newDepth = top.depth;
      let newX = top.x;
      let newZ = top.z;

      let debrisWidth = 0;
      let debrisDepth = 0;
      let debrisX = 0;
      let debrisZ = 0;

      if (axis === 'x') {
        newWidth = overlap;
        debrisWidth = absDelta;
        debrisDepth = top.depth;
        debrisZ = active.z;

        if (delta > 0) {
          // Overshot in positive X
          newX = top.x + delta / 2;
          debrisX = newX + newWidth / 2 + debrisWidth / 2;
        } else {
          // Undershot in negative X
          newX = top.x + delta / 2;
          debrisX = newX - newWidth / 2 - debrisWidth / 2;
        }
      } else {
        newDepth = overlap;
        debrisDepth = absDelta;
        debrisWidth = top.width;
        debrisX = active.x;

        if (delta > 0) {
          // Overshot in positive Z
          newZ = top.z + delta / 2;
          debrisZ = newZ + newDepth / 2 + debrisDepth / 2;
        } else {
          // Undershot in negative Z
          newZ = top.z + delta / 2;
          debrisZ = newZ - newDepth / 2 - debrisDepth / 2;
        }
      }

      // Re-create kept block with precise dimensions
      active.mesh.geometry.dispose();
      active.mesh.geometry = new THREE.BoxGeometry(newWidth, BLOCK_HEIGHT, newDepth);
      active.mesh.position.set(newX, active.y, newZ);

      this.tower.push({
        mesh: active.mesh,
        x: newX,
        y: active.y,
        z: newZ,
        width: newWidth,
        depth: newDepth,
        height: BLOCK_HEIGHT,
      });

      // Spawn falling debris with tumble physics
      this.spawnDebris(debrisX, active.y, debrisZ, debrisWidth, debrisDepth, active.color, axis, delta > 0 ? 1 : -1);

      // Sound & feedback
      sound.playSlice();
      this.shakeIntensity = 0.05;

      this.activeBlock = null;
      this.cameraTargetY = active.y + 2.5;

      const accuracy = Math.round((this.perfectDrops / this.totalDrops) * 100);
      this.onFeedbackCb?.({
        type: 'slice',
        height: this.height,
        score: this.score,
        combo: 0,
        accuracy,
        sliceSize: Math.round(debrisWidth || debrisDepth * 10) / 10,
      });

      this.spawnNextBlock();
      return true;
    }

    // Entire block missed! Game Over!
    this.handleGameOver(active, axis, delta > 0 ? 1 : -1);
    return false;
  }

  private handleGameOver(active: ActiveBlockState, axis: 'x' | 'z', dir: number) {
    // Active block tumbles into the void
    this.spawnDebris(active.x, active.y, active.z, active.width, active.depth, active.color, axis, dir * 1.5);
    if (this.scene) {
      this.scene.remove(active.mesh);
      active.mesh.geometry.dispose();
      (active.mesh.material as THREE.Material).dispose();
    }
    this.activeBlock = null;

    sound.playGameOver();
    this.shakeIntensity = 0.2;

    const accuracy = this.totalDrops > 0 ? Math.round((this.perfectDrops / this.totalDrops) * 100) : 0;

    const record: RunRecord = {
      id: `run_${Date.now()}`,
      timestamp: Date.now(),
      height: this.height,
      score: this.score,
      perfectDrops: this.perfectDrops,
      totalDrops: this.totalDrops,
      maxCombo: this.maxCombo,
      accuracy,
      playerName: '',
      isGuest: true,
    };

    this.onFeedbackCb?.({
      type: 'gameover',
      height: this.height,
      score: this.score,
      combo: 0,
      accuracy,
    });

    setTimeout(() => {
      this.onGameOverCb?.(record);
    }, 700);
  }

  private spawnDebris(
    x: number,
    y: number,
    z: number,
    width: number,
    depth: number,
    color: THREE.Color,
    axis: 'x' | 'z',
    direction: number
  ) {
    if (!this.scene || width <= 0.01 || depth <= 0.01) return;

    const geo = new THREE.BoxGeometry(width, BLOCK_HEIGHT, depth);
    const mat = this.createBlockMaterial(color, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = !this.isSoftwareGl;
    this.scene.add(mesh);

    // Initial outward kick and tumble
    const kickSpeed = 1.4;
    const vx = axis === 'x' ? direction * kickSpeed : (Math.random() - 0.5) * 0.4;
    const vz = axis === 'z' ? direction * kickSpeed : (Math.random() - 0.5) * 0.4;

    this.debrisList.push({
      mesh,
      vx,
      vy: 0.5,
      vz,
      rotVx: (Math.random() - 0.5) * 6,
      rotVy: (Math.random() - 0.5) * 4,
      rotVz: (Math.random() - 0.5) * 6,
      alpha: 1.0,
      createdAt: Date.now(),
    });
  }

  private triggerSparks(x: number, y: number, z: number, w: number, d: number, color: THREE.Color) {
    if (!this.scene) return;

    const particleCount = this.isSoftwareGl ? 8 : 22;
    const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);

    for (let i = 0; i < particleCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);

      // Distribute sparks along perimeter
      const side = Math.floor(Math.random() * 4);
      let px = x;
      let pz = z;
      if (side === 0) {
        px = x + (Math.random() - 0.5) * w;
        pz = z + d / 2;
      } else if (side === 1) {
        px = x + (Math.random() - 0.5) * w;
        pz = z - d / 2;
      } else if (side === 2) {
        px = x + w / 2;
        pz = z + (Math.random() - 0.5) * d;
      } else {
        px = x - w / 2;
        pz = z + (Math.random() - 0.5) * d;
      }

      mesh.position.set(px, y + BLOCK_HEIGHT / 2, pz);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 2.2;

      this.sparks.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 1.5 + Math.random() * 2.5,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private createBlockMaterial(color: THREE.Color, isDebris: boolean = false): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.22,
      metalness: 0.75,
      emissive: color,
      emissiveIntensity: 0.15,
      transparent: isDebris,
      opacity: 1.0,
    });
  }

  // Smooth rainbow / synthwave / celestial gradient shifting by height
  private getTowerColor(heightIndex: number): THREE.Color {
    // Cycle hues gracefully every 30 blocks
    const hue = ((heightIndex * 13) % 360) / 360;
    const saturation = 0.85;
    const lightness = 0.58;
    this._color.setHSL(hue, saturation, lightness);
    return this._color.clone();
  }

  private updateCameraPosition(snap: boolean = false) {
    if (!this.camera) return;

    if (snap) {
      this.currentCameraY = this.cameraTargetY;
    } else {
      // Exponential smoothing for silky camera glide
      this.currentCameraY = THREE.MathUtils.damp(this.currentCameraY, this.cameraTargetY, 5.0, 0.016);
    }

    const dist = 7.8;
    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;

    if (this.shakeIntensity > 0.001) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      shakeZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= 0.88;
    }

    this.camera.position.set(dist + shakeX, this.currentCameraY + 6.2 + shakeY, dist + shakeZ);
    this.camera.lookAt(0, this.currentCameraY - 1.2, 0);
  }

  private loop = () => {
    if (!this.isRunning) return;

    const dt = 0.016;

    if (!this.isPaused) {
      // 1. Update Active Block
      if (this.activeBlock) {
        const blk = this.activeBlock;
        const amplitude = 3.6;

        if (blk.axis === 'x') {
          blk.x += blk.direction * blk.speed * dt;
          if (blk.x > amplitude) {
            blk.x = amplitude;
            blk.direction = -1;
          } else if (blk.x < -amplitude) {
            blk.x = -amplitude;
            blk.direction = 1;
          }
          blk.mesh.position.x = blk.x;
        } else {
          blk.z += blk.direction * blk.speed * dt;
          if (blk.z > amplitude) {
            blk.z = amplitude;
            blk.direction = -1;
          } else if (blk.z < -amplitude) {
            blk.z = -amplitude;
            blk.direction = 1;
          }
          blk.mesh.position.z = blk.z;
        }
      }

      // 2. Update Falling Debris Physics
      const gravity = -18.0;
      for (let i = this.debrisList.length - 1; i >= 0; i--) {
        const d = this.debrisList[i];
        d.vy += gravity * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;

        d.mesh.rotation.x += d.rotVx * dt;
        d.mesh.rotation.y += d.rotVy * dt;
        d.mesh.rotation.z += d.rotVz * dt;

        // Fade out
        const age = (Date.now() - d.createdAt) / 1000;
        if (age > 1.2) {
          d.alpha = Math.max(0, 1.0 - (age - 1.2) / 0.8);
          (d.mesh.material as THREE.MeshStandardMaterial).opacity = d.alpha;
        }

        if (d.mesh.position.y < -12 || age > 2.2) {
          this.scene?.remove(d.mesh);
          d.mesh.geometry.dispose();
          (d.mesh.material as THREE.Material).dispose();
          this.debrisList.splice(i, 1);
        }
      }

      // 3. Update Sparks Particles
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        s.vy += -14 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;

        const lifeRatio = s.life / s.maxLife;
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1.0 - lifeRatio);

        if (s.life >= s.maxLife) {
          this.scene?.remove(s.mesh);
          s.mesh.geometry.dispose();
          (s.mesh.material as THREE.Material).dispose();
          this.sparks.splice(i, 1);
        }
      }

      // 4. Update Background subtle rotation
      if (this.backgroundStars) {
        this.backgroundStars.rotation.y += 0.0004;
      }

      // 5. Update Camera
      this.updateCameraPosition();
    }

    // Render Scene
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }

    // Schedule next frame according to Three.js software-WebGL guidelines
    if (this.isSoftwareGl && this.renderer) {
      this.afterDraw(this.loop);
    } else {
      this.animationFrameId = requestAnimationFrame(this.loop);
    }
  };

  private afterDraw(cb: () => void) {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();

    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.syncTimeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.syncTimeoutId = window.setTimeout(cb, 80);
      }
    };
    this.syncTimeoutId = window.setTimeout(poll, 5);
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
  }

  public handleResize = () => {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    this.isRunning = false;
    window.removeEventListener('resize', this.handleResize);

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.syncTimeoutId) {
      clearTimeout(this.syncTimeoutId);
    }

    if (this.pmremGenerator) {
      this.pmremGenerator.dispose();
    }

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
  }
}
