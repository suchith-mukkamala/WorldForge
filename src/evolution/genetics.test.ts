import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld,isWorld,stepWorld,type Genes} from './engine';
import {inheritedGenes} from './family';
import {CONDITIONS,GENE_LOCI,climateExposure,climateStrain,conditionStatus,expressedGenes,
  founderGenome,geneticEffects,inheritGenome,isGenome,traitValue,type Genome} from './genetics';
import {compactWorld,readSavedWorld} from './storage';

const human={human:1,elf:0,dwarf:0,demon:0};
const genes:Genes={vigor:1.12,curiosity:.86,fertility:1.01,social:.93};
const variance=(values:number[])=>{
  const mean=values.reduce((s,v)=>s+v,0)/values.length;
  return values.reduce((s,v)=>s+(v-mean)**2,0)/values.length;
};
const effects=(genome:Genome)=>geneticEffects({genome});
const withVariants=(genome:Genome,first:number,second:number):Genome=>
  ({...genome,variants:[first,second]});

describe('v2.41: diploid genetics',()=>{
  it('keeps a founder\'s expressed genes and builds a valid genome',()=>{
    const genome=founderGenome(9,14,genes,human);
    expect(isGenome(genome)).toBe(true);
    expect(genome.loci).toHaveLength(GENE_LOCI.length);
    const expressed=expressedGenes(genome);
    for(const key of Object.keys(genes) as (keyof Genes)[])
      expect(expressed[key]).toBeCloseTo(genes[key],2);
    expect(founderGenome(9,14,genes,human)).toEqual(genome);
    expect(founderGenome(9,15,genes,human)).not.toEqual(genome);
  });

  it('passes one copy of each gene from each parent',()=>{
    const mother=founderGenome(3,1,genes,human),father=founderGenome(3,2,genes,human);
    let fromParents=0,total=0;
    for(let id=10;id<210;id++){
      const child=inheritGenome(3,id,mother,father);
      expect(isGenome(child)).toBe(true);
      GENE_LOCI.forEach((_,i)=>{
        total+=2;
        if(mother.loci[i].includes(child.loci[i][0]))fromParents++;
        if(father.loci[i].includes(child.loci[i][1]))fromParents++;
      });
    }
    // Only the occasional mutation produces a new allele.
    expect(fromParents/total).toBeGreaterThan(.88);
    expect(fromParents/total).toBeLessThan(1);
  });

  it('keeps variation alive where blended inheritance averages it away',()=>{
    let genomes=Array.from({length:120},(_,i)=>founderGenome(5,i+1,
      {vigor:.7+(i%7)*.1,curiosity:1,fertility:1,social:1},human));
    let blended=genomes.map(g=>expressedGenes(g));
    const start=variance(blended.map(g=>g.vigor));
    let id=1000,n=1;
    const rand=()=>{n=(n*1103515245+12345)%2147483648;return n/2147483648;};
    for(let generation=0;generation<25;generation++){
      genomes=genomes.map((_,i)=>inheritGenome(5,id++,genomes[i],
        genomes[(i*37+generation*11+1)%genomes.length]));
      blended=blended.map((_,i)=>inheritedGenes(blended[i],
        blended[(i*37+generation*11+1)%blended.length],rand));
    }
    const diploid=variance(genomes.map(g=>traitValue(g,'vigor')));
    const averaged=variance(blended.map(g=>g.vigor));
    expect(diploid).toBeGreaterThan(start*.4);
    expect(averaged).toBeLessThan(diploid*.5);
  });

  it('hides recessive conditions in carriers and reveals them in about a quarter of their children',()=>{
    const bit=1<<CONDITIONS.findIndex(c=>c.id==='brittleBones');
    const base=founderGenome(1,1,genes,human);
    const carrier=withVariants(base,bit,0);
    expect(conditionStatus(carrier,'brittleBones')).toBe('carrier');
    expect(effects(carrier).recovery).toBeCloseTo(effects(withVariants(base,0,0)).recovery);
    let affected=0;
    for(let id=100;id<1100;id++)
      if(conditionStatus(inheritGenome(2,id,carrier,carrier),'brittleBones')==='affected')affected++;
    expect(affected/1000).toBeGreaterThan(.19);
    expect(affected/1000).toBeLessThan(.31);
    expect(effects(withVariants(base,bit,bit)).recovery)
      .toBeLessThan(effects(carrier).recovery*.75);
  });

  it('gives marsh blood carriers plague protection and two copies a short life',()=>{
    const bit=1<<CONDITIONS.findIndex(c=>c.id==='marshBlood');
    const base=withVariants(founderGenome(1,4,genes,human),0,0);
    const one=effects(withVariants(base,bit,0)),two=effects(withVariants(base,bit,bit));
    expect(one.immunity).toBeGreaterThan(effects(base).immunity);
    expect(two.lifespan).toBeLessThan(effects(base).lifespan);
    expect(two.drain(.2)).toBeGreaterThan(0);
  });

  it('strains people whose tolerance does not match the climate',()=>{
    const hardy=geneticEffects({genome:founderGenome(1,7,genes,{human:0,elf:0,dwarf:1,demon:0})});
    const fiery=geneticEffects({genome:founderGenome(1,8,genes,{human:0,elf:0,dwarf:0,demon:1})});
    expect(climateStrain(fiery,climateExposure('taiga'))).toBeGreaterThan(climateStrain(hardy,climateExposure('taiga')));
    expect(climateStrain(hardy,climateExposure('savanna'))).toBeGreaterThan(climateStrain(fiery,climateExposure('savanna')));
    expect(geneticEffects({}).fertility).toBe(1);
  });
});

