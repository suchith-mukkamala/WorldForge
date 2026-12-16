import type {Agent,LineageRecord,LifeMoment,Sample,Species,World,WorldEvent} from './engine';
import {climateExposure,geneticEffects} from './genetics';
import {DISEASES,type DiseaseId} from './publicHealth';
import {rootCladeName} from './speciation';
import {personName} from './identity';

/** The Storyteller watches the world and, every few decades, writes a chapter
 * of its history. Like a game master it keeps an eye on tension: a world that
 * has thrived for too long may meet a hard winter or a fever, and a world in
 * trouble may be granted a good harvest. Every turn of fate runs through the
 * simulation itself, so genes, medicine and stores decide who comes through.
 * It never touches the world's random stream; choices come from hashing. */
export const CHAPTER_YEARS=25;
export const FATES=['winter','fever','bounty','omen'] as const;
export type FateKind=typeof FATES[number];
/** How the Storyteller treats the world. A gentle one rarely brings hardship
 * and is quick to help; a harsh one tests every world that does well. */
export const MOODS=['gentle','balanced','harsh'] as const;
export type StorytellerMood=typeof MOODS[number];
export const MOOD_INFO:Record<StorytellerMood,{name:string;text:string}>={
  gentle:{name:'Gentle',text:'Rarely brings hardship, and when it does the winters are mild. Quick to help a world in trouble.'},
  balanced:{name:'Balanced',text:'Lets a world thrive for a while, then tests it. Helps a world in trouble more often than not.'},
  harsh:{name:'Harsh',text:'Tests any world that is doing well, often twice in a row, and seldom helps. Winters bite deeper.'},
};
type Tuning={mercy:number;trouble:number;boom:number;fever:number;harm:number;twice:boolean};
const TUNING:Record<StorytellerMood,Tuning>={
  gentle:{mercy:.9,trouble:.3,boom:.15,fever:0,harm:.6,twice:false},
  balanced:{mercy:.7,trouble:.65,boom:.1,fever:.5,harm:1,twice:false},
  harsh:{mercy:.35,trouble:.85,boom:0,fever:.6,harm:1.3,twice:true},
};
/** The person who stood out most in an age, and what they did. */
export type Figure={id:number;name:string;deed:string;year:number};
export type Chapter={number:number;from:number;year:number;title:string;text:string;
  moments:string[];population:number;fate?:{kind:FateKind;text:string};figure?:Figure};

const MAX_CHAPTERS=80,MIN_FOR_TROUBLE=60;

const hash=(seed:number,year:number,salt:number)=>{
  let h=Math.imul(seed^0x9e3779b9,0x85ebca6b)^Math.imul(year+1,0xc2b2ae35)^Math.imul(salt+7,0x27d4eb2f);
  h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;
  return (h>>>0)/4294967296;
};
const pick=<T>(items:readonly T[],seed:number,year:number,salt:number)=>
  items[Math.floor(hash(seed,year,salt)*items.length)%items.length];
