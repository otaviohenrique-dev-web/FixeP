import { isTileBloqueado, parsearMapaTmj, type TiledMapJSON } from "./tmj-loader";

const mapa: TiledMapJSON = {
  width: 4, height: 3, tilewidth: 64, tileheight: 46, orientation: "isometric",
  layers: [
    { id: 1, name: "chao", type: "tilelayer", visible: true, opacity: 1, width: 4, height: 3, data: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    { id: 2, name: "colisao", type: "tilelayer", visible: true, opacity: 1, width: 4, height: 3, data: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { id: 3, name: "pontos", type: "objectgroup", visible: true, opacity: 1, objects: [
      { id: 10, name: "no_cobre", type: "coleta", x: 92, y: 46, point: true, properties: [{ name: "recurso_id", type: "string", value: "cobre_bruto" }, { name: "poi", type: "bool", value: true }] },
      { id: 11, name: "portal_saida", type: "portal", x: 138, y: 92, point: true, properties: [{ name: "destino_zona", type: "string", value: "zona_2" }, { name: "destino_spawn", type: "string", value: "entrada_oeste" }] },
      { id: 12, name: "entrada", type: "spawn", x: 46, y: 46, point: true },
      { id: 13, name: "posto", type: "territorio", x: 0, y: 0, polygon: [{ x: 0, y: 0 }, { x: 64, y: 0 }], properties: [{ name: "territorio_id", type: "string", value: "posto_01" }] },
    ] },
  ],
};

const parsed = parsearMapaTmj(mapa);
if (parsed.gridColisao.length !== 12) throw new Error("matriz de colisão com tamanho incorreto");
if (!isTileBloqueado(parsed, 2, 0) || isTileBloqueado(parsed, 0, 0)) throw new Error("colisão não foi extraída");
if (parsed.nosColeta.length !== 1 || parsed.nosColeta[0].recursoId !== "cobre_bruto" || !parsed.nosColeta[0].poi) throw new Error("nó de coleta não foi extraído");
if (parsed.portais[0]?.destinoZona !== "zona_2" || !parsed.spawns.entrada || parsed.territorios[0]?.territorioId !== "posto_01") throw new Error("objetos da camada pontos incompletos");
console.log("tmj-loader: parser homologado");
