import {describe,expect,it} from 'vitest';
import {blockBuilding,blockProp,refineFoliage,refineMasonry} from './blockModels';
import {COSTS,type Building} from './construction';
import {SCENE_LIGHT,TIMES_OF_DAY} from './sceneLighting';
import {CLOSE_GROUND_MIN,groundKind,paintGroundGrain,type GroundKind} from './closeGround';
import {terrainPixel} from './terrainCellArt';

const paint=(size:number,kind:GroundKind,cellX=3,cellY=5)=>{
  const width=80,height=80,base=terrainPixel('#5f8a52');
  const pixels=new Uint32Array(width*height).fill(base);
  paintGroundGrain(pixels,width,height,40,20,size,size/2,-size,size/2,base,kind,cellX,cellY,11);
  return {pixels,base};
};

describe('v2.43: close-up ground',()=>{
  it('maps every biome to a ground kind and leaves water alone',()=>{
    expect(groundKind('plains',false)).toBe('meadow');
    expect(groundKind('mountain',false)).toBe('rock');
    expect(groundKind('plains',true)).toBe('none');
    expect(groundKind('water',true)).toBe('none');
  });

  it('textures a cell the same way every time',()=>{
    const first=paint(16,'meadow'),second=paint(16,'meadow');
    expect(second.pixels).toEqual(first.pixels);
    expect(first.pixels.some(p=>p!==first.base)).toBe(true);
    expect(paint(16,'meadow',4,5).pixels).not.toEqual(first.pixels);
  });

  it('leaves water untouched',()=>{
    const {pixels,base}=paint(16,'none');
    expect(pixels.every(p=>p===base)).toBe(true);
    expect(CLOSE_GROUND_MIN).toBeGreaterThan(2);
  });
});

describe('v2.43: refined trees',()=>{
  it('splits leaf cubes into half-size cubes and keeps the same footprint',()=>{
    const oak=blockProp('oak',2,'Growth' as never);
    const fine=refineFoliage(oak);
    expect(fine.scale).toBe(.5);
    expect(fine.key).not.toBe(oak.key);
    expect(fine.faces.length).toBeGreaterThan(oak.faces.length*2);
    const extent=(model:typeof oak,axis:'x'|'z')=>
      Math.max(...model.faces.map(f=>f[axis]+1))*(model.scale??1);
    expect(extent(fine,'z')).toBeGreaterThanOrEqual(extent(oak,'z')-.01);
    expect(extent(fine,'z')).toBeLessThanOrEqual(extent(oak,'z')+.51);
    expect(refineFoliage(oak)).toBe(fine);
  });

  it('leaves models without leaves as they are',()=>{
    const boulder=blockProp('boulder',1);
    expect(refineFoliage(boulder)).toBe(boulder);
  });
});

describe('v2.44: refined buildings',()=>{
  it('splits a house into half-size cubes with shaded courses',()=>{
    const house:Building={id:1,type:'house',x:4,y:4,culture:'human',stage:'complete',condition:100,
      progress:100,started:0,spent:{...COSTS.house.materials},labor:COSTS.house.labor};
    const model=blockBuilding(house,0);
    const fine=refineMasonry(model);
    expect(fine.scale).toBe(.5);
    expect(new Set(fine.faces.map(f=>f.color)).size)
      .toBeGreaterThan(new Set(model.faces.map(f=>f.color)).size);
    // Same footprint: the half-size feet span twice as many cells.
    const span=(feet:readonly {x:number}[])=>Math.max(...feet.map(f=>f.x))-Math.min(...feet.map(f=>f.x))+1;
    expect(span(fine.feet)).toBe(span(model.feet)*2);
    expect(refineMasonry(model)).toBe(fine);
  });
});

describe('v2.44: scene lighting',()=>{
  it('defines every time of day, with shadows by day and glows at night',()=>{
    for(const time of TIMES_OF_DAY)expect(SCENE_LIGHT[time]).toBeDefined();
    expect(SCENE_LIGHT.noon.tint).toBeUndefined();
    expect(SCENE_LIGHT.noon.glow).toBe(0);
    expect(SCENE_LIGHT.night.glow).toBe(1);
    // Morning light comes from the other side of evening light.
    expect(Math.sign(SCENE_LIGHT.morning.shadow!.lean)).toBe(-Math.sign(SCENE_LIGHT.evening.shadow!.lean));
  });
});
