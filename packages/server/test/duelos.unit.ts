import assert from "node:assert/strict";
import {ZoneRoom} from "../src/rooms/ZoneRoom.js";
import {Player,Enemy,ZoneState} from "../src/rooms/entities.js";
import {ZONES} from "@frixep/shared";
const room:any=new ZoneRoom();room.setState(new ZoneState());room.zone=ZONES[4];room.t=100;
room.repo={inventoryRows:(i:any)=>structuredClone(i),saveInventoryPair:async()=>{}};
room.allow=()=>true;room.notify=()=>{};room.sendInv=()=>{};room.broadcast=()=>{};
const messages:any[]=[];
for(const id of ["a","b","c"]) {const p=new Player();p.name=id;p.charId=`personagem-${id}`;p.x=24;p.y=30;p.hp=p.maxHp=100;p.inv={iron:1000,equip:{},slots:[]};p.gear={af:{dodge:0,reflect:0},dr:0,crit:0,kit:{}};p.saveChain=Promise.resolve();room.state.players.set(id,p);room.clients.push({sessionId:id,send:(type:string,payload:any)=>messages.push({id,type,...payload})});}
const a=room.state.players.get("a"),b=room.state.players.get("b"),c=room.state.players.get("c");
const invite=(stake=100)=>{room.duelInvite({sessionId:"a"},{name:"b",stake});return [...room.duels.keys()][0];};
assert.equal(room.canPvpHit("a",b,"b"),false);
room.duelInvite({sessionId:"a"},{name:"b",stake:-1});assert.equal(room.duels.size,0);
room.duelInvite({sessionId:"a"},{name:"b",stake:1001});assert.equal(room.duels.size,0);
let id=invite();assert.ok(id);room.duelReply({sessionId:"a"},{id,accept:true});assert.equal(room.duels.get(id).active,false);
b.inv.equip={head:"changed"};room.updateDuels();assert.equal(room.duels.size,0);
id=invite();room.t+=26;room.duelReply({sessionId:"b"},{id,accept:true});assert.equal(room.duels.size,0);
id=invite();room.duelReply({sessionId:"b"},{id,accept:true});assert.equal(room.duels.get(id).active,true);
assert.equal(room.canPvpHit("a",b,"b"),true);assert.equal(room.canPvpHit("c",b,"b"),false);assert.equal(room.canPvpHit("a",c,"c"),false);
room.damagePlayer("b",b,100000,"a");assert.equal(b.hp,1);assert.equal(b.dead,false);assert.equal(a.inv.iron,1100);assert.equal(b.inv.iron,900);assert.equal(room.duels.size,0);
room.damagePlayer("b",b,100000,"a");assert.equal(b.hp,1);
id=invite(0);room.duelReply({sessionId:"b"},{id,accept:true});room.t+=181;room.updateDuels();assert.equal(room.duels.size,0);assert.equal(a.inv.iron,1100);
console.log("PASS: consentimento, expiração, equipamento, isolamento, aposta e término sem morte");

const dummy=new Enemy();dummy.kind="skeleton";dummy.maxHp=dummy.hp=10000;room.state.enemies.set("training_0",dummy);
room.damageEnemy("a","training_0",dummy,100000);assert.equal(dummy.hp,500);assert.notEqual(dummy.st,"dead");
const heal=new Enemy();heal.maxHp=10000;heal.hp=2000;room.state.enemies.set("training_3",heal);
room.healDummy("training_3",1000,"a");assert.equal(heal.hp,3000);
room.damageEnemy("a","training_3",heal,100000);assert.equal(heal.hp,3000);
console.log("PASS: boneco de dano imortal; boneco de cura recebe cura sem dano");

id=invite(100);room.duelReply({sessionId:"b"},{id,accept:true});
let changed=false;room.invOp({sessionId:"a"},()=>{changed=true;return {ok:true};});assert.equal(changed,false);
room.econOp({sessionId:"a"},null,null,()=>{changed=true;return {ok:true,msg:""};});assert.equal(changed,false);
await room.vaultOp({sessionId:"a"},()=>{changed=true;return {ok:true};});assert.equal(changed,false);
b.x=50;room.updateDuels();assert.equal(room.duels.size,0);assert.equal(a.inv.iron,1200);assert.equal(b.inv.iron,800);
console.log("PASS: mochila, comércio e baú bloqueados; fuga paga aposta ao adversário");
