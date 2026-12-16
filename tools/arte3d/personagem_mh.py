"""FrixeP: personagem natural (MakeHuman/MPFB, CC0) para o paper-doll pré-renderizado.
Corpo contínuo que deforma com o esqueleto (game_engine), roupa de baixo, cabelo curto; Couraça e Espada como camadas.
Uso: blender -b -P personagem_mh.py -- --saida <pasta> [--anims idle,walk] [--dirs se,ne] [--pecas roupa,couraca,espada] [--salvar-blend]
Saída: <pasta>/<camada>/<anim>_<dir>_<NN>.png  (camadas: corpo | couraca | couraca_acento | espada | espada_acento)
"""
import bpy, sys, os, math, mathutils
from mathutils import Vector, Euler, Matrix, Quaternion

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(n, p=None): return argv[argv.index(n) + 1] if n in argv else p
SAIDA = arg("--saida", os.path.join(os.path.dirname(os.path.abspath(__file__)), "render"))
ANIMS = arg("--anims", "idle,walk").split(",")
DIRS = arg("--dirs", "se,ne").split(",")
CLASSE = arg("--classe", "warrior")   # warrior (padrão) | archer (M6)
ARQUEIRO = CLASSE == "archer"
MAGO = CLASSE == "mage"   # M6: mago (manto arcano + varinha); reaproveita a mão de arma, os golpes e as poses de conjuração do clérigo
CLERIGO = CLASSE == "cleric"   # M6: clérigo (vestes + maça); reaproveita a mão de arma e os golpes do guerreiro

bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
from bl_ext.user_default.mpfb.services import LocationService
cena = bpy.context.scene

COLECOES = {}
def colecao(nome):
    if nome not in COLECOES:
        c = bpy.data.collections.new(nome); cena.collection.children.link(c); COLECOES[nome] = c
    return COLECOES[nome]
def mover_para(o, nome):
    for c in list(o.users_collection): c.objects.unlink(o)
    colecao(nome).objects.link(o)

# ------------------------------------------------------------------ corpo (robusto, como a referência do Albion)
macro = TargetService.get_default_macro_info_dict()
macro.update({"gender": 1.0, "age": 0.45, "muscle": 0.9, "weight": 0.62, "proportions": 0.85, "height": 0.72})
if CLERIGO: macro.update({"muscle": 0.6, "weight": 0.55, "proportions": 0.82, "height": 0.73})
if MAGO: macro.update({"muscle": 0.5, "weight": 0.42, "proportions": 0.8, "height": 0.75})   # mago: esguio e alto
if ARQUEIRO: macro.update({"muscle": 0.55, "weight": 0.45, "proportions": 0.8, "height": 0.74})   # arqueiro: mais esguio
corpo = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(corpo, "game_engine")
# cabelo curto do pacote CC0
dados = LocationService.get_user_data()
CABELO_MH = "long01" if ARQUEIRO else ("bob01" if CLERIGO else ("ponytail01" if MAGO else "short02"))
cab = HumanService.add_mhclo_asset(os.path.join(dados, "hair", CABELO_MH, CABELO_MH + ".mhclo"), corpo, asset_type="Hair", subdiv_levels=0, material_type="MAKESKIN")

def mat(nome, cor, metal=0.0, rug=0.75):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rug
    return m
PELE = mat("pele", (0.60, 0.39, 0.29))
CABELO = mat("cabelo", (0.13, 0.08, 0.05), rug=0.9)
ROUPA = mat("roupa_baixo", (0.07, 0.08, 0.12), rug=0.9)   # cinza-azulado escuro: não se confunde com a sombra da pele em 128 px
# SET COMUM DO GUERREIRO: cores do desenho do usuário (27/11/2026). Aço escuro quase preto com brilho cinza, capa
# vermelho-vinho com forro mais escuro, couro marrom (cabo, sola das botas), lâmina clara. Só o ACENTO fica de fora
# (laranja das referências: o jogo pinta com a cor da raridade). Valores em linear (o desenho em sRGB).
ACO = mat("aco", (0.13, 0.13, 0.14), 0.6, 0.33)        # placas: cinza-chumbo escuro (desenho ~#3c3c3e)
ACO_CLARO = mat("aco_claro", (0.21, 0.21, 0.22), 0.6, 0.30)   # ombreiras, aros, guarda: um tom acima
ACO_ESCURO = mat("aco_escuro", (0.05, 0.05, 0.055), 0.5, 0.55)  # manoplas, pomo: quase preto
TECIDO = mat("tecido", (0.24, 0.018, 0.024), rug=0.9)      # capa: vermelho-vinho (desenho ~#842c32)
TECIDO_ESC = mat("tecido_esc", (0.075, 0.010, 0.014), rug=0.95)   # forro da capa
FENDA = mat("fenda", (0.0, 0.0, 0.0), rug=1.0)
COURO = mat("couro", (0.17, 0.075, 0.035))                 # cabo da espada, alças do escudo (desenho ~#7b4c35)
COURO_BOTA = mat("couro_bota", (0.050, 0.025, 0.014), rug=0.8)   # pé das botas: couro marrom escuro
LAMINA = mat("lamina", (0.46, 0.45, 0.44), 0.75, 0.26)     # lâmina clara (desenho ~#b5b3b2)
ACENTO = mat("acento", (0.75, 0.75, 0.75), 0.4, 0.45)

corpo.data.materials.clear(); corpo.data.materials.append(PELE)
cab.data.materials.clear(); cab.data.materials.append(CABELO)
for p in corpo.data.polygons: p.use_smooth = True
ALTURA = max((corpo.matrix_world @ v.co).z for v in corpo.data.vertices)
print("altura do corpo:", round(ALTURA, 3))

# roupa de baixo: faixa do quadril do próprio corpo, um pouco inflada (deforma junto: mantém os grupos de vértices)
roupa = corpo.copy(); roupa.data = corpo.data.copy(); roupa.name = "roupa_baixo"
cena.collection.objects.link(roupa)
lo, hi = 0.455 * ALTURA, 0.565 * ALTURA
import bmesh
bm = bmesh.new(); bm.from_mesh(roupa.data)
dl_r = bm.verts.layers.deform.active; gi_b = corpo.vertex_groups["body"].index
fora = [f for f in bm.faces if not (lo <= f.calc_center_median().z <= hi and abs(f.calc_center_median().x) < 0.19 and all(v[dl_r].get(gi_b, 0.0) > 0 for v in f.verts))]
bmesh.ops.delete(bm, geom=fora, context="FACES")
for v in bm.verts: v.co += v.normal * 0.006
bm.to_mesh(roupa.data); bm.free()
for m in list(roupa.modifiers):
    if m.type == "MASK": roupa.modifiers.remove(m)
roupa.data.materials.clear(); roupa.data.materials.append(ROUPA)
sol_mod = roupa.modifiers.new("espessura", "SOLIDIFY"); sol_mod.thickness = 0.004
mover_para(corpo, "corpo"); mover_para(roupa, "roupa")   # roupa básica = camada própria (some sob a armadura)
mover_para(cab, "cabelo")   # camada própria: o jogo esconde o cabelo quando há elmo
mover_para(rig, "corpo")
rig.hide_render = True

# ------------------------------------------------------------------ pose por rotações no MUNDO (independe do eixo de cada osso)
P = rig.pose.bones
def zerar():
    for b in P: b.rotation_mode = "QUATERNION"; b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)   # escala também: senão o erro acumula quadro a quadro e a malha "explode"
    bpy.context.view_layer.update()
def girar(osso, eixo, graus):
    """gira o osso em torno do eixo do MUNDO que passa pela cabeça dele"""
    eixo = Vector(eixo)
    if not (eixo.length > 1e-6) or not math.isfinite(graus): return   # eixo indefinido (NaN/zero): não gira (evita vértices "explodindo")
    eixo.normalize()
    pb = P[osso]; bpy.context.view_layer.update()
    m = pb.matrix.copy(); cabeca = m.to_translation()
    R = Matrix.Translation(cabeca) @ Matrix.Rotation(math.radians(graus), 4, Vector(eixo)) @ Matrix.Translation(-cabeca)
    pb.matrix = R @ m; bpy.context.view_layer.update()
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)

def base_parada():
    """braços para baixo (o modelo vem em pose A) e mãos relaxadas"""
    zerar()
    girar("upperarm_l", Y, 40); girar("upperarm_r", Y, -40 if (SEM_ARMA or ARQUEIRO) else -33)   # 40° (antes 48°): o braço passa por fora da couraça, que é ~3 cm maior que o corpo
    girar("lowerarm_l", X, -3); girar("lowerarm_r", X, -3)
    if SEM_ARMA or ARQUEIRO:   # sem arma (ou arqueiro: arco na esquerda, que gira o pulso para o cabo): mãos relaxadas
        mao_empunhadura("r", 0.45, polegar=False); mao_empunhadura("l", 0.9 if ARQUEIRO else 0.45, polegar=False); return
    endireitar_antebraco("r", 12)   # o antebraço pende quase reto (no repouso do modelo ele aponta ~50° para a frente)
    ajustar_pegada("r")   # pulso reto: só gira o antebraço no próprio eixo e deixa a mão cair de leve para o lado do mindinho
    mao_empunhadura("r", 1.0); mao_empunhadura("l", 0.45, polegar=False)
SEM_ARMA = "--sem-arma" in argv

def cabeca_mundo(n): return rig.matrix_world @ P[n].head
def cauda_mundo(n): return rig.matrix_world @ P[n].tail
DEDOS = ("index", "middle", "ring", "pinky")
def eixos_mao(lado):
    """a = através do punho (mindinho -> indicador); f = sentido dos dedos; n = normal da palma (lado do polegar/palma)"""
    a = (cabeca_mundo(f"index_01_{lado}") - cabeca_mundo(f"pinky_01_{lado}")).normalized()
    f = (cauda_mundo(f"middle_01_{lado}") - cabeca_mundo(f"middle_01_{lado}")).normalized()
    f = (f - a * f.dot(a)).normalized()
    n = a.cross(f).normalized()
    pol = cabeca_mundo(f"thumb_02_{lado}") - cabeca_mundo(f"hand_{lado}")
    if pol.dot(n) < 0: n = -n
    return a, f, n
# ---- EMPUNHADURA: o cabo fica na DIAGONAL da palma (do indicador para a base do mindinho, como numa espada de verdade),
# então a lâmina sai do punho já inclinada para baixo; quem aponta a espada é o giro do antebraço (pronação), não o pulso.
ANG_DIAGONAL = 24          # graus entre o eixo do punho e o cabo (cabo deitado na palma)
DESVIO_MAX = 14            # desvio do pulso para o lado do mindinho, natural de quem relaxa a mão (pulso nunca dobra)
DIR_ALVO = Vector((-0.30, -0.70, -0.65)).normalized()   # mão direita: para a frente, para baixo e um pouco para fora (longe das pernas)
def dir_espada(lado):
    """sentido da lâmina saindo da mão: eixo do punho (a) inclinado pela diagonal da palma para o lado dos dedos/pulso"""
    a = (cabeca_mundo(f"index_01_{lado}") - cabeca_mundo(f"pinky_01_{lado}")).normalized()
    h = (cauda_mundo(f"hand_{lado}") - cabeca_mundo(f"hand_{lado}")).normalized()   # pulso -> dedos
    h = (h - a * h.dot(a)).normalized()
    return (a * math.cos(math.radians(ANG_DIAGONAL)) + h * math.sin(math.radians(ANG_DIAGONAL))).normalized()
def endireitar_antebraco(lado, dobra):
    """deixa o antebraço na linha do braço, com o cotovelo dobrado só 'dobra' graus para a frente (braço relaxado)"""
    u = (cauda_mundo(f"upperarm_{lado}") - cabeca_mundo(f"upperarm_{lado}")).normalized()
    fa = (cauda_mundo(f"lowerarm_{lado}") - cabeca_mundo(f"lowerarm_{lado}")).normalized()
    eixo = u.cross(Vector((0, -1, 0)))
    if eixo.length < 1e-4: return
    alvo = (Matrix.Rotation(math.radians(dobra), 3, eixo.normalized()) @ u).normalized()   # u inclinado para a frente
    q = fa.rotation_difference(alvo)
    if math.degrees(q.angle) > 0.5: girar(f"lowerarm_{lado}", tuple(q.axis), math.degrees(q.angle))
PEGADA = {}
def _girar_pegada(lado, tw, dv):
    eixo_ab = (cauda_mundo(f"lowerarm_{lado}") - cabeca_mundo(f"lowerarm_{lado}")).normalized()
    girar(f"lowerarm_{lado}", tuple(eixo_ab), tw)                  # pronação/supinação: o antebraço gira no próprio eixo
    a = (cabeca_mundo(f"index_01_{lado}") - cabeca_mundo(f"pinky_01_{lado}")).normalized()
    h = (cauda_mundo(f"hand_{lado}") - cabeca_mundo(f"hand_{lado}")).normalized()
    n = a.cross(h).normalized()                                     # normal da palma: eixo do desvio lateral do pulso
    girar(f"hand_{lado}", tuple(n), dv)
def ajustar_pegada(lado):
    if lado in PEGADA: _girar_pegada(lado, *PEGADA[lado]); return
    base = {b: P[b].matrix.copy() for b in (f"lowerarm_{lado}", f"hand_{lado}")}
    def repor():
        for b in (f"lowerarm_{lado}", f"hand_{lado}"): P[b].matrix = base[b]; bpy.context.view_layer.update()
    melhor = (9e9, 0, 0)
    for tw in range(-180, 180, 6):
        for dv in range(-DESVIO_MAX, DESVIO_MAX + 1, 2):
            repor(); _girar_pegada(lado, tw, dv)
            erro = math.degrees(dir_espada(lado).angle(DIR_ALVO)) + 0.15 * abs(dv) + 0.02 * abs(tw)   # prefere pulso neutro
            if erro < melhor[0]: melhor = (erro, tw, dv)
    repor(); PEGADA[lado] = melhor[1:]; _girar_pegada(lado, *PEGADA[lado])
    print("pegada: erro", round(melhor[0], 1), "giro do antebraço", melhor[1], "desvio do pulso", melhor[2])
def mirar_pulso(lado, alvo, limite=65):
    """gira o pulso para o eixo do punho (a) apontar para 'alvo' (até 'limite' graus): a arma aponta sem sair da mão"""
    a, f, n = eixos_mao(lado)
    q = a.rotation_difference(alvo); ang = math.degrees(q.angle)
    if ang < 0.5: return
    girar(f"hand_{lado}", tuple(q.axis), min(ang, limite))
