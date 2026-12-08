import {describe,expect,it} from 'vitest';
import {blockProp,refineFoliage} from './blockModels';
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
