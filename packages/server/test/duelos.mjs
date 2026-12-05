// Convite real por nome: IDs do banco e nomes visíveis são diferentes.
import assert from "node:assert/strict";
import {Client} from "colyseus.js";
const server=process.env.SERVER??"http://localhost:2999";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check){for(let i=0;i<80;i++){if(check())return;await sleep(50);}assert.fail("Resposta do servidor não chegou");}
const rooms=new Set();
async function player(prefix){
 const {token}=await(await fetch(`${server}/auth/guest`,{method:"POST"})).json();
 const name=prefix+Math.random().toString(10).slice(2,9);
 const response=await fetch(`${server}/api/character`,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({name,class:"warrior"})});assert.ok(response.ok);
 const r=await new Client(server.replace(/^http/,"ws")).joinOrCreate("zone4",{token});rooms.add(r);
 const events=[],notices=[];
 r.onMessage("duel",m=>events.push(m));r.onMessage("notice",m=>notices.push(m.text));r.onMessage("*",()=>{});
 await until(()=>r.state?.players?.get(r.sessionId));
 const api=await(await fetch(`${server}/api/me`,{headers:{Authorization:`Bearer ${token}`}})).json();assert.notEqual(api.characters[0].id,name);
 return {r,name,events,notices};
}
try {
 const a=await player("DuA"),b=await player("DuB"),observer=await player("DuC");
 a.r.send("duel_invite",{name:`  ${b.name.toUpperCase()}  `,stake:0});
 await until(()=>a.events.some(e=>e.state==="pending")&&b.events.some(e=>e.state==="pending"));
 const invite=b.events.find(e=>e.state==="pending");assert.equal(invite.recipient,true);assert.equal(invite.from,a.name);assert.equal(invite.to,b.name);assert.equal(invite.stake,0);
 assert.equal(invite.challenger.name,a.name);assert.equal(invite.challenger.cls,"warrior");
 assert.equal(invite.challenger.poder,a.r.state.players.get(a.r.sessionId).poder);
 let inspected;a.r.onMessage("inspect_res",m=>inspected=m);a.r.send("inspect",{name:a.name});await until(()=>inspected);
 assert.deepEqual(invite.challenger,inspected);
 assert.equal(a.events.find(e=>e.state==="pending").challenger,undefined);
 assert.equal(a.events.find(e=>e.state==="pending").recipient,false);assert.equal(observer.events.length,0);
 observer.r.send("duel_reply",{id:invite.id,accept:true});await sleep(150);assert.ok(!b.events.some(e=>e.state==="active"));
 b.r.send("duel_reply",{id:invite.id,accept:true});
 await until(()=>a.events.some(e=>e.state==="active")&&b.events.some(e=>e.state==="active"));
 assert.equal(a.events.find(e=>e.state==="active").opponent,b.r.sessionId);
 rooms.delete(b.r);await b.r.leave(true);await until(()=>a.events.some(e=>e.state==="ended"));
 a.r.send("duel_invite",{name:"JogadorInexistente",stake:0});await until(()=>a.notices.some(n=>n.includes("não encontrado")));
 console.log("PASS: convite por nome chega aos dois clientes, só o convidado aceita, e destino ausente gera aviso");
} finally {for(const r of rooms)try{await r.leave(true);}catch{}}
