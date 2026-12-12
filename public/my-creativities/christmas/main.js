/**
 * Christmas Eve - 20s Cinematic WebGL Particle Choreography
 * 独立运行的 Three.js + GLSL + Canvas2D 采样 + Web Audio 合成引擎
 */

const errorBanner = document.getElementById('error-banner');
const errorMessage = document.getElementById('error-message');

function showFatalError(msg) {
  console.error('[ChristmasEve Error]', msg);
  if (errorBanner && errorMessage) {
    errorMessage.textContent = msg;
    errorBanner.classList.remove('hidden');
  }
}

// 捕获全局未处理异常，确保满足验收标准
window.addEventListener('error', (e) => {
  showFatalError(`运行异常：${e.message || '未知脚本错误'}`);
});
window.addEventListener('unhandledrejection', (e) => {
  showFatalError(`资源加载失败（请检查网络连接或本地 HTTP 服务）：${e.reason?.message || e.reason || ''}`);
});

let THREE;
try {
  THREE = await import('three');
} catch (err) {
  showFatalError('无法加载 Three.js 渲染库（cdn.jsdelivr.net）。请检查网络连接后刷新页面。');
  throw err;
}

// ============================================================================
// 1. 设备性能检测与自适应配置
// ============================================================================
function detectPerformanceTier() {
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;

  if (isMobile || cores <= 4 || mem <= 2) {
    return {
      tier: 'mobile',
      isPortrait: window.innerHeight > window.innerWidth,
      foliageCount: 18000,
      garlandCount: 3200,
      ornamentCount: 280,
      trunkCount: 1400,
      stardustCount: 900,
      greetingCount: 3400,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    };
  }
  return {
    tier: 'desktop',
    isPortrait: false,
    foliageCount: 42000,
    garlandCount: 6500,
    ornamentCount: 520,
    trunkCount: 2600,
    stardustCount: 1800,
    greetingCount: 6200,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
  };
}

const PERF = detectPerformanceTier();