def mao_empunhadura(lado, fechamento=1.0, polegar=True):
    """pose padrão de quem segura um cabo de ~3,5 cm: dedos em volta do cabo, polegar fechando por cima do indicador"""
    a, f, n = eixos_mao(lado)
    # sentido do dobrar: o que leva a ponta do dedo médio para o lado da palma (n)
    ponta0 = cauda_mundo(f"middle_03_{lado}").dot(n)
    girar(f"middle_01_{lado}", tuple(a), 20); sg = 1 if cauda_mundo(f"middle_03_{lado}").dot(n) > ponta0 else -1
    girar(f"middle_01_{lado}", tuple(a), -20)
    for d in DEDOS:
        for seg, ang in (("01", 58), ("02", 80), ("03", 52)):
            girar(f"{d}_{seg}_{lado}", tuple(a), sg * ang * fechamento)
    if not polegar: return
    if lado in POLEGAR:  # já calculado no primeiro frame: reaplica a mesma pose do polegar (rápido e igual em todos)
        _, r1, r2, c = POLEGAR[lado]
        girar(f"thumb_01_{lado}", tuple(f), r1); girar(f"thumb_01_{lado}", tuple(n), r2)
        td = (cauda_mundo(f"thumb_02_{lado}") - cabeca_mundo(f"thumb_02_{lado}")).normalized(); eixo_c = td.cross(n).normalized()
        girar(f"thumb_02_{lado}", tuple(eixo_c), c * 0.5); girar(f"thumb_03_{lado}", tuple(eixo_c), c)
        return
    # polegar: busca a rotação que leva a ponta para cima da 2ª falange do indicador (sem "joinha")
    alvo = cabeca_mundo(f"index_02_{lado}") + n * 0.012 + f * 0.01
    melhor = (1e9, 0, 0, 0)
    base = {b: P[b].matrix.copy() for b in (f"thumb_01_{lado}", f"thumb_02_{lado}", f"thumb_03_{lado}")}
    def repor():
        for b, m in base.items(): P[b].matrix = m; bpy.context.view_layer.update()
    for r1 in range(-70, 71, 14):
        for r2 in range(-50, 51, 10):
            for c in (20, 45, 70):
                repor()
                girar(f"thumb_01_{lado}", tuple(f), r1); girar(f"thumb_01_{lado}", tuple(n), r2)
                td = (cauda_mundo(f"thumb_02_{lado}") - cabeca_mundo(f"thumb_02_{lado}")).normalized()
                eixo_c = td.cross(n).normalized()
                girar(f"thumb_02_{lado}", tuple(eixo_c), c * 0.5); girar(f"thumb_03_{lado}", tuple(eixo_c), c)
                dist = (cauda_mundo(f"thumb_03_{lado}") - alvo).length
                if dist < melhor[0]: melhor = (dist, r1, r2, c)
    repor()
    _, r1, r2, c = melhor
    girar(f"thumb_01_{lado}", tuple(f), r1); girar(f"thumb_01_{lado}", tuple(n), r2)
    td = (cauda_mundo(f"thumb_02_{lado}") - cabeca_mundo(f"thumb_02_{lado}")).normalized(); eixo_c = td.cross(n).normalized()
    girar(f"thumb_02_{lado}", tuple(eixo_c), c * 0.5); girar(f"thumb_03_{lado}", tuple(eixo_c), c)
    POLEGAR[lado] = melhor
POLEGAR = {}
def encaixe_mao(lado):
    """ponto de encaixe da arma: centro do punho fechado, eixo Z = através do punho (lado do polegar)"""
    a, f, n = eixos_mao(lado)
    f1 = sum((cabeca_mundo(f"{d}_01_{lado}") for d in DEDOS), Vector()) / 4
    f2 = sum((cauda_mundo(f"{d}_02_{lado}") for d in DEDOS), Vector()) / 4
    c = (f1 + f2) / 2
    m = Matrix((f, n, a)).transposed().to_4x4(); m.translation = c   # X = dedos, Y = palma, Z = cabo
    return m

def _pose(fase=None, respira=0.0, sobe=0.0, peso=0.0, golpe=None):
    """fase (0..1) = ciclo da caminhada (0 = contato do pé direito à frente); sem fase = parado (respiração e peso)"""
    base_parada()
    if golpe is not None: pose_golpe(golpe); return
    if fase is None:   # PARADO: respiração. Quadril, pernas e pés NÃO se mexem (nada desliza); só o peito abre e os ombros sobem
        girar("spine_02", X, -2)                                  # postura
        girar("spine_03", X, -2.5 * respira)                      # peito sobe/abre ao inspirar
        girar("clavicle_l", Y, -5 * respira); girar("clavicle_r", Y, 5 * respira)   # ombros sobem (~1 px no sprite)
        girar("head", X, 2.5 * respira)                           # a cabeça continua nivelada
        return
    # CAMINHADA simétrica (referência: trote do Albion): os dois lados fazem exatamente o mesmo, meio ciclo defasados
    c, s2 = math.cos(2 * math.pi * fase), math.sin(2 * math.pi * fase)
    cD, cE = c, -c                                     # perna direita à frente em fase 0, esquerda em 0,5
    def joelho(f):   # flexão: um pouco no apoio (amortece) e bastante quando a perna passa à frente
        a = math.sin(2 * math.pi * f)
        return 6 + 12 * max(0.0, a) + 50 * max(0.0, -a) ** 1.3
    PASSO = 0.75 if MAGO else 1.0                      # roupão comprido: passos um pouco mais curtos
    jD, jE = joelho(fase) * PASSO, joelho(fase + 0.5) * PASSO
    mover_pelvis(0, 0, 0.014 * (1 - math.cos(4 * math.pi * fase)))   # sobe no meio do apoio, desce no contato
    girar("pelvis", Z, 5 * c)                           # quadril gira: o lado da perna da frente avança
    girar("spine_02", Z, -4 * c); girar("spine_03", Z, -4 * c)   # ombros giram contra o quadril
    girar("spine_02", X, 4)                             # tronco levemente à frente (positivo = à frente)
    girar("head", Z, 3 * c); girar("head", X, -3)       # a cabeça compensa e continua olhando à frente
    girar("thigh_r", X, -26 * cD * PASSO); girar("thigh_l", X, -26 * cE * PASSO)
    girar("calf_r", X, jD); girar("calf_l", X, jE)
    # pé: calcanhar no contato, ponta no impulso (rola do calcanhar para a ponta)
    girar("foot_r", X, 26 * cD * 0.5 * PASSO - jD * 0.35 + 10 * PASSO * max(0.0, math.sin(2 * math.pi * (fase - 0.35))) ** 2)
    girar("foot_l", X, 26 * cE * 0.5 * PASSO - jE * 0.35 + 10 * PASSO * max(0.0, math.sin(2 * math.pi * (fase + 0.15))) ** 2)
    # braços soltos, em oposição às pernas, IGUAIS dos dois lados: o ombro leva o braço e o antebraço vem atrasado
    # (cotovelo dobra mais quando o braço vai à frente e abre quando vai para trás, como um pêndulo)
    for lado, cb, fb in (("l", cD, fase), ("r", cE, fase + 0.5)):
        atraso = math.cos(2 * math.pi * (fb - 0.08))    # o antebraço segue o braço com um pequeno atraso
        sx = 1 if lado == "l" else -1
        armado = lado == "r" and not SEM_ARMA and not ARQUEIRO            # o braço da espada (peso na mão) balança menos e o pulso fica firme
        k = 0.45 if armado else 1.0
        girar(f"clavicle_{lado}", Z, -4 * cb * sx * k)  # o ombro acompanha: vai à frente e volta para trás com o braço
        girar(f"upperarm_{lado}", X, -k * (18 * cb if cb > 0 else 34 * cb))   # para trás vai MAIS longe que para a frente
        if armado:
            girar(f"lowerarm_{lado}", X, -(8 + 4 * (0.5 + 0.5 * atraso)))   # cotovelo quase parado: a lâmina mantém o ângulo
        else:
            girar(f"lowerarm_{lado}", X, -(6 + 34 * (0.5 + 0.5 * atraso) ** 1.6))   # atrás: braço quase reto; à frente: dobra
            girar(f"hand_{lado}", X, 6 * atraso)        # o pulso acompanha, solto

