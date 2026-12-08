import type {Agent,LineageRecord,Species,World} from './engine';
import {GENE_LOCI,LOCUS_INFO,type GeneLocus} from './genetics';

/** A people that split off from its parent after living apart long enough
 * for its genes to drift. Each of the four original species is the root of
 * its own tree; people with no `clade` belong to that root. */
export type Clade={id:number;species:Species;name:string;
  /** The clade this one split from. Missing means the original species. */
  parent?:number;
  founded:number;extinct?:number;
  /** Where the founding group lived, the centre of their homes. */
  origin:{x:number;y:number};
  /** Average gene value of each locus at the split, in GENE_LOCI order. */
  traits:number[];
  /** The gene that set them apart most, and whether it rose or fell. */
  mark:{locus:GeneLocus;high:boolean};
};

/** Checked every ten years. A group needs this many members to split off. */
export const SPECIATION_EVERY=10;
const MIN_GROUP=35;
/** A people that just split off must settle for this long before it can
 * split again. */
const SETTLE_YEARS=60;
/** Years between two groups leaving the same people. */
const SPLIT_GAP=50;
/** How far apart, on average per gene, a group must drift. */
export const SPECIATION_DISTANCE=.026;
const MAX_CLADES=48;
/** Sweeps can watch the distances the check sees. */
export const speciationProbe:{see?:(key:string,sizes:number[],distances:number[])=>void;
  groups?:(key:string,sizes:number[])=>void}={};
/** People belong to the community of the nearest town of their kind within
 * this many tiles. Towns closer together than MERGE form one community. */
const REACH=16,MERGE=12;
/** A community's centre must lie this far from the rest of its people. */
const APART=14;
/** Members of different peoples have children this much less often. */
export const CROSS_PEOPLE_FERTILITY=.55;

const DESCRIPTOR:Record<GeneLocus,[low:string,high:string]>={
  vigor:['Slight','Hardy'],curiosity:['Quiet','Wayfaring'],fertility:['Sparse','Teeming'],
  social:['Solitary','Kindred'],cold:['Warmland','Frost'],heat:['Shade','Sun'],
  longevity:['Brief','Elder'],immunity:['Frail','Hale'],stature:['Small','Tall'],
};
const ROOT_NAME:Record<Species,string>={human:'Humans',elf:'Elves',dwarf:'Dwarves',demon:'Demons'};

export const sameClade=(a:Pick<Agent,'species'|'clade'>,b:Pick<Agent,'species'|'clade'>)=>
  a.species===b.species&&(a.clade??0)===(b.clade??0);
/** Children are rarer between members of different peoples. */
export const cladeFertility=(a:Pick<Agent,'species'|'clade'>,b:Pick<Agent,'species'|'clade'>)=>
  a.species!==b.species||sameClade(a,b)?1:CROSS_PEOPLE_FERTILITY;

export function cladeName(world:Pick<World,'clades'>,person:Pick<Agent,'species'|'clade'>){
  if(person.clade===undefined)return ROOT_NAME[person.species];
  return world.clades?.find(c=>c.id===person.clade)?.name??ROOT_NAME[person.species];
}
export const rootCladeName=(species:Species)=>ROOT_NAME[species];

function meanTraits(people:readonly Agent[]){
  const sums=GENE_LOCI.map(()=>0);
  for(const a of people)GENE_LOCI.forEach((_,i)=>{
    const [x,y]=a.genome!.loci[i];sums[i]+=(x+y)/2;
  });
  return sums.map(s=>s/people.length);
}
const round3=(n:number)=>Math.round(n*1000)/1000;

/** Communities of one people: neighbouring towns merged together, each
 * with everyone living within reach of one of its towns. */
function groupsOf(people:readonly Agent[],world:World){
  const species=people[0].species;
  const towns=world.settlements.filter(t=>t.species===species).sort((a,b)=>a.id-b.id);
  if(towns.length<2)return [];
  const root=towns.map((_,i)=>i);
  const find=(i:number):number=>root[i]===i?i:(root[i]=find(root[i]));
  for(let i=0;i<towns.length;i++)for(let j=i+1;j<towns.length;j++)
    if(Math.hypot(towns[i].x-towns[j].x,towns[i].y-towns[j].y)<MERGE)root[find(i)]=find(j);
  const groups=new Map<number,Agent[]>();
  for(const a of people){
    let best=-1,distance=REACH;
    towns.forEach((t,i)=>{
      const d=Math.hypot(t.x-a.x,t.y-a.y);
      if(d<distance){distance=d;best=i;}
    });
    if(best<0)continue;
    const key=find(best),list=groups.get(key);
    if(list)list.push(a);else groups.set(key,[a]);
  }
  return [...groups.values()].sort((a,b)=>b.length-a.length||a[0].id-b[0].id);
}
const centre=(people:readonly Agent[])=>({x:people.reduce((s,a)=>s+a.x,0)/people.length,
  y:people.reduce((s,a)=>s+a.y,0)/people.length});

function compass(world:World,x:number,y:number){
  const north=y<world.height/3,south=y>world.height*2/3;
  const west=x<world.width/3,east=x>world.width*2/3;
  const side=(north?'North':south?'South':'')+(west?'west':east?'east':'');
  return side?side[0].toUpperCase()+side.slice(1).toLowerCase():'Heartland';
}
function homeName(world:World,origin:{x:number;y:number},species:Species){
  let best:{name:string;d:number}|undefined;
  for(const s of world.settlements){
    const d=Math.hypot(s.x-origin.x,s.y-origin.y)+(s.species===species?0:6);
    // Many towns share a name with a number after it; the name alone reads better.
    if(d<=22&&(!best||d<best.d))best={name:s.name.replace(/\s+\d+$/,''),d};
  }
  return best?.name??'the '+compass(world,origin.x,origin.y);
}

