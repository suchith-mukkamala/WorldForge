import type {Biome} from './engine';
import {rasterFace} from './depthTerrain';
import {shadeTerrainPixel,terrainPixel} from './terrainCellArt';

/** What the ground is made of, for the close-up texture pass. */
export type GroundKind='grass'|'meadow'|'leaf'|'sand'|'rock'|'snow'|'ash'|'mud'|
  'glowroot'|'crystal'|'none';

export function groundKind(biome:Biome,water:boolean):GroundKind{
  if(water)return 'none';
  switch(biome){
    case 'plains':return 'meadow';
    case 'forest':return 'leaf';
    case 'savanna':return 'grass';
    case 'taiga':return 'snow';
    case 'wetland':return 'mud';
    case 'wasteland':return 'sand';
    case 'volcanic':return 'ash';
    case 'mountain':case 'cave':return 'rock';
    default:return 'none';
  }
}

/** Underworld ground, by RealmBiome number: basalt, ember, lava, steam,
 * glowroot, crystal, chalk, sea. Lava and the sea keep their own look. */
const REALM_GROUND:readonly GroundKind[]=['rock','ash','none','rock','glowroot','crystal','sand','none'];
export const realmGroundKind=(biome:number):GroundKind=>REALM_GROUND[biome]??'none';

type Look={roughness:number;tufts:number;pebbles:number;flowers:number;blade:number};
const LOOKS:Record<GroundKind,Look>={
  meadow:{roughness:.16,tufts:.2,pebbles:.01,flowers:.025,blade:1.2},
  grass:{roughness:.18,tufts:.26,pebbles:.02,flowers:.006,blade:1.15},
  leaf:{roughness:.22,tufts:.1,pebbles:.015,flowers:.008,blade:.86},
  mud:{roughness:.14,tufts:.16,pebbles:.01,flowers:0,blade:1.1},
  sand:{roughness:.1,tufts:.02,pebbles:.05,flowers:0,blade:1.05},
  rock:{roughness:.2,tufts:.03,pebbles:.09,flowers:0,blade:1.08},
  snow:{roughness:.06,tufts:.04,pebbles:.025,flowers:0,blade:.9},
  ash:{roughness:.16,tufts:0,pebbles:.08,flowers:0,blade:1},
  glowroot:{roughness:.18,tufts:.22,pebbles:.01,flowers:.06,blade:1.1},
  crystal:{roughness:.14,tufts:0,pebbles:.1,flowers:0,blade:1},
  none:{roughness:0,tufts:0,pebbles:0,flowers:0,blade:1},
};
const PEBBLE=terrainPixel('#8f918a'),PEBBLE_LIT=terrainPixel('#b9b9ad');
const EMBER=terrainPixel('#c9653f');
const SHARD=terrainPixel('#7fd3d6'),SHARD_LIT=terrainPixel('#d6fbf4');
const SPORES=['#8ff0c8','#c6f58a','#7fd8f0'].map(terrainPixel);
const PETALS=['#e9d98a','#e6a8b0','#f1ede0','#b9a6dd'].map(terrainPixel);

/** Smallest cell, in raster pixels, that gets subdivided. Below this the
 * texture would only add noise. */
export const CLOSE_GROUND_MIN=5;

function hash(x:number,y:number,seed:number){
  let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(y|0,0x165667b1)^Math.imul(seed|0,0x9e3779b1);
  h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);
  return ((h^h>>>16)>>>0)/4294967296;
}

const corners=[{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}];
/** Split one ground cell's top face into smaller blocks with grass blades,
 * pebbles and flowers. Only the close-up raster calls this, so the map at
 * normal zoom is unchanged. Everything comes from a hash of the cell, so the
 * same ground looks the same on every repaint. */
export function paintGroundGrain(pixels:Uint32Array,width:number,height:number,
  ax:number,ay:number,ux:number,uy:number,vx:number,vy:number,
  color:number,kind:GroundKind,cellX:number,cellY:number,seed:number):void{
  const look=LOOKS[kind];
  if(!look.roughness)return;
  const size=Math.hypot(ux,uy);
  const n=size>=22?4:size>=10?3:2;
  const sux=ux/n,suy=uy/n,svx=vx/n,svy=vy/n;
  const sub=size/n,dims={width,height};
  const lift=Math.max(1,Math.round(sub*look.blade));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const gx=cellX*n+i,gy=cellY*n+j;
    const h=hash(gx,gy,seed),g=hash(gy,gx,seed^0x5bd1);
    const px=ax+i*sux+j*svx,py=ay+i*suy+j*svy;
    let shade=1+(h-.5)*look.roughness*(n===2?1.1:2);
    let fill=color;
    if(g<look.pebbles){
      fill=kind==='ash'&&h>.8?EMBER:kind==='crystal'?SHARD:PEBBLE;
      shade=1;
    }
    if(fill!==color||Math.abs(shade-1)>.015){
      corners[0].x=px;corners[0].y=py;
      corners[1].x=px+sux;corners[1].y=py+suy;
      corners[2].x=px+sux+svx;corners[2].y=py+suy+svy;
      corners[3].x=px+svx;corners[3].y=py+svy;
      rasterFace(dims,corners,pixels,fill===color?shadeTerrainPixel(color,shade):fill);
      if((fill===PEBBLE||fill===SHARD)&&sub>=3){
        const cx=Math.round(px+(sux+svx)/2),cy=Math.round(py+(suy+svy)/2)-1;
        // Crystal grit rises as a short bright shard instead of a flat stone.
        const rise=fill===SHARD?Math.max(1,Math.round(sub*.8)):0;
        for(let k=0;k<=rise;k++){
          const y=cy-k;
          if(cx>=0&&y>=0&&cx<width&&y<height)pixels[y*width+cx]=fill===SHARD&&k<rise?SHARD:
            fill===SHARD?SHARD_LIT:PEBBLE_LIT;
        }
      }
    }
    if(fill!==color||g>=look.pebbles+look.tufts)continue;
    // A blade: a thin upright stroke from the middle of the sub-cell.
    const r=hash(gx+7,gy+3,seed);
    const bx=Math.round(px+sux*(.2+h*.6)+svx*(.2+r*.6)),by=Math.round(py+suy*(.2+h*.6)+svy*(.2+r*.6));
    const tall=lift+(h>.6?1:0)+(kind==='mud'?1:0);
    const blade=shadeTerrainPixel(color,kind==='snow'?.82:1.16+h*.14);
    const petals=kind==='glowroot'?SPORES:PETALS;
    const tip=look.flowers&&g<look.pebbles+look.flowers?petals[Math.floor(h*petals.length)]:
      shadeTerrainPixel(color,1.3);
    const thick=sub>=7?2:1;
    for(let k=0;k<=tall;k++){
      const y=by-k;
      if(y<0||y>=height)continue;
      for(let t=0;t<thick;t++){
        const x=bx+t+(k>tall/2&&h>.5?1:0);
        if(x>=0&&x<width)pixels[y*width+x]=k===tall?tip:blade;
      }
    }
  }
}
