import { CLASS_DEFS, MAX_CHARACTERS_PER_ACCOUNT, NAME_MAX, NAME_MIN, PLAYABLE_CLASSES, type CharClass, type CharacterInfo } from "@frixep/shared";
import { apiUrl, logout } from "./auth";
import { mountScreen } from "./login";

const CLASSES: { id: CharClass; name: string; role: string }[] = ([...PLAYABLE_CLASSES] as CharClass[]).map((id) => ({
  id,
  name: CLASS_DEFS[id].name,
  role: CLASS_DEFS[id].role,
}));

const CSS = `
.fc-field{display:flex;flex-direction:column;gap:6px}
.fc-label{font:700 11px/1 "Cinzel",Georgia,serif;letter-spacing:.25em;text-transform:uppercase;color:#5b3b1e}
.fc-input{width:100%;box-sizing:border-box;min-height:clamp(38px,5.6vh,48px);padding:0 14px;border-radius:5px;font:700 16px/1 "Cinzel",Georgia,serif;letter-spacing:.08em;color:#3a2614;text-align:center;
  background:#f1e6c4;border:1.5px solid #5b3b1e;box-shadow:inset 0 2px 6px rgba(91,59,30,.3);outline:none;transition:border-color .18s,box-shadow .18s}
.fc-input::placeholder{color:#8a7650;font-weight:400}
.fc-input:focus{border-color:#c9962b;box-shadow:inset 0 2px 6px rgba(91,59,30,.3),0 0 0 2px rgba(201,150,43,.5)}
.fc-cls{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.fc-card{display:flex;flex-direction:column;align-items:center;gap:4px;padding:clamp(5px,1.1vh,10px) 4px;border-radius:5px;cursor:pointer;color:#3a2614;text-align:center;
  background:linear-gradient(180deg,#efe0b4,#d6c18b);border:1.5px solid #8a6b3a;transition:border-color .18s,box-shadow .18s}
.fc-card b{font:700 12px/1.1 "Cinzel",Georgia,serif;letter-spacing:.08em;text-transform:uppercase}
.fc-card span{font:400 10px/1.2 Georgia,serif;color:#6b5434}
.fc-card[aria-checked=true]{border-color:#3a1209;box-shadow:0 0 0 2px #c9962b;background:linear-gradient(180deg,#a8382a,#8e2a1c);color:#fbeed0}
.fc-card[aria-checked=true] span{color:#f0d9b0}
.fc-card:disabled{opacity:.5;cursor:not-allowed}
.fc-card:focus-visible,.fc-link:focus-visible,.fc-play:focus-visible{outline:2px solid #c9962b;outline-offset:2px}
.fc-back{position:fixed;top:max(12px,env(safe-area-inset-top));left:max(12px,env(safe-area-inset-left));z-index:10000;display:inline-flex;align-items:center;gap:6px;padding:11px 16px;border-radius:6px;cursor:pointer;color:#fbeed0;background:#3a2614;border:1.5px solid #c9962b;box-shadow:0 4px 14px rgba(0,0,0,.5);font:700 13px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;max-width:calc(100vw - 24px);white-space:nowrap}
.fc-back:focus-visible{outline:2px solid #e8c878;outline-offset:2px}
.fc-link{align-self:center;margin-top:2px;background:none;border:0;color:#5b3b1e;font:400 12px/1 Georgia,serif;letter-spacing:.08em;cursor:pointer;text-decoration:underline;padding:8px}
.fc-list{display:flex;flex-direction:column;gap:8px}
.fc-row{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;border-radius:5px;background:#f1e6c4;border:1.5px solid #8a6b3a;box-shadow:inset 0 1px 0 rgba(255,250,225,.7)}
.fc-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.fc-info b{font:700 15px/1.1 "Cinzel",Georgia,serif;letter-spacing:.06em;color:#3a2614;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fc-info span{font:400 12px/1.1 Georgia,serif;color:#6b5434}
.fc-play{flex:none;min-height:38px;padding:0 16px;border-radius:5px;cursor:pointer;font:700 13px/1 "Cinzel",Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#fbeed0;background:linear-gradient(180deg,#a8382a,#8e2a1c 60%,#6f1f14);border:1.5px solid #3a1209;box-shadow:inset 0 1px 0 rgba(255,200,170,.35),0 2px 0 rgba(58,18,9,.7)}
.fc-play:hover{filter:brightness(1.1)}
@media (max-height:620px){.fc-field{gap:3px}.fc-cls{gap:6px}.fc-input{font-size:14px;min-height:34px}.fc-card b{font-size:11px}.fc-card span{font-size:9px}.fc-row{padding:5px 6px 5px 10px}}
`;

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