# ---- ATAQUE BÁSICO (espada de uma mão): corte diagonal de cima/direita para baixo/esquerda. Pés fixos no chão; o tronco
# gira (prepara para a direita, corta para a esquerda). Braço por DIREÇÕES no mundo (braço, antebraço, lâmina) em
# quadros-chave; a lâmina é apontada pelo giro do antebraço + desvio pequeno do pulso (o pulso nunca dobra).
# personagem olha para -Y; direita = -X. Torção (graus, + = ombro direito vai à frente); inclinação (+ = à frente).
# AUTO ATAQUE = 3 golpes simples em sequência (referência do usuário: autoAtack.gif do Albion), 5 quadros cada:
#   attack1: corte horizontal da direita para a esquerda | attack2: golpe vertical de cima para baixo |
#   attack3: golpe baixo para a frente (estocada). O escudo abre para o lado esquerdo durante o golpe.
GOLPE_CHAVES = {
    "h_prep": dict(braco=(-0.85, 0.30, -0.10), antebraco=(-0.55, 0.55, 0.25), lamina=(-0.20, 0.85, -0.20), torcao=-26, inclina=-2, escudo=0.4),
    "h_imp":  dict(braco=(-0.20, -0.95, -0.20), antebraco=(0.30, -0.95, -0.05), lamina=(0.85, -0.45, -0.10), torcao=20, inclina=8, escudo=0.9),
    "h_seg":  dict(braco=(0.35, -0.85, -0.30), antebraco=(0.75, -0.50, -0.30), lamina=(0.75, 0.60, -0.20), torcao=32, inclina=10, escudo=0.8),
    "v_prep": dict(braco=(-0.35, 0.05, 0.93), antebraco=(-0.10, 0.15, 0.98), lamina=(0.25, 0.65, 0.72), torcao=-10, inclina=-6, escudo=0.7),
    "v_imp":  dict(braco=(-0.20, -0.85, -0.45), antebraco=(-0.05, -0.85, -0.52), lamina=(0.35, -0.45, -0.82), torcao=12, inclina=14, escudo=0.9),
    "v_seg":  dict(braco=(-0.15, -0.50, -0.85), antebraco=(0.05, -0.60, -0.80), lamina=(0.40, -0.10, -0.90), torcao=14, inclina=16, escudo=0.8),
    "e_prep": dict(braco=(-0.35, 0.45, -0.82), antebraco=(-0.20, 0.00, -0.98), lamina=(0.00, -0.85, -0.50), torcao=-18, inclina=0, escudo=0.5),
    "e_imp":  dict(braco=(-0.15, -0.90, -0.40), antebraco=(0.00, -0.90, -0.43), lamina=(0.60, -0.60, -0.52), torcao=18, inclina=16, escudo=0.9),
}
# HABILIDADES (packages/shared: Esquiva, Q Investida, W Correntes, E Escudo de Aço, R Queda do Colosso).
# Chaves extras: ebraco/eantebraco = braço do escudo por direção; agacha (0..1) dobra os joelhos sem tirar os pés do
# chão; passo (-1..1) abre as pernas como numa corrida (o jogo desloca o boneco na esquiva e na investida).
GOLPE_CHAVES.update({
    # ESQUIVA: dash baixo e rápido, escudo à frente, espada para trás
    "d1": dict(braco=(-0.35, 0.35, -0.87), antebraco=(-0.25, 0.05, -0.97), lamina=(-0.10, 0.85, -0.50), ebraco=(0.35, -0.45, -0.82), eantebraco=(0.10, -0.95, -0.30), torcao=-8, inclina=18, agacha=0.5, passo=0.5),
    "d2": dict(braco=(-0.35, 0.40, -0.85), antebraco=(-0.25, 0.10, -0.96), lamina=(-0.10, 0.85, -0.50), ebraco=(0.35, -0.45, -0.82), eantebraco=(0.10, -0.95, -0.30), torcao=-8, inclina=25, agacha=0.6, passo=-0.5),
    # Q INVESTIDA: carga de escudo (ombro esquerdo à frente), corrida e impacto com o escudo
    "q1": dict(braco=(-0.30, 0.40, -0.86), antebraco=(-0.20, 0.10, -0.97), lamina=(-0.05, 0.75, -0.65), ebraco=(0.30, -0.60, -0.74), eantebraco=(-0.05, -0.95, 0.30), torcao=-15, inclina=10, agacha=0.4),
    "q2": dict(braco=(-0.30, 0.40, -0.86), antebraco=(-0.20, 0.10, -0.97), lamina=(-0.05, 0.75, -0.65), ebraco=(0.30, -0.60, -0.74), eantebraco=(-0.05, -0.95, 0.30), torcao=-20, inclina=22, agacha=0.3, passo=0.7),
    "q3": dict(braco=(-0.30, 0.40, -0.86), antebraco=(-0.20, 0.10, -0.97), lamina=(-0.05, 0.75, -0.65), ebraco=(0.30, -0.60, -0.74), eantebraco=(-0.05, -0.95, 0.30), torcao=-20, inclina=22, agacha=0.3, passo=-0.7),
    "q4": dict(braco=(-0.30, 0.45, -0.84), antebraco=(-0.20, 0.15, -0.97), lamina=(-0.05, 0.75, -0.65), ebraco=(0.15, -0.90, -0.40), eantebraco=(-0.15, -0.98, 0.10), torcao=-28, inclina=25, agacha=0.4, passo=0.4),
    # W CORRENTES: arma a espada e aponta para a área-alvo à frente (lança as correntes)
    "w1": dict(braco=(-0.60, 0.45, 0.66), antebraco=(-0.20, 0.30, 0.93), lamina=(0.15, 0.75, 0.65), ebraco=(0.45, -0.35, -0.82), torcao=-20, inclina=-4),
    "w2": dict(braco=(-0.15, -0.95, 0.25), antebraco=(0.05, -0.98, 0.20), lamina=(0.55, -0.70, -0.45), ebraco=(0.50, 0.40, -0.77), torcao=18, inclina=10, agacha=0.2),
    # E ESCUDO DE AÇO: ergue o escudo, bate a espada nele (provoca) e fica em guarda
    "e1": dict(braco=(-0.55, 0.10, 0.83), antebraco=(0.20, 0.00, 0.98), lamina=(0.70, -0.35, 0.62), ebraco=(0.35, -0.75, -0.55), eantebraco=(-0.20, -0.60, 0.77), torcao=-10, inclina=0, agacha=0.2),
    "e2": dict(braco=(-0.25, -0.60, -0.75), antebraco=(0.45, -0.85, -0.20), lamina=(0.75, -0.30, 0.58), ebraco=(0.35, -0.75, -0.55), eantebraco=(-0.20, -0.60, 0.77), torcao=10, inclina=4, agacha=0.2),
    "e3": dict(braco=(-0.40, 0.15, -0.90), antebraco=(-0.15, -0.60, -0.78), lamina=(0.15, -0.95, 0.25), ebraco=(0.35, -0.75, -0.55), eantebraco=(-0.20, -0.60, 0.77), torcao=-6, inclina=6, agacha=0.3),
    # R QUEDA DO COLOSSO: ergue a espada ao céu (invoca) e crava o golpe no chão
    "r1": dict(braco=(-0.25, 0.05, 0.97), antebraco=(-0.05, 0.10, 0.99), lamina=(0.55, 0.35, 0.76), ebraco=(0.60, 0.05, 0.80), eantebraco=(0.30, 0.00, 0.95), torcao=0, inclina=-10),
    "r2": dict(braco=(-0.20, 0.10, 0.97), antebraco=(-0.05, 0.15, 0.99), lamina=(0.55, 0.40, 0.73), ebraco=(0.55, 0.10, 0.83), eantebraco=(0.30, 0.05, 0.95), torcao=0, inclina=-14),
    "r3": dict(braco=(-0.25, -0.75, -0.60), antebraco=(0.05, -0.60, -0.80), lamina=(0.65, -0.35, -0.68), ebraco=(0.55, -0.30, -0.78), eantebraco=(0.35, -0.75, -0.55), torcao=8, inclina=25, agacha=0.7),
})
# DANO e MORTE (M5): recuo ao levar o golpe; queda para trás (tomba = giro do corpo todo em torno do quadril, graus; afunda = desce o quadril, m)
GOLPE_CHAVES.update({
    "t1": dict(inclina=-24, torcao=-18, agacha=0.28, escudo=0.5, afunda=0.02),
    "t2": dict(inclina=-12, torcao=-8, agacha=0.14, escudo=0.2),
    "m1": dict(braco=(-0.35, 0.30, -0.88), antebraco=(-0.20, 0.10, -0.97), lamina=(-0.05, 0.60, -0.78), inclina=-14, torcao=-12, agacha=0.30, escudo=0.4),
    "m2": dict(braco=(-0.45, 0.20, -0.87), antebraco=(-0.30, 0.15, -0.94), lamina=(-0.20, 0.50, -0.84), inclina=-6, torcao=-16, agacha=0.65, escudo=0.6, tomba=-20, afunda=0.10),
    "m3": dict(braco=(-0.60, 0.00, -0.80), antebraco=(-0.50, 0.10, -0.86), lamina=(-0.40, 0.30, -0.86), inclina=0, torcao=-14, agacha=0.80, escudo=0.8, tomba=-55, afunda=0.30),
    "m4": dict(braco=(-0.80, 0.00, -0.60), antebraco=(-0.70, 0.10, -0.70), lamina=(-0.60, 0.20, -0.77), inclina=0, torcao=-8, agacha=0.30, escudo=1.0, tomba=-85, afunda=0.55),
})
# quadros de cada golpe: (chave A, chave B, mistura); "base" = guarda parada
GOLPES = {
    "attack1": [("base", "h_prep", 0.6), ("h_prep", "h_prep", 0.0), ("h_imp", "h_imp", 0.0), ("h_seg", "h_seg", 0.0), ("h_seg", "base", 0.6)],
    "attack2": [("base", "v_prep", 0.6), ("v_prep", "v_prep", 0.0), ("v_imp", "v_imp", 0.0), ("v_seg", "v_seg", 0.0), ("v_seg", "base", 0.6)],
    "attack3": [("base", "e_prep", 0.6), ("e_prep", "e_prep", 0.0), ("e_imp", "e_imp", 0.0), ("e_imp", "base", 0.3), ("e_imp", "base", 0.7)],
    "dodge":   [("base", "d1", 0.5), ("d1", "d1", 0.0), ("d2", "d2", 0.0), ("d2", "base", 0.4), ("d2", "base", 0.8)],
    "skill1":  [("base", "q1", 0.6), ("q1", "q1", 0.0), ("q2", "q2", 0.0), ("q3", "q3", 0.0), ("q4", "q4", 0.0), ("q4", "base", 0.6)],
    "skill2":  [("base", "w1", 0.6), ("w1", "w1", 0.0), ("w2", "w2", 0.0), ("w2", "w2", 0.0), ("w2", "base", 0.5), ("w2", "base", 0.85)],
    "skill3":  [("base", "e1", 0.6), ("e1", "e1", 0.0), ("e2", "e2", 0.0), ("e1", "e1", 0.0), ("e2", "e2", 0.0), ("e3", "e3", 0.0)],
    "hit":     [("base", "t1", 0.0), ("t1", "t2", 0.6)],
    "death":   [("base", "m1", 0.0), ("m1", "m2", 0.0), ("m2", "m3", 0.0), ("m3", "m4", 0.0), ("m4", "m4", 0.0)],
    "ultimate": [("base", "r1", 0.5), ("r1", "r1", 0.0), ("r2", "r2", 0.0), ("r2", "r3", 0.5), ("r3", "r3", 0.0), ("r3", "r3", 0.0), ("r3", "base", 0.5)],
}
# ---- ARQUEIRO (M6): braço esquerdo (+X) segura o arco e aponta para o alvo (-Y); o direito (-X) puxa a corda até o queixo.
# 'puxa' (0..1) leva o ponto de encaixe da corda até a mão direita; 'seta' mostra a flecha encaixada.
ESTADO_ARCO = dict(puxa=0.0, seta=False)
if ARQUEIRO:
    GOLPE_CHAVES.update({
        "a_pega":  dict(ebraco=(0.28, -0.90, -0.40), eantebraco=(0.15, -0.98, -0.45), braco=(-0.55, -0.35, -0.10), antebraco=(0.45, -0.80, 0.10), torcao=-22, inclina=2, puxa=0.15, seta=1),
        "a_puxa":  dict(ebraco=(0.20, -0.96, -0.32), eantebraco=(0.10, -0.99, -0.34), braco=(-0.96, 0.20, 0.12), antebraco=(0.80, -0.28, 0.52), torcao=-36, inclina=2, puxa=1.0, seta=1),
        "a_solta": dict(ebraco=(0.24, -0.95, -0.55), eantebraco=(0.12, -0.99, -0.55), braco=(-0.95, 0.25, 0.00), antebraco=(0.45, 0.80, 0.10), torcao=-34, inclina=2, puxa=0.0, seta=0),
        "s_prep":  dict(agacha=0.3, ebraco=(0.25, -0.80, -0.20), eantebraco=(0.15, -0.90, -0.30), braco=(-0.70, -0.20, 0.30), antebraco=(0.70, -0.60, 0.20), torcao=-28, inclina=-4, puxa=0.5, seta=1),
        "s_puxa":  dict(agacha=0.45, ebraco=(0.20, -0.88, -0.30), eantebraco=(0.10, -0.95, -0.40), braco=(-0.96, 0.18, 0.15), antebraco=(0.80, -0.25, 0.52), torcao=-40, inclina=-2, puxa=1.0, seta=1),
        "s_solta": dict(agacha=0.40, afunda=0.02, ebraco=(0.22, -0.80, -0.30), eantebraco=(0.12, -0.90, -0.40), braco=(-0.92, 0.30, 0.05), antebraco=(0.45, 0.80, 0.15), torcao=-35, inclina=0, puxa=0.0, seta=0),
    })
    GOLPES["attack1"] = [("base", "a_pega", 0.7), ("a_pega", "a_puxa", 0.9), ("a_puxa", "a_puxa", 0.0), ("a_solta", "a_solta", 0.0), ("a_solta", "base", 0.6)]
    GOLPES["skill1"] = [("base", "s_prep", 0.7), ("s_prep", "s_puxa", 0.5), ("s_puxa", "s_puxa", 0.0), ("s_puxa", "s_puxa", 0.0), ("s_solta", "s_solta", 0.0), ("s_solta", "base", 0.7)]
# ---- CLÉRIGO/MAGO (M6): ataque = corte horizontal do guerreiro; skill = conjuração/cura (braços abertos, antebraços erguidos, sem sair do quadro)
if CLERIGO or MAGO:
    GOLPE_CHAVES.update({
        "c1": dict(braco=(-0.92, -0.05, -0.15), antebraco=(-0.85, -0.10, 0.15), lamina=(-0.70, -0.20, 0.30), ebraco=(0.92, -0.05, -0.15), eantebraco=(0.85, -0.10, 0.15), torcao=0, inclina=-3, agacha=0.1),
        "c2": dict(braco=(-0.90, -0.05, 0.00), antebraco=(-0.88, -0.08, 0.14), lamina=(-0.75, -0.25, 0.05), ebraco=(0.90, -0.05, 0.00), eantebraco=(0.88, -0.08, 0.14), torcao=0, inclina=-6, agacha=0.0),
    })
    GOLPES["skill1"] = [("base", "c1", 0.6), ("c1", "c1", 0.0), ("c2", "c2", 0.0), ("c2", "c2", 0.0), ("c1", "c1", 0.0), ("c1", "base", 0.6)]
if MAGO:   # conjuração: braços abertos e baixos (antebraços quase na horizontal), para não passar do topo do quadro nas vistas de costas
    GOLPE_CHAVES.update({
        "c1": dict(braco=(-0.92, -0.05, -0.55), antebraco=(-0.85, -0.10, -0.30), lamina=(-0.70, -0.20, 0.20), ebraco=(0.92, -0.05, -0.55), eantebraco=(0.85, -0.10, -0.30), torcao=0, inclina=-3, agacha=0.1),
        "c2": dict(braco=(-0.90, -0.05, -0.50), antebraco=(-0.88, -0.08, -0.25), lamina=(-0.75, -0.25, 0.00), ebraco=(0.90, -0.05, -0.50), eantebraco=(0.88, -0.08, -0.25), torcao=0, inclina=-6, agacha=0.0),
    })
def direcao(osso): return (cauda_mundo(osso) - cabeca_mundo(osso)).normalized()
def apontar(osso, alvo):
    atual, alvo = direcao(osso), Vector(alvo).normalized()
    if atual.dot(alvo) < -0.999:   # quase oposto: o eixo da diferença fica indefinido; gira 90° por um eixo perpendicular antes
        perp = atual.cross(Vector((1, 0, 0)) if abs(atual.x) < 0.9 else Vector((0, 1, 0))).normalized()
        girar(osso, tuple(perp), 90); atual = direcao(osso)
    q = atual.rotation_difference(alvo)
    if math.degrees(q.angle) > 0.3: girar(osso, tuple(q.axis), math.degrees(q.angle))
def mirar_lamina(lado, alvo, desvio_max=30):   # no golpe o pulso desvia mais para o lado do mindinho (natural ao cortar)
    """gira o antebraço no próprio eixo e desvia o pulso de leve (<= desvio_max) para a lâmina apontar para 'alvo'"""
    alvo = Vector(alvo).normalized()
    base = {b: P[b].matrix.copy() for b in (f"lowerarm_{lado}", f"hand_{lado}")}
    def repor():
        for b in (f"lowerarm_{lado}", f"hand_{lado}"): P[b].matrix = base[b]; bpy.context.view_layer.update()
    melhor = (9e9, 0, 0)
    for tw in range(-180, 180, 10):
        for dv in range(-desvio_max, desvio_max + 1, 6):
            repor(); _girar_pegada(lado, tw, dv)
            e = math.degrees(dir_espada(lado).angle(alvo)) + 0.1 * abs(dv)
            if e < melhor[0]: melhor = (e, tw, dv)
    _, tw, dv = melhor
    for t2 in range(tw - 8, tw + 9, 2):   # refina
        for d2 in range(max(-desvio_max, dv - 5), min(desvio_max, dv + 5) + 1):
            repor(); _girar_pegada(lado, t2, d2)
            e = math.degrees(dir_espada(lado).angle(alvo)) + 0.1 * abs(d2)
            if e < melhor[0]: melhor = (e, t2, d2)
    repor(); _girar_pegada(lado, melhor[1], melhor[2]); return melhor[0]
def chave_golpe(nome):
    if nome != "base": return GOLPE_CHAVES[nome]
    return dict(braco=tuple(BASE_GOLPE["braco"]), antebraco=tuple(BASE_GOLPE["antebraco"]), lamina=tuple(BASE_GOLPE["lamina"]),
                ebraco=tuple(BASE_GOLPE["ebraco"]), eantebraco=tuple(BASE_GOLPE["eantebraco"]), torcao=0, inclina=0, escudo=0.0, agacha=0.0, passo=0.0, tomba=0.0, afunda=0.0, puxa=0.0, seta=0.0)
