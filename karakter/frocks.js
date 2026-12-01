// karakter/frocks.js
// Karakter 3D FROCKS (manusia, kaos hitam bersablon FROCKS), dibuat murni dari kode Three.js.
//
// Cara pakai:
//   import { createFrocks } from './karakter/frocks.js';
//   const frocks = createFrocks();
//   scene.add(frocks.group);
//   frocks.update(detik);   // dipanggil setiap frame
//
// Aturan penting: modul ini TIDAK punya jam sendiri. Pose ditentukan sepenuhnya oleh
// angka waktu `t` yang diberikan pemanggil, jadi hasilnya sama persis setiap kali
// dipanggil dengan t yang sama. Itu yang membuatnya bisa dipakai di video (Remotion,
// t = nomor frame / fps) maupun di game atau halaman biasa (t = jam berjalan).
import * as THREE from 'three';

const blinkHash = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;

export function createFrocks() {
  // =====================================================
  // 3. TEKSTUR PROSEDURAL (Kain, Sablon FROCKS, Rambut, Kulit)
  // =====================================================
  function createNoiseBumpTexture(size, contrast, repeatX, repeatY, weave = false) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        let v = 128 + (Math.random() - 0.5) * contrast;
        if (weave) {
          v += Math.sin((x / size) * Math.PI * 64) * 14 + Math.sin((y / size) * Math.PI * 64) * 14;
        }
        v = Math.max(0, Math.min(255, v));
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  // Tekstur Kaos Hitam + Tulisan "FROCKS" Besar di Dada
  function createShirtTextures() {
    const W = 2048;
    const H = 2048;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = W;
    colorCanvas.height = H;
    const cCtx = colorCanvas.getContext('2d');

    // Warna dasar kain kaos hitam/charcoal
    cCtx.fillStyle = '#1e2025';
    cCtx.fillRect(0, 0, W, H);

    // Serat kain katun halus pada seluruh kaos
    const img = cCtx.getImageData(0, 0, W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        const weave = Math.sin(x * 0.6) * 2.5 + Math.sin(y * 0.6) * 2.5 + (Math.random() - 0.5) * 6;
        img.data[idx] = Math.max(0, Math.min(255, img.data[idx] + weave));
        img.data[idx + 1] = Math.max(0, Math.min(255, img.data[idx + 1] + weave));
        img.data[idx + 2] = Math.max(0, Math.min(255, img.data[idx + 2] + weave));
      }
    }
    cCtx.putImageData(img, 0, 0);

    // Cetak tulisan "FROCKS" besar tepat di tengah dada depan (u = 0.5, t ≈ 0.68 -> y ≈ 0.32 * H)
    cCtx.save();
    cCtx.textAlign = 'center';
    cCtx.textBaseline = 'middle';
    // Font tebal bergaya streetwear/athletic
    cCtx.font = '900 132px "Arial Black", "Impact", "Segoe UI", sans-serif';
    const textX = W * 0.5;
    const textY = H * 0.31;

    // Bayangan tipis sablon agar terlihat menyatu di kain
    cCtx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    cCtx.shadowBlur = 4;
    cCtx.shadowOffsetY = 3;

    // Isi huruf putih bersih sedikit matte (off-white)
    cCtx.fillStyle = '#f1f3f6';
    // Beri sedikit tracking antar huruf dengan menggambar manual agar rapi & besar
    const word = 'FROCKS';
    const letterSpacing = 8;
    const widths = [...word].map((ch) => cCtx.measureText(ch).width);
    const totalWidth = widths.reduce((a, b) => a + b, 0) + letterSpacing * (word.length - 1);
    let cursorX = textX - totalWidth / 2;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      cCtx.fillText(ch, cursorX + widths[i] / 2, textY);
      cursorX += widths[i] + letterSpacing;
    }
    cCtx.restore();

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.anisotropy = 8;

    // Bump texture selaras UV kaos (serat kain + ketebalan sablon)
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 1024;
    bumpCanvas.height = 1024;
    const bCtx = bumpCanvas.getContext('2d');
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 1024);

    const bImg = bCtx.getImageData(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y++) {
      for (let x = 0; x < 1024; x++) {
        const idx = (y * 1024 + x) * 4;
        const v = 128 + Math.sin(x * 0.9) * 12 + Math.sin(y * 0.9) * 12 + (Math.random() - 0.5) * 14;
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = Math.max(0, Math.min(255, v));
      }
    }
    bCtx.putImageData(bImg, 0, 0);

    // Sedikit efek timbul pada sablon FROCKS
    bCtx.save();
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.font = '900 66px "Arial Black", "Impact", "Segoe UI", sans-serif';
    bCtx.fillStyle = '#9c9c9c';
    const wSmall = [...word].map((ch) => bCtx.measureText(ch).width);
    const totSmall = wSmall.reduce((a, b) => a + b, 0) + 4 * (word.length - 1);
    let cx = 512 - totSmall / 2;
    for (let i = 0; i < word.length; i++) {
      bCtx.fillText(word[i], cx + wSmall[i] / 2, 1024 * 0.31);
      cx += wSmall[i] + 4;
    }
    bCtx.restore();

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);

    return { colorTex, bumpTex };
  }

  const { colorTex: shirtColorTex, bumpTex: shirtBumpTex } = createShirtTextures();
  const fabricBump = createNoiseBumpTexture(256, 22, 6, 6, true);
  const buzzcutBump = createNoiseBumpTexture(256, 75, 5, 5, false);
  const skinBump = createNoiseBumpTexture(256, 8, 3, 3, false);

  // =====================================================
  // 4. MATERIALS (Warna Kulit Manusia Alami)
  // =====================================================
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0a37d,          // Warna kulit manusia natural hangat
    emissive: 0x3b180e,       // Bayangan kemerahan/hangat khas kulit manusia (subsurface feel)
    emissiveIntensity: 0.16,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffbaa0),
    bumpMap: skinBump,
    bumpScale: 0.00035
  });

  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0xb57150,          // Warna bayangan bagian dalam telinga manusia
    emissive: 0x2a0f08,
    emissiveIntensity: 0.15,
    roughness: 0.58
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x17171a,
    roughness: 0.86,
    metalness: 0.03,
    bumpMap: buzzcutBump,
    bumpScale: 0.0016
  });

  // Material Torso Kaos (dengan tulisan FROCKS)
  const shirtTorsoMat = new THREE.MeshPhysicalMaterial({
    map: shirtColorTex,
    bumpMap: shirtBumpTex,
    bumpScale: 0.0014,
    roughness: 0.84,
    metalness: 0.02,
    sheen: 0.22,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0x3b404c)
  });

  // Material Lengan & Kerah Kaos
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e2025,
    roughness: 0.84,
    metalness: 0.02,
    sheen: 0.22,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0x3b404c),
    bumpMap: fabricBump,
    bumpScale: 0.0014
  });

  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: 0x18191e,
    roughness: 0.8,
    metalness: 0.03,
    sheen: 0.18,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0x323640),
    bumpMap: fabricBump,
    bumpScale: 0.0016
  });

  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d22,
    roughness: 0.55,
    metalness: 0.06,
    bumpMap: fabricBump,
    bumpScale: 0.001
  });

  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0x464a53,
    roughness: 0.72
  });

  const eyeScleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbfbfb,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1
  });

  const eyeIrisMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a110b,          // Cokelat gelap alami
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });

  const eyePupilMat = new THREE.MeshPhysicalMaterial({
    color: 0x060608,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });

  const featureBlackMat = new THREE.MeshStandardMaterial({
    color: 0x121215,
    roughness: 0.35
  });

  // =====================================================
  // HELPER: LOFTED ANATOMICAL LIMB / TUBE
  // =====================================================
  function createLoftedLimb(sections, radialSegs = 32, material, capEnds = false) {
    const positions = [];
    const indices = [];
    const uvs = [];
    const rings = sections.length;

    for (let i = 0; i < rings; i++) {
      const s = sections[i];
      const v = i / (rings - 1);
      const cx = s.pos[0], cy = s.pos[1], cz = s.pos[2];
      const tiltZ = s.tiltZ || 0;
      const tiltX = s.tiltX || 0;
      const cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);
      const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);

      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs;
        const angle = u * Math.PI * 2;
        const lx = Math.cos(angle) * s.rx;
        const lz = Math.sin(angle) * s.rz;

        const y1 = -lz * sinX;
        const z1 = lz * cosX;
        const x2 = lx * cosZ - y1 * sinZ;
        const y2 = lx * sinZ + y1 * cosZ;

        positions.push(cx + x2, cy + y2, cz + z1);
        uvs.push(u, v);
      }
    }

    const stride = radialSegs + 1;
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = (i + 1) * stride + j;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    if (capEnds) {
      const bottomCenterIdx = positions.length / 3;
      positions.push(sections[0].pos[0], sections[0].pos[1], sections[0].pos[2]);
      uvs.push(0.5, 0);
      for (let j = 0; j < radialSegs; j++) {
        indices.push(bottomCenterIdx, j, j + 1);
      }
      const topRingStart = (rings - 1) * stride;
      const topCenterIdx = positions.length / 3;
      const last = sections[rings - 1];
      positions.push(last.pos[0], last.pos[1], last.pos[2]);
      uvs.push(0.5, 1);
      for (let j = 0; j < radialSegs; j++) {
        indices.push(topCenterIdx, topRingStart + j + 1, topRingStart + j);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // =====================================================
  // 5. BUILD HUMAN CHARACTER
  // =====================================================
  const character = new THREE.Group();

  // -----------------------------------------------------
  // A. KEPALA, TELINGA (ORIENTASI BENAR), MATA 3D & BUZZCUT
  // -----------------------------------------------------
  const HEAD_Y = 1.605;
  const headGroup = new THREE.Group();
  headGroup.position.set(0, HEAD_Y, 0.012);
  headGroup.scale.setScalar(1.20);
  character.add(headGroup);

  const HEAD_R = 0.106;

  function deformHeadPoint(x, y, z) {
    let nx = x * 0.94;
    let ny = y * 1.22;
    let nz = z * 1.03;

    if (ny > 0.03) {
      const t = Math.min(1, (ny - 0.03) / 0.10);
      nx *= 1 - t * 0.07;
    }

    if (ny < 0) {
      const t = Math.min(1, Math.abs(ny) / 0.13);
      nx *= 1 - Math.pow(t, 1.55) * 0.28;
      nz *= 1 - Math.pow(t, 1.9) * 0.17;
      if (nz > 0.04 && ny < -0.075) {
        const chinT = Math.max(0, 1 - Math.abs(nx) / 0.035) * Math.sin(Math.min(1, (-ny - 0.075) / 0.045) * Math.PI);
        nz += chinT * 0.005;
      }
    }

    if (nz > 0.02 && ny > -0.035 && ny < 0.025) {
      const cheek = Math.max(0, 1 - Math.abs(ny + 0.008) / 0.032) * Math.max(0, Math.abs(nx) / 0.075);
      nx += Math.sign(nx) * cheek * 0.003;
    }

    if (nz > 0.05) {
      [-1, 1].forEach((side) => {
        const dx = (nx - side * 0.032) / 0.024;
        const dy = (ny - 0.003) / 0.019;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          nz -= Math.pow(1 - d2, 1.5) * 0.0065;
        }
      });
    }

    if (nz > 0.05) {
      const bridgeX = nx / 0.011;
      const bridgeY = (ny + 0.012) / 0.026;
      const b2 = bridgeX * bridgeX + bridgeY * bridgeY;
      if (b2 < 1 && ny < 0.012 && ny > -0.038) {
        const tipFactor = Math.max(0, (-ny + 0.012) / 0.05);
        nz += Math.pow(1 - b2, 2) * (0.005 + tipFactor * 0.006);
      }
    }

    if (nz < -0.02 && ny > -0.06 && ny < 0.05) {
      nz -= 0.005 * Math.sin(((ny + 0.06) / 0.11) * Math.PI);
    }

    return [nx, ny, nz];
  }

  function getHeadSurfaceZ(targetX, targetY) {
    let sx = targetX / 0.94;
    let sy = targetY / 1.22;
    for (let iter = 0; iter < 6; iter++) {
      const r2 = sx * sx + sy * sy;
      const sz = Math.sqrt(Math.max(0.0001, HEAD_R * HEAD_R - r2));
      const [dx, dy] = deformHeadPoint(sx, sy, sz);
      sx += (targetX - dx) * 0.75;
      sy += (targetY - dy) * 0.75;
    }
    const r2 = sx * sx + sy * sy;
    const sz = Math.sqrt(Math.max(0.0001, HEAD_R * HEAD_R - r2));
    const [, , dz] = deformHeadPoint(sx, sy, sz);
    return dz;
  }

  function projectGeometryOnHead(geo, zOffset = 0.001) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const surfaceZ = getHeadSurfaceZ(x, y);
      pos.setZ(i, surfaceZ + z + zOffset);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const headGeo = new THREE.SphereGeometry(HEAD_R, 64, 52);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const [nx, ny, nz] = deformHeadPoint(hPos.getX(i), hPos.getY(i), hPos.getZ(i));
    hPos.setXYZ(i, nx, ny, nz);
  }
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Rambut Buzzcut
  (function buildBuzzcut() {
    const uSegs = 76;
    const vSegs = 30;
    const positions = [];
    const uvs = [];
    const indices = [];

    function getHairlinePhi(theta) {
      const a = Math.abs(theta);
      if (a < 0.45) {
        return 1.04 + Math.pow(a / 0.45, 2) * 0.06;
      } else if (a < 0.95) {
        const t = (a - 0.45) / 0.50;
        return 1.10 + t * 0.42;
      } else if (a < 1.38) {
        const t = (a - 0.95) / 0.43;
        return 1.52 - Math.sin(t * Math.PI * 0.5) * 0.18;
      } else if (a < 1.95) {
        const t = (a - 1.38) / 0.57;
        return 1.34 + Math.pow(t, 1.3) * 0.62;
      } else {
        const t = (a - 1.95) / (Math.PI - 1.95);
        return 1.96 + t * 0.16;
      }
    }

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const theta = (u - 0.5) * Math.PI * 2;
        const maxPhi = getHairlinePhi(theta);
        const phi = v * maxPhi;

        const sx = Math.sin(phi) * Math.sin(theta) * HEAD_R;
        const sy = Math.cos(phi) * HEAD_R;
        const sz = Math.sin(phi) * Math.cos(theta) * HEAD_R;

        const [dx, dy, dz] = deformHeadPoint(sx, sy, sz);
        const bevel = v > 0.90 ? (1 - (v - 0.90) / 0.10) * 0.72 + 0.28 : 1.0;
        const offset = 0.0034 * bevel;
        const len = Math.hypot(dx, dy, dz) || 1;
        positions.push(
          dx + (dx / len) * offset,
          dy + (dy / len) * offset,
          dz + (dz / len) * offset
        );
        uvs.push(u * 2, v);
      }
    }

    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = (iv + 1) * stride + iu;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const hairGeo = new THREE.BufferGeometry();
    hairGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    hairGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    hairGeo.setIndex(indices);
    hairGeo.computeVertexNormals();

    const hairMesh = new THREE.Mesh(hairGeo, hairMat);
    hairMesh.castShadow = true;
    headGroup.add(hairMesh);
  })();

  // TELINGA ANATOMIS DENGAN ORIENTASI YANG BENAR
  // (+Z = depan ke arah pipi, -Z = belakang ke arah tengkuk, +Y = atas, side*+X = keluar)
  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.094, -0.010, -0.006);
    // Bagian belakang telinga sedikit membuka keluar agar terlihat wajar dari depan
    earGroup.rotation.y = -side * 0.22;
    earGroup.rotation.z = -side * 0.06;

    // Dasar daun telinga belakang
    const earPlate = new THREE.Mesh(new THREE.SphereGeometry(0.017, 18, 18), skinMat);
    earPlate.scale.set(0.40, 1.25, 0.82);
    earPlate.position.set(side * 0.001, 0, -0.002);
    earPlate.castShadow = true;
    earGroup.add(earPlate);

    // Lengkungan helix luar: mulai dari depan-atas -> puncak atas -> tepi belakang (-Z) -> cuping bawah
    const helixCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,             0.011,  0.009), // pangkal atas depan (di dekat pelipis)
      new THREE.Vector3(side * 0.003,  0.020,  0.002), // puncak atas
      new THREE.Vector3(side * 0.006,  0.014, -0.010), // lengkung atas-belakang
      new THREE.Vector3(side * 0.006, -0.002, -0.013), // tepi luar belakang
      new THREE.Vector3(side * 0.004, -0.016, -0.007), // turun ke cuping
      new THREE.Vector3(side * 0.001, -0.020,  0.002)  // ujung cuping telinga bawah
    ]);
    const helixGeo = new THREE.TubeGeometry(helixCurve, 24, 0.0042, 12, false);
    const helixMesh = new THREE.Mesh(helixGeo, skinMat);
    helixMesh.castShadow = true;
    earGroup.add(helixMesh);

    // Cekungan concha di bagian tengah-depan telinga
    const concha = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 16, 16), earInnerMat);
    concha.scale.set(0.30, 1.0, 0.72);
    concha.position.set(side * 0.0035, -0.002, 0.001);
    earGroup.add(concha);

    // Tonjolan tragus kecil di depan lubang telinga (+Z)
    const tragus = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 10), skinMat);
    tragus.scale.set(0.65, 1.1, 0.8);
    tragus.position.set(side * 0.003, -0.004, 0.009);
    earGroup.add(tragus);

    // Cuping telinga (earlobe) lembut di bawah
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 12, 12), skinMat);
    lobe.scale.set(0.55, 0.95, 0.85);
    lobe.position.set(side * 0.0015, -0.018, 0.000);
    earGroup.add(lobe);

    headGroup.add(earGroup);
  });

  // Mata 3D Berkedip, Alis & Mulut
  const eyelids = [];
  [-1, 1].forEach((side) => {
    const eyeX = side * 0.032;
    const eyeY = 0.002;
    const eyeZ = getHeadSurfaceZ(eyeX, eyeY) - 0.007;

    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(eyeX, eyeY, eyeZ);
    eyeSocket.rotation.y = side * 0.14;
    headGroup.add(eyeSocket);

    const eyeballGeo = new THREE.SphereGeometry(0.0195, 28, 28);
    eyeballGeo.scale(1.02, 1.06, 0.65);
    eyeSocket.add(new THREE.Mesh(eyeballGeo, eyeScleraMat));

    // Iris cokelat gelap + Pupil hitam di tengah
    const irisGeo = new THREE.SphereGeometry(0.0115, 22, 22);
    irisGeo.scale(0.96, 1.06, 0.34);
    const iris = new THREE.Mesh(irisGeo, eyeIrisMat)
