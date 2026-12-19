import {describe,expect,it} from 'vitest';
import {createWorld} from './engine';
import {exposedRock} from './strataRock';
import {underworldMap} from './underworld';
import {insideWorld,realmShape,worldShape} from './worldOutline';

describe('the world\'s irregular outline',()=>{
  for(const layout of ['archipelago','continents','varied','classic'] as const){
    it('keeps every bit of land with a shelf of sea, and trims the corners ('+layout+')',()=>{
      const world=createWorld({seed:7,size:'small',layout});
      const shape=worldShape(world),{width,height}=world;
      world.tiles.forEach((tile,i)=>{if(tile.biome!=='water')expect(shape[i]).toBe(1);});
      const corners=[0,width-1,(height-1)*width,height*width-1];
      const trimmed=corners.filter(i=>shape[i]===0&&world.tiles[i].biome==='water');
      expect(trimmed.length).toBeGreaterThan(0);
      const kept=shape.reduce((n,v)=>n+v,0);
      expect(kept).toBeLessThan(width*height);
      expect(kept).toBeGreaterThan(width*height*.5);
      expect(worldShape({...world,tiles:[...world.tiles]})).toEqual(shape);
      expect(insideWorld(world,-1,3)).toBe(false);
    });
  }

  it('builds cliff walls along the rim rather than two straight sides',()=>{
    const world=createWorld({seed:7,size:'small',layout:'archipelago'});
    const flat=(x:number,y:number)=>({x:x*10-y*10,y:x*5+y*5});
    const rim=exposedRock(world,1,1,40,7,'surface',flat,worldShape(world));
    const straight=exposedRock(world,1,1,40,7,'surface',flat);
    const columns=rim.flatMap(edge=>edge.columns);
    expect(columns.length).toBeGreaterThan(straight.flatMap(edge=>edge.columns).length);
    const orders=columns.map(c=>c.order);
    expect(new Set(orders).size).toBeGreaterThan(10);
  });

  it('keeps every Underworld town, road and shaft inside its outline',()=>{
    const world=createWorld({seed:7,size:'small',layout:'archipelago',volcanicWorld:true});
    const map=underworldMap(world)!;
    expect(map).toBeDefined();
    const shape=realmShape(map);
    for(const cell of [...map.towns.map(t=>t.index),...map.roads,...map.houses.keys(),...map.links.map(l=>l.cell)])
      expect(shape[cell]).toBe(1);
    expect(shape[0]+shape[map.width-1]).toBeLessThan(2);
  });
});