BASE_GOLPE = {}
GOLPES_ESCUDO = {"c1", "c2", "d1", "d2", "q1", "q2", "q3", "q4", "w1", "w2", "e1", "e2", "e3", "r1", "r2", "r3"}
def pose_golpe(i):
    base_parada()
    if not BASE_GOLPE:   # direções da guarda parada (ponto de partida e de volta do golpe)
        BASE_GOLPE.update(braco=direcao("upperarm_r"), antebraco=direcao("lowerarm_r"), lamina=dir_espada("r"),
                          ebraco=direcao("upperarm_l"), eantebraco=direcao("lowerarm_l"))
    nome_golpe, i = i
    ka, kb, t = GOLPES[nome_golpe][i]
    A, B = dict(chave_golpe("base")), dict(chave_golpe("base"))
    A.update(chave_golpe(ka)); B.update(chave_golpe(kb))   # o que a chave não define fica como na guarda
    t = t * t * (3 - 2 * t)   # suaviza
    mix = lambda k: Vector(A[k]).normalized().slerp(Vector(B[k]).normalized(), t) if A[k] != B[k] else Vector(A[k]).normalized()
    num = lambda k: A[k] + (B[k] - A[k]) * t
    tor, inc = num("torcao"), num("inclina")
    # tronco: torção dividida entre as 3 vértebras (quadril e pernas ficam parados: os pés não deslizam)
    for o in ("spine_01", "spine_02", "spine_03"): girar(o, Z, tor / 3)   # Z+ leva o ombro direito (-X) para a frente (-Y)
    girar("spine_02", X, -2 + inc * 0.6); girar("spine_03", X, inc * 0.4)
    girar("head", Z, -tor * 0.8); girar("head", X, -inc * 0.7)   # a cabeça continua olhando o alvo, à frente
    # pernas: base de combate (joelhos levemente dobrados) + agachar (pés ficam no chão) + passada
    ag, pa = num("agacha"), num("passo")
    if MAGO and nome_golpe == "death": ag, pa = 0.15 * ag, 0.0   # roupão comprido: cai de pernas quase retas, sem furar o pano
    for l, sp in (("l", -1), ("r", 1)):
        coxa = -6 - 32 * ag - 26 * pa * sp
        joelho = 10 + 64 * ag + 30 * abs(pa) * (1 if pa * sp < 0 else 0.3)
        girar(f"thigh_{l}", X, coxa); girar(f"calf_{l}", X, joelho); girar(f"foot_{l}", X, -(coxa + joelho) * 0.9 - 4)
    mover_pelvis(0, 0, -0.012 - 0.13 * ag - 0.03 * abs(pa) - num("afunda"))
    if num("tomba"): girar("pelvis", X, num("tomba"))
    # braço da espada
    apontar("upperarm_r", mix("braco")); apontar("lowerarm_r", mix("antebraco"))
    if ARQUEIRO:   # arqueiro: os dois braços por direção (esquerdo segura o arco, direito puxa a corda); sem lâmina
        apontar("upperarm_l", mix("ebraco")); apontar("lowerarm_l", mix("eantebraco")); ESTADO_ARCO.update(puxa=num("puxa"), seta=num("seta") > 0.5)
        print("golpe", nome_golpe, "quadro", i); return
    erro = mirar_lamina("r", mix("lamina"))
    # braço do escudo: traz o escudo um pouco à frente durante o golpe (guarda)
    if ka in GOLPES_ESCUDO or kb in GOLPES_ESCUDO:   # braço do escudo por direção (habilidades)
        apontar("upperarm_l", mix("ebraco")); apontar("lowerarm_l", mix("eantebraco"))
    else:
        e = num("escudo"); girar("upperarm_l", Y, -35 * e); girar("upperarm_l", X, -15 * e); girar("lowerarm_l", X, -25 * e)   # abre o escudo para o lado
    print("golpe", nome_golpe, "quadro", i, "erro da lâmina", round(erro, 1))

def mover_pelvis(dx, dy, dz):
    pm = P["pelvis"].matrix.copy(); pm.translation += Vector((dx, dy, dz)); P["pelvis"].matrix = pm; bpy.context.view_layer.update()

N_WALK, N_IDLE = 8, 6
WALK = [dict(fase=i / N_WALK) for i in range(N_WALK)]
IDLE = [dict(respira=0.5 * (1 - math.cos(2 * math.pi * i / N_IDLE))) for i in range(N_IDLE)]   # 0 (expira) .. 1 (inspira) .. 0
POSES = {"walk": WALK, "idle": IDLE, **{g: [dict(golpe=(g, i)) for i in range(len(q))] for g, q in GOLPES.items()}}
# M6 (clérigo e mago): nada sai do quadro de 128 px. A pose vale para as 4 direções; se a mão ou a ponta da arma passar da margem em alguma, gira o braço/pulso para dentro.
def no_quadro(p, margem):
    d = p - Vector((0, 0, 0.5 * ALTURA + 0.05)); e = math.radians(45); k = 512 / 2.4
    for az in (-45, -135, 45, 135):
        a = math.radians(az)
        x = 256 + d.dot(Vector((math.cos(a), math.sin(a), 0))) * k
        y = 256 - d.dot(Vector((-math.sin(a) * math.sin(e), math.cos(a) * math.sin(e), math.cos(e)))) * k
        if not (27 + margem <= x <= 512 - margem and 25 + margem <= y <= 512 - margem): return False
    return True
def recolher(osso, ponta, margem, baixo=False):
    bpy.context.view_layer.update()
    if no_quadro(ponta(), margem): return
    eixo = cabeca_mundo(osso); M = rig.matrix_world @ P[osso].matrix
    alvo = Vector((0, 0, -1)) if baixo else Vector((0, 0, 0.55 * ALTURA)) - eixo   # baixo: a varinha é fina e sumiria atrás do corpo
    q = (ponta() - eixo).rotation_difference(alvo)
    for i in range(1, 21):
        R = Matrix.Translation(eixo) @ Quaternion().slerp(q, i / 20).to_matrix().to_4x4() @ Matrix.Translation(-eixo)
        P[osso].matrix = rig.matrix_world.inverted() @ R @ M; bpy.context.view_layer.update()
        if no_quadro(ponta(), margem): return
def caber():
    for s_ in ("r", "l"): recolher(f"upperarm_{s_}", lambda s_=s_: cauda_mundo(f"hand_{s_}"), 20)
    o = bpy.data.objects.get("m_cabeca") or bpy.data.objects.get("v_orbe")   # maça (clérigo) ou varinha (mago)
    if o: recolher("hand_r", lambda: sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector()) / 8, 26, baixo=MAGO)
def pose(**kw):
    ESTADO_ARCO.update(puxa=0.0, seta=False)
    _pose(**kw)
    if ARQUEIRO and "atualizar_arco" in globals(): atualizar_arco()
    if CLERIGO or MAGO: caber()
    if (CLERIGO or MAGO) and "atualizar_roupao" in globals(): atualizar_roupao()

# ------------------------------------------------------------------ equipamento criado na pose parada e preso aos ossos
pose()
def mundo_osso(n): return rig.matrix_world @ P[n].matrix
def peca(nome, prim, loc, esc, material, osso, rot=(0, 0, 0), bevel=0.01, colecao_nome="couraca", **kw):
    getattr(bpy.ops.mesh, prim)(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.name = nome; o.scale = esc; bpy.ops.object.transform_apply(scale=True)
    for p in o.data.polygons: p.use_smooth = True
    if bevel: m = o.modifiers.new("bevel", "BEVEL"); m.width = bevel; m.segments = 2
    o.data.materials.append(material)
    mw = o.matrix_world.copy(); o.parent = rig; o.parent_type = "BONE"; o.parent_bone = osso
    bpy.context.view_layer.update(); o.matrix_world = mw
    mover_para(o, colecao_nome); return o

# ------------------------------------------------------------------ EQUIPAMENTOS COMUNS (referências do usuário, 27/11/2026)
# Cada peça numa coleção (= camada). O laranja das referências é o ACENTO (a parte que recebe a cor da raridade).
GRUPOS = {g.index: g.name for g in corpo.vertex_groups}
OSSOS_VALIDOS = {b.name for b in rig.data.bones}
def casca(nome, ossos, z_min, z_max, infla, material, espessura=0.012, facetado=0.0, colecao_nome="couraca", juntar=False, filtro=None):
    """copia do próprio corpo as faces movidas por 'ossos' entre z_min e z_max (fração da altura), infla e dá espessura"""
    o = corpo.copy(); o.data = corpo.data.copy(); o.name = nome; cena.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    dl = bm.verts.layers.deform.active
    gi_body = corpo.vertex_groups["body"].index if "body" in corpo.vertex_groups else None
    def ok_v(v):
        z = (corpo.matrix_world @ v.co).z
        if not (z_min * ALTURA <= z <= z_max * ALTURA): return False
        if gi_body is not None and v[dl].get(gi_body, 0.0) <= 0.0: return False   # malha auxiliar do MakeHuman: fora
        melhor, peso = None, 0.0
        for gi, w in v[dl].items():
            n = GRUPOS.get(gi, "")
            if n in OSSOS_VALIDOS and w > peso: melhor, peso = n, w
        return melhor in ossos
    # juntar: a face entra se QUALQUER vértice for da peça (as peças vizinhas se sobrepõem em vez de deixar
    # um buraco nas faces da divisa, como atrás dos ombros entre o peitoral e os braços)
    teste = any if juntar else all
    fora = [f for f in bm.faces if not teste(ok_v(v) for v in f.verts) or (filtro and not filtro(f))]
    bmesh.ops.delete(bm, geom=fora, context="FACES")
    for v in bm.verts: v.co += v.normal * infla
    bm.to_mesh(o.data); bm.free()
    for m in list(o.modifiers):
        if m.type == "MASK": o.modifiers.remove(m)
    o.data.materials.clear(); o.data.materials.append(material)
    if facetado:
        d = o.modifiers.new("placas", "DECIMATE"); d.ratio = facetado
        for p in o.data.polygons: p.use_smooth = False
    sl = o.modifiers.new("espessura", "SOLIDIFY"); sl.thickness = espessura; sl.offset = 1
    mover_para(o, colecao_nome); return o

def pontos(ossos, z_min=0.0, z_max=1.0):
    """vértices do corpo (no mundo, em repouso) movidos pelos ossos dados"""
    out = []
    for v in corpo.data.vertices:
        z = (corpo.matrix_world @ v.co).z
        if not (z_min * ALTURA <= z <= z_max * ALTURA): continue
        melhor, peso = None, 0.0
        for g in v.groups:
            n = GRUPOS.get(g.group, "")
            if n in OSSOS_VALIDOS and g.weight > peso: melhor, peso = n, g.weight
        if melhor in ossos: out.append(corpo.matrix_world @ v.co)
    return out

def peca_em(nome, prim, local, esc, material, ref, osso, colecao_nome, bevel=0.006, liso=False, **kw):
    """cria a peça no referencial 'ref' (matriz no mundo) e prende ao osso"""
    getattr(bpy.ops.mesh, prim)(location=(0, 0, 0), **kw)
    o = bpy.context.object; o.name = nome; o.scale = esc; bpy.ops.object.transform_apply(scale=True)
    o.location = local; bpy.ops.object.transform_apply(location=True)
    for p in o.data.polygons: p.use_smooth = liso
    if bevel: m = o.modifiers.new("bevel", "BEVEL"); m.width = bevel; m.segments = 2 if liso else 1
    o.data.materials.append(material)
    o.matrix_world = ref @ o.matrix_world
    mw = o.matrix_world.copy(); o.parent = rig; o.parent_type = "BONE"; o.parent_bone = osso
    bpy.context.view_layer.update(); o.matrix_world = mw
    mover_para(o, colecao_nome); return o

# ---- ARMADURA (slot do peito): cobre o corpo todo, menos a cabeça (elmo) e os pés (botas), como no Albion
TRONCO = {"spine_01", "spine_02", "spine_03", "pelvis", "clavicle_l", "clavicle_r"}
MAOS = {f"{d}_{k}_{l}" for d in ("index", "middle", "ring", "pinky", "thumb") for k in ("01", "02", "03") for l in ("l", "r")} | {"hand_l", "hand_r"}
casca("peitoral", TRONCO | {"neck_01"}, 0.50, 0.885, 0.028, ACO, facetado=0.7, juntar=True)   # sobe pelo pescoço até por baixo do elmo (sem buraco na nuca)
for lado, s_ in (("D", "r"), ("E", "l")):
    casca(f"ombreira_{lado}", {f"upperarm_{s_}", f"clavicle_{s_}"}, 0.74, 0.86, 0.045, ACO_CLARO, facetado=0.7, juntar=True)
    casca(f"braco_{lado}", {f"upperarm_{s_}", f"lowerarm_{s_}"}, 0.0, 0.80, 0.016, ACO, facetado=0.8, juntar=True)
casca("manoplas", MAOS, 0.0, 1.0, 0.005, ACO_ESCURO, espessura=0.006)
casca("faldas", {"pelvis", "thigh_l", "thigh_r", "spine_01"}, 0.42, 0.56, 0.03, ACO, facetado=0.7)
casca("pernas", {"thigh_l", "thigh_r", "calf_l", "calf_r"}, 0.065, 0.53, 0.014, ACO, facetado=0.8)
casca("cinto", TRONCO, 0.548, 0.588, 0.042, ACENTO, espessura=0.012)

# ---- BOTAS (slot dos pés): calçado de placa até o tornozelo, faixa laranja no cano
PES = {"foot_l", "foot_r", "ball_l", "ball_r", "calf_l", "calf_r"}
# o cano sobe até a canela (logo abaixo do joelho) e fica POR CIMA da armadura das pernas (infla maior que o 0.014 dela)
casca("sapatos", {"foot_l", "foot_r", "ball_l", "ball_r"}, 0.0, 0.235, 0.028, COURO_BOTA, facetado=0.85, espessura=0.01, colecao_nome="botas")   # pé de couro
casca("botas_cano", {"calf_l", "calf_r"}, 0.0, 0.235, 0.028, ACO, facetado=0.85, espessura=0.01, colecao_nome="botas", juntar=True)   # cano de placa
casca("botas_aro", {"calf_l", "calf_r"}, 0.215, 0.245, 0.036, ACENTO, espessura=0.008, colecao_nome="botas")

# ---- ELMO: esfera moldada à cabeça (envoltória lisa da pele: sem nariz/orelhas), justa, desce até o pescoço e cobre a
# nuca; fenda do visor na altura dos olhos, aro na borda e crista (acento) de frente para trás. Pesos copiados da pele
# (cabeça/pescoço): deforma junto. Medidas no corpo em repouso já com as formas do MakeHuman (as da malha base não servem).
from mathutils.kdtree import KDTree
def pele_repouso():
    """posições da pele (grupo body) no repouso com as formas aplicadas, e os pesos head/neck_01 de cada vértice"""
    masks = [m for m in corpo.modifiers if m.type == "MASK"]
    for m in masks: m.show_viewport = False
    rig.data.pose_position = "REST"; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); ev = corpo.evaluated_get(dg); me = ev.to_mesh()
    gi_b = corpo.vertex_groups["body"].index
    gh, gn = corpo.vertex_groups["head"].index, corpo.vertex_groups["neck_01"].index
    out = []
    for v, v0 in zip(me.vertices, corpo.data.vertices):
        g = {x.group: x.weight for x in v0.groups}
        if g.get(gi_b, 0.0) <= 0.0: continue
        wh, wn = g.get(gh, 0.0), g.get(gn, 0.0)
        if wh + wn < 0.5: continue
        out.append((corpo.matrix_world @ v.co, wh, wn))
    ev.to_mesh_clear()
    rig.data.pose_position = "POSE"
    for m in masks: m.show_viewport = True
    bpy.context.view_layer.update(); return out
