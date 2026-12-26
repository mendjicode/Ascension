// Zone membership is estimated from existing callouts and the transparency of
// the supplied minimap. Flooding follows visible passages rather than drawing
// rectangular hit boxes through walls and empty space.
export function buildZoneGrid(alpha,width,height,blocks){
  const n=width*height,ids=new Int16Array(n).fill(-1),queue=new Int32Array(n)
  if(alpha.length!==n||!blocks.length)return ids
  const walkable=i=>alpha[i]>48
  const seeds=[]
  let head=0,tail=0
  for(let id=0;id<blocks.length;id++){
    for(const p of blocks[id].points){
      if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue
      const x=Math.max(0,Math.min(width-1,Math.round(p.x*(width-1))))
      const y=Math.max(0,Math.min(height-1,Math.round(p.y*(height-1))))
      let best=-1,dist=Infinity
      // Most callouts are already on a visible surface. Snap occasional labels
      // in voids to the closest actual map pixel, not to an arbitrary rectangle.
      const r=Math.ceil(Math.max(width,height)*.045)
      for(let yy=Math.max(0,y-r);yy<=Math.min(height-1,y+r);yy++){
        for(let xx=Math.max(0,x-r);xx<=Math.min(width-1,x+r);xx++){
          const i=yy*width+xx,d=(x-xx)**2+(y-yy)**2
          if(walkable(i)&&d<dist){best=i;dist=d}
        }
      }
      seeds.push({x,y,id})
      if(best>=0&&ids[best]<0){ids[best]=id;queue[tail++]=best}
    }
  }
  while(head<tail){
    const i=queue[head++],x=i%width,y=Math.floor(i/width),id=ids[i]
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue
      const xx=x+dx,yy=y+dy
      if(xx<0||xx>=width||yy<0||yy>=height)continue
      const j=yy*width+xx
      if(ids[j]>=0||!walkable(j))continue
      if(dx&&dy&&!walkable(y*width+xx)&&!walkable(yy*width+x))continue
      ids[j]=id;queue[tail++]=j
    }
  }
  // An isolated platform may have no seed; associate it with the closest
  // callout. Transparent pixels always remain outside every zone.
  for(let i=0;i<n;i++)if(ids[i]<0&&walkable(i)){
    const x=i%width,y=Math.floor(i/width)
    let dist=Infinity
    for(const p of seeds){
      const d=(p.x-x)**2+(p.y-y)**2
      if(d<dist){dist=d;ids[i]=p.id}
    }
  }
  return ids
}

// A CORS-independent fallback: assign every coordinate to the nearest
// callout. The renderer clips the resulting colors to the original image's
// transparency using compositing, which does not require pixel read access.
export function buildNearestZoneGrid(width,height,blocks){
  const ids=new Int16Array(width*height).fill(-1)
  const seeds=blocks.flatMap((b,id)=>b.points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))
    .map(p=>({x:p.x*(width-1),y:p.y*(height-1),id})))
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let best=Infinity
    for(const p of seeds){
      const d=(p.x-x)**2+(p.y-y)**2
      if(d<best){best=d;ids[y*width+x]=p.id}
    }
  }
  return ids
}

export function paintZoneGrid(ids,alpha,width,height,colors,active=-1){
  const out=new Uint8ClampedArray(width*height*4)
  for(let i=0;i<ids.length;i++){
    const id=ids[i],color=colors[id]
    if(id<0||!color)continue
    const x=i%width,y=Math.floor(i/width),o=i*4
    const edge=(x>0&&ids[i-1]!==id)||(x<width-1&&ids[i+1]!==id)||
      (y>0&&ids[i-width]!==id)||(y<height-1&&ids[i+width]!==id)
    const hovered=active===id,dimmed=active>=0&&!hovered
    const hatch=((x+y)%11)<3
    const fill=edge?(hovered?255:dimmed?170:246):(hatch?(hovered?230:dimmed?130:200):(hovered?150:dimmed?65:108))
    const bright=edge?.26:hatch?.12:0
    out[o]=Math.round(color[0]+(255-color[0])*bright)
    out[o+1]=Math.round(color[1]+(255-color[1])*bright)
    out[o+2]=Math.round(color[2]+(255-color[2])*bright)
    out[o+3]=Math.round(fill*(alpha?alpha[i]/255:1))
  }
  return out
}
