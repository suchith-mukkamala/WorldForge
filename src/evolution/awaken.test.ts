import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld,isWorld} from './engine';
import {awakenGenetics} from './genetics';
import {compactWorld,readSavedWorld} from './storage';

describe('awakening genes in an older world',()=>{
  const old=advanceWorld(createWorld({seed:44,size:'small',genetics:false}),15);

  it('gives every living person a genome without changing their traits',()=>{
    const awake=awakenGenetics(old);
    expect(old.settings.genetics).toBeFalsy();
    expect(awake.settings.genetics).toBe(true);
    expect(awake.agents.length).toBe(old.agents.length);
    awake.agents.forEach((a,i)=>{
      expect(a.genome).toBeTruthy();
      expect(a.genes).toEqual(old.agents[i].genes);
    });
    expect(awake.events.at(-1)?.message).toMatch(/Genes awakened/);
    expect(isWorld(awake)).toBe(true);
    expect(awakenGenetics(awake)).toBe(awake);
  });

  it('keeps running and saves after awakening',()=>{
    const later=advanceWorld(awakenGenetics(old),25);
    expect(isWorld(later)).toBe(true);
    expect(later.agents.every(a=>a.genome)).toBe(true);
    const restored=readSavedWorld(compactWorld(later));
    expect(restored&&isWorld(restored)).toBe(true);
  });
});
