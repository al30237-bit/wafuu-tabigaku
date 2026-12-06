// ============================================================================
// 和風旅學｜js/globe-3d.js
// NASA 4K (4096x2048) 真實衛星地表・夜光城市・立體雲層・真實太陽赤緯晝夜 GLSL 演算法
// 兼具博物館桌上黃銅渾天儀地球儀 × 太空星海模式（100% 離線降級安全）
// ============================================================================

export const SPOT_COORDS = {
  sapporo:  { lat: 43.06, lng: 141.35, label: "札幌", major: true },
  hakodate: { lat: 41.77, lng: 140.73, label: "函館", major: false },
  kanazawa: { lat: 36.56, lng: 136.65, label: "金澤", major: true },
  tokyo:    { lat: 35.68, lng: 139.69, label: "東京", major: true },
  fuji:     { lat: 35.36, lng: 138.73, label: "富士", major: false },
  nagoya:   { lat: 35.18, lng: 136.91, label: "名古屋", major: true },
  kyoto:    { lat: 35.01, lng: 135.77, label: "京都", major: true },
  osaka:    { lat: 34.69, lng: 135.50, label: "大阪", major: true },
  nara:     { lat: 34.68, lng: 135.80, label: "奈良", major: false },
  fukuoka:  { lat: 33.59, lng: 130.40, label: "福岡", major: true },
  okinawa:  { lat: 26.21, lng: 127.68, label: "沖繩", major: true }
};

export const ROUTE_ORDER = [
  "okinawa", "fukuoka", "osaka", "kyoto", "nara",
  "nagoya", "kanazawa", "fuji", "tokyo", "hakodate", "sapporo"
];

// CORS-enabled NASA 4K / High-Res Texture URLs (cached by sw.js)
const NASA_TEXTURES = {
  day4k: "https://cdn.jsdelivr.net/gh/turban/webgl-earth@master/images/2_no_clouds_4k.jpg",
  day2k: "https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-blue-marble.jpg",
  night: "https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-night.jpg",
  water: "https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-water.png",
  clouds: "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/earth_clouds_1024.png"
};

// 二十四節氣近似日期表（月, 日, 名稱）
const SOLAR_TERMS = [
  [1, 6, "小寒"], [1, 20, "大寒"], [2, 4, "立春"], [2, 19, "雨水"],
  [3, 6, "驚蟄"], [3, 21, "春分"], [4, 5, "清明"], [4, 20, "穀雨"],
  [5, 6, "立夏"], [5, 21, "小滿"], [6, 6, "芒種"], [6, 21, "夏至"],
  [7, 7, "小暑"], [7, 23, "大暑"], [8, 8, "立秋"], [8, 23, "處暑"],
  [9, 8, "白露"], [9, 23, "秋分"], [10, 8, "寒露"], [10, 23, "霜降"],
  [11, 7, "立冬"], [11, 22, "小雪"], [12, 7, "大雪"], [12, 22, "冬至"]
];

const SOLAR_PRESETS = [
  { key: "live", label: null, declDeg: null },
  { key: "vernal", label: "春分", declDeg: 0.0 },
  { key: "summer", label: "夏至", declDeg: 23.44 },
  { key: "autumn", label: "秋分", declDeg: 0.0 },
  { key: "winter", label: "冬至", declDeg: -23.44 }
];

function latLngToVec3(lat, lng, radius, THREE) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * 真實天文太陽赤緯與日下點（Subsolar Point）演算法
 */
function computeSolarSubpoint(date, presetOverride = null) {
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((date - startOfYear) / 86400000);
  // 真實太陽赤緯公式: δ = 23.44° * sin(360/365 * (N - 81))
  let declDeg = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  if (presetOverride && presetOverride.declDeg !== null) {
    declDeg = presetOverride.declDeg;
  }

  // 太陽直射經度（UTC 12:00 時直射 0° 經線，每小時西移 15°）
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  let subsolarLng = (12 - utcHours) * 15;
  if (subsolarLng > 180) subsolarLng -= 360;
  if (subsolarLng < -180) subsolarLng += 360;

  return { lat: declDeg, lng: subsolarLng };
}

function getCurrentSolarTermName(date) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  let current = SOLAR_TERMS[SOLAR_TERMS.length - 1][2];
  for (const [tm, td, name] of SOLAR_TERMS) {
    if (m > tm || (m === tm && d >= td)) {
      current = name;
    }
  }
  return current;
}

