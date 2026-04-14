// lib/ThreeSceneManager.ts
import {
  AmbientLight,
  AxesHelper,
  BoxGeometry,
  Clock,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export class ThreeSceneManager {
  public scene: Scene;
  public camera: PerspectiveCamera;
  public renderer: WebGLRenderer;
  public controls: OrbitControls;
  public cubes: Mesh[][] = [];

  public currentStates: boolean[][] = [];
  public nextState: boolean[][] = [];

  private space: number = 0.2;
  private size: number = 500;

  private hiddenScale = new Vector3(0.0001, 0.0001, 0.0001);

  private underpopulation: number = 2;
  private overpopulation: number = 3;
  private reproduction: number = 3;

  private clock: Clock;
  private lastUpdateTime: number = 0;
  private updateInterval: number = 1000 / 20;

  private material: MeshStandardMaterial;
  private texture: Texture;

  private dummy = new Object3D();

  private instancedMesh: InstancedMesh;
  constructor(container: HTMLDivElement) {
    // === SCENE SETUP ===
    this.scene = new Scene();
    this.scene.background = new Color(0xffffff);
    this.clock = new Clock();

    // === CAMERA ===
    this.camera = new PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(40, 75, 40);
    this.camera.lookAt(0, 0, 0);
    // === RENDERER ===
    this.renderer = new WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);

    // === CONTROLS ===
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;

    // === LOADING TEXTURE ===
    const textureLoader = new TextureLoader();
    this.texture = textureLoader.load("block_texture.jpg");
    this.material = new MeshStandardMaterial({ map: this.texture });
    this.texture.colorSpace = SRGBColorSpace;

    const geometry = new BoxGeometry();
    const material = new MeshStandardMaterial({ map: this.texture });
    this.instancedMesh = new InstancedMesh(
      geometry,
      material,
      this.size * this.size
    );
    this.instancedMesh.instanceMatrix.setUsage(DynamicDrawUsage);

    this.setupLights();
    this.setupCubes();

    this.scene.add(this.instancedMesh);

    const axesHelper = new AxesHelper(10);
    this.scene.add(axesHelper);
  }

  private setupLights(): void {
    // Ambient light
    const ambientLight = new AmbientLight(0x404040);
    this.scene.add(ambientLight);

    // Directional light
    const directionalLight = new DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    this.scene.add(directionalLight);
  }

  // For instanced mesh we checking by scale
  private isAlive(z: number, x: number) {
    if (z < 0 || z >= this.size || x < 0 || x >= this.size) return false;
    return this.currentStates[z][x];
  }

  private setupCubes(): void {
    for (let z = 0; z < this.size; z++) {
      this.nextState[z] = [];
      this.currentStates[z] = [];
      for (let x = 0; x < this.size; x++) {
        const position = new Vector3(
          x - this.size / 2 + this.space * x,
          0,
          z - this.size / 2 + this.space * z
        );
        this.dummy.position.copy(position);

        this.currentStates[z][x] = Math.random() > 0.5;
        if (this.currentStates[z][x]) this.dummy.scale.set(1, 1, 1);
        else this.dummy.scale.copy(this.hiddenScale);

        this.dummy.updateMatrix();
        this.instancedMesh.setMatrixAt(z * this.size + x, this.dummy.matrix);
      }
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.instancedMesh.computeBoundingSphere();
  }

  private updateCubes(): void {
    for (let z = 0; z < this.size; z++) {
      for (let x = 0; x < this.size; x++) {
        //If alived
        let aliveNearbyCount = 0;
        for (let dZ = z - 1; dZ < z + 2; dZ++) {
          for (let dX = x - 1; dX < x + 2; dX++) {
            if (dZ == z && dX == x) continue;
            if (this.isAlive(dZ, dX)) aliveNearbyCount++;
          }
        }
        const isAlive = this.isAlive(z, x);
        if (isAlive) {
          if (aliveNearbyCount < this.underpopulation)
            this.nextState[z][x] = false;
          else if (aliveNearbyCount > this.overpopulation)
            this.nextState[z][x] = false;
        }
        // If not alive
        else {
          if (aliveNearbyCount == this.reproduction) {
            this.nextState[z][x] = true;
          }
        }
      }
    }

    for (let z = 0; z < this.size; z++) {
      for (let x = 0; x < this.size; x++) {
        const index = z * this.size + x;
        this.instancedMesh.getMatrixAt(index, this.dummy.matrix);
        this.dummy.matrix.decompose(
          this.dummy.position,
          this.dummy.quaternion,
          this.dummy.scale
        );

        if (!this.nextState[z][x]) {
          this.dummy.scale.copy(this.hiddenScale);
        } else this.dummy.scale.set(1, 1, 1);
        this.currentStates[z][x] = this.nextState[z][x];

        this.dummy.updateMatrix();
        this.instancedMesh.setMatrixAt(index, this.dummy.matrix);
      }
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  public animate(): void {
    const deltaTime = this.clock.getDelta() * 1000; // Convert to milliseconds
    this.lastUpdateTime += deltaTime;
    if (this.lastUpdateTime > this.updateInterval) {
      this.updateCubes();
      this.lastUpdateTime = 0;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public onWindowResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  public dispose(): void {
    this.renderer.dispose();
  }
}
