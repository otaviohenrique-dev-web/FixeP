// Run from repository root with Node 22+. Seamless stone, garden and arena sand.
const {crc32,deflateSync}=require('node:zlib')
const fs=require('node:fs')
const data=Buffer.alloc(1025*552)
function random(a,b,c){
  let n=Math.imul(a+71,374761393)^Math.imul(b+19,668265263)^Math.imul(c+1,1274126177)
  n=Math.imul(n^(n>>>13),1274126177)
  return ((n^(n>>>16))>>>0)/4294967296
}
for(let id=0;id<48;id++){
  const garden=id>=16&&id<32,sand=id>=32
  const coverage=new Uint8Array(64*23)
  for(let y=0;y<46;y++)for(let x=0;x<64;x++){
    const a=(x-31.5)/32,b=(y-22.5)/23
    if(Math.abs(a)+Math.abs(b)>1)continue
    coverage[(y%23)*64+(x+32*Math.floor(y/23))%64]++
    const put=(rgb)=>data.set([rgb[0],rgb[1],rgb[2],255],(46*(id>>2)+y)*1025+1+4*(64*(id%4)+x))
    if(sand){
      const tone=random(x%16,y%16,200+id%16)*8-4
      const fleck=random(Math.floor(x/4),Math.floor(y/4),201)
      put((fleck>.89?[150,126,90]:[176,153,111]).map(v=>Math.round(v+tone)))
      continue
    }
    if(garden){
      // Manchas largas de dois verdes próximos e tufos pequenos; sem ruído pixel a pixel.
      const patch=random(Math.floor((x+(id%5))/7),Math.floor((y+(id%3))/5),210+id)
      let rgb=patch>.62?[99,122,58]:[91,114,55]
      const cx=Math.floor(x/6),cy=Math.floor(y/5),px=x-cx*6,py=y-cy*5
      const tuft=random(cx,cy,230+id)
      const inside=Math.abs(a)+Math.abs(b)<.86
      if(inside&&tuft>.58){
        if((py===1&&(px===1||px===3))||(py===2&&px===2))rgb=[130,153,70]
        else if(py===3&&px>=1&&px<=3)rgb=[70,92,46]
      }
      if(inside&&tuft<.025&&id%4===0){
        if(px===2&&py===2)rgb=[238,214,120]
        else if((Math.abs(px-2)===1&&py===2)||(px===2&&Math.abs(py-2)===1))rgb=[232,228,214]
      }
      put(rgb)
      continue
    }
    // Paralelepípedos 4x4 alinhados aos eixos isométricos, em fiadas desencontradas.
    const u=(a+b+1)/2*4, v=(b-a+1)/2*4
    const row=Math.min(3,Math.max(0,Math.floor(v))), shift=(row%2)*.5
    const uu=u+shift, cell=Math.floor(uu), fu=uu-cell, fv=v-Math.floor(v)
    const crosses=shift>0&&(cell<=0||cell>=4)
    const tone=random(((cell%4)+4)%4,row,crosses?7:11+id)
    const warm=random(((cell%4)+4)%4,row,crosses?9:300+id)
    if(fu<.09||fv<.11){put([122,110,95]);continue}
    let lum=Math.round(163+tone*22)
    if(fu<.24||fv<.28)lum+=15
    else if(fu>.84||fv>.82)lum-=13
    put([lum+8,lum-1,lum-(warm>.8?24:15)])
  }
  if(!coverage.every(n=>n===1))throw Error('Gap or overlap: '+id)
}
function uint(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,payload){
  const b=Buffer.concat([Buffer.from(name),payload])
  return Buffer.concat([uint(payload.length),b,uint(crc32(b))])
}
fs.writeFileSync('assets/tiles/brasalume_ground_tiles.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([uint(256),uint(552),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
]))
