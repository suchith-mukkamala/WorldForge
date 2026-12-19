import type {World} from './engine';
import {ChronicleTimeline,chronicleBook} from './ChronicleTimeline';
import {CHAPTER_YEARS,MOOD_INFO,MOODS,romanNumeral,type FateKind,type StorytellerMood} from './storyteller';

const FATE_MARK:Record<FateKind,{icon:string;label:string}>={
  winter:{icon:'❄',label:'A turn of fate'},
  fever:{icon:'☍',label:'A turn of fate'},
  bounty:{icon:'❀',label:'A gift of fate'},
  omen:{icon:'✶',label:'An omen'},
};

/** The book the Storyteller writes: one chapter for each age of the world,
 * newest first, with the turns of fate it staged along the way. */
export function ChronicleView({world,onInvite,onMood,onOpenPerson}:{world:World;
  /** Brings the Storyteller into a world made without one. */
  onInvite?:()=>void;
  /** Changes how the Storyteller treats the world. */
  onMood?:(mood:StorytellerMood)=>void;
  /** Opens a person's life story. */
  onOpenPerson?:(id:number)=>void}){
  const chapters=world.chronicle??[];
  const mood=world.settings.storytellerMood??'balanced';
  const next=(Math.floor(world.year/CHAPTER_YEARS)+1)*CHAPTER_YEARS;
  return <main className="evo-history-page evo-chronicle">
    <header className="evo-section-header"><div>
      <span className="evo-overline">WORLDFORGE / THE STORYTELLER</span>
      <h2>The Chronicle</h2>
      {world.settings.storyteller?<p>Every {CHAPTER_YEARS} years the Storyteller looks over the world
        and writes a chapter of its history. Like a game master, it watches how things are going: a
        world that has thrived for too long may meet a hard winter or a fever, and a world in trouble
        may be granted a good harvest. Its turns of fate run through the simulation, so genes,
        healers and full granaries decide who comes through.</p>:
      <p>No one is writing this world's history yet. Invite the Storyteller and it will write a
        chapter every {CHAPTER_YEARS} years, and now and then stage a turn of fate: a long winter,
        a fever, a bountiful harvest or a strange omen.</p>}
      {!world.settings.storyteller&&onInvite&&<button type="button" className="evo-chronicle-invite"
        onClick={onInvite}>❦ Invite the Storyteller</button>}
    </div></header>
    {world.settings.storyteller&&<div className="evo-chronicle-controls">
      <p className="evo-chronicle-next">
        {chapters.length?'The next chapter':'The first chapter'} will be written in year {next}.</p>
      {onMood&&<div className="evo-chronicle-mood" role="group" aria-label="The Storyteller's mood">
        <small>Mood</small>
        {MOODS.map(m=><button key={m} type="button" className={m===mood?'is-on':''}
          aria-pressed={m===mood} title={MOOD_INFO[m].text} onClick={()=>onMood(m)}>
          {MOOD_INFO[m].name}</button>)}
        <span>{MOOD_INFO[mood].text}</span>
      </div>}
    </div>}
    {chapters.length>0&&<>
      <ChronicleTimeline world={world} onChapter={n=>document.getElementById('chronicle-chapter-'+n)
        ?.scrollIntoView({behavior:'smooth',block:'start'})}/>
      <button type="button" className="evo-chronicle-save" onClick={()=>{
        const url=URL.createObjectURL(new Blob([chronicleBook(world)],{type:'text/html'}));
        const link=document.createElement('a');
        link.href=url;link.download='chronicle-year-'+world.year+'.html';link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      }}>⤓ Save the Chronicle as a book</button>
    </>}
    <ol className="evo-chronicle-book" reversed>
      {[...chapters].reverse().map(chapter=>{
        const mark=chapter.fate&&FATE_MARK[chapter.fate.kind];
        return <li key={chapter.number} id={'chronicle-chapter-'+chapter.number} className="evo-chronicle-chapter">
          <header>
            <span className="evo-chronicle-number">Chapter {romanNumeral(chapter.number)}</span>
            <h3>{chapter.title}</h3>
            <span className="evo-chronicle-years">Years {chapter.from} to {chapter.year} ·{' '}
              {chapter.population.toLocaleString()} living</span>
          </header>
          <p className="evo-chronicle-text">{chapter.text}</p>
          {chapter.moments.length>0&&<ul className="evo-chronicle-moments" aria-label="Remembered moments">
            {chapter.moments.map((moment,i)=><li key={i}>{moment}</li>)}
          </ul>}
          {chapter.figure&&<aside className="evo-chronicle-figure">
            <span aria-hidden="true">♜</span>
            <div><b>Figure of the age</b>
              {onOpenPerson?<button type="button" className="evo-chronicle-name"
                onClick={()=>onOpenPerson(chapter.figure!.id)}>{chapter.figure.name}</button>:
                <strong className="evo-chronicle-name">{chapter.figure.name}</strong>}
              <p>{chapter.figure.deed.replace(/\.$/,'')} (year {chapter.figure.year}).</p></div>
          </aside>}
          {chapter.fate&&mark&&<aside className={'evo-chronicle-fate is-'+chapter.fate.kind}>
            <span aria-hidden="true">{mark.icon}</span>
            <div><b>{mark.label}</b><p>{chapter.fate.text}</p></div>
          </aside>}
        </li>;
      })}
    </ol>
  </main>;
}
