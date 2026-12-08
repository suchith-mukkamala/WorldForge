/** Diploid genetics.
 *
 * Every person carries two copies of each gene: one from each parent. A child
 * receives one randomly chosen copy from each parent, so variation survives
 * from generation to generation instead of being averaged away. Mutation adds
 * small new differences, and conditions can hide in carriers for generations.
 *
 * Randomness comes from a hash of the world seed, the child's id and the gene,
 * never from the world RNG. Worlds without `settings.genetics` never get a
 * genome, and every effect below is exactly neutral for a person without one.
 */
import type {Agent,Ancestry,Biome,Genes,Species,World} from './engine';

/** Quantitative traits. Each allele is a number around 1; a person's trait is
 * the average of their two alleles. The first four are the original genes. */
export const GENE_LOCI=['vigor','curiosity','fertility','social',
  'cold','heat','longevity','immunity','stature'] as const;
export type GeneLocus=typeof GENE_LOCI[number];

export const LOCUS_INFO:Record<GeneLocus,{name:string;low:string;high:string;about:string}>={
  vigor:{name:'Vigor',low:'Sickly',high:'Hardy',about:'Recovery from hunger, wounds and illness.'},
  curiosity:{name:'Curiosity',low:'Homebound',high:'Restless',about:'How often someone wanders and explores.'},
  fertility:{name:'Fertility',low:'Few children',high:'Many children',about:'Chance of children each year with a partner.'},
  social:{name:'Sociability',low:'Solitary',high:'Gregarious',about:'How readily someone courts and makes friends.'},
  cold:{name:'Cold tolerance',low:'Shivers',high:'Frost-hardy',about:'Less strain in cold lands, a little more in hot ones.'},
  heat:{name:'Heat tolerance',low:'Wilts',high:'Sun-hardy',about:'Less strain in hot lands, a little more in cold ones.'},
  longevity:{name:'Longevity',low:'Short-lived',high:'Long-lived',about:'Longer life, at the cost of a slightly hungrier body.'},
  immunity:{name:'Immunity',low:'Vulnerable',high:'Resistant',about:'Resists catching plague and suffers less from it.'},
  stature:{name:'Stature',low:'Small',high:'Large',about:'Large bodies forage and heal better but need more food.'},
};

export type ConditionMode='recessive'|'dominant'|'balanced';
export type ConditionId='brittleBones'|'marshBlood'|'barrenLine'|'nightBlind'|
  'shakingSickness'|'paleSkin'|'keenSenses'|'ironGut'|'longLine';
export type ConditionInfo={id:ConditionId;name:string;mode:ConditionMode;
  kind:'harmful'|'helpful'|'mixed';
  /** Chance that a founder carries the variant on each of their two copies. */
  founderFrequency:number;
  effect:string;carrierEffect?:string};

/** Order is part of the save format: bit i of a variant mask is CONDITIONS[i]. */
export const CONDITIONS:readonly ConditionInfo[]=[
  {id:'brittleBones',name:'Brittle bones',mode:'recessive',kind:'harmful',founderFrequency:.08,
    effect:'Heals far more slowly from hunger, wounds and illness.'},
  {id:'marshBlood',name:'Marsh blood',mode:'balanced',kind:'mixed',founderFrequency:.06,
    carrierEffect:'One copy protects against plague.',
    effect:'Two copies cause wasting blood: steady harm and a much shorter life.'},
  {id:'barrenLine',name:'Barren line',mode:'recessive',kind:'harmful',founderFrequency:.09,
    effect:'Rarely has children.'},
  {id:'nightBlind',name:'Night blindness',mode:'recessive',kind:'harmful',founderFrequency:.1,
    effect:'Gathers noticeably less food.'},
  {id:'shakingSickness',name:'Shaking sickness',mode:'dominant',kind:'harmful',founderFrequency:.01,
    effect:'A late-onset illness. Health declines steadily after the middle of life.'},
  {id:'paleSkin',name:'Pale skin',mode:'recessive',kind:'mixed',founderFrequency:.09,
    effect:'Suffers badly in heat but copes a little better with cold.'},
  {id:'keenSenses',name:'Keen senses',mode:'dominant',kind:'helpful',founderFrequency:.04,
    effect:'Finds more food when foraging.'},
  {id:'ironGut',name:'Iron gut',mode:'dominant',kind:'helpful',founderFrequency:.05,
    effect:'Needs less food to stay strong.'},
  {id:'longLine',name:'Long line',mode:'recessive',kind:'helpful',founderFrequency:.12,
    effect:'Lives noticeably longer.'},
];
export const CONDITION_INFO=Object.fromEntries(CONDITIONS.map(c=>[c.id,c])) as
  Record<ConditionId,ConditionInfo>;

