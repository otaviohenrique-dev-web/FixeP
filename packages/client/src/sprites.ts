import Phaser from "phaser";
import {
  type Dir, FRAME, PIVOT_X, PIVOT_Y, LOOP_ANIMS, parseTag, pickDirection, animFallbacks, validateAtlasJson,
  gridAngleToDir, totalDuration, type AtlasCheck, type Slot, type EstadoVisual, type GrupoAnim,
  slotsVisiveis, depthDaCamada, resolverQuadroCamada, parseFrameName, grupoDaAnim, caminhoCamada,
  SLOTS_ASSIMETRICOS, tintDaRaridade, brilhaPulso, brilhaAditivo, misturarBranco, pulsoBrilho,
} from "./sprites-core";

/** Um atlas carregado: quais animações/direções existem e quanto cada uma dura. */
export interface ActorAtlas {
  key: string;
  firstFrame: string;
  has: Set<string>; // "walk_se"
  durations: Map<string, number>; // "chave:walk:se" -> ms
  quadro: number; // tamanho do quadro na imagem (64 ou 128); no mundo ele sempre ocupa FRAME (64)
  contagem: Map<string, number>; // "walk_se" -> quantos quadros (usado pelas camadas para sincronizar)
  bytes: number; // memória de textura estimada (largura x altura x 4)
}
export interface AtlasSpec { name: string; png: string; json: string }

type Ok = Extract<AtlasCheck, { ok: true }>;

/**
 * Tenta carregar cada atlas. Os ausentes ou inválidos ficam de fora e o jogo usa círculos no lugar,
 * então a arte pode chegar aos poucos (por exemplo, só o Guerreiro primeiro).
 */
export async function loadAtlases(scene: Phaser.Scene, specs: AtlasSpec[]): Promise<Map<string, ActorAtlas>> {
  const out = new Map<string, ActorAtlas>();
  const valid: { spec: AtlasSpec; json: unknown; check: Ok }[] = [];

  await Promise.all(
    specs.map(async (spec) => {
      try {
        const res = await fetch(spec.json, { cache: "no-cache" });
        if (!res.ok) return;
        // o servidor de desenvolvimento devolve a página inicial (HTML) para caminhos inexistentes
        if (!(res.headers.get("content-type") ?? "").includes("json")) return;
        const json = await res.json();
        const check = validateAtlasJson(json);
        if (!check.ok) {
          console.warn(`[sprites] ${spec.name}: ${check.reason}`);
          return;
        }
        valid.push({ spec, json, check });
      } catch {
        /* arquivo ainda não existe: normal */
      }
    }),
  );
  if (!valid.length) return out;

  const failed = new Set<string>();
  const onError = (file: Phaser.Loader.File) => failed.add(file.key);
  scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
  for (const v of valid) scene.load.atlas(v.spec.name, v.spec.png, v.json as object);
  await new Promise<void>((resolve) => {
    scene.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
    scene.load.start();
  });
  scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);

  for (const v of valid) {
    if (failed.has(v.spec.name) || !scene.textures.exists(v.spec.name)) {
      console.warn(`[sprites] ${v.spec.name}: a imagem não carregou (se veio do GitHub, rode "git lfs pull").`);
      continue;
    }
    scene.textures.get(v.spec.name).setFilter(Phaser.Textures.FilterMode.NEAREST); // pixel art: sem suavizar
    out.set(v.spec.name, buildAnims(scene, v.spec.name, v.check));
    console.info(`[sprites] ${v.spec.name}: ${v.check.tags.length} animações carregadas`);
  }
  return out;
}