PELE_CAB = pele_repouso()
cab_pts = [p for p, wh, wn in PELE_CAB if wh >= wn]; pesc_pts = [p for p, wh, wn in PELE_CAB if wn > wh]
Z_QUEIXO = min(p.z for p in cab_pts); Z_PESC = min(p.z for p in pesc_pts)
z_topo = max(p.z for p in cab_pts)
z_corte = Z_PESC + 0.45 * (Z_QUEIXO - Z_PESC)          # o elmo termina no pescoço (acima da gola da couraça)
cx = sum(p.x for p in cab_pts) / len(cab_pts); cy = sum(p.y for p in cab_pts) / len(cab_pts)
z_olho = z_topo - 0.47 * (z_topo - Z_QUEIXO)
CENTRO_CAB = Vector((cx, cy, Z_QUEIXO + 0.45 * (z_topo - Z_QUEIXO)))
_pele = [p - CENTRO_CAB for p, wh, wn in PELE_CAB if p.z >= z_corte - 0.01]
PELE_DIR = [d.normalized() for d in _pele]; PELE_R = [d.length for d in _pele]
KD_CAB = KDTree(len(PELE_DIR))
for i, d in enumerate(PELE_DIR): KD_CAB.insert(d, i)
KD_CAB.balance()
KD_PESO = KDTree(len(PELE_CAB))
for i, (p, wh, wn) in enumerate(PELE_CAB): KD_PESO.insert(p, i)
KD_PESO.balance()
print("elmo: queixo", round(Z_QUEIXO, 3), "pescoço", round(Z_PESC, 3), "topo", round(z_topo, 3), "olho", round(z_olho, 3))

def casca_cabeca(nome, infla, material, faixa=None, suaviza=6, espessura=0.008, mat_fenda=None, janela=0.40):
    """esfera em volta da cabeça levada até a envoltória da pele + 'infla'; corta no pescoço; 'faixa(c)' filtra faces"""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=0.1)
    for v in bm.verts:
        u = v.co.normalized(); alc = 0.0
        for _, k, _d in KD_CAB.find_range(u, janela):
            alc = max(alc, PELE_R[k] * u.dot(PELE_DIR[k]))
        v.co = CENTRO_CAB + u * (alc + infla)
    for _ in range(suaviza):
        bmesh.ops.smooth_vert(bm, verts=list(bm.verts), factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    fora = [f for f in bm.faces if f.calc_center_median().z < z_corte or (faixa and not faixa(f.calc_center_median()))]
    bmesh.ops.delete(bm, geom=fora, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o)
    vh, vn = o.vertex_groups.new(name="head"), o.vertex_groups.new(name="neck_01")
    for v in me.vertices:   # peso da pele mais próxima: a borda do pescoço acompanha o pescoço, o resto a cabeça
        _, k, _d = KD_PESO.find(v.co); _, wh, wn = PELE_CAB[k]; t = wh + wn
        vh.add([v.index], wh / t, "REPLACE"); vn.add([v.index], wn / t, "REPLACE")
    am = o.modifiers.new("esqueleto", "ARMATURE"); am.object = rig
    me.materials.append(material)
    if mat_fenda:
        me.materials.append(mat_fenda)
        for p in me.polygons:
            c = p.center
            if c.y < cy - 0.045 and abs(c.z - z_olho) < 0.014: p.material_index = 1
    for p in me.polygons: p.use_smooth = True
    sl = o.modifiers.new("espessura", "SOLIDIFY"); sl.thickness = espessura; sl.offset = 1
    mover_para(o, "elmo"); return o
casca_cabeca("elmo", 0.020, ACO, mat_fenda=FENDA)
casca_cabeca("elmo_aro", 0.026, ACO_CLARO, faixa=lambda c: c.z < z_corte + 0.022, suaviza=4)          # aro na borda do pescoço
casca_cabeca("elmo_crista", 0.032, ACENTO, faixa=lambda c: abs(abs(math.degrees(math.atan2(c.y - cy, c.x - cx))) - 90) < 7.6 and c.z > z_olho + 0.02 - 0.5 * max(0.0, c.y - cy), suaviza=4, espessura=0.01)

# ---- CAPA: tecido cinza-amarronzado atrás, forro escuro, faixas laranja nos ombros, fecho de metal
# Medidas no corpo em REPOUSO com as formas do MakeHuman (a malha base é mais baixa: a capa ficava no meio das costas).
# Nasce em cima dos ombros (por cima das ombreiras), rente à nuca, e desce até o meio das coxas.
def pts_repouso(ossos):
    masks = [m for m in corpo.modifiers if m.type == "MASK"]
    for m in masks: m.show_viewport = False
    rig.data.pose_position = "REST"; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); ev = corpo.evaluated_get(dg); me = ev.to_mesh()
    gi_b = corpo.vertex_groups["body"].index; out = []
    for v, v0 in zip(me.vertices, corpo.data.vertices):
        melhor, peso, corpo_ok = None, 0.0, False
        for g in v0.groups:
            if g.group == gi_b and g.weight > 0: corpo_ok = True
            n = GRUPOS.get(g.group, "")
            if n in OSSOS_VALIDOS and g.weight > peso: melhor, peso = n, g.weight
        if corpo_ok and melhor in ossos: out.append(corpo.matrix_world @ v.co)
    ev.to_mesh_clear(); rig.data.pose_position = "POSE"
    for m in masks: m.show_viewport = True
    bpy.context.view_layer.update(); return out
H_REAL = max(p.z for p in pts_repouso({"head"}))
clav = pts_repouso({"clavicle_l", "clavicle_r", "spine_03"})
z_ombro = max(p.z for p in clav) + 0.03                       # topo dos ombros + couraça
costas = [p for p in pts_repouso({"spine_02", "spine_03"}) if p.z > 0.62 * H_REAL]
y_costas = max(p.y for p in costas) + 0.04                     # atrás das costas + couraça
larg = max(abs(p.x) for p in pts_repouso({"clavicle_l", "clavicle_r"})) * 1.30   # cobre as ombreiras
pesc = pts_repouso({"neck_01"}); y_nuca = max(p.y for p in pesc) + 0.02; y_frente = min(p.y for p in pesc) - 0.03
coxa = pts_repouso({"thigh_l", "thigh_r"}); z_barra = min(p.z for p in coxa) + 0.55 * (max(p.z for p in coxa) - min(p.z for p in coxa))
print("capa: ombro", round(z_ombro, 3), "barra", round(z_barra, 3), "costas y", round(y_costas, 3), "larg", round(larg, 3))
T_DOBRA = 0.90                                                  # acima disto a capa vira por cima do ombro até a nuca
def ponto_capa(u, t, sobra=0.0):
    """u: de um lado ao outro (0..1); t: 0 = barra, 1 = gola na nuca; 'sobra' afasta para fora (faixa por cima)"""
    th = (u - 0.5) * math.pi * 0.70                            # curva em volta das costas (as bordas vêm para a frente)
    if t <= T_DOBRA:
        k = t / T_DOBRA
        largura = larg * (1 + (1 - k) * 0.30)                  # abre um pouco para baixo
        z = z_barra + k * (z_ombro - 0.045 - z_barra)
        y = y_costas - (1 - math.cos(th)) * largura * 0.5 + (1 - k) ** 1.5 * 0.14   # cai atrás, afastada das pernas
        y += 0.014 * math.sin(u * math.pi * 7) * (1 - k) + sobra
    else:                                                       # gola: sobe e vai para a frente até a nuca, por cima do ombro
        k = (t - T_DOBRA) / (1 - T_DOBRA)
        largura = larg * (1 - 0.25 * k)
        z = z_ombro - 0.045 + 0.045 * math.sin(k * math.pi / 2) + sobra
        y = y_costas + (y_nuca - y_costas) * k - (1 - math.cos(th)) * largura * 0.5 * (1 - k) + sobra * (1 - k)
    return Vector((math.sin(th) * largura, y, z))
def kd_armadura(nomes):
    """vértices (na pose atual, já deformados) das peças da couraça que a capa não pode atravessar"""
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for n in nomes:
        ev = bpy.data.objects[n].evaluated_get(dg); me = ev.to_mesh()
        pts += [ev.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
    kd = KDTree(len(pts))
    for i, q in enumerate(pts): kd.insert(q, i)
    kd.balance(); return kd
KD_ARMADURA = kd_armadura(("peitoral", "ombreira_D", "ombreira_E", corpo.name))
def malha_capa(nome, t0, t1, materiais, sobra=0.0, espessura=0.014):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=max(3, round(20 * (t1 - t0))), size=1)
    o = bpy.context.object; o.name = nome
    for v in o.data.vertices:
        t = t0 + (v.co.y + 0.5) * (t1 - t0); q = ponto_capa(v.co.x + 0.5, t, sobra)
        # folga da armadura: afasta para trás (e para cima, na gola) até ficar a >= 2,5 cm da couraça/ombreiras
        sai = Vector((0, 1, 1.2 if t > T_DOBRA - 0.05 else 0.15)).normalized()
        for _ in range(40):
            _, _, dist = KD_ARMADURA.find(q)
            if dist >= 0.025 + sobra: break
            q += sai * 0.003
        v.co = q
    for p in o.data.polygons: p.use_smooth = True
    for m in materiais: o.data.materials.append(m)
    sl = o.modifiers.new("espessura", "SOLIDIFY"); sl.thickness = espessura; sl.material_offset = 1
    mw = o.matrix_world.copy(); o.parent = rig; o.parent_type = "BONE"; o.parent_bone = "spine_03"
    bpy.context.view_layer.update(); o.matrix_world = mw; mover_para(o, "capa"); return o
capa = malha_capa("capa_m", 0.0, 1.0, (TECIDO, TECIDO_ESC))
malha_capa("capa_gola", 0.955, 1.0, (ACENTO,), sobra=0.004, espessura=0.006)   # faixa laranja na gola, por cima dos ombros
peca_em("capa_fecho", "primitive_cube_add", (0, 0, 0), (0.07, 0.025, 0.045), ACO_CLARO, Matrix.Translation(Vector((0, y_frente, z_ombro - 0.03))), "spine_03", "capa", size=1)