/** `loci[i]` holds the two alleles of GENE_LOCI[i]. `variants` holds one bit
 * mask per chromosome copy; a set bit carries that condition's variant. */
export type Genome={v:1;loci:[number,number][];variants:[number,number]};
export type ConditionStatus='affected'|'carrier';

const ALLELE_MIN=.4,ALLELE_MAX=1.6;
const MUTATION_RATE=.08,MUTATION_SIZE=.12,NEW_VARIANT_RATE=.0015;

/** Species starting points for the new traits. The original four genes keep
 * their existing founder values. */
const SPECIES_BASE:Record<Species,Partial<Record<GeneLocus,number>>>={
  human:{cold:.98,heat:1.02,longevity:1,immunity:1,stature:1},
  elf:{cold:1.02,heat:.96,longevity:1.04,immunity:1.04,stature:.98},
  dwarf:{cold:1.14,heat:.9,longevity:1,immunity:1,stature:.9},
  demon:{cold:.84,heat:1.22,longevity:1,immunity:1.05,stature:1.06},
};

const mix=(n:number)=>{
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
};
/** A stream of deterministic numbers in [0,1) for one person. */
function stream(seed:number,id:number,salt:number){
  let n=mix(mix(seed^0x5bd1e995)^Math.imul(id+1,0x27d4eb2d)^Math.imul(salt+1,0x165667b1));
  return ()=>{n=mix(n+0x9e3779b9);return n/4294967296;};
}
const round3=(n:number)=>Math.round(n*1000)/1000;
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const allele=(n:number)=>round3(clamp(n,ALLELE_MIN,ALLELE_MAX));

/** A genome for someone with no parents in the archive: a founder, a summoned
 * person, a newcomer or a custom mortal. Their four expressed genes stay
 * exactly as they were; only the hidden pair behind each one is chosen. */
export function founderGenome(seed:number,id:number,genes:Genes,ancestry:Ancestry):Genome{
  const rand=stream(seed,id,1);
  const loci=GENE_LOCI.map((locus,index):[number,number]=>{
    if(index<4){
      const value=genes[locus as keyof Genes];
      const spread=Math.min((rand()-.5)*.3,value-ALLELE_MIN,ALLELE_MAX-value);
      return [allele(value+spread),allele(value-spread)];
    }
    const base=(Object.keys(ancestry) as Species[]).reduce((sum,s)=>
      sum+ancestry[s]*(SPECIES_BASE[s][locus]??1),0);
    return [allele(base+(rand()-.5)*.4),allele(base+(rand()-.5)*.4)];
  });
  let first=0,second=0;
  CONDITIONS.forEach((c,bit)=>{
    if(rand()<c.founderFrequency)first|=1<<bit;
    if(rand()<c.founderFrequency)second|=1<<bit;
  });
  return {v:1,loci,variants:[first,second]};
}

/** One copy of every gene from each parent, chosen independently per gene. */
export function inheritGenome(seed:number,childId:number,mother:Genome,father:Genome):Genome{
  const rand=stream(seed,childId,2);
  const pass=(n:number)=>rand()<MUTATION_RATE?
    allele(n+(rand()+rand()-1)*MUTATION_SIZE):n;
  const loci=GENE_LOCI.map((_,index):[number,number]=>[
    pass(mother.loci[index][rand()<.5?0:1]),
    pass(father.loci[index][rand()<.5?0:1])]);
  const passVariants=(parent:Genome)=>{
    let mask=0;
    CONDITIONS.forEach((_,bit)=>{
      const fromCopy=parent.variants[rand()<.5?0:1];
      if(fromCopy&(1<<bit)||rand()<NEW_VARIANT_RATE)mask|=1<<bit;
    });
    return mask;
  };
  return {v:1,loci,variants:[passVariants(mother),passVariants(father)]};
}

export const traitValue=(genome:Genome,locus:GeneLocus)=>{
  const [a,b]=genome.loci[GENE_LOCI.indexOf(locus)];
  return round3((a+b)/2);
};
/** The four original genes as the rest of the simulation reads them. */
export function expressedGenes(genome:Genome):Genes{
  const value=(locus:keyof Genes)=>round3(clamp(traitValue(genome,locus),.55,1.45));
  return {vigor:value('vigor'),curiosity:value('curiosity'),
    fertility:value('fertility'),social:value('social')};
}
export function variantCopies(genome:Genome,condition:ConditionId):0|1|2{
  const bit=1<<CONDITIONS.findIndex(c=>c.id===condition);
  return (((genome.variants[0]&bit)?1:0)+((genome.variants[1]&bit)?1:0)) as 0|1|2;
}
export function conditionStatus(genome:Genome,condition:ConditionId):ConditionStatus|null{
  const copies=variantCopies(genome,condition);
  if(!copies)return null;
  const mode=CONDITION_INFO[condition].mode;
  if(mode==='dominant'||copies===2)return 'affected';
  return 'carrier';
}
export function conditionsOf(genome:Genome){
  return CONDITIONS.map(c=>({info:c,status:conditionStatus(genome,c.id)}))
    .filter((c):c is {info:ConditionInfo;status:ConditionStatus}=>c.status!==null);
}

