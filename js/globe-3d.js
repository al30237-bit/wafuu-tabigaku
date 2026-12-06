// ============================================================================
// 和風旅學｜js/globe-3d.js
// 博物館級 3D 黃銅渾天儀地球儀（對標 isvincent 3D-1942-1 視覺規格）
// - NASA 4K (4096x2048) 日間衛星、夜光城市、地形凹凸／海洋粗度／雲層三合一貼圖
// - 自訂 GLSL 地球晝夜晨昏線、雲層、大氣 Fresnel 散射著色器
// - 23.44° 地軸傾斜、36 刻度黃銅子午環、地平環三腳架、胡桃木車床底座與展台柔影
// - 真實太陽赤緯晝夜演算法、慣性「撥動地球」、滑鼠滾輪／手機雙指縮放、太空星海模式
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

const TEX_BASE = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/";
const D2R = Math.PI / 180;
const TILT = 23.44 * D2R;
const RING_R = 1.13;

const SEASONS = [
  { key: "spring", label: "春分", doy: 80 },
  { key: "summer", label: "夏至", doy: 173 },
  { key: "autumn", label: "秋分", doy: 266 },
  { key: "winter", label: "冬至", doy: 356 }
];

function ll2v(lon, lat, r, THREE) {
  const phi = (90 - lat) * D2R;
  const th = (lon + 180) * D2R;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(th),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(th)
  );
}

function makeCanvasTexture(w, h, drawFn, THREE) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  drawFn(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function solidTex(r, g, b, THREE) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

function loadTex(url, THREE, maxAniso) {
  return new Promise(resolve => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      url,
      t => {
        t.anisotropy = Math.min(8, maxAniso || 4);
        t.needsUpdate = true;
        resolve(t);
      },
      undefined,
      () => resolve(null)
    );
  });
}

// 離線備援地球紋理
function createFallbackDayTexture(THREE) {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#102C54");
    g.addColorStop(0.5, "#174B8C");
    g.addColorStop(1, "#0E294D");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const pr = (lng, lat) => [((lng + 180) / 360) * w, ((90 - lat) / 180) * h];
    const poly = (pts, col) => {
      ctx.beginPath();
      pts.forEach(([lo, la], i) => (i ? ctx.lineTo(...pr(lo, la)) : ctx.moveTo(...pr(lo, la))));
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    poly([[-10,36],[-8,43],[2,50],[10,56],[24,65],[40,68],[75,72],[115,72],[145,68],[168,64],[162,54],[142,52],[136,44],[129,36],[124,38],[122,31],[114,22],[106,10],[99,14],[90,22],[78,8],[68,24],[56,26],[44,13],[35,31],[27,37],[15,38],[5,43]], "#3E6B47");
    poly([[-17,15],[-6,35],[10,37],[32,31],[43,12],[51,11],[40,-12],[28,-33],[18,-34],[12,-16],[8,4],[-8,5]], "#6E6E46");
    poly([[-165,65],[-135,69],[-95,68],[-62,52],[-75,35],[-81,25],[-97,25],[-87,14],[-105,20],[-122,38],[-130,54]], "#446D4B");
    poly([[-78,9],[-60,8],[-35,-6],[-41,-22],[-58,-38],[-68,-54],[-74,-44],[-81,-5]], "#3C6E44");
    poly([[114,-22],[130,-12],[142,-11],[153,-27],[147,-38],[135,-34],[115,-34]], "#8A6B47");
    poly([[140,42.1],[141.6,45.4],[145.4,43.3],[143.2,41.9]], "#56965E");
    poly([[140.5,41.2],[141.9,39.2],[140.8,35.6],[139,34.8],[135.2,34.2],[131,34],[131.8,34.8],[137.1,37.2],[140,40.5]], "#56965E");
    poly([[130.1,33.9],[131.8,33.3],[130.9,31.1],[129.8,32.4]], "#56965E");
  }, THREE);
}

