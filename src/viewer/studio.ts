import {
  BackSide,
  BoxGeometry,
  Color,
  ConstantAlphaFactor,
  CustomBlending,
  DirectionalLight,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  NoBlending,
  OneMinusConstantAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  type Texture,
} from 'three';

const SAMPLES = 48;
const SAMPLES_PER_FRAME = 2;

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const COPY = `
  uniform sampler2D image;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(image, vUv);
  }
`;

const DEVELOP = `
  uniform sampler2D image;
  varying vec2 vUv;
  void main() {
    vec4 color = texture2D(image, vUv);
    gl_FragColor = vec4(color.rgb / max(color.a, 0.0001), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb, 1.0) * color.a;
  }
`;

const createSurroundings = (): Scene => {
  const room = new Scene();
  const wall = new MeshBasicMaterial({ color: new Color(0.2, 0.2, 0.21), side: BackSide });
  room.add(new Mesh(new SphereGeometry(10), wall));
  const addPanel = (
    width: number,
    height: number,
    position: [number, number, number],
    power: number,
  ) => {
    const material = new MeshBasicMaterial({ color: new Color().setScalar(power) });
    const panel = new Mesh(new BoxGeometry(width, height, 0.1), material);
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };
  addPanel(6, 5, [-1, 8, 2], 9);
  addPanel(2.4, 7, [-7, 2, 3], 8);
  addPanel(1, 7, [7, 1, 1], 9);
  addPanel(3, 1.5, [2, 1, 8], 2);
  addPanel(5, 3, [0, -8, 2], 1.2);
  return room;
};

const createLight = (intensity: number): DirectionalLight => {
  const light = new DirectionalLight('#ffffff', intensity);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.012;
  Object.assign(light.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 });
  return light;
};

export class Studio {
  readonly scene = new Scene();
  readonly key = createLight(2);
  readonly rim = createLight(0);
  private readonly renderer: WebGLRenderer;
  private readonly camera = new PerspectiveCamera(22, 1, 0.1, 50);
  private readonly flat = new OrthographicCamera();
  private readonly sky = createLight(1.5);
  private readonly fill = createLight(0.7);
  private readonly shot = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  private readonly average = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  private readonly blend = new ShaderMaterial({
    uniforms: { image: { value: this.shot.texture } },
    vertexShader: VERTEX,
    fragmentShader: COPY,
    blending: CustomBlending,
    blendSrc: ConstantAlphaFactor,
    blendDst: OneMinusConstantAlphaFactor,
    depthTest: false,
    toneMapped: false,
  });
  private readonly develop = new ShaderMaterial({
    uniforms: { image: { value: this.average.texture } },
    vertexShader: VERTEX,
    fragmentShader: DEVELOP,
    blending: NoBlending,
    depthTest: false,
  });
  private readonly sheet = new Mesh(new PlaneGeometry(2, 2), this.blend);
  private readonly size = new Vector2(1, 1);
  private readonly surroundings: Texture;
  private sample = 0;
  private frame = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;

    const generator = new PMREMGenerator(this.renderer);
    const room = createSurroundings();
    this.surroundings = generator.fromScene(room, 0.02).texture;
    generator.dispose();
    this.scene.environment = this.surroundings;
    this.scene.environmentIntensity = 0.6;

    this.sheet.frustumCulled = false;
    this.rim.position.set(4, 1.5, -1.5);
    this.camera.position.z = 6.6;
    this.scene.add(this.key, this.sky, this.fill, this.rim);
  }

  render(): void {
    cancelAnimationFrame(this.frame);
    this.sample = 0;
    this.expose();
    this.refine();
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.renderer.getDrawingBufferSize(this.size);
    this.shot.setSize(this.size.x, this.size.y);
    this.average.setSize(this.size.x, this.size.y);
    this.render();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.surroundings.dispose();
    this.shot.dispose();
    this.average.dispose();
    this.blend.dispose();
    this.develop.dispose();
    this.sheet.geometry.dispose();
    this.renderer.dispose();
  }

  private refine(): void {
    this.frame = requestAnimationFrame(() => {
      for (let count = 0; count < SAMPLES_PER_FRAME; count++) this.expose();
      if (this.sample < SAMPLES) this.refine();
    });
  }

  private expose(): void {
    this.aim();
    this.sample++;
    this.renderer.setRenderTarget(this.shot);
    this.renderer.render(this.scene, this.camera);

    this.blend.blendAlpha = 1 / this.sample;
    this.sheet.material = this.blend;
    this.renderer.autoClear = false;
    this.renderer.setRenderTarget(this.average);
    this.renderer.render(this.sheet, this.flat);
    this.renderer.autoClear = true;

    this.sheet.material = this.develop;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.sheet, this.flat);
  }

  private aim(): void {
    const spread = (step: number) => (0.5 + this.sample * step) % 1;
    const first = spread(0.7548776662);
    const second = spread(0.5698402909);
    const angle = first * Math.PI * 2;
    const reach = Math.sqrt(second);

    this.key.position.set(
      -2.6 + Math.cos(angle) * reach * 1.8,
      4.6 + Math.sin(angle) * reach * 1.2,
      3.4 + Math.sin(angle) * reach * 1.8,
    );
    this.sky.position
      .set(Math.cos(angle) * reach, Math.sqrt(1 - second) + 0.02, Math.sin(angle) * reach)
      .multiplyScalar(6);
    this.fill.position.set(Math.cos(angle) * reach * 5, Math.sin(angle) * reach * 4 - 0.5, 4.5);
    this.camera.setViewOffset(
      this.size.x,
      this.size.y,
      first - 0.5,
      second - 0.5,
      this.size.x,
      this.size.y,
    );
  }
}
