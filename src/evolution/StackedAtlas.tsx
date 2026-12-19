import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ATLAS_TOWN_ZOOM,atlasCloseupZoom,atlasLevel,atlasScrollGeometry} from './atlasMap';
import {CaveCutaway} from './CaveCutaway';
import {describeWeather} from './climate';
import {BIOME_INFO,type Brush,type World} from './engine';
import {DepthCanvas} from './DepthCanvas';
import type {DepthCamera} from './depthProjection';
import {MAX_ATLAS_ZOOM,stepAtlasZoom,boundedMapZoom,captureWorldZoomAnchor,gestureZoomFactor,isMapPanDrag,
  mapScrollForDrag,restoreWorldZoomAnchor,type WorldZoomAnchor} from './mapGestures';
import {ATLAS_PERSON_SIZE} from './personSpriteScale';
import type {Point} from './motion';
import {caveConnections,caveRoomName,realmCaverns,type CaveConnection} from './realmCaverns';
import {cavernFeederCourse,realmWater,realmWaterStatus} from './realmWater';
import {REALM_ATLAS_PERSON_HEIGHT} from './RealmAtlasResident';
import {RealmReliefCanvas} from './RealmReliefCanvas';
import {seaPoint} from './shipSave';
import {STACKED_CAMERA,STACKED_RELIEF,STACKED_SEA,stackedProjection} from './stackedProjection';
import {exposedRock,hangingVines,paintCutRock,paintHangingVines,rockColor} from './strataRock';
import {topographyForWorld} from './topography';
import {projectWorldLayer,realmLinkName,realmPeopleName,realmResidents,type RealmLink,type RealmMap} from './underworld';
import {UNDERWORLD_BIOMES} from './underworldArt';
import {volcanicDay,volcanoPhase} from './volcanism';
import {worldShape} from './worldOutline';

type Projection=ReturnType<typeof stackedProjection>;
type Selection={layer:'surface'|'underworld';cell:number};
type CameraMove={anchor:WorldZoomAnchor}|{point:Point};
const inspect:Brush={kind:'inspect'};
const ignoreEdit=()=>{};
const geology={seep:'Water seep',skylight:'Cave skylight',fault:'Volcanic fracture'};
const connectionName=(site:CaveConnection)=>site.overflow?'Overflow seep':geology[site.kind];

function poly(ctx:CanvasRenderingContext2D,points:readonly Point[],ink:string){
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
  ctx.closePath();ctx.fillStyle=ink;ctx.fill();
}

function StackedRock({projection,world,links,active}:{projection:Projection;world:World;
  links:readonly {surface:Point;underworld:Point;link:RealmLink}[];active?:number}){
  const ref=useRef<HTMLCanvasElement>(null);
  const {size,surface,upperCrust,lowerTop}=projection;
  const seed=world.settings.seed;
  const shape=worldShape(world);
  const rock=useMemo(()=>exposedRock(world,surface.frontX,surface.frontY,upperCrust,seed,
    'surface',(x,y)=>surface.projectSmooth(x,y,STACKED_SEA),shape),
    [world.width,world.height,surface,upperCrust,seed,shape]);
  const vines=useMemo(()=>hangingVines(rock,lowerTop,seed),[rock,lowerTop,seed]);
  const scale=Math.min(1,Math.sqrt(1_900_000/(size.width*size.height)));
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext('2d');
    if(!canvas||!ctx)return;
    ctx.setTransform(canvas.width/size.width,0,0,canvas.height/size.height,0,0);
    ctx.clearRect(0,0,size.width,size.height);
    paintCutRock(rock,'surface',(points,ink)=>poly(ctx,points,rockColor(ink)));
    paintHangingVines(ctx,vines);
    for(const shaft of links){
      const a=shaft.surface,b=shaft.underworld,on=shaft.link.surface===active;
      const bend={x:a.x,y:a.y+(b.y-a.y)*.74};
      const path=()=>{
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(bend.x,bend.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      };
      if(on){
        ctx.strokeStyle='#2d252d';ctx.lineWidth=8;path();
        ctx.strokeStyle='#f4cf8b';ctx.lineWidth=4;path();
      }
      ctx.strokeStyle=on?'#fff0b8':'#caa7778c';ctx.lineWidth=on?1:2;
      ctx.setLineDash(on?[4,4]:[3,7]);path();ctx.setLineDash([]);
    }
  },[size,rock,vines,links,active]);
  return <canvas ref={ref} className="strata-rock" aria-hidden="true" data-vines={vines.length}
    width={Math.ceil(size.width*scale)} height={Math.ceil(size.height*scale)}/>;
}

