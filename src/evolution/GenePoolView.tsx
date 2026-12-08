import {useMemo,useState} from 'react';
import {SPECIES,SPECIES_INFO,type Species,type World} from './engine';
import {CONDITIONS,GENE_LOCI,LOCUS_INFO,climateExposure,conditionStatus,genePool,
  traitValue,type GeneLocus} from './genetics';

const chartWidth=810,chartHeight=250;
const format=(n:number)=>n.toLocaleString('en-US');
const percent=(n:number)=>(n*100).toFixed(n<.1?1:0)+'%';

/** How each people's genes change over time. Everything here is read from
 * the saved gene pool samples and the living population. */
export function GenePoolView({world,onAwaken}:{world:World;
  /** Turns genetics on for a world made before it existed. */
  onAwaken?:()=>void}){
  const [species,setSpecies]=useState<Species>('human');
  const [locus,setLocus]=useState<GeneLocus>('cold');
  const history=world.geneHistory??[];
  const living=useMemo(()=>world.agents.filter(a=>a.genome&&a.species===species),
    [world.agents,species]);
  const pool=useMemo(()=>genePool(living),[living]);
  if(!world.settings.genetics)return <main className="evo-history-page evo-genepool">
    <header className="evo-section-header"><div>
      <span className="evo-overline">WORLDFORGE / EVOLUTION</span>
      <h2>Gene pool</h2>
      <p>This world was created before inherited genes existed. Awaken them to watch its peoples
        adapt, carry hidden conditions and drift apart over generations. Everyone alive gets genes
        built from the traits they already have, so nobody changes today. This cannot be undone.</p>
      {onAwaken&&<button type="button" className="evo-genepool-awaken" onClick={onAwaken}>
        ⚘ Awaken genes in this world</button>}
    </div></header>
  </main>;
  const index=GENE_LOCI.indexOf(locus);
  return <main className="evo-history-page evo-genepool">
    <header className="evo-section-header">
      <div><span className="evo-overline">WORLDFORGE / EVOLUTION</span>
        <h2>Gene pool</h2>
        <p>Every person carries two copies of each gene, one from each parent.
          Those who survive and raise children pass theirs on.</p>
      </div>
      <div className="evo-chart-legend" role="group" aria-label="Choose a people">
        {SPECIES.map(s=><button type="button" key={s} className={species===s?'is-on':''}
          aria-pressed={species===s} onClick={()=>setSpecies(s)}>
          <span style={{background:SPECIES_INFO[s].color}}/>{SPECIES_INFO[s].name}
        </button>)}
      </div>
    </header>

    <section className="evo-section-card">
      <div className="evo-card-heading">
        <strong>{LOCUS_INFO[locus].name.toUpperCase()} THROUGH TIME</strong>
        <span>{history.length?history[0].year+'–'+history.at(-1)!.year:'No samples yet'}</span>
      </div>
      <div className="evo-genepool-loci" role="group" aria-label="Choose a trait">
        {GENE_LOCI.map(l=><button type="button" key={l} className={locus===l?'is-on':''}
          aria-pressed={locus===l} onClick={()=>setLocus(l)}>{LOCUS_INFO[l].name}</button>)}
      </div>
      <TraitChart world={world} index={index} focus={species}/>
      <p className="evo-genepool-note">{LOCUS_INFO[locus].about} The shaded band shows how
        much {SPECIES_INFO[species].name.toLowerCase()} differ from one another.</p>
    </section>

    <section className="evo-section-card">
      <div className="evo-card-heading"><strong>PEOPLES OF THE {SPECIES_INFO[species].name.toUpperCase()}</strong>
        <span>groups that split off and became peoples of their own</span></div>
      <PeopleTree world={world} species={species}/>
    </section>

    <div className="evo-genepool-grid">
      <section className="evo-section-card">
        <div className="evo-card-heading"><strong>LIVING {SPECIES_INFO[species].name.toUpperCase()}</strong>
          <span>{format(living.length)} people</span></div>
        <Histogram values={living.map(a=>traitValue(a.genome!,locus))}
          color={SPECIES_INFO[species].color} label={LOCUS_INFO[locus]}/>
      </section>
      <section className="evo-section-card">
        <div className="evo-card-heading"><strong>LOCAL ADAPTATION</strong>
          <span>average tolerance where they live</span></div>
        <Adaptation world={world} species={species}/>
      </section>
    </div>

    <section className="evo-section-card">
      <div className="evo-card-heading"><strong>INHERITED CONDITIONS</strong>
        <span>share of gene copies carrying each variant</span></div>
      <table className="evo-genepool-conditions">
        <thead><tr><th>Condition</th><th>Inheritance</th><th>Variant</th>
          <th>Change</th><th>Affected</th><th>Hidden carriers</th></tr></thead>
        <tbody>{CONDITIONS.map((c,i)=>{
          const first=history.find(h=>h.species[species])?.species[species]?.variants[i];
          const now=pool.variants[i]??0;
          let affected=0,carriers=0;
          for(const a of living){
            const status=conditionStatus(a.genome!,c.id);
            if(status==='affected')affected++;else if(status==='carrier')carriers++;
          }
          const change=first===undefined?0:now-first;
          return <tr key={c.id} className={'is-'+c.kind}>
            <th scope="row" title={c.effect}>{c.name}<small>{c.effect}</small></th>
            <td>{c.mode==='balanced'?'one copy helps, two harm':c.mode}</td>
            <td>{percent(now)}</td>
            <td className={change>.005?'is-up':change<-.005?'is-down':''}>
              {first===undefined?'–':(change>=0?'+':'')+(change*100).toFixed(1)}</td>
            <td>{format(affected)}</td>
            <td>{c.mode==='dominant'?'–':format(carriers)}</td>
          </tr>;
        })}</tbody>
      </table>
    </section>
  </main>;
}

