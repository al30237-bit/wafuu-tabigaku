// ============================================================================
// 和風旅學｜js/diorama-3d.js
// Three.js 3D 擬真日本和風車站與屋台街景 + Tone.js 日式音訊合成
// 支援：滑鼠拖曳旋轉／滾輪縮放、手機單指旋轉／雙指縮放、回到全景、
//      可互動 3D 人物（大將／導覽員／站長）、運轉物件（新幹線／水車／行李車）、
//      即時 3D 儀表板與 LED 顯示器（発車標／時速感測器／屋台電子看板）
// ============================================================================

import { speakJapanese, playFeedbackTone } from "./speech-engine.js";

/**
 * Tone.js 日式五聲音階與車站發車旋律合成器（若離線未載入 Tone.js 則自動降級 Web Audio）
 */
async function playJapaneseTone(kind = "station") {
  if (typeof window.Tone === "undefined") {
    playFeedbackTone(kind === "error" ? "err" : "ok");
    return;
  }

  try {
    await window.Tone.start();
    const synth = new window.Tone.PolySynth(window.Tone.Synth, {
      oscillator: { type: kind === "koto" ? "triangle" : "sine" },
      envelope: { attack: 0.02, decay: 0.25, sustain: 0.15, release: 0.8 }
    }).toDestination();
    synth.volume.value = -12;

    const now = window.Tone.now();
    if (kind === "station") {
      // JR 風格清爽車站發車旋律
      const notes = [
        ["E5", 0, "8n"], ["G5", 0.14, "8n"], ["A5", 0.28, "8n"],
        ["B5", 0.42, "8n"], ["E6", 0.56, "4n"]
      ];
      notes.forEach(([n, dt, dur]) => synth.triggerAttackRelease(n, dur, now + dt));
    } else if (kind === "koto") {
      // 日本都節／平調子五聲音階撥弦
      const notes = [
        ["D4", 0, "8n"], ["E4", 0.1, "8n"], ["A4", 0.2, "8n"],
        ["B4", 0.32, "8n"], ["D5", 0.44, "4n"]
      ];
      notes.forEach(([n, dt, dur]) => synth.triggerAttackRelease(n, dur, now + dt));
    } else {
      // 屋台木拍子／歡迎和弦
      synth.triggerAttackRelease(["C5", "G5"], "8n", now);
      synth.triggerAttackRelease(["E5", "A5"], "4n", now + 0.16);
    }

    setTimeout(() => {
      try {
        synth.dispose();
      } catch (_) {}
    }, 2000);
  } catch (_) {
    playFeedbackTone("ok");
  }
}

