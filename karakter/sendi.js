// karakter/sendi.js
// Rangka (sendi) untuk karakter FROCKS. Modul ini memasang sendi bahu, siku, pinggul, lutut,
// dan pergelangan kaki ke tubuh dari frocks.js, tanpa mengubah tampilan pose diam.
//
// Cara kerja: lengan dan kaki di frocks.js adalah satu tabung utuh. Di sini tabung itu dipotong
// di siku dan lutut menjadi dua potongan, lalu setiap potongan digantung pada grup sendi.
// Bentuk di dalam grup tetap memakai koordinat asli (lewat posisi -titik sendi), jadi saat
// semua rotasi 0 hasilnya sama persis dengan tubuh aslinya.
import * as THREE from 'three';

// Tabung berpenampang elips dari daftar irisan {pos, rx, rz}, dengan tutup di kedua ujung.
function loft(sections, material, radialSegs = 30) {
  const pos = [], idx = [], uv = [];
  const rings = sections.length, stride = radialSegs + 1;
  sections.forEach((s, i) => {
    const v = i / (rings - 1);
    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs, a = u * Math.PI * 2;
      pos.push(s.pos[0] + Math.cos(a) * s.rx, s.pos[1], s.pos[2] + Math.sin(a) * s.rz);
      uv.push(u, v);
    }
  });
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j, b = a + 1, c = (i + 1) * stride + j, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const first = sections[0].pos, last = sections[rings - 1].pos;
  const bottom = pos.length / 3;
  pos.push(first[0], first[1], first[2]); uv.push(0.5, 0);
  for (let j = 0; j < radialSegs; j++) idx.push(bottom, j, j + 1);
  const topStart = (rings - 1) * stride, top = pos.length / 3;
  pos.push(last[0], last[1], last[2]); uv.push(0.5, 1);
  for (let j = 0; j < radialSegs; j++) idx.push(top, topStart + j + 1, topStart + j);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function pasangSendi(frocks) {
  const group = frocks.group;
  group.updateMatrixWorld(true);

  // Kenali bagian tubuh dari posisinya (bukan dari urutan), supaya tahan perubahan kecil.
  const info = group.children.map((o) => ({
    o,
    mesh: !!o.isMesh,
    c: new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())
  }));
  const cari = (sisi, cocok) => {
    const h = info.find((i) => Math.sign(i.c.x) === sisi && cocok(i, Math.abs(i.c.x)));
    if (!h) throw new Error('sendi.js: bagian tubuh tidak ditemukan. Apakah struktur frocks.js berubah?');
    return h.o;
  };
  const rel = (mesh, P) => { mesh.position.set(-P[0], -P[1], -P[2]); return mesh; };
  const bola = (r, material) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
    m.castShadow = true;
    return m;
  };

  const sendi = {};

  [-1, 1].forEach((side) => {
    const nama = side < 0 ? 'Kanan' : 'Kiri'; // dari sudut pandang karakter

    const lengan = cari(side, (i, ax) => i.mesh && i.c.y > 0.9 && i.c.y < 1.15 && ax > 0.1);
    const lengan_baju = cari(side, (i, ax) => i.mesh && i.c.y > 1.2 && ax > 0.1);
    const tangan = cari(side, (i, ax) => !i.mesh && i.c.y > 0.6 && i.c.y < 0.9 && ax > 0.1);
    const kaki = cari(side, (i, ax) => i.mesh && i.c.y > 0.3 && i.c.y < 0.6 && ax > 0.05 && ax < 0.15);
    const sepatu = cari(side, (i) => !i.mesh && i.c.y < 0.1);
    const kulit = lengan.material, celana = kaki.material;

    // ---------- LENGAN ----------
    const S = [side * 0.19, 1.30, 0.003];   // bahu
    const E = [side * 0.241, 1.02, 0.006];  // siku
    const bahu = new THREE.Group();
    bahu.position.set(S[0], S[1], S[2]);
    group.add(bahu);
    sendi['bahu' + nama] = bahu;

    group.remove(lengan_baju);
    bahu.add(rel(lengan_baju, S));

    bahu.add(rel(loft([
      { pos: E, rx: 0.045, rz: 0.0465 },
      { pos: [side * 0.242, 1.055, 0.001], rx: 0.044, rz: 0.046 },
      { pos: [side * 0.233, 1.135, 0.000], rx: 0.050, rz: 0.053 },
      { pos: [side * 0.218, 1.205, 0.000], rx: 0.052, rz: 0.054 }
    ], kulit), S));

    const siku = new THREE.Group();
    siku.position.set(E[0] - S[0], E[1] - S[1], E[2] - S[2]);
    bahu.add(siku);
    sendi['siku' + nama] = siku;

    siku.add(rel(loft([
      { pos: [side * 0.226, 0.842, 0.025], rx: 0.024, rz: 0.031 },
      { pos: [side * 0.231, 0.895, 0.020], rx: 0.034, rz: 0.036 },
      { pos: [side * 0.240, 0.985, 0.011], rx: 0.046, rz: 0.047 },
      { pos: E, rx: 0.045, rz: 0.0465 }
    ], kulit), E));
    siku.add(bola(0.046, kulit));

    // tangan ikut lengan bawah (posisi lama dikurangi titik siku)
    group.remove(tangan);
    tangan.position.set(tangan.position.x - E[0], tangan.position.y - E[1], tangan.position.z - E[2]);
    siku.add(tangan);

    group.remove(lengan);
    lengan.geometry.dispose();

    // ---------- KAKI ----------
    const legX = side * 0.092;
    const H = [legX, 0.80, 0.0];     // pinggul
    const K = [legX, 0.455, 0.004];  // lutut
    const A = [legX, 0.075, 0.0];    // pergelangan kaki
    const pinggul = new THREE.Group();
    pinggul.position.set(H[0], H[1], H[2]);
    group.add(pinggul);
    sendi['pinggul' + nama] = pinggul;

    pinggul.add(rel(loft([
      { pos: K, rx: 0.067, rz: 0.070 },
      { pos: [legX, 0.640, 0.001], rx: 0.079, rz: 0.084 },
      { pos: [legX * 0.94, 0.810, -0.008], rx: 0.086, rz: 0.095 }
    ], celana, 32), H));

    const lutut = new THREE.Group();
    lutut.position.set(K[0] - H[0], K[1] - H[1], K[2] - H[2]);
    pinggul.add(lutut);
    sendi['lutut' + nama] = lutut;

    lutut.add(rel(loft([
      { pos: [legX, 0.102, 0.002], rx: 0.060, rz: 0.063 },
      { pos: [legX, 0.128, 0.002], rx: 0.064, rz: 0.067 },
      { pos: [legX, 0.132, 0.002], rx: 0.059, rz: 0.062 },
      { pos: [legX, 0.285, -0.004], rx: 0.064, rz: 0.069 },
      { pos: K, rx: 0.067, rz: 0.070 }
    ], celana, 32), K));
    lutut.add(bola(0.069, celana));

    const pergelangan = new THREE.Group();
    pergelangan.position.set(A[0] - K[0], A[1] - K[1], A[2] - K[2]);
    lutut.add(pergelangan);
    sendi['pergelangan' + nama] = pergelangan;

    group.remove(sepatu);
    sepatu.position.set(sepatu.position.x - A[0], sepatu.position.y - A[1], sepatu.position.z - A[2]);
    pergelangan.add(sepatu);

    group.remove(kaki);
    kaki.geometry.dispose();
  });

  // =====================================================
  // POSE & GERAKAN (semua murni dari argumen; tidak ada jam)
  // Arah putar: rotation.x NEGATIF pada bahu/pinggul = ayun ke DEPAN; pada siku = tekuk
  // ke depan; pada lutut POSITIF = tekuk ke belakang. rotation.z pada bahu = angkat ke samping.
  // =====================================================
  const semua = Object.values(sendi);

  function resetPose() {
    semua.forEach((j) => j.rotation.set(0, 0, 0));
  }

  // Berjalan di tempat. fase dalam radian (satu langkah ganda = 2*PI), kekuatan 0..1.
  // Perpindahan tubuh diurus pemanggil lewat group.position.
  function jalan(fase, kekuatan = 1) {
    const s = Math.sin(fase), c = Math.cos(fase), k = kekuatan;
    sendi.pinggulKiri.rotation.x = -0.55 * s * k;
    sendi.pinggulKanan.rotation.x = 0.55 * s * k;
    sendi.lututKiri.rotation.x = Math.max(0, c) * 0.9 * k;
    sendi.lututKanan.rotation.x = Math.max(0, -c) * 0.9 * k;
    sendi.pergelanganKiri.rotation.x = -Math.max(0, c) * 0.25 * k;
    sendi.pergelanganKanan.rotation.x = -Math.max(0, -c) * 0.25 * k;
    sendi.bahuKiri.rotation.x = 0.45 * s * k;
    sendi.bahuKanan.rotation.x = -0.45 * s * k;
    sendi.sikuKiri.rotation.x = -0.3 * k;
    sendi.sikuKanan.rotation.x = -0.3 * k;
  }

  // Melambai menyapa: siku setinggi bahu, lengan bawah tegak di samping kepala, lalu
  // lengan berayun ke kiri dan kanan. sisi = 'kanan' (default, sisi kiri layar) atau 'kiri'.
  function lambai(t, sisi = 'kanan') {
    const sg = sisi === 'kiri' ? -1 : 1;
    const ayun = Math.sin(t * 11);
    const bahu = sendi['bahu' + (sg > 0 ? 'Kanan' : 'Kiri')];
    const siku = sendi['siku' + (sg > 0 ? 'Kanan' : 'Kiri')];
    bahu.rotation.set(-1.2, 0.22 * ayun * sg, -0.9 * sg);
    siku.rotation.set(-1.9, 0, 0.2 * ayun * sg);
  }

  return { ...frocks, sendi, jalan, lambai, resetPose, parts: { ...frocks.parts, ...sendi } };
}
