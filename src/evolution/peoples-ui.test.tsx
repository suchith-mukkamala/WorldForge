import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {advanceWorld,createWorld} from './engine';
import {GENE_LOCI} from './genetics';
import {GenePoolView} from './GenePoolView';
import {GeneticProfile} from './GeneticProfile';

describe('v2.45: peoples on the Gene Pool page',()=>{
  const world=structuredClone(advanceWorld(createWorld({seed:81,size:'small',genetics:true}),10));
  const humans=world.agents.filter(a=>a.species==='human');
  it('explains peoples before any have split off',()=>{
    const html=renderToStaticMarkup(<GenePoolView world={world}/>);
    expect(html).toContain('PEOPLES OF THE HUMANS');
    expect(html).toContain('split off yet');
  });
  it('draws each people with its parent and names the people of a person',()=>{
    const split=structuredClone(world);
    const base={species:'human' as const,origin:{x:1,y:1},traits:GENE_LOCI.map(()=>1)};
    split.clades=[{...base,id:1,name:'Frost Humans of Westfold',founded:4,mark:{locus:'cold',high:true}},
      {...base,id:2,name:'Tall Humans of Brightford',parent:1,founded:8,extinct:9,mark:{locus:'stature',high:true}}];
    split.agents.find(a=>a.id===humans[0].id)!.clade=1;
    const html=renderToStaticMarkup(<GenePoolView world={split}/>);
    expect(html).toContain('Frost Humans of Westfold');
    expect(html).toContain('gone by year 9');
    expect(html).toContain('1 living');
    const profile=renderToStaticMarkup(<GeneticProfile world={split}
      person={split.agents.find(a=>a.id===humans[0].id)!}/>);
    expect(profile).toContain('Of the <b>Frost Humans of Westfold</b>');
  });
});
