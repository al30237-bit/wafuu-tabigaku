// ============================================================================
// 和風旅學｜js/cesium-globe.js
// 一鍵切換 CesiumJS 高解析衛星地球（延遲載入、免 Ion API Key、真實日照與 11 城飛行動畫）
// ============================================================================

import { SPOT_COORDS, ROUTE_ORDER } from "./globe-3d.js";

const CESIUM_BASE = "https://cesium.com/downloads/cesiumjs/releases/1.114/Build/Cesium";
let cesiumLoadPromise = null;

function loadCesiumLibrary() {
  if (window.Cesium) return Promise.resolve(window.Cesium);
  if (cesiumLoadPromise) return cesiumLoadPromise;

  cesiumLoadPromise = new Promise((resolve, reject) => {
    window.CESIUM_BASE_URL = `${CESIUM_BASE}/`;

    if (!document.getElementById("cesium-widgets-css")) {
      const link = document.createElement("link");
      link.id = "cesium-widgets-css";
      link.rel = "stylesheet";
      link.href = `${CESIUM_BASE}/Widgets/widgets.css`;
      document.head.appendChild(link);
    }

    const script = document.createElement("script");
    script.src = `${CESIUM_BASE}/Cesium.js`;
    script.async = true;
    script.onload = () => {
      if (window.Cesium) resolve(window.Cesium);
      else reject(new Error("Cesium failed to initialize"));
    };
    script.onerror = () => {
      cesiumLoadPromise = null;
      reject(new Error("無法載入 CesiumJS（請確認網路連線）"));
    };
    document.head.appendChild(script);
  });

  return cesiumLoadPromise;
}

export function createCesiumGlobeController({
  containerEl,
  spots,
  getSelectedSpotId,
  onSelectSpot,
  showToast
}) {
  let viewer = null;
  let initialized = false;
  let initializing = false;

  async function ensureInit() {
    if (initialized && viewer) return true;
    if (initializing) return false;
    initializing = true;

    try {
      showToast?.("🛰️ 正在載入 CesiumJS 高解析衛星地球…");
      const Cesium = await loadCesiumLibrary();

      // 使用免 API Key 的 Esri World Imagery 高解析衛星圖資
      const imageryProvider = new Cesium.UrlTemplateImageryProvider({
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        maximumLevel: 17,
        credit: "Esri World Imagery"
      });

      viewer = new Cesium.Viewer(containerEl, {
        baseLayer: new Cesium.ImageryLayer(imageryProvider),
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        animation: false,
        fullscreenButton: false,
        creditContainer: document.createElement("div")
      });

      // 真實太陽日照與大氣散射
      viewer.scene.globe.enableLighting = true;
      viewer.scene.skyAtmosphere.show = true;
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#04070D");
      viewer.clock.currentTime = Cesium.JulianDate.now();
      viewer.clock.shouldAnimate = true;

      // 繪製金色日本旅學航線
      const routeDegrees = [];
      ROUTE_ORDER.forEach(id => {
        const c = SPOT_COORDS[id];
        if (c) routeDegrees.push(c.lng, c.lat);
      });
      viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(routeDegrees),
          width: 2.8,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.25,
            color: Cesium.Color.fromCssColorString("#F7D782")
          }),
          clampToGround: false
        }
      });

      // 繪製 11 大日本城市標記
      spots.forEach(spot => {
        const c = SPOT_COORDS[spot.id];
        if (!c) return;
        viewer.entities.add({
          id: `spot_${spot.id}`,
          position: Cesium.Cartesian3.fromDegrees(c.lng, c.lat, 12000),
          point: {
            pixelSize: 10,
            color: Cesium.Color.fromCssColorString("#D94E34"),
            outlineColor: Cesium.Color.fromCssColorString("#FFE4A3"),
            outlineWidth: 2
          },
          label: {
            text: c.label,
            font: "700 13px 'Noto Sans TC', sans-serif",
            fillColor: Cesium.Color.fromCssColorString("#FFF7E4"),
            showBackground: true,
            backgroundColor: Cesium.Color.fromCssColorString("rgba(18, 22, 28, 0.85)"),
            backgroundPadding: new Cesium.Cartesian2(8, 4),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -14)
          },
          properties: { spotId: spot.id }
        });
      });

      // 點擊衛星地圖上的城市標記連動右側學習面板
      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction(movement => {
        const picked = viewer.scene.pick(movement.position);
        if (Cesium.defined(picked) && picked.id?.properties?.spotId) {
          const spotId = picked.id.properties.spotId.getValue();
          if (spotId) {
            flyToSpot(spotId);
            onSelectSpot?.(spotId);
          }
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      initialized = true;
      flyToSpot(getSelectedSpotId() || "tokyo", true);
      showToast?.("🛰️ CesiumJS 高解析衛星地球已就緒！");
      return true;
    } catch (err) {
      showToast?.(err?.message || "CesiumJS 載入失敗，已維持 3D 黃銅地球儀模式");
      return false;
    } finally {
      initializing = false;
    }
  }

  function flyToSpot(spotId, instant = false) {
    if (!viewer || !window.Cesium) return;
    const c = SPOT_COORDS[spotId] || SPOT_COORDS.tokyo;
    const dest = window.Cesium.Cartesian3.fromDegrees(c.lng, c.lat, 1450000);
    if (instant) {
      viewer.camera.setView({ destination: dest });
    } else {
      viewer.camera.flyTo({ destination: dest, duration: 1.4 });
    }
  }

  return {
    ensureInit,
    flyToSpot,
    resize() {
      viewer?.resize();
    }
  };
}
