import {CONDITION_INFO,GENE_LOCI,LOCUS_INFO,conditionsOf,traitValue} from './genetics';
import type {Agent,LineageRecord,World} from './engine';
import {cladeName} from './speciation';

/** One person's two copies of every gene and the conditions they carry. */
export function GeneticProfile({person,world}:{person:Pick<Agent|LineageRecord,'genome'|'species'|'clade'>;
  world?:Pick<World,'clades'>}){
  const genome=person.genome;
  if(!genome)return null;
  const conditions=conditionsOf(genome);
  const people=world&&person.clade!==undefined?cladeName(world,person):undefined;
  return <section className="evo-genome" aria-label="Genes">
    <small className="evo-genome-title">⚘ INHERITED GENES</small>
    {people&&<p className="evo-genome-people">Of the <b>{people}</b></p>}
    <ul className="evo-genome-loci">
      {GENE_LOCI.map((locus,i)=>{
        const value=traitValue(genome,locus),[a,b]=genome.loci[i];
        const info=LOCUS_INFO[locus];
        return <li key={locus} title={info.about}>
          <span>{info.name}</span>
          <span className="evo-genome-bar" aria-hidden="true">
            <i style={{left:pct(Math.min(a,b)),width:pct(Math.abs(a-b)+.004,0)}}/>
            <b style={{left:pct(value)}}/>
          </span>
          <em>{value<.9?info.low:value>1.1?info.high:'Typical'}</em>
          <small>{a.toFixed(2)} / {b.toFixed(2)}</small>
        </li>;
      })}
    </ul>
    {conditions.length?<ul className="evo-genome-conditions">
      {conditions.map(({info,status})=><li key={info.id}
        className={'is-'+info.kind+' is-'+status}>
        <b>{info.name}</b> <span>{status==='affected'?
          (info.mode==='balanced'?'two copies':'affected'):'carrier'}</span>
        <p>{status==='carrier'?info.carrierEffect??
          'Carries one hidden copy. No effect, but children may inherit it.':
          CONDITION_INFO[info.id].effect}</p>
      </li>)}
    </ul>:<p className="evo-genome-none">Carries no known inherited conditions.</p>}
  </section>;
}
/** Allele values run from 0.4 to 1.6. */
function pct(value:number,offset=.4){
  return ((value-offset)/1.2*100).toFixed(1)+'%';
}
