import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RunRecord, GameTheme, ReplayStep } from '../../types/game';
import { THEMES, getThemeTowerColor, getThemeTexture } from '../themes';
import { sound } from '../../services/audio';

export interface DropFeedback {
  type: 'perfect' | 'slice' | 'gameover' | 'surge';
  height: number;
  score: number;
  combo: number;
  accuracy: number;
  sliceSize?: number;
  speed: number;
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

  // Active theme
  private theme: GameTheme = 'magma';
  private keyLight: THREE.DirectionalLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private pedestalConduit: THREE.Mesh | null = null;
  private pedestalPlinth: THREE.Mesh | null = null;

  private isSoftwareGl: boolean = false;
  private animationFrameId: number = 0;
  private syncTimeoutId: number = 0;
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private isReplayMode: boolean = false;

  // Stacking state
  private tower: TowerBlock[] = [];
  private activeBlock: ActiveBlockState | null = null;
  private debrisList: DebrisItem[] = [];
  private sparks: SparkParticle[] = [];
  private backgroundStars: THREE.Points | null = null;
  private recordedSteps: ReplayStep[] = [];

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

  constructor(initialTheme: GameTheme = 'magma') {
    this.theme = initialTheme;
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
    const currentThemeConfig = THEMES[this.theme];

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
    this.scene.background = new THREE.Color(currentThemeConfig.bgHex);
    this.scene.fog = new THREE.FogExp2(currentThemeConfig.fogHex, 0.032);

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

  public setTheme(theme: GameTheme) {
    this.theme = theme;
    const conf = THEMES[theme];
    const newTexture = getThemeTexture(theme);

    // Update existing tower blocks with the new theme texture & PBR settings
    this.tower.forEach((block) => {
      const mat = block.mesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.map = newTexture;
        if (theme === 'dollar') {
          mat.color.setHex(0xffffff);
          mat.roughness = 0.35;
          mat.metalness = 0.25;
          mat.emissive.setHex(0x064e3b);
          mat.emissiveIntensity = 0.15;
        } else {
          mat.roughness = 0.2;
          mat.metalness = 0.8;
          mat.emissiveIntensity = 0.25;
        }
        mat.needsUpdate = true;
      }
    });

    if (this.activeBlock) {
      const mat = this.activeBlock.mesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.map = newTexture;
        if (theme === 'dollar') {
          mat.color.setHex(0xffffff);
          mat.emissive.setHex(0x064e3b);
        }
        mat.needsUpdate = true;
      }
    }

