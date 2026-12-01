// karakter/index.js
// Pintu masuk karakter FROCKS: tubuh (frocks.js) + sendi (sendi.js).
//
//   import { createFrocks } from './karakter/index.js';
//   const frocks = createFrocks();
//   scene.add(frocks.group);
//   frocks.update(detik);        // napas + kedipan
//   frocks.jalan(fase);          // berjalan di tempat
//   frocks.lambai(detik);        // melambai
import { createFrocks as buatTubuh } from './frocks.js';
import { pasangSendi } from './sendi.js';

export function createFrocks() {
  return pasangSendi(buatTubuh());
}
