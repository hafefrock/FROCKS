# FROCKS 3D

Karakter 3D manusia berkaos hitam bersablon **FROCKS**, dibuat murni dari kode (Three.js).
Satu karakter ini dipakai ulang untuk **video** (Remotion) dan **game** (HTML).

## Struktur

```
karakter/frocks.js   modul karakter (tidak punya jam, kamera, atau lampu sendiri)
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
import { createFrocks } from './karakter/frocks.js';

const frocks = createFrocks();
scene.add(frocks.group);   // karakter berdiri di y = 0, tinggi sekitar 1,76 m

// setiap frame:
frocks.update(detik);      // napas + kedipan mata
```

`frocks.parts` berisi `headGroup`, `torsoGroup`, dan `eyelids` untuk gerakan tambahan.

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

- Sendi bahu, siku, pinggul, dan lutut (untuk melambai dan berjalan)
- Ekspresi wajah selain kedipan
- Ekspor ke GLB