function formatSolarClockBadge(preset) {
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat("zh-Hant", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);
  const termName = preset && preset.label ? preset.label : getCurrentSolarTermName(now);
  return `${termName}・${timeStr} UTC+8`;
}

// ============================================================================
// 離線備援程式化紋理（無網路時即時渲染，載入 NASA 4K 後自動無縫替換）
// ============================================================================
function createFallbackDayTexture(THREE) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, "#0E284D");
  oceanGrad.addColorStop(0.5, "#164A8A");
  oceanGrad.addColorStop(1, "#0E284D");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  const project = (lng, lat) => [((lng + 180) / 360) * w, ((90 - lat) / 180) * h];
  const drawLand = (coords, fill) => {
    ctx.beginPath();
    coords.forEach(([lng, lat], i) => {
      const [x, y] = project(lng, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  drawLand([
    [-10, 36], [-8, 43], [2, 50], [10, 56], [24, 65], [40, 68], [75, 72], [115, 72],
    [145, 68], [168, 64], [162, 54], [142, 52], [136, 44], [129, 36], [124, 38],
    [122, 31], [114, 22], [106, 10], [99, 14], [90, 22], [78, 8], [68, 24],
    [56, 26], [44, 13], [35, 31], [27, 37], [15, 38], [5, 43]
  ], "#3E6B47");
  drawLand([[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -12], [28, -33], [18, -34], [12, -16], [8, 4], [-8, 5]], "#6E6E46");
  drawLand([[-165, 65], [-135, 69], [-95, 68], [-62, 52], [-75, 35], [-81, 25], [-97, 25], [-87, 14], [-105, 20], [-122, 38], [-130, 54]], "#446D4B");
  drawLand([[-78, 9], [-60, 8], [-35, -6], [-41, -22], [-58, -38], [-68, -54], [-74, -44], [-81, -5]], "#3C6E44");
  drawLand([[114, -22], [130, -12], [142, -11], [153, -27], [147, -38], [135, -34], [115, -34]], "#8A6B47");
  // 日本列島
  drawLand([[140.0, 42.1], [141.6, 45.4], [145.4, 43.3], [143.2, 41.9]], "#54945C");
  drawLand([[140.5, 41.2], [141.9, 39.2], [140.8, 35.6], [139.0, 34.8], [135.2, 34.2], [131.0, 34.0], [131.8, 34.8], [137.1, 37.2], [140.0, 40.5]], "#54945C");
  drawLand([[130.1, 33.9], [131.8, 33.3], [130.9, 31.1], [129.8, 32.4]], "#54945C");

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFallbackNightTexture(THREE) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#040812";
  ctx.fillRect(0, 0, w, h);

  const project = (lng, lat) => [((lng + 180) / 360) * w, ((90 - lat) / 180) * h];
  const lights = [
    [139.7, 35.7, 10], [135.5, 34.7, 9], [136.9, 35.2, 7], [130.4, 33.6, 7], [141.3, 43.1, 6],
    [121.5, 25.0, 7], [127.0, 37.5, 8], [121.4, 31.2, 9], [116.4, 39.9, 8], [114.1, 22.3, 8],
    [2.3, 48.8, 9], [12.5, 41.9, 8], [-0.1, 51.5, 9], [-74.0, 40.7, 9]
  ];
  lights.forEach(([lng, lat, r]) => {
    const [x, y] = project(lng, lat);
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, "rgba(255, 215, 130, 0.95)");
    g.addColorStop(0.5, "rgba(255, 165, 65, 0.35)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFallbackCloudTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = 24 + Math.random() * 208;
    const rx = 20 + Math.random() * 42;
    const ry = 6 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, "rgba(255, 255, 255, 0.42)");
    g.addColorStop(0.55, "rgba(235, 245, 255, 0.14)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createWoodTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#CFAF84";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(128, 88, 48, 0.22)" : "rgba(255, 240, 215, 0.14)";
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 自訂 GLSL Shader：NASA 4K 日夜晨昏線 + 夜光城市 + 海洋反光 + 大氣 Fresnel 光暈
// ============================================================================
const EARTH_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_FRAGMENT_SHADER = `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uWaterMap;
  uniform vec3 uSunDir;
  uniform float uHasWaterMap;
  uniform float uCinemaFx;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vPositionWorld);

    float ndotl = dot(N, L);
    float dayFactor = smoothstep(-0.16, 0.24, ndotl);
    float twilight = exp(-pow((ndotl + 0.02) * 5.2, 2.0)) * uCinemaFx;

    vec3 dayTex = texture2D(uDayMap, vUv).rgb;
    vec3 nightTex = texture2D(uNightMap, vUv).rgb;

    // 日間漫反射與海洋鏡面日光反射
    float diffuse = clamp(ndotl * 1.15 + 0.16, 0.14, 1.2);
    vec3 dayColor = dayTex * diffuse;

    vec3 H = normalize(L + V);
    float waterMask = uHasWaterMap > 0.5 ? texture2D(uWaterMap, vUv).r : 0.25;
    float spec = pow(max(dot(N, H), 0.0), 36.0) * waterMask * max(ndotl, 0.0) * 0.55 * uCinemaFx;
    dayColor += vec3(0.85, 0.92, 1.0) * spec;

    // 夜間藍暗地表＋NASA 金色夜光城市
    vec3 nightBase = dayTex * vec3(0.05, 0.08, 0.16);
    vec3 cityLights = nightTex * vec3(1.45, 1.12, 0.72) * (1.0 - smoothstep(-0.14, 0.16, ndotl));
    vec3 nightColor = nightBase + cityLights * (0.95 + 0.45 * uCinemaFx);

    // 晨昏線橘金散射暮光
    vec3 sunsetTint = vec3(0.95, 0.42, 0.16) * twilight * 0.42;

    // 大氣邊緣藍光（Fresnel）
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    vec3 rimGlow = vec3(0.28, 0.62, 1.0) * fresnel * (0.28 + 0.38 * dayFactor) * uCinemaFx;

    vec3 finalColor = mix(nightColor, dayColor, dayFactor) + sunsetTint + rimGlow;
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = `
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = `
  uniform vec3 uSunDir;
  uniform float uIntensity;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    float rim = pow(clamp(0.68 - dot(N, V), 0.0, 1.0), 3.0);
    float sunSide = smoothstep(-0.4, 0.6, dot(-N, normalize(uSunDir)));
    vec3 col = mix(vec3(0.18, 0.45, 0.92), vec3(0.45, 0.78, 1.0), sunSide);
    gl_FragColor = vec4(col, rim * uIntensity);
  }
`;

export function createInteractiveGlobe({
  containerEl,
  canvasEl,
  labelsLayerEl,
  clockBadgeEl,
  spots,
  getSelectedSpotId,
  getStamps,
  onSelectSpot
}) {
  if (!containerEl || !canvasEl || typeof window.THREE === "undefined") {
    return null;
  }

  const THREE = window.THREE;
  let renderer, scene, camera;
  let globePivot, earthMesh, earthUniforms, cloudsMesh, cloudsMat, haloMesh, haloUniforms;
  let standGroup, starsPoints, deepStarsPoints;
  let autoRotate = true;
  let spaceMode = false;
  let cinemaFx = true;
  let isVisible = true;
  let solarPresetIndex = 0;

  // 預設對準日本（東經 137°, 北緯 35°）
  let targetRotY = -((137 + 90) * Math.PI) / 180;
  let targetRotX = (34 * Math.PI) / 180;
  let currentRotY = targetRotY;
  let currentRotX = targetRotX;

  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const RADIUS = 1.48;
  const spotAnchors = [];
  const labelEls = new Map();

  function loadNasa4KTextures() {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    const applyAniso = tex => {
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
      tex.needsUpdate = true;
      return tex;
    };

    // 嘗試載入 NASA 4K (4096x2048)，失敗則降級至 NASA 2K
    loader.load(
      NASA_TEXTURES.day4k,
      tex => {
        earthUniforms.uDayMap.value = applyAniso(tex);
      },
      undefined,
      () => {
        loader.load(NASA_TEXTURES.day2k, tex => {
          earthUniforms.uDayMap.value = applyAniso(tex);
        });
      }
    );

    // NASA Black Marble 夜光城市
    loader.load(NASA_TEXTURES.night, tex => {
      earthUniforms.uNightMap.value = applyAniso(tex);
    });

    // 海洋鏡面遮罩
    loader.load(NASA_TEXTURES.water, tex => {
      earthUniforms.uWaterMap.value = applyAniso(tex);
      earthUniforms.uHasWaterMap.value = 1.0;
    });

    // 立體雲層
    loader.load(NASA_TEXTURES.clouds, tex => {
      cloudsMat.map = applyAniso(tex);
      cloudsMat.alphaMap = tex;
      cloudsMat.opacity = 0.62;
      cloudsMat.needsUpdate = true;
    });
  }

  function updateSunDirection() {
    const preset = SOLAR_PRESETS[solarPresetIndex];
    const subsolar = computeSolarSubpoint(new Date(), preset);
    const localSun = latLngToVec3(subsolar.lat, subsolar.lng, 1.0, THREE).normalize();
    // 轉換至目前地球旋轉後的世界座標
    const worldSun = localSun.clone().applyQuaternion(globePivot.quaternion).normalize();
    earthUniforms.uSunDir.value.copy(worldSun);
    haloUniforms.uSunDir.value.copy(worldSun);
  }

  function updateClockBadge() {
    if (!clockBadgeEl) return;
    const preset = SOLAR_PRESETS[solarPresetIndex];
    clockBadgeEl.textContent = formatSolarClockBadge(preset);
  }

  function init() {
    const rect = containerEl.getBoundingClientRect();
    const width = Math.max(300, rect.width || 500);
    const height = Math.max(340, rect.height || 480);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 5.15);
    camera.lookAt(0, -0.05, 0);

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // 光源（供黃銅支架、木座與雲層使用）
    scene.add(new THREE.AmbientLight(0x8ea9d4, 0.68));
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
    keyLight.position.set(5, 4, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x4b92ff, 0.58);
    fillLight.position.set(-5, 1, -4);
    scene.add(fillLight);

    // 雙層太空星海（一般星光＋太空模式深空星海）
    const makeStars = (count, spread, size, palette) => {
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * spread;
        pos[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.8;
        pos[i * 3 + 2] = -5 - Math.random() * 18;
        c.setHex(palette[i % palette.length]);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      return new THREE.Points(
        geo,
        new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: 0.72 })
      );
    };

    starsPoints = makeStars(480, 28, 0.05, [0xfff4dc, 0xcfe2ff, 0xffd79c]);
    deepStarsPoints = makeStars(1500, 34, 0.042, [0xffffff, 0x9ec5ff, 0xffe2a8, 0xd8c2ff]);
    deepStarsPoints.visible = false;
    scene.add(starsPoints);
    scene.add(deepStarsPoints);

    // 地球軸心
    globePivot = new THREE.Group();
    globePivot.position.y = 0.08;
    scene.add(globePivot);

    // NASA 4K 日夜 Shader 地球
    earthUniforms = {
      uDayMap: { value: createFallbackDayTexture(THREE) },
      uNightMap: { value: createFallbackNightTexture(THREE) },
      uWaterMap: { value: createFallbackNightTexture(THREE) },
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0.5).normalize() },
      uHasWaterMap: { value: 0.0 },
      uCinemaFx: { value: 1.0 }
    };

    const earthMat = new THREE.ShaderMaterial({
      uniforms: earthUniforms,
      vertexShader: EARTH_VERTEX_SHADER,
      fragmentShader: EARTH_FRAGMENT_SHADER
    });
    earthMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 64, 64), earthMat);
    globePivot.add(earthMesh);

    // 立體雲層球體
    cloudsMat = new THREE.MeshLambertMaterial({
      map: createFallbackCloudTexture(THREE),
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS + 0.025, 56, 56), cloudsMat);
    globePivot.add(cloudsMesh);

    // 大氣藍光外層（Fresnel Shader）
    haloUniforms = {
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0.5).normalize() },
      uIntensity: { value: 0.9 }
    };
    haloMesh = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS + 0.13, 56, 56),
      new THREE.ShaderMaterial({
        uniforms: haloUniforms,
        vertexShader: ATMOSPHERE_VERTEX_SHADER,
        fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    globePivot.add(haloMesh);

    // 博物館桌上黃銅渾天儀支架與車床木質底座
    standGroup = new THREE.Group();
    standGroup.position.y = 0.08;

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xdec07c,
      metalness: 0.72,
      roughness: 0.24
    });

    // 黃銅子午環（傾角 23.4° 呼應地軸）
    const meridianRing = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 0.2, 0.028, 18, 108), brassMat);
    meridianRing.rotation.y = Math.PI * 0.14;
    standGroup.add(meridianRing);

    // 黃銅水平地平環
    const horizonRing = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 0.36, 0.026, 18, 108), brassMat);
    horizonRing.rotation.x = Math.PI / 2 - 0.14;
    horizonRing.position.y = -0.18;
    standGroup.add(horizonRing);

    // 黃銅極軸接腳
    const topPin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 16), brassMat);
    topPin.position.set(0, RADIUS + 0.09, 0);
    standGroup.add(topPin);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.42, 24), brassMat);
    stem.position.y = -(RADIUS + 0.26);
    standGroup.add(stem);

    // 車床精雕木質底座
    const woodMat = new THREE.MeshStandardMaterial({
      map: createWoodTexture(THREE),
      roughness: 0.58,
      metalness: 0.06
    });
    const basePoints = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.76, -0.34),
      new THREE.Vector2(0.74, -0.25),
      new THREE.Vector2(0.62, -0.18),
      new THREE.Vector2(0.56, -0.05),
      new THREE.Vector2(0.42, 0.04),
      new THREE.Vector2(0.12, 0.06),
      new THREE.Vector2(0.0, 0.06)
    ];
    const woodBase = new THREE.Mesh(new THREE.LatheGeometry(basePoints, 48), woodMat);
    woodBase.position.y = -(RADIUS + 0.45);
    standGroup.add(woodBase);

    scene.add(standGroup);

    buildJapanRoutesAndNodes();
    buildLabelElements();
    loadNasa4KTextures();

    if (clockBadgeEl) {
      updateClockBadge();
      clockBadgeEl.style.pointerEvents = "auto";
      clockBadgeEl.style.cursor = "pointer";
      clockBadgeEl.title = "點擊切換節氣（即時／春分／夏至／秋分／冬至）觀察真實太陽赤緯晝夜";
      clockBadgeEl.addEventListener("click", () => {
        solarPresetIndex = (solarPresetIndex + 1) % SOLAR_PRESETS.length;
        updateClockBadge();
      });
      setInterval(updateClockBadge, 30000);
    }

    bindPointerEvents();
    window.addEventListener("resize", handleResize);
    animate();
  }

  function buildJapanRoutesAndNodes() {
    const pinMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
    const pinGeo = new THREE.SphereGeometry(0.025, 12, 12);

    spots.forEach(spot => {
      const coord = SPOT_COORDS[spot.id];
      if (!coord) return;
      const pos = latLngToVec3(coord.lat, coord.lng, RADIUS + 0.032, THREE);
      const node = new THREE.Mesh(pinGeo, pinMat.clone());
      node.position.copy(pos);
      globePivot.add(node);
      spotAnchors.push({ spot, coord, localPos: pos.clone(), mesh: node });
    });

    const routePoints = [];
    for (let i = 0; i < ROUTE_ORDER.length - 1; i++) {
      const a = SPOT_COORDS[ROUTE_ORDER[i]];
      const b = SPOT_COORDS[ROUTE_ORDER[i + 1]];
      if (!a || !b) continue;
      const v1 = latLngToVec3(a.lat, a.lng, RADIUS + 0.034, THREE);
      const v2 = latLngToVec3(b.lat, b.lng, RADIUS + 0.034, THREE);
      const mid = v1.clone().add(v2).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + 0.095);
      const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
      routePoints.push(...curve.getPoints(16));
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints(routePoints);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf7d782, transparent: true, opacity: 0.94 });
    globePivot.add(new THREE.Line(lineGeo, lineMat));
  }

  function buildLabelElements() {
    if (!labelsLayerEl) return;
    labelsLayerEl.innerHTML = "";
    spotAnchors.forEach(({ spot, coord }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "globe-city-pill" + (coord.major ? " major" : "");
      btn.textContent = coord.label;
      btn.dataset.spotId = spot.id;
      btn.addEventListener("click", e => {
        e.stopPropagation();
        focusSpot(spot.id);
        if (typeof onSelectSpot === "function") onSelectSpot(spot.id);
      });
      labelsLayerEl.appendChild(btn);
      labelEls.set(spot.id, btn);
    });
  }

  function updateLabelsProjection() {
    if (!labelsLayerEl || !camera || !globePivot) return;
    const width = containerEl.clientWidth;
    const height = containerEl.clientHeight;
    const selectedId = getSelectedSpotId();
    const stamps = getStamps() || [];

    const worldPos = new THREE.Vector3();
    const camDir = new THREE.Vector3();

    spotAnchors.forEach(({ spot, coord, localPos, mesh }) => {
      const el = labelEls.get(spot.id);
      if (!el) return;

      worldPos.copy(localPos).applyMatrix4(globePivot.matrixWorld);
      const normal = worldPos.clone().sub(globePivot.position).normalize();
      camDir.copy(camera.position).sub(worldPos).normalize();
      const facing = normal.dot(camDir);

      const isActive = spot.id === selectedId;
      const hasStamp = stamps.includes(spot.id);
      mesh.material.color.setHex(isActive ? 0xff6b4a : hasStamp ? 0x8be28b : 0xfff0c2);

      if (facing < 0.18) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        return;
      }

      const projected = worldPos.clone().project(camera);
      const sx = (projected.x * 0.5 + 0.5) * width;
      const sy = (-projected.y * 0.5 + 0.5) * height;

      el.classList.toggle("active", isActive);
      el.textContent = (hasStamp ? "💮" : "") + coord.label;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -125%)`;
      el.style.opacity = isActive ? "1" : coord.major ? String(Math.min(0.96, facing + 0.35)) : String(Math.min(0.75, facing));
      el.style.pointerEvents = "auto";
      el.style.zIndex = isActive ? "20" : coord.major ? "10" : "5";
    });
  }

  function focusSpot(spotId) {
    const coord = SPOT_COORDS[spotId];
    if (!coord) return;
    targetRotY = -((coord.lng + 90) * Math.PI) / 180;
    targetRotX = Math.max(-0.9, Math.min(0.95, (coord.lat * Math.PI) / 180));
  }

  function bindPointerEvents() {
    canvasEl.addEventListener("pointerdown", e => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvasEl.setPointerCapture?.(e.pointerId);
    });
    canvasEl.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.0075;
      targetRotX = Math.max(-1.05, Math.min(1.05, targetRotX + dy * 0.0065));
    });
    const stopDrag = () => {
      dragging = false;
    };
    canvasEl.addEventListener("pointerup", stopDrag);
    canvasEl.addEventListener("pointercancel", stopDrag);
  }

  function handleResize() {
    if (!renderer || !camera || !containerEl) return;
    const width = containerEl.clientWidth;
    const height = containerEl.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible || !renderer || !scene || !camera) return;

    if (autoRotate && !dragging) {
      targetRotY += 0.0018;
    }

    currentRotY += (targetRotY - currentRotY) * 0.08;
    currentRotX += (targetRotX - currentRotX) * 0.08;

    globePivot.rotation.y = currentRotY;
    globePivot.rotation.x = currentRotX;
    globePivot.updateMatrixWorld(true);

    updateSunDirection();
    earthUniforms.uCinemaFx.value = cinemaFx ? 1.0 : 0.25;
    haloUniforms.uIntensity.value = cinemaFx ? 0.95 : 0.25;

    if (cloudsMesh) {
      cloudsMesh.rotation.y += cinemaFx ? 0.00055 : 0.00018;
      cloudsMesh.visible = true;
    }
    if (standGroup) {
      standGroup.visible = !spaceMode;
    }
    if (deepStarsPoints) {
      deepStarsPoints.visible = spaceMode;
      if (spaceMode) deepStarsPoints.rotation.y += 0.00025;
    }
    if (starsPoints) {
      starsPoints.material.opacity = spaceMode ? 0.95 : cinemaFx ? 0.72 : 0.3;
    }

    updateLabelsProjection();
    renderer.render(scene, camera);
  }

  init();

  return {
    focusSpot,
    resize: handleResize,
    setVisible(v) {
      isVisible = Boolean(v);
      if (isVisible) handleResize();
    },
    toggleAutoRotate() {
      autoRotate = !autoRotate;
      return autoRotate;
    },
    toggleSpaceMode() {
      spaceMode = !spaceMode;
      camera.position.z = spaceMode ? 4.35 : 5.15;
      return spaceMode;
    },
    toggleCinemaFx() {
      cinemaFx = !cinemaFx;
      return cinemaFx;
    },
    resetToJapan() {
      focusSpot(getSelectedSpotId() || "tokyo");
    }
  };
}