export function createJapaneseDiorama({
  containerEl,
  canvasEl,
  hudBoxEl,
  telemetryEl,
  getCurrentSpot,
  addXp,
  showToast
}) {
  if (!containerEl || !canvasEl || typeof window.THREE === "undefined") {
    return null;
  }

  const THREE = window.THREE;
  let renderer, scene, camera;
  let isVisible = false;
  let nightMode = false;
  let objectsRunning = true;

  // 鏡頭球座標（桌面拖曳＋滾輪縮放；手機單指旋轉＋雙指縮放）
  const PANORAMA = { theta: 0.62, phi: 1.06, radius: 13.8, targetY: 1.35 };
  let camTarget = { ...PANORAMA };
  let camCurrent = { ...PANORAMA };

  // 光源參考
  let sunLight, hemiLight, nightLights = [];

  // 可運轉／移動物件與互動角色
  let shinkansenGroup = null;
  let trainX = -14;
  let trainSpeedKmh = 240;
  let waterwheelGroup = null;
  let wheelRpm = 18;
  let luggageCart = null;
  let luggageDir = 1;
  let luggageMoving = false;
  let lanterns = [];
  let steamParticles = [];

  const interactiveMeshes = [];
  const npcMap = new Map();
  const activePointers = new Map();
  let lastPinchDist = 0;
  let pointerDownPos = { x: 0, y: 0 };

  // 即時動態儀表板 CanvasTexture
  let ledBoardCtx, ledBoardTex;
  let gaugeCtx, gaugeTex;
  let menuCtx, menuTex;
  let lastDashUpdate = 0;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function createDynamicCanvasTexture(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return { canvas: c, ctx, tex };
  }

  function updateDashboards(timeSec) {
    const spot = getCurrentSpot?.() || { name: "東京・淺草", airport: "NRT", specialty: "壽司", region: "關東" };
    const city = spot.name.split("・")[0];
    const now = new Date();
    const jpClock = new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(now);

    // 1. JR 車站 LED 発車標（琥珀色／翠綠點陣顯示器）
    if (ledBoardCtx && ledBoardTex) {
      const ctx = ledBoardCtx;
      ctx.fillStyle = "#0A1016";
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = "#3A4E60";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 504, 152);

      ctx.fillStyle = "#1E2D3B";
      ctx.fillRect(10, 10, 492, 34);
      ctx.fillStyle = "#7CE8A5";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`JR 和風新幹線  1番線  ${jpClock}`, 22, 34);

      ctx.fillStyle = "#FFBE42";
      ctx.font = "bold 32px sans-serif";
      const trainStatus = objectsRunning ? "のぞみ 72号" : "停車点検中";
      ctx.fillText(`${trainStatus}  →  ${city} 行き`, 22, 86);

      ctx.fillStyle = "#8ED8FF";
      ctx.font = "bold 22px sans-serif";
      const statusTxt = Math.abs(trainX) < 3.2 ? "● まもなく到着・発車" : `● 巡航中 ${Math.round(trainSpeedKmh)} km/h`;
      ctx.fillText(`${statusTxt}  ｜  ${spot.airport}`, 22, 134);
      ledBoardTex.needsUpdate = true;
    }

    // 2. 列車時速＆環境儀表板（類比指針＋數位感測）
    if (gaugeCtx && gaugeTex) {
      const ctx = gaugeCtx;
      ctx.fillStyle = "#0D151F";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#D8B976";
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, 246, 246);

      // 速度錶圓弧
      const cx = 128;
      const cy = 124;
      const r = 74;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
      ctx.strokeStyle = "#263B50";
      ctx.lineWidth = 14;
      ctx.stroke();

      const ratio = Math.min(1, trainSpeedKmh / 320);
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * ratio));
      ctx.strokeStyle = objectsRunning ? "#46E0A8" : "#E87A3E";
      ctx.lineWidth = 14;
      ctx.stroke();

      // 指針
      const ang = Math.PI * (0.75 + 1.5 * ratio);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58);
      ctx.strokeStyle = "#FF5A3C";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#FFF7E4";
      ctx.font = "bold 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(trainSpeedKmh)}`, cx, cy + 44);
      ctx.font = "bold 14px sans-serif";
      ctx.fillStyle = "#F0CA7B";
      ctx.fillText(`km/h ｜ 水車 ${objectsRunning ? wheelRpm : 0} RPM`, cx, 212);
      ctx.fillStyle = "#8ED8FF";
      ctx.fillText(`模式：${nightMode ? "夜景照明 ON" : "日間自然光"}`, cx, 236);
      ctx.textAlign = "left";
      gaugeTex.needsUpdate = true;
    }

    // 3. 屋台電子菜單看板
    if (menuCtx && menuTex) {
      const ctx = menuCtx;
      ctx.fillStyle = "#24160F";
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = "#E2B45A";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 248, 120);

      ctx.fillStyle = "#FFD882";
      ctx.font = "bold 22px serif";
      ctx.fillText(`${city}名物・屋台`, 18, 38);
      ctx.fillStyle = "#FFFDF8";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(spot.specialty.slice(0, 14), 18, 76);
      ctx.fillStyle = "#FF8B6A";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("営業中 OPEN・點擊大將互動", 18, 108);
      menuTex.needsUpdate = true;
    }

    // 更新外部 HUD 儀表條
    if (telemetryEl) {
      telemetryEl.innerHTML = `
        <span>🚅 新幹線：<strong>${Math.round(trainSpeedKmh)} km/h</strong></span>
        <span>🎡 水車：<strong>${objectsRunning ? wheelRpm : 0} RPM</strong></span>
        <span>📍 目的地：<strong>${city}</strong></span>
        <span>🕒 日本時間：<strong>${jpClock}</strong></span>
      `;
    }
  }

  function registerInteractive(mesh, meta) {
    mesh.userData = { ...meta };
    interactiveMeshes.push(mesh);
  }

  function createNpc({ id, name, roleLabel, x, z, rotY, kimonoColor, hatColor, greetingJp, greetingZh, toneKind }) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    const bodyMat = new THREE.MeshStandardMaterial({ color: kimonoColor, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe0c2, roughness: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.7 });

    // 身體（和服／制服）
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.95, 16), bodyMat);
    torso.position.y = 0.52;
    torso.castShadow = true;
    group.add(torso);

    // 腰帶
    const obi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.28, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 })
    );
    obi.position.y = 0.58;
    group.add(obi);

    // 頭部
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 18), skinMat);
    head.position.y = 1.18;
    head.castShadow = true;
    group.add(head);

    // 頭髮／帽子
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.12, 18), new THREE.MeshStandardMaterial({ color: hatColor }));
    hat.position.y = 1.35;
    group.add(hat);

    // 雙眼
    [-0.07, 0.07].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), darkMat);
      eye.position.set(ex, 1.2, 0.19);
      group.add(eye);
    });

    // 右手（揮手互動用）
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 10), bodyMat);
    rightArm.position.set(0.32, 0.82, 0.06);
    rightArm.rotation.z = -0.35;
    group.add(rightArm);

    // 頭頂互動光環
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.22, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4d27a, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    // 點擊碰撞盒
    const hitBox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.55, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 0.78;
    group.add(hitBox);

    const npcState = {
      id,
      name,
      roleLabel,
      group,
      rightArm,
      waveTimer: 0,
      greetingJp,
      greetingZh,
      toneKind
    };
    npcMap.set(id, npcState);

    registerInteractive(hitBox, { type: "npc", id });
    scene.add(group);
    return npcState;
  }

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeaf4);
    scene.fog = new THREE.FogExp2(0xdbeaf4, 0.018);

    // 光源
    hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x4b5c4b, 0.85);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfff3dc, 1.25);
    sunLight.position.set(9, 14, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);

    // 地面和風石板廣場 + 綠地 + 運河水池
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.8, 0.45, 48),
      new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.9 })
    );
    ground.position.y = -0.23;
    ground.receiveShadow = true;
    scene.add(ground);

    // 運河水道
    const canal = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.08, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x2d779e, roughness: 0.2, metalness: 0.25 })
    );
    canal.position.set(0, 0.01, 3.6);
    scene.add(canal);

    // 朱紅拱橋
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.16, 2.9),
      new THREE.MeshStandardMaterial({ color: 0xb83c27, roughness: 0.65 })
    );
    bridge.position.set(-1.6, 0.22, 3.6);
    bridge.castShadow = true;
    scene.add(bridge);

    // 1. 朱紅鳥居（建築）
    const torii = new THREE.Group();
    torii.position.set(-4.2, 0, 0.4);
    const toriiMat = new THREE.MeshStandardMaterial({ color: 0xd9432b, roughness: 0.45 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1c2126, roughness: 0.5 });

    [-1.1, 1.1].forEach(px => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.1, 16), toriiMat);
      pillar.position.set(px, 1.55, 0);
      pillar.castShadow = true;
      torii.add(pillar);
    });
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 0.32), toriiMat);
    topBeam.position.set(0, 3.12, 0);
    torii.add(topBeam);
    const capBeam = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.12, 0.36), blackMat);
    capBeam.position.set(0, 3.28, 0);
    torii.add(capBeam);
    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.2), toriiMat);
    lowerBeam.position.set(0, 2.52, 0);
    torii.add(lowerBeam);
    scene.add(torii);

    // 2. 和風屋台・町家拉麵店（建築＋搖曳燈籠＋熱氣＋電子看板）
    const yatai = new THREE.Group();
    yatai.position.set(3.2, 0, 0.9);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x70482b, roughness: 0.78 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x263844, roughness: 0.6 });

    const shopBody = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 2.2), wallMat);
    shopBody.position.set(0, 1.1, -0.35);
    shopBody.castShadow = true;
    yatai.add(shopBody);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.25, 4), roofMat);
    roof.position.set(0, 2.75, -0.1);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    yatai.add(roof);

    // 吧台與拉麵碗
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 0.7), woodMat);
    counter.position.set(0, 0.48, 0.95);
    counter.castShadow = true;
    yatai.add(counter);

    const ramenBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.14, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.35 })
    );
    ramenBowl.position.set(-0.5, 1.04, 0.95);
    yatai.add(ramenBowl);

    // 熱氣粒子
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
      );
      sp.position.set(2.7 + (Math.random() - 0.5) * 0.25, 1.15 + i * 0.18, 1.85);
      sp.userData = { baseY: 1.15, offset: i * 0.2 };
      scene.add(sp);
      steamParticles.push(sp);
    }

    // 暖簾（3 片藍染布簾）
    const norenMat = new THREE.MeshStandardMaterial({ color: 0x264653, roughness: 0.8 });
    [-0.95, 0, 0.95].forEach(nx => {
      const noren = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.55, 0.04), norenMat);
      noren.position.set(nx, 1.85, 1.15);
      yatai.add(noren);
    });

    // 搖曳赤提燈
    [-1.6, 1.6].forEach(lx => {
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xff4c30, emissive: 0xff3b1f, emissiveIntensity: 0.6 })
      );
      lantern.scale.set(0.85, 1.25, 0.85);
      lantern.position.set(lx, 1.95, 1.25);
      yatai.add(lantern);
      lanterns.push(lantern);

      const pt = new THREE.PointLight(0xff8c42, 0.9, 6);
      pt.position.set(lx, 1.9, 1.4);
      yatai.add(pt);
      nightLights.push(pt);
    });

    // 屋台電子菜單看板（3D 顯示器）
    const menuPack = createDynamicCanvasTexture(256, 128);
    menuCtx = menuPack.ctx;
    menuTex = menuPack.tex;
    const menuScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.88),
      new THREE.MeshBasicMaterial({ map: menuTex })
    );
    menuScreen.position.set(0, 2.65, 1.18);
    yatai.add(menuScreen);
    scene.add(yatai);

    // 3. 新幹線高架軌道＋車站月台＋3D LED 発車標＋時速儀表板
    const viaduct = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.45, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x8d99a6, roughness: 0.75 })
    );
    viaduct.position.set(0, 2.2, -3.6);
    viaduct.receiveShadow = true;
    scene.add(viaduct);

    [-7, -2.5, 2.5, 7].forEach(px => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 2.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x73808c })
      );
      col.position.set(px, 1.1, -3.6);
      scene.add(col);
    });

    // JR LED 発車標（大型 3D 顯示器）
    const ledPack = createDynamicCanvasTexture(512, 160);
    ledBoardCtx = ledPack.ctx;
    ledBoardTex = ledPack.tex;
    const ledBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.35, 0.18),
      [
        new THREE.MeshStandardMaterial({ color: 0x1a222b }),
        new THREE.MeshStandardMaterial({ color: 0x1a222b }),
        new THREE.MeshStandardMaterial({ color: 0x1a222b }),
        new THREE.MeshStandardMaterial({ color: 0x1a222b }),
        new THREE.MeshBasicMaterial({ map: ledBoardTex }),
        new THREE.MeshStandardMaterial({ color: 0x1a222b })
      ]
    );
    ledBoard.position.set(-0.4, 3.85, -2.35);
    registerInteractive(ledBoard, { type: "dashboard_led" });
    scene.add(ledBoard);

    // 列車時速＆環境感測儀表板（獨立立式 3D 顯示柱）
    const gaugePack = createDynamicCanvasTexture(256, 256);
    gaugeCtx = gaugePack.ctx;
    gaugeTex = gaugePack.tex;
    const kioskStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.65, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x1f2d38, roughness: 0.4, metalness: 0.4 })
    );
    kioskStand.position.set(-0.8, 0.85, -1.6);
    scene.add(kioskStand);

    const gaugeScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.18),
      new THREE.MeshBasicMaterial({ map: gaugeTex })
    );
    gaugeScreen.position.set(-0.8, 1.0, -1.46);
    registerInteractive(gaugeScreen, { type: "dashboard_gauge" });
    scene.add(gaugeScreen);

    // 4. 運轉中的 3D 新幹線列車
    shinkansenGroup = new THREE.Group();
    shinkansenGroup.position.set(trainX, 2.75, -3.6);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.25, metalness: 0.2 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1e60a8, roughness: 0.35 });

    const car1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.78, 0.92), bodyMat);
    car1.castShadow = true;
    shinkansenGroup.add(car1);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.14, 0.96), stripeMat);
    stripe.position.y = -0.05;
    shinkansenGroup.add(stripe);

    // 流線車頭
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.25, 16), bodyMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(2.9, -0.05, 0);
    shinkansenGroup.add(nose);

    const headlight = new THREE.PointLight(0xfff2b0, 1.1, 6);
    headlight.position.set(3.5, 0, 0);
    shinkansenGroup.add(headlight);
    nightLights.push(headlight);

    registerInteractive(car1, { type: "train" });
    scene.add(shinkansenGroup);

    // 5. 持續運轉的木造水車
    waterwheelGroup = new THREE.Group();
    waterwheelGroup.position.set(1.6, 0.65, 3.6);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.08, 10, 28), woodMat);
    waterwheelGroup.add(wheelRim);
    for (let i = 0; i < 8; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.26), woodMat);
      spoke.rotation.z = (i * Math.PI) / 4;
      waterwheelGroup.add(spoke);
    }
    registerInteractive(wheelRim, { type: "waterwheel" });
    scene.add(waterwheelGroup);

    // 6. 可點擊移動的車站行李推車
    luggageCart = new THREE.Group();
    luggageCart.position.set(-3.2, 0.22, -1.8);
    const cartBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0xc59b27, metalness: 0.6, roughness: 0.3 }));
    luggageCart.add(cartBase);
    const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.36), new THREE.MeshStandardMaterial({ color: 0x2a6f8f, roughness: 0.4 }));
    suitcase.position.y = 0.28;
    luggageCart.add(suitcase);
    registerInteractive(suitcase, { type: "luggage" });
    scene.add(luggageCart);

    // 7. 櫻花樹
    [[-5.6, -2.1], [5.4, -1.6], [-5.2, 2.3]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.8, 10), woodMat);
      trunk.position.set(tx, 0.9, tz);
      trunk.castShadow = true;
      scene.add(trunk);
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.05, 1),
        new THREE.MeshStandardMaterial({ color: 0xf4a9be, roughness: 0.85 })
      );
      crown.position.set(tx, 2.25, tz);
      crown.castShadow = true;
      scene.add(crown);
    });

    // 8. 3 位可互動 3D 人物
    createNpc({
      id: "chef",
      name: "屋台大將",
      roleLabel: "👨‍🍳 職人互動",
      x: 3.1,
      z: 2.35,
      rotY: -0.35,
      kimonoColor: 0x264653,
      hatColor: 0xfffDF8,
      greetingJp: "いらっしゃいませ！熱々の名物料理、食べていってね！",
      greetingZh: "歡迎光臨！熱騰騰的當地名產，一定要嚐嚐看喔！",
      toneKind: "yatai"
    });

    createNpc({
      id: "guide",
      name: "和服導覽員",
      roleLabel: "👘 文化導覽",
      x: -3.2,
      z: 1.55,
      rotY: 0.45,
      kimonoColor: 0xd94e34,
      hatColor: 0xf4d27a,
      greetingJp: "ようこそ日本へ！五感で旅と日本語を楽しみましょう。",
      greetingZh: "歡迎來到日本！讓我們用五感一起享受旅程與日語吧。",
      toneKind: "koto"
    });

    createNpc({
      id: "stationmaster",
      name: "新幹線站長",
      roleLabel: "🚉 車站廣播",
      x: 1.2,
      z: -1.65,
      rotY: 0.1,
      kimonoColor: 0x1b2b3d,
      hatColor: 0xd8b976,
      greetingJp: "まもなく一番線に新幹線が参ります。白線の内側でお待ちください。",
      greetingZh: "新幹線即將進站 1 號月台，請在白線內側候車。",
      toneKind: "station"
    });
  }

  function showHudMessage(title, jp, zh) {
    if (!hudBoxEl) return;
    hudBoxEl.style.display = "block";
    hudBoxEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <strong style="color:#F4D27A; font-size:0.82rem;">${title}</strong>
        <button type="button" id="btnReplayDioramaJp" class="globe-pill-btn" style="padding:3px 10px; min-height:26px; font-size:0.72rem;">🔊 重聽</button>
      </div>
      <div style="font-family:'Shippori Mincho',serif; font-size:0.95rem; color:#FFFDF8; margin-top:4px; font-weight:700;">${jp}</div>
      <div style="font-size:0.78rem; color:#CBD6E2; margin-top:2px;">${zh}</div>
    `;
    document.getElementById("btnReplayDioramaJp")?.addEventListener("click", () => {
      speakJapanese(jp, 0.92);
    });
  }

  function handleSceneTap(clientX, clientY) {
    const rect = canvasEl.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (!hits.length) return;

    const meta = hits[0].object.userData;
    const spot = getCurrentSpot?.();
    const city = spot ? spot.name.split("・")[0] : "東京";

    if (meta.type === "npc") {
      const npc = npcMap.get(meta.id);
      if (!npc) return;
      npc.waveTimer = 2.4;
      playJapaneseTone(npc.toneKind);
      const customJp =
        npc.id === "guide"
          ? `ここは${city}です！${npc.greetingJp}`
          : npc.greetingJp;
      speakJapanese(customJp, 0.92);
      showHudMessage(`${npc.roleLabel}・${npc.name}`, customJp, npc.greetingZh);
      addXp?.(8, `與3D人物「${npc.name}」互動`);
    } else if (meta.type === "train") {
      objectsRunning = !objectsRunning;
      playJapaneseTone("station");
      const jp = objectsRunning ? "新幹線が発車します！" : "新幹線は停車しました。";
      speakJapanese(jp, 0.94);
      showHudMessage("🚅 新幹線運轉控制", jp, objectsRunning ? "新幹線已恢復行駛！" : "新幹線已暫停靠站。");
    } else if (meta.type === "waterwheel") {
      wheelRpm = wheelRpm === 18 ? 36 : 18;
      playJapaneseTone("koto");
      showHudMessage("🎡 運轉水車", "水車が勢いよく回っています。", `水車轉速已切換為 ${wheelRpm} RPM！`);
    } else if (meta.type === "luggage") {
      luggageMoving = !luggageMoving;
      playJapaneseTone("yatai");
      speakJapanese("荷物を運びます。", 0.92);
      showHudMessage("🧳 可移動行李推車", "荷物を運びます。", luggageMoving ? "行李推車正在沿月台移動！" : "行李推車已停妥。");
    } else if (meta.type === "dashboard_led" || meta.type === "dashboard_gauge") {
      playJapaneseTone("station");
      const jp = `次は${city}行きです。`;
      speakJapanese(jp, 0.92);
      showHudMessage("📟 即時車站儀表板", jp, `目前顯示目的地：${city}｜列車時速 ${Math.round(trainSpeedKmh)} km/h`);
    }
  }

  function bindInputEvents() {
    // 滑鼠拖曳 + 手機單指旋轉 + 雙指捏合縮放
    canvasEl.addEventListener("pointerdown", e => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pointerDownPos = { x: e.clientX, y: e.clientY };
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
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        camTarget.theta -= dx * 0.0085;
        camTarget.phi = Math.max(0.32, Math.min(1.46, camTarget.phi - dy * 0.0075));
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          const delta = (lastPinchDist - dist) * 0.032;
          camTarget.radius = Math.max(5.2, Math.min(19.5, camTarget.radius + delta));
        }
        lastPinchDist = dist;
      }
    });

    const onUp = e => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (activePointers.size === 1 && moved < 8) {
        handleSceneTap(e.clientX, e.clientY);
      }
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
    };

    canvasEl.addEventListener("pointerup", onUp);
    canvasEl.addEventListener("pointercancel", onUp);

    // 桌面滑鼠滾輪縮放
    canvasEl.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        camTarget.radius = Math.max(5.2, Math.min(19.5, camTarget.radius + e.deltaY * 0.008));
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

  function applyLightingTheme() {
    if (!scene) return;
    if (nightMode) {
      scene.background = new THREE.Color(0x091324);
      scene.fog = new THREE.FogExp2(0x091324, 0.022);
      sunLight.intensity = 0.25;
      hemiLight.intensity = 0.35;
      nightLights.forEach(l => (l.intensity = 1.6));
    } else {
      scene.background = new THREE.Color(0xdbeaf4);
      scene.fog = new THREE.FogExp2(0xdbeaf4, 0.016);
      sunLight.intensity = 1.25;
      hemiLight.intensity = 0.85;
      nightLights.forEach(l => (l.intensity = 0.65));
    }
  }

  function init() {
    const rect = containerEl.getBoundingClientRect();
    const w = Math.max(300, rect.width || 520);
    const h = Math.max(340, rect.height || 480);

    camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true });
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;

    buildScene();
    updateDashboards(0);
    bindInputEvents();
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    const loop = () => {
      requestAnimationFrame(loop);
      if (!isVisible) return;

      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;

      // 平滑鏡頭插值
      camCurrent.theta += (camTarget.theta - camCurrent.theta) * 0.1;
      camCurrent.phi += (camTarget.phi - camCurrent.phi) * 0.1;
      camCurrent.radius += (camTarget.radius - camCurrent.radius) * 0.1;
      camCurrent.targetY += (camTarget.targetY - camCurrent.targetY) * 0.1;

      camera.position.set(
        camCurrent.radius * Math.sin(camCurrent.phi) * Math.sin(camCurrent.theta),
        camCurrent.radius * Math.cos(camCurrent.phi) + camCurrent.targetY,
        camCurrent.radius * Math.sin(camCurrent.phi) * Math.cos(camCurrent.theta)
      );
      camera.lookAt(0, camCurrent.targetY, 0);

      // 物件運轉動畫
      if (objectsRunning) {
        trainX += dt * 4.2;
        if (trainX > 13.5) trainX = -13.5;
        if (shinkansenGroup) shinkansenGroup.position.x = trainX;
        trainSpeedKmh = Math.abs(trainX) < 3.0 ? 115 + Math.sin(t * 2) * 12 : 268 + Math.sin(t * 3) * 8;

        if (waterwheelGroup) {
          waterwheelGroup.rotation.z -= dt * (wheelRpm / 12);
        }
      } else {
        trainSpeedKmh = Math.max(0, trainSpeedKmh - dt * 120);
      }

      if (luggageMoving && luggageCart) {
        luggageCart.position.x += dt * 1.4 * luggageDir;
        if (luggageCart.position.x > 0.6) luggageDir = -1;
        if (luggageCart.position.x < -4.2) luggageDir = 1;
      }

      // 燈籠微晃與拉麵熱氣飄升
      lanterns.forEach((l, idx) => {
        l.rotation.z = Math.sin(t * 2.2 + idx) * 0.08;
      });
      steamParticles.forEach(sp => {
        const y = sp.userData.baseY + ((t * 0.65 + sp.userData.offset) % 1.45);
        sp.position.y = y;
        sp.material.opacity = Math.max(0, 0.5 - (y - sp.userData.baseY) * 0.34);
      });

      // NPC 呼吸與互動揮手動畫
      npcMap.forEach(npc => {
        npc.group.position.y = Math.sin(t * 2.4 + npc.group.position.x) * 0.02;
        if (npc.waveTimer > 0) {
          npc.waveTimer = Math.max(0, npc.waveTimer - dt);
          npc.rightArm.rotation.z = -1.8 + Math.sin(t * 14) * 0.55;
        } else {
          npc.rightArm.rotation.z = -0.35;
        }
      });

      // 每 0.5 秒更新 3D 儀表板與 LED 顯示器
      if (t - lastDashUpdate > 0.5) {
        lastDashUpdate = t;
        updateDashboards(t);
      }

      renderer.render(scene, camera);
    };
    loop();
  }

  init();

  return {
    setVisible(v) {
      isVisible = Boolean(v);
      if (isVisible) {
        handleResize();
        updateDashboards(0);
      }
    },
    resetPanorama() {
      camTarget = { ...PANORAMA };
      showToast?.("🎥 已回到 3D 全景視角");
    },
    toggleNightMode() {
      nightMode = !nightMode;
      applyLightingTheme();
      updateDashboards(0);
      return nightMode;
    },
    toggleMotion() {
      objectsRunning = !objectsRunning;
      updateDashboards(0);
      return objectsRunning;
    },
    refreshSpot() {
      updateDashboards(0);
    }
  };
}