/** Look for groups that have drifted far enough from the rest of their
 * people to become a people of their own, and note peoples that died out.
 * Runs inside stepWorld; uses no randomness, so worlds stay deterministic. */
export function checkSpeciation(world:World):void{
  if(!world.settings.genetics||world.year<=0||world.year%SPECIATION_EVERY!==0)return;
  const clades=world.clades?[...world.clades.map(c=>({...c}))]:[];
  const living=new Map<string,Agent[]>();
  for(const a of world.agents){
    if(!a.genome)continue;
    const key=a.species+':'+(a.clade??0),list=living.get(key);
    if(list)list.push(a);else living.set(key,[a]);
  }
  let changed=false;
  for(const clade of clades){
    if(clade.extinct===undefined&&!living.has(clade.species+':'+clade.id)){
      clade.extinct=world.year;changed=true;
      log(world,'The last of the '+clade.name+' has died. Their line is gone.');
    }
  }
  let records:Map<number,LineageRecord>|undefined;
  for(const key of [...living.keys()].sort()){
    if(clades.length>=MAX_CLADES)break;
    const people=living.get(key)!;
    if(people.length<MIN_GROUP*2)continue;
    const own=clades.find(c=>c.species+':'+c.id===key);
    if(own&&world.year-own.founded<SETTLE_YEARS)continue;
    // One split at a time: after a group leaves, its people wait a while.
    const lastSplit=Math.max(-Infinity,...clades.filter(c=>c.species===people[0].species&&
      c.parent===own?.id).map(c=>c.founded));
    if(world.year-lastSplit<SPLIT_GAP)continue;
    const all=groupsOf(people,world);
    speciationProbe.groups?.(key,all.map(g=>g.length));
    const groups=all.filter(g=>g.length>=MIN_GROUP);
    if(!groups.length)continue;
    const whole=meanTraits(people),everyone=centre(people),probes:number[]=[];
    let splitHere=false;
    for(const group of groups){
      if(clades.length>=MAX_CLADES||splitHere)break;
      // Compare the community with everyone else of its people.
      // Only a smaller community leaves; the larger body stays the parent.
      const rest=people.length-group.length;
      if(rest<MIN_GROUP||group.length*2>people.length)continue;
      const traits=meanTraits(group),here=centre(group);
      const gaps=traits.map((t,i)=>t-(whole[i]*people.length-t*group.length)/rest);
      const distance=Math.sqrt(gaps.reduce((s,g)=>s+g*g,0)/gaps.length);
      probes.push(distance);
      const away={x:(everyone.x*people.length-here.x*group.length)/rest,
        y:(everyone.y*people.length-here.y*group.length)/rest};
      if(distance<SPECIATION_DISTANCE||Math.hypot(here.x-away.x,here.y-away.y)<APART)continue;
      const strongest=gaps.reduce((best,g,i)=>Math.abs(g)>Math.abs(gaps[best])?i:best,0);
      const locus=GENE_LOCI[strongest],high=gaps[strongest]>0;
      const species=group[0].species,parent=group[0].clade;
      const origin={x:Math.round(here.x),y:Math.round(here.y)};
      const base=DESCRIPTOR[locus][high?1:0]+' '+ROOT_NAME[species];
      let name=base+' of '+homeName(world,origin,species);
      if(clades.some(c=>c.name===name))name+=' '+romanNumeral(clades.filter(c=>c.name.startsWith(name)).length+1);
      const id=clades.reduce((m,c)=>Math.max(m,c.id),0)+1;
      clades.push({id,species,name,...(parent!==undefined?{parent}:{}),founded:world.year,
        origin,traits:traits.map(round3),mark:{locus,high}});
      records??=new Map(world.lineage.map(r=>[r.id,r]));
      for(const a of group){
        a.clade=id;
        const record=records.get(a.id);
        if(record)record.clade=id;
      }
      changed=true;splitHere=true;
      log(world,'The '+name+' have become a people of their own, set apart by '+
        (high?'greater ':'lesser ')+LOCUS_INFO[locus].name.toLowerCase()+'.');
    }
    speciationProbe.see?.(key,groups.map(g=>g.length),probes);
  }
  if(changed)world.clades=clades;
}

function log(world:World,message:string){
  world.events.push({id:world.nextEventId++,year:world.year,type:'milestone',message});
  if(world.events.length>90)world.events=world.events.slice(-90);
}
function romanNumeral(n:number){
  return ['I','II','III','IV','V','VI','VII','VIII','IX','X'][n-1]??String(n);
}

export function isClades(value:unknown):value is Clade[]{
  if(!Array.isArray(value)||value.length>MAX_CLADES)return false;
  const ids=new Set<number>();
  for(const c of value as Clade[]){
    if(!c||typeof c!=='object'||!Number.isSafeInteger(c.id)||c.id<1||ids.has(c.id))return false;
    if(!['human','elf','dwarf','demon'].includes(c.species)||typeof c.name!=='string'||
      !c.name||c.name.length>90||!Number.isSafeInteger(c.founded))return false;
    if(c.extinct!==undefined&&(!Number.isSafeInteger(c.extinct)||c.extinct<c.founded))return false;
    if(c.parent!==undefined&&!ids.has(c.parent))return false;
    if(!c.origin||!Number.isFinite(c.origin.x)||!Number.isFinite(c.origin.y))return false;
    if(!Array.isArray(c.traits)||c.traits.length!==GENE_LOCI.length||
      !c.traits.every(Number.isFinite))return false;
    if(!c.mark||!GENE_LOCI.includes(c.mark.locus)||typeof c.mark.high!=='boolean')return false;
    ids.add(c.id);
  }
  return true;
}
