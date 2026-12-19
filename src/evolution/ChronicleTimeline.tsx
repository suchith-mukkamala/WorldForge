import {useMemo,useState} from 'react';
import type {World} from './engine';
import {romanNumeral,type Chapter,type FateKind} from './storyteller';

export const FATE_ICON:Record<FateKind,string>={winter:'❄',fever:'☍',bounty:'❀',omen:'✶'};
const W=860,H=170,PAD={left:44,right:14,top:26,bottom:24};

/** Population over the world's history, with the Storyteller's chapters as
 * bands and its turns of fate marked where they fell. */
export function ChronicleTimeline({world,onChapter}:{world:World;onChapter?:(number:number)=>void}){
  const chapters=world.chronicle??[];
  const samples=world.history;
  const [hover,setHover]=useState<number>();
  const shape=useMemo(()=>{
    const first=samples[0]?.year??0,last=Math.max(first+1,samples[samples.length-1]?.year??1);
    const top=Math.max(10,...samples.map(s=>s.total));
    const nice=Math.pow(10,Math.floor(Math.log10(top))),max=Math.ceil(top/nice)*nice;
    const x=(year:number)=>PAD.left+(year-first)/(last-first)*(W-PAD.left-PAD.right);
    const y=(n:number)=>H-PAD.bottom-n/max*(H-PAD.top-PAD.bottom);
    const line=samples.map((s,i)=>(i?'L':'M')+x(s.year).toFixed(1)+','+y(s.total).toFixed(1)).join('');
    const area=line+'L'+x(last).toFixed(1)+','+y(0)+'L'+x(first).toFixed(1)+','+y(0)+'Z';
    return {first,last,max,x,y,line,area};
  },[samples]);
  if(samples.length<2)return null;
  const {first,last,max,x,y,line,area}=shape;
  const shown=chapters.filter(c=>c.year>first);
  const at=(year:number)=>samples.find(s=>s.year===year)??samples.reduce((a,b)=>Math.abs(b.year-year)<Math.abs(a.year-year)?b:a);
  const chapterOf=(year:number):Chapter|undefined=>chapters.find(c=>year>c.from&&year<=c.year);
  const point=hover===undefined?undefined:at(hover);
  const hoverChapter=hover===undefined?undefined:chapterOf(hover);
  const move=(event:React.PointerEvent<SVGSVGElement>)=>{
    const box=event.currentTarget.getBoundingClientRect();
    const px=(event.clientX-box.left)/box.width*W;
    const year=Math.round(first+(px-PAD.left)/(W-PAD.left-PAD.right)*(last-first));
    setHover(Math.max(first,Math.min(last,year)));
  };
  const summary='Population from year '+first+' to '+last+', peaking at '+
    Math.max(...samples.map(s=>s.total))+', across '+shown.length+' chapters.';
  return <figure className="evo-chronicle-timeline">
    <svg viewBox={'0 0 '+W+' '+H} role="img" aria-label={summary}
      onPointerMove={move} onPointerLeave={()=>setHover(undefined)}
      onClick={()=>{if(hoverChapter)onChapter?.(hoverChapter.number);}}
      style={{cursor:hoverChapter&&onChapter?'pointer':undefined}}>
      {shown.map((c,i)=>{
        const a=x(Math.max(first,c.from)),b=x(c.year);
        const on=hoverChapter?.number===c.number;
        return <g key={c.number}>
          <rect x={a} y={PAD.top-14} width={Math.max(0,b-a)} height={H-PAD.bottom-PAD.top+14}
            className={'band'+(i%2?' is-odd':'')+(on?' is-on':'')}/>
          {b-a>22&&<text x={(a+b)/2} y={PAD.top-4} className="band-label">{romanNumeral(c.number)}</text>}
        </g>;
      })}
      {[0,max/2,max].map(v=><g key={v}>
        <line x1={PAD.left} x2={W-PAD.right} y1={y(v)} y2={y(v)} className="grid"/>
        <text x={PAD.left-6} y={y(v)+4} className="axis" textAnchor="end">{v.toLocaleString()}</text>
      </g>)}
      <text x={PAD.left} y={H-6} className="axis">Year {first}</text>
      <text x={W-PAD.right} y={H-6} className="axis" textAnchor="end">Year {last}</text>
      <path d={area} className="area"/>
      <path d={line} className="line"/>
      {shown.filter(c=>c.fate).map(c=>{
        const s=at(c.year),cx=x(c.year),cy=y(s.total);
        return <g key={'f'+c.number} className={'fate is-'+c.fate!.kind}>
          <circle cx={cx} cy={cy} r={9}/>
          <text x={cx} y={cy+4} textAnchor="middle">{FATE_ICON[c.fate!.kind]}</text>
        </g>;
      })}
      {point&&<g className="cursor">
        <line x1={x(point.year)} x2={x(point.year)} y1={PAD.top} y2={H-PAD.bottom}/>
        <circle cx={x(point.year)} cy={y(point.total)} r={4}/>
      </g>}
    </svg>
    {point&&<div className="evo-chronicle-tip" style={{left:Math.min(80,Math.max(6,x(point.year)/W*100))+'%'}}>
      <div><b>Year {point.year}</b> · {point.total.toLocaleString()} living</div>
      {hoverChapter&&<span>Chapter {romanNumeral(hoverChapter.number)}: {hoverChapter.title}</span>}
    </div>}
  </figure>;
}

const escape=(text:string)=>text.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
/** The whole Chronicle as a standalone page, oldest chapter first. */
export function chronicleBook(world:World):string{
  const chapters=world.chronicle??[];
  const body=chapters.map(c=>'<section><p class="n">Chapter '+romanNumeral(c.number)+'</p><h2>'+escape(c.title)+
    '</h2><p class="y">Years '+c.from+' to '+c.year+' · '+c.population.toLocaleString()+' living</p><p>'+escape(c.text)+'</p>'+
    (c.moments.length?'<ul>'+c.moments.map(m=>'<li>'+escape(m)+'</li>').join('')+'</ul>':'')+
    (c.figure?'<aside><b>Figure of the age:</b> '+escape(c.figure.name)+'. '+escape(c.figure.deed)+'</aside>':'')+
    (c.fate?'<aside>'+FATE_ICON[c.fate.kind]+' '+escape(c.fate.text)+'</aside>':'')+'</section>').join('\n');
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>The Chronicle</title>'+
    '<style>body{max-width:720px;margin:40px auto;padding:0 20px;background:#f3e8cf;color:#3a2c1a;font:17px/1.65 Georgia,serif}'+
    'h1{text-align:center;font-size:40px;margin-bottom:4px}.sub{text-align:center;color:#7d6544;margin-bottom:40px}'+
    'section{border-top:1px solid #c8b083;padding:24px 0}.n{letter-spacing:.14em;text-transform:uppercase;font-size:12px;color:#8a6a3c;margin:0}'+
    'h2{margin:2px 0}.y{font-size:13px;color:#7d6544;margin-top:0}ul{font-style:italic;color:#5c4729;font-size:15px}'+
    'aside{margin-top:10px;padding:8px 12px;border-left:3px solid #8a6a3c;background:rgba(60,40,20,.07);font-size:15px}</style></head><body>'+
    '<h1>The Chronicle</h1><p class="sub">As written by the Storyteller, to year '+world.year+'</p>'+body+'</body></html>';
}