# ---- ESPADA DE UMA MÃO: lâmina clara, guarda com acabamento laranja (acento), cabo de couro, pomo escuro
# referencial da espada: local -Z = sentido da lâmina (diagonal da palma); local X = largura da lâmina no plano vertical
# que contém a lâmina (faces chatas para os lados, fios para a frente/trás: nada de fio virado para cima)
_D = dir_espada("r"); _W = (Vector((0, 0, 1)) - _D * _D.z).normalized()
REF = Matrix((_W, (-_D).cross(_W), -_D)).transposed().to_4x4(); REF.translation = encaixe_mao("r").translation
COMP = 0.74   # lâmina leve de uma mão: estreita, afinando até uma ponta simétrica no eixo
def lamina_espada(nome, ref, osso, z0=-0.10):
    """lâmina numa malha só, seção em losango (fio dos dois lados, nervura no meio), afinando de forma contínua até a
    ponta, que fica exatamente no eixo da lâmina (sem peça separada: nada de 'seta' deslocada)"""
    # (fração do comprimento, meia-largura, meia-espessura da nervura)
    perfil = [(0.0, 0.046, 0.0130), (0.10, 0.045, 0.0125), (0.55, 0.040, 0.0110), (0.80, 0.033, 0.0095),
              (0.90, 0.024, 0.0075), (0.96, 0.012, 0.0048)]   # M2: lâmina ~50% mais larga/grossa (aprovado pelo usuário)
    bm = bmesh.new(); aneis = []
    for fr, w, t in perfil:
        z = z0 - fr * COMP
        aneis.append([bm.verts.new((w, 0, z)), bm.verts.new((0, t, z)), bm.verts.new((-w, 0, z)), bm.verts.new((0, -t, z))])
    ponta = bm.verts.new((0, 0, z0 - COMP))
    for a, b in zip(aneis, aneis[1:]):
        for k in range(4): bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    for k in range(4): bm.faces.new((aneis[-1][k], aneis[-1][(k + 1) % 4], ponta))
    bm.faces.new(list(reversed(aneis[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = False   # faces planas: o brilho marca a nervura e os fios
    o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); me.materials.append(LAMINA)
    o.matrix_world = ref
    mw = o.matrix_world.copy(); o.parent = rig; o.parent_type = "BONE"; o.parent_bone = osso
    bpy.context.view_layer.update(); o.matrix_world = mw
    mover_para(o, "espada"); return o
peca_em("cabo", "primitive_cylinder_add", (0, 0, 0.0), (1, 1, 1), COURO, REF, "hand_r", "espada", vertices=10, radius=0.018, depth=0.15)
peca_em("pomo", "primitive_uv_sphere_add", (0, 0, 0.088), (1, 1, 1), ACO_ESCURO, REF, "hand_r", "espada", bevel=0, segments=12, ring_count=8, radius=0.026)
peca_em("guarda", "primitive_cube_add", (0, 0, -0.088), (0.19, 0.030, 0.026), ACO_CLARO, REF, "hand_r", "espada", bevel=0.006, size=1)
peca_em("guarda_acab", "primitive_cube_add", (0, 0, -0.088), (0.198, 0.034, 0.011), ACENTO, REF, "hand_r", "espada", bevel=0, size=1)
lamina_espada("lamina", REF, "hand_r", z0=-0.099)

# ---- ESCUDO REDONDO no antebraço esquerdo: face de aço claro, umbo, aro, 4 placas laranja na borda; costas com alças de couro
ab0, ab1 = cabeca_mundo("lowerarm_l"), cabeca_mundo("hand_l")
fora_ = Vector((1, -0.55, 0)).normalized()                    # a face olha para fora e um pouco para a frente
centro_esc = ab0.lerp(ab1, 0.55) + fora_ * 0.075
zz_ = fora_; xx_ = Vector((0, 0, 1)).cross(zz_).normalized(); yy_ = zz_.cross(xx_)
REF_ESC = Matrix((xx_, yy_, zz_)).transposed().to_4x4(); REF_ESC.translation = centro_esc
RE = 0.27
peca_em("escudo_face", "primitive_cylinder_add", (0, 0, 0), (1, 1, 1), ACO, REF_ESC, "lowerarm_l", "escudo", vertices=28, radius=RE, depth=0.03)
peca_em("escudo_aro", "primitive_cylinder_add", (0, 0, 0.004), (1, 1, 1), ACO_CLARO, REF_ESC, "lowerarm_l", "escudo", vertices=28, radius=RE * 1.04, depth=0.026)
peca_em("escudo_umbo", "primitive_uv_sphere_add", (0, 0, 0.022), (1, 1, 0.55), ACO_CLARO, REF_ESC, "lowerarm_l", "escudo", bevel=0, liso=True, segments=16, ring_count=8, radius=0.07)
for k in range(4):
    a_ = k * math.pi / 2
    peca_em(f"escudo_placa_{k}", "primitive_cube_add", (math.cos(a_) * RE * 0.99, math.sin(a_) * RE * 0.99, 0.006), (0.05, 0.05, 0.036), ACENTO, REF_ESC @ Matrix.Rotation(a_, 4, "Z"), "lowerarm_l", "escudo", size=1)
for k, a_ in enumerate((0, math.pi / 2)):
    peca_em(f"escudo_alca_{k}", "primitive_cube_add", (0, 0, -0.024), (RE * 1.5, 0.045, 0.012), COURO, REF_ESC @ Matrix.Rotation(a_, 4, "Z"), "lowerarm_l", "escudo", size=1)

# ------------------------------------------------------------------ ARQUEIRO (M6): gibão de couro, aljava, arco e flecha
if ARQUEIRO:
    MADEIRA = mat("madeira", (0.26, 0.125, 0.05), rug=0.7)
    CORDA = mat("corda", (0.60, 0.56, 0.48), rug=0.9)
    COURO_GIB = mat("couro_gib", (0.21, 0.11, 0.05), rug=0.8)
    COURO_GIB_ESC = mat("couro_gib_esc", (0.09, 0.045, 0.022), rug=0.85)
    # gibão (slot do peito): tronco, ombreiras curtas, braceletes, saia curta e cinto (acento); sem elmo, botas ou capa nesta etapa
    casca("gib_peito", TRONCO | {"neck_01"}, 0.50, 0.885, 0.020, COURO_GIB, espessura=0.010, colecao_nome="gibao", juntar=True)
    for lado, s_ in (("D", "r"), ("E", "l")):
        casca(f"gib_ombro_{lado}", {f"upperarm_{s_}", f"clavicle_{s_}"}, 0.76, 0.86, 0.032, COURO_GIB_ESC, espessura=0.008, colecao_nome="gibao", juntar=True)
        casca(f"gib_braceleteo_{lado}", {f"lowerarm_{s_}"}, 0.0, 0.80, 0.012, COURO_GIB_ESC, espessura=0.006, colecao_nome="gibao")
    casca("gib_saia", {"pelvis", "thigh_l", "thigh_r", "spine_01"}, 0.42, 0.56, 0.026, COURO_GIB, espessura=0.010, colecao_nome="gibao")
    casca("gib_cinto", TRONCO, 0.548, 0.588, 0.034, ACENTO, espessura=0.012, colecao_nome="gibao")
    # calça (parte da armadura): cobre as pernas até a canela; pés e cabeça ficam para as camadas de sapatos e capuz
    PANO_CALCA = mat("pano_calca", (0.13, 0.095, 0.045), rug=0.9)
    casca("gib_calca", {"thigh_l", "thigh_r", "calf_l", "calf_r"}, 0.20, 0.55, 0.020, PANO_CALCA, espessura=0.010, colecao_nome="gibao", juntar=True)
    casca("gib_calca_barra", {"calf_l", "calf_r"}, 0.20, 0.235, 0.026, COURO_GIB_ESC, espessura=0.008, colecao_nome="gibao", juntar=True)
    # capuz do Caçador (camada do ELMO, id archer_helmet): envoltória da cabeça aberta no rosto, ponta curta para trás; esconde o cabelo
    for nome_c in ("elmo", "botas"):
        for o_ in list(COLECOES[nome_c].objects): bpy.data.objects.remove(o_, do_unlink=True)
    CAPUZ_ARQ = mat("capuz_arq", (0.075, 0.105, 0.045), rug=0.9)
    PONTA_A = Vector((0, 0.60, 0.80)).normalized()
    def rosto_arq(c): return c.y < cy + 0.030 and abs(c.x - cx) < 0.100 and c.z < z_olho + 0.095
    o_ = casca_cabeca("arq_capuz", 0.038, CAPUZ_ARQ, faixa=lambda c: not rosto_arq(c), suaviza=4, espessura=0.010); mover_para(o_, "elmo")
    for v in o_.data.vertices:
        v.co += Vector((0, 0.07, 0.045)) * max(0.0, (v.co - CENTRO_CAB).normalized().dot(PONTA_A)) ** 6
    # sapatos de couro simples (camada dos PÉS, id archer_boots): baixos, tira de acento no tornozelo
    casca("sp_pe", {"foot_l", "foot_r", "ball_l", "ball_r"}, 0.0, 0.075, 0.022, COURO_BOTA, espessura=0.009, colecao_nome="botas")
    casca("sp_tira", {"foot_l", "foot_r", "calf_l", "calf_r"}, 0.060, 0.085, 0.027, ACENTO, espessura=0.006, colecao_nome="botas")
    # aljava nas costas (ombro direito), com flechas e penas (acento) saindo do topo; tira diagonal no peito
    _tr = pts_repouso({"spine_02", "spine_03"}); y_peito = min(p.y for p in _tr)
    REFQ = Matrix.Translation(Vector((-0.10, y_costas + 0.045, z_ombro - 0.20))) @ Matrix.Rotation(math.radians(-16), 4, "Y")
    peca_em("aljava", "primitive_cylinder_add", (0, 0, 0), (1, 1, 1), COURO_GIB_ESC, REFQ, "spine_03", "gibao", vertices=12, radius=0.05, depth=0.40)
    peca_em("aljava_aro", "primitive_cylinder_add", (0, 0, 0.19), (1, 1, 1), ACENTO, REFQ, "spine_03", "gibao", vertices=12, radius=0.054, depth=0.03)
    for k, (dx, dy) in enumerate(((-0.018, 0.0), (0.016, 0.010), (0.0, -0.016))):
        peca_em(f"aljava_haste_{k}", "primitive_cylinder_add", (dx, dy, 0.33), (1, 1, 1), MADEIRA, REFQ, "spine_03", "gibao", vertices=6, bevel=0, radius=0.006, depth=0.28)
        peca_em(f"aljava_pena_{k}", "primitive_cylinder_add", (dx, dy, 0.43), (1, 1, 1), ACENTO, REFQ, "spine_03", "gibao", vertices=6, bevel=0, radius=0.014, depth=0.07)
    REFT = Matrix.Translation(Vector((0.0, y_peito - 0.045, 0.5 * (z_ombro + 0.55 * ALTURA)))) @ Matrix.Rotation(math.radians(-38), 4, "Y")
    peca_em("tira_peito", "primitive_cube_add", (0, 0, 0), (0.034, 0.012, 0.52), ACENTO, REFT, "spine_03", "gibao", bevel=0, size=1)

    # ---- ARCO (coleção "arco"): nas coordenadas do arco Z = altura, +Y = lado do arqueiro (barriga), X = largura.
    # Os objetos não são presos a um osso: a cada pose o arco é posto na mão esquerda, vertical (como quem atira), e a
    # corda/flecha são refeitas ligando as pontas ao ponto de encaixe (que vem até a mão direita quando 'puxa' > 0).
    ALT_ARCO, FLECHA_ARCO = 0.42, 0.12
    def tubo(bm, pts, raios, lados=6):
        ant = None; aneis = []
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            n = t.cross(Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))).normalized(); b = t.cross(n)
            aneis.append([bm.verts.new(p + (n * math.cos(2 * math.pi * k / lados) + b * math.sin(2 * math.pi * k / lados)) * raios[i]) for k in range(lados)])
        for a, c in zip(aneis, aneis[1:]):
            for k in range(lados): bm.faces.new((a[k], a[(k + 1) % lados], c[(k + 1) % lados], c[k]))
        for an in (aneis[0], list(reversed(aneis[-1]))): bm.faces.new(an)
    def obj_malha(nome, material):
        me = bpy.data.meshes.new(nome); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); me.materials.append(material); mover_para(o, "arco"); return o
    def arco_pt(s): return Vector((0, FLECHA_ARCO * s * s, ALT_ARCO * s))
    def preencher(o, bm, liso=True):
        bm.to_mesh(o.data); bm.free(); o.data.update()
        for f in o.data.polygons: f.use_smooth = liso
    def arco_trecho(nome, material, s0, s1, r0, r1, n=10):
        bm = bmesh.new(); ss = [s0 + (s1 - s0) * i / n for i in range(n + 1)]
        tubo(bm, [arco_pt(s) for s in ss], [r0 + (r1 - r0) * i / n for i in range(n + 1)]); o = obj_malha(nome, material); preencher(o, bm); return o
    ARCO_PARTES = []
    for sg, tag in ((-1, "b"), (1, "c")):
        a_, b_ = sorted((sg * 0.14, sg * 0.88))
        ARCO_PARTES.append(arco_trecho(f"arco_perna_{tag}", MADEIRA, a_, b_, 0.020 if sg > 0 else 0.0165, 0.0165 if sg > 0 else 0.020, n=14))
        a_, b_ = sorted((sg * 0.88, sg * 1.0))
        ARCO_PARTES.append(arco_trecho(f"arco_ponta_{tag}", ACENTO, a_, b_, 0.017 if sg > 0 else 0.012, 0.012 if sg > 0 else 0.017, n=3))
    ARCO_PARTES.append(arco_trecho("arco_cabo", COURO_GIB_ESC, -0.14, 0.14, 0.024, 0.024, n=2))
    CORDA_O = obj_malha("arco_corda", CORDA); HASTE_O = obj_malha("flecha_haste", MADEIRA)
    PONTA_O = obj_malha("flecha_ponta", ACO_CLARO); PENA_O = obj_malha("flecha_pena", ACENTO)
    def eixos_arco():
        base = encaixe_mao("l").translation
        ombro = cabeca_mundo("spine_03"); alvo = Vector((base.x - ombro.x, base.y - ombro.y, 0))
        dt = alvo.normalized() if alvo.length > 0.05 else Vector((0, -1, 0))   # direção de tiro: do tronco para a mão do arco (horizontal)
        inc = math.radians(ARCO_INCLINA if ESTADO_ARCO["puxa"] < 0.05 and not ESTADO_ARCO["seta"] else 0.0)
        return base, dt, (Vector((0, 0, 1)) * math.cos(inc) + dt * math.sin(inc)).normalized()
    def atualizar_arco():
        base, dt, Zb = eixos_arco()
        mirar_pulso("l", Zb, 80)   # o punho gira para o cabo ficar na vertical do arco
        base, dt, Zb = eixos_arco()
        Yb = (-dt - Zb * (-dt).dot(Zb)).normalized(); Xb = Yb.cross(Zb)
        M = Matrix((Xb, Yb, Zb)).transposed().to_4x4(); M.translation = base
        for o in ARCO_PARTES: o.matrix_world = M
        W = lambda p: M @ p
        topo, baixo = W(arco_pt(1.0)), W(arco_pt(-1.0)); repouso = W(Vector((0, FLECHA_ARCO, 0)))
        puxa = ESTADO_ARCO["puxa"]
        if puxa > 0.01:
            mao = (cabeca_mundo("index_02_r") + cabeca_mundo("thumb_03_r")) / 2
            nock = repouso.lerp(mao, puxa)
        else: nock = repouso
        bm = bmesh.new(); tubo(bm, [topo, nock], [0.0035, 0.0035], 4); tubo(bm, [nock, baixo], [0.0035, 0.0035], 4); bm_ = bm
        CORDA_O.data.clear_geometry(); preencher(CORDA_O, bm_, False)
        for o in (HASTE_O, PONTA_O, PENA_O): o.data.clear_geometry()
        if ESTADO_ARCO["seta"]:
            d = (base - nock); d.z = d.z * 0.3; d = d.normalized(); ponta = nock + d * 0.78
            bm = bmesh.new(); tubo(bm, [nock + d * 0.02, ponta], [0.0055, 0.0055], 6); preencher(HASTE_O, bm)
            bm = bmesh.new(); tubo(bm, [ponta, ponta + d * 0.05], [0.014, 0.0], 6); preencher(PONTA_O, bm)
            bm = bmesh.new(); tubo(bm, [nock + d * 0.02, nock + d * 0.12], [0.012, 0.012], 6); preencher(PENA_O, bm)
    ARCO_INCLINA = 22   # parado/andando: o arco vai levemente inclinado para a frente
    pose()


# ------------------------------------------------------------------ panos soltos (roupões do Clérigo e do Mago), refeitos a cada pose
def obj_pano(nome, material, colecao_nome="veste"):
    o = bpy.data.objects.new(nome, bpy.data.meshes.new(nome)); cena.collection.objects.link(o)
    o.data.materials.append(material); mover_para(o, colecao_nome); return o
def malha(o, aneis, fechado):
    bm = bmesh.new(); vs = [[bm.verts.new(p) for p in a] for a in aneis]
    for a, c in zip(vs, vs[1:]):
        n = len(a)
        for k in range(n if fechado else n - 1): bm.faces.new((a[k], a[(k + 1) % n], c[(k + 1) % n], c[k]))
    bm.to_mesh(o.data); bm.free(); o.data.update()
    for f in o.data.polygons: f.use_smooth = True
def na_cadeia(ossos, t):
    """ponto e direção na fração t do comprimento de uma cadeia de dois ossos (t < 0 ou > 1 extrapola)"""
    a, b, c = cabeca_mundo(ossos[0]), cauda_mundo(ossos[0]), cauda_mundo(ossos[1])
    l1, l2 = (b - a).length, (c - b).length; d = t * (l1 + l2)
    if d <= l1: u = (b - a).normalized(); return a + u * d, u
    u = (c - b).normalized(); return b + u * (d - l1), u

def t_para_z(z):
    """fração da cadeia coxa+canela em que a perna (parada) chega à altura z (m)"""
    lo, hi = 0.3, 1.3
    for _ in range(30):
        m = (lo + hi) / 2
        zz = min(na_cadeia(("thigh_l", "calf_l"), m)[0].z, na_cadeia(("thigh_r", "calf_r"), m)[0].z)
        lo, hi = (m, hi) if zz > z else (lo, m)
    return (lo + hi) / 2