/** Everything the yearly step needs, computed once per genome. */
export type GeneticEffects={
  /** Multiplies health recovery. */recovery:number;
  /** Multiplies food value gathered. */forage:number;
  /** Multiplies food the body burns. */metabolism:number;
  /** Multiplies the chance of children. */fertility:number;
  /** Multiplies lifespan. */lifespan:number;
  /** Lowers plague infection and harm; 1 is neutral. */immunity:number;
  cold:number;heat:number;heatStress:number;coldStress:number;
  /** Yearly health lost to a condition, by fraction of lifespan lived. */
  drain:(ageRatio:number)=>number;
};
const NEUTRAL:GeneticEffects={recovery:1,forage:1,metabolism:1,fertility:1,lifespan:1,
  immunity:1,cold:1,heat:1,heatStress:1,coldStress:1,drain:()=>0};
const effectCache=new WeakMap<Genome,GeneticEffects>();

export function geneticEffects(a:Pick<Agent,'genome'>):GeneticEffects{
  const genome=a.genome;
  if(!genome)return NEUTRAL;
  const cached=effectCache.get(genome);
  if(cached)return cached;
  const has=(id:ConditionId)=>conditionStatus(genome,id);
  const stature=traitValue(genome,'stature'),longevity=traitValue(genome,'longevity');
  const marsh=variantCopies(genome,'marshBlood');
  const shaking=has('shakingSickness')==='affected';
  const effects:GeneticEffects={
    recovery:Math.pow(stature,.3)*(has('brittleBones')==='affected'?.68:1),
    forage:Math.sqrt(stature)*(has('nightBlind')==='affected'?.84:1)*
      (has('keenSenses')?1.1:1),
    metabolism:Math.pow(stature,.75)*(1+(longevity-1)*.18)*(has('ironGut')?.93:1),
    fertility:has('barrenLine')==='affected'?.3:1,
    lifespan:Math.pow(longevity,.6)*(has('longLine')==='affected'?1.12:1)*(marsh===2?.7:1),
    immunity:clamp(traitValue(genome,'immunity')+(marsh===1?.3:0),.5,1.8),
    cold:traitValue(genome,'cold'),heat:traitValue(genome,'heat'),
    heatStress:has('paleSkin')==='affected'?1.7:1,
    coldStress:has('paleSkin')==='affected'?.85:1,
    drain:ageRatio=>(marsh===2?1.4:0)+(shaking&&ageRatio>.5?2.4:0),
  };
  effectCache.set(genome,effects);
  return effects;
}

/** How cold or hot a place is, 0 to 1. Climate worlds blend in the local
 * temperature; others use the biome alone. */
const BIOME_CLIMATE:Record<Biome,[cold:number,heat:number]>={
  plains:[.15,.2],forest:[.2,.1],mountain:[.7,0],cave:[.35,0],wasteland:[.1,.75],
  volcanic:[0,.95],water:[0,0],taiga:[.85,0],wetland:[.1,.4],savanna:[0,.75]};
export function climateExposure(biome:Biome,temperature?:number):[cold:number,heat:number]{
  const [c,h]=BIOME_CLIMATE[biome];
  if(temperature===undefined)return [c,h];
  return [(c+clamp((.5-temperature)*2,0,1))/2,(h+clamp((temperature-.5)*2,0,1))/2];
}
/** 0 for someone suited to the place, rising toward 1 or more for a poor fit. */
export function climateStrain(effects:GeneticEffects,exposure:[number,number]):number{
  const [c,h]=exposure;
  return 2.6*c*Math.max(0,1.15-effects.cold)*effects.coldStress+
    2.6*h*Math.max(0,1.15-effects.heat)*effects.heatStress+
    h*Math.max(0,effects.cold-.95)+c*Math.max(0,effects.heat-.95);
}