export function StackedAtlas({world,map:floor,at,onSurface,onUnderworld,showClouds,onToggleClouds}:{world:World;map:RealmMap;
  at?:number;showClouds?:boolean;onToggleClouds?:()=>void;onSurface:(cell:number)=>void;onUnderworld:(cell?:number)=>void}){
  const [camera,setCamera]=useState<DepthCamera>(STACKED_CAMERA);
  const [zoom,setZoom]=useState(1),[selected,setSelected]=useState<Selection>();
  const [roof,setRoof]=useState(false);
  const water=realmWater(world,floor),map=water?.map??floor;
  const maxHeight=useMemo(()=>map.heights.reduce((max,value)=>Math.max(max,value),0),[map]);
  const elevations=topographyForWorld(world).heights;
  const projection=useMemo(()=>stackedProjection(world,map,camera,maxHeight,STACKED_RELIEF,elevations),
    [world.width,world.height,world.worldTree,map,camera,maxHeight,elevations]);
  const {surface,size,lowerTop,lowerHeight,underneath}=projection;
  const street=atlasLevel(zoom)==='street';
  const residents=useMemo(()=>street?realmResidents(world,map):[],[street,world,map]);
  const caverns=realmCaverns(floor);
  const connections=useMemo(()=>caveConnections(world,floor,caverns),[floor,caverns,elevations,world.underworld?.watershed]);
  const openings=connections.filter(site=>site.kind!=='fault');
  const feature=selected?connections.find(site=>
    (selected.layer==='surface'?site.surface:site.cell)===selected.cell):undefined;
  const visibleConnections=useMemo(()=>roof?connections:feature?[feature]:[],[roof,connections,feature]);
  const links=useMemo(()=>map.links.filter(link=>link.kind==='crater'||
    world.descent?.realm?.chart.includes(link.surface)).map(link=>{
    const a=seaPoint(world.width,link.surface),b=seaPoint(map.width,link.cell);
    const top=surface.projectSmooth(a.x,a.y,elevations[link.surface]);
    const bottom=underneath(b.x,b.y,map.heights[link.cell]);
    return {link,surface:top,underworld:{x:bottom.x,y:bottom.y+lowerTop}};
  }),[projection,map.links,elevations,world.descent?.realm?.chart]);
  const corresponding=links.find(shaft=>selected&&
    (selected.layer==='surface'?shaft.link.surface===selected.cell:shaft.link.cell===selected.cell));
  const chosen=selected&&seaPoint(selected.layer==='surface'?world.width:map.width,selected.cell);
  const localWeather=selected?.layer==='surface'?describeWeather(world,selected.cell):undefined;
  const town=selected?.layer==='underworld'?map.towns.find(town=>town.index===selected.cell):undefined;
  const vent=corresponding&&world.volcanicLayout?.vents.find(vent=>vent.rim===corresponding.link.surface);
  const title=town?.name??(corresponding&&realmLinkName(world,corresponding.link))??
    (selected?.layer==='surface'?BIOME_INFO[world.tiles[selected.cell].biome].name:
      selected?UNDERWORLD_BIOMES[map.biomes[selected.cell]].name:'Two layers of one world');
  const viewport=useRef<HTMLDivElement>(null),sheet=useRef<HTMLDivElement>(null);
  const pending=useRef<CameraMove|undefined>(undefined);
  const drag=useRef<{id:number;p:Point;scrollLeft:number;scrollTop:number;moving:boolean}|undefined>(undefined);
  const suppress=useRef(false);
  const lastZoom=useRef(zoom);lastZoom.current=zoom;
  const spot=(p:Point)=>({left:p.x/size.width*100+'%',top:p.y/size.height*100+'%'});
  const centered=(p:Point)=>{
    const port=viewport.current,page=sheet.current;
    if(!port||!page)return;
    port.scrollTo(page.offsetLeft+p.x/size.width*page.offsetWidth-port.clientWidth/2,
      page.offsetTop+p.y/size.height*page.offsetHeight-port.clientHeight/2);
  };
  useLayoutEffect(()=>{
    const move=pending.current,port=viewport.current,page=sheet.current;
    if(!move||!port||!page)return;
    pending.current=undefined;
    if('point' in move){centered(move.point);return;}
    const offset=restoreWorldZoomAnchor(move.anchor,atlasScrollGeometry(port,page));
    port.scrollTo(offset.x+page.offsetLeft,offset.y+page.offsetTop);
  },[zoom,projection]);
  function zoomTo(value:number,p?:Point){
    const next=boundedMapZoom(value),port=viewport.current,page=sheet.current;
    if(!port||!page||next===lastZoom.current)return;
    pending.current={anchor:captureWorldZoomAnchor(atlasScrollGeometry(port,page),
      p??{x:port.clientWidth/2,y:port.clientHeight/2})};
    setZoom(next);
  }
  useEffect(()=>{
    const port=viewport.current;
    if(!port)return;
    const wheel=(event:WheelEvent)=>{
      if(!event.ctrlKey&&!event.metaKey)return;
      event.preventDefault();
      const box=port.getBoundingClientRect();
      zoomTo(lastZoom.current*gestureZoomFactor(event.deltaY,event.deltaMode),
        {x:event.clientX-box.left,y:event.clientY-box.top});
    };
    port.addEventListener('wheel',wheel,{passive:false});
    return ()=>port.removeEventListener('wheel',wheel);
  },[]);
  const fit=()=>{pending.current=undefined;setZoom(1);viewport.current?.scrollTo(0,0);};
  const focus=(p:Point,spriteHeight?:number)=>{
    const next=spriteHeight?atlasCloseupZoom(zoom,sheet.current?.offsetWidth??0,size.width,spriteHeight):ATLAS_TOWN_ZOOM;
    if(zoom>=next){centered(p);return;}
    pending.current={point:p};setZoom(next);
  };
  const visitLink=(layer:Selection['layer'],shaft:typeof links[number])=>{
    setSelected({layer,cell:layer==='surface'?shaft.link.surface:shaft.link.cell});
  };
  const surfacePoint=(cell:number)=>{
    const {x,y}=seaPoint(world.width,cell);
    return surface.projectSmooth(x,y,elevations[cell]);
  };
  const lowerPoint=(cell:number)=>{
    const {x,y}=seaPoint(map.width,cell),p=underneath(x,y,map.heights[cell]);
    return {x:p.x,y:p.y+lowerTop};
  };
  return <div className="evo-playground-layout strata-layout">
    <section className="evo-map-card" aria-label="Stacked 3D world">
      <div className="evo-card-heading evo-map-heading">
        <div className="atlas-map-title"><strong>Stacked 3D</strong><small>Surface above the Underworld</small></div>
        <div className="evo-map-actions">
          <button type="button" aria-label="Rotate left" onClick={()=>setCamera(c=>({...c,yaw:(c.yaw+315)%360}))}>↶</button>
          <button type="button" aria-label="Rotate right" onClick={()=>setCamera(c=>({...c,yaw:(c.yaw+45)%360}))}>↷</button>
          <button type="button" aria-pressed={camera.pitch!==STACKED_CAMERA.pitch}
            onClick={()=>setCamera(c=>({...c,pitch:c.pitch===STACKED_CAMERA.pitch?42:STACKED_CAMERA.pitch}))}>Tilt</button>
          <button type="button" className="strata-roof-toggle" aria-pressed={roof}
            onClick={()=>setRoof(value=>!value)}>Cave roof</button>
          {onToggleClouds&&<button type="button" aria-pressed={showClouds}
            onClick={onToggleClouds}>Weather</button>}
          <button type="button" onClick={fit}>Fit both</button>
          <button type="button" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>zoomTo(stepAtlasZoom(zoom,-1))}>−</button>
          <button type="button" aria-label="Zoom in" disabled={zoom>=MAX_ATLAS_ZOOM} onClick={()=>zoomTo(stepAtlasZoom(zoom,1))}>+</button>
        </div>
      </div>
      <div className="evo-map-scroll atlas-viewport strata-viewport" ref={viewport} tabIndex={0}
        role="region" aria-label="Pan and zoom both world layers"
        onKeyDown={event=>{
          if(event.target!==event.currentTarget)return;
          if(event.key==='+'||event.key==='-'){event.preventDefault();zoomTo(stepAtlasZoom(zoom,event.key==='+'?1:-1));}
          if(event.key==='Home'){event.preventDefault();fit();}
        }}
        onPointerDown={event=>{
          suppress.current=false;
          if(event.pointerType!=='mouse'||event.button!==0||
            event.target instanceof Element&&event.target.closest('button'))return;
          drag.current={id:event.pointerId,p:{x:event.clientX,y:event.clientY},
            scrollLeft:event.currentTarget.scrollLeft,scrollTop:event.currentTarget.scrollTop,moving:false};
        }}
        onPointerMove={event=>{
          const start=drag.current;
          if(!start||start.id!==event.pointerId)return;
          const dx=event.clientX-start.p.x,dy=event.clientY-start.p.y;
          if(!start.moving&&!isMapPanDrag(dx,dy))return;
          if(!start.moving)event.currentTarget.setPointerCapture(event.pointerId);
          start.moving=true;suppress.current=true;
          const p=mapScrollForDrag(start,{x:dx,y:dy});
          event.currentTarget.scrollTo(p.x,p.y);
        }}
        onPointerLeave={()=>{if(!drag.current?.moving)drag.current=undefined;}}
        onPointerUp={()=>{drag.current=undefined;}}
        onPointerCancel={()=>{drag.current=undefined;suppress.current=false;}}
        onClickCapture={event=>{
          if(!suppress.current)return;
          suppress.current=false;event.stopPropagation();
        }}>
        <div className="atlas-sheet strata-sheet" ref={sheet}
          style={{width:'min('+zoom*100+'%, calc(var(--atlas-height) * '+zoom*size.width/size.height+'))',
            aspectRatio:size.width+'/'+size.height}}>
          {(roof||feature)&&<CaveCutaway projection={projection} map={map} plan={caverns} worldSize={world}
            roof={roof} connections={visibleConnections} elevations={elevations}/>}
          <StackedRock projection={projection} world={world} links={links} active={corresponding?.link.surface}/>
          <div className="strata-level strata-upper" style={{height:surface.size.height/size.height*100+'%'}}>
            <DepthCanvas world={world} overlay="terrain" brush={inspect}
              river={water&&feature?.kind==='seep'?cavernFeederCourse(water):undefined}
              selected={selected?.layer==='surface'?chosen??null:null}
              onSelect={(x,y)=>setSelected({layer:'surface',cell:y*world.width+x})}
              onEdit={ignoreEdit} camera={camera} relief={STACKED_RELIEF} zoom={zoom} fillWidth cutaway showClouds={showClouds}/>
          </div>
          <div className="strata-level strata-lower" style={{top:lowerTop/size.height*100+'%',height:lowerHeight/size.height*100+'%'}}>
            <RealmReliefCanvas zoom={zoom} map={map} projection={projection.lower} camera={camera} day={volcanicDay(world)}
              selected={selected?.layer==='underworld'?selected.cell:undefined} residents={residents}
              onSelect={cell=>setSelected({layer:'underworld',cell})}/>
          </div>
          {openings.map(site=><span key={site.surface} className="strata-geology" data-kind={site.kind}
            data-active={feature===site||undefined} style={spot(surfacePoint(site.surface))} aria-hidden="true"/>)}
          <span className="strata-label strata-label-surface">Surface</span>
          <span className="strata-label strata-label-realm" style={{top:lowerTop/size.height*100+'%'}}>Underworld</span>
          {links.map(shaft=><div className="strata-pair" key={shaft.link.surface} data-shaft={shaft.link.surface}>
            {(['surface','underworld'] as const).map(layer=><button key={layer} type="button"
              className="strata-pin" data-layer={layer} data-active={corresponding===shaft||undefined}
              aria-label={realmLinkName(world,shaft.link)+' shaft on '+(layer==='surface'?'Surface':'Underworld')}
              title={realmLinkName(world,shaft.link)} style={spot(shaft[layer])}
              onClick={()=>visitLink(layer,shaft)}>{layer==='surface'?'▴':'◆'}</button>)}
          </div>)}
          {map.towns.map(town=><button type="button" className="strata-pin strata-town" key={town.id}
            aria-label={'Inspect '+town.name} title={town.name} style={spot(lowerPoint(town.index))}
            onClick={()=>{
              setSelected({layer:'underworld',cell:town.index});
              focus(lowerPoint(town.index),REALM_ATLAS_PERSON_HEIGHT*projection.lower.blockScale);
            }}>▪</button>)}
          {at!==undefined&&<span className="strata-mortal" style={spot(lowerPoint(at))} title="Your mortal"/>}
        </div>
      </div>
      <div className="strata-footer"><span>Drag to pan · Rotate both layers together</span><span>{Math.round(zoom*100)}%</span></div>
    </section>
    <aside className="strata-inspector">
      <section className="evo-section-card" aria-label="Stacked layer details">
        <div className="evo-card-heading"><strong>{title}</strong></div>
        <div className="strata-details">
          {selected&&chosen?<p>{selected.layer==='surface'?'Surface':'Underworld'} · X {chosen.x} · Y {chosen.y}</p>:
            <p>Select a crater shaft to trace the passage between layers.</p>}
          {localWeather&&<p data-weather={localWeather.kind}>{localWeather.title}</p>}
          {vent&&<p>{volcanoPhase(world,vent)} · Volcano</p>}
          {selected?.layer==='underworld'&&<p>{caveRoomName(caverns,selected.cell)}
            {' · '}{caverns.clearance[selected.cell]} blocks of headroom</p>}
          {feature&&<p>{connectionName(feature)}</p>}
          {water&&(feature?.kind==='seep'||!selected)&&<p aria-label="Cave water" data-water-level={water.level}
            data-water-route={water.route}>{realmWaterStatus(water)}</p>}
          {feature&&feature.kind!=='fault'&&<button className="atlas-terrain-cell-zoom" type="button" onClick={()=>{
            const layer=selected?.layer==='surface'?'underworld':'surface';
            const cell=layer==='surface'?feature.surface:feature.cell;
            setSelected({layer,cell});focus(layer==='surface'?surfacePoint(cell):lowerPoint(cell));
          }}>Inspect {selected?.layer==='surface'?'below':'above'}</button>}
          {selected?.layer==='underworld'&&residents.filter(resident=>resident.index===selected.cell)
            .map(resident=><p key={resident.id}>{resident.name} · {realmPeopleName(resident.people)}</p>)}
          {selected&&zoom<MAX_ATLAS_ZOOM&&<button type="button" className="atlas-terrain-cell-zoom" onClick={()=>{
            if(selected.layer==='surface')focus(surfacePoint(selected.cell),ATLAS_PERSON_SIZE.height);
            else focus(lowerPoint(selected.cell),REALM_ATLAS_PERSON_HEIGHT*projection.lower.blockScale);
          }}>Zoom to place</button>}
          {town&&world.underworld&&<p>{world.underworld.population[town.id].demons} demons
            {' · '}{world.underworld.population[town.id].ashBorne} Ash Borne</p>}
          {corresponding&&<button className="atlas-terrain-cell-zoom" type="button" onClick={()=>{
            const layer=selected?.layer==='surface'?'underworld':'surface';
            visitLink(layer,corresponding);focus(corresponding[layer]);
          }}>Follow shaft {selected?.layer==='surface'?'down':'up'}</button>}
          {selected?.layer==='surface'&&<button type="button" className="atlas-terrain-cell-zoom"
            onClick={()=>onSurface(selected.cell)}>Open Surface atlas</button>}
          {selected?.layer==='underworld'&&<button type="button" className="atlas-terrain-cell-zoom"
            onClick={()=>onUnderworld(feature?.surface??corresponding?.link.surface??projectWorldLayer(selected.cell,map,world))}>
            Open Underworld atlas</button>}
          {openings.length>0&&<details className="strata-openings">
            <summary>Natural openings</summary>
            {openings.map(site=><button key={site.surface} type="button" className="atlas-terrain-cell-zoom"
              onClick={event=>{
                event.currentTarget.closest('details')?.removeAttribute('open');
                setSelected({layer:'surface',cell:site.surface});focus(surfacePoint(site.surface));
              }}>{connectionName(site)}</button>)}
          </details>}
          <div className="strata-focus-row">
            <button type="button" className="atlas-terrain-cell-zoom"
              onClick={()=>focus(surfacePoint(Math.floor(world.height/2)*world.width+Math.floor(world.width/2)))}>
              Focus Surface</button>
            <button type="button" className="atlas-terrain-cell-zoom"
              onClick={()=>focus(lowerPoint(at??Math.floor(map.height/2)*map.width+Math.floor(map.width/2)))}>
              Focus Underworld</button>
          </div>
        </div>
      </section>
    </aside>
  </div>;
}
