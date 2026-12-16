import {describe,expect,it} from 'vitest';
import {createWorld} from './engine';
import {cachedSurfaceGrid,primeSurfaceGrid,surfaceGrid} from './surfaceGrid';

describe('surface grid from the terrain worker',()=>{
  it('is reused by the page instead of being built again',()=>{
    const built=surfaceGrid(createWorld({seed:31,size:'small'}));
    // A copy, as it arrives from the worker, for a fresh world of the same land.
    const copy=structuredClone(built),page=createWorld({seed:31,size:'small'});
    expect(cachedSurfaceGrid(page)).toBeUndefined();
    primeSurfaceGrid(page,copy);
    expect(cachedSurfaceGrid(page)).toBe(copy);
    expect(surfaceGrid(page)).toBe(copy);
    expect(copy.ground).toEqual(built.ground);
  });
  it('keeps the grid it has when the worker sends another copy',()=>{
    const page=createWorld({seed:34,size:'small'});
    const first=structuredClone(surfaceGrid(createWorld({seed:34,size:'small'})));
    const second=structuredClone(first);
    expect(primeSurfaceGrid(page,first)).toBe(first);
    // Swapping in each copy made the page redraw the land without end.
    expect(primeSurfaceGrid(page,second)).toBe(first);
    expect(cachedSurfaceGrid(page)).toBe(first);
  });
  it('ignores a grid of the wrong size',()=>{
    const small=surfaceGrid(createWorld({seed:32,size:'small'}));
    const other=createWorld({seed:33,size:'medium'});
    primeSurfaceGrid(other,structuredClone(small));
    expect(cachedSurfaceGrid(other)).toBeUndefined();
  });
});
