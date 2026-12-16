import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld,isWorld,type World} from './engine';
import {CHAPTER_YEARS,inviteStoryteller,isChronicle,romanNumeral,stageFate} from './storyteller';
import {compactWorld,readSavedWorld} from './storage';
import {traitValue} from './genetics';

const told=(seed:number,years:number)=>advanceWorld(createWorld({seed,size:'small',genetics:true,storyteller:true}),years);

describe('the Storyteller',()=>{
  const world=told(9,2*CHAPTER_YEARS);

  it('writes a chapter at the turn of each age',()=>{
    expect(world.chronicle?.map(c=>[c.number,c.from,c.year])).toEqual([[1,0,25],[2,25,50]]);
    for(const c of world.chronicle!){
      expect(c.title.length).toBeGreaterThan(5);
      expect(c.text).toMatch(/souls/);
      expect(c.text).not.toMatch(/—/);
      expect(c.text).not.toMatch(/\. [a-z]/);
    }
    expect(world.events.some(e=>/Chapter II/.test(e.message))).toBe(true);
    expect(isWorld(world)).toBe(true);
  });

  it('tells the same story for the same seed',()=>{
    expect(told(9,2*CHAPTER_YEARS).chronicle).toEqual(world.chronicle);
  });

  it('stays silent in worlds without it',()=>{
    const plain=advanceWorld(createWorld({seed:9,size:'small',genetics:true}),CHAPTER_YEARS);
    expect(plain.chronicle).toBeUndefined();
  });

  it('survives a save and rejects a damaged chronicle',()=>{
    expect(readSavedWorld(compactWorld(world))?.chronicle).toEqual(world.chronicle);
    expect(isChronicle([{number:1,from:0,year:25,title:'x',text:'y',moments:[],population:3,fate:{kind:'flood',text:''}}])).toBe(false);
    expect(isWorld({...world,chronicle:[{...world.chronicle![0],year:-1}]})).toBe(false);
  });

  it('can be invited into an older world',()=>{
    const old=advanceWorld(createWorld({seed:12,size:'small'}),30);
    const invited=inviteStoryteller(old);
    expect(invited.settings.storyteller).toBe(true);
    expect(invited.events.at(-1)?.message).toMatch(/year 50/);
    expect(advanceWorld(invited,20).chronicle?.[0]).toMatchObject({number:1,from:25,year:50});
  });
});

describe('turns of fate',()=>{
  const base=()=>structuredClone(told(44,CHAPTER_YEARS)) as World;

  it('a long winter hurts the cold-intolerant most and empties stores',()=>{
    const w=base(),before=new Map(w.agents.map(a=>[a.id,a.health]));
    const stores=w.settlements.map(s=>s.stores);
    stageFate(w,'winter');
    // Compare people in the same health band so the floor of 6 does not hide losses.
    const people=w.agents.filter(a=>a.genome&&before.get(a.id)!>60)
      .map(a=>({cold:traitValue(a.genome!,'cold'),loss:before.get(a.id)!-a.health}))
      .sort((a,b)=>a.cold-b.cold);
    expect(people.length).toBeGreaterThan(20);
    const quarter=Math.floor(people.length/4),mean=(xs:typeof people)=>xs.reduce((n,x)=>n+x.loss,0)/xs.length;
    expect(mean(people.slice(0,quarter))).toBeGreaterThan(mean(people.slice(-quarter))+2);
    expect(w.agents.every(a=>a.health>=6)).toBe(true);
    expect(w.settlements.every((s,i)=>s.stores<=stores[i])).toBe(true);
    expect(isWorld(w)).toBe(true);
  });

  it('a fever seeds a real outbreak in the biggest town',()=>{
    const w=base(),sick=w.agents.filter(a=>a.disease?.stage==='incubating').length;
    expect(stageFate(w,'fever')).toMatch(/came to/);
    expect(w.agents.filter(a=>a.disease?.stage==='incubating').length).toBeGreaterThan(sick);
    expect(isWorld(w)).toBe(true);
  });

  it('bountiful years fill the granaries',()=>{
    const w=base(),stores=w.settlements.map(s=>s.stores);
    stageFate(w,'bounty');
    expect(w.settlements.every((s,i)=>s.stores===Math.min(100,stores[i]+40))).toBe(true);
    expect(isWorld(w)).toBe(true);
  });

  it('numbers chapters in roman numerals',()=>{
    expect([1,4,9,14,40,90,2026].map(romanNumeral)).toEqual(['I','IV','IX','XIV','XL','XC','MMXXVI']);
  });
});