const ROMAN=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],
  [10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const;
export function romanNumeral(n:number){
  let out='';
  for(const [value,letters] of ROMAN)while(n>=value){out+=letters;n-=value;}
  return out;
}
const WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const plural=(n:number,one:string,many=one+'s')=>(n<WORDS.length&&n<10?WORDS[n]:String(n))+' '+(n===1?one:many);
const townName=(name:string)=>name.replace(/\s*\d+$/,'');

type Theme='parting'|'plague'|'decline'|'collapse'|'founding'|'growth'|'quiet';
const TITLES:Record<Theme,readonly string[]>={
  parting:['The Parting of Peoples','The Years of Drifting Blood','An Age of New Kin'],
  plague:['The Fever Years','When the Sickness Came','The Years of Shut Doors'],
  decline:['The Thinning','The Hungry Years','An Age of Ashes'],
  collapse:['The Empty Halls','An Age of Abandoned Hearths','The Years of Cold Chimneys'],
  founding:['An Age of Founding','The Years of New Hearths','The Spreading'],
  growth:['The Swelling Years','An Age of Plenty','The Years of Many Cradles'],
  quiet:['The Quiet Years','A Long Calm','The Unremarkable Years'],
};

function sampleAt(history:readonly Sample[],year:number):Sample|undefined{
  let best:Sample|undefined;
  for(const s of history)if(s.year<=year&&(!best||s.year>best.year))best=s;
  return best??history[0];
}
function residentsOf(world:World,x:number,y:number,reach=3){
  return world.agents.filter(a=>Math.abs(a.x-x)<=reach&&Math.abs(a.y-y)<=reach);
}
function biggestTown(world:World){
  let best:{name:string;x:number;y:number;people:Agent[]}|undefined;
  for(const s of world.settlements){
    const people=residentsOf(world,s.x,s.y);
    if(!best||people.length>best.people.length)best={name:s.name,x:s.x,y:s.y,people};
  }
  return best;
}
const SPECIES:readonly Species[]=['human','elf','dwarf','demon'];
const speciesName=(s:Species)=>rootCladeName(s).toLowerCase();

/** Turns of fate. Each changes the world in place and says what happened. */
function longWinter(world:World,scale=1):string{
  const genetic=!!world.settings.genetics;
  let hardest=0;
  world.agents=world.agents.map(a=>{
    const biome=world.tiles[a.y*world.width+a.x]?.biome??'plains';
    const cold=.45+climateExposure(biome)[0]*.55;
    const effects=geneticEffects(a);
    const harm=scale*(genetic?6+60*cold*Math.max(0,1.15-effects.cold)*effects.coldStress:6+14*cold);
    hardest=Math.max(hardest,harm);
    return {...a,health:Math.max(6,a.health-harm)};
  });
  world.settlements=world.settlements.map(s=>({...s,stores:Math.round(s.stores*.5)}));
  world.tiles=world.tiles.map(t=>({...t,food:Math.round(t.food*.6*10)/10}));
  return 'A long winter fell across the world. Snow lay until midsummer, stores ran low and fields failed.'+
    (genetic?' Those whose blood carried little tolerance for cold suffered most.':
      ' The old and the weak suffered most.');
}
function fever(world:World,seed:number):string|undefined{
  const town=biggestTown(world);
  if(!town||town.people.length<8)return;
  const kinds=Object.keys(DISEASES) as DiseaseId[];
  const kind=pick(kinds,seed,world.year,31);
  const targets=new Set(town.people.filter(a=>!a.disease).slice(0,6).map(a=>a.id));
  if(!targets.size)return;
  world.agents=world.agents.map(a=>targets.has(a.id)?
    {...a,disease:{kind,stage:'incubating' as const,since:world.year}}:a);
  return DISEASES[kind].name+' came to '+townName(town.name)+' with a stranger off the road. '+
    'Whether it spreads now depends on the town\'s healers and its people\'s blood.';
}
function bounty(world:World):string{
  world.settlements=world.settlements.map(s=>({...s,stores:Math.min(100,s.stores+40)}));
  world.tiles=world.tiles.map(t=>t.biome==='water'?t:{...t,food:Math.min(20,Math.round(t.food*1.35*10)/10)});
  return 'Then came the bountiful years: soft rains, heavy harvests and granaries full to the rafters. '+
    'For a while, no one went hungry.';
}
const OMENS=[
  'A comet with two tails crossed the sky for forty nights. Nobody agreed on what it meant.',
  'For one evening every bird in the world flew north. They came back the next morning as if nothing had happened.',
  'The rivers ran warm for a season, and fishermen swore they heard singing under the water.',
  'A star went out. The old ones said it had happened before, long ago, and that it was nothing to fear.',
  'Every well tasted of iron for a week. Then it passed.',
];

/** Stage one turn of fate now. Returns what happened, or nothing if the
 * world has no place for it (a fever needs a town of at least eight). */
export function stageFate(world:World,kind:FateKind):string|undefined{
  const seed=world.settings.seed;
  return kind==='winter'?longWinter(world):kind==='fever'?fever(world,seed):
    kind==='bounty'?bounty(world):pick(OMENS,seed,world.year,5);
}

/** Write a chapter when one is due. Called at the end of every year. */
export function tellStory(world:World){
  if(!world.settings.storyteller||world.year<=0||world.year%CHAPTER_YEARS!==0)return;
  const seed=world.settings.seed,year=world.year;
  const chapters=world.chronicle??[];
  const last=chapters[chapters.length-1];
  const from=last?last.year:Math.max(0,year-CHAPTER_YEARS);
  if(last&&last.year>=year)return;
  const start=sampleAt(world.history,from),startPop=start?.total??world.agents.length;
  const endPop=world.agents.length;
  const events=world.events.filter(e=>e.year>from&&e.year<=year);
  const count=(type:WorldEvent['type'])=>events.filter(e=>e.type===type).length;
  const founded=count('settlement'),collapsed=count('collapse'),plagues=count('plague');
  const newPeoples=(world.clades??[]).filter(c=>c.founded>from&&c.founded<=year);
  const lostPeoples=(world.clades??[]).filter(c=>c.extinct!==undefined&&c.extinct>from&&c.extinct<=year);
  const change=(endPop-startPop)/Math.max(1,startPop);
  const births=world.history.filter(s=>s.year>from&&s.year<=year).reduce((n,s)=>n+s.births,0);
  const deaths=world.history.filter(s=>s.year>from&&s.year<=year).reduce((n,s)=>n+s.deaths,0);

  // Outbreaks are common; they only define an age when the world suffered.
  const sickly=plagues>=3&&change<.05;
  const theme:Theme=newPeoples.length?'parting':sickly?'plague':change<-.2?'decline':
    collapsed>=2?'collapse':founded>=2?'founding':change>.15?'growth':'quiet';
  const town=biggestTown(world);
  let title=pick(TITLES[theme],seed,year,1);
  if(town&&hash(seed,year,2)<.35&&(theme==='growth'||theme==='founding'||theme==='quiet'||theme==='decline'))
    title+=' in '+townName(town.name);

  const sentences:string[]=[];
  sentences.push(endPop===startPop?'The world held steady at '+plural(endPop,'soul')+'.':
    'The world '+(endPop>startPop?'grew':'shrank')+' from '+plural(startPop,'soul')+' to '+endPop+
    (deaths===0&&births?', with '+plural(births,'birth')+' and not a single death.':
      births||deaths?', with '+plural(births,'birth')+' and '+plural(deaths,'death')+' along the way.':'.'));
  if(start){
    const grew=SPECIES.map(s=>({s,d:population(world,s)-start[s]})).filter(x=>x.d!==0)
      .sort((a,b)=>b.d-a.d);
    if(grew.length&&grew[0].d>0){
      const best=speciesName(grew[0].s),worst=grew.length>1&&grew[grew.length-1].d<0?speciesName(grew[grew.length-1].s):'';
      sentences.push(pick(['The '+best+' did best of all','Above all it was the '+best+' who multiplied',
        'The '+best+' outpaced every other people','No people grew like the '+best],seed,year,6)+
        (worst?', while the '+worst+' dwindled.':'.'));
    }
  }
  if(founded||collapsed)sentences.push((founded?plural(founded,'new town')+' rose':'')+
    (founded&&collapsed?' and ':'')+(collapsed?plural(collapsed,'town')+' fell silent':'')+'.');
  if(plagues)sentences.push(sickly?'Sickness broke out '+(plagues===1?'once':plural(plagues,'time'))+' and the world felt every one.':
    plagues===1?'Sickness broke out once, and passed.':'Sickness came and went, as it does.');
  if(town&&town.people.length>=5)sentences.push(townName(town.name)+' was the greatest town of the age, home to '+
    plural(town.people.length,'person','people')+'.');
  for(const c of newPeoples)sentences.push('In '+c.founded+' the '+c.name+' became a people of their own.');
  for(const c of lostPeoples)sentences.push('The '+c.name+' passed out of the world in '+c.extinct+'.');
  const elder=world.agents.reduce<Agent|undefined>((best,a)=>!best||a.age>best.age?a:best,undefined);
  if(elder&&elder.age>=40&&!last?.text.includes(personName(world,elder)))sentences.push('The eldest alive was '+personName(world,elder)+', who had seen '+
    elder.age+' winters.');

  // A few memorable moments, at most one of each kind, rarest kinds first.
  const RANK:WorldEvent['type'][]=['collapse','settlement','knowledge','diplomacy','culture','plague'];
  const dull=/citizen #|mixed-ancestry|Explorer #|^Year \d+:|^\d| keeps /;
  const moments=RANK.map(type=>events.find(e=>e.type===type&&e.message.length<=160&&!dull.test(e.message)))
    .filter((e):e is WorldEvent=>!!e).slice(0,3).map(e=>e.message);

  const figure=figureOfTheAge(world,from,year);

  // The turn of fate, chosen like a game master would.
  const tune=TUNING[world.settings.storytellerMood??'balanced'];
  const troubled=change<-.15||collapsed>=2||sickly;
  const thriving=change>tune.boom&&!troubled;
  const lastHard=last?.fate?.kind==='winter'||last?.fate?.kind==='fever';
  const roll=hash(seed,year,3);
  let fate:Chapter['fate'];
  if(troubled&&roll<tune.mercy)fate={kind:'bounty',text:bounty(world)};
  else if(thriving&&(!lastHard||tune.twice)&&endPop>=MIN_FOR_TROUBLE&&roll<tune.trouble){
    const sick=hash(seed,year,4)<tune.fever?fever(world,seed):undefined;
    fate=sick?{kind:'fever',text:sick}:{kind:'winter',text:longWinter(world,tune.harm)};
  }else if(roll>.75)fate={kind:'omen',text:pick(OMENS,seed,year,5)};

  const chapter:Chapter={number:(last?.number??0)+1,from,year,title,text:sentences.map(line=>line[0].toUpperCase()+line.slice(1)).join(' '),
    moments,population:endPop,...(fate?{fate}:{}),...(figure?{figure}:{})};
  world.chronicle=[...chapters,chapter].slice(-MAX_CHAPTERS);
  world.events.push({id:world.nextEventId++,year,type:'world',
    message:'The Storyteller wrote Chapter '+romanNumeral(chapter.number)+': '+title+'.'});
  if(world.events.length>90)world.events=world.events.slice(-90);
}
/** Deeds worth a legend, weighed by how rare and lasting they are. Small
 * steps of an ordinary life (coming of age, taking up a faith) do not count,
 * and neither do the first settlers, who founded their towns before history. */
function deedWeight(m:LifeMoment):number{
  if(m.kind==='founding')return /^Chosen to lead /.test(m.text)?2:m.year<=1?0:6;
  if(m.kind==='awakening')return 5;
  if(m.kind==='divine')return 4;
  if(m.kind==='discovery'&&/^Learned /.test(m.text))return 3;
  return 0;
}
/** A deed as the Chronicle tells it. */
function retell(text:string){
  return text.replace(/^(Chosen to lead [^.]+?) as [^.]+\./,'$1.')
    .replace(/^Their innate gift awakened( naturally)?/,'Awakened an innate gift')
    .replace(/ after reflecting on [^.]+\./,'.').replace(/^((?:Helped found|Founded) .*?) \d+\.$/,'$1.').slice(0,200);
}
/** The person whose deeds stood out most in the years from `from` to `year`.
 * A different kind of deed than last age's figure is favoured. */
export function figureOfTheAge(world:World,from:number,year:number):Figure|undefined{
  const seed=world.settings.seed;
  const before=[...world.chronicle??[]].reverse().find(c=>c.year<=from)?.figure;
  const verb=(text:string)=>text.split(' ')[0];
  let best:{record:LineageRecord;deed:LifeMoment;score:number}|undefined;
  for(const record of world.lineage){
    if(!record.moments)continue;
    let score=0,deed:LifeMoment|undefined,top=0;
    for(const m of record.moments){
      if(m.year<=from||m.year>year)continue;
      const w=deedWeight(m);
      score+=w;
      if(w>top){top=w;deed=m;}
    }
    if(!deed)continue;
    if(before&&(before.id===record.id||verb(before.deed)===verb(deed.text)))score*=.5;
    score+=hash(seed,year,record.id+100)*.9;
    if(!best||score>best.score)best={record,deed,score};
  }
  if(!best)return;
  return {id:best.record.id,name:personName(world,best.record),
    deed:retell(best.deed.text),year:best.deed.year};
}
function population(world:World,species:Species){
  let n=0;for(const a of world.agents)if(a.species===species)n++;return n;
}

export function isChronicle(value:unknown):value is Chapter[]{
  if(!Array.isArray(value)||value.length>MAX_CHAPTERS)return false;
  return value.every(c=>{
    if(!c||typeof c!=='object')return false;
    const v=c as Record<string,unknown>;
    const fate=v.fate as Record<string,unknown>|undefined;
    return Number.isInteger(v.number)&&(v.number as number)>0&&Number.isInteger(v.from)&&
      Number.isInteger(v.year)&&(v.year as number)>=(v.from as number)&&
      typeof v.title==='string'&&v.title.length<=120&&typeof v.text==='string'&&v.text.length<=4000&&
      Array.isArray(v.moments)&&v.moments.length<=3&&v.moments.every(m=>typeof m==='string'&&m.length<=200)&&
      Number.isInteger(v.population)&&(v.population as number)>=0&&
      (fate===undefined||!!fate&&FATES.includes(fate.kind as FateKind)&&typeof fate.text==='string'&&fate.text.length<=400)&&
      (v.figure===undefined||isFigure(v.figure));
  });
}
function isFigure(value:unknown):value is Figure{
  if(!value||typeof value!=='object')return false;
  const f=value as Record<string,unknown>;
  return Number.isInteger(f.id)&&typeof f.name==='string'&&f.name.length<=80&&
    typeof f.deed==='string'&&f.deed.length<=200&&Number.isInteger(f.year);
}

/** Change how the Storyteller treats the world from now on. */
export function setStorytellerMood(world:World,mood:StorytellerMood):World{
  if((world.settings.storytellerMood??'balanced')===mood)return world;
  return {...world,settings:{...world.settings,storytellerMood:mood},
    events:[...world.events,{id:world.nextEventId,year:world.year,type:'world' as const,
      message:'The Storyteller\'s mood turned '+MOOD_INFO[mood].name.toLowerCase()+'.'}].slice(-90),
    nextEventId:world.nextEventId+1};
}

/** Invite the Storyteller into a world made without one. The first chapter
 * is written at the next turn of an age. */
export function inviteStoryteller(world:World):World{
  if(world.settings.storyteller)return world;
  return {...world,settings:{...world.settings,storyteller:true},
    events:[...world.events,{id:world.nextEventId,year:world.year,type:'world' as const,
      message:'The Storyteller has come to this world. The first chapter will be written in year '+
        (Math.floor(world.year/CHAPTER_YEARS)+1)*CHAPTER_YEARS+'.'}].slice(-90),
    nextEventId:world.nextEventId+1};
}
