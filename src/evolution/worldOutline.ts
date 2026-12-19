import type {Biome} from './engine';

/** Soft, seeded ocean horizon around the playable square simulation grid.
 * Land is NEVER masked: existing citizens, cities and resources remain visible
 * even in old saves that placed them near an edge. Only peripheral open water
 * disappears into the scene's ocean-colored background. */
export function visibleCoastTile(x:number,y:number,width:number,height:number,
  biome:Biome,seed:number):boolean{
  if(biome!=='water')return true;
  const dx=(x+.5-width/2)/(width*.5),dy=(y+.5-height/2)/(height*.5);
  const angle=Math.atan2(dy,dx);
  const roughness=.065*Math.sin(angle*5+seed*.013)+
    .055*Math.cos(angle*9-seed*.007)+.027*Math.sin(angle*17+seed*.003);
  return Math.hypot(dx,dy)<.91+roughness;
}

type ShapeWorld={width:number;height:number;tiles:readonly {biome:Biome}[];settings:{seed:number}};
const SHELF=2;
const shapes=new WeakMap<object,Uint8Array>();
let lastShape:{width:number;height:number;seed:number;land:Uint8Array;mask:Uint8Array}|undefined;

/** Which tiles belong to the visible world. The world is drawn as an
 * irregular, roughly round piece of land and sea rather than the full
 * rectangle of the simulation grid: a seeded wobbly ellipse, widened so that
 * every bit of land keeps a shelf of shallow water around it. Land is never
 * cut off, so old saves with towns near an edge still show everything. */
export function worldShape(world:ShapeWorld):Uint8Array{
  const cached=shapes.get(world.tiles);
  if(cached)return cached;
  const {width,height,tiles}=world,seed=world.settings.seed;
  const land=new Uint8Array(tiles.length);
  for(let i=0;i<tiles.length;i++)land[i]=tiles[i].biome==='water'?0:1;
  const last=lastShape;
  if(last&&last.width===width&&last.height===height&&last.seed===seed&&
    last.land.length===land.length&&last.land.every((v,i)=>v===land[i])){
    shapes.set(world.tiles,last.mask);
    return last.mask;
  }
  const mask=new Uint8Array(tiles.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(visibleCoastTile(x,y,width,height,'water',seed)){mask[i]=1;continue;}
    search:for(let dy=-SHELF;dy<=SHELF;dy++)for(let dx=-SHELF;dx<=SHELF;dx++){
      const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=width||ny>=height||Math.abs(dx)+Math.abs(dy)>SHELF+1)continue;
      if(land[ny*width+nx]){mask[i]=1;break search;}
    }
  }
  lastShape={width,height,seed,land,mask};
  shapes.set(world.tiles,mask);
  return mask;
}
/** Whether a tile is part of the visible world. Points off the grid are not. */
export function insideWorld(world:ShapeWorld,x:number,y:number):boolean{
  const tx=Math.floor(x),ty=Math.floor(y);
  if(tx<0||ty<0||tx>=world.width||ty>=world.height)return false;
  return worldShape(world)[ty*world.width+tx]===1;
}

type RealmShapeMap={width:number;height:number;seed:number;towns:readonly {index:number}[];
  roads:ReadonlySet<number>;houses:ReadonlyMap<number,unknown>;links:readonly {cell:number}[]};
const realmShapes=new WeakMap<object,Uint8Array>();
/** The Underworld's outline: a wobbly ellipse like the surface's, widened so
 * every town, house, road and shaft keeps solid ground around it. */
export function realmShape(map:RealmShapeMap):Uint8Array{
  const cached=realmShapes.get(map);
  if(cached)return cached;
  const {width,height}=map,seed=map.seed^0x5bd1;
  const mask=new Uint8Array(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)
    if(visibleCoastTile(x,y,width,height,'water',seed))mask[y*width+x]=1;
  const keep=[...map.towns.map(t=>t.index),...map.roads,...map.houses.keys(),...map.links.map(l=>l.cell)];
  const reach=3;
  for(const cell of keep){
    const cx=cell%width,cy=Math.floor(cell/width);
    for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++){
      const x=cx+dx,y=cy+dy;
      if(x>=0&&y>=0&&x<width&&y<height&&Math.abs(dx)+Math.abs(dy)<=reach+1)mask[y*width+x]=1;
    }
  }
  realmShapes.set(map,mask);
  return mask;
}