    if (this.scene) {
      this.scene.background = new THREE.Color(conf.bgHex);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(conf.fogHex);
      }
    }

    if (this.keyLight) this.keyLight.color.setHex(conf.keyLightColor);
    if (this.hemiLight) this.hemiLight.color.setHex(conf.fillLightColor);
    if (this.rimLight) this.rimLight.color.setHex(conf.rimLightColor);

    if (this.pedestalPlinth) {
      (this.pedestalPlinth.material as THREE.MeshStandardMaterial).color.setHex(conf.plinthColor);
    }

    if (this.pedestalConduit) {
      const mat = this.pedestalConduit.material as THREE.MeshStandardMaterial;
      mat.color.setHex(conf.conduitColor);
      mat.emissive.setHex(conf.conduitEmissive);
    }

    sound.playThemeSwitch(theme);
  }

  private setupLighting() {
    if (!this.scene) return;
    const conf = THEMES[this.theme];

    // Key Light
    this.keyLight = new THREE.DirectionalLight(conf.keyLightColor, 2.4);
    this.keyLight.position.set(10, 18, 12);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.width = 1024;
      this.keyLight.shadow.mapSize.height = 1024;
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 45;
      const d = 8;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    // Fill Light
    this.hemiLight = new THREE.HemisphereLight(conf.fillLightColor, 0x090d16, 1.2);
    this.scene.add(this.hemiLight);

    // Rim Light
    this.rimLight = new THREE.DirectionalLight(conf.rimLightColor, 1.8);
    this.rimLight.position.set(-10, 8, -10);
    this.scene.add(this.rimLight);
  }

  private setupBasePedestal() {
    if (!this.scene) return;
    const conf = THEMES[this.theme];

    const baseGroup = new THREE.Group();
    baseGroup.name = 'pedestal';

    // 1. Base foundation plinth
    const plinthGeo = new THREE.BoxGeometry(4.2, 0.8, 4.2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: conf.plinthColor,
      roughness: 0.35,
      metalness: 0.7,
    });
    this.pedestalPlinth = new THREE.Mesh(plinthGeo, plinthMat);
    this.pedestalPlinth.position.y = -0.4;
    this.pedestalPlinth.receiveShadow = !this.isSoftwareGl;
    baseGroup.add(this.pedestalPlinth);

    // 2. Glowing conduit border
    const ringGeo = new THREE.BoxGeometry(4.35, 0.09, 4.35);
    const ringMat = new THREE.MeshStandardMaterial({
      color: conf.conduitColor,
      emissive: conf.conduitEmissive,
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.8,
    });
    this.pedestalConduit = new THREE.Mesh(ringGeo, ringMat);
    this.pedestalConduit.position.y = 0.02;
    baseGroup.add(this.pedestalConduit);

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

    const count = 350;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const conf = THEMES[this.theme];

    for (let i = 0; i < count; i++) {
      const radius = 25 + Math.random() * 35;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.2) * Math.PI;

      positions[i * 3] = radius * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.random() * 80 - 15;
      positions[i * 3 + 2] = radius * Math.cos(phi) * Math.sin(theta);

      const colorHex = conf.particleColors[Math.floor(Math.random() * conf.particleColors.length)];
      const c = new THREE.Color(colorHex);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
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
    this.isReplayMode = false;
    this.reset();
    this.spawnNextBlock();
  }

  public reset() {
    if (!this.scene) return;

    for (let i = 1; i < this.tower.length; i++) {
      this.scene.remove(this.tower[i].mesh);
      this.tower[i].mesh.geometry.dispose();
      (this.tower[i].mesh.material as THREE.Material).dispose();
    }
    this.tower = [this.tower[0]];

    if (this.activeBlock) {
      this.scene.remove(this.activeBlock.mesh);
      this.activeBlock.mesh.geometry.dispose();
      (this.activeBlock.mesh.material as THREE.Material).dispose();
      this.activeBlock = null;
    }

    this.debrisList.forEach((d) => {
      this.scene?.remove(d.mesh);
      d.mesh.geometry.dispose();
      (d.mesh.material as THREE.Material).dispose();
    });
    this.debrisList = [];

    this.sparks.forEach((s) => {
      this.scene?.remove(s.mesh);
      s.mesh.geometry.dispose();
      (s.mesh.material as THREE.Material).dispose();
    });
    this.sparks = [];

    this.recordedSteps = [];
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

  // Progressive speed scaling formula requested by user
  private calculateSpeed(floor: number): number {
    return 2.3 + Math.pow(floor, 0.65) * 0.28;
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

    const spawnDistance = 4.2;
    const startX = axis === 'x' ? -spawnDistance : top.x;
    const startZ = axis === 'z' ? -spawnDistance : top.z;
    mesh.position.set(startX, nextY, startZ);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = !this.isSoftwareGl;

    this.scene.add(mesh);

    const speed = this.calculateSpeed(nextHeight);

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
    if (!this.activeBlock || !this.scene || this.tower.length === 0 || this.isReplayMode) return false;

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

    // PERFECT DROP
    if (absDelta <= PERFECT_TOLERANCE) {
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.perfectDrops += 1;
      this.height += 1;

      const layerScore = 100 + this.combo * 40;
      this.score += layerScore;

      let finalWidth = top.width;
      let finalDepth = top.depth;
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

      this.tower.push({
        mesh: active.mesh,
        x: top.x,
        y: active.y,
        z: top.z,
        width: finalWidth,
        depth: finalDepth,
        height: BLOCK_HEIGHT,
      });

      // Record step for Replay
      this.recordedSteps.push({
        floor: this.height,
        axis,
        x: top.x,
        y: active.y,
        z: top.z,
        width: finalWidth,
        depth: finalDepth,
        isPerfect: true,
        score: this.score,
        combo: this.combo,
      });

      sound.playPerfect(this.combo);
      if (triggeredSurge) sound.playComboSurge();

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
        speed: active.speed,
      });

      this.spawnNextBlock();
      return true;
    }

    // PARTIAL OVERLAP (SLICE)
    const overlap = size - absDelta;

    if (overlap > 0) {
      this.combo = 0;
      this.height += 1;
      this.score += 70;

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
          newX = top.x + delta / 2;
          debrisX = newX + newWidth / 2 + debrisWidth / 2;
        } else {
          newX = top.x + delta / 2;
          debrisX = newX - newWidth / 2 - debrisWidth / 2;
        }
      } else {
        newDepth = overlap;
        debrisDepth = absDelta;
        debrisWidth = top.width;
        debrisX = active.x;

        if (delta > 0) {
          newZ = top.z + delta / 2;
          debrisZ = newZ + newDepth / 2 + debrisDepth / 2;
        } else {
          newZ = top.z + delta / 2;
          debrisZ = newZ - newDepth / 2 - debrisDepth / 2;
        }
      }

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

      // Record step for Replay
      this.recordedSteps.push({
        floor: this.height,
        axis,
        x: newX,
        y: active.y,
        z: newZ,
        width: newWidth,
        depth: newDepth,
        isPerfect: false,
        score: this.score,
        combo: 0,
      });

      this.spawnDebris(debrisX, active.y, debrisZ, debrisWidth, debrisDepth, active.color, axis, delta > 0 ? 1 : -1);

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
        speed: active.speed,
      });

      this.spawnNextBlock();
      return true;
    }

    // GAME OVER
    this.handleGameOver(active, axis, delta > 0 ? 1 : -1);
    return false;
  }

  private handleGameOver(active: ActiveBlockState, axis: 'x' | 'z', dir: number) {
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
      theme: this.theme,
      isGuest: true,
      replaySteps: [...this.recordedSteps],
    };

    this.onFeedbackCb?.({
      type: 'gameover',
      height: this.height,
      score: this.score,
      combo: 0,
      accuracy,
      speed: active.speed,
    });

    setTimeout(() => {
      this.onGameOverCb?.(record);
    }, 700);
  }

  // REPLAY ENGINE: Place a floor during replay playback
  public placeReplayStep(step: ReplayStep) {
    if (!this.scene) return;
    this.isReplayMode = true;

    const color = this.getTowerColor(step.floor);
    const geo = new THREE.BoxGeometry(step.width, BLOCK_HEIGHT, step.depth);
    const mat = this.createBlockMaterial(color);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(step.x, step.y, step.z);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = !this.isSoftwareGl;

    this.scene.add(mesh);
    this.tower.push({
      mesh,
      x: step.x,
      y: step.y,
      z: step.z,
      width: step.width,
      depth: step.depth,
      height: BLOCK_HEIGHT,
    });

    if (step.isPerfect) {
      sound.playPerfect(step.combo);
      this.triggerSparks(step.x, step.y, step.z, step.width, step.depth, color);
    } else {
      sound.playSlice();
    }

    this.height = step.floor;
    this.score = step.score;
    this.combo = step.combo;
    this.cameraTargetY = step.y + 2.5;
  }

  public prepareForReplay() {
    this.isReplayMode = true;
    this.reset();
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
    const conf = THEMES[this.theme];

    for (let i = 0; i < particleCount; i++) {
      const sparkHex = conf.particleColors[Math.floor(Math.random() * conf.particleColors.length)];
      const mat = new THREE.MeshBasicMaterial({
        color: sparkHex,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(geo, mat);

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
        vy: 2.0 + Math.random() * 2.8,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
      });
    }
  }

  private createBlockMaterial(color: THREE.Color, isDebris: boolean = false): THREE.MeshStandardMaterial {
    const tex = getThemeTexture(this.theme);
    const isDollar = this.theme === 'dollar';

    return new THREE.MeshStandardMaterial({
      color: isDollar ? 0xffffff : color,
      map: tex,
      roughness: isDollar ? 0.35 : 0.25,
      metalness: isDollar ? 0.25 : 0.75,
      emissive: isDollar ? 0x064e3b : color,
      emissiveIntensity: isDollar ? 0.15 : 0.3,
      transparent: isDebris,
      opacity: 1.0,
    });
  }

  private getTowerColor(heightIndex: number): THREE.Color {
    return getThemeTowerColor(this.theme, heightIndex, this._color);
  }

  private updateCameraPosition(snap: boolean = false) {
    if (!this.camera) return;

    if (snap) {
      this.currentCameraY = this.cameraTargetY;
    } else {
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
      if (this.activeBlock && !this.isReplayMode) {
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
