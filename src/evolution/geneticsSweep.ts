/** Watch one world's gene pool change over time.
 * Run via `npm run test:genetics-sweep -- SEED YEARS on|off [--verbose]`.
 * Reports every 50 years: population, and for each people the average cold
 * and heat tolerance of those living in cold, mild and hot lands. With
 * `--verbose` it also prints every trait and condition frequency.
 */
import {advanceWorld,createWorld,population,SPECIES,type Agent,type World} from './engine';
import {speciationProbe} from './speciation';
import {CONDITIONS,GENE_LOCI,climateExposure,genePool,traitValue,
  type GeneLocus} from './genetics';

const argv=(globalThis as unknown as {process?:{argv:string[]}}).process?.argv??[];
const verbose=argv.includes('--verbose');
const seed=Number(argv[2]??31),years=Number(argv[3]??300),genetics=argv[4]!=='off';
if(!Number.isSafeInteger(seed)||!Number.isSafeInteger(years)||years<50||years%50!==0)
  throw Error('Usage: geneticsSweep SEED YEARS(on multiples of 50) on|off [--verbose]');

const average=(people:Agent[],locus:GeneLocus)=>people.length?
  (people.reduce((sum,a)=>sum+traitValue(a.genome!,locus),0)/people.length).toFixed(3):'  -  ';
function report(world:World){
  console.log('year',world.year,'people',world.agents.length,JSON.stringify(population(world)));
  if(!genetics)return;
  for(const c of world.clades??[])
    console.log('  people',c.id,c.name,'from',c.parent??'root','founded',c.founded,
      c.extinct!==undefined?'extinct '+c.extinct:'living '+world.agents.filter(a=>a.clade===c.id).length);
  for(const species of SPECIES){
    const pool=genePool(world.agents,species);
    if(!pool.count)continue;
    if(verbose){
      console.log('  '+species.padEnd(6),'traits',GENE_LOCI.map((l,i)=>
        l+'='+pool.means[i].toFixed(2)+'±'+pool.spread[i].toFixed(2)).join(' '));
      console.log('  '+''.padEnd(6),'variants',CONDITIONS.map((c,i)=>
        c.id+'='+pool.variants[i].toFixed(3)).join(' '));
    }
    const groups={cold:[] as Agent[],mild:[] as Agent[],hot:[] as Agent[]};
    for(const a of world.agents){
      if(!a.genome||a.species!==species)continue;
      const [cold,heat]=climateExposure(world.tiles[a.y*world.width+a.x].biome);
      groups[cold>.5?'cold':heat>.5?'hot':'mild'].push(a);
    }
    console.log('  '+species.padEnd(6),(['cold','mild','hot'] as const).map(k=>
      k+' lands '+String(groups[k].length).padStart(5)+' cold='+average(groups[k],'cold')+
      ' heat='+average(groups[k],'heat')).join(' | '));
  }
}

if(argv.includes('--probe'))speciationProbe.see=(key,sizes,distances)=>{
  if(distances.length)console.log('  probe',key,'groups',sizes.slice(0,6).join('/'),'max',Math.max(...distances).toFixed(3));
};
if(argv.includes('--probe'))speciationProbe.groups=(key,sizes)=>{
  console.log('  groups',key,sizes.length,sizes.slice(0,8).join('/'));
};
const started=Date.now();
let world=createWorld({seed,size:'small',climateEcology:true,livingBiomes:true,genetics});
report(world);
for(let year=0;year<years;year+=50){
  world=advanceWorld(world,50);
  report(world);
  await new Promise<void>(resolve=>setTimeout(resolve,0));
}
console.log('seconds',(Date.now()-started)/1000);