/** Garante que a conta tem personagem para entrar: sem nenhum, mostra a criação; com alguns, a seleção (até o máximo por conta). */
export async function ensureCharacter(token: string): Promise<CharacterInfo> {
  for (;;) {
    let res: Response | null = null;
    try {
      res = await fetch(`${apiUrl}/api/me`, { headers: authHeaders(token) });
    } catch { /* sem rede: cai no aviso abaixo */ }

    if (res?.status === 401) { logout(); return new Promise(() => {}); } // sessão inválida: volta ao login
    if (res?.ok) {
      const { characters, max } = (await res.json()) as { characters: CharacterInfo[]; max: number };
      if (!characters?.length) return createScreen(token);
      return selectScreen(token, characters, max || MAX_CHARACTERS_PER_ACCOUNT);
    }
    await retryScreen(); // servidor indisponível: o jogador decide tentar de novo
  }
}

const escHtml = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Lista os personagens da conta (um botão por slot ocupado) e, se houver vaga, o botão de criar. */
function selectScreen(token: string, lista: CharacterInfo[], max: number): Promise<CharacterInfo> {
  return new Promise((resolve) => {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);

    const s = mountScreen("Seus Portadores", "Escolha quem vai entrar no mundo.");
    const sair = () => { s.destroy(); style.remove(); };
    const rows = document.createElement("div");
    rows.className = "fc-list";
    for (const c of lista) {
      const classe = CLASS_DEFS[c.class]?.name ?? c.class;
      const row = document.createElement("div");
      row.className = "fc-row";
      row.innerHTML = `<div class="fc-info"><b></b><span></span></div>`;
      row.querySelector("b")!.textContent = c.name;
      row.querySelector("span")!.textContent = `${classe} · nível ${c.level}`;
      const play = document.createElement("button");
      play.type = "button";
      play.className = "fc-play";
      play.textContent = "Jogar";
      play.setAttribute("aria-label", `Jogar com ${c.name}`);
      play.onclick = () => { sair(); resolve(c); };
      row.append(play);
      rows.append(row);
    }
    s.panel.insertBefore(rows, s.msg);
    if (lista.length < max) {
      s.button(`Novo personagem (${lista.length} de ${max})`, "+", false, () => { sair(); void createScreen(token, () => ensureCharacter(token)).then(resolve); });
    }
    const del = document.createElement("button");
    del.type = "button";
    del.className = "fc-link";
    del.textContent = "Excluir um personagem";
    del.onclick = () => { sair(); void deleteScreen(token, lista).then(() => ensureCharacter(token)).then(resolve); };
    s.panel.insertBefore(del, s.msg);
    const out = document.createElement("button");
    out.type = "button";
    out.className = "fc-link";
    out.textContent = "Voltar ao login";
    out.onclick = () => logout();
    s.panel.insertBefore(out, s.msg);
  });
}

/** Exclusão: escolhe o personagem e digita o nome dele para confirmar. Resolve ao excluir ou ao voltar. */
function deleteScreen(token: string, lista: CharacterInfo[]): Promise<void> {
  return new Promise((resolve) => {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    const s = mountScreen("Excluir personagem", "É definitivo: nível, itens, baú, missões e anúncios do leilão se perdem.");
    const sair = () => { s.destroy(); style.remove(); resolve(); };
    let alvo: CharacterInfo | null = null;
    const input = document.createElement("input");
    input.className = "fc-input";
    input.maxLength = NAME_MAX;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = "Escolha acima";
    input.setAttribute("aria-label", "Nome do personagem a excluir");
    for (const c of lista) {
      s.button(`${escHtml(c.name)} · nível ${c.level}`, "&#10022;", false, () => {
        alvo = c;
        input.value = "";
        input.placeholder = `Digite: ${c.name}`;
        s.setMessage(`Para excluir, digite o nome ${c.name}.`);
        input.focus();
      });
    }
    s.panel.insertBefore(input, s.msg);
    s.button("Excluir para sempre", "&#10005;", false, async () => {
      if (!alvo) return s.setMessage("Escolha um personagem.");
      if (input.value.trim() !== alvo.name) return s.setMessage(`Digite exatamente: ${alvo.name}`);
      try {
        const res = await fetch(`${apiUrl}/api/character/excluir`, { method: "POST", headers: authHeaders(token), body: JSON.stringify({ id: alvo.id, nome: alvo.name }) });
        const body = await res.json().catch(() => ({}));
        if (res.status === 401) return logout();
        if (!res.ok) return s.setMessage(body.error ?? "Não foi possível excluir.");
        sair();
      } catch {
        s.setMessage("Servidor indisponível. Tente novamente.");
      }
    });
    s.button("Voltar", "&#8249;", true, sair);
  });
}

