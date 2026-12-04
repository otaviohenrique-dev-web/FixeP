// Rebuild the editable Tiled ground while keeping its object and collision layers intact.
const fs = require('node:fs')
const path = 'packages/server/data/mapas/brasalume.tmj'
const source = fs.readFileSync(path, 'utf8')
const map = JSON.parse(source)
const width = map.width
if(width!==120||map.height!==120)throw Error('Brasalume precisa de 120x120 tiles')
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
// Main avenues span the whole Tiled map. Curves and smaller junction squares
// leave room for future houses, gardens and props between the districts.
const avenues = [
  {radius:2.3,points:[[3,60],[17,60],[31,58],[44,59],[60,60],[77,61],[92,58],[106,60],[117,60]]},
  {radius:2.3,points:[[60,3],[59,17],[62,31],[59,45],[60,60],[59,76],[61,91],[58,105],[60,117]]},
  {radius:1.8,points:[[24,24],[30,29],[43,31],[60,31],[78,29],[94,33],[108,37],[110,55],[96,60]]},
  {radius:1.8,points:[[24,24],[25,42],[24,60],[30,78],[37,96],[60,96],[78,97],[94,96],[99,78],[96,60]]},
  {radius:1.4,points:[[24,60],[39,68],[59,76],[77,76],[99,78]]},
  {radius:1.4,points:[[43,31],[44,45],[44,59],[39,68]]},
  {radius:1.4,points:[[78,29],[77,45],[77,61],[77,76],[78,97]]},
  {radius:1.2,points:[[108,37],[113,33],[116,29]]},
  {radius:1.2,points:[[37,96],[28,104],[17,107]]},
  {radius:1.2,points:[[94,96],[106,103],[116,106]]},
  {radius:1.2,points:[[60,31],[54,22],[46,16],[42,5]]},
  {radius:1.2,points:[[60,96],[68,106],[72,116]]},
]
const squares = [[60,60,9],[24,60,4.5],[60,31,4.5],[96,60,4.5],[60,96,4.5],[94,33,3.5],[94,96,3.5],[37,96,3.5]]
function distanceToSegment(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
}
const newRoad=(x,y)=>squares.some(([cx,cy,r])=>Math.hypot(x-cx,y-cy)<=r)
  ||avenues.some(({radius,points})=>points.some((p,i)=>i>0&&distanceToSegment(x,y,points[i-1],p)<=radius))
// The arena is a paved courtyard with a sand duel ring and a separate dummy lane.
// A short west entrance joins the existing avenue at x=77.
const arena=(x,y)=>{
  if(x>=81&&x<=96&&y>=40&&y<=53)return 'sand'
  if(x>=99&&x<=104&&y>=40&&y<=53)return 'sand'
  if(x>=79&&x<=106&&y>=37&&y<=56)return 'stone'
  if(x>=77&&x<=78&&y>=45&&y<=49)return 'stone'
  return null
}
const stone = (x,y) => {
  if(arena(x,y)==='stone')return true
  if(newRoad(x,y))return true
  if(x>=48||y>=48)return false
  if(road.has(y*width+x))return true
  return houses.some(([hx,hy,w,d]) => x>=hx-1&&x<=hx+w&&y>=hy-1&&y<=hy+d)
}
let index=0
const output=source.replace(/("data"\s*:\s*\[)([\s\S]*?)(\])/,(_all,head,body,tail)=>{
  const values=body.replace(/\b\d+\b/g,number=>{
    const x=index%width,y=Math.floor(index/width)
    index++
    if(arena(x,y)==='sand')return String(33+((Math.imul(x+11,73)^Math.imul(y+29,151))>>>0)%16)
    if(stone(x,y))return Number(number)<=16?number:String(1+((Math.imul(x+11,73)^Math.imul(y+29,151))>>>0)%16)
    // Muted earth with sparse grass replaces the large, uniform paved field.
    return String(17+((Math.imul(x+11,73)^Math.imul(y+29,151))>>>0)%16)
  })
  return head+values+tail
})
if(index!==width*map.height)throw Error(`Unexpected ground size: ${index}`)
fs.writeFileSync(path,output)
