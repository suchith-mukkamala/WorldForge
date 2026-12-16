import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld,isWorld} from './engine';
import {CHAPTER_YEARS,figureOfTheAge,isChronicle,setStorytellerMood,stageFate} from './storyteller';
import {compactWorld,readSavedWorld} from './storage';

describe('the Storyteller\'s moods and legends',()=>{
  const world=advanceWorld(createWorld({seed:9,size:'small',genetics:true,storyteller:true}),2*CHAPTER_YEARS);

  it('names a figure of the age who really did something then',()=>{
    const named=world.chronicle!.filter(c=>c.figure);
    expect(named.length).toBeGreaterThan(0);
    for(const c of named){
      const record=world.lineage.find(r=>r.id===c.figure!.id)!;
      expect(record).toBeDefined();
      expect(c.figure!.year).toBeGreaterThan(c.from);
      expect(c.figure!.year).toBeLessThanOrEqual(c.year);
      expect(record.moments?.some(m=>m.year===c.figure!.year&&['founding','awakening','divine','discovery'].includes(m.kind))).toBe(true);
      expect(c.figure!.deed).not.toMatch(/^(Helped found|Founded) .* \d+\.$| as Citizen/);
      expect(c.figure!.deed).not.toMatch(/^(Came of age|Chose )/);
    }
    expect(figureOfTheAge(world,0,CHAPTER_YEARS)).toEqual(world.chronicle![0].figure);
  });

  it('remembers its mood through a save and rejects a bad one',()=>{
    const harsh=setStorytellerMood(world,'harsh');
    expect(harsh.settings.storytellerMood).toBe('harsh');
    expect(harsh.events.at(-1)?.message).toMatch(/harsh/);
    expect(setStorytellerMood(harsh,'harsh')).toBe(harsh);
    expect(readSavedWorld(compactWorld(harsh))?.settings.storytellerMood).toBe('harsh');
    expect(isWorld({...harsh,settings:{...harsh.settings,storytellerMood:'cruel' as never}})).toBe(false);
    expect(isChronicle([{...world.chronicle![0],figure:{id:1,name:'x',deed:5,year:1}}])).toBe(false);
  });

  it('brings more hardship when harsh than when gentle',()=>{
    const hard=(mood:'gentle'|'harsh')=>{
      let n=0;
      for(const seed of [3,5,7,11,13]){
        const w=advanceWorld(createWorld({seed,size:'small',genetics:true,storyteller:true,storytellerMood:mood}),4*CHAPTER_YEARS);
        n+=(w.chronicle??[]).filter(c=>c.fate?.kind==='winter'||c.fate?.kind==='fever').length;
        expect((w.chronicle??[]).some(c=>c.fate?.kind==='fever')&&mood==='gentle').toBe(false);
      }
      return n;
    };
    expect(hard('harsh')).toBeGreaterThan(hard('gentle'));
  },240_000);

  it('keeps the old fate test working under any mood',()=>{
    expect(stageFate(structuredClone(world),'omen')).toMatch(/\w/);
  });
});

describe('how the Chronicle retells a deed',()=>{
  it('keeps ages and drops town numbers',async()=>{
    const {figureOfTheAge}=await import('./storyteller');
    const base=createWorld({seed:2,size:'small',storyteller:true});
    const record=(id:number,text:string,kind:'awakening'|'founding')=>({...base.lineage[0],id,moments:[{year:5,kind,text}]});
    const one=(text:string,kind:'awakening'|'founding')=>figureOfTheAge({...base,lineage:[record(1,text,kind)]},0,25)?.deed;
    expect(one('Their innate gift awakened naturally at age 40.','awakening')).toBe('Awakened an innate gift at age 40.');
    expect(one('Helped found Riverwatch 3.','founding')).toBe('Helped found Riverwatch.');
    expect(one('Chosen to lead Westmere as Citizen Council.','founding')).toBe('Chosen to lead Westmere.');
  });
});