function retryScreen(): Promise<void> {
  return new Promise((resolve) => {
    const s = mountScreen("Conexão", "Não foi possível falar com o servidor.");
    s.button("Tentar novamente", "&#8635;", true, () => { s.destroy(); resolve(); });
  });
}

/** Criação de personagem. `voltar` (quando a conta já tem personagens) leva de volta à lista, no canto superior esquerdo. */
function createScreen(token: string, voltar?: () => Promise<CharacterInfo>): Promise<CharacterInfo> {
  return new Promise((resolve) => {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);

    const s = mountScreen("Crie seu Portador");

    const field = document.createElement("div");
    field.className = "fc-field";
    field.innerHTML = `<label class="fc-label" for="fc-name">Nome do personagem</label>`;
    const input = document.createElement("input");
    input.id = "fc-name";
    input.className = "fc-input";
    input.maxLength = NAME_MAX;
    input.placeholder = `${NAME_MIN} a ${NAME_MAX} caracteres`;
    input.autocomplete = "off";
    input.spellcheck = false;
    field.append(input);

    const clsWrap = document.createElement("div");
    clsWrap.className = "fc-field";
    clsWrap.innerHTML = `<span class="fc-label" id="fc-cls-l">Classe</span>`;
    const grid = document.createElement("div");
    grid.className = "fc-cls";
    grid.setAttribute("role", "radiogroup");
    grid.setAttribute("aria-labelledby", "fc-cls-l");
    let chosen: CharClass = PLAYABLE_CLASSES[0];
    for (const c of CLASSES) {
      const playable = PLAYABLE_CLASSES.includes(c.id);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fc-card";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(playable && c.id === chosen));
      b.disabled = !playable;
      b.innerHTML = `<b></b><span></span>`;
      b.querySelector("b")!.textContent = c.name;
      b.querySelector("span")!.textContent = playable ? c.role : "Em breve";
      b.onclick = () => {
        chosen = c.id;
        grid.querySelectorAll(".fc-card").forEach((el) => el.setAttribute("aria-checked", String(el === b)));
      };
      grid.append(b);
    }
    clsWrap.append(grid);

    s.panel.insertBefore(field, s.msg);
    s.panel.insertBefore(clsWrap, s.msg);

    const submit = async () => {
      const name = input.value.trim().replace(/\s+/g, " ");
      if (name.length < NAME_MIN || name.length > NAME_MAX) return s.setMessage(`O nome deve ter de ${NAME_MIN} a ${NAME_MAX} caracteres.`);
      s.setMessage("");
      try {
        const res = await fetch(`${apiUrl}/api/character`, { method: "POST", headers: authHeaders(token), body: JSON.stringify({ name, class: chosen }) });
        const body = await res.json().catch(() => ({}));
        if (res.status === 401) return logout();
        if (!res.ok) return s.setMessage(body.error ?? "Não foi possível criar o personagem.");
        s.destroy();
        style.remove();
        back?.remove();
        resolve(body.character as CharacterInfo);
      } catch {
        s.setMessage("Servidor indisponível. Tente novamente.");
      }
    };
    const go = s.button("Começar a jornada", "&#10022;", true, submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") go.click(); });

    const out = document.createElement("button");
    out.type = "button";
    out.className = "fc-link";
    out.textContent = "Desconectar";
    // proteção contra clique acidental: o 1º clique só arma; o 2º (em até 4 s) desconecta
    let saidaArmada: number | undefined;
    out.onclick = () => {
      if (saidaArmada === undefined) {
        out.textContent = "Clique de novo para sair";
        saidaArmada = window.setTimeout(() => { saidaArmada = undefined; out.textContent = "Desconectar"; }, 4000);
        return;
      }
      logout();
    };
    s.panel.insertBefore(out, s.msg);

    // atalho "Personagens" no canto superior esquerdo: volta à lista da conta sem recarregar a sessão (só se a conta já tem personagem)
    let back: HTMLButtonElement | null = null;
    if (voltar) {
      back = document.createElement("button");
      back.type = "button";
      back.className = "fc-back";
      back.setAttribute("aria-label", "Voltar à lista de personagens");
      back.innerHTML = "&#8249; Personagens";
      back.onclick = () => { back?.remove(); s.destroy(); style.remove(); resolve(voltar()); };
      document.body.append(back);
    }

    setTimeout(() => input.focus(), 900); // depois da animação de entrada
  });
}