// ============================================================================
// 2. 轻量 Web Audio 氛围音效合成器（零外部音频依赖，默认静音或温和启动）
// ============================================================================
class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
    this.isStarted = false;
    this.starTriggered = false;
    this.auroraTriggered = false;
  }

  init() {
    if (this.isStarted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.22;
      this.masterGain.connect(this.ctx.destination);
      this._startPadDrone();
      this.isStarted = true;
    } catch (_) {
      // 浏览器自动播放策略拦截时静默等待首次用户交互
    }
  }

  resumeIfNeeded() {
    if (!this.isStarted) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (!muted) this.resumeIfNeeded();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.08);
    }
  }

  _startPadDrone() {
    if (!this.ctx) return;
    // 温暖的 D 大调圣诞夜低频氛围铺底
    const freqs = [146.83, 220.0, 293.66, 369.99];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      gain.gain.value = 0.045 / (idx + 1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
    });
  }

  playChime(freq = 880, duration = 1.6, volume = 0.14) {
    if (this.isMuted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  updateTimelineTriggers(t) {
    if (t >= 10.1 && !this.starTriggered) {
      this.starTriggered = true;
      this.playChime(1174.66, 2.4, 0.18); // D6
      setTimeout(() => this.playChime(1760.0, 2.2, 0.12), 140); // A6
    }
    if (t >= 16.0 && !this.auroraTriggered) {
      this.auroraTriggered = true;
      this.playChime(880.0, 2.0, 0.1);
      setTimeout(() => this.playChime(1108.73, 2.2, 0.1), 220);
      setTimeout(() => this.playChime(1479.98, 2.6, 0.12), 450);
    }
  }

  reset() {
    this.starTriggered = false;
    this.auroraTriggered = false;
  }
}

const audioEngine = new AmbientAudioEngine();
// 首次任意点击唤醒 AudioContext（不阻塞页面自动播放视觉）
window.addEventListener('pointerdown', () => audioEngine.resumeIfNeeded(), { once: true });

// ============================================================================
// 3. 左侧极简代码编辑器控制器（与参考视频行号、内容、时间轴同步）
// ============================================================================
const CODE_SCRIPT = [
  { num: '01', time: 0.3, text: '// Christmas Eve', cls: 'tok-comment' },
  { num: '02', time: 1.1, text: 'const tree = new Pine();', html: '<span class="tok-kw">const</span> tree = <span class="tok-kw">new</span> <span class="tok-fn">Pine</span>();' },
  { num: '03', time: 1.8, text: '', html: '' },
  { num: '04', time: 2.1, text: 'const wind = dust.drift();', html: '<span class="tok-kw">const</span> wind = dust.<span class="tok-fn">drift</span>();' },
  { num: '05', time: 2.8, text: 'await wind.rise();', html: '<span class="tok-kw">await</span> wind.<span class="tok-fn">rise</span>();' },
  { num: '06', time: 5.0, text: 'silver.grow(tree);', html: 'silver.<span class="tok-fn">grow</span>(tree);' },
  { num: '07', time: 6.2, text: 'gold.weave(garland);', html: '<span class="tok-gold">gold</span>.<span class="tok-fn">weave</span>(garland);' },
  { num: '08', time: 7.3, text: '', html: '' },
  { num: '09', time: 7.6, text: 'blue.light(bulbs);', html: '<span class="tok-cyan">blue</span>.<span class="tok-fn">light</span>(bulbs);' },
  { num: '10', time: 8.4, text: 'ruby.hang(ornaments);', html: '<span class="tok-ruby">ruby</span>.<span class="tok-fn">hang</span>(ornaments);' },
  { num: '11', time: 9.2, text: 'copper.grow(trunk);', html: '<span class="tok-gold">copper</span>.<span class="tok-fn">grow</span>(trunk);' },
  { num: '12', time: 10.1, text: 'tree.tip = star();', html: 'tree.tip = <span class="tok-gold">star</span>();' },
  { num: '13', time: 13.0, text: 'sky.wake(aurora);', html: 'sky.<span class="tok-cyan">wake</span>(aurora);' },
  { num: '14', time: 16.0, text: 'dust.write(greeting);', html: '<span class="tok-gold">dust</span>.<span class="tok-fn">write</span>(greeting);' },
];

class CodeEditorView {
  constructor(container) {
    this.container = container;
    this.rows = [];
    this._buildDOM();
  }

  _buildDOM() {
    this.container.innerHTML = '';
    this.rows = CODE_SCRIPT.map((item) => {
      const row = document.createElement('div');
      row.className = 'code-row';
      const numSpan = document.createElement('span');
      numSpan.className = 'line-num';
      numSpan.textContent = item.num;

      const contentSpan = document.createElement('span');
      contentSpan.className = 'line-content';

      row.appendChild(numSpan);
      row.appendChild(contentSpan);
      this.container.appendChild(row);
      return { item, row, contentSpan };
    });
  }

  update(t) {
    let activeIdx = -1;
    for (let i = 0; i < this.rows.length; i++) {
      if (t >= this.rows[i].item.time) activeIdx = i;
    }

    for (let i = 0; i < this.rows.length; i++) {
      const { item, row, contentSpan } = this.rows[i];
      if (t < item.time) {
        row.classList.remove('visible');
        contentSpan.innerHTML = '';
        continue;
      }

      row.classList.add('visible');
      const elapsed = t - item.time;
      const typeDuration = Math.max(0.35, item.text.length * 0.028);

      if (elapsed >= typeDuration || !item.text) {
        contentSpan.innerHTML = item.html || (item.cls ? `<span class="${item.cls}">${item.text}</span>` : item.text);
        if (i === activeIdx && t < 19.6) {
          contentSpan.innerHTML += '<span class="cursor"></span>';
        }
      } else {
        const charCount = Math.floor((elapsed / typeDuration) * item.text.length);
        const partial = item.text.slice(0, charCount);
        contentSpan.innerHTML = `${this._escape(partial)}<span class="cursor"></span>`;
      }
    }

    // 移动端小窗口自动滚动到最新行
    if (this.container.parentElement) {
      this.container.parentElement.scrollTop = this.container.parentElement.scrollHeight;
    }
  }

  _escape(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

const codeEditor = new CodeEditorView(document.getElementById('code-lines'));

// ============================================================================
// 4. Three.js 场景、相机与渲染器初始化
// ============================================================================
const canvas = document.getElementById('webgl-canvas');
const stageEl = document.getElementById('stage');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
} catch (err) {
  showFatalError('当前浏览器或设备不支持 WebGL，无法渲染 3D 粒子效果。');
  throw err;
}

renderer.setPixelRatio(PERF.pixelRatio);
renderer.setClearColor(0x04060a, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x04060a, 0.018);

const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 160);
camera.position.set(0, 0.4, 15.5);

// 树体锚点：桌面端位于中央偏左/中央（视频中树在中间，右侧留出 Merry Christmas 宽幅空间）
const TREE_X_DESKTOP = -0.35;
const TREE_Y_BASE = -4.35;
const TREE_HEIGHT = 8.4;

function getLayoutOffsets() {
  const portrait = window.innerHeight > window.innerWidth;
  if (portrait) {
    return {
      treeX: 0.0,
      treeY: -3.6,
      treeScale: 0.84,
      greetingX: 0.0,
      greetingY: 4.35,
      greetingScale: 0.68,
    };
  }
  return {
    treeX: TREE_X_DESKTOP,
    treeY: TREE_Y_BASE,
    treeScale: 1.0,
    greetingX: 4.45,
    greetingY: 0.35,
    greetingScale: 1.0,
  };
}

let layout = getLayoutOffsets();

// ============================================================================
// 5. 程序化柔光粒子纹理（替代外部贴图，杜绝加载失败与方块锯齿）
// ============================================================================
function createGlowSpriteTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 252, 244, 0.92)');
  grad.addColorStop(0.5, 'rgba(215, 232, 255, 0.35)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const spriteTex = createGlowSpriteTexture();

// ============================================================================
// 6. 背景远景：北极光幕帘 (GLSL Shader) + 暗色连绵山脊剪影
// ============================================================================
function createAuroraAndMountains() {
  const group = new THREE.Group();

  // 6.1 北极光竖向柔光帘着色器（z = -24，严格位于圣诞树后方）
  const auroraUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  const auroraMat = new THREE.ShaderMaterial({
    uniforms: auroraUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      // 简洁平滑噪声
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
        vec2 uv = vUv;
        // 极光带起伏曲线（跨越夜空，中央微拱）
        float wave1 = sin(uv.x * 7.5 + uTime * 0.28) * 0.09 + cos(uv.x * 13.0 - uTime * 0.19) * 0.045;
        float wave2 = sin(uv.x * 11.0 - uTime * 0.22 + 1.4) * 0.07;

        float bandCenter1 = 0.42 + wave1;
        float bandCenter2 = 0.56 + wave2;

        // 竖向光帘条纹（垂直细密射线感）
        float curtain1 = noise(vec2(uv.x * 38.0 + uTime * 0.35, uv.y * 2.2 - uTime * 0.12));
        float curtain2 = noise(vec2(uv.x * 64.0 - uTime * 0.25, uv.y * 3.0));
        float rays = pow(curtain1 * 0.65 + curtain2 * 0.35, 1.45);

        // 底部边界锐利柔和过渡，向上方渐隐拖尾
        float d1 = uv.y - bandCenter1;
        float veil1 = smoothstep(-0.06, 0.03, d1) * exp(-max(d1, 0.0) * 4.4);

        float d2 = uv.y - bandCenter2;
        float veil2 = smoothstep(-0.05, 0.04, d2) * exp(-max(d2, 0.0) * 5.2);

        // 颜色梯度：底部翡翠绿 -> 中部青绿 -> 顶部紫罗兰
        vec3 colGreen = vec3(0.12, 0.92, 0.56);
        vec3 colCyan  = vec3(0.16, 0.78, 0.88);
        vec3 colViolet = vec3(0.56, 0.28, 0.88);

        float heightMix = clamp((uv.y - bandCenter1) * 3.2, 0.0, 1.0);
        vec3 color1 = mix(colGreen, colCyan, smoothstep(0.0, 0.45, heightMix));
        color1 = mix(color1, colViolet, smoothstep(0.45, 1.0, heightMix));

        vec3 color2 = mix(colCyan, colViolet, clamp((uv.y - bandCenter2) * 3.8, 0.0, 1.0));

        vec3 finalCol = (color1 * veil1 * 1.15 + color2 * veil2 * 0.75) * (0.45 + 1.15 * rays);

        // 左右边缘柔化
        float edgeFade = smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x);
        float alpha = clamp((veil1 + veil2 * 0.7) * rays * 1.45, 0.0, 1.0) * edgeFade * uOpacity;

        gl_FragColor = vec4(finalCol * uOpacity, alpha);
      }
    `,
  });

  const auroraGeo = new THREE.PlaneGeometry(52, 16, 1, 1);
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(0, 3.6, -24);
  auroraMesh.renderOrder = 1;
  group.add(auroraMesh);

  // 6.2 远景暗色山脊剪影（遮挡极光最底部，营造山脊之上极光升起的纵深）
  const mountainUniforms = {
    uOpacity: { value: 0 },
  };
  const mountainMat = new THREE.ShaderMaterial({
    uniforms: mountainUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;

      float ridge(float x) {
        return 0.48
          + sin(x * 4.2 + 0.5) * 0.11
          + sin(x * 9.7 - 1.1) * 0.055
          + cos(x * 19.3 + 2.0) * 0.022
          + sin(x * 37.0) * 0.008;
      }

      void main() {
        float h = ridge(vUv.x);
        // 山脊轮廓抗锯齿
        float mask = smoothstep(h + 0.008, h - 0.006, vUv.y);
        // 山脊边缘受极光微弱天光映照，底部沉入深黑
        float rim = smoothstep(h - 0.06, h, vUv.y) * mask;
        vec3 baseCol = vec3(0.032, 0.042, 0.055);
        vec3 rimCol = vec3(0.08, 0.15, 0.16);
        vec3 col = mix(baseCol, rimCol, rim * 0.75);
        gl_FragColor = vec4(col, mask * uOpacity);
      }
    `,
  });

  const mountainGeo = new THREE.PlaneGeometry(54, 11, 1, 1);
  const mountainMesh = new THREE.Mesh(mountainGeo, mountainMat);
  mountainMesh.position.set(0, -1.8, -22);
  mountainMesh.renderOrder = 2;
  group.add(mountainMesh);

  scene.add(group);
  return { auroraUniforms, mountainUniforms };
}