export function isGenome(value:unknown):value is Genome{
  if(!value||typeof value!=='object')return false;
  const g=value as Genome;
  const limit=2**CONDITIONS.length;
  return g.v===1&&Array.isArray(g.loci)&&g.loci.length===GENE_LOCI.length&&
    g.loci.every(pair=>Array.isArray(pair)&&pair.length===2&&
      pair.every(n=>Number.isFinite(n)&&n>=ALLELE_MIN&&n<=ALLELE_MAX))&&
    Array.isArray(g.variants)&&g.variants.length===2&&
    g.variants.every(m=>Number.isInteger(m)&&m>=0&&m<limit);
}

/** Gives everyone alive a genome. Used for new worlds and for people created
 * outside of birth (summons, newcomers, a custom mortal). */
export function materializeGenomes(world:World){
  if(!world.settings.genetics)return;
  let records:Map<number,World['lineage'][number]>|undefined;
  for(const a of world.agents){
    if(a.genome)continue;
    a.genome=founderGenome(world.settings.seed,a.id,a.genes,a.ancestry);
    a.genes=expressedGenes(a.genome);
    records??=new Map(world.lineage.map(r=>[r.id,r]));
    const record=records.get(a.id);
    if(record){record.genome=a.genome;record.genes={...a.genes};}
  }
}

/** A yearly snapshot of each species' gene pool, kept for the Evolution panel. */
export type GenePoolSample={year:number;
  species:Partial<Record<Species,{count:number;means:number[];spread:number[];variants:number[]}>>};
const HISTORY_EVERY=5,HISTORY_LIMIT=240;

export function genePool(agents:readonly Agent[],species?:Species){
  const people=agents.filter(a=>a.genome&&(!species||a.species===species));
  const count=people.length;
  const means=GENE_LOCI.map(()=>0),squares=GENE_LOCI.map(()=>0);
  const variants=CONDITIONS.map(()=>0);
  for(const a of people){
    const g=a.genome!;
    GENE_LOCI.forEach((_,i)=>{
      const v=(g.loci[i][0]+g.loci[i][1])/2;
      means[i]+=v;squares[i]+=v*v;
    });
    CONDITIONS.forEach((c,i)=>{variants[i]+=variantCopies(g,c.id);});
  }
  return {count,
    means:means.map(m=>count?round3(m/count):0),
    spread:squares.map((s,i)=>count?round3(Math.sqrt(Math.max(0,s/count-(means[i]/count)**2))):0),
    variants:variants.map(v=>count?round3(v/(2*count)):0)};
}
export function recordGenePool(world:World,now=false){
  if(!world.settings.genetics||!now&&world.year%HISTORY_EVERY!==0)return;
  const species:GenePoolSample['species']={};
  for(const s of ['human','elf','dwarf','demon'] as Species[]){
    const pool=genePool(world.agents,s);
    if(pool.count)species[s]=pool;
  }
  const history=(world.geneHistory??[]).filter(h=>h.year<world.year);
  history.push({year:world.year,species});
  world.geneHistory=history.slice(-HISTORY_LIMIT);
}
export function isGeneHistory(value:unknown):value is GenePoolSample[]{
  if(!Array.isArray(value)||value.length>HISTORY_LIMIT)return false;
  const numbers=(list:unknown,length:number)=>Array.isArray(list)&&list.length===length&&
    list.every(n=>Number.isFinite(n));
  return value.every(sample=>!!sample&&typeof sample==='object'&&
    Number.isInteger(sample.year)&&!!sample.species&&typeof sample.species==='object'&&
    Object.entries(sample.species as Record<string,unknown>).every(([s,pool])=>
      ['human','elf','dwarf','demon'].includes(s)&&!!pool&&typeof pool==='object'&&
      Number.isInteger((pool as {count:number}).count)&&
      numbers((pool as {means:unknown}).means,GENE_LOCI.length)&&
      numbers((pool as {spread:unknown}).spread,GENE_LOCI.length)&&
      numbers((pool as {variants:unknown}).variants,CONDITIONS.length)));
}

/** Turn genetics on in a world made before it existed. Everyone alive gets a
 * genome built from the traits they already have, so nobody changes today;
 * from here on children inherit, conditions spread and peoples can adapt.
 * Those who died earlier keep their records without genes. */
export function awakenGenetics(world:World):World{
  if(world.settings.genetics)return world;
  const next:World={...world,settings:{...world.settings,genetics:true},
    agents:world.agents.map(a=>({...a})),lineage:world.lineage.map(r=>({...r})),
    events:[...world.events]};
  materializeGenomes(next);
  recordGenePool(next,true);
  next.events.push({id:next.nextEventId++,year:next.year,type:'milestone',
    message:'Genes awakened: every living person now carries two copies of each gene, one from each parent.'});
  if(next.events.length>90)next.events=next.events.slice(-90);
  return next;
}