function buildAnims(scene: Phaser.Scene, key: string, check: Ok): ActorAtlas {
  const has = new Set<string>();
  const durations = new Map<string, number>();
  const contagem = new Map<string, number>();
  for (const t of check.tags) {
    const parsed = parseTag(t.name);
    if (!parsed) continue;
    const frames = check.frames.slice(t.from, t.to + 1);
    const animKey = `${key}:${parsed.anim}:${parsed.dir}`;
    if (scene.anims.exists(animKey)) scene.anims.remove(animKey);
    scene.anims.create({
      key: animKey,
      // frameRate alto = base de 1 ms por quadro; a duração real de cada quadro (do Aseprite) vem do campo duration
      frameRate: 1000,
      frames: frames.map((f) => ({ key, frame: f.filename, duration: Math.max(0, f.duration - 1) })),
      repeat: LOOP_ANIMS.has(parsed.anim) ? -1 : 0,
    });
    has.add(`${parsed.anim}_${parsed.dir}`);
    contagem.set(`${parsed.anim}_${parsed.dir}`, frames.length);
    durations.set(animKey, totalDuration(frames));
  }
  const img = scene.textures.get(key).getSourceImage() as { width?: number; height?: number };
  const bytes = (img.width ?? check.size.w) * (img.height ?? check.size.h) * 4;
  return { key, firstFrame: check.frames[0].filename, has, durations, quadro: check.quadro, contagem, bytes };
}


// ============================================================================ CAMADAS (personagem modular, M1)

/** Carrega UM atlas de camada (quadros trimados permitidos). Serializa as cargas para não atropelar o loader do Phaser. */
let filaCarga: Promise<unknown> = Promise.resolve();
export function carregarAtlasCamada(scene: Phaser.Scene, key: string, pngUrl: string, jsonUrl: string): Promise<ActorAtlas | null> {
  const p = filaCarga.then(() => carregarUm(scene, key, pngUrl, jsonUrl));
  filaCarga = p.catch(() => null);
  return p;
}
async function carregarUm(scene: Phaser.Scene, key: string, pngUrl: string, jsonUrl: string): Promise<ActorAtlas | null> {
  try {
    const res = await fetch(jsonUrl, { cache: "no-cache" });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return null;
    const json = await res.json();
    const check = validateAtlasJson(json, { permitirTrim: true });
    if (!check.ok) { console.warn(`[camadas] ${key}: ${check.reason}`); return null; }
    if (check.frames.some((f) => !parseFrameName(f.filename))) { console.warn(`[camadas] ${key}: os quadros precisam se chamar <animacao>_<direcao>_<NN>`); return null; }
    if (!scene.textures.exists(key)) {
      let falhou = false;
      const onError = (file: Phaser.Loader.File) => { if (file.key === key) falhou = true; };
      scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
      scene.load.atlas(key, pngUrl, json as object);
      await new Promise<void>((resolve) => { scene.load.once(Phaser.Loader.Events.COMPLETE, () => resolve()); scene.load.start(); });
      scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
      if (falhou || !scene.textures.exists(key)) return null;
    }
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    return buildAnims(scene, key, check);
  } catch {
    return null;
  }
}

/** Atlas de camada por (peça, grupo): carrega sob demanda e lembra o que já tem (ou que não existe). */
export class CamadasBiblioteca {
  private atlases = new Map<string, ActorAtlas | null>();
  private pend = new Map<string, Promise<ActorAtlas | null>>();
  /** sobe a cada atlas novo: as camadas usam para saber que precisam recalcular */
  versao = 0;
  constructor(private scene: Phaser.Scene, private base = "/") {}