// ============================================================================
// GLSL 著色器（1:1 還原博物館級 4K 凹凸法線、海洋高光、夜光城市、晨昏線與大氣散射）
// ============================================================================
const EARTH_VS = `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    vUv = uv;
    vN = normal;
    vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const EARTH_FS = `
  uniform sampler2D uDay;
  uniform sampler2D uNight;
  uniform sampler2D uBRC;
  uniform vec3 uSun;
  uniform vec3 uCam;
  uniform float uReal;
  uniform float uLights;
  uniform vec2 uTexel;
  uniform float uBump;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;

  void main() {
    vec3 n = normalize(vN);
    vec3 east = normalize(vec3(n.z, 0.0, -n.x) + 1e-5);
    vec3 north = cross(n, east);

    float h0 = texture2D(uBRC, vUv).r;
    float hx = texture2D(uBRC, vUv + vec2(uTexel.x, 0.0)).r;
    float hy = texture2D(uBRC, vUv + vec2(0.0, uTexel.y)).r;
    vec3 nb = normalize(n - (hx - h0) * uBump * east - (hy - h0) * uBump * north);

    vec3 sun = normalize(uSun);
    vec3 v = normalize(uCam - vP);
    float geo = dot(n, sun);
    float dayAmt = mix(1.0, smoothstep(-0.10, 0.20, geo), uReal);

    vec3 day = texture2D(uDay, vUv).rgb;
    float diff = mix(0.92 + 0.12 * dot(nb, v), max(dot(nb, sun), 0.0) * 1.2 + 0.04, uReal);
    vec3 col = day * diff;

    float rough = texture2D(uBRC, vUv).g;
    vec3 hlf = normalize(sun + v);
    float spec = pow(max(dot(nb, hlf), 0.0), 48.0) * (1.0 - rough) * 0.9 * dayAmt * uReal;
    col += spec * vec3(1.0, 0.92, 0.78);

    vec3 night = texture2D(uNight, vUv).rgb * vec3(1.25, 1.05, 0.78) * 2.2 * uLights;
    col = mix(night + day * 0.02, col, dayAmt);

    // 晨昏線暖橘暮光
    float term = smoothstep(0.22, 0.0, abs(geo)) * uReal;
    col = mix(col, col * vec3(1.25, 0.72, 0.48), term * 0.42);

    // 大氣邊緣藍光
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float litRim = mix(1.0, smoothstep(-0.25, 0.45, geo), uReal);
    col += vec3(0.32, 0.58, 1.0) * fres * (0.08 + 0.75 * litRim);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_FS = `
  uniform sampler2D uBRC;
  uniform vec3 uSun;
  uniform float uReal;
  uniform float uShift;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;

  void main() {
    float a = texture2D(uBRC, vec2(fract(vUv.x + uShift), vUv.y)).b;
    a = smoothstep(0.12, 0.9, a);
    float lit = mix(1.0, smoothstep(-0.15, 0.35, dot(normalize(vN), normalize(uSun))), uReal);
    vec3 c = mix(vec3(0.05, 0.07, 0.1), vec3(1.0, 0.98, 0.95), lit);
    gl_FragColor = vec4(c, a * uOpacity * (0.25 + 0.75 * lit));
  }
`;

const ATMO_VS = `
  varying vec3 vNv;
  varying vec3 vPv;
  void main() {
    vNv = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vPv = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const ATMO_FS = `
  uniform vec3 uSunView;
  uniform float uReal;
  varying vec3 vNv;
  varying vec3 vPv;
  void main() {
    vec3 n = normalize(vNv);
    vec3 v = normalize(-vPv);
    float rim = pow(clamp(1.0 + dot(n, v), 0.0, 1.0), 2.2);
    float edge = smoothstep(0.0, 0.35, -dot(n, v));
    float lit = mix(1.0, smoothstep(-0.5, 0.6, dot(n, normalize(uSunView))), uReal);
    vec3 c = mix(vec3(0.95, 0.5, 0.25), vec3(0.35, 0.62, 1.0), lit);
    gl_FragColor = vec4(c, rim * edge * (0.25 + 0.95 * lit));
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
  let tiltGroup, spinGroup, earthMesh, earthMat, cloudsMesh, cloudMat, atmoMesh, atmoMat;
  let standGroup, spotLight, sunLight, starsPoints, sunSprite;
  let glowTexCache = null;

  let isVisible = true;
  let autoRotate = true;
  let spaceMode = false;
  let cinemaFx = true;
  let seasonIdx = 0; // 春分預設，可點擊左上角切換四季
  let hourCN = 12.5; // 12:30 UTC+8
  let spinVel = 0;
  let sunWorld = new THREE.Vector3(1, 0, 0);

  // 球座標軌道鏡頭（支援桌面拖曳＋滾輪縮放、手機單指旋轉＋雙指縮放）
  let camTarget = { theta: 0.22, phi: 1.24, radius: 3.75 };
  let camCurrent = { ...camTarget };
  const activePointers = new Map();
  let lastPinchDist = 0;

  const pinItems = [];
  const pulses = [];
  const travelers = [];
  const labelEls = new Map();

  function getGlowTex() {
    if (glowTexCache) return glowTexCache;
    glowTexCache = makeCanvasTexture(64, 64, ctx => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.35, "rgba(255,255,255,0.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }, THREE);
    return glowTexCache;
  }

  function updateClockBadge() {
    if (!clockBadgeEl) return;
    const s = SEASONS[seasonIdx];
    const hh = String(Math.floor(hourCN) % 24).padStart(2, "0");
    const mm = String(Math.floor((hourCN % 1) * 60)).padStart(2, "0");
    clockBadgeEl.textContent = `${s.label}・${hh}:${mm} UTC+8`;
  }

  function applySun() {
    const doy = SEASONS[seasonIdx].doy;
    const decl = 23.44 * Math.sin(((2 * Math.PI) / 365) * (284 + doy));
    const utc = hourCN - 8;
    const lonSS = (((12 - utc) * 15 + 540) % 360) - 180;

    // 太陽在畫面右前方，地球隨時間自轉，真實晨昏線掃過大地
    const alpha0 = 0.95;
    const L = lonSS * D2R;
    const aLocal = Math.atan2(Math.cos(L), -Math.sin(L));
    spinGroup.rotation.y = alpha0 - aLocal;

    const d = decl * D2R;
    const sunG = new THREE.Vector3(Math.sin(alpha0) * Math.cos(d), Math.sin(d), Math.cos(alpha0) * Math.cos(d));
    sunWorld.copy(sunG.applyAxisAngle(new THREE.Vector3(0, 0, 1), -TILT).normalize());

    if (sunLight) sunLight.position.copy(sunWorld).multiplyScalar(10);
    if (sunSprite) sunSprite.position.copy(sunWorld).multiplyScalar(55);
    updateClockBadge();
  }

  function buildGraticule() {
    const pts = [];
    const r = 1.0025;
    for (let lat = -75; lat <= 75; lat += 15) {
      for (let lon = -180; lon < 180; lon += 4) pts.push(ll2v(lon, lat, r, THREE), ll2v(lon + 4, lat, r, THREE));
    }
    for (let lon = -180; lon < 180; lon += 15) {
      for (let lat = -88; lat < 88; lat += 4) pts.push(ll2v(lon, lat, r, THREE), ll2v(lon, lat + 4, r, THREE));
    }
    const grid = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xe8d6a8, transparent: true, opacity: 0.16, depthWrite: false })
    );

    const special = [];
    [0, 23.44, -23.44].forEach(lat => {
      for (let lon = -180; lon < 180; lon += 3) special.push(ll2v(lon, lat, 1.003, THREE), ll2v(lon + 3, lat, 1.003, THREE));
    });
    const spLine = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(special),
      new THREE.LineDashedMaterial({ color: 0xffc46b, dashSize: 0.012, gapSize: 0.01, transparent: true, opacity: 0.45 })
    );
    spLine.computeLineDistances();
    grid.add(spLine);
    spinGroup.add(grid);
  }

  function buildPinsAndArcs() {
    const up = new THREE.Vector3(0, 1, 0);
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, metalness: 0.8, roughness: 0.3 });

    spots.forEach(spot => {
      const c = SPOT_COORDS[spot.id];
      if (!c) return;
      const g = new THREE.Group();
      const pos = ll2v(c.lng, c.lat, 1.0, THREE);
      g.position.copy(pos);
      g.quaternion.setFromUnitVectors(up, pos.clone().normalize());

      const h = c.major ? 0.068 : 0.048;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, h, 6), stalkMat);
      stalk.position.y = h / 2;

      const headColor = c.major ? 0xffcf6b : 0xf2a03c;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(c.major ? 0.014 : 0.01, 14, 10),
        new THREE.MeshStandardMaterial({ color: headColor, emissive: headColor, emissiveIntensity: 0.55, roughness: 0.35 })
      );
      head.position.y = h;

      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(0.012, 0.016, 28),
        new THREE.MeshBasicMaterial({ color: headColor, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
      );
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.y = 0.002;
      pulse.userData.phase = Math.random() * 2;
      pulses.push(pulse);

      g.add(stalk, head, pulse);
      spinGroup.add(g);
      pinItems.push({ spot, coord: c, group: g, head, height: h });
    });

    // 立體金色航線管＋流動光點
    for (let i = 0; i < ROUTE_ORDER.length - 1; i++) {
      const a = SPOT_COORDS[ROUTE_ORDER[i]];
      const b = SPOT_COORDS[ROUTE_ORDER[i + 1]];
      if (!a || !b) continue;
      const va = ll2v(a.lng, a.lat, 1, THREE).normalize();
      const vb = ll2v(b.lng, b.lat, 1, THREE).normalize();
      const ang = Math.max(0.001, va.angleTo(vb));
      const pts = [];
      for (let k = 0; k <= 36; k++) {
        const f = k / 36;
        const v = new THREE.Vector3()
          .copy(va)
          .multiplyScalar(Math.sin((1 - f) * ang) / Math.sin(ang))
          .add(vb.clone().multiplyScalar(Math.sin(f * ang) / Math.sin(ang)));
        pts.push(v.multiplyScalar(1.005 + Math.sin(f * Math.PI) * 0.045));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 48, 0.0032, 6, false),
        new THREE.MeshBasicMaterial({ color: 0xffd77d, transparent: true, opacity: 0.85 })
      );
      spinGroup.add(tube);

      if (i % 2 === 0) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: getGlowTex(), color: 0xffe2a3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        glow.scale.setScalar(0.065);
        dot.add(glow);
        spinGroup.add(dot);
        travelers.push({ curve, dot, t: Math.random(), speed: 0.24 });
      }
    }
  }

  function buildStand() {
    standGroup = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 0.88, roughness: 0.25 });

    const woodTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = "#5a3418";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.strokeStyle = `rgba(${30 + Math.random() * 40},${15 + Math.random() * 20},5,${0.25 + Math.random() * 0.35})`;
        ctx.lineWidth = 1 + Math.random() * 3;
        ctx.beginPath();
        const y = Math.random() * h;
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 6);
        ctx.stroke();
      }
    }, THREE);
    const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.05 });

    // 黃銅子午環（傾角 -23.44°＋36 個實體黃銅刻度＋南北極軸針）
    const ringHolder = new THREE.Group();
    ringHolder.rotation.z = -TILT;
    ringHolder.add(new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.016, 16, 200), brass));

    const tickGeo = new THREE.BoxGeometry(0.004, 0.022, 0.034);
    const ticks = new THREE.InstancedMesh(tickGeo, brass, 36);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
      m.compose(
        new THREE.Vector3(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0),
        q,
        new THREE.Vector3(1, i % 3 === 0 ? 1.8 : 1, 1)
      );
      ticks.setMatrixAt(i, m);
    }
    ringHolder.add(ticks);

    [-1, 1].forEach(s => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 12), brass);
      pin.position.y = s * 1.07;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), brass);
      cap.position.y = s * RING_R;
      ringHolder.add(pin, cap);
    });
    standGroup.add(ringHolder);

    // 水平黃銅地平環
    const horizon = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.012, 10, 180), brass);
    horizon.rotation.x = Math.PI / 2;
    standGroup.add(horizon);

    // 黃銅接頭與車床胡桃木底座
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 16), brass);
    yoke.position.y = -RING_R - 0.05;
    standGroup.add(yoke);

    const prof = [
      [0.0, 0], [0.62, 0], [0.64, 0.03], [0.6, 0.07], [0.42, 0.1], [0.36, 0.16],
      [0.2, 0.2], [0.12, 0.28], [0.1, 0.42], [0.13, 0.48], [0.08, 0.53], [0.06, 0.6]
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const base = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), wood);
    base.position.y = -RING_R - 0.71;
    standGroup.add(base);

    // 三支黃銅斜撐腳連接地平環與木座
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.28, 10), brass);
      const top = new THREE.Vector3(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2);
      const bot = new THREE.Vector3(Math.cos(a) * 0.4, -RING_R - 0.58, Math.sin(a) * 0.4);
      leg.position.copy(top.clone().add(bot).multiplyScalar(0.5));
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
      leg.scale.y = top.distanceTo(bot) / 1.28;
      standGroup.add(leg);
    }

    // 深色展台與底座柔影
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.6, 0.18, 64),
      new THREE.MeshStandardMaterial({ color: 0x1c1f1d, roughness: 0.6, metalness: 0.1 })
    );
    plinth.position.y = -RING_R - 0.8;

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 48),
      new THREE.MeshBasicMaterial({
        map: makeCanvasTexture(128, 128, ctx => {
          const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
          g.addColorStop(0, "rgba(0,0,0,0.75)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, 128, 128);
        }, THREE),
        transparent: true,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -RING_R - 0.709;
    standGroup.add(plinth, shadow);
    scene.add(standGroup);
  }

  function buildSpace() {
    const n = window.innerWidth < 768 ? 1400 : 3000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random();
      const v = Math.random();
      const th = 2 * Math.PI * u;
      const ph = Math.acos(2 * v - 1);
      const r = 55 + Math.random() * 40;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.15, 0.4, 0.6 + Math.random() * 0.4);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    starsPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })
    );
    starsPoints.visible = false;
    scene.add(starsPoints);

    sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: getGlowTex(), color: 0xffe2a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    sunSprite.scale.setScalar(6);
    sunSprite.visible = false;
    scene.add(sunSprite);
  }

  function buildLabels() {
    if (!labelsLayerEl) return;
    labelsLayerEl.innerHTML = "";
    pinItems.forEach(({ spot, coord }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "globe-city-pill" + (coord.major ? " major" : "");
      btn.textContent = coord.label;
      btn.addEventListener("click", e => {
        e.stopPropagation();
        focusSpot(spot.id);
        if (typeof onSelectSpot === "function") onSelectSpot(spot.id);
      });
      labelsLayerEl.appendChild(btn);
      labelEls.set(spot.id, btn);
    });
  }

  function updateLabels() {
    if (!labelsLayerEl || !camera) return;
    const w = containerEl.clientWidth;
    const h = containerEl.clientHeight;
    const selectedId = getSelectedSpotId();
    const stamps = getStamps() || [];
    const wp = new THREE.Vector3();

    pinItems.forEach(({ spot, coord, group, head, height }) => {
      const el = labelEls.get(spot.id);
      if (!el) return;
      group.getWorldPosition(wp);
      const normal = wp.clone().normalize();
      const tipWorld = wp.clone().addScaledVector(normal, height + 0.035);
      const facing = normal.dot(camera.position.clone().sub(wp).normalize());

      const isActive = spot.id === selectedId;
      const hasStamp = stamps.includes(spot.id);
      head.material.color.setHex(isActive ? 0xff6b4a : hasStamp ? 0x7be07b : 0xffcf6b);
      head.material.emissive.setHex(isActive ? 0xff4a2a : hasStamp ? 0x52b852 : 0xffcf6b);

      if (facing < 0.14) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        return;
      }

      const proj = tipWorld.project(camera);
      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;

      el.classList.toggle("active", isActive);
      el.textContent = (hasStamp ? "💮" : "") + coord.label;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -115%)`;
      el.style.opacity = isActive ? "1" : coord.major || camCurrent.radius < 2.85 ? String(Math.min(0.96, facing + 0.35)) : "0";
      el.style.pointerEvents = el.style.opacity === "0" ? "none" : "auto";
      el.style.zIndex = isActive ? "20" : coord.major ? "10" : "5";
    });
  }

  function focusSpot(spotId, targetRadius = null) {
    const c = SPOT_COORDS[spotId];
    if (!c || !tiltGroup || !spinGroup) return;
    tiltGroup.updateMatrixWorld(true);
    const dir = ll2v(c.lng, c.lat, 1, THREE).applyMatrix4(spinGroup.matrixWorld).normalize();
    camTarget.theta = Math.atan2(dir.x, dir.z);
    camTarget.phi = Math.max(0.32, Math.min(2.65, Math.acos(Math.max(-1, Math.min(1, dir.y))) - 0.05));
    if (targetRadius !== null) {
      camTarget.radius = Math.max(1.18, Math.min(6.5, targetRadius));
    } else {
      camTarget.radius = Math.max(1.55, Math.min(camTarget.radius, 2.25));
    }
  }

  function zoomBy(delta) {
    camTarget.radius = Math.max(1.18, Math.min(6.5, camTarget.radius + delta));
  }

  function focusJapanClose() {
    autoRotate = false;
    spinVel = 0;
    focusSpot("nagoya", 1.52);
  }

  function bindEvents() {
    let touchPinchDist = 0;

    // 原生多點觸控攔截：確保 iOS Safari / Android Chrome 雙指捏合只縮放地球，不縮放整頁
    canvasEl.addEventListener(
      "touchstart",
      e => {
        if (e.touches.length === 2) {
          e.preventDefault();
          touchPinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          autoRotate = false;
        }
      },
      { passive: false }
    );

    canvasEl.addEventListener(
      "touchmove",
      e => {
        if (e.touches.length === 2) {
          e.preventDefault();
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          if (touchPinchDist > 0) {
            const zoomSpeed = 0.0085 * Math.max(0.45, camCurrent.radius / 2.6);
            camTarget.radius = Math.max(1.18, Math.min(6.5, camTarget.radius + (touchPinchDist - dist) * zoomSpeed));
          }
          touchPinchDist = dist;
        }
      },
      { passive: false }
    );

    canvasEl.addEventListener("touchend", e => {
      if (e.touches.length < 2) touchPinchDist = 0;
    });

    canvasEl.addEventListener("pointerdown", e => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvasEl.setPointerCapture?.(e.pointerId);
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    canvasEl.addEventListener("pointermove", e => {
      if (!activePointers.has(e.pointerId)) return;
      const prev = activePointers.get(e.pointerId);
      const curr = { x: e.clientX, y: e.clientY };
      activePointers.set(e.pointerId, curr);

      if (activePointers.size === 1) {
        // 越靠近日本版圖時旋轉越細膩精準
        const speedScale = Math.max(0.28, Math.min(1.0, (camCurrent.radius - 0.85) / 2.6));
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        camTarget.theta -= dx * 0.0075 * speedScale;
        camTarget.phi = Math.max(0.25, Math.min(2.78, camTarget.phi - dy * 0.0065 * speedScale));
      } else if (activePointers.size === 2 && touchPinchDist === 0) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          const zoomSpeed = 0.0085 * Math.max(0.45, camCurrent.radius / 2.6);
          camTarget.radius = Math.max(1.18, Math.min(6.5, camTarget.radius + (lastPinchDist - dist) * zoomSpeed));
        }
        lastPinchDist = dist;
      }
    });

    const stopPtr = e => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
    };
    canvasEl.addEventListener("pointerup", stopPtr);
    canvasEl.addEventListener("pointercancel", stopPtr);

    // 桌面滑鼠滾輪／觸控板雙指縮放
    canvasEl.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        const zoomFactor = 0.0022 * Math.max(0.4, camCurrent.radius / 2.8);
        camTarget.radius = Math.max(1.18, Math.min(6.5, camTarget.radius + e.deltaY * zoomFactor));
      },
      { passive: false }
    );
  }

  function handleResize() {
    if (!renderer || !camera || !containerEl) return;
    const w = containerEl.clientWidth;
    const h = containerEl.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  async function init() {
    const rect = containerEl.getBoundingClientRect();
    const w = Math.max(300, rect.width || 520);
    const h = Math.max(340, rect.height || 480);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, w / h, 0.05, 300);

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    // 展台聚光燈＋太陽光＋柔和環境光
    sunLight = new THREE.DirectionalLight(0xfff1dc, 2.3);
    scene.add(sunLight, new THREE.AmbientLight(0x8ea0b8, 0.48));
    spotLight = new THREE.SpotLight(0xffd9a0, 2.4, 14, 0.55, 0.6, 1.4);
    spotLight.position.set(-2.2, 4.5, 2.6);
    scene.add(spotLight);

    // 地軸傾斜群組 → 自轉群組
    tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = -TILT;
    scene.add(tiltGroup);

    spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);

    const seg = window.innerWidth < 768 ? 72 : 128;
    const fallbackDay = createFallbackDayTexture(THREE);
    const fallbackNight = solidTex(0, 0, 0, THREE);
    const fallbackBRC = solidTex(0, 210, 0, THREE);

    earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uDay: { value: fallbackDay },
        uNight: { value: fallbackNight },
        uBRC: { value: fallbackBRC },
        uSun: { value: new THREE.Vector3(1, 0, 0) },
        uCam: { value: new THREE.Vector3(0, 0, 3) },
        uReal: { value: 1 },
        uLights: { value: 1 },
        uBump: { value: 2.6 },
        uTexel: { value: new THREE.Vector2(1 / 4096, 1 / 2048) }
      },
      vertexShader: EARTH_VS,
      fragmentShader: EARTH_FS
    });
    earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), earthMat);
    spinGroup.add(earthMesh);

    cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uBRC: { value: fallbackBRC },
        uSun: { value: new THREE.Vector3(1, 0, 0) },
        uReal: { value: 1 },
        uShift: { value: 0 },
        uOpacity: { value: 0 }
      },
      vertexShader: EARTH_VS,
      fragmentShader: CLOUD_FS,
      transparent: true,
      depthWrite: false
    });
    cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(1.009, seg, seg / 2), cloudMat);
    spinGroup.add(cloudsMesh);

    atmoMat = new THREE.ShaderMaterial({
      uniforms: { uSunView: { value: new THREE.Vector3(1, 0, 0) }, uReal: { value: 1 } },
      vertexShader: ATMO_VS,
      fragmentShader: ATMO_FS,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(1.075, 72, 40), atmoMat);
    tiltGroup.add(atmoMesh);

    buildGraticule();
    buildPinsAndArcs();
    buildStand();
    buildSpace();
    buildLabels();
    applySun();

    // 初始鏡頭對準日本
    focusSpot(getSelectedSpotId() || "tokyo");
    camTarget.radius = 3.55;
    camCurrent = { ...camTarget };

    if (clockBadgeEl) {
      clockBadgeEl.style.pointerEvents = "auto";
      clockBadgeEl.style.cursor = "pointer";
      clockBadgeEl.title = "點擊切換四季（春分／夏至／秋分／冬至）觀察真實太陽赤緯晝夜";
      clockBadgeEl.addEventListener("click", () => {
        seasonIdx = (seasonIdx + 1) % SEASONS.length;
        applySun();
      });
    }

    bindEvents();
    window.addEventListener("resize", handleResize);

    // 非同步載入 NASA 4K (4096x2048) 三通道紋理
    const maxAniso = renderer.capabilities.getMaxAnisotropy?.() || 4;
    Promise.all([
      loadTex(`${TEX_BASE}earth_day_4096.jpg`, THREE, maxAniso),
      loadTex(`${TEX_BASE}earth_night_4096.jpg`, THREE, maxAniso),
      loadTex(`${TEX_BASE}earth_bump_roughness_clouds_4096.jpg`, THREE, maxAniso)
    ]).then(([day, night, brc]) => {
      if (day) earthMat.uniforms.uDay.value = day;
      if (night) earthMat.uniforms.uNight.value = night;
      if (brc) {
        earthMat.uniforms.uBRC.value = brc;
        cloudMat.uniforms.uBRC.value = brc;
        cloudMat.uniforms.uOpacity.value = 0.85;
      }
    });

    const clock = new THREE.Clock();
    const inv = new THREE.Matrix4();

    const frame = () => {
      requestAnimationFrame(frame);
      if (!isVisible) return;

      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;

      // 自轉時間流逝或「撥動地球」物理慣性
      if (autoRotate || Math.abs(spinVel) > 0.01) {
        hourCN = (hourCN + dt * (autoRotate ? 0.55 : 0) + dt * spinVel + 24) % 24;
        spinVel *= Math.pow(0.35, dt);
        applySun();
      }

      camCurrent.theta += (camTarget.theta - camCurrent.theta) * 0.085;
      camCurrent.phi += (camTarget.phi - camCurrent.phi) * 0.085;
      camCurrent.radius += (camTarget.radius - camCurrent.radius) * 0.085;

      camera.position.set(
        camCurrent.radius * Math.sin(camCurrent.phi) * Math.sin(camCurrent.theta),
        camCurrent.radius * Math.cos(camCurrent.phi),
        camCurrent.radius * Math.sin(camCurrent.phi) * Math.cos(camCurrent.theta)
      );
      camera.lookAt(0, -0.08, 0);

      // 更新著色器物體座標系太陽與視角向量
      earthMesh.updateMatrixWorld(true);
      inv.copy(earthMesh.matrixWorld).invert();
      earthMat.uniforms.uSun.value.copy(sunWorld).transformDirection(inv);
      earthMat.uniforms.uCam.value.copy(camera.position).applyMatrix4(inv);
      cloudMat.uniforms.uSun.value.copy(earthMat.uniforms.uSun.value);
      cloudMat.uniforms.uShift.value = (t * 0.0018) % 1;

      const realVal = cinemaFx ? 1 : 0;
      earthMat.uniforms.uReal.value = realVal;
      cloudMat.uniforms.uReal.value = realVal;
      atmoMat.uniforms.uReal.value = realVal;
      atmoMat.uniforms.uSunView.value.copy(sunWorld).transformDirection(camera.matrixWorldInverse);
      atmoMesh.visible = cinemaFx;

      // 脈衝光環與流動光球
      pulses.forEach(p => {
        const k = ((t * 0.7 + p.userData.phase) % 1.6) / 1.6;
        p.scale.setScalar(1 + k * 3.0);
        p.material.opacity = 0.85 * (1 - k);
      });
      travelers.forEach(tr => {
        tr.t = (tr.t + dt * tr.speed) % 1;
        tr.dot.position.copy(tr.curve.getPointAt(tr.t));
      });
      if (starsPoints?.visible) starsPoints.rotation.y += dt * 0.004;

      updateLabels();
      renderer.render(scene, camera);
    };
    frame();
  }

  init();

  return {
    focusSpot,
    focusJapanClose,
    zoomIn() {
      zoomBy(-0.42);
    },
    zoomOut() {
      zoomBy(0.45);
    },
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
      if (standGroup) standGroup.visible = !spaceMode;
      if (starsPoints) starsPoints.visible = spaceMode;
      if (sunSprite) sunSprite.visible = spaceMode;
      if (spotLight) spotLight.visible = !spaceMode;
      camTarget.radius = spaceMode ? 3.2 : 3.55;
      return spaceMode;
    },
    toggleCinemaFx() {
      cinemaFx = !cinemaFx;
      return cinemaFx;
    },
    resetToJapan() {
      // 真實「撥動地球」慣性旋轉物理！
      spinVel = 6.5;
    }
  };
}
