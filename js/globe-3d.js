// ============================================================================
// 和風旅學｜js/globe-3d.js
// 3D 黃銅渾天儀地球儀（100% 離線程式化地球紋理・木質底座・黃銅環・金色航線・浮動城市標籤）
// ============================================================================

const SPOT_COORDS = {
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

const ROUTE_ORDER = [
  "okinawa", "fukuoka", "osaka", "kyoto", "nara",
  "nagoya", "kanazawa", "fuji", "tokyo", "hakodate", "sapporo"
];

function latLngToVec3(lat, lng, radius, THREE) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * 100% 離線程式化繪製高解析度地球日夜陸地紋理（含詳細日本列島與東亞輪廓）
 */
function createEarthTexture(THREE) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // 深邃海洋漸層
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, "#102C54");
  oceanGrad.addColorStop(0.2, "#133C75");
  oceanGrad.addColorStop(0.5, "#174B8C");
  oceanGrad.addColorStop(0.8, "#133C75");
  oceanGrad.addColorStop(1, "#0F294D");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // 微弱經緯線
  ctx.strokeStyle = "rgba(130, 185, 240, 0.09)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += w / 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += h / 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const project = (lng, lat) => [((lng + 180) / 360) * w, ((90 - lat) / 180) * h];

  const drawLand = (coords, fillStyle, strokeStyle = "rgba(218, 198, 145, 0.35)") => {
    ctx.beginPath();
    coords.forEach(([lng, lat], i) => {
      const [x, y] = project(lng, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  };

  // 歐亞大陸
  drawLand([
    [-10, 36], [-8, 43], [2, 50], [10, 56], [24, 65], [40, 68], [75, 72], [115, 72],
    [145, 68], [168, 64], [162, 54], [142, 52], [136, 44], [129, 36], [124, 38],
    [122, 31], [114, 22], [106, 10], [99, 14], [90, 22], [78, 8], [68, 24],
    [56, 26], [44, 13], [35, 31], [27, 37], [15, 38], [5, 43]
  ], "#3E6B47");

  // 內陸乾燥高原（中亞／中東）
  drawLand([
    [36, 30], [55, 25], [68, 36], [92, 42], [102, 37], [85, 29], [58, 16], [42, 16]
  ], "#7D7352", "transparent");

  // 非洲
  drawLand([
    [-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -12],
    [28, -33], [18, -34], [12, -16], [8, 4], [-8, 5]
  ], "#6E6E46");

  // 北美洲
  drawLand([
    [-165, 65], [-135, 69], [-95, 68], [-62, 52], [-75, 35], [-81, 25], [-97, 25],
    [-87, 14], [-105, 20], [-122, 38], [-130, 54]
  ], "#446D4B");

  // 南美洲
  drawLand([
    [-78, 9], [-60, 8], [-35, -6], [-41, -22], [-58, -38], [-68, -54], [-74, -44], [-81, -5]
  ], "#3C6E44");

  // 澳洲
  drawLand([
    [114, -22], [130, -12], [142, -11], [153, -27], [147, -38], [135, -34], [115, -34]
  ], "#8A6B47");

  // 格陵蘭與極地冰帽
  drawLand([[-48, 60], [-22, 70], [-28, 82], [-60, 80]], "#D8E4EC");
  ctx.fillStyle = "rgba(232, 240, 248, 0.85)";
  ctx.fillRect(0, 0, w, 14);
  ctx.fillRect(0, h - 18, w, 18);

  // 台灣與朝鮮半島
  drawLand([[120.2, 22.0], [121.9, 25.2], [121.5, 22.8]], "#4C8755");
  drawLand([[126.2, 38.0], [129.3, 37.8], [128.9, 35.1], [126.5, 34.8]], "#4C8353");

  // 日本列島（高辨識度細節）
  // 北海道
  drawLand([[140.0, 42.1], [141.6, 45.4], [145.4, 43.3], [143.2, 41.9]], "#56965E", "#E6C778");
  // 本州
  drawLand([
    [140.5, 41.2], [141.9, 39.2], [140.8, 35.6], [139.0, 34.8], [136.8, 34.4],
    [135.2, 34.2], [131.0, 34.0], [131.8, 34.8], [135.6, 35.6], [137.1, 37.2],
    [139.0, 38.0], [140.0, 40.5]
  ], "#53945B", "#E6C778");
  // 四國
  drawLand([[132.4, 33.4], [134.5, 34.1], [134.2, 33.0], [132.6, 32.8]], "#53945B", "#E6C778");
  // 九州
  drawLand([[130.1, 33.9], [131.8, 33.3], [130.9, 31.1], [129.8, 32.4]], "#53945B", "#E6C778");
  // 沖繩
  drawLand([[127.5, 26.8], [128.1, 26.6], [127.7, 26.0], [127.4, 26.2]], "#5AA164", "#E6C778");

  // 城市夜光微點（日本主要都市與東亞／歐洲）
  const cityGlows = [
    [139.7, 35.7, 9], [135.5, 34.7, 8], [136.9, 35.2, 6], [130.4, 33.6, 6],
    [141.3, 43.1, 6], [121.5, 25.0, 6], [127.0, 37.5, 6], [121.4, 31.2, 7],
    [116.4, 39.9, 6], [2.3, 48.8, 7], [12.5, 41.9, 6], [-0.1, 51.5, 7]
  ];
  cityGlows.forEach(([lng, lat, r]) => {
    const [x, y] = project(lng, lat);
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, "rgba(255, 224, 140, 0.92)");
    g.addColorStop(0.45, "rgba(255, 178, 72, 0.35)");
    g.addColorStop(1, "rgba(255, 178, 72, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 程式化雲層透明貼圖
 */
function createCloudTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 256);

  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = 26 + Math.random() * 204;
    const rx = 18 + Math.random() * 44;
    const ry = 6 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, "rgba(255, 255, 255, 0.36)");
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

/**
 * 木質底座紋理
 */
function createWoodTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#C8A679";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(130, 92, 52, 0.18)" : "rgba(255, 238, 210, 0.14)";
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 計算目前日本時間與節氣／季節標籤
 */
function formatJapanClockBadge() {
  const now = new Date();
  const jpTime = new Intl.DateTimeFormat("zh-Hant", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);
  const month = now.getMonth() + 1;
  const season = month >= 3 && month <= 5 ? "春櫻" : month >= 6 && month <= 8 ? "夏祭" : month >= 9 && month <= 11 ? "秋楓" : "冬雪";
  return `${season}・${jpTime} UTC+9`;
}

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
  let globePivot, earthMesh, cloudsMesh, haloMesh, standGroup, starsPoints;
  let autoRotate = true;
  let spaceMode = false;
  let cinemaFx = true;
  let isVisible = true;
  let animId = null;

  // 初始對準日本（東經 137°, 北緯 35°）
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

  function init() {
    const rect = containerEl.getBoundingClientRect();
    const width = Math.max(300, rect.width || 500);
    const height = Math.max(340, rect.height || 480);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.22, 5.15);
    camera.lookAt(0, -0.05, 0);

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // 光源（太陽光＋冷色宇宙補光＋暖金反光）
    const ambient = new THREE.AmbientLight(0x8aa8d6, 0.62);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.42);
    sunLight.position.set(5, 3.5, 4.5);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x4b92ff, 0.72);
    rimLight.position.set(-5, 1.5, -3.5);
    scene.add(rimLight);

    // 星空粒子
    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 28;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      starPos[i * 3 + 2] = -6 - Math.random() * 14;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starsPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xf7e7c4, size: 0.055, transparent: true, opacity: 0.75 })
    );
    scene.add(starsPoints);

    // 地球旋轉軸心群組
    globePivot = new THREE.Group();
    globePivot.position.y = 0.08;
    scene.add(globePivot);

    // 地球本體
    const earthGeo = new THREE.SphereGeometry(RADIUS, 56, 56);
    const earthMat = new THREE.MeshPhongMaterial({
      map: createEarthTexture(THREE),
      specular: new THREE.Color(0x2d5885),
      shininess: 18
    });
    earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globePivot.add(earthMesh);

    // 雲層球體
    const cloudGeo = new THREE.SphereGeometry(RADIUS + 0.022, 48, 48);
    const cloudMat = new THREE.MeshLambertMaterial({
      map: createCloudTexture(THREE),
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    cloudsMesh = new THREE.Mesh(cloudGeo, cloudMat);
    globePivot.add(cloudsMesh);

    // 大氣藍光外暈（電影特效）
    const haloGeo = new THREE.SphereGeometry(RADIUS + 0.11, 48, 48);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x3b8cff,
      transparent: true,
      opacity: 0.17,
      side: THREE.BackSide
    });
    haloMesh = new THREE.Mesh(haloGeo, haloMat);
    globePivot.add(haloMesh);

    // 黃銅渾天儀支架與木質底座（完全還原上傳圖的地球儀風格）
    standGroup = new THREE.Group();
    standGroup.position.y = 0.08;

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd8b976,
      metalness: 0.65,
      roughness: 0.28
    });

    // 垂直黃銅子午環
    const meridianRing = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 0.2, 0.028, 16, 96), brassMat);
    meridianRing.rotation.y = Math.PI * 0.14;
    standGroup.add(meridianRing);

    // 水平黃銅地平環
    const horizonRing = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 0.36, 0.026, 16, 96), brassMat);
    horizonRing.rotation.x = Math.PI / 2 - 0.14;
    horizonRing.position.y = -0.18;
    standGroup.add(horizonRing);

    // 底部連接軸
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 24), brassMat);
    stem.position.y = -(RADIUS + 0.26);
    standGroup.add(stem);

    // 木質圓形底座
    const woodMat = new THREE.MeshStandardMaterial({
      map: createWoodTexture(THREE),
      roughness: 0.65,
      metalness: 0.05
    });
    const baseTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.26, 36), woodMat);
    baseTop.position.y = -(RADIUS + 0.56);
    standGroup.add(baseTop);

    const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.1, 36), woodMat);
    baseRim.position.y = -(RADIUS + 0.72);
    standGroup.add(baseRim);

    scene.add(standGroup);

    // 繪製 11 大日本城市光點與金色旅學航線
    buildJapanRoutesAndNodes();
    buildLabelElements();

    // 時鐘更新
    if (clockBadgeEl) {
      clockBadgeEl.textContent = formatJapanClockBadge();
      setInterval(() => {
        clockBadgeEl.textContent = formatJapanClockBadge();
      }, 30000);
    }

    bindPointerEvents();
    window.addEventListener("resize", handleResize);
    animate();
  }

  function buildJapanRoutesAndNodes() {
    const pinMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
    const pinGeo = new THREE.SphereGeometry(0.026, 12, 12);

    spots.forEach(spot => {
      const coord = SPOT_COORDS[spot.id];
      if (!coord) return;
      const pos = latLngToVec3(coord.lat, coord.lng, RADIUS + 0.028, THREE);
      const node = new THREE.Mesh(pinGeo, pinMat.clone());
      node.position.copy(pos);
      globePivot.add(node);
      spotAnchors.push({ spot, coord, localPos: pos.clone(), mesh: node });
    });

    // 連續金色航線
    const routePoints = [];
    for (let i = 0; i < ROUTE_ORDER.length - 1; i++) {
      const a = SPOT_COORDS[ROUTE_ORDER[i]];
      const b = SPOT_COORDS[ROUTE_ORDER[i + 1]];
      if (!a || !b) continue;
      const v1 = latLngToVec3(a.lat, a.lng, RADIUS + 0.032, THREE);
      const v2 = latLngToVec3(b.lat, b.lng, RADIUS + 0.032, THREE);
      const mid = v1.clone().add(v2).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + 0.09);
      const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
      routePoints.push(...curve.getPoints(16));
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints(routePoints);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf4d27a, transparent: true, opacity: 0.92 });
    const routeLine = new THREE.Line(lineGeo, lineMat);
    globePivot.add(routeLine);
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

      // 背面或過度擁擠的次要標籤淡出
      if (facing < 0.16) {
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
    animId = requestAnimationFrame(animate);
    if (!isVisible || !renderer || !scene || !camera) return;

    if (autoRotate && !dragging) {
      targetRotY += 0.0022;
    }

    currentRotY += (targetRotY - currentRotY) * 0.08;
    currentRotX += (targetRotX - currentRotX) * 0.08;

    globePivot.rotation.y = currentRotY;
    globePivot.rotation.x = currentRotX;

    if (cloudsMesh) {
      cloudsMesh.rotation.y += cinemaFx ? 0.0008 : 0.0002;
    }

    if (haloMesh) {
      haloMesh.visible = cinemaFx;
    }
    if (starsPoints) {
      starsPoints.material.opacity = spaceMode ? 0.95 : cinemaFx ? 0.72 : 0.28;
    }
    if (standGroup) {
      standGroup.visible = !spaceMode;
    }

    globePivot.updateMatrixWorld(true);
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
      camera.position.z = spaceMode ? 4.45 : 5.15;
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
