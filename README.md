# FROCKS 3D

Karakter 3D manusia berkaos hitam bersablon **FROCKS**, dibuat murni dari kode (Three.js).
Satu karakter ini dipakai ulang untuk **video** (Remotion) dan **game** (HTML).

## Struktur

```
karakter/frocks.js   tubuh karakter (kaku, hasil AI Studio; tidak punya jam, kamera, atau lampu)
karakter/sendi.js    rangka: memasang sendi bahu, siku, pinggul, lutut, pergelangan kaki
karakter/index.js    pintu masuk: tubuh + sendi (impor dari sini)
demo/index.html      halaman untuk melihat dan memutar karakter
package.json         daftar paket (three 0.169.0)
```

Rencana folder berikutnya: `dunia/` (tempat), `kendaraan-orang/`, `cerita/` (skrip per cerita).

## Melihat demo

Modul ES tidak jalan kalau file dibuka langsung (file://), jadi pakai salah satu cara ini:

- **GitHub Pages**: Settings > Pages > pilih branch `main`, lalu buka `.../demo/`
- **Lokal**: jalankan `npx serve` di folder ini, lalu buka `/demo/`

## Cara pakai

```js
import { createFrocks } from './karakter/index.js';

const frocks = createFrocks();
scene.add(frocks.group);   // karakter berdiri di y = 0, tinggi sekitar 1,76 m

// setiap frame:
frocks.update(detik);      // napas + kedipan mata
```

`frocks.parts` berisi `headGroup`, `torsoGroup`, `eyelids`, dan semua sendi di bawah.

## Sendi dan gerakan (versi 0.2)

Sendi (dari sudut pandang karakter, jadi `Kanan` ada di sisi kiri layar saat karakter menghadap kamera):

| Sendi | Nama |
|---|---|
| Bahu | `sendi.bahuKanan`, `sendi.bahuKiri` |
| Siku | `sendi.sikuKanan`, `sendi.sikuKiri` |
| Pinggul | `sendi.pinggulKanan`, `sendi.pinggulKiri` |
| Lutut | `sendi.lututKanan`, `sendi.lututKiri` |
| Pergelangan kaki | `sendi.pergelanganKanan`, `sendi.pergelanganKiri` |

Setiap sendi adalah grup Three.js, jadi gerakkan lewat `rotation`. Arah putar:
- **Bahu dan pinggul**, `rotation.x` negatif = ayun ke depan. Pada bahu, `rotation.z` = angkat ke samping.
- **Siku**, `rotation.x` negatif = tekuk ke depan.
- **Lutut**, `rotation.x` positif = tekuk ke belakang.

Fungsi siap pakai (semuanya murni dari argumen, tanpa jam):

```js
frocks.jalan(fase, kekuatan = 1);  // berjalan di tempat; fase dalam radian, mis. detik * 6
frocks.lambai(t, sisi = 'kanan');   // melambai menyapa; sisi 'kanan' atau 'kiri'
frocks.resetPose();                // kembalikan semua sendi ke pose diam
```

Perpindahan tubuh (maju, mundur, berbelok) diurus pemanggil lewat `frocks.group.position`
dan `frocks.group.rotation.y`.

### Di Remotion (video)

```js
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
frocks.update(frame / fps);
```

### Di game / halaman biasa

```js
frocks.update(clock.getElapsedTime());
```

## Aturan penting

Modul **tidak boleh punya jam sendiri**. Pose ditentukan hanya oleh angka waktu `t`
yang diberikan pemanggil. Hasilnya sama persis setiap kali `t` sama, sehingga modul yang
sama aman dipakai di video dan di game.

## Belum ada

- Sendi jari dan leher
- Gerakan lain (duduk, lari, melompat); sementara susun sendiri lewat `sendi`
- Ekspresi wajah selain kedipan
- Ekspor ke GLB