const backdrop = createAuroraAndMountains();

// ============================================================================
// 7. 核心主角：多层松枝粒子圣诞树（具备起点、目标点、延迟、速度与气旋流场）
// ============================================================================
class ChristmasTreeParticles {
  constructor(perf) {
    this.group = new THREE.Group();
    this.group.position.set(layout.treeX, layout.treeY, 0);
    this.group.scale.setScalar(layout.treeScale);
    scene.add(this.group);

    this.foliageSystem = this._buildFoliage(perf.foliageCount);
    this.garlandSystem = this._buildGarland(perf.garlandCount);
    this.ornamentSystem = this._buildOrnaments(perf.ornamentCount);
    this.trunkSystem = this._buildTrunkAndGround(perf.trunkCount);
    this.starSystem = this._buildTopStar();
  }

  /**
   * 银白色松枝针叶粒子：
   * 构建 16 层放射状主枝，每根主枝带自然重力下垂弧线 + 左右二级分叉小枝 + 针叶簇
   */
  _buildFoliage(count) {
    const positions = new Float32Array(count * 3);
    const startPositions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const delays = new Float32Array(count);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const swirlParams = new Float32Array(count * 3); // [radius, angleOffset, verticalBias]

    const tierCount = 16;

    for (let i = 0; i < count; i++) {
      // 1. 决定粒子属于哪一层枝条（底部稍密，越往上越收拢）
      const u = Math.pow(Math.random(), 0.86); // 0 = 底部, 1 = 树顶
      const tierIdx = Math.min(tierCount - 1, Math.floor(u * tierCount));
      const tierFrac = tierIdx / (tierCount - 1); // 0..1

      // 每层主枝数量：底层 11 根，顶层 5 根
      const branchesInTier = Math.round(11 - tierFrac * 6);
      const branchIdx = Math.floor(Math.random() * branchesInTier);
      const goldenTwist = tierIdx * 0.62; // 层间交错旋转角
      const baseAngle = (branchIdx / branchesInTier) * Math.PI * 2 + goldenTwist + (Math.random() - 0.5) * 0.16;

      // 当前层的最大外伸半径（带轻微层叠锯齿起伏，模拟真实云杉轮廓）
      const tierWave = 1.0 + 0.12 * Math.sin(tierIdx * 2.1);
      const maxBranchLen = (3.45 * Math.pow(1.0 - tierFrac * 0.91, 1.06) + 0.18) * tierWave;

      // 沿主枝的伸展比例 t (0 = 树干中心, 1 = 枝尖)
      const along = Math.pow(Math.random(), 0.68);
      const radialDist = along * maxBranchLen;

      // 自然重力下垂弧线：先微微上扬再向下垂落，枝尖微翘
      const droop = -0.58 * Math.pow(along, 1.85) * (1.0 - tierFrac * 0.45) + 0.08 * Math.sin(along * Math.PI);

      // 二级分叉侧枝（羽状针叶分布）
      const subSide = Math.random() < 0.5 ? -1 : 1;
      const subAngle = baseAngle + subSide * (0.48 + Math.random() * 0.35);
      const subLen = (1.0 - along * 0.45) * (0.12 + Math.random() * 0.42) * (1.0 - tierFrac * 0.55);

      // 针叶簇三维厚度扰动
      const needleSpread = (0.06 + 0.14 * (1.0 - tierFrac)) * (0.4 + 0.6 * Math.random());
      const rx = Math.cos(baseAngle) * radialDist + Math.cos(subAngle) * subLen + (Math.random() - 0.5) * needleSpread;
      const rz = Math.sin(baseAngle) * radialDist + Math.sin(subAngle) * subLen + (Math.random() - 0.5) * needleSpread;
      const ry = tierFrac * (TREE_HEIGHT - 0.35) + droop + (Math.random() - 0.5) * needleSpread * 0.85;

      targetPositions[i * 3] = rx;
      targetPositions[i * 3 + 1] = ry;
      targetPositions[i * 3 + 2] = rz;

      // 2. 初始星尘散落位置（广域夜空悬浮）
      const initR = 5.0 + Math.random() * 14.0;
      const initTheta = Math.random() * Math.PI * 2;
      const initY = (Math.random() - 0.35) * 11.0;
      startPositions[i * 3] = Math.cos(initTheta) * initR;
      startPositions[i * 3 + 1] = initY;
      startPositions[i * 3 + 2] = Math.sin(initTheta) * initR * 0.75;

      positions[i * 3] = startPositions[i * 3];
      positions[i * 3 + 1] = startPositions[i * 3 + 1];
      positions[i * 3 + 2] = startPositions[i * 3 + 2];

      // 3. 生长时间参数：由底向上逐层展开（5.0s ~ 9.6s），顶冠略有提前呼应
      const bottomUpDelay = tierFrac * 3.1 + along * 0.45 + Math.random() * 0.38;
      delays[i] = bottomUpDelay;
      speeds[i] = 0.85 + Math.random() * 0.45;
      phases[i] = Math.random() * Math.PI * 2;

      swirlParams[i * 3] = 0.8 + Math.random() * 2.6;
      swirlParams[i * 3 + 1] = Math.random() * Math.PI * 2;
      swirlParams[i * 3 + 2] = tierFrac;

      // 4. 银白冷调金属光泽配色（内层略冷灰蓝，枝尖高亮银白）
      const tipBrightness = 0.62 + 0.38 * along + (Math.random() - 0.5) * 0.15;
      colors[i * 3] = Math.min(1.0, tipBrightness * 0.94);
      colors[i * 3 + 1] = Math.min(1.0, tipBrightness * 0.97);
      colors[i * 3 + 2] = Math.min(1.0, tipBrightness * 1.05);

      sizes[i] = (0.055 + Math.random() * 0.085) * (1.05 - tierFrac * 0.25);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
        uGlobalAlpha: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vColor = color;
          float twinkle = 0.72 + 0.28 * sin(uTime * 3.1 + aPhase * 6.2831);
          vTwinkle = twinkle;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (270.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        uniform float uGlobalAlpha;
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.02) discard;
          gl_FragColor = vec4(vColor * vTwinkle * 1.25, tex.a * uGlobalAlpha * 0.9);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 5;
    this.group.add(points);

    return {
      points,
      geo,
      mat,
      count,
      positions,
      startPositions,
      targetPositions,
      delays,
      speeds,
      phases,
      swirlParams,
    };
  }

  /**
   * 金色螺旋灯带：沿锥形树冠外缘螺旋盘旋而上（5.8s ~ 9.8s）
   */
  _buildGarland(count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const progressAttr = new Float32Array(count);
    const phases = new Float32Array(count);

    const turns = 5.6; // 螺旋圈数
    for (let i = 0; i < count; i++) {
      const p = i / count; // 0 = 底部起点, 1 = 树顶终点
      const angle = p * turns * Math.PI * 2 + 0.4;
      const baseR = 3.55 * Math.pow(1.0 - p * 0.92, 1.04) + 0.16;
      // 丝带宽度散射，形成有厚度的流光带而非细线
      const ribbonSpread = (Math.random() - 0.5) * 0.24 * (1.0 - p * 0.5);
      const r = baseR + ribbonSpread;
      const y = p * (TREE_HEIGHT - 0.35) + (Math.random() - 0.5) * 0.14;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      progressAttr[i] = p;
      phases[i] = Math.random() * Math.PI * 2;

      // 暖金色粒子色调
      const warm = 0.85 + Math.random() * 0.35;
      colors[i * 3] = Math.min(1.0, 1.0 * warm);
      colors[i * 3 + 1] = Math.min(1.0, 0.78 * warm);
      colors[i * 3 + 2] = Math.min(1.0, 0.34 * warm);

      sizes[i] = 0.085 + Math.random() * 0.095;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aProgress', new THREE.BufferAttribute(progressAttr, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 }, // 0 -> 1 螺旋上升进度
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        attribute float aProgress;
        attribute float aPhase;
        uniform float uTime;
        uniform float uReveal;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          // 沿螺旋路径依次点亮，前端带微弱流光头
          float edge = smoothstep(aProgress - 0.04, aProgress + 0.01, uReveal);
          float headBoost = exp(-abs(uReveal - aProgress) * 28.0) * step(aProgress, uReveal + 0.02);
          float pulse = 0.8 + 0.25 * sin(uTime * 3.8 + aPhase * 6.2831);
          vAlpha = edge * pulse * (0.9 + headBoost * 0.9);

          vec3 pos = position;
          pos.y += sin(uTime * 1.6 + aPhase * 6.28) * 0.025;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * (1.0 + headBoost * 0.45) * uPixelRatio * (285.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          if (vAlpha < 0.01) discard;
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          gl_FragColor = vec4(vColor * 1.45, tex.a * vAlpha);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 6;
    this.group.add(points);
    return { points, mat };
  }

  /**
   * 红色挂饰球与蓝绿色灯点（7.2s ~ 10.0s 依次亮起）
   */
  _buildOrnaments(count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const thresholds = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const hFrac = Math.pow(Math.random(), 0.92) * 0.92;
      const angle = Math.random() * Math.PI * 2;
      const r = (3.35 * Math.pow(1.0 - hFrac * 0.91, 1.05) + 0.16) * (0.72 + Math.random() * 0.34);

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = hFrac * (TREE_HEIGHT - 0.45);
      positions[i * 3 + 2] = Math.sin(angle) * r;

      // 约 62% 红宝石暖红挂饰，38% 冰蓝/青绿灯点
      const isRuby = Math.random() < 0.62;
      if (isRuby) {
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.16 + Math.random() * 0.12;
        colors[i * 3 + 2] = 0.24 + Math.random() * 0.12;
        sizes[i] = 0.22 + Math.random() * 0.14;
      } else {
        colors[i * 3] = 0.18 + Math.random() * 0.15;
        colors[i * 3 + 1] = 0.78 + Math.random() * 0.22;
        colors[i * 3 + 2] = 1.0;
        sizes[i] = 0.15 + Math.random() * 0.1;
      }

      thresholds[i] = hFrac * 0.7 + Math.random() * 0.3;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aThreshold', new THREE.BufferAttribute(thresholds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        attribute float aThreshold;
        attribute float aPhase;
        uniform float uTime;
        uniform float uProgress;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          float show = smoothstep(aThreshold - 0.06, aThreshold + 0.06, uProgress);
          float twinkle = 0.75 + 0.25 * sin(uTime * 2.6 + aPhase * 6.2831);
          vAlpha = show * twinkle;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * show * uPixelRatio * (310.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          if (vAlpha < 0.01) discard;
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          // 中心亮核 + 彩色外晕
          vec3 core = mix(vColor, vec3(1.0, 0.96, 0.92), pow(tex.a, 2.5) * 0.55);
          gl_FragColor = vec4(core * 1.5, tex.a * vAlpha);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 7;
    this.group.add(points);
    return { points, mat };
  }

  /**
   * 底部古铜色树干粒子与地面柔和倒影光晕（9.0s ~ 10.5s 显现）
   */
  _buildTrunkAndGround(count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const trunkPart = Math.floor(count * 0.45);
    for (let i = 0; i < count; i++) {
      if (i < trunkPart) {
        // 树干圆柱粒子
        const h = -0.58 + Math.random() * 0.95;
        const r = (0.28 - h * 0.06) * Math.sqrt(Math.random());
        const theta = Math.random() * Math.PI * 2;
        positions[i * 3] = Math.cos(theta) * r;
        positions[i * 3 + 1] = h;
        positions[i * 3 + 2] = Math.sin(theta) * r;

        colors[i * 3] = 0.72;
        colors[i * 3 + 1] = 0.45;
        colors[i * 3 + 2] = 0.24;
        sizes[i] = 0.075 + Math.random() * 0.05;
      } else {
        // 地面散射星芒倒影（复刻视频树底下的暖金色地面反光）
        const r = Math.pow(Math.random(), 0.75) * 4.2;
        const theta = Math.random() * Math.PI * 2;
        positions[i * 3] = Math.cos(theta) * r;
        positions[i * 3 + 1] = -0.62 + (Math.random() - 0.5) * 0.05;
        positions[i * 3 + 2] = Math.sin(theta) * r * 0.65;

        const fade = 1.0 - r / 4.2;
        colors[i * 3] = 0.75 * fade;
        colors[i * 3 + 1] = 0.68 * fade;
        colors[i * 3 + 2] = 0.52 * fade;
        sizes[i] = 0.06 + Math.random() * 0.07;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0 },
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        uniform float uPixelRatio;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (260.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        uniform float uOpacity;
        varying vec3 vColor;
        void main() {
          if (uOpacity < 0.01) discard;
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          gl_FragColor = vec4(vColor * 1.2, tex.a * uOpacity * 0.75);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 4;
    this.group.add(points);
    return { points, mat };
  }

  /**
   * 树顶五角星 + 10–13 秒克制辉光与水平扩散能量环（对照视频第 11 秒细节）
   */
  _buildTopStar() {
    const starGroup = new THREE.Group();
    starGroup.position.set(0, TREE_HEIGHT + 0.08, 0);
    this.group.add(starGroup);

    // 1. 立体五角星轮廓与填充粒子
    const starPts = [];
    const starCols = [];
    const starSizes = [];
    const outerR = 0.44;
    const innerR = 0.18;

    const vertices = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? outerR : innerR;
      const a = (k / 10) * Math.PI * 2 + Math.PI / 2;
      vertices.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    }

    // 沿五角星边线与内部采样 420 颗高密度金白粒子
    for (let i = 0; i < 420; i++) {
      const edgeIdx = i % 10;
      const vA = vertices[edgeIdx];
      const vB = vertices[(edgeIdx + 1) % 10];
      const lerpT = Math.random();
      const inward = Math.pow(Math.random(), 0.45); // 偏向边缘轮廓清晰
      const px = (vA.x + (vB.x - vA.x) * lerpT) * inward;
      const py = (vA.y + (vB.y - vA.y) * lerpT) * inward;
      const pz = (Math.random() - 0.5) * 0.1 * (1.0 - inward * 0.5);

      starPts.push(px, py, pz);
      starCols.push(1.0, 0.93, 0.72);
      starSizes.push(0.08 + Math.random() * 0.08);
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
    starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starCols, 3));
    starGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(starSizes, 1));

    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0 },
        uBurst: { value: 0 },
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        uniform float uBurst;
        uniform float uPixelRatio;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * (1.0 + uBurst * 0.45) * uPixelRatio * (300.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        uniform float uOpacity;
        uniform float uBurst;
        varying vec3 vColor;
        void main() {
          if (uOpacity < 0.01) discard;
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          gl_FragColor = vec4(vColor * (1.45 + uBurst * 0.8), tex.a * uOpacity);
        }
      `,
    });

    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.renderOrder = 9;
    starGroup.add(starPoints);

    // 2. 中心克制星芒光晕 Sprite
    const haloMat = new THREE.SpriteMaterial({
      map: spriteTex,
      color: 0xffe9b0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(2.4, 2.4, 1);
    haloSprite.renderOrder = 8;
    starGroup.add(haloSprite);

    // 3. 10.2s–12.2s 短暂水平扩散光环（复刻参考视频 00:11 树顶光环）
    const ringCount = 260;
    const ringPos = new Float32Array(ringCount * 3);
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      ringPos[i * 3] = Math.cos(a);
      ringPos[i * 3 + 1] = 0;
      ringPos[i * 3 + 2] = Math.sin(a) * 0.34; // 透视压扁椭圆环
    }
    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
    const ringMat = new THREE.PointsMaterial({
      color: 0xfff3d1,
      size: 0.09,
      map: spriteTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringPoints = new THREE.Points(ringGeo, ringMat);
    ringPoints.renderOrder = 8;
    starGroup.add(ringPoints);

    return { starGroup, starMat, haloMat, haloSprite, ringPoints, ringMat };
  }

  /**
   * 驱动整棵树在 0–20 秒的物理轨迹与时间轴演化
   */
  update(t) {
    const f = this.foliageSystem;
    f.mat.uniforms.uTime.value = t;

    // 阶段 1 (0–2s): 星尘微幅漂浮
    // 阶段 2 (2–5s): 旋转气流吸引，在中央收拢成 S 型流动光带并开始出现底层轮廓
    // 阶段 3 (5–10s): 由下向上逐层生长成完整树冠，同时整体缓慢优雅自转
    const vortexStrength = smoothstep(1.8, 3.2, t) * (1.0 - smoothstep(5.4, 7.6, t));
    const treeFormGlobal = smoothstep(4.2, 5.6, t);

    const pos = f.positions;
    const start = f.startPositions;
    const target = f.targetPositions;

    for (let i = 0; i < f.count; i++) {
      const i3 = i * 3;
      const sx = start[i3];
      const sy = start[i3 + 1];
      const sz = start[i3 + 2];

      const tx = target[i3];
      const ty = target[i3 + 1];
      const tz = target[i3 + 2];

      const phase = f.phases[i];
      const swirlR = f.swirlParams[i3];
      const swirlA = f.swirlParams[i3 + 1];
      const tierFrac = f.swirlParams[i3 + 2];

      // 0–5s 气流盘旋位置（形成视频 00:02–00:04 的 S 形螺旋星带）
      const flowY = (tierFrac - 0.15) * 6.8 + Math.sin(t * 1.1 + phase) * 0.35;
      const sCurveX = Math.sin(flowY * 0.72 - t * 1.35) * 1.35;
      const spinAngle = swirlA + t * (1.85 - tierFrac * 0.4);
      const compactR = swirlR * (0.38 + 0.25 * Math.sin(t * 1.5 + phase));

      const vortexX = sCurveX + Math.cos(spinAngle) * compactR;
      const vortexY = flowY + 3.2;
      const vortexZ = Math.sin(spinAngle) * compactR * 0.65;

      // 从初始散点过渡到气流光带
      const driftMix = smoothstep(1.6, 3.6, t);
      const preX = lerp(sx + Math.sin(t * 0.5 + phase) * 0.25, vortexX, driftMix);
      const preY = lerp(sy + Math.cos(t * 0.4 + phase) * 0.25, vortexY, driftMix);
      const preZ = lerp(sz, vortexZ, driftMix);

      // 5–10s 逐层生长进度（由底向上 + 轻微顶芽联动）
      const individualStart = 4.6 + f.delays[i] * 0.92;
      const growT = clamp01((t - individualStart) / (1.45 / f.speeds[i]));
      const easedGrow = easeOutCubic(growT) * treeFormGlobal;

      // 成型后的微风呼吸与细微针叶颤动
      const breath = growT > 0.85 ? 0.022 * Math.sin(t * 1.8 + phase * 6.28 + ty * 0.9) : 0.0;
      const finalX = tx + breath * Math.cos(phase * 6.28);
      const finalY = ty + breath * 0.5;
      const finalZ = tz + breath * Math.sin(phase * 6.28);

      // 混合气旋干扰，避免生硬直线插值
      const arcLift = Math.sin(easedGrow * Math.PI) * 0.45 * (1.0 - vortexStrength * 0.5);
      const angleArc = (1.0 - easedGrow) * 1.4;
      const curX = lerp(preX, finalX, easedGrow) + Math.cos(phase + t * 2.0) * arcLift;
      const curY = lerp(preY, finalY, easedGrow);
      const curZ = lerp(preZ, finalZ, easedGrow) + Math.sin(phase + t * 2.0) * arcLift;

      // 未完全到位前保留微弱旋涡余韵
      pos[i3] = curX * Math.cos(angleArc * 0.15) - curZ * Math.sin(angleArc * 0.15);
      pos[i3 + 1] = curY;
      pos[i3 + 2] = curX * Math.sin(angleArc * 0.15) + curZ * Math.cos(angleArc * 0.15);
    }

    f.geo.attributes.position.needsUpdate = true;

    // 整棵树优雅缓慢自转（成型阶段稍快，10s 后转为沉稳微旋）
    const spinSpeed = t < 10.0 ? 0.26 : 0.11;
    this.group.rotation.y = (t - 4.5) * spinSpeed;

    // 5.8s–9.8s 金色螺旋灯带自底向上缠绕
    this.garlandSystem.mat.uniforms.uTime.value = t;
    this.garlandSystem.mat.uniforms.uReveal.value = smoothstep(5.8, 9.7, t);

    // 7.2s–10.0s 红宝石挂饰与蓝绿色灯点依次点亮
    this.ornamentSystem.mat.uniforms.uTime.value = t;
    this.ornamentSystem.mat.uniforms.uProgress.value = smoothstep(7.2, 10.0, t);

    // 9.0s–10.6s 底部古铜树干与地面倒影显现
    this.trunkSystem.mat.uniforms.uOpacity.value = smoothstep(9.0, 10.6, t);

    // 10.0s–13.0s 树顶五角星点亮 + 克制辉光与扩散光环
    const starFade = smoothstep(10.0, 10.7, t);
    // 10.2s–12.4s 短暂峰值辉光，之后收敛为恒定星辉
    const starBurst = Math.sin(clamp01((t - 10.1) / 2.3) * Math.PI);
    this.starSystem.starMat.uniforms.uOpacity.value = starFade;
    this.starSystem.starMat.uniforms.uBurst.value = starBurst;
    this.starSystem.starGroup.rotation.y = -this.group.rotation.y + Math.sin(t * 0.9) * 0.15;

    this.starSystem.haloMat.opacity = starFade * (0.42 + starBurst * 0.45);
    const haloScale = 2.1 + starBurst * 1.35 + Math.sin(t * 2.4) * 0.12;
    this.starSystem.haloSprite.scale.set(haloScale, haloScale, 1);

    // 水平扩散能量环（10.2s ~ 12.1s）
    const ringT = clamp01((t - 10.2) / 1.9);
    if (ringT > 0 && ringT < 1) {
      const easeRing = 1.0 - Math.pow(1.0 - ringT, 3);
      const rScale = 0.3 + easeRing * 2.35;
      this.starSystem.ringPoints.scale.set(rScale, 1, rScale);
      this.starSystem.ringMat.opacity = Math.sin(ringT * Math.PI) * 0.68;
    } else {
      this.starSystem.ringMat.opacity = 0;
    }
  }
}

// ============================================================================
// 8. 右侧金色手写粒子祝福："Merry Christmas"（16–20 秒沿笔顺路径凝聚）
// ============================================================================
class HandwrittenGreetingParticles {
  constructor(count) {
    this.count = count;
    this.group = new THREE.Group();
    this.group.position.set(layout.greetingX, layout.greetingY, 0.5);
    this.group.scale.setScalar(layout.greetingScale);
    scene.add(this.group);

    this._sampleTextParticles();
  }

  _sampleTextParticles() {
    // 使用离屏 Canvas 渲染花体字并提取按 X 坐标排序的笔顺采样点
    const w = 1024;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 优先使用优雅花体，降级使用斜体衬线
    ctx.font = 'italic 400 112px "Great Vibes", "Snell Roundhand", "Brush Script MT", Georgia, serif';
    ctx.fillText('Merry Christmas', w / 2, h / 2 + 8);

    const imgData = ctx.getImageData(0, 0, w, h).data;
    const candidates = [];

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const alpha = imgData[(y * w + x) * 4 + 3];
        if (alpha > 95) {
          candidates.push({
            nx: (x - w / 2) / 145, // 映射到 3D 世界坐标宽度约 6.2 单位
            ny: -(y - h / 2) / 145,
            order: x / w, // 0..1 从左到右的连笔书写顺序
          });
        }
      }
    }

    // 按书写方向（从左到右）排序并均匀抽取目标数量
    candidates.sort((a, b) => a.order - b.order);

    const positions = new Float32Array(this.count * 3);
    const startPos = new Float32Array(this.count * 3);
    const targetPos = new Float32Array(this.count * 3);
    const colors = new Float32Array(this.count * 3);
    const sizes = new Float32Array(this.count);
    const writeOrders = new Float32Array(this.count);
    const phases = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      const sample = candidates.length > 0
        ? candidates[Math.floor((i / this.count) * candidates.length)]
        : { nx: 0, ny: 0, order: i / this.count };

      const tx = sample.nx + (Math.random() - 0.5) * 0.022;
      const ty = sample.ny + (Math.random() - 0.5) * 0.022;
      const tz = (Math.random() - 0.5) * 0.08;

      targetPos[i * 3] = tx;
      targetPos[i * 3 + 1] = ty;
      targetPos[i * 3 + 2] = tz;

      // 起点：从树身方向与右侧星尘微风中飘来
      startPos[i * 3] = tx - 1.8 - Math.random() * 2.5;
      startPos[i * 3 + 1] = ty + (Math.random() - 0.5) * 1.8;
      startPos[i * 3 + 2] = (Math.random() - 0.5) * 2.0;

      positions[i * 3] = startPos[i * 3];
      positions[i * 3 + 1] = startPos[i * 3 + 1];
      positions[i * 3 + 2] = startPos[i * 3 + 2];

      writeOrders[i] = sample.order;
      phases[i] = Math.random() * Math.PI * 2;

      // 香槟金到暖琥珀金渐变
      const goldMix = 0.85 + Math.random() * 0.3;
      colors[i * 3] = Math.min(1.0, 1.0 * goldMix);
      colors[i * 3 + 1] = Math.min(1.0, 0.82 * goldMix);
      colors[i * 3 + 2] = Math.min(1.0, 0.42 * goldMix);

      sizes[i] = 0.052 + Math.random() * 0.055;
    }

    this.startPos = startPos;
    this.targetPos = targetPos;
    this.positions = positions;
    this.writeOrders = writeOrders;
    this.phases = phases;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(this.count), 1));

    this.geo = geo;
    this.alphas = geo.attributes.aAlpha.array;

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = color;
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (275.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.01) discard;
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          gl_FragColor = vec4(vColor * 1.4, tex.a * vAlpha);
        }
      `,
    });

    this.points = new THREE.Points(geo, this.mat);
    this.points.renderOrder = 10;
    this.group.add(this.points);
  }

  update(t) {
    this.mat.uniforms.uTime.value = t;
    // 16.0s 开始书写，18.8s 完成全部字母凝聚，18.8s–20.0s+ 保持柔和呼吸与星屑飘散
    const writeStart = 16.0;
    const writeDuration = 2.7;

    if (t < writeStart - 0.2) {
      this.points.visible = false;
      return;
    }
    this.points.visible = true;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const order = this.writeOrders[i];
      const pStart = writeStart + order * (writeDuration - 0.65);
      const localT = clamp01((t - pStart) / 0.72);
      const ease = easeOutCubic(localT);

      const phase = this.phases[i];
      // 书写笔尖汇聚轨迹
      const swirl = (1.0 - ease) * 0.35;
      const breathX = localT >= 1.0 ? Math.sin(t * 1.5 + phase) * 0.012 : 0;
      const breathY = localT >= 1.0 ? Math.cos(t * 1.3 + phase) * 0.014 : 0;

      this.positions[i3] = lerp(this.startPos[i3], this.targetPos[i3], ease) + Math.cos(phase + t * 3.0) * swirl + breathX;
      this.positions[i3 + 1] = lerp(this.startPos[i3 + 1], this.targetPos[i3 + 1], ease) + Math.sin(phase + t * 3.0) * swirl + breathY;
      this.positions[i3 + 2] = lerp(this.startPos[i3 + 2], this.targetPos[i3 + 2], ease);

      const twinkle = 0.78 + 0.22 * Math.sin(t * 3.2 + phase * 6.28);
      this.alphas[i] = smoothstep(0.0, 0.35, localT) * twinkle;
    }

    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
  }
}

// ============================================================================
// 9. 全场环境星尘粒子（营造景深与空气流动感）
// ============================================================================
class AmbientStardust {
  constructor(count) {
    this.count = count;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 15;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
      sizes[i] = 0.03 + Math.random() * 0.07;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSprite: { value: spriteTex },
        uPixelRatio: { value: PERF.pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.25 + aPhase * 6.28) * 0.35;
          p.y += cos(uTime * 0.2 + aPhase * 6.28) * 0.28;
          vAlpha = 0.18 + 0.32 * sin(uTime * 1.4 + aPhase * 12.0);
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (240.0 / max(-mvPosition.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          gl_FragColor = vec4(vec3(0.84, 0.90, 1.0), tex.a * max(vAlpha, 0.05));
        }
      `,
    });

    this.points = new THREE.Points(geo, this.mat);
    this.points.renderOrder = 3;
    scene.add(this.points);
  }

  update(t) {
    this.mat.uniforms.uTime.value = t;
  }
}

const treeSystem = new ChristmasTreeParticles(PERF);
const greetingSystem = new HandwrittenGreetingParticles(PERF.greetingCount);
const stardustSystem = new AmbientStardust(PERF.stardustCount);

// ============================================================================
// 10. 数学缓动工具函数
// ============================================================================
function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// ============================================================================
// 11. 20 秒电影级导演时间轴与交互控制
// ============================================================================
const TOTAL_DURATION = 20.0;
let timelineTime = 0;
let isPaused = false;
let lastFrameMs = performance.now();

const timelineProgressEl = document.getElementById('timeline-progress');
const btnPause = document.getElementById('btn-pause');
const pauseLabel = document.getElementById('pause-label');
const btnReplay = document.getElementById('btn-replay');
const btnMute = document.getElementById('btn-mute');
const muteLabel = document.getElementById('mute-label');
const timelineBar = document.getElementById('timeline-bar');

btnPause.addEventListener('click', () => {
  isPaused = !isPaused;
  pauseLabel.textContent = isPaused ? '继续' : '暂停';
  btnPause.classList.toggle('active', isPaused);
  if (!isPaused) {
    lastFrameMs = performance.now();
  }
});

btnReplay.addEventListener('click', () => {
  timelineTime = 0;
  isPaused = false;
  pauseLabel.textContent = '暂停';
  btnPause.classList.remove('active');
  audioEngine.reset();
  audioEngine.resumeIfNeeded();
  lastFrameMs = performance.now();
});

btnMute.addEventListener('click', () => {
  const nextMuted = !audioEngine.isMuted;
  audioEngine.setMuted(nextMuted);
  muteLabel.textContent = nextMuted ? '取消静音' : '静音';
  btnMute.classList.toggle('active', nextMuted);
});

// 支持点击底部细条跳转到任意时间点查看细节
timelineBar.addEventListener('click', (e) => {
  const rect = timelineBar.getBoundingClientRect();
  const ratio = clamp01((e.clientX - rect.left) / rect.width);
  timelineTime = ratio * TOTAL_DURATION;
  audioEngine.reset();
  audioEngine.resumeIfNeeded();
});

// 响应式画布自适应（保持 16:9 桌面比例与手机竖屏重排）
function handleResize() {
  const rect = stageEl.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height, false);

  layout = getLayoutOffsets();
  treeSystem.group.position.set(layout.treeX, layout.treeY, 0);
  treeSystem.group.scale.setScalar(layout.treeScale);
  greetingSystem.group.position.set(layout.greetingX, layout.greetingY, 0.5);
  greetingSystem.group.scale.setScalar(layout.greetingScale);
}

window.addEventListener('resize', handleResize);
handleResize();

// ============================================================================
// 12. 主渲染循环（requestAnimationFrame + dt 时间差驱动）
// ============================================================================
function animate(nowMs) {
  requestAnimationFrame(animate);

  const rawDt = (nowMs - lastFrameMs) / 1000;
  lastFrameMs = nowMs;
  // 限制单帧最大时间步长，防止切后台后跳帧突兀
  const dt = Math.min(rawDt, 0.05);

  if (!isPaused) {
    timelineTime += dt;
  }

  // 20 秒完整演出结束后停留在完整画面，所有粒子保持缓慢呼吸与闪烁
  const clampedTimeline = Math.min(timelineTime, TOTAL_DURATION);
  // 连续视觉时间用于 20s 后的持续呼吸闪烁
  const continuousTime = timelineTime <= TOTAL_DURATION
    ? timelineTime
    : TOTAL_DURATION + (timelineTime - TOTAL_DURATION);

  // 更新进度条
  timelineProgressEl.style.width = `${(clampedTimeline / TOTAL_DURATION) * 100}%`;

  // 13–16 秒：远景暗色山脊与北极光幕帘显现
  backdrop.auroraUniforms.uTime.value = continuousTime;
  backdrop.auroraUniforms.uOpacity.value = smoothstep(13.0, 15.8, continuousTime) * 0.92;
  backdrop.mountainUniforms.uOpacity.value = smoothstep(12.8, 15.2, continuousTime);

  // 更新圣诞树、手写祝福、星尘、代码与音效
  treeSystem.update(continuousTime);
  greetingSystem.update(continuousTime);
  stardustSystem.update(continuousTime);
  codeEditor.update(clampedTimeline);
  audioEngine.updateTimelineTriggers(clampedTimeline);

  // 镜头呼吸：从开场轻微推进至完整全景并平稳停留
  const camZ = lerp(16.6, 15.2, smoothstep(0.0, 16.0, clampedTimeline));
  const camY = lerp(0.7, 0.25, smoothstep(0.0, 14.0, clampedTimeline)) + Math.sin(continuousTime * 0.35) * 0.06;
  camera.position.set(Math.sin(continuousTime * 0.22) * 0.12, camY, camZ);
  camera.lookAt(0, 0.15, 0);

  renderer.render(scene, camera);
}

// 启动动画
requestAnimationFrame(animate);