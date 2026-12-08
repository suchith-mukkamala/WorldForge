import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld,type World} from './engine';
import {generateTopography,topographyForWorld} from './topography';

describe('height map of a world saved without one',()=>{
  it('stays the same object as years pass, so the camera does not reset',()=>{
    const {topography:_,...rest}=createWorld({seed:5,size:'small'});
    const old:World=rest;
    const first=topographyForWorld(old);
    const later=advanceWorld(old,3);
    expect(later.tiles).not.toBe(old.tiles);
    expect(later.topography).toBeUndefined();
    expect(topographyForWorld(later)).toBe(first);
    expect(first.heights).toEqual(generateTopography(old.width,old.height,old.tiles,old.settings.seed).heights);
  });
  it('makes a new map when the land itself changes',()=>{
    const {topography:_,...rest}=createWorld({seed:6,size:'small'});
    const old:World=rest;
    const first=topographyForWorld(old);
    const i=old.tiles.findIndex(t=>t.biome!=='water');
    const edited:World={...old,tiles:old.tiles.map((t,j)=>j===i?{...t,biome:'water'}:t)};
    expect(topographyForWorld(edited)).not.toBe(first);
  });
});
