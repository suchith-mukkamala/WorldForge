import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld,isWorld,type Agent,type World} from './engine';
import {GENE_LOCI} from './genetics';
import {CROSS_PEOPLE_FERTILITY,checkSpeciation,cladeFertility,cladeName,isClades,
  type Clade} from './speciation';
import {compactWorld,readSavedWorld} from './storage';

/** Two towns of humans far apart; the eastern group carries much more cold
 * tolerance than the western one. */
function splitWorld(gap=.25):World{
  const world=structuredClone(createWorld({seed:81,size:'small',genetics:true}));
  const template=world.agents.find(a=>a.species==='human')!;
  const town=(id:number,x:number,y:number)=>({...structuredClone(world.settlements[0]??{
    id,species:'human',name:'',x,y,founded:0,population:0,stores:0,emptyYears:0}),
  id,species:'human' as const,name:id===1?'Westfold':'Eastmere 3',x,y});
  world.settlements=[town(1,4,10),town(2,40,10)];
  const cold=GENE_LOCI.indexOf('cold');
  const people:Agent[]=[];
  for(let i=0;i<140;i++){
    const east=i>=90;
    const genome=structuredClone(template.genome!);
    genome.loci[cold]=east?[1+gap,1+gap]:[1,1];
    people.push({...structuredClone(template),id:1000+i,x:east?40+(i%3):4+(i%3),y:10+(i%4),genome});
  }
  world.agents=people;
  world.lineage=people.map(a=>({id:a.id,species:a.species,ancestry:a.ancestry,genes:a.genes,
    genome:a.genome,born:a.born,generation:0,children:[],partnerIds:[]}));
  world.nextAgentId=2000;
  world.year=20;
  return world;
}

describe('v2.45: speciation',()=>{
  it('splits off a distant community whose genes have drifted',()=>{
    const world=splitWorld();
    checkSpeciation(world);
    expect(world.clades).toHaveLength(1);
    const clade=world.clades![0];
    expect(clade.name).toBe('Frost Humans of Eastmere');
    expect(clade.mark).toEqual({locus:'cold',high:true});
    expect(world.agents.filter(a=>a.clade===clade.id)).toHaveLength(50);
    expect(world.agents.filter(a=>a.clade===undefined)).toHaveLength(90);
    expect(world.lineage.filter(r=>r.clade===clade.id)).toHaveLength(50);
    expect(world.events.at(-1)!.message).toContain('Frost Humans of Eastmere');
  });

  it('saves and validates peoples in a real world',()=>{
    const world=structuredClone(advanceWorld(createWorld({seed:81,size:'small',genetics:true}),12));
    const humans=world.agents.filter(a=>a.species==='human').slice(0,10);
    world.clades=[{id:1,species:'human',name:'Frost Humans of Westfold',founded:world.year,
      origin:{x:humans[0].x,y:humans[0].y},traits:GENE_LOCI.map(()=>1),mark:{locus:'cold',high:true}}];
    const records=new Map(world.lineage.map(r=>[r.id,r]));
    for(const a of humans){a.clade=1;records.get(a.id)!.clade=1;}
    expect(isWorld(world)).toBe(true);
    expect(readSavedWorld(compactWorld(world))).toEqual(world);
    const stray=structuredClone(world);
    stray.agents.find(a=>a.clade===1)!.clade=77;
    expect(isWorld(stray)).toBe(false);
    const wrong=structuredClone(world);
    wrong.clades![0].species='elf';
    expect(isWorld(wrong)).toBe(false);
    const plain=structuredClone(world);
    plain.settings={...plain.settings,genetics:false};
    expect(isWorld(plain)).toBe(false);
  });

  it('leaves communities alone while their genes stay close',()=>{
    const world=splitWorld(.01);
    checkSpeciation(world);
    expect(world.clades).toBeUndefined();
  });

  it('only checks every ten years and only in genetics worlds',()=>{
    const off=splitWorld();off.year=21;
    checkSpeciation(off);
    expect(off.clades).toBeUndefined();
    const plain=splitWorld();plain.settings={...plain.settings,genetics:false};
    checkSpeciation(plain);
    expect(plain.clades).toBeUndefined();
  });

  it('marks a people extinct when its last member dies',()=>{
    const world=splitWorld();
    checkSpeciation(world);
    const id=world.clades![0].id;
    world.agents=world.agents.filter(a=>a.clade!==id);
    world.year=30;
    checkSpeciation(world);
    expect(world.clades![0].extinct).toBe(30);
  });

  it('makes children rarer between peoples',()=>{
    const a={species:'human' as const},b={species:'human' as const,clade:3};
    expect(cladeFertility(a,a)).toBe(1);
    expect(cladeFertility(a,b)).toBe(CROSS_PEOPLE_FERTILITY);
    expect(cladeFertility(a,{species:'elf'})).toBe(1);
    expect(cladeName({clades:[]},a)).toBe('Humans');
  });

  it('rejects malformed peoples',()=>{
    const world=splitWorld();
    checkSpeciation(world);
    const good=world.clades!;
    expect(isClades(good)).toBe(true);
    expect(isClades([{...good[0],parent:99}])).toBe(false);
    expect(isClades([{...good[0],traits:[1]}] as Clade[])).toBe(false);
    expect(isClades([{...good[0],name:''}])).toBe(false);
  });
});
