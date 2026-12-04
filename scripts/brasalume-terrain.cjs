// Rebuild the editable Tiled ground while keeping its object and collision layers intact.
const fs = require('node:fs')
const path = 'packages/server/data/mapas/brasalume.tmj'
const source = fs.readFileSync(path, 'utf8')
const map = JSON.parse(source)
const width = map.width
const houses = [
  [14,9,4,3],[14,17,3,3],[7,4,3,3],[7,12,3,3],
  [28,16,4,3],[33,16,3,3],[38,16,3,3],[31,8,3,3],[36,8,3,3],
  [7,29,3,3],[14,32,4,3],[7,36,3,3],
  [34,28,3,3],[39,28,3,3],[34,35,3,3],[39,35,3,3],
]
const road = new Set()
const add = (x,y) => road.add(y*width+x)
for(let y=0;y<48;y++)for(let x=0;x<48;x++){
  const main=(Math.abs(x-24)<=2||Math.abs(y-24)<=2)&&x>=1&&x<=46&&y<=46
  if(main||Math.hypot(x-24,y-24)<=7.6)add(x,y)
}
for(const y of [33,40])for(let x=27;x<=44;x++)add(x,y)
for(const [x,y,w,d] of houses){
  if(x<24){
    const row=y+d-1-Math.floor((d-1)/2)
    for(let xx=x+w;xx<=21;xx++)add(xx,row)
  }else{
    const col=x+Math.floor((w-1)/2)
    const end=y>=28?(y<35?33:40):21
    for(let yy=y+d;yy<=end;yy++)add(col,yy)
  }
}
const stone = (x,y) => {
  if(road.has(y*width+x))return true
  return houses.some(([hx,hy,w,d]) => x>=hx-1&&x<=hx+w&&y>=hy-1&&y<=hy+d)
}
let index=0
const output=source.replace(/("data"\s*:\s*\[)([\s\S]*?)(\])/,(_all,head,body,tail)=>{
  const values=body.replace(/\b\d+\b/g,number=>{
    const x=index%width,y=Math.floor(index/width)
    index++
    if(x<48&&y<48&&stone(x,y))return number
    // Muted earth with sparse grass replaces the large, uniform paved field.
    return String(17+((Math.imul(x+11,73)^Math.imul(y+29,151))>>>0)%16)
  })
  return head+values+tail
})
if(index!==width*map.height)throw Error(`Unexpected ground size: ${index}`)
fs.writeFileSync(path,output)