  static chave = (stem: string, grupo: GrupoAnim) => `cam_${stem}_${grupo}`;
  get(stem: string, grupo: GrupoAnim): ActorAtlas | undefined {
    return this.atlases.get(CamadasBiblioteca.chave(stem, grupo)) ?? undefined;
  }
  ensure(stem: string, grupo: GrupoAnim): Promise<ActorAtlas | null> {
    const key = CamadasBiblioteca.chave(stem, grupo);
    if (this.atlases.has(key)) return Promise.resolve(this.atlases.get(key) ?? null);
    let p = this.pend.get(key);
    if (!p) {
      p = carregarAtlasCamada(this.scene, key, this.base + caminhoCamada(stem, grupo, "png"), this.base + caminhoCamada(stem, grupo, "json")).then((a) => {
        this.atlases.set(key, a);
        this.pend.delete(key);
        if (a) this.versao++;
        return a;
      });
      this.pend.set(key, p);
    }
    return p;
  }
  /** descarrega um atlas (despejo futuro por LRU): a textura sai da GPU e pode ser recarregada depois */
  descarregar(stem: string, grupo: GrupoAnim) {
    const key = CamadasBiblioteca.chave(stem, grupo);
    const a = this.atlases.get(key);
    if (a) for (const k of a.has) this.scene.anims.remove(`${key}:${k.replace(/_([a-z]+)$/, ":$1")}`);
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    this.atlases.delete(key);
    this.versao++;
  }
  /** memória de textura (bytes) dos atlas carregados */
  memoriaBytes(): number {
    let n = 0;
    for (const a of this.atlases.values()) if (a) n += a.bytes;
    return n;
  }
  quantos(): number {
    let n = 0;
    for (const a of this.atlases.values()) if (a) n++;
    return n;
  }
}

/** Uma peça do personagem: arquivo `<slot>_<stem>` (+ par de acento opcional tingido pela raridade). */
export interface CamadaSpec {
  slot: Slot;
  /** nome-base dos arquivos em assets/characters/layers (sem _loco/_combat), ex.: "couraca_ferro_warrior_m" */
  stem: string;
  /** nome-base do atlas de acento (branco) desta peça */
  acento?: string;
  /** raridade que tinge o acento (items.ts: junk..ancestral) */
  raridade?: string;
  /** força espelhar/não espelhar; padrão: assimétricas (arma, mao2, capa) não espelham */
  espelha?: boolean;
}
export interface CamadasConfig {
  lib: CamadasBiblioteca;
  /** a camada de slot "corpo" é o mestre (única com animação do Phaser) */
  camadas: CamadaSpec[];
  estado?: EstadoVisual;
}
interface CamadaViva {
  spec: CamadaSpec;
  acento: boolean;
  stem: string;
  espelha: boolean;
  spr: Phaser.GameObjects.Sprite;
  chave: string; // cache do último cálculo
  brilho?: boolean; // cópia aditiva (Lendário+)
}

export type ActionAnim = "attack" | "skill" | "dodge" | "hit" | "death";

/**
 * Como um personagem ou inimigo aparece na tela: sprite animado (se há atlas) ou o círculo provisório.
 * Escolhe a animação pelo estado (parado, andando, atacando...) e a direção pela face (com espelhamento).
 */
export class ActorView {
  readonly obj: Phaser.GameObjects.Sprite | Phaser.GameObjects.Arc;
  readonly isSprite: boolean;
  /** altura da cabeça acima dos pés (onde ficam a barra de vida e o nome) */
  readonly headY: number;
  /** escala do personagem no mundo (1 = normal; chefes maiores), independente do tamanho do quadro da arte */
  readonly escalaMundo: number;
  /** a animação de morte já terminou (círculos: sempre verdadeiro) */
  deathDone = true;

  private sprite?: Phaser.GameObjects.Sprite;
  private arc?: Phaser.GameObjects.Arc;
  private baseColor: number;
  private dir: Dir = "se";
  private curKey = "";
  private lockUntil = 0;
  private lockKind: "" | "action" | "hit" = "";
  private lastMove = -1e9;
  private wasDead = false;
  private deathEnd = 0;
  private first = true;
  private prevNow = 0;

  // camadas (personagem modular). Sem `camadas`, tudo funciona como antes (um atlas único por classe).
  private cfg?: CamadasConfig;
  private vivas: CamadaViva[] = [];
  private brilhoAditivo = false;
  private combatPedido = false;
  private faseBrilho = Math.random() * 6.28;
  private postUpdate?: () => void;
  private atlas?: ActorAtlas;