function TraitChart({world,index,focus}:{world:World;index:number;focus:Species}){
  const history=world.geneHistory??[];
  const values=history.flatMap(h=>SPECIES.flatMap(s=>{
    const p=h.species[s];
    return p?[p.means[index]-p.spread[index],p.means[index]+p.spread[index]]:[];
  }));
  const lo=Math.min(.8,...values),hi=Math.max(1.2,...values);
  const minYear=history[0]?.year??0,maxYear=history.at(-1)?.year??1;
  const span=Math.max(1,maxYear-minYear);
  const x=(year:number)=>44+(year-minYear)/span*(chartWidth-60);
  const y=(v:number)=>chartHeight-30-(v-lo)/(hi-lo)*(chartHeight-50);
  const line=(s:Species,pick:(m:number,d:number)=>number)=>history
    .filter(h=>h.species[s]).map((h,i)=>{
      const p=h.species[s]!;
      return (i?'L':'M')+x(h.year).toFixed(1)+','+y(pick(p.means[index],p.spread[index])).toFixed(1);
    }).join(' ');
  const focused=history.filter(h=>h.species[focus]);
  const band=focused.length?line(focus,(m,d)=>m+d)+' '+focused.slice().reverse().map(h=>{
    const p=h.species[focus]!;
    return 'L'+x(h.year).toFixed(1)+','+y(p.means[index]-p.spread[index]).toFixed(1);
  }).join(' ')+' Z':'';
  return <svg className="evo-history-chart" viewBox={'0 0 '+chartWidth+' '+chartHeight}
    role="img" aria-label="Average trait value of each people over time">
    {[0,.25,.5,.75,1].map(f=>{const v=lo+(hi-lo)*f;return <g key={f}>
      <line x1="44" x2={chartWidth-15} y1={y(v)} y2={y(v)} stroke="#50617b"
        strokeDasharray={f?'3 7':undefined} opacity=".5"/>
      <text x="38" y={y(v)+4} textAnchor="end" fontSize="11" fill="#869bb8"
        fontFamily="monospace">{v.toFixed(2)}</text></g>;})}
    {[0,.5,1].map(f=><text key={f} x={44+f*(chartWidth-60)} y={chartHeight-8}
      textAnchor="middle" fill="#839cb7" fontFamily="monospace" fontSize="11">
      {Math.round(minYear+f*span)}</text>)}
    {band&&<path d={band} fill={SPECIES_INFO[focus].color} opacity=".14"/>}
    {SPECIES.map(s=><path key={s} d={line(s,m=>m)} fill="none"
      stroke={SPECIES_INFO[s].color} strokeWidth={s===focus?2.6:1.2}
      opacity={s===focus?1:.45}/>)}
    {history.length<2&&<text x={chartWidth/2} y={chartHeight/2} textAnchor="middle"
      fill="#9fb2c7" fontSize="13">Samples are taken every five years.</text>}
  </svg>;
}

function Histogram({values,color,label}:{values:number[];color:string;
  label:{low:string;high:string}}){
  const bins=Array.from({length:18},()=>0);
  for(const v of values)bins[Math.max(0,Math.min(17,Math.floor((v-.55)/.05)))]++;
  const most=Math.max(1,...bins);
  return <div className="evo-genepool-histogram">
    <div className="evo-genepool-bars" role="img"
      aria-label="How many living people have each trait value">
      {bins.map((n,i)=><span key={i} style={{height:(n/most*100)+'%',background:color}}
        title={(.55+i*.05).toFixed(2)+'–'+(.6+i*.05).toFixed(2)+': '+n}/>)}
    </div>
    <div className="evo-genepool-axis"><span>{label.low}</span><span>Typical</span>
      <span>{label.high}</span></div>
  </div>;
}

