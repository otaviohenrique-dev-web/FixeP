export let duelOpponent: string | null = null;
type Send = (type: string, payload: unknown) => void;
let dialog: HTMLDialogElement | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
function close() { if(timer)clearInterval(timer);dialog?.remove();dialog=null; }
function panel(title:string) {
  close();const d=document.createElement("dialog");dialog=d;
  d.style.cssText="color:#ecdfbf;background:#101b29;border:2px solid #c9a45c;border-radius:12px;padding:24px;width:min(360px,80vw);font-family:Georgia;box-shadow:0 10px 80px #000";
  const h=document.createElement("h2");h.textContent=title;d.append(h);document.body.append(d);d.showModal();return d;
}
function button(d:HTMLElement,label:string,fn:()=>void) {const b=document.createElement("button");b.textContent=label;b.style.cssText="margin:12px 8px 0 0;padding:10px;cursor:pointer";b.onclick=fn;d.append(b);}
export function openDuelOffer(name:string,send:Send) {
  const d=panel(`Desafiar ${name}`),text=document.createElement("p");text.textContent="Cada jogador aposta o mesmo valor. O vencedor recebe a aposta do adversário. Use zero para um duelo amistoso.";d.append(text);
  const label=document.createElement("label");label.textContent="Aposta em Tostões ";const amount=document.createElement("input");amount.type="number";amount.min="0";amount.max="1000000000";amount.step="1";amount.value="0";label.append(amount);d.append(label);
  const slider=document.createElement("input");slider.type="range";slider.min="0";slider.max="10000";slider.value="0";slider.style.width="100%";slider.setAttribute("aria-label","Aposta em Tostões");slider.oninput=()=>amount.value=slider.value;amount.oninput=()=>slider.value=amount.value;d.append(slider);
  button(d,"Enviar desafio",()=>{const stake=Number(amount.value);if(!Number.isSafeInteger(stake)||stake<0||stake>1e9){amount.reportValidity();return;}send("duel_invite",{name,stake});close();});button(d,"Cancelar",close);
}
export function duelEvent(m:{id:string;state:string;from?:string;to?:string;stake?:number;recipient?:boolean;ms?:number;text?:string;opponent?:string},send:Send) {
  if(m.state==="active")duelOpponent=m.opponent??null;
  if(m.state==="ended")duelOpponent=null;
  if(m.state==="pending") {
    const d=panel(m.recipient?`Duelo de ${m.from}`:`Convite para ${m.to}`),p=document.createElement("p");p.textContent=`Aposta de cada jogador: ${m.stake} Tostões. Equipamento alterado cancela o convite.`;d.append(p);
    const countdown=document.createElement("p"),end=Date.now()+25000;d.append(countdown);
    const update=()=>{countdown.textContent=`Expira em ${Math.max(0,Math.ceil((end-Date.now())/1000))}s`;if(Date.now()>=end)close();};update();timer=setInterval(update,250);
    if(m.recipient)button(d,"Aceitar duelo",()=>send("duel_reply",{id:m.id,accept:true}));
    const cancel=()=>{send("duel_reply",{id:m.id,accept:false});close();};button(d,m.recipient?"Recusar":"Cancelar convite",cancel);d.oncancel=e=>{e.preventDefault();cancel();};
  } else {const d=panel(m.state==="active"?"Duelo iniciado":"Duelo encerrado"),p=document.createElement("p");p.textContent=m.text??"";d.append(p);button(d,"Continuar",close);if(m.state==="active")setTimeout(()=>{if(dialog===d)close();},1800);}
}
