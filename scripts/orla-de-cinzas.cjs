// Gera o mapa .tmj da Orla de Cinzas (240x240). Determinístico: rodar de novo dá o mesmo arquivo.
// Camadas: chao (GIDs de brasalume_ground_tiles), decoracao (1..4 = tipo de árvore/arbusto), colisao, pontos.
const fs = require('node:fs')
const W = 240, H = 240, TH = 46
const noise = (x, y, k) => ((Math.imul(x + k, 73856093) ^ Math.imul(y + k * 7, 19349663)) >>> 0) % 1000 / 1000
const roads = [
  { r: 2.6, p: [[120, 239], [120, 210], [112, 180], [121, 150], [130, 120], [118, 90], [122, 55], [120, 18]] }, // estrada principal, sul -> norte
  { r: 1.6, p: [[112, 180], [78, 170], [52, 142], [40, 105], [58, 70], [90, 55], [122, 55]] },
  { r: 1.6, p: [[130, 120], [165, 128], [196, 108], [200, 75], [172, 55], [122, 55]] },
]
const clearings = [[120, 229, 10], [120, 18, 7], [52, 142, 8], [58, 70, 8], [196, 108, 8], [172, 55, 7]]
const seg = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)
}
const roadDist = (x, y) => Math.min(...roads.map(({ r, p }) => Math.min(...p.slice(1).map((q, i) => seg(x, y, p[i], q))) - r))
const chao = [], deco = [], colisao = []
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const v = Math.floor(noise(x, y, 5) * 16), d = roadDist(x, y)
  const clear = clearings.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r)
  chao.push(d <= 0 ? 33 + v : 17 + v) // estrada de terra batida; resto, solo de cinzas
  let kind = 0
  if (d > 2 && !clear) {
    const edge = x < 4 || y < 4 || x > W - 5 || y > H - 5
    const grove = noise(Math.floor(x / 9), Math.floor(y / 9), 31) > 0.68
    const n = noise(x, y, 11)
    if (edge ? (x + y) % 2 === 0 : (x % 2 === 0 && y % 2 === 0 && n < (grove ? 0.55 : 0.05))) kind = 1 + Math.floor(noise(x, y, 17) * 4)
  }
  deco.push(kind)
  colisao.push(kind && kind !== 4 ? 1 : 0) // arbusto (4) não bloqueia
}
// nós de coleta, por profissão (ids de packages/shared/src/profissoes.ts), 2 materiais por grau: [grau 1, grau 1, grau 2, grau 2, grau 3, grau 3]
// quantos de cada: grau 1 = 10, grau 2 = 4, grau 3 = 1 (30 por profissão, 120 no mapa). As posições aqui são só o ponto de partida: o rodízio muda os lugares.
const PROFS = [
  ['ferro_bruto', 'pedra_negra', 'prata_palida', 'obsidiana_sangrenta', 'estilhaco_eclipse', 'minerio_alma'],
  ['musgo_cinzento', 'erva_cicuta', 'flor_cadaver', 'esporo_nevoa', 'lagrima_mandragora', 'lotus_vazio'],
  ['couro_rasgado', 'osso_fendido', 'escama_quimera', 'glandula_acida', 'coracao_petrificado', 'pele_demonio'],
  ['madeira_podre', 'tronco_cinzento', 'madeira_sangue', 'ebano_retorcido', 'raiz_arvore_forca', 'cerne_petrificado'],
]
const QTD = [10, 10, 4, 4, 1, 1]
const free = (x, y) => x > 5 && y > 5 && x < W - 6 && y < H - 6 && !colisao[y * W + x] && !deco[y * W + x] && Math.hypot(x - 120, y - 236) > 8
const candidates = []
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const poi = clearings.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r - 1)
  const d = roadDist(x, y)
  if (free(x, y) && (poi ? d > 0.5 : d > 0.5 && d < 4)) candidates.push({ x, y, poi, o: noise(x, y, 101) * 1000 + noise(y, x, 211) })
}
candidates.sort((a, b) => a.o - b.o || a.y - b.y || a.x - b.x)
const nodes = []
const take = (recurso, nome, total) => {
  const pois = Math.round(total * 0.3)
  for (const [poi, n] of [[true, pois], [false, total - pois]]) {
    let got = 0
    for (const c of candidates) {
      if (got === n) break
      if (c.poi !== poi || nodes.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < (poi ? 2.5 : 5))) continue
      nodes.push({ ...c, recurso, nome }); got++
    }
    if (got !== n) throw new Error(`faltou espaço para ${recurso} (${got}/${n})`)
  }
}
for (const ids of PROFS) ids.forEach((id, i) => take(id, id, QTD[i]))
const point = (id, name, type, x, y, props = []) => ({ id, name, type, point: true, x: x * TH + TH / 2, y: y * TH + TH / 2, width: 0, height: 0, properties: props })
const layer = (id, name, data) => ({ id, name, type: 'tilelayer', width: W, height: H, x: 0, y: 0, visible: name !== 'colisao', opacity: 1, data })
const map = {
  type: 'map', version: '1.10', orientation: 'isometric', renderorder: 'right-down', infinite: false,
  width: W, height: H, tilewidth: 64, tileheight: TH, nextlayerid: 5, nextobjectid: 3 + nodes.length, tilesets: [],
  layers: [layer(1, 'chao', chao), layer(2, 'decoracao', deco), layer(3, 'colisao', colisao), {
    id: 4, name: 'pontos', type: 'objectgroup', x: 0, y: 0, visible: true, opacity: 1,
    objects: [point(1, 'entrada_sul', 'spawn', 120, 235), point(2, 'portal_para_brasalume', 'portal', 120, 238, [{ name: 'destino_zona', type: 'string', value: 'brasalume' }]),
      ...nodes.map((n, i) => point(3 + i, `${n.nome}_${i + 1}`, 'coleta', n.x, n.y, [{ name: 'recurso_id', type: 'string', value: n.recurso }, { name: 'poi', type: 'bool', value: n.poi }]))],
  }],
}
fs.writeFileSync('packages/server/data/mapas/orla_de_cinzas.tmj', JSON.stringify(map))
console.log('blocked', colisao.filter(Boolean).length, 'nodes', nodes.length, 'poi', nodes.filter((n) => n.poi).length)