  constructor(private scene: Phaser.Scene, atlas: ActorAtlas | undefined, opts: { color: number; radius: number; mine?: boolean; scale?: number; texture?: string; camadas?: CamadasConfig }) {
    this.cfg = opts.camadas;
    const corpo = opts.camadas?.camadas.find((c) => c.slot === "corpo");
    if (opts.camadas) atlas = corpo ? opts.camadas.lib.get(corpo.stem, "loco") : undefined; // sem corpo carregado: círculo, como hoje
    this.atlas = atlas;
    this.baseColor = opts.color;
    this.escalaMundo = opts.scale ?? 1;
    if(opts.texture) {
      this.obj=scene.add.sprite(0,0,opts.texture).setOrigin(0.5,0.92);this.isSprite=false;this.headY=64;
    } else if (atlas) {
      this.sprite = scene.add.sprite(0, 0, atlas.key, atlas.firstFrame).setOrigin(PIVOT_X / FRAME, PIVOT_Y / FRAME);
      this.obj = this.sprite;
      this.isSprite = true;
      this.headY = 58 * this.escalaMundo;
      this.sprite.setScale(this.escalaMundo * (FRAME / atlas.quadro)); // quadro de 128 vira 0,5: mesmo tamanho na tela, mais detalhe
      this.show("idle");
      if (opts.camadas) this.montarCamadas();
    } else {
      this.arc = scene.add.circle(0, 0, opts.radius, opts.color).setStrokeStyle(opts.mine ? 3 : 2, opts.mine ? 0xffffff : 0x000000, opts.mine ? 0.9 : 0.5);
      this.obj = this.arc;
      this.isSprite = false;
      this.headY = 27;
    }
  }

  /** ângulo em que o personagem olha, no espaço da grade (o mesmo que o servidor usa) */
  setFace(gridAngle: number) {
    this.dir = gridAngleToDir(gridAngle);
  }

  /** marca que o corpo se moveu agora (para escolher andar em vez de parado) */
  markMoving(now: number) {
    this.lastMove = now;
  }

  /** ações pontuais: ataque, habilidade, esquiva, dano e morte */
  trigger(kind: ActionAnim, now: number) {
    if (!this.sprite) return;
    if (kind === "hit" && this.lockKind === "action" && now < this.lockUntil) return; // dano não interrompe um ataque
    if (grupoDaAnim(kind) === "combat") this.pedirCombate(); // 1ª luta vista: baixa os quadros de combate (esta ação cai no fallback)
    const key = this.show(kind);
    if (!key) return;
    this.lockUntil = now + (this.durOf(key) ?? 300);
    this.lockKind = kind === "hit" ? "hit" : "action";
  }

  /** a cada quadro: escolhe a animação base (parado, andando, aviso do golpe, morto) */
  update(now: number, o: { dead: boolean; windup?: boolean }) {
    const prevNow = this.prevNow;
    this.prevNow = now;
    if (this.arc) {
      this.arc.setFillStyle(o.windup ? 0xff6a5a : this.baseColor);
      return;
    }
    if (!this.sprite) return;
    if (this.first) {
      this.first = false;
      if (o.dead) { this.wasDead = true; this.deathDone = true; this.show("death"); return; } // já estava morto: não repete a animação
    }
    if (o.dead) {
      if (!this.wasDead) {
        this.wasDead = true;
        this.deathDone = false;
        this.pedirCombate();
        const key = this.show("death");
        this.deathEnd = now + (key ? this.durOf(key) ?? 400 : 0) + 250;
      } else if (!this.deathDone && now >= this.deathEnd) {
        this.deathDone = true;
      }
      return;
    }
    if (this.wasDead) { // renasceu
      this.wasDead = false;
      this.deathDone = false;
      this.lockUntil = 0;
      this.curKey = "";
    }
    if (now < this.lockUntil) { this.applyFlip(); return; } // ataque, esquiva ou dano em andamento
    // "andando" = o corpo se mexeu há pouco. A janela acompanha o intervalo real entre quadros,
    // senão um aparelho lento (poucos quadros por segundo) nunca pareceria estar andando.
    const frameMs = prevNow > 0 ? now - prevNow : 16;
    const moving = now - this.lastMove < Math.max(150, frameMs * 2.5);
    if (o.windup) this.pedirCombate();
    this.show(o.windup ? "windup" : moving ? "walk" : "idle");
  }

