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
    if(garden||sand){
      const grain=random(x%16,y%16,200+id%16)
      const fleck=random(Math.floor(x/4),Math.floor(y/4),201)
      const tone=grain*8-4
      const grass=garden&&fleck>.72&&grain>.38
      const rgb=sand
        ? (fleck>.89?[133+tone,112+tone,79+tone]:[159+tone,137+tone,98+tone])
        : (grass?[91+tone,103+tone,73+tone]:[119+tone,106+tone,83+tone])
      data.set([Math.round(rgb[0]),Math.round(rgb[1]),Math.round(rgb[2]),255],(46*(id>>2)+y)*1025+1+4*(64*(id%4)+x))
      continue
    }
    // Fewer, larger stones keep the 64x46 pixel-art tile legible at game zoom.
    const u=(b+a+1)*2.35,v=(b-a+1)*2.35
    let first=Infinity,second=Infinity,tone,dx,dy,moss
    for(let i=Math.floor(u)-2;i<=Math.floor(u)+2;i++)
      for(let j=Math.floor(v)-2;j<=Math.floor(v)+2;j++){
        const p=(i+6)%6,q=(j+6)%6
        // Only interior stones vary. Every edge has identical neighbors.
        const seed=p>0&&p<5&&q>0&&q<5?id:0
        const rand=k=>random(p,q,seed*5+k)
        const h=u-i-.5+(rand(0)-.5)*.46,k=v-j-.5+(rand(1)-.5)*.46
        const d=Math.hypot(h,k)*.65+Math.max(Math.abs(h),Math.abs(k))*.35
        if(d<first){
          second=first; first=d; tone=rand(2); dx=h; dy=k; moss=rand(3)
        }else second=Math.min(second,d)
      }
    const noise=random(x,y,100),gap=second-first+noise*.028
    const shade=gap<.12?91:154+tone*30+(gap<.24?(dx+dy<0?18:-20):0)
    const n=shade+Math.floor(noise*5)-2
    const green=moss<.09&&gap<.19&&noise>.32
    data.set(green?[112,112,76,255]:[n+9,n,n-9,255],(46*(id>>2)+y)*1025+1+4*(64*(id%4)+x))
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