function Adaptation({world,species}:{world:World;species:Species}){
  const groups={cold:[] as number[][],mild:[] as number[][],hot:[] as number[][]};
  for(const a of world.agents){
    if(!a.genome||a.species!==species)continue;
    const [c,h]=climateExposure(world.tiles[a.y*world.width+a.x].biome);
    groups[c>.5?'cold':h>.5?'hot':'mild'].push(
      [traitValue(a.genome,'cold'),traitValue(a.genome,'heat')]);
  }
  const mean=(list:number[][],i:number)=>list.length?
    (list.reduce((s,v)=>s+v[i],0)/list.length).toFixed(2):'–';
  return <table className="evo-genepool-adaptation">
    <thead><tr><th>Living in</th><th>People</th><th>Cold tolerance</th><th>Heat tolerance</th></tr></thead>
    <tbody>{(['cold','mild','hot'] as const).map(k=><tr key={k}>
      <th scope="row">{k==='cold'?'Cold lands':k==='hot'?'Hot lands':'Mild lands'}</th>
      <td>{format(groups[k].length)}</td><td>{mean(groups[k],0)}</td><td>{mean(groups[k],1)}</td>
    </tr>)}</tbody>
  </table>;
}

const rowHeight=30,treeWidth=810;
/** Each people as a line through time, branching from the people it left. */
function PeopleTree({world,species}:{world:World;species:Species}){
  const clades=(world.clades??[]).filter(c=>c.species===species);
  const living=new Map<number,number>();
  for(const a of world.agents)if(a.species===species)
    living.set(a.clade??0,(living.get(a.clade??0)??0)+1);
  if(!clades.length)return <p className="evo-genepool-note">No group of {SPECIES_INFO[species].name.toLowerCase()} has
    split off yet. A community that lives apart from the rest and adapts to its own lands can, over
    generations, become a people of its own. Their children with other peoples are then rarer.</p>;
  // Order rows so every people sits below the one it came from.
  const rows:{id:number;depth:number}[]=[{id:0,depth:0}];
  const place=(parent:number,depth:number)=>{
    for(const c of clades.filter(c=>(c.parent??0)===parent).sort((a,b)=>a.founded-b.founded||a.id-b.id)){
      rows.push({id:c.id,depth});place(c.id,depth+1);
    }
  };
  place(0,1);
  const end=Math.max(world.year,1),left=16,right=treeWidth-250;
  const x=(year:number)=>left+year/end*(right-left);
  const y=(row:number)=>14+row*rowHeight;
  const index=new Map(rows.map((r,i)=>[r.id,i]));
  const color=SPECIES_INFO[species].color;
  return <svg className="evo-history-chart evo-people-tree" viewBox={'0 0 '+treeWidth+' '+(rows.length*rowHeight+16)}
    role="img" aria-label={'Family tree of the peoples of the '+SPECIES_INFO[species].name}>
    {rows.map((row,i)=>{
      const clade=clades.find(c=>c.id===row.id);
      const from=clade?.founded??0,to=clade?.extinct??world.year;
      const count=living.get(row.id)??0,gone=clade?.extinct!==undefined;
      const parentRow=clade?index.get(clade.parent??0)??0:undefined;
      return <g key={row.id} opacity={gone?.55:1}>
        {parentRow!==undefined&&<path d={'M'+x(from)+','+y(parentRow)+' V'+y(i)+' H'+(x(from)+4)}
          fill="none" stroke={color} strokeWidth="1.4" opacity=".7"/>}
        <line x1={x(from)} x2={x(to)} y1={y(i)} y2={y(i)} stroke={color}
          strokeWidth={gone?2:3+Math.min(5,Math.log10(count+1)*2)} strokeDasharray={gone?'4 4':undefined}
          strokeLinecap="round"/>
        <text x={right+12} y={y(i)+4} fontSize="12" fill="#e4ddc8">{clade?.name??SPECIES_INFO[species].name}
          <tspan fill="#9fb2c7">{gone?'  gone by year '+to:'  '+count.toLocaleString('en-US')+' living'}</tspan>
        </text>
        {clade&&<title>{clade.name+': split off in year '+clade.founded+', set apart by '+
          (clade.mark.high?'greater ':'lesser ')+LOCUS_INFO[clade.mark.locus].name.toLowerCase()+'.'}</title>}
      </g>;
    })}
    <text x={left} y={rows.length*rowHeight+12} fontSize="11" fill="#839cb7" fontFamily="monospace">Year 0</text>
    <text x={right} y={rows.length*rowHeight+12} fontSize="11" fill="#839cb7" fontFamily="monospace"
      textAnchor="end">Year {world.year}</text>
  </svg>;
}