  destroy() {
    if (this.postUpdate) this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.postUpdate);
    for (const v of this.vivas) v.spr.destroy();
    this.vivas = [];
    this.obj.destroy();
  }

  /** (camadas) troca as peças em tempo real, ex.: ao equipar; instantâneo, sem recriar o corpo */
  setCamadas(camadas: CamadaSpec[], estado?: EstadoVisual) {
    if (!this.cfg || !this.sprite) return;
    this.cfg = { ...this.cfg, camadas, estado };
    this.montarCamadas();
  }
  /** (camadas) liga a cópia aditiva do acento (Lendário+); o dono liga só nos 8 atores mais próximos */
  setBrilhoAditivo(on: boolean) {
    if (on === this.brilhoAditivo) return;
    this.brilhoAditivo = on;
    for (const v of this.vivas) if (v.brilho) v.spr.setVisible(false);
  }
  /** (camadas) quantos sprites este ator usa agora (corpo + camadas + cópias aditivas) */
  get totalSprites(): number {
    return this.sprite ? 1 + this.vivas.length : 0;
  }
  get temCamadas(): boolean {
    return !!this.cfg;
  }

  // ------------------------------------------------------------ internos
  /** atlas do corpo (mestre) já carregados: [loco] ou [loco, combat] */
  private atlasesMestre(): ActorAtlas[] {
    const corpo = this.cfg?.camadas.find((c) => c.slot === "corpo");
    if (!this.cfg || !corpo) return this.atlas ? [this.atlas] : [];
    return [this.cfg.lib.get(corpo.stem, "loco"), this.cfg.lib.get(corpo.stem, "combat")].filter((a): a is ActorAtlas => !!a);
  }
  private durOf(key: string): number | undefined {
    for (const a of this.atlasesMestre()) { const d = a.durations.get(key); if (d !== undefined) return d; }
    return undefined;
  }
  private resolve(anim: string): { key: string; flip: boolean } | null {
    const lista = this.atlasesMestre();
    for (const name of animFallbacks(anim)) {
      for (const a of lista) {
        const pick = pickDirection(this.dir, (d) => a.has.has(`${name}_${d}`));
        if (pick) return { key: `${a.key}:${name}:${pick.dir}`, flip: pick.flip };
      }
    }
    return null;
  }

  // ------------------------------------------------------------ camadas
  /** baixa o grupo `combat` de todas as peças (uma vez) na primeira luta */
  private pedirCombate() {
    if (!this.cfg || this.combatPedido) return;
    this.combatPedido = true;
    for (const c of this.cfg.camadas) {
      void this.cfg.lib.ensure(c.stem, "combat");
      if (c.acento) void this.cfg.lib.ensure(c.acento, "combat");
    }
  }

  private montarCamadas() {
    if (!this.cfg || !this.sprite) return;
    const m = this.sprite;
    for (const v of this.vivas) v.spr.destroy();
    this.vivas = [];
    const visiveis = slotsVisiveis(this.cfg.camadas.map((c) => c.slot), this.cfg.estado);
    const novo = (spec: CamadaSpec, stem: string, acento: boolean, brilho = false) => {
      const spr = this.scene.add.sprite(m.x, m.y, m.texture.key, m.frame.name).setOrigin(m.originX, m.originY).setVisible(false);
      if (brilho) spr.setBlendMode(Phaser.BlendModes.ADD);
      this.vivas.push({ spec, acento, stem, espelha: spec.espelha ?? !SLOTS_ASSIMETRICOS.has(spec.slot), spr, chave: "", brilho });
      void this.cfg!.lib.ensure(stem, "loco");
    };
    for (const spec of this.cfg.camadas) {
      if (spec.slot === "corpo" || !visiveis.has(spec.slot)) continue;
      novo(spec, spec.stem, false);
      if (spec.acento) {
        novo(spec, spec.acento, true);
        if (brilhaAditivo(spec.raridade)) novo(spec, spec.acento, true, true);
      }
    }
    if (!this.postUpdate) {
      this.postUpdate = () => this.sincronizarCamadas(this.scene.time.now);
      this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.postUpdate);
    }
  }

  /** a cada quadro (depois da cena): copia posição/profundidade do corpo e o quadro da animação para cada camada */
  private sincronizarCamadas(tempo: number) {
    const m = this.sprite;
    if (!m || !this.cfg || !m.active) return;
    const lib = this.cfg.lib;
    const mestreFrame = m.frame?.name ?? "";
    const raiz = this.vivas.length ? parseFrameName(mestreFrame) : null;
    const dirChave = `${mestreFrame}|${this.dir}|${lib.versao}`;
    for (const v of this.vivas) {
      const s = v.spr;
      if (v.brilho && !this.brilhoAditivo) { s.setVisible(false); continue; }
      s.setPosition(m.x, m.y).setScale(m.scaleX, m.scaleY).setAlpha(v.brilho ? m.alpha * (0.25 + 0.45 * pulsoBrilho(tempo, this.faseBrilho)) : m.alpha);
      if (v.chave !== dirChave) {
        v.chave = dirChave;
        const loco = lib.get(v.stem, "loco"), combat = lib.get(v.stem, "combat");
        const lista = (raiz && grupoDaAnim(raiz.anim) === "combat" ? [combat, loco] : [loco, combat]).filter((a): a is ActorAtlas => !!a);
        const r = raiz && lista.length
          ? resolverQuadroCamada(mestreFrame, this.dir, lista.map((a) => (anim, dir) => a.contagem.get(`${anim}_${dir}`) ?? 0), v.espelha)
          : null;
        if (!r) { s.setData("ok", false); s.setVisible(false); continue; }
        const atlas = lista[r.atlas];
        if (s.texture.key !== atlas.key || s.frame.name !== r.frame) s.setTexture(atlas.key, r.frame);
        s.setFlipX(r.flip);
        s.setData("dir", r.dir);
        s.setData("ok", true);
      }
      if (!s.getData("ok")) { s.setVisible(false); continue; }
      s.setVisible(m.visible);
      s.setDepth(depthDaCamada(m.depth, v.spec.slot, this.dir, v.acento));
      if (v.acento) {
        const base = tintDaRaridade(v.spec.raridade);
        const k = brilhaPulso(v.spec.raridade) ? 0.35 * pulsoBrilho(tempo, this.faseBrilho) : 0;
        s.setTint(v.brilho ? base : misturarBranco(base, k));
      }
    }
  }

  private flip = false;
  private applyFlip() {
    this.sprite?.setFlipX(this.flip);
  }

  /** toca a animação (se mudou) e devolve a chave usada */
  private show(anim: string): string | null {
    if (!this.sprite || !this.atlas) return null;
    const r = this.resolve(anim);
    if (!r) return null;
    this.flip = r.flip;
    this.applyFlip();
    if (r.key !== this.curKey) {
      const prev = this.sprite.anims.currentAnim;
      const name = r.key.split(":")[1];
      const sameLoop = !!prev && this.curKey !== "" && prev.key.split(":")[1] === name && LOOP_ANIMS.has(name);
      // só a direção mudou num ciclo contínuo: mantém o ponto do ciclo (pelo progresso 0..1) para não "engasgar"
      let startFrame = 0;
      if (sameLoop) {
        const total = this.scene.anims.get(r.key)?.getTotalFrames() ?? 1;
        const prog = this.sprite.anims.getProgress();
        // animação de 1 quadro (folhas com uma pose só) dá progresso NaN: sem a guarda o Phaser quebra
        startFrame = total > 1 && Number.isFinite(prog) ? Math.max(0, Math.min(total - 1, Math.floor(prog * total))) : 0;
      }
      this.sprite.play({ key: r.key, startFrame }, true);
      this.curKey = r.key;
    }
    return r.key;
  }
}