def tlista(t_barra):
    return [t for t in (-0.14, 0.0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.80) if t < t_barra - 0.08] + [t_barra - 0.06, t_barra]
T_BARRA = t_para_z(0.17 * ALTURA)   # a barra dos roupões termina acima das botas: pés e botas ficam à vista
SAIA_T = tlista(T_BARRA)
print("barra dos roupões: t =", round(T_BARRA, 3))
def aneis_saia(ts, angulos, folga=0.0):
    """a saia envolve as duas pernas em qualquer pose (parada, passo, ajoelhada, caída), então nada atravessa; 0° = frente"""
    out = []
    for t in ts:
        (pe, ue), (pd, ud) = na_cadeia(("thigh_l", "calf_l"), t), na_cadeia(("thigh_r", "calf_r"), t)
        eixo = (ue + ud).normalized(); centro = (pe + pd) / 2
        lado = cabeca_mundo("thigh_l") - cabeca_mundo("thigh_r"); lado = (lado - eixo * lado.dot(eixo)).normalized()
        fr = eixo.cross(lado).normalized()
        if fr.dot(cauda_mundo("foot_l") - cabeca_mundo("foot_l") + cauda_mundo("foot_r") - cabeca_mundo("foot_r")) < 0: fr = -fr
        u = max(t, 0.0); a, b = 0.185 + 0.11 * u, 0.150 + 0.085 * u   # evasê: meia largura e meia profundidade mínimas
        anel = []
        for g in angulos:
            r_ = math.radians(g); d = fr * math.cos(r_) + lado * math.sin(r_)
            raio = 1.0 / math.sqrt((math.cos(r_) / b) ** 2 + (math.sin(r_) / a) ** 2)
            raio = max(raio, (pe - centro).dot(d) + 0.105, (pd - centro).dot(d) + 0.105)
            anel.append(centro + d * (raio * (0.84 if t < 0 else 1.0) + folga))
        out.append(anel)
    return out
def aneis_manga(s_):
    out = []
    for t, raio in ((0.0, 0.075), (0.2, 0.078), (0.4, 0.090), (0.6, 0.115), (0.8, 0.145), (0.93, 0.165)):
        p, u = na_cadeia((f"upperarm_{s_}", f"lowerarm_{s_}"), t)
        a = u.orthogonal().normalized(); b = u.cross(a); caido = Vector((0, 0, -0.10 * t * t))   # boca larga, pendendo do punho
        out.append([p + caido + (a * math.cos(2 * math.pi * k / 14) + b * math.sin(2 * math.pi * k / 14)) * raio for k in range(14)])
    return out

# ------------------------------------------------------------------ CLÉRIGO (M6): vestes sagradas e maça
if CLERIGO:
    PANO = mat("pano_clero", (0.78, 0.76, 0.70), rug=0.9)            # roupão: branco litúrgico
    PANO_ESC = mat("pano_clero_esc", (0.52, 0.52, 0.55), rug=0.92)   # estola: branco um tom abaixo (legível em 128 px)
    CRUZ = mat("cruz_clero", (0.012, 0.010, 0.010), rug=0.6)
    DOURADO = mat("ouro_clero", (0.62, 0.40, 0.07), rug=0.5)        # bordados, faixas e franjas: dourado fixo, sem cor de raridade
    MADEIRA_C = mat("madeira_c", (0.20, 0.10, 0.04), rug=0.7)
    # tronco e ombros (colados ao corpo); as mangas amplas e a saia até os pés são panos soltos, refeitos a cada pose
    casca("vt_torso", TRONCO | {"neck_01"}, 0.50, 0.885, 0.030, PANO, espessura=0.012, colecao_nome="veste", juntar=True)
    for lado, s_ in (("D", "r"), ("E", "l")):
        casca(f"vt_ombro_{lado}", {f"upperarm_{s_}", f"clavicle_{s_}"}, 0.70, 0.88, 0.036, PANO, colecao_nome="veste", juntar=True)
        casca(f"vt_faixa_ombro_{lado}", {f"upperarm_{s_}", f"clavicle_{s_}"}, 0.765, 0.805, 0.052, DOURADO, colecao_nome="veste", juntar=True)
    frente = lambda f, a, b: a <= abs(f.calc_center_median().x) <= b and f.normal.y < -0.15
    casca("vt_faixa_peito", TRONCO, 0.50, 0.86, 0.048, DOURADO, colecao_nome="veste", filtro=lambda f: frente(f, 0.0, 0.035))
    casca("vt_estola_peito", TRONCO | {"neck_01"}, 0.50, 0.885, 0.044, PANO_ESC, colecao_nome="veste", filtro=lambda f: frente(f, 0.05, 0.10))

    saia = obj_pano("vt_saia", PANO)
    mangas = [(s_, obj_pano(f"vt_manga_{s_}", PANO)) for s_ in ("l", "r")]
    punhos = [obj_pano(f"vt_punho_{s_}", DOURADO) for s_ in ("l", "r")]
    f_centro = obj_pano("vt_faixa_saia", DOURADO); f_barra = obj_pano("vt_barra", DOURADO)
    estolas = [(sinal, obj_pano(f"vt_estola_{k}", PANO_ESC), obj_pano(f"vt_franja_{k}", DOURADO)) for k, sinal in (("E", 1), ("D", -1))]
    def atualizar_roupao():
        bpy.context.view_layer.update()
        malha(saia, aneis_saia(SAIA_T, range(0, 360, 15)), True)
        malha(f_centro, aneis_saia(SAIA_T, (-11, 0, 11), 0.012), False)
        malha(f_barra, aneis_saia((T_BARRA - 0.035, T_BARRA + 0.015), range(0, 360, 15), 0.008), True)
        for sinal, o, franja in estolas:
            ang = [sinal * g for g in (19, 28, 37)]
            malha(o, aneis_saia((-0.14, 0.0, 0.14, 0.28, 0.42, 0.54), ang, 0.014), False)
            malha(franja, aneis_saia((0.54, 0.66), ang, 0.018), False)
        for (s_, o), punho in zip(mangas, punhos):
            aneis = aneis_manga(s_); malha(o, aneis, True)
            boca = sum(aneis[-1], Vector()) / 14
            fim = [boca + (p - boca) * 1.05 for p in aneis[-1]]
            malha(punho, [fim, [p.lerp(q, 0.7) + (p - boca) * 0.04 for p, q in zip(aneis[-2], fim)]], True)
    atualizar_roupao()
    # pingente: cruz preta com corrente no peito
    base = cabeca_mundo("spine_03"); zc = base.z + 0.02
    yc = min(p.y for p in pontos({"spine_02", "spine_03"}, 0.64, 0.76)) - 0.075
    I4 = Matrix.Identity(4)
    peca_em("cz_haste", "primitive_cube_add", (base.x, yc, zc - 0.02), (0.028, 0.016, 0.135), CRUZ, I4, "spine_03", "veste", bevel=0.002, size=1)
    peca_em("cz_braco", "primitive_cube_add", (base.x, yc, zc + 0.008), (0.085, 0.016, 0.028), CRUZ, I4, "spine_03", "veste", bevel=0.002, size=1)
    for k, sinal in (("E", 1), ("D", -1)):
        for i in range(1, 6):
            f = i / 6
            peca_em(f"cz_elo_{k}{i}", "primitive_uv_sphere_add", (base.x + sinal * 0.065 * f, yc + 0.035 * f, zc + 0.05 + 0.13 * f), (1, 1, 1), CRUZ, I4, "spine_03", "veste", bevel=0, segments=6, ring_count=4, radius=0.010)
    # único acento das vestes (cor da raridade): uma pequena gema no fecho do peito
    peca_em("cz_gema", "primitive_uv_sphere_add", (base.x, yc - 0.006, zc + 0.008), (1, 1, 1), ACENTO, I4, "spine_03", "veste", bevel=0, segments=8, ring_count=5, radius=0.024)
    # maça de uma mão: haste de madeira, cabeça de aço com aro de acento
    peca_em("m_haste", "primitive_cylinder_add", (0, 0, -0.26), (1, 1, 1), MADEIRA_C, REF, "hand_r", "maca", vertices=10, radius=0.017, depth=0.56)
    peca_em("m_pomo", "primitive_uv_sphere_add", (0, 0, 0.03), (1, 1, 1), ACO_ESCURO, REF, "hand_r", "maca", bevel=0, segments=10, ring_count=6, radius=0.024)
    peca_em("m_cabeca", "primitive_uv_sphere_add", (0, 0, -0.58), (1, 1, 1), ACO_CLARO, REF, "hand_r", "maca", bevel=0, segments=14, ring_count=10, radius=0.062)
    peca_em("m_aro", "primitive_cylinder_add", (0, 0, -0.58), (1, 1, 1), ACENTO, REF, "hand_r", "maca", vertices=14, radius=0.068, depth=0.026)
    for k in range(4):
        peca_em(f"m_aleta_{k}", "primitive_cube_add", (0, 0, -0.58), (0.150, 0.016, 0.060), ACO, REF @ Matrix.Rotation(math.radians(45 * k), 4, "Z"), "hand_r", "maca", bevel=0.004, size=1)
    pose()