describe('v2.41: genetics worlds',()=>{
  it('leaves worlds without genetics untouched',()=>{
    const world=advanceWorld(createWorld({seed:61,size:'small'}),3);
    expect(world.agents.every(a=>a.genome===undefined)).toBe(true);
    expect(world.geneHistory).toBeUndefined();
  });

  it('gives every founder a genome and passes genomes to children',()=>{
    const start=createWorld({seed:62,size:'small',genetics:true});
    expect(start.agents.every(a=>isGenome(a.genome))).toBe(true);
    expect(start.lineage.every(r=>isGenome(r.genome))).toBe(true);
    expect(start.geneHistory?.[0].year).toBe(0);
    const later=advanceWorld(start,40);
    expect(isWorld(later)).toBe(true);
    const children=later.agents.filter(a=>a.parents);
    expect(children.length).toBeGreaterThan(0);
    for(const child of children){
      expect(isGenome(child.genome)).toBe(true);
      expect(child.genes).toEqual(expressedGenes(child.genome!));
    }
    expect(later.geneHistory!.at(-1)!.year).toBe(40);
    expect(readSavedWorld(compactWorld(later))).toEqual(later);
  });

  it('is deterministic',()=>{
    const a=advanceWorld(createWorld({seed:63,size:'small',genetics:true}),15);
    const b=advanceWorld(createWorld({seed:63,size:'small',genetics:true}),15);
    expect(a.agents.map(x=>x.genome)).toEqual(b.agents.map(x=>x.genome));
  });

  it('rejects malformed genomes and gene history',()=>{
    const world=stepWorld(createWorld({seed:64,size:'small',genetics:true}));
    expect(isWorld(world)).toBe(true);
    const badAllele=structuredClone(world);
    badAllele.agents[0].genome!.loci[0]=[3,1];
    expect(isWorld(badAllele)).toBe(false);
    const badMask=structuredClone(world);
    badMask.agents[0].genome!.variants=[2**CONDITIONS.length,0];
    expect(isWorld(badMask)).toBe(false);
    const stray=structuredClone(createWorld({seed:64,size:'small'}));
    stray.geneHistory=world.geneHistory;
    expect(isWorld(stray)).toBe(false);
  });
});