# ------------------------------------------------------------------ MAGO (M6): roupão de veludo com capuz e varinha
if MAGO:
    MANTO = mat("pano_mago", (0.008, 0.018, 0.095), rug=0.8)         # veludo azul-marinho (fixo)
    MANTO_CL = mat("pano_mago_cl", (0.016, 0.034, 0.16), rug=0.8)   # capuz e mangas: um tom acima, para separar do tronco em 128 px
    FORRO = mat("forro_mago", (0.07, 0.16, 0.50), rug=0.85)         # forro interno azul, visível pela frente aberta
    DOURADO = mat("ouro_mago", (0.66, 0.43, 0.07), rug=0.5)         # galões: dourado fixo, sem cor de raridade
    MADEIRA_M = mat("madeira_m", (0.22, 0.12, 0.05), rug=0.7)
    meio = lambda f, a, b: a <= abs(f.calc_center_median().x) <= b and f.normal.y < -0.15
    casca("mt_forro", TRONCO | {"neck_01"}, 0.50, 0.885, 0.018, FORRO, espessura=0.008, colecao_nome="manto", juntar=True)
    casca("mt_torso", TRONCO | {"neck_01"}, 0.50, 0.885, 0.030, MANTO, espessura=0.012, colecao_nome="manto", juntar=True,
          filtro=lambda f: not meio(f, 0.0, 0.040))
    casca("mt_galao", TRONCO | {"neck_01"}, 0.50, 0.885, 0.046, DOURADO, colecao_nome="manto", filtro=lambda f: meio(f, 0.032, 0.070))
    for lado, s_ in (("D", "r"), ("E", "l")):
        casca(f"mt_ombro_{lado}", {f"upperarm_{s_}", f"clavicle_{s_}"}, 0.70, 0.89, 0.036, MANTO, colecao_nome="manto", juntar=True)

    # o capuz é a camada do ELMO do Mago (mage_helmet); o roupão (armadura) deixa cabeça e cabelo à mostra, e as botas
    # ficam por baixo da barra. As peças de guerreiro que a cena cria para todas as classes saem das coleções elmo/botas.
    for nome_c in ("elmo", "botas"):
        for o_ in list(COLECOES[nome_c].objects): bpy.data.objects.remove(o_, do_unlink=True)
    # capuz pontudo levantado: envoltória da cabeça aberta no rosto, puxada para trás/cima numa ponta; galão na borda
    PONTA = Vector((0, 0.62, 0.78)).normalized()
    def no_rosto(c, folga=0.0):
        return c.y < cy + 0.030 + folga and abs(c.x - cx) < 0.104 + folga and c.z < z_olho + 0.100 + folga
    for nome, infla, material, faixa in (("mt_capuz", 0.040, MANTO_CL, lambda c: not no_rosto(c)),
                                         ("mt_capuz_galao", 0.052, DOURADO, lambda c: not no_rosto(c) and no_rosto(c, 0.028))):
        o = casca_cabeca(nome, infla, material, faixa=faixa, suaviza=4, espessura=0.010); mover_para(o, "elmo")
        for v in o.data.vertices:
            k = max(0.0, (v.co - CENTRO_CAB).normalized().dot(PONTA)) ** 6
            v.co += Vector((0, 0.135, 0.085)) * k

    # cordão no pescoço (dourado) e gema no peito (único acento do roupão: cor da raridade)
    base = cabeca_mundo("spine_03"); zc = base.z + 0.075
    yc = min(p.y for p in pontos({"spine_02", "spine_03"}, 0.66, 0.80)) - 0.070
    I4 = Matrix.Identity(4)
    for k, sinal in (("E", 1), ("D", -1)):
        peca_em(f"mt_cordao_{k}", "primitive_cube_add", (base.x + sinal * 0.022, yc, zc - 0.075), (0.014, 0.012, 0.115), DOURADO, I4, "spine_03", "manto", bevel=0.002, size=1)
    peca_em("mt_gema", "primitive_uv_sphere_add", (base.x, yc - 0.006, zc), (1, 1, 1), ACENTO, I4, "spine_03", "manto", bevel=0, segments=8, ring_count=5, radius=0.028)

    # sandálias arcanas (slot dos pés; id visual mage_boots): sapato de pano baixo no pé, com tira de acento no tornozelo
    PANO_SAND = mat("pano_sandalia", (0.20, 0.15, 0.10), rug=0.9)
    casca("mb_pe", {"foot_l", "foot_r", "ball_l", "ball_r"}, 0.0, 0.065, 0.022, PANO_SAND, espessura=0.008, colecao_nome="botas")
    casca("mb_tira", {"foot_l", "foot_r", "calf_l", "calf_r"}, 0.055, 0.085, 0.028, ACENTO, espessura=0.006, colecao_nome="botas")

    saia = obj_pano("mt_saia", MANTO, "manto"); forro = obj_pano("mt_saia_forro", FORRO, "manto")
    g_barra = obj_pano("mt_barra", DOURADO, "manto")
    g_abas = [(sinal, obj_pano(f"mt_aba_{k}", DOURADO, "manto")) for k, sinal in (("E", 1), ("D", -1))]
    mangas = [(s_, obj_pano(f"mt_manga_{s_}", MANTO_CL, "manto")) for s_ in ("l", "r")]
    punhos = [obj_pano(f"mt_punho_{s_}", DOURADO, "manto") for s_ in ("l", "r")]
    T_MANTO = SAIA_T
    abre = lambda t: 11 + 17 * max(t, 0.0)                          # meia abertura da frente (graus): abre para baixo
    sino = lambda t: 0.16 * max(t, 0.0) ** 3                       # barra em sino
    # veludo pesado até o chão: a barra quase não acompanha as canelas (senão voa para trás na passada). Cada anel é
    # misturado com o anel da pose parada levado junto com o quadril; quanto mais baixo, mais pesa o parado.
    QUADRIL = lambda: rig.matrix_world @ P["pelvis"].matrix
    PARADO = {}
    def anel(t, angs, folga=0.0):
        angs = list(angs); vivo = aneis_saia((t,), angs, folga + sino(t))[0]
        k = (t, tuple(angs), folga)
        if k not in PARADO: inv = QUADRIL().inverted(); PARADO[k] = [inv @ p for p in vivo]   # 1ª chamada: pose parada
        if "ALTO" not in PARADO: PARADO["ALTO"] = QUADRIL().to_quaternion()
        M = QUADRIL(); w = 0.8 * min(1.0, max(t, 0.0) / 0.7)
        if M.to_quaternion().rotation_difference(PARADO["ALTO"]).angle > math.radians(20):   # caindo/deitado: o roupão cai junto, inteiro
            out = [M @ q for q in PARADO[k]]
            meio_a = sum(out, Vector()) / len(out)
            for i, v in enumerate(out):
                for _ in range(10):
                    if no_quadro(v, 6): break
                    v = v.lerp(meio_a, 0.12)
                out[i] = v
            return out
        out = [v.lerp(M @ q, w) for v, q in zip(vivo, PARADO[k])]
        # o pano nunca deixa perna ou pé de fora: empurra o ponto para além do que houver de perna naquela altura
        pernas = [cabeca_mundo(b).lerp(cauda_mundo(b), i / 6) for l in "lr" for b in (f"thigh_{l}", f"calf_{l}", f"foot_{l}", f"ball_{l}") for i in range(7)]
        centro = sum((cabeca_mundo(f"thigh_{l}") for l in "lr"), Vector()) / 2
        for i, v in enumerate(out):
            d = Vector((v.x - centro.x, v.y - centro.y, 0)); r_ = d.length; d = d / r_
            precisa = max((Vector((q.x - centro.x, q.y - centro.y, 0)).dot(d) + 0.10 + 1.6 * folga for q in pernas if abs(q.z - v.z) < 0.18), default=0.0)
            if precisa > r_: out[i] = v + d * (precisa - r_)
        return out
    def atualizar_roupao():
        bpy.context.view_layer.update()
        T_FORRO = T_MANTO[:-1] + [T_BARRA - 0.035]   # o forro só existe na frente (onde a abertura o mostra) e termina acima da barra: nunca vaza pelas costas
        malha(forro, [anel(t, [-abre(t) - 28 + (2 * abre(t) + 56) * i / 8 for i in range(9)], -0.014) for t in T_FORRO], False)
        malha(saia, [anel(t, [abre(t) + (360 - 2 * abre(t)) * i / 24 for i in range(25)]) for t in T_MANTO], False)
        for sinal, o in g_abas:
            malha(o, [anel(t, [sinal * (abre(t) + g) for g in (0, 6, 12)], 0.012) for t in T_MANTO], False)
        malha(g_barra, [anel(t, [abre(t) + (360 - 2 * abre(t)) * i / 24 for i in range(25)], 0.010) for t in (T_BARRA - 0.03, T_BARRA + 0.02)], False)
        for (s_, o), punho in zip(mangas, punhos):
            aneis = []
            for t, raio in ((0.0, 0.075), (0.2, 0.080), (0.4, 0.098), (0.6, 0.128), (0.8, 0.164), (0.92, 0.188)):
                p, u = na_cadeia((f"upperarm_{s_}", f"lowerarm_{s_}"), t)
                a = u.orthogonal().normalized(); b = u.cross(a); caido = Vector((0, 0, -0.13 * t * t))
                aneis.append([p + caido + (a * math.cos(2 * math.pi * k / 14) + b * math.sin(2 * math.pi * k / 14)) * raio for k in range(14)])
            for anel_m in aneis:   # a manga larga não passa da borda do quadro (queda): encolhe para o eixo do anel
                eixo_m = sum(anel_m, Vector()) / 14
                for i, v in enumerate(anel_m):
                    for _ in range(8):
                        if no_quadro(v, 4): break
                        v = v.lerp(eixo_m, 0.15)
                    anel_m[i] = v
            malha(o, aneis, True)
            boca = sum(aneis[-1], Vector()) / 14
            fim = [boca + (p - boca) * 1.05 for p in aneis[-1]]
            malha(punho, [fim, [p.lerp(q, 0.6) + (p - boca) * 0.05 for p, q in zip(aneis[-2], fim)]], True)
    atualizar_roupao()
    # varinha de uma mão: haste fina de madeira, anel de aço e orbe de acento na ponta
    peca_em("v_haste", "primitive_cylinder_add", (0, 0, -0.22), (1, 1, 1), MADEIRA_M, REF, "hand_r", "varinha", vertices=8, radius=0.013, depth=0.46)
    peca_em("v_pomo", "primitive_uv_sphere_add", (0, 0, 0.02), (1, 1, 1), ACO_ESCURO, REF, "hand_r", "varinha", bevel=0, segments=8, ring_count=5, radius=0.018)
    peca_em("v_anel", "primitive_cylinder_add", (0, 0, -0.47), (1, 1, 1), ACO_CLARO, REF, "hand_r", "varinha", vertices=12, radius=0.030, depth=0.024)
    peca_em("v_orbe", "primitive_uv_sphere_add", (0, 0, -0.53), (1, 1, 1), ACENTO, REF, "hand_r", "varinha", bevel=0, segments=14, ring_count=10, radius=0.044)
    pose()

# ------------------------------------------------------------------ luz, câmera 45°, render
bpy.ops.object.light_add(type="SUN"); sol = bpy.context.object; sol.data.energy = 3.4
bpy.ops.object.light_add(type="SUN"); contra = bpy.context.object; contra.data.energy = 1.3
w = bpy.data.worlds.new("mundo"); cena.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.30, 0.30, 0.33, 1)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.85
bpy.ops.object.camera_add(); cam = bpy.context.object; cena.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = 2.4
for o in (sol, contra, cam): mover_para(o, "cena")
ALVO = Vector((0, 0, 0.5 * ALTURA + 0.05)); ELEV = math.radians(45)
AZIMUTE = {"se": -45, "ne": -135, "s": 0, "e": -90, "n": 180, "sw": 45, "w": 90, "nw": 135}  # personagem olha para -Y; SE = descendo para a direita da tela
def camera(d):
    a = math.radians(AZIMUTE[d])
    cam.location = ALVO + Vector((math.sin(a) * math.cos(ELEV) * 10, -math.cos(a) * math.cos(ELEV) * 10, math.sin(ELEV) * 10))
    cam.rotation_euler = (ALVO - cam.location).to_track_quat("-Z", "Y").to_euler()
    sol.rotation_euler = Euler((math.radians(48), 0, a - math.radians(35)), "XYZ")
    contra.rotation_euler = Euler((math.radians(-55), 0, a + math.radians(160)), "XYZ")
r = cena.render
motores = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
r.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in motores else "BLENDER_EEVEE_NEXT"
r.resolution_x = r.resolution_y = 512; r.film_transparent = True; r.filter_size = 0.6
cena.view_settings.view_transform = "Standard"

HOLD = bpy.data.materials.new("holdout"); HOLD.use_nodes = True; nt = HOLD.node_tree; nt.nodes.clear()
nt.links.new(nt.nodes.new("ShaderNodeHoldout").outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0])
BRANCO = bpy.data.materials.new("branco"); BRANCO.use_nodes = True; nt = BRANCO.node_tree; nt.nodes.clear()
em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (1, 1, 1, 1)
nt.links.new(em.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0])
ORIG = {o.name: [s.material for s in o.material_slots] for o in bpy.data.objects if o.type == "MESH"}
def restaurar():
    for o in bpy.data.objects:
        if o.name in ORIG:
            for s, m in zip(o.material_slots, ORIG[o.name]): s.material = m
def preparar(camada):
    restaurar()
    pc, acento = camada.replace("_acento", ""), camada.endswith("_acento")
    for nome in COLECOES:
        if nome == "cena": continue
        lc = bpy.context.view_layer.layer_collection.children[nome]
        if camada == "corpo": lc.exclude = nome != "corpo"; lc.holdout = False
        elif camada == "cabelo": lc.exclude = nome not in ("corpo", "cabelo"); lc.holdout = nome == "corpo"
        else: lc.exclude = nome not in ("corpo", pc); lc.holdout = nome == "corpo"
    if acento:
        for o in COLECOES[pc].objects:
            if o.type == "MESH":
                for s in o.material_slots: s.material = BRANCO if ORIG[o.name][0] is ACENTO else HOLD

PECAS = ["roupa", "botas", "manto", "elmo", "varinha"] if MAGO else ["roupa", "veste", "maca"] if CLERIGO else ["roupa", "botas", "gibao", "elmo", "arco"] if ARQUEIRO else ["roupa", "botas", "couraca", "capa", "elmo", "espada", "escudo"]
if arg("--pecas"): PECAS = [p_ for p_ in PECAS if p_ in arg("--pecas").split(",")]   # ex.: --pecas roupa,couraca,espada (marco M2)
CAMADAS = ["corpo", "cabelo"] + [c for p_ in PECAS for c in ((p_,) if p_ == "roupa" or ((MAGO or ARQUEIRO) and p_ == "elmo") else (p_, p_ + "_acento"))]   # o capuz (Mago e Arqueiro) não tem acento
if "--exemplo" in argv:   # exemplo isolado para aprovação: volta de 360° na cabeça + corpo inteiro SE/NE (cor de acento laranja)
    restaurar()
    ACENTO.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1.0, 0.33, 0.07, 1)
    mostrar = arg("--mostrar", "corpo,couraca,botas,escudo,elmo").split(",")
    for nome in COLECOES:
        if nome != "cena": lc = bpy.context.view_layer.layer_collection.children[nome]; lc.exclude = nome not in mostrar; lc.holdout = False
    os.makedirs(SAIDA, exist_ok=True)
    if arg("--anim"):   # quadros de uma ou mais animações (separadas por vírgula), cor cheia, nas direções pedidas
        for an in arg("--anim").split(","):
            for d in DIRS:
                camera(d)
                for i, pp in enumerate(POSES[an]):
                    pose(**pp); r.filepath = os.path.join(SAIDA, f"{an}_{d}_{i:02d}.png"); bpy.ops.render.render(write_still=True)
        print("ok exemplo"); sys.exit(0)
    pose(**IDLE[0])
    alvo_cab = (cabeca_mundo("head") + cauda_mundo("head")) / 2 + Vector((0, 0, -0.06))
    zoom_volta = 0.75
    if arg("--volta", "cabeca") == "corpo": alvo_cab = ALVO + Vector((0, 0, 0.10)); zoom_volta = 2.4
    if arg("--volta", "cabeca") == "espada":   # a espada sozinha, de perto, girando em volta do centro dela
        alvo_cab = REF @ Vector((0, 0, -0.30)); zoom_volta = 1.15
    if arg("--volta", "cabeca") == "mao": alvo_cab = cabeca_mundo("hand_r") + Vector((0, -0.12, -0.12)); zoom_volta = 1.0
    for k, az in enumerate(range(0, 360, 30)):
        a_ = math.radians(-45 - az); cam.data.ortho_scale = zoom_volta
        cam.location = alvo_cab + Vector((math.sin(a_) * math.cos(ELEV) * 6, -math.cos(a_) * math.cos(ELEV) * 6, math.sin(ELEV) * 6))
        cam.rotation_euler = (alvo_cab - cam.location).to_track_quat("-Z", "Y").to_euler()
        sol.rotation_euler = Euler((math.radians(48), 0, a_ - math.radians(35)), "XYZ")
        r.filepath = os.path.join(SAIDA, f"volta_{k:02d}.png"); bpy.ops.render.render(write_still=True)
    cam.data.ortho_scale = 2.4
    for d in ("se", "ne"):
        camera(d); r.filepath = os.path.join(SAIDA, f"corpo_{d}.png"); bpy.ops.render.render(write_still=True)
    print("ok exemplo"); sys.exit(0)
if "--close" in argv:
    restaurar()
    for nome in COLECOES:
        if nome != "cena": lc = bpy.context.view_layer.layer_collection.children[nome]; lc.exclude = False; lc.holdout = False
    os.makedirs(SAIDA, exist_ok=True)
    print("polegar (dist, r1, r2, curl):", POLEGAR.get("r"))
    for nome_pose, pp in (("idle", IDLE[0]), ("walk1", WALK[0]), ("walk4", WALK[3])):  # walk4 = fase 3/8
        pose(**pp)
        for az in (-45, -90, 0, -135):
            for zoom, centro in ((0.55, cabeca_mundo("hand_r")), (1.1, cabeca_mundo("upperarm_r")), (2.5, ALVO)):
                a_ = math.radians(az); cam.data.ortho_scale = zoom
                cam.location = centro + Vector((math.sin(a_) * math.cos(ELEV) * 6, -math.cos(a_) * math.cos(ELEV) * 6, math.sin(ELEV) * 6))
                cam.rotation_euler = (centro - cam.location).to_track_quat("-Z", "Y").to_euler()
                sol.rotation_euler = Euler((math.radians(48), 0, a_ - math.radians(35)), "XYZ")
                r.filepath = os.path.join(SAIDA, f"close_{nome_pose}_az{az}_{'mao' if zoom < 1 else ('braco' if zoom < 2 else 'corpo')}.png"); bpy.ops.render.render(write_still=True)
    print("ok close"); sys.exit(0)
for d in DIRS:
    camera(d)
    for anim in ANIMS:
        for i, p in enumerate(POSES[anim]):
            pose(**p)
            for cm in CAMADAS:
                preparar(cm); os.makedirs(os.path.join(SAIDA, cm), exist_ok=True)
                r.filepath = os.path.join(SAIDA, cm, f"{anim}_{d}_{i + 1:02d}.png"); bpy.ops.render.render(write_still=True)
            print("frame", d, anim, i + 1, flush=True)
restaurar()
if "--salvar-blend" in argv:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), "personagem_mh.blend"))
print("ok")
