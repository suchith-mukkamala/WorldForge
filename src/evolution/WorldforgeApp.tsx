import {awakenGenetics} from './genetics';
import {inviteStoryteller,romanNumeral,setStorytellerMood,type Chapter} from './storyteller';
import {ChronicleView} from './ChronicleView';
import {TIMES_OF_DAY,TIME_OF_DAY_LABEL,type TimeOfDay} from './sceneLighting';
import {ATLAS_PERSON_SIZE} from './personSpriteScale';
import {calderaRiver} from './caldera';
import {enableVolcanicWorld,ventHasGround,volcanicIslandName,volcanoName} from './volcanicGeography';
import {initializeUnderworld,underworldMap} from './underworld';
import {WorldLayerSwitch} from './WorldLayerSwitch';
import {volcanoPhase} from './volcanism';
import {lazy,Suspense,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import type {ChangeEvent,SetStateAction} from 'react';
import {receiveSimulationWorld,shouldAcceptSimulation,type PendingSimulation,
  type SimulationRequest,type SimulationReply} from './simulationProtocol';
import {advanceInBackground,advanceInSlices} from './advanceInBackground';
import {WORLD_CELL_SIZE,WorldCanvas,type MapOverlay} from './WorldCanvas';
import {DepthCanvas} from './DepthCanvas';
import {CAMERA_PITCHES,RELIEF_LEVELS,
  type CameraPitch,type ReliefLevel} from './depthProjection';
import {MapLayerLegend} from './MapLayerLegend';
import {RiverGuide} from './RiverGuide';
import {cavernFeederCourse,realmWater} from './realmWater';
import {riverCourses} from './riverCourses';
import {visibleAtlasSite} from './riverDiscoveries';
import {TradePanel} from './TradePanel';
import {enableLivingBiomes,woodlandCover,woodlandHabitat} from './woodland';
import {enableClimateEcology} from './climateEcology';
import {describeWeather} from './climate';
import {herdAt,WILDLIFE_LABELS} from './wildlife';
import {ANIMAL_NAMES,surfaceFruitAt,surfaceHerds} from './surfaceLife';
import {FRUIT,fruitStatus} from './fruitTrees';
import {enableTerrainCells,terrainCellsIn} from './terrainCells';
import {TerrainCellPanel} from './TerrainCellPanel';
import {DEFAULT_LANDFORMS,settlementGeography} from './regionalGeography';
import {sceneAtmosphere} from './sceneAtmosphere';
import {WORLD_TREE_BLOCK} from './worldTree';
import {CAVE_FINDS,chartedTidalCaves,coastTide} from './tidalCaves';
import {createDepthProjector,DEPTH_RISE,DEPTH_TILE_WIDTH,interpolatedGroundHeight} from './depthProjection';
import {topographyForWorld} from './topography';
import {readWorldPerspective,writeWorldPerspective} from './worldViewPreferences';
import {godModeShortcut} from './appShortcuts';
import {MAX_ATLAS_ZOOM,stepAtlasZoom,boundedMapZoom,captureWorldZoomAnchor,gestureZoomFactor,
  isMapPanDrag,mapScrollForDrag,restoreWorldZoomAnchor,
  type WorldZoomAnchor} from './mapGestures';
import {yawForRightDrag} from './orbitGestures';
import {enablePhysicalTerrain,hasPhysicalTerrain,terrainFarmFactor,
  terrainRuggedness} from './terrainPhysics';
import {elevationAt} from './topography';
import {hydrologyForWorld} from './hydrology';
import {calendarDate,DAYS_PER_YEAR,MONTH_NAMES,TIME_RATES,
  type TimeRate} from './calendar';
import type {Point} from './motion';
import {ATLAS_PLACE_ZOOM,ATLAS_PEOPLE_ZOOM,ATLAS_STREET_ZOOM,ATLAS_TOWN_ZOOM,atlasCloseupZoom,atlasLevel,atlasScrollGeometry} from './atlasMap';
import {AtlasPlacePicker,AtlasSettlementMarkers} from './AtlasPlaces';
import {AtlasTownCard} from './AtlasTownCard';
import {enableSkylands,skylandMesh,skylandName,type Skyland} from './skylands';
import {PixelPortrait} from './PixelPortrait';
import {RankProfile} from './RankProfile';
import {WorldCreator} from './WorldCreator';
import {DivineDescentCreator} from './DivineDescentCreator';
import {createMortal,setDescentMode,type MortalCreation} from './divineDescent';
import {freshWorldSeed} from './worldSeeds';
import {DEFAULT_WORLD_LAYOUT,geographyForSeed,isMultiIslandLayout,
  WORLD_LAYOUT_NAMES} from './worldGeography';
import {EvolutionHistory} from './EvolutionHistory';
import {GenePoolView} from './GenePoolView';
import {GeneticProfile} from './GeneticProfile';
import {WorldFamily} from './WorldFamily';
import {PeopleDirectory} from './PeopleDirectory';
import {DivineCodex} from './DivineCodex';
import {ancientSiteName,TOPIC_INFO} from './knowledge';
import {DivinePowers} from './DivinePowers';
import {BUILDING_LABELS} from './construction';
import {RESOURCE_LABELS,RESOURCE_COLORS} from './resources';
import {intervene,type DivineAction} from './divine';
import {personName,isPersonFavorite,renamePerson,togglePersonFavorite,
  toggleSettlementFavorite,renameSettlement,knownSettlements} from './identity';
import {hybridFraction,traitProfile,ancestryLabel} from './family';
import {lifeStage,CAREER_LABELS} from './development';
import {GOAL_LABELS} from './mind';
const KnowledgeCodex=lazy(()=>import('./KnowledgeCodex').then(m=>({default:m.KnowledgeCodex})));
const CultureCodex=lazy(()=>import('./CultureCodex').then(m=>({default:m.CultureCodex})));
const SettlementView=lazy(()=>import('./SettlementView').then(m=>({default:m.SettlementView})));
const StackedAtlas=lazy(()=>import('./StackedAtlas').then(m=>({default:m.StackedAtlas})));
const UnderworldAtlas=lazy(()=>import('./UnderworldAtlas').then(m=>({default:m.UnderworldAtlas})));
const MortalAdventure=lazy(()=>import('./MortalAdventure').then(m=>({default:m.MortalAdventure})));
import {readSavedWorld,MAX_WORLD_FILE_BYTES,loadDatabaseSnapshot,
  saveDatabaseWorld,persistBrowserWorld,readBrowserSaveKeys,resolveStartupSave,
} from './storage';
export {readSavedWorld} from './storage';
import {
  BIOME_INFO,BIOMES,DEFAULT_SETTINGS,SPECIES,SPECIES_INFO,
  createWorld,editWorld,population,
  type Brush,type World,type WorldSettings,
} from './engine';

function initialWorld():World{
  if(typeof window!=='undefined'){
    try{
      const decision=resolveStartupSave({
        ...readBrowserSaveKeys(window.localStorage),
        database:null,storageBlocked:false,
      });
      if(decision.kind==='restored')return decision.world;
    }catch{/* Restricted storage: continue with an in-memory world. */}
  }
  // First-time visitors get their own world; existing local saves always win.
  return createWorld({...DEFAULT_SETTINGS,layout:DEFAULT_WORLD_LAYOUT,
    livingBiomes:true,regionalGeography:true,regionalBiomes:true,riverlands:true,
    landforms:DEFAULT_LANDFORMS,terrainCells:true,floatingIslands:true,worldTree:true,
    climateEcology:true,volcanicWorld:true,genetics:true,storyteller:true,
    seed:typeof window==='undefined'?DEFAULT_SETTINGS.seed:freshWorldSeed(DEFAULT_SETTINGS.seed),
  });
}
type Tab='world'|'creator'|'history'|'genes'|'chronicle'|'family'|'people'|'knowledge'|'codex'|'powers'|
  'settlements'|'culture'|'descent'|'underworld'|'stacked';
type AtlasPoint=Point&{elevation?:number;closeup?:boolean};
const format=(n:number)=>n.toLocaleString('en-US');
const CAMERA_TILT_CHOICES:readonly (readonly [CameraPitch,string])[]=[
  ['low','LOW'],['classic','CLASSIC'],['high','HIGH'],
];
const downloadJson=(world:World)=>{
  const blob=new Blob([JSON.stringify(world)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;
  link.download='worldforge-'+world.settings.seed+'-year-'+world.year+'.json';
  document.body.appendChild(link);link.click();link.remove();
  URL.revokeObjectURL(url);
};
// World snapshots are immutable: repeat checkpoints of the same instance
// do not need a new multi-MB serialization or IndexedDB transaction.
const snapshotSaves=new WeakMap<World,Promise<void>>();
async function persistSnapshot(world:World):Promise<void>{
  // localStorage is written before the IndexedDB transaction so a reload
  // during pagehide still has a snapshot. Oversized worlds leave a marker
  // only after the database commit, instead of keeping a stale local copy.
  await persistBrowserWorld(world,window.localStorage,saveDatabaseWorld);
}
function saveSnapshot(world:World):Promise<void>{
  const existing=snapshotSaves.get(world);
  if(existing)return existing;
  const pending=persistSnapshot(world).catch(error=>{
    // A failed checkpoint must be retryable, especially during pagehide.
    snapshotSaves.delete(world);
    throw error;
  });
  snapshotSaves.set(world,pending);
  return pending;
}

export function WorldforgeApp(){
  const [world,reactSetWorld]=useState<World>(initialWorld);
  // A generation is incremented on EVERY player edit/import/command. A stale
  // worker result must never replace those changes.
  const worldRevision=useRef(0);
  const manualAdvance=useRef<AbortController|null>(null);
  const [advancing,setAdvancing]=useState(false);
  const setWorld=useCallback((change:SetStateAction<World>)=>{
    worldRevision.current++;
    manualAdvance.current?.abort();
    reactSetWorld(change);
  },[]);
  const simulationWorker=useRef<Worker|null>(null);
  const simulationPending=useRef<PendingSimulation|null>(null);
  const preparedSimulation=useRef<{pending:PendingSimulation;
    reply:Extract<SimulationReply,{kind:'advanced'}>}|null>(null);
  const playbackDeadlineReached=useRef(false);
  const simulationRequestId=useRef(0);
  const workerSyncedRevision=useRef(-1);
  const lastSimulationMs=useRef<number|null>(null);
  const lastTransferMs=useRef<number|null>(null);
  const [workerMode,setWorkerMode]=useState<'worker'|'fallback'|'starting'>('starting');
  const [showDiagnostics,setShowDiagnostics]=useState(false);
  const [canvasDiagnostics,setCanvasDiagnostics]=useState<{
    drawn:number;frameMs:number}|null>(null);
  // Server-rendered previews have no browser database to restore.
  const [storageReady,setStorageReady]=useState(typeof window==='undefined');
  const [tab,setTab]=useState<Tab>('world');
  // The details panel floats over the full-screen map and can be tucked away.
  const [panelHidden,setPanelHidden]=useState(false);
  const below=tab==='underworld',stacked=tab==='stacked',inAtlas=tab==='world'||below||stacked;
  const [playing,reactSetPlaying]=useState(false);
  const [mortalRunning,setMortalRunning]=useState(true);
  const simulationActive=useRef(false);
  const playingRef=useRef(false);
  const setPlaying=useCallback((change:SetStateAction<boolean>)=>{
    const next=typeof change==='function'?change(playingRef.current):change;
    if(next&&manualAdvance.current)return;
    playingRef.current=next;
    reactSetPlaying(next);
  },[]);
  const [timeRate,setTimeRate]=useState<TimeRate>('month');
  const playback=TIME_RATES.find(rate=>rate.id===timeRate)??TIME_RATES[2];
  const playbackDaysRef=useRef<number>(playback.days);
  const speed=timeRate==='sixteen'?16:timeRate==='four'?4:1;
  const [brush,setBrush]=useState<Brush>({kind:'inspect'});
  const [overlay,setOverlay]=useState<MapOverlay>('terrain');
  const [showRivers,setShowRivers]=useState(false);
  const [riverMouth,setRiverMouth]=useState<number|null>(null);
  const [descentTree,setDescentTree]=useState(false);
  const [descentCrater,setDescentCrater]=useState<number|null>(null);
  const craterArrival=world.volcanicLayout?.vents.find(vent=>vent.index===descentCrater);
  const [descentRiver,setDescentRiver]=useState<number|null>(null);
  const rivers=showRivers||descentRiver!==null?riverCourses(world):[];
  const riverFloor=showRivers&&tab==='world'?underworldMap(world):undefined;
  const riverWater=riverFloor?realmWater(world,riverFloor):undefined;
  const chartedRiver=riverWater&&(riverMouth===-1||!rivers.length)?cavernFeederCourse(riverWater):
    rivers.find(r=>r.mouth===riverMouth)??rivers[0];
  const riverArrival=descentRiver===null?undefined:rivers.find(r=>r.mouth===descentRiver);
  const [mapView,setMapView]=useState<'overhead'|'depth'>(()=>{
    try{return readWorldPerspective(
      typeof window==='undefined'?null:window.localStorage);}
    catch{return 'depth';}
  });
  const [reliefLevel,setReliefLevel]=useState<ReliefLevel>('dramatic');
  const [orbitYaw,setOrbitYaw]=useState(0);
  const orbitYawRef=useRef(orbitYaw);
  orbitYawRef.current=orbitYaw;
  const [cameraPitch,setCameraPitch]=useState<CameraPitch>('classic');
  const [zoom,setZoom]=useState(1);
  const [advancedView,setAdvancedView]=useState(false);
  const [toolPanel,setToolPanel]=useState(false);
  useEffect(()=>{
    try{writeWorldPerspective(window.localStorage,mapView);}
    catch{/* Privacy settings can block browser storage. */}
  },[mapView]);
  const [selected,setSelected]=useState<{x:number;y:number}|null>(null);
  const [skySelection,setSkySelection]=useState<Skyland|null>(null);
  const [showSkylands,setShowSkylands]=useState(false);
  const [showClouds,setShowClouds]=useState(true);
  const [timeOfDay,setTimeOfDay]=useState<TimeOfDay>(()=>{
    try{
      const saved=localStorage.getItem('worldforge-time-of-day');
      return TIMES_OF_DAY.includes(saved as TimeOfDay)?saved as TimeOfDay:'noon';
    }catch{return 'noon';}
  });
  const chooseTimeOfDay=(value:TimeOfDay)=>{
    setTimeOfDay(value);
    try{localStorage.setItem('worldforge-time-of-day',value);}catch{/* private mode */}
  };
  const visibleSkylands=overlay==='terrain'&&showSkylands&&brush.kind==='inspect';
  const [selectedAgentId,setSelectedAgentId]=useState<number|null>(null);
  const [followId,setFollowId]=useState<number|null>(null);
  const isMortal=world.descent?.mode==='mortal';
  const [orbiting,setOrbiting]=useState(false);
  const simulationDays=isMortal?1:playback.days;
  const simulationInterval=isMortal?2000:playback.interval;
  const simulationEnabled=storageReady&&!advancing&&(isMortal?mortalRunning&&
    world.agents.some(a=>a.id===world.descent?.agentId):playing&&(inAtlas||tab==='settlements'));
  simulationActive.current=simulationEnabled;
  playbackDaysRef.current=simulationDays;
  const activeCameraPitch=CAMERA_PITCHES[cameraPitch];
  const [startingDescent,setStartingDescent]=useState(false);
  const [selectedSettlementId,setSelectedSettlementId]=useState<number|null>(null);
  const [mapFocus,setMapFocus]=useState<number|AtlasPoint|null>(null);
  const mapScrollRef=useRef<HTMLDivElement>(null);
  const mapSheetRef=useRef<HTMLDivElement>(null);
  const surfaceScroll=useRef<Point|null>(null);
  const [belowFocus,setBelowFocus]=useState<number>();

  const orbitFocusRef=useRef<AtlasPoint|null>(null);
  const pendingZoomAnchor=useRef<WorldZoomAnchor|null>(null);
  const [notice,setNotice]=useState('');
  const [saveWarning,setSaveWarning]=useState('');
  // A new chapter of the Chronicle is announced once, when it is written.
  const [chapterBanner,setChapterBanner]=useState<Chapter|null>(null);
  const seenChapter=useRef<{seed:number;number:number}|null>(null);
  useEffect(()=>{
    const newest=world.chronicle?.at(-1);
    const seen=seenChapter.current;
    seenChapter.current={seed:world.settings.seed,number:newest?.number??0};
    if(!newest||!seen||seen.seed!==world.settings.seed||newest.number<=seen.number||
      newest.year<world.year-10)return;
    setChapterBanner(newest);
  },[world.chronicle,world.settings.seed,world.year]);
  useEffect(()=>{
    if(!chapterBanner)return;
    const timer=window.setTimeout(()=>setChapterBanner(null),12000);
    return ()=>window.clearTimeout(timer);
  },[chapterBanner]);
  const [savedDate,setSavedDate]=useState<ReturnType<typeof calendarDate>|null>(null);
  const checkpointSequence=useRef(0);
  const holdAutosave=useRef(false);
  const checkpoint=useCallback((current:World)=>{
    if(holdAutosave.current)return;
    const sequence=++checkpointSequence.current;
    void saveSnapshot(current).then(()=>{
      if(sequence!==checkpointSequence.current)return;
      setSavedDate(calendarDate(current));
      setSaveWarning('');
    }).catch(()=>{
      if(sequence!==checkpointSequence.current)return;
      setSaveWarning('Autosave failed');
      setNotice('Autosave failed. Export World JSON to keep your progress.');
    });
  },[]);
  const fileRef=useRef<HTMLInputElement>(null);
  const currentWorld=useRef(world);
  currentWorld.current=world;
  const tabRef=useRef(tab);
  tabRef.current=tab;
  const surfaceHeights=topographyForWorld(world).heights;
  const skylandsInFrame=visibleSkylands?world.skylands:undefined;
  const projection=useMemo(()=>createDepthProjector({
    width:world.width,height:world.height,skylands:skylandsInFrame,worldTree:world.worldTree},
    RELIEF_LEVELS[reliefLevel],{yaw:orbitYaw,pitch:activeCameraPitch},surfaceHeights),
  [world.width,world.height,skylandsInFrame,world.worldTree,reliefLevel,orbitYaw,activeCameraPitch,surfaceHeights]);
  const cameraPosition=useCallback((x:number,y:number,at?:number)=>{
    const viewport=mapScrollRef.current,sheet=mapSheetRef.current;
    if(!viewport||!sheet)return null;
    const current=currentWorld.current;
    const w=current.width,h=current.height;
    let fx=(x+.5)/w,fy=(y+.5)/h;
    if(mapView==='depth'){
      const elevation=at??interpolatedGroundHeight(topographyForWorld(current).heights,w,h,x,y);
      const point=projection.projectSmooth(x,y,elevation);
      fx=point.x/projection.size.width;fy=point.y/projection.size.height;
    }
    return {left:Math.max(0,Math.min(sheet.offsetLeft+fx*sheet.offsetWidth-
        viewport.clientWidth/2,viewport.scrollWidth-viewport.clientWidth)),
      top:Math.max(0,Math.min(sheet.offsetTop+fy*sheet.offsetHeight-
        viewport.clientHeight/2,viewport.scrollHeight-viewport.clientHeight))};
  },[mapView,projection]);
  const centerCamera=useCallback((x:number,y:number,elevation?:number)=>{
    const viewport=mapScrollRef.current,target=cameraPosition(x,y,elevation);
    if(!viewport||!target)return;
    viewport.scrollLeft=target.left;
    viewport.scrollTop=target.top;
  },[cameraPosition]);
  const centerCameraRef=useRef(centerCamera);
  centerCameraRef.current=centerCamera;
  const zoomAtlas=useCallback((change:(zoom:number)=>number,pointer?:Point)=>{
    const viewport=mapScrollRef.current,sheet=mapSheetRef.current;
    if(!viewport||!sheet)return;
    pendingZoomAnchor.current=captureWorldZoomAnchor(atlasScrollGeometry(viewport,sheet),
      pointer??{x:viewport.clientWidth/2,y:viewport.clientHeight/2});
    setZoom(value=>boundedMapZoom(change(value)));
  },[]);
  // A trackpad pinch is a ctrl+wheel gesture on Chrome/Firefox. It changes
  // only the map scale; regular two-finger scrolling pans both axes natively.
  // Safari emits gesturechange, handled separately with the same anchor.
  useEffect(()=>{
    if(tab!=='world')return;
    const viewport=mapScrollRef.current;
    if(!viewport)return;
    const requestZoom=(factor:number,clientX:number,clientY:number)=>{
      const rect=viewport.getBoundingClientRect();
      const x=Number.isFinite(clientX)?clientX-rect.left:rect.width/2;
      const y=Number.isFinite(clientY)?clientY-rect.top:rect.height/2;
      setFollowId(null);
      zoomAtlas(value=>value*factor,{
        x:Math.max(0,Math.min(rect.width,x)),
        y:Math.max(0,Math.min(rect.height,y)),
      });
    };
    const wheel=(event:WheelEvent)=>{
      if(!event.ctrlKey){
        // Trackpad two-finger scrolling pans naturally with browser inertia.
        // A manual navigation gesture also releases the follow camera.
        if(event.deltaX||event.deltaY)setFollowId(null);
        return;
      }
      event.preventDefault(); // Pinch the map, never the entire browser page.
      requestZoom(gestureZoomFactor(event.deltaY,event.deltaMode),
        event.clientX,event.clientY);
    };
    let lastSafariScale=1;
    let touchDistance=0;
    const touchPinch=(event:TouchEvent)=>{
      if(event.touches.length!==2){touchDistance=0;return;}
      const [a,b]=Array.from(event.touches);
      const distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      if(!distance)return;
      if(event.cancelable)event.preventDefault();
      if(touchDistance)requestZoom(distance/touchDistance,
        (a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
      touchDistance=distance;
    };
    const endTouch=()=>{touchDistance=0;};
    const startGesture=(event:Event)=>{
      event.preventDefault();
      lastSafariScale=1;
    };
    const safariGesture=(event:Event)=>{
      const pinch=event as Event&{scale?:number;clientX?:number;clientY?:number};
      if(!pinch.scale||pinch.scale<=0)return;
      event.preventDefault();
      if(touchDistance)return;
      requestZoom(pinch.scale/lastSafariScale,
        pinch.clientX??NaN,pinch.clientY??NaN);
      lastSafariScale=pinch.scale;
    };
    viewport.addEventListener('wheel',wheel,{passive:false});
    viewport.addEventListener('touchstart',touchPinch,{passive:false});
    viewport.addEventListener('touchmove',touchPinch,{passive:false});
    viewport.addEventListener('touchend',endTouch);
    viewport.addEventListener('touchcancel',endTouch);
    viewport.addEventListener('gesturestart',startGesture,{passive:false});
    viewport.addEventListener('gesturechange',safariGesture,{passive:false});
    return ()=>{
      viewport.removeEventListener('wheel',wheel);
      viewport.removeEventListener('touchstart',touchPinch);
      viewport.removeEventListener('touchmove',touchPinch);
      viewport.removeEventListener('touchend',endTouch);
      viewport.removeEventListener('touchcancel',endTouch);
      viewport.removeEventListener('gesturestart',startGesture);
      viewport.removeEventListener('gesturechange',safariGesture);
    };
  },[tab,storageReady,isMortal,zoomAtlas]);
  // Left-button navigation uses mouse events on the window so a quick drag
  // remains reliable even when it crosses the viewport edge. A small wobble
  // remains a real click for the canvas inspector.
  useEffect(()=>{
    if(tab!=='world')return;
    const viewport=mapScrollRef.current;
    if(!viewport)return;
    let pan:{startX:number;startY:number;scrollX:number;scrollY:number;
      moved:boolean}|null=null;
    let suppressClick=false;
    const move=(event:MouseEvent)=>{
      if(!pan)return;
      const dx=event.clientX-pan.startX,dy=event.clientY-pan.startY;
      if(!pan.moved){
        if(!isMapPanDrag(dx,dy))return;
        pan.moved=true;
        viewport.classList.add('is-pan-dragging');
        setFollowId(null);
      }
      event.preventDefault();
      const scroll=mapScrollForDrag({scrollLeft:pan.scrollX,
        scrollTop:pan.scrollY},{x:dx,y:dy});
      viewport.scrollLeft=scroll.x;viewport.scrollTop=scroll.y;
    };
    const up=()=>{
      if(pan?.moved)suppressClick=true;
      pan=null;
      viewport.classList.remove('is-pan-dragging');
      window.removeEventListener('mousemove',move);
      window.removeEventListener('mouseup',up);
    };
    const down=(event:MouseEvent)=>{
      if(event.button!==0)return;
      suppressClick=false;
      pan={startX:event.clientX,startY:event.clientY,
        scrollX:viewport.scrollLeft,scrollY:viewport.scrollTop,moved:false};
      window.addEventListener('mousemove',move);
      window.addEventListener('mouseup',up);
    };
    const clickCapture=(event:MouseEvent)=>{
      if(!suppressClick)return;
      suppressClick=false;
      event.preventDefault();event.stopPropagation();
    };
    viewport.addEventListener('mousedown',down);
    viewport.addEventListener('click',clickCapture,true);
    return ()=>{
      window.removeEventListener('mousemove',move);
      window.removeEventListener('mouseup',up);
      viewport.classList.remove('is-pan-dragging');
      viewport.removeEventListener('mousedown',down);
      viewport.removeEventListener('click',clickCapture,true);
    };
  },[tab,storageReady,isMortal]);
  // Right-drag orbits the raised view in 15° steps, without interfering with
  // native two-finger scrolling or left-button panning.
  useEffect(()=>{
    if(tab!=='world'||mapView!=='depth')return;
    const viewport=mapScrollRef.current;
    if(!viewport)return;
    let drag:{pointerId:number;startX:number;startYaw:number}|null=null;
    let frame=0,pendingYaw:number|null=null;
    const commit=()=>{
      frame=0;
      if(pendingYaw!==null){setOrbitYaw(pendingYaw);pendingYaw=null;}
    };
    const finish=(event:PointerEvent)=>{
      if(!drag||event.pointerId!==drag.pointerId)return;
      drag=null;
      if(frame){window.cancelAnimationFrame(frame);commit();}
      setOrbiting(false);
      viewport.classList.remove('is-orbit-dragging');
      if(viewport.hasPointerCapture(event.pointerId))
        viewport.releasePointerCapture(event.pointerId);
    };
    const down=(event:PointerEvent)=>{
      if(drag||event.button!==2)return;
      event.preventDefault();
      // Pivot around the actual viewport center, rather than snapping to the
      // world's center every time a player orbits a nearby settlement.
      const w=currentWorld.current;
      const projector=createDepthProjector({width:w.width,height:w.height,worldTree:w.worldTree,
        skylands:visibleSkylands?w.skylands:undefined},RELIEF_LEVELS[reliefLevel],
        {yaw:orbitYawRef.current,pitch:activeCameraPitch},topographyForWorld(w).heights);
      const sheet=mapSheetRef.current;
      if(!sheet)return;
      const geometry=atlasScrollGeometry(viewport,sheet);
      const cx=(geometry.scrollLeft+viewport.clientWidth/2)*
        projector.size.width/Math.max(1,geometry.scrollWidth);
      const cy=(geometry.scrollTop+viewport.clientHeight/2)*
        projector.size.height/Math.max(1,geometry.scrollHeight);
      const heights=topographyForWorld(w).heights;
      let nearest:AtlasPoint={x:Math.floor(w.width/2),y:Math.floor(w.height/2)};
      let best=Infinity;
      for(let y=0;y<w.height;y++)for(let x=0;x<w.width;x++){
        const p=projector.project(x,y,heights[y*w.width+x]);
        const d=(p.x-cx)**2+(p.y-cy)**2;
        if(d<best){best=d;nearest={x,y};}
      }
      if(visibleSkylands)for(const group of w.skylands??[])for(const island of group.islands){
        const p=projector.projectSmooth(island.x,island.y,island.height);
        const d=(p.x-cx)**2+(p.y-cy)**2;
        if(d<best){best=d;nearest={x:island.x,y:island.y,elevation:island.height};}
      }
      orbitFocusRef.current=nearest;
      drag={pointerId:event.pointerId,startX:event.clientX,
        startYaw:orbitYawRef.current};
      setOrbiting(true);
      viewport.classList.add('is-orbit-dragging');
      viewport.setPointerCapture(event.pointerId);
      setFollowId(null);
    };
    const move=(event:PointerEvent)=>{
      if(!drag||event.pointerId!==drag.pointerId)return;
      if(!(event.buttons&2)){finish(event);return;}
      event.preventDefault();
      pendingYaw=yawForRightDrag(drag.startYaw,event.clientX-drag.startX);
      if(!frame)frame=window.requestAnimationFrame(commit);
    };
    const contextMenu=(event:MouseEvent)=>event.preventDefault();
    viewport.addEventListener('pointerdown',down);
    viewport.addEventListener('pointermove',move);
    viewport.addEventListener('pointerup',finish);
    viewport.addEventListener('pointercancel',finish);
    viewport.addEventListener('contextmenu',contextMenu);
    return ()=>{
      if(frame)window.cancelAnimationFrame(frame);
      if(drag)setOrbiting(false);
      viewport.classList.remove('is-orbit-dragging');
      viewport.removeEventListener('pointerdown',down);
      viewport.removeEventListener('pointermove',move);
      viewport.removeEventListener('pointerup',finish);
      viewport.removeEventListener('pointercancel',finish);
      viewport.removeEventListener('contextmenu',contextMenu);
    };
  },[tab,mapView,reliefLevel,activeCameraPitch,storageReady,isMortal,visibleSkylands]);
  // After the canvas changes size, restore the exact world point below the
  // fingers instead of jumping to the top-left of the projected panorama.
  useLayoutEffect(()=>{
    const anchor=pendingZoomAnchor.current;
    const viewport=mapScrollRef.current,sheet=mapSheetRef.current;
    if(!anchor||!viewport||!sheet)return;
    pendingZoomAnchor.current=null;
    const scroll=restoreWorldZoomAnchor(anchor,atlasScrollGeometry(viewport,sheet));
    viewport.scrollLeft=scroll.x+sheet.offsetLeft;
    viewport.scrollTop=scroll.y+sheet.offsetTop;
  },[zoom]);
  useEffect(()=>{
    let active=true;
    const finish=(database:{world:World;savedAt:number}|null)=>{
      if(!active)return;
      let storageBlocked=false;
      let keys={localRaw:null as string|null,localTimeRaw:null as string|null,
        legacyRaw:null as string|null};
      try{keys=readBrowserSaveKeys(window.localStorage);}
      catch{storageBlocked=true;}
      const decision=resolveStartupSave({...keys,database,storageBlocked});
      if(decision.kind==='restored'&&decision.source==='database')
        setWorld(decision.world);
      if(decision.kind==='unreadable'){
        holdAutosave.current=true;
        setSaveWarning('Autosave paused');
        setNotice(decision.reason);
      }
      setTab((decision.kind==='restored'?decision.world:currentWorld.current).underworld?'stacked':'world');
      setStorageReady(true);
    };
    loadDatabaseSnapshot().then(restored=>finish(restored))
      .catch(()=>finish(null));
    return ()=>{active=false;};
  },[setWorld]);
  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{
      if(!storageReady||currentWorld.current.descent?.mode==='mortal')return;
      const command=godModeShortcut(event);
      if(!command)return;
      if(command==='shortcut-help'){
        event.preventDefault();
        setNotice('P pauses or resumes time on the atlas. ? shows this hint. Mortal controls keep their own keys.');
        return;
      }
      const open=tabRef.current;
      if(open!=='world'&&open!=='stacked'&&open!=='underworld'&&open!=='settlements')return;
      const current=currentWorld.current;
      if(!current.agents.length||current.year>=9999)return;
      event.preventDefault();
      setPlaying(value=>!value);
    };
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  },[storageReady,setPlaying]);
  // Playback may update the world 16 times/second. A debounce alone would
  // *never* fire while playing, so retain periodic checkpoints as well.
  useEffect(()=>{
    if(!storageReady)return;
    const save=()=>checkpoint(currentWorld.current);
    const timer=window.setInterval(save,10000);
    window.addEventListener('pagehide',save);
    return ()=>{window.clearInterval(timer);window.removeEventListener('pagehide',save);save();};
  },[storageReady,checkpoint]);
  useEffect(()=>{
    if(playing||world.descent?.mode==='mortal'||!storageReady)return;
    // Direct-control movement can commit several times a second. During
    // descent, the periodic checkpoint owns saves; debounce would serialize
    // the entire population after nearly every single footstep.
    const timer=window.setTimeout(()=>checkpoint(world),500);
    return ()=>window.clearTimeout(timer);
  },[world,playing,storageReady,checkpoint]);
  useEffect(()=>{if(!inAtlas&&tab!=='settlements')setPlaying(false);},[inAtlas,tab]);
  const requestSimulation=useCallback(()=>{
    const worker=simulationWorker.current,current=currentWorld.current;
    if(!worker||simulationPending.current||preparedSimulation.current||
      !simulationActive.current||!current.agents.length||current.year>=9999)return;
    const request:SimulationRequest={kind:'advance',
      id:++simulationRequestId.current,days:playbackDaysRef.current,
      ...(workerSyncedRevision.current===worldRevision.current?
        {}:{world:current})};
    simulationPending.current={id:request.id,
      revision:worldRevision.current,world:current};
    try{
      const start=performance.now();
      worker.postMessage(request);
      lastTransferMs.current=Math.max(0,performance.now()-start);
    }catch{
      worker.terminate();simulationWorker.current=null;
      simulationPending.current=null;preparedSimulation.current=null;
      workerSyncedRevision.current=-1;
      setWorkerMode('fallback');
      setNotice('Worker messaging failed; using safe main-thread playback.');
    }
  },[]);
  const publishPrepared=useCallback(()=>{
    const prepared=preparedSimulation.current;
    if(!prepared)return false;
    preparedSimulation.current=null;
    const {pending,reply}=prepared;
    if(!shouldAcceptSimulation(pending,reply,worldRevision.current,
      simulationActive.current,
      currentWorld.current)){
      workerSyncedRevision.current=-1;
      return false;
    }
    lastSimulationMs.current=reply.elapsedMs;
    const next=receiveSimulationWorld(pending.world,reply);
    currentWorld.current=next;
    setWorld(next);
    workerSyncedRevision.current=worldRevision.current;
    return true;
  },[setWorld]);
  // A dedicated worker owns each expensive playback calculation. The UI
  // remains authoritative for edits; stale worker results are discarded.
  // Missing/crashed workers safely fall back to the exact same calendar code.
  useEffect(()=>{
    if(!simulationEnabled)return;
    if(typeof Worker==='undefined'){setWorkerMode('fallback');return;}
    let worker:Worker;
    try{
      worker=new Worker(new URL('./simulation.worker.ts',import.meta.url),
        {type:'module'});
    }catch{
      setWorkerMode('fallback');return;
    }
    simulationWorker.current=worker;
    workerSyncedRevision.current=-1;
    setWorkerMode('worker');
    const fallback=(message:string)=>{
      worker.terminate();
      if(simulationWorker.current===worker)simulationWorker.current=null;
      simulationPending.current=null;
      preparedSimulation.current=null;
      workerSyncedRevision.current=-1;
      setWorkerMode('fallback');
      setNotice(message);
    };
    worker.onmessage=(event:MessageEvent<SimulationReply>)=>{
      const reply=event.data,pending=simulationPending.current;
      if(!pending||!reply||pending.id!==reply.id)return;
      simulationPending.current=null;
      if(reply.kind==='failed'){
        fallback('Background simulation failed; using safe main-thread playback.');
        return;
      }
      if(!shouldAcceptSimulation(pending,reply,worldRevision.current,
        simulationActive.current,
        currentWorld.current)){
        workerSyncedRevision.current=-1;
        if(simulationActive.current)requestSimulation();
        return;
      }
      // Prepare the next world while the current one is being displayed.
      // The clock only publishes it on its regular presentation deadline.
      preparedSimulation.current={pending,reply};
      if(playbackDeadlineReached.current){
        playbackDeadlineReached.current=false;
        publishPrepared();
        requestSimulation();
      }
    };
    worker.onerror=()=>{
      fallback('Background worker unavailable; continuing with safe playback.');
    };
    worker.onmessageerror=()=>{
      fallback('Background worker could not return its snapshot; continuing with safe playback.');
    };
    return ()=>{
      worker.terminate();
      if(simulationWorker.current===worker)simulationWorker.current=null;
      simulationPending.current=null;
      preparedSimulation.current=null;
      workerSyncedRevision.current=-1;
    };
  },[simulationEnabled,simulationDays,simulationInterval,isMortal,requestSimulation,publishPrepared]);
  useEffect(()=>{
    if(!simulationEnabled)return;
    playbackDeadlineReached.current=false;
    preparedSimulation.current=null;
    const fallbackClock=new AbortController();
    let fallbackPending=false;
    // Start the expensive calculation at the beginning of the display period,
    // rather than waiting until the exact moment the next frame is due.
    requestSimulation();
    const timer=window.setInterval(()=>{
      const current=currentWorld.current;
      if(!simulationActive.current||!current.agents.length||current.year>=9999)return;
      const worker=simulationWorker.current;
      if(worker){
        playbackDeadlineReached.current=true;
        if(preparedSimulation.current){
          playbackDeadlineReached.current=false;
          publishPrepared();
          requestSimulation();
        }else requestSimulation();
        return;
      }
      if(fallbackPending)return;
      fallbackPending=true;
      const start=performance.now(),revision=worldRevision.current;
      void advanceInSlices(current,simulationDays,fallbackClock.signal).then(next=>{
        if(fallbackClock.signal.aborted||!simulationActive.current||
          worldRevision.current!==revision||currentWorld.current!==current)return;
        lastSimulationMs.current=Math.max(0,performance.now()-start);
        currentWorld.current=next;
        setWorld(next);
      }).catch(error=>{
        if(fallbackClock.signal.aborted)return;
        setNotice(error instanceof Error?error.message:'Unable to advance time.');
        if(isMortal)setMortalRunning(false);else setPlaying(false);
      }).finally(()=>{fallbackPending=false;});
    },simulationInterval);
    return ()=>{
      fallbackClock.abort();
      window.clearInterval(timer);
      playbackDeadlineReached.current=false;
      preparedSimulation.current=null;
      simulationPending.current=null;
      // The worker may be ahead of the displayed world. Resend an exact
      // snapshot after a pause or rate change, never its speculative state.
      workerSyncedRevision.current=-1;
    };
  },[simulationEnabled,simulationDays,simulationInterval,isMortal,setWorld,setPlaying,
    requestSimulation,publishPrepared]);
  useEffect(()=>()=>manualAdvance.current?.abort(),[]);
  useEffect(()=>{if(!isMortal)setMortalRunning(true);},[isMortal]);
  useEffect(()=>{
    if(playing&&(!world.agents.length||world.year>=9999))setPlaying(false);
    if(playing&&world.descent?.mode==='mortal')setPlaying(false);
  },[world.agents.length,world.year,world.descent?.mode,playing]);
  const counts=useMemo(()=>population(world),[world]);
  const mortal=isMortal?world.agents.find(a=>a.id===world.descent?.agentId):undefined;
  const changeMortalWorld=useCallback((next:World)=>{
    currentWorld.current=next;
    setWorld(next);
  },[setWorld]);
  const hasShip=!!world.descent?.ship,atSea=!!world.descent?.ship?.underway;
  const caveMouth=world.descent?.tidal?.inside?.mouth,caveChart=world.descent?.tidal?.chart;
  const realm=world.descent?.realm,realmOrigin=realm?.visit?.origin,realmChart=realm?.chart;
  const realmAfloat=!!realm?.visit?.ship?.underway;
  useEffect(()=>{
    if(!storageReady||!hasShip&&!caveChart?.length&&!realmChart?.length)return;
    const timer=window.setTimeout(()=>checkpoint(currentWorld.current),300);
    return ()=>window.clearTimeout(timer);
  },[storageReady,hasShip,atSea,caveMouth,caveChart,realmOrigin,realmChart,realmAfloat,checkpoint]);
  const agent=selectedAgentId===null?null:
    world.agents.find(a=>a.id===selectedAgentId)??null;
  useEffect(()=>{
    if(followId!==null&&!world.agents.some(a=>a.id===followId)){
      setFollowId(null);
      setNotice('The person you were following is no longer alive. Camera follow ended.');
    }
  },[followId,world.agents]);
  useEffect(()=>{
    if(!storageReady||!isMortal||mortal)return;
    setWorld(w=>setDescentMode(w,'divine'));
    setFollowId(null);
    setNotice('Your mortal has passed away. You have returned to God Mode.');
  },[storageReady,isMortal,mortal,setWorld]);
  const displayed=agent?{x:agent.x,y:agent.y}:selected;
  // The full-screen map fills whatever height the navigation and control bars
  // leave. Those bars wrap on narrow screens, so their real heights are measured.
  const mapPage=tab==='world'||tab==='underworld'||tab==='stacked';
  useLayoutEffect(()=>{
    if(!mapPage||typeof ResizeObserver==='undefined')return;
    const root=document.documentElement;
    const parts=[['--wf-nav','.evo-lab-nav'],['--wf-hud','.atlas-hud'],
      ['--wf-head','.world-atlas .evo-map-heading']] as const;
    // Each layer mounts its own heading, sometimes a frame after this runs,
    // so the bars are looked up afresh whenever anything in the atlas resizes.
    const observer=new ResizeObserver(()=>measure());
    const watched=new Set<Element>();
    const measure=()=>{
      for(const [name,selector] of parts){
        const element=document.querySelector(selector);
        if(!element)continue;
        if(!watched.has(element)){watched.add(element);observer.observe(element);}
        const height=Math.round(element.getBoundingClientRect().height);
        if(height>0)root.style.setProperty(name,height+'px');
      }
    };
    const atlas=document.querySelector('.world-atlas');
    if(atlas)observer.observe(atlas);
    measure();
    const frame=requestAnimationFrame(measure);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
  },[mapPage,tab,world.descent?.mode]);
  // Choosing a new person or place brings the tucked-away details panel back.
  useEffect(()=>{if(selectedAgentId!==null||selected)setPanelHidden(false);},[selectedAgentId,selected]);
  const tree=world.worldTree;
  const treeSelected=tree&&displayed?.x===tree.x&&displayed.y===tree.y;
  const treeShore=tree?.trail.at(-1);
  const treeShoreSelected=treeShore!==undefined&&displayed&&
    displayed.x===treeShore%world.width&&displayed.y===Math.floor(treeShore/world.width);
  const tile=displayed?world.tiles[displayed.y*world.width+displayed.x]:null;
  const altitude=displayed?elevationAt(world,displayed.x,displayed.y):null;
  const drainage=displayed?hydrologyForWorld(world):null;
  const drainageIndex=displayed?displayed.y*world.width+displayed.x:-1;
  const selectedCave=displayed?chartedTidalCaves(world).find(({cave})=>
    cave.mouth===drainageIndex||cave.shore===drainageIndex):undefined;
  const onCaveBeach=selectedCave&&selectedCave.cave.mouth!==drainageIndex;
  const selectedVent=displayed?world.volcanicLayout?.vents.find(vent=>
    (vent.index===drainageIndex||vent.rim===drainageIndex)&&ventHasGround(world,vent)):undefined;
  const selectedIsland=world.volcanicLayout?.islands.find(island=>island.index===drainageIndex);
  const caldera=world.volcanicLayout?.caldera;
  const selectedCaldera=caldera?.lake.includes(drainageIndex)?caldera:undefined;
  const outflow=selectedCaldera?calderaRiver(world):undefined;
  const selectedOutpost=drainageIndex===world.underworld?.outpost;

  const selectedTerrain=displayed?terrainCellsIn(world,drainageIndex):undefined;
  const treeCover=tile&&woodlandHabitat(tile.biome)?
    woodlandCover(world.woodland,drainageIndex):undefined;
  const climateNote=drainageIndex>=0?describeWeather(world,drainageIndex):undefined;
  const herd=displayed?herdAt(surfaceHerds(world),drainageIndex):undefined;
  const fruit=displayed?surfaceFruitAt(world,drainageIndex):undefined;
  const streamTier=drainageIndex>=0?drainage?.channel[drainageIndex]??0:0;
  const receiving=drainageIndex>=0?drainage?.basin[drainageIndex]??-1:-1;
  const receiverIsWater=receiving>=0&&world.tiles[receiving]?.biome==='water';
  const resource=displayed?world.deposits?.find(d=>d.index===
    displayed.y*world.width+displayed.x):undefined;
  const detail=atlasLevel(zoom),closeup=detail!=='world';
  const selectedSkyland=visibleSkylands&&skySelection&&world.skylands?.includes(skySelection)?
    skySelection:null;
  const waterfallBasin=displayed&&!selectedSkyland&&world.skylands?.find(site=>{
    const p=skylandMesh(site).fall.land;
    return p.x===displayed.x&&p.y===displayed.y;
  });
  const settlement=displayed?world.settlements.find(s=>(s.x===displayed.x&&
    s.y===displayed.y)||closeup&&s.infrastructure?.buildings.some(b=>b.x===displayed.x&&
    b.y===displayed.y))??null:null;
  const building=closeup&&displayed&&!agent?settlement?.infrastructure?.buildings.find(
    b=>b.x===displayed.x&&b.y===displayed.y):undefined;
  const ancientSite=displayed?world.ancientSites?.find(s=>
    s.x===displayed.x&&s.y===displayed.y&&visibleAtlasSite(world,s)):undefined;
  const mapAspect=mapView==='depth'?projection.size.width/projection.size.height:
    world.width/world.height;
  const mapHeights=!closeup&&mapView==='depth'&&world.settlements.length?
    topographyForWorld(world).heights:null;
  const latest=world.history.at(-1);
  const hybrids=useMemo(()=>world.agents.filter(a=>hybridFraction(a.ancestry)>.01).length,
    [world.agents]);
  const partnerships=useMemo(()=>world.bonds.filter(b=>b.stage==='partner').length,
    [world.bonds]);
  const explorers=useMemo(()=>world.agents.filter(a=>a.mind?.goal==='venture').length,
    [world.agents]);
  const focusPerson=(id:number)=>{
    setPlaying(false);setSelectedAgentId(id);setTab('family');
  };
  const openPerson=(id:number)=>{
    setPlaying(false);setSelectedAgentId(id);setTab('people');
  };
  const favoritePerson=(id:number)=>setWorld(w=>togglePersonFavorite(w,id));
  const favoriteSettlement=(id:number)=>setWorld(w=>toggleSettlementFavorite(w,id));
  const giveName=(id:number,name:string)=>setWorld(w=>renamePerson(w,id,name));
  const renamePlace=(id:number,name:string)=>setWorld(w=>renameSettlement(w,id,name));
  const locateAtlasPoint=(point:AtlasPoint,minimumZoom:number,closeup=false)=>{
    pendingZoomAnchor.current=null;orbitFocusRef.current=null;surfaceScroll.current=null;
    setSkySelection(null);
    setFollowId(null);setSelectedAgentId(null);setSelected(point);
    setBrush({kind:'inspect'});setZoom(value=>Math.max(minimumZoom,value));
    setTab('world');setMapFocus(closeup?{...point,closeup}:point);
  };
  const focusMap=()=>mapSheetRef.current?.querySelector('canvas')?.focus({preventScroll:true});
  const findSettlement=(id:number)=>{
    const place=world.settlements.find(s=>s.id===id)??knownSettlements(world).find(s=>s.id===id);
    if(!place)return;
    if(tab!=='world')setPlaying(false);
    locateAtlasPoint({x:place.x,y:place.y},ATLAS_PEOPLE_ZOOM,true);
    focusMap();
  };
  const findWildlife=(index:number)=>{
    setOverlay('terrain');
    locateAtlasPoint({x:index%world.width,y:Math.floor(index/world.width)},ATLAS_PEOPLE_ZOOM,true);
    focusMap();
  };
  const openSettlement=(id:number)=>{
    setSelectedSettlementId(id);setTab('settlements');
  };
  const findOnMap=(id:number)=>{
    const target=world.agents.find(a=>a.id===id);
    if(!target)return;
    pendingZoomAnchor.current=null;
    setSkySelection(null);
    setSelectedAgentId(id);setSelected({x:target.x,y:target.y});
    setZoom(v=>Math.max(ATLAS_PEOPLE_ZOOM,v));setFollowId(id);
    setTab('world');setMapFocus(id);
  };
  const treeFocus=(x:number,y:number):AtlasPoint=>({x,y,
    elevation:topographyForWorld(world).heights[y*world.width+x]+
      DEPTH_RISE*DEPTH_TILE_WIDTH/2*WORLD_TREE_BLOCK*20*Math.sqrt(1.5)/RELIEF_LEVELS[reliefLevel]});
  const findAncientSite=(x:number,y:number)=>{
    if(!inAtlas)setPlaying(false);
    if(tree?.x===x&&tree.y===y){
      setOverlay('terrain');locateAtlasPoint(treeFocus(x,y),1.65);setZoom(1.65);
    }else locateAtlasPoint({x,y},ATLAS_PLACE_ZOOM);
    focusMap();
  };
  const rememberSurfaceCamera=()=>{
    const view=mapScrollRef.current;
    if(view)surfaceScroll.current={x:view.scrollLeft,y:view.scrollTop};
  };
  const openUnderworld=(surface?:number)=>{
    rememberSurfaceCamera();
    setBelowFocus(surface);setTab('underworld');
  };
  const addVolcanoes=()=>{
    const before=currentWorld.current,next=initializeUnderworld(enableVolcanicWorld(before));
    if(next===before){setNotice('No suitable volcanic site was found in this world.');return;}
    setWorld(next);setOverlay('terrain');setBrush({kind:'inspect'});
    setNotice('Volcanoes are ready to find under Places.');
  };
  const findCoast=(index:number)=>{
    setOverlay('terrain');
    findAncientSite(index%world.width,Math.floor(index/world.width));
  };
  const findSkyland=(id:number,zoomTo:boolean)=>{
    const site=world.skylands?.find(candidate=>candidate.id===id);
    if(!site)return;
    setOverlay('terrain');setShowSkylands(true);
    const {x,y,height}=site.islands[0];
    if(zoomTo)locateAtlasPoint({x,y,elevation:height},ATLAS_TOWN_ZOOM);
    else{
      setSelected({x,y});setSelectedAgentId(null);setFollowId(null);
    }
    setSkySelection(site);
  };
  const findWaterfallBasin=(site:Skyland)=>{
    setShowSkylands(false);
    locateAtlasPoint(skylandMesh(site).fall.land,ATLAS_STREET_ZOOM);
  };
  const fitAtlas=()=>{
    pendingZoomAnchor.current=null;orbitFocusRef.current=null;
    setFollowId(null);setSelectedAgentId(null);setZoom(1);
    setSkySelection(null);setShowSkylands(false);
    setMapFocus({x:world.width/2-.5,y:world.height/2-.5});
  };
  const changePerspective=(next:'overhead'|'depth')=>{
    if(mapView===next)return;
    pendingZoomAnchor.current=null;orbitFocusRef.current=null;
    setFollowId(null);setMapView(next);
    const island=selectedSkyland?.islands[0];
    setMapFocus(island?{x:island.x,y:island.y,elevation:island.height}:
      treeSelected&&tree?treeFocus(tree.x,tree.y):displayed??{x:world.width/2-.5,y:world.height/2-.5});
  };
  useLayoutEffect(()=>{
    if(tab!=='world'||mapFocus===null)return;
    if(typeof mapFocus==='number'||mapFocus.closeup){
      const targetZoom=atlasCloseupZoom(zoom,mapSheetRef.current?.offsetWidth??0,
        mapView==='depth'?projection.size.width:world.width*WORLD_CELL_SIZE,ATLAS_PERSON_SIZE.height);
      if(targetZoom>zoom){setZoom(targetZoom);return;}
    }
    if(typeof mapFocus==='number'){
      const target=world.agents.find(a=>a.id===mapFocus);
      if(target)centerCamera(target.x,target.y);
    }else centerCamera(mapFocus.x,mapFocus.y,mapFocus.elevation);
    setMapFocus(null);
  },[tab,mapFocus,zoom,centerCamera,mapView,projection.size.width,world.width]);
  // The raised camera's full projected canvas may be much wider than the
  // viewport. Center it on entry; otherwise first-time users see only the
  // empty skyline at the top-left of a large panorama.
  useEffect(()=>{
    if(!storageReady||tab!=='world')return;
    const viewport=mapScrollRef.current,previous=surfaceScroll.current;
    if(viewport&&previous){
      viewport.scrollTo(previous.x,previous.y);
      surfaceScroll.current=null;
      return;
    }
    if(mapView!=='depth'||mapFocus!==null)return;
    const frame=window.requestAnimationFrame(()=>{
      const island=selectedSkyland?.islands[0];
      const point:AtlasPoint=orbitFocusRef.current??(island?
        {x:island.x,y:island.y,elevation:island.height}:selected??{x:Math.floor(world.width/2),
          y:Math.floor(world.height/2)});
      centerCameraRef.current(point.x,point.y,point.elevation);
    });
    return ()=>window.cancelAnimationFrame(frame);
    // Only on entering the map or switching view. The camera functions are
    // rebuilt whenever the terrain or the world tree changes, which happens
    // as years pass, and must not pull the view back to the center.
  },[storageReady,tab,mapView,world.width,world.height,world.settings.seed,isMortal]);
  useEffect(()=>{
    const target=followId===null?null:world.agents.find(a=>a.id===followId);
    if(tab==='world'&&target)centerCamera(target.x,target.y);
  },[followId,tab,zoom,world.settings.seed,centerCamera,isMortal]);
  const chooseTile=(x:number,y:number)=>{
    orbitFocusRef.current=null;
    setSkySelection(null);
    setSelected({x,y});
    const onBuilding=closeup&&world.settlements.some(town=>
      town.infrastructure?.buildings.some(b=>b.x===x&&b.y===y));
    const individual=(detail==='street'||followId!==null)&&!onBuilding?
      world.agents.find(a=>a.x===x&&a.y===y):undefined;
    setSelectedAgentId(individual?.id??null);
    if(followId!==null)setFollowId(individual?.id??null);
  };
  const brushAt=(x:number,y:number)=>{
    if(world.descent?.mode==='mortal'){
      setNotice('Ascend to god mode before using divine world tools.');return;
    }
    const before=world;
    const next=editWorld(before,x,y,brush);
    if(next===before){
      setNotice('That tile cannot accept the selected brush. Water and occupied tiles have restrictions.');
    }else{
      setWorld(next);setNotice('');
      setFollowId(null);
      setSelected({x,y});setSelectedAgentId(null);
    }
  };
  const startWorld=(settings:WorldSettings)=>{
    if(!window.confirm('Generate a new world? This replaces your current simulation. '+
      'Use Export World JSON first to keep this timeline.'))return;
    holdAutosave.current=false;setSaveWarning('');
    const next=createWorld(settings);
    setPlaying(false);setWorld(next);setTab(next.underworld?'stacked':'world');
    setSavedDate(null);
    setFollowId(null);
    setSelected(null);setSelectedAgentId(null);setBrush({kind:'inspect'});
    pendingZoomAnchor.current=null;orbitFocusRef.current=null;
    surfaceScroll.current=null;setZoom(1);setShowSkylands(false);
    setNotice('New world created with seed '+settings.seed+'.');
  };
  const reset=()=>{
    const legacyDimensions=world.width!==({
      small:96,medium:160,large:256,vast:320,
    }[world.settings.size]);
    const note=legacyDimensions?
      'This is a migrated v0.1 world. Replaying its seed will start a NEW, LARGER v0.2 map. ':
      '';
    if(!window.confirm(note+'Restart from year 0 using seed '+world.settings.seed+
      '? Your current timeline will be replaced. Export World JSON first to keep it.'))return;
    holdAutosave.current=false;setSaveWarning('');
    setPlaying(false);setWorld(createWorld(world.settings));
    setSavedDate(null);
    setFollowId(null);
    setSelected(null);setSelectedAgentId(null);
    pendingZoomAnchor.current=null;orbitFocusRef.current=null;
    surfaceScroll.current=null;setZoom(1);setShowSkylands(false);
    setNotice('World replayed from the same starting seed.');
  };
  const importWorld=async(event:ChangeEvent<HTMLInputElement>)=>{
    const file=event.currentTarget.files?.[0];event.currentTarget.value='';
    if(!file)return;
    if(file.size>MAX_WORLD_FILE_BYTES){
      setNotice('World file exceeds the 64 MB safety limit.');return;
    }
    if(!window.confirm('Load '+file.name+'? This replaces the current world. '+
      'Export your world first if you want a backup.'))return;
    try{
      const obj=readSavedWorld(await file.text());
      if(!obj)throw Error('Invalid or unsupported Worldforge world JSON.');
      holdAutosave.current=false;setSaveWarning('');
      setPlaying(false);setWorld(obj);setTab(obj.underworld?'stacked':'world');
      setSavedDate(null);
      setFollowId(null);
      setSelected(null);setSelectedAgentId(null);
      pendingZoomAnchor.current=null;orbitFocusRef.current=null;
      surfaceScroll.current=null;setZoom(1);setShowSkylands(false);
      setBrush({kind:'inspect'});
      setNotice('Loaded saved world, year '+obj.year+'.');
    }catch(error){setNotice(error instanceof Error?error.message:'Unable to open world file.');}
  };
  const step=async(days:number)=>{
    const before=currentWorld.current;
    if(before.descent?.mode==='mortal'){
      setNotice('Use P or the mortal HUD to pause or resume lived time.');
      return;
    }
    if(manualAdvance.current||before.year>=9999)return;
    const job=new AbortController(),revision=worldRevision.current;
    manualAdvance.current=job;
    simulationActive.current=false;
    setPlaying(false);setAdvancing(true);
    try{
      const next=await advanceInBackground(before,days,job.signal);
      if(!job.signal.aborted&&worldRevision.current===revision&&currentWorld.current===before){
        manualAdvance.current=null;
        setAdvancing(false);
        setWorld(next);
      }
    }catch(error){
      if(!job.signal.aborted)setNotice(error instanceof Error?error.message:'Unable to advance time.');
    }finally{
      if(manualAdvance.current===job){
        manualAdvance.current=null;
        setAdvancing(false);
      }
    }
  };
  const navigate=(next:Tab)=>{
    if(next!=='settlements')setPlaying(false);
    setDescentRiver(null);setDescentTree(false);setDescentCrater(null);setTab(next);setNotice('');
  };
  const enterMortalView=()=>{
    const before=currentWorld.current;
    if(!before.agents.some(a=>a.id===before.descent?.agentId)){
      setNotice('That mortal is no longer alive.');return;
    }
    setPlaying(false);setTab('world');setNotice('');
    changeMortalWorld(setDescentMode(before,'mortal'));
  };
  const createDescent=async(options:MortalCreation,settledStart:boolean,shipyard?:number)=>{
    const before=currentWorld.current;
    try{
      manualAdvance.current?.abort();
      setStartingDescent(true);
      const startingWorld=settledStart?await advanceInBackground(before,DAYS_PER_YEAR*6):before;
      if(currentWorld.current!==before||tabRef.current!=='descent')return;
      const result=createMortal(startingWorld,options,descentRiver??undefined,shipyard,descentTree,descentCrater??undefined);
      setPlaying(false);setTab('world');setNotice('');
      changeMortalWorld(result.world);
    }catch(error){setNotice(error instanceof Error?error.message:
      'Unable to create your mortal.');}
    finally{setStartingDescent(false);}
  };
  const leaveMortalView=()=>{
    const current=currentWorld.current;
    setPlaying(false);setBelowFocus(undefined);setTab(current.underworld?'stacked':'world');setNotice('');
    changeMortalWorld(setDescentMode(current,'divine'));
  };
  const applyDivine=(action:DivineAction)=>{
    setPlaying(false);
    try{
      const updated=intervene(currentWorld.current,action);
      setWorld(updated);
      const last=updated.divine?.history.at(-1);
      setNotice(last?'Divine intervention #'+last.id+': '+last.description:'Power applied.');
    }catch(err){setNotice(err instanceof Error?err.message:'That power could not take effect.');}
  };
  if(!storageReady)return <div className="evo-app evo-loading-world" role="status">
    Restoring your saved world…</div>;
  if(mortal)return <Suspense fallback={<div className="evo-app evo-loading-world"
    role="status">Opening your adventure…</div>}>
    <MortalAdventure key={world.settings.seed+':'+mortal.id}
      world={world} actor={mortal}
      notice={[notice,saveWarning].filter(Boolean).join(' · ')||undefined}
      running={mortalRunning} onToggleTime={()=>setMortalRunning(value=>!value)}
      onChange={changeMortalWorld} onAscend={leaveMortalView}/>
  </Suspense>;
  const realmMap=below||stacked?underworldMap(world):undefined;
  return <div className="evo-app">
    <header className="evo-lab-nav">
      <div className="evo-lab-brand">
        <span>✦</span>
        <strong>WORLDFORGE</strong>
      </div>
      <nav aria-label="WorldForge main navigation" className="evo-lab-tabs">
        <button aria-current={inAtlas?'page':undefined}
          className={inAtlas?'active':''} onClick={()=>{if(!inAtlas)navigate(world.underworld?'stacked':'world');}}>
          ◈ WORLD</button>
        <button aria-current={tab==='settlements'?'page':undefined}
          className={['settlements','people','family','culture','knowledge']
            .includes(tab)?'active':''}
          onClick={()=>navigate('settlements')}>⌂ CIVILIZATIONS</button>
        <button aria-current={tab==='powers'?'page':undefined}
          className={tab==='powers'?'active':''} onClick={()=>navigate('powers')}>
          ⚡ GOD MODE</button>
        <button aria-current={tab==='descent'?'page':undefined}
          className={tab==='descent'?'active':''} onClick={()=>navigate('descent')}>
          ◇ DESCEND</button>
        <details key={tab} className="evo-nav-more">
          <summary>☰ EXPLORE</summary>
          <div className="evo-nav-more-panel">
            {([['creator','✧ NEW WORLD'],['settlements','⌂ SETTLEMENTS'],
              ['people','◉ PEOPLE'],['family','♡ FAMILIES'],
              ['knowledge','✧ EXPEDITIONS & KNOWLEDGE'],
              ['culture','⚖ BELIEFS & GOVERNMENT'],
              ['codex','✦ DIVINE CODEX'],['genes','⚘ GENE POOL'],['chronicle','❦ CHRONICLE'],['history','≋ HISTORY']] as const)
              .map(([page,title])=><button key={page}
                className={tab===page?'active':''}
                aria-current={tab===page?'page':undefined}
                onClick={()=>navigate(page)}>{title}</button>)}
          </div>
        </details>
      </nav>
      <div className="evo-nav-status"><span/> YEAR {world.year}
        {savedDate&&<small> · SAVED Y{savedDate.year} {MONTH_NAMES[savedDate.month]}
          {' '}{savedDate.day}</small>}
        {saveWarning&&<small role="status"> · {saveWarning}</small>}</div>
    </header>
    {tab==='descent'?<DivineDescentCreator world={world} error={notice}
      onCreate={createDescent} starting={startingDescent} arrivalName={riverArrival?.name} atWorldTree={descentTree}
      craterName={craterArrival&&volcanoName(craterArrival,world)} onResume={enterMortalView}
      onReturn={leaveMortalView}/>:
    tab==='creator'?<WorldCreator key={world.settings.seed+'-'+world.year}
      current={world.settings} onCreate={startWorld} onReturn={()=>navigate('world')}/>:
    tab==='history'?<EvolutionHistory world={world}/>:
    tab==='genes'?<GenePoolView world={world} onAwaken={()=>setWorld(w=>awakenGenetics(w))}/>:
    tab==='chronicle'?<ChronicleView world={world} onInvite={()=>setWorld(w=>inviteStoryteller(w))}
      onMood={mood=>setWorld(w=>setStorytellerMood(w,mood))} onOpenPerson={focusPerson}/>:
    tab==='settlements'?<Suspense fallback={<main className="evo-history-page" role="status">
      Opening the settlement atlas…</main>}><SettlementView world={world}
      selectedId={selectedSettlementId} onFindOnMap={findSettlement}
      playing={playing} advancing={advancing} onCancelAdvance={()=>manualAdvance.current?.abort()} onTogglePlay={()=>{
        if(world.descent?.mode==='mortal'){
          setNotice('Return to god mode before advancing the world clock.');return;
        }
        setPlaying(v=>!v);
      }}
      onAdvance={years=>void step(years*DAYS_PER_YEAR)}/></Suspense>:
    tab==='family'?<WorldFamily world={world} focusId={selectedAgentId}
      onChoose={focusPerson} onShowOnMap={findOnMap}
      onFavorite={favoritePerson} onRename={giveName}/>:
    tab==='people'?<PeopleDirectory world={world} selectedId={selectedAgentId}
      onOpen={focusPerson} onFavorite={favoritePerson}
      onRename={giveName} onFindOnMap={findOnMap}
      onInvoke={id=>{setSelectedAgentId(id);navigate('powers');}}/>:
    tab==='knowledge'?<Suspense fallback={<main className="evo-history-page" role="status">
      Opening the expedition journal…</main>}><KnowledgeCodex world={world}
      onFindOnMap={findAncientSite} onOpenPerson={openPerson}/></Suspense>:
    tab==='culture'?<Suspense fallback={<main className="evo-history-page" role="status">
      Opening the civilization archive…</main>}><CultureCodex world={world}
      onFindSettlement={findSettlement} onOpenPerson={openPerson}/></Suspense>:
    tab==='codex'?<DivineCodex world={world}
      onOpenPerson={focusPerson} onFavoritePerson={favoritePerson}
      onFavoriteSettlement={favoriteSettlement}
      onRenameSettlement={renamePlace} onFindSettlement={findSettlement}/>:
    tab==='powers'?<><DivinePowers world={world} selectedId={selectedAgentId}
      selectedTile={selected} onApply={applyDivine} onOpenPerson={openPerson}
      onFindOnMap={findOnMap}/>
      {notice&&<p className="evo-notice" role="status">{notice}</p>}</>:
    <main className={'evo-playground world-atlas is-game-view'+(panelHidden?' is-panel-hidden':'')}>
      <header className="atlas-hud" aria-label="World controls">
        <WorldLayerSwitch view={stacked?'stacked':below?'underworld':'surface'} onChange={next=>{
          if(next==='stacked'){if(!stacked){rememberSurfaceCamera();setTab(next);}return;}
          if(next==='underworld'){if(!below)openUnderworld(selectedVent?.rim??(displayed?drainageIndex:undefined));return;}
          setTab('world');
        }}/>
        <div className="atlas-hud-stats" aria-label="Live world statistics">
          <span><small>Year</small><b>{world.year}</b>
            <em>{MONTH_NAMES[calendarDate(world).month]} {calendarDate(world).day}</em></span>
          <span><small>People</small><b>{format(world.agents.length)}</b>
            <em>+{latest?.births??0} · −{latest?.deaths??0}</em></span>
          <span><small>Towns</small><b>{world.settlements.length}</b></span>
          <details className="atlas-hud-more">
            <summary aria-label="More statistics">More</summary>
            <div className="atlas-hud-popover">
              <div className="evo-extra-stat-grid">
                <div className="evo-stat"><small>LIVING HYBRIDS</small>
                  <strong>{hybrids}</strong><span>Mixed-species ancestry</span></div>
                <div className="evo-stat"><small>PARTNERSHIPS</small>
                  <strong>{partnerships}</strong><span>Active mutual bonds</span></div>
                <div className="evo-stat"><small>ON EXPEDITION</small>
                  <strong>{explorers}</strong><span>Exploring beyond home biomes</span></div>
                <div className="evo-stat"><small>KNOWN DISCOVERIES</small>
                  <strong>{world.knowledge?.firsts.length??0}</strong>
                  <span><button onClick={()=>navigate('knowledge')}>Explore the knowledge codex ↗</button></span>
                </div>
              </div>
              <p className="atlas-hud-seed">Seed {world.settings.seed}</p>
            </div>
          </details>
        </div>
        <div className="evo-sim-controls">
          <button type="button" className="atlas-panel-toggle" aria-pressed={!panelHidden}
            title={panelHidden?'Show the details panel':'Hide the details panel'}
            onClick={()=>setPanelHidden(v=>!v)}>{panelHidden?'◧ Details':'◨ Details'}</button>
          <button className="evo-new-world-button" onClick={()=>navigate('creator')}>
            ✧ NEW WORLD</button>
          <button type="button" className={playing?'playing evo-play-main':'evo-play-main'}
            disabled={advancing||!world.agents.length||world.year>=9999||
              world.descent?.mode==='mortal'}
            aria-pressed={playing} aria-keyshortcuts="P"
            title="Play or pause (P)"
            onClick={()=>setPlaying(v=>!v)}>{playing?'■ PAUSE':'▶ PLAY'}</button>
          <button onClick={()=>void step(DAYS_PER_YEAR)} disabled={advancing||world.year>=9999}
            title="Advance one year">+YEAR</button>
          <details className="evo-time-settings">
            <summary>Time settings</summary>
            <div className="evo-time-settings-panel">
              <div role="group" aria-label="Advance the world clock">
                <small>Advance</small>
                {([[1,'+DAY'],[7,'+WEEK'],[30,'+MONTH'],[DAYS_PER_YEAR*10,'+10Y']] as const)
                  .map(([days,label])=><button key={days} disabled={advancing||world.year>=9999}
                    onClick={()=>void step(days)}>
                    {label}</button>)}
              </div>
              <div role="group" aria-label="Playback pace">
                <small>Playback speed</small>
                {TIME_RATES.map(rate=><button key={rate.id}
                  className={timeRate===rate.id?'is-on':''}
                  aria-pressed={timeRate===rate.id}
                  onClick={()=>setTimeRate(rate.id)}>{rate.label}</button>)}
              </div>
            </div>
          </details>
          {advancing&&<button type="button" onClick={()=>manualAdvance.current?.abort()}>Cancel advance</button>}
        </div>
      </header>
      {advancing&&<p className="evo-notice" role="status">Advancing time…</p>}
      {below||stacked?<>
        {notice&&<p className="evo-notice" role="status">{notice}</p>}
        {realmMap?<Suspense fallback={<p role="status">Opening the world layers…</p>}>
          {stacked?<StackedAtlas world={world} map={realmMap} at={realm?.visit?.at}
            onSurface={findCoast} onUnderworld={openUnderworld}
            showClouds={showClouds} onToggleClouds={()=>setShowClouds(value=>!value)}/>:
            <UnderworldAtlas world={world} map={realmMap} focusSurface={belowFocus}
              at={realm?.visit?.at} onSurface={findCoast} allowRelief/>}
        </Suspense>:<section className="evo-section-card realm-layer-empty" aria-label="Underworld layer">
          <h2>{stacked?'Stacked 3D':'Underworld'}</h2>
          <p>Add volcanoes to open crater passages beneath this world.</p>
          <button type="button" className="atlas-terrain-cell-zoom" onClick={addVolcanoes}>Add volcanoes</button>
        </section>}
      </>:<>
      <div className="evo-playground-layout">
        <section className="evo-map-card" aria-label="World map" data-map-detail={detail}>
          <div className="evo-card-heading evo-map-heading">
            <div className="atlas-map-title" aria-live="polite">
              <strong>{selectedSkyland?skylandName(selectedSkyland):treeSelected?'World Tree':
                selectedVent?volcanoName(selectedVent,world):
                selectedCaldera?'Caldera Lake':selectedIsland?volcanicIslandName(selectedIsland):selectedCave?selectedCave.cave.name:
                closeup?(settlement?.name??(ancientSite&&ancientSiteName(ancientSite))??
                (waterfallBasin?'Waterfall basin':detail==='street'?'Street map':'Local map')):'World map'}</strong>
              <small>{selectedSkyland?'Floating islands':building?BUILDING_LABELS[building.type]:
                selectedVent?volcanoPhase(world,selectedVent):selectedCave?(onCaveBeach?'Cave landing':'Sea cave'):
                detail==='street'?'Buildings & people':detail==='town'?'Buildings':
                  isMultiIslandLayout(world.settings.layout)?
                    WORLD_LAYOUT_NAMES[geographyForSeed(world.settings.seed,world.settings.layout)]:
                    'Settlement overview'}</small>
            </div>
            <div className="evo-map-actions">
              <AtlasPlacePicker world={world} onTown={findSettlement} onSite={findAncientSite}
                onSkyland={id=>findSkyland(id,true)} onCave={findCoast} onVent={findCoast}
                onUnderworld={()=>openUnderworld()} onWildlife={findWildlife}/>
              <button type="button" aria-expanded={showRivers} onClick={()=>{
                setShowRivers(value=>!value);setOverlay('terrain');setBrush({kind:'inspect'});
              }}>Rivers</button>
              <button type="button" onClick={fitAtlas} aria-label="Fit world view">World</button>
              <button type="button" className="atlas-trade-toggle" aria-pressed={overlay==='trade'}
                onClick={()=>{
                  setOverlay(overlay==='trade'?'terrain':'trade');
                  setBrush({kind:'inspect'});
                }}>Trade</button>
              <button type="button" onClick={()=>zoomAtlas(v=>stepAtlasZoom(v,-1))}
                disabled={zoom<=1} aria-label="Zoom out">−</button>
              <button type="button" onClick={()=>zoomAtlas(v=>stepAtlasZoom(v,1))}
                disabled={zoom>=MAX_ATLAS_ZOOM} aria-label="Zoom in">+</button>
            </div>
          </div>
          <details className="evo-map-settings">
            <summary>Map options{brush.kind!=='inspect'?' · edit tool active':''}</summary>
          <div className="evo-map-toolbar evo-map-commandbar">
            <div className="evo-view-switch" role="group" aria-label="Map perspective">
              <button className={mapView==='depth'?'is-on':''}
                aria-pressed={mapView==='depth'}
                onClick={()=>changePerspective('depth')}>
                ◈ 2.5D WORLD</button>
              <button className={mapView==='overhead'?'is-on':''}
                aria-pressed={mapView==='overhead'}
                onClick={()=>changePerspective('overhead')}>
                ▦ OVERHEAD</button>
            </div>
            <details className="evo-layer-menu">
              <summary>▤ LAYERS{overlay==='terrain'||overlay==='trade'?'':' · '+overlay.toUpperCase()}</summary>
              <div className="evo-layer-chips" role="group" aria-label="Map layers">
                {([['terrain','WORLD'],['resources','FOOD'],
                  ['deposits','RESOURCES'],['elevation','HEIGHT'],
                  ['watersheds','RIVERS']] as const).map(([key,label])=>
                  <button key={key} className={overlay===key?'is-on':''}
                    aria-pressed={overlay===key} onClick={()=>setOverlay(key)}
                    title={key==='watersheds'?'Watersheds & rivers':
                      key==='terrain'?'Biomes':key==='elevation'?
                      'Elevation & contours':key==='deposits'?
                      'Trees & ore deposits':'Food levels'}>
                    {label}</button>)}
              </div>
            </details>
            <div className="evo-toolbar-drawers">
              <button className={'evo-follow-camera'+(followId!==null?' is-on':'')}
                aria-pressed={followId!==null} disabled={!agent}
                title={followId!==null?'Stop following the selected person':
                  'Follow the selected person while they travel'}
                onClick={()=>{
                  if(followId!==null){setFollowId(null);return;}
                  if(!agent)return;
                  pendingZoomAnchor.current=null;
                  setFollowId(agent.id);setZoom(v=>Math.max(ATLAS_PEOPLE_ZOOM,v));
                  setMapFocus(agent.id);
                }}>{followId!==null?'◉ TRACKING':'⌖ FOLLOW'}</button>
              <button onClick={()=>setShowDiagnostics(v=>!v)}
                aria-pressed={showDiagnostics}
                title="Toggle simulation and rendering diagnostics">
                {showDiagnostics?'◉ STATS':'◌ STATS'}
              </button>

              {overlay==='terrain'&&<button type="button" className={showClouds?'is-on':''}
                aria-pressed={showClouds} onClick={()=>setShowClouds(value=>!value)}>Weather</button>}
              {overlay==='terrain'&&mapView==='depth'&&<span className="atlas-light-choice" role="group"
                aria-label="Time of day">
                {TIMES_OF_DAY.map(t=><button type="button" key={t} className={timeOfDay===t?'is-on':''}
                  aria-pressed={timeOfDay===t} onClick={()=>chooseTimeOfDay(t)}>{TIME_OF_DAY_LABEL[t]}</button>)}
              </span>}
              {mapView==='depth'&&<button className={advancedView?'is-on':''}
                aria-expanded={advancedView} aria-controls="evo-camera-panel"
                onClick={()=>setAdvancedView(v=>!v)}>◌ CAMERA</button>}
              {world.descent?.mode!=='mortal'&&<button className={toolPanel?'is-on':''}
                aria-expanded={toolPanel} aria-controls="evo-world-tools"
                onClick={()=>setToolPanel(v=>!v)}>
                ✧ WORLD TOOLS{brush.kind==='inspect'?'':' • ACTIVE'}
              </button>}
            </div>
          </div>
          {mapView==='depth'&&advancedView&&
            <div id="evo-camera-panel" className="evo-map-options evo-camera-panel">
              <div className="evo-option-group">
                <small>RELIEF</small>
                {([['natural','NATURAL'],['dramatic','DRAMATIC'],
                  ['monumental','MONUMENTAL']] as const).map(([key,label])=>
                  <button key={key} className={reliefLevel===key?'is-on':''}
                    aria-pressed={reliefLevel===key}
                    onClick={()=>setReliefLevel(key)}>{label}</button>)}
              </div>
              <div className="evo-option-group">
                <small>CAMERA TILT</small>
                {CAMERA_TILT_CHOICES.map(([key,label])=>
                  <button key={key} className={cameraPitch===key?'is-on':''}
                    aria-pressed={cameraPitch===key}
                    onClick={()=>setCameraPitch(key)}>{label}</button>)}
              </div>
              <div className="evo-option-group evo-orbit-controls" role="group"
                aria-label="Orbit camera controls">
                <small>ORBIT</small>
                <button aria-label="Rotate camera 45 degrees left"
                  title="Orbit left 45°"
                  onClick={()=>setOrbitYaw(yaw=>(yaw+315)%360)}>↶</button>
                <input id="evo-orbit" type="range" min="0" max="345" step="15"
                  aria-label="Camera rotation in degrees" value={orbitYaw}
                  onChange={e=>setOrbitYaw(Number(e.target.value))}/>
                <button aria-label="Rotate camera 45 degrees right"
                  title="Orbit right 45°"
                  onClick={()=>setOrbitYaw(yaw=>(yaw+45)%360)}>↷</button>
                <output htmlFor="evo-orbit">{orbitYaw}°</output>
                <button className="evo-orbit-reset"
                  aria-label="Reset camera orientation"
                  onClick={()=>{setOrbitYaw(0);setCameraPitch('classic');
                    setReliefLevel('dramatic');}}>RESET</button>
              </div>
            </div>}
          {world.descent?.mode!=='mortal'&&toolPanel&&<div id="evo-world-tools"
            className="evo-map-options evo-world-tools-panel">
            <div className="evo-option-group">
              <small>MAP ACTION</small>
              <button className={brush.kind==='inspect'?'is-on':''}
                aria-pressed={brush.kind==='inspect'}
                onClick={()=>setBrush({kind:'inspect'})}>⌖ INSPECT</button>
              <button className={brush.kind==='food'?'is-on':''}
                aria-pressed={brush.kind==='food'}
                onClick={()=>setBrush({kind:'food'})}>✿ RESTORE FOOD</button>
            </div>
            <div className="evo-option-group">
              <small>ADD PEOPLE</small>
              {SPECIES.map(species=><button key={species}
                className={brush.kind==='spawn'&&brush.species===species?'is-on':''}
                aria-pressed={brush.kind==='spawn'&&brush.species===species}
                onClick={()=>setBrush({kind:'spawn',species})}>
                + {SPECIES_INFO[species].name.toUpperCase()}</button>)}
            </div>
            <div className="evo-option-group">
              <small>PAINT TERRAIN</small>
              {BIOMES.map(biome=><button key={biome}
                className={brush.kind==='terrain'&&brush.biome===biome?'is-on':''}
                aria-pressed={brush.kind==='terrain'&&brush.biome===biome}
                onClick={()=>setBrush({kind:'terrain',biome})}>
                {BIOME_INFO[biome].name.toUpperCase()}</button>)}
            </div>
            <p>Choose a tool, then click a world tile. Inspect is the default;
              terrain edits and spawning remain entirely optional.</p>
          </div>}
          {overlay==='terrain'&&<div className="evo-season-visual" role="note"
            aria-label="Visual world season">
            <span className="evo-season-icon" aria-hidden="true">✦</span>
            <span><strong>{sceneAtmosphere(world.dayOfYear??0).season.toUpperCase()}</strong>
              <small>Seasonal light · regional weather</small></span>
            <span className="evo-season-dot" aria-hidden="true"/>
          </div>}
          <div className="evo-terrain-upgrade">
            <div><strong>Floating islands</strong>
              <span>Suspended land and waterfalls above the surface.</span></div>
            {world.skylands?.length?<button aria-pressed={showSkylands}
              onClick={()=>setShowSkylands(shown=>!shown)}>
              {showSkylands?'Hide islands':'Show islands'}
            </button>:<button onClick={()=>{
              setWorld(enableSkylands);setShowSkylands(true);setOverlay('terrain');
              setBrush({kind:'inspect'});
              setNotice('Floating islands are ready to explore in Places.');
            }}>Add floating islands</button>}
          </div>
          {!world.volcanicLayout?.vents.length&&<div className="evo-terrain-upgrade">
            <div><strong>Volcanoes &amp; Underworld</strong>
              <span>Open volcanic shafts in this world's existing highlands.</span></div>
            <button onClick={addVolcanoes}>Add volcanoes</button>
          </div>}
          {!world.settings.climateEcology&&<div className="evo-terrain-upgrade">
            <div><strong>Climate and wildlife</strong>
              <span>Seasons, rainfall and herds start affecting this world. The saved terrain stays as it is.</span></div>
            <button onClick={()=>{
              setWorld(enableClimateEcology);
              setNotice('Climate and wildlife are active. Advance a year to see habitats and herds respond.');
            }}>Enable climate</button>
          </div>}
          {!world.settings.livingBiomes&&<div className="evo-terrain-upgrade">
            <div><strong>Living biome borders</strong>
              <span>Grassland and woodland can blend and shift over the years.</span></div>
            <button onClick={()=>{
              setWorld(enableLivingBiomes);
              setNotice('Living biome borders are active. Advance time to watch the tree cover change.');
            }}>Enable living biomes</button>
          </div>}
          {!world.terrainCells&&<div className="evo-terrain-upgrade">
            <div><strong>Material terrain</strong>
              <span>Give each tile smaller steps, flowing water and material-dependent footing.</span></div>
            <button onClick={()=>{
              setWorld(w=>enableTerrainCells(enablePhysicalTerrain(w)));
              setNotice('Terrain cells are active. Select a tile to inspect its smaller squares.');
            }}>Enable terrain cells</button>
          </div>}
          {!hasPhysicalTerrain(world)&&<div className="evo-terrain-upgrade" role="note">
            <div><strong>CLASSIC TERRAIN RULES</strong>
              <span>This older world keeps its original routes and farming.
                Enable v2.0 slope and elevation effects whenever you’re ready.</span></div>
            <button onClick={()=>{
              if(!window.confirm('Enable v2.0 physical terrain for this world? '+
                'Your saved people and history stay intact, but future travel, '+
                'farming, and building decisions will respond to elevation.'))return;
              setWorld(w=>enablePhysicalTerrain(w));
              setNotice('Physical terrain enabled. Your existing world was preserved.');
            }}>ENABLE PHYSICAL TERRAIN</button>
          </div>}
          </details>
          {overlay!=='terrain'&&<MapLayerLegend overlay={overlay}/>}
          {showRivers&&<RiverGuide world={world} course={chartedRiver} onCourse={setRiverMouth} water={riverWater} onBelow={openUnderworld}
            onLocate={index=>locateAtlasPoint({x:index%world.width,y:Math.floor(index/world.width)},ATLAS_TOWN_ZOOM)}
            onStart={mouth=>{navigate('descent');setDescentRiver(mouth);}}/>}
          <div className="evo-map-scroll atlas-viewport surface-atlas-viewport" ref={mapScrollRef}>
            <div className="atlas-sheet" ref={mapSheetRef} data-time={mapView==='depth'&&overlay==='terrain'?timeOfDay:undefined}
              style={{width:'min('+zoom*100+'%, calc(var(--atlas-height) * '+zoom*mapAspect+'))'}}>
              {mapView==='overhead'?<WorldCanvas world={world} brush={brush}
                overlay={overlay} zoom={zoom} speed={speed} fillWidth river={showRivers?chartedRiver:undefined}
                followId={followId} personId={selectedAgentId} onFollowPosition={centerCamera}
                selected={selectedSkyland?null:displayed} onSelect={chooseTile} onEdit={brushAt}
                showSkylands={visibleSkylands} showClouds={showClouds} onSkyland={id=>findSkyland(id,false)}
                onDiagnostics={showDiagnostics?setCanvasDiagnostics:undefined}/>:
                <DepthCanvas world={world} brush={brush} overlay={overlay} river={showRivers?chartedRiver:undefined}
                  zoom={zoom} speed={speed} fillWidth selected={selectedSkyland?null:displayed} onSelect={chooseTile}
                  showSkylands={visibleSkylands} showClouds={showClouds} onSkyland={id=>findSkyland(id,false)}
                  onEdit={brushAt} relief={RELIEF_LEVELS[reliefLevel]}
                  camera={{yaw:orbitYaw,pitch:activeCameraPitch}} orbiting={orbiting}
                  followId={followId} personId={selectedAgentId} timeOfDay={timeOfDay}
                  onFollowPosition={centerCamera}/>}
              {!closeup&&world.settlements.length>0&&
                <AtlasSettlementMarkers towns={world.settlements}
                  position={town=>{
                    if(!mapHeights)return {x:(town.x+.5)/world.width,y:(town.y+.5)/world.height};
                    const point=projection.project(town.x,town.y,mapHeights[town.y*world.width+town.x]);
                    return {x:point.x/projection.size.width,y:point.y/projection.size.height};
                  }}
                  selected={settlement?.id} onChoose={findSettlement} interactive={brush.kind==='inspect'}/>}
            </div>
          </div>
          {[0,world.width-1,world.width*(world.height-1),
            world.tiles.length-1].some(i=>world.tiles[i]?.biome!=='water')&&
            <div className="evo-terrain-upgrade" role="note">
              <strong>LEGACY RECTANGULAR WORLD</strong>
              <span>This saved world uses its original geography.
                New worlds can have multiple landmasses and navigable seas.</span>
              <button onClick={()=>navigate('creator')}>NEW WORLD</button>
            </div>}
          <div className="evo-map-footer">
            <span className="atlas-map-tip">{brush.kind!=='inspect'?'Click a tile to apply the active tool.':
              overlay==='trade'?'Choose a shipment to see where it is.':
              detail==='world'?(world.settlements.length?'Select a town to see its buildings.':
                'Advance time to see the first settlements.'):'Select a building to inspect it.'}</span>
            <details className="evo-map-help">
              <summary>⌖ MAP CONTROLS & HELP</summary>
              <p>ARROW KEYS TO MOVE SELECTION ·
                {mapView==='overhead'?'LEFT-DRAG TO PAN · PINCH TO ZOOM · TWO-FINGER SCROLL TO PAN · FOLLOW A SELECTED PERSON':
                  'LEFT-DRAG TO PAN · RIGHT-DRAG TO ORBIT · PINCH TO ZOOM · TWO-FINGER SCROLL TO PAN · FOLLOW A SELECTED PERSON'}</p>
              <div className="evo-species-legend">
                {SPECIES.map(s=><span key={s}>
                  <i style={{background:SPECIES_INFO[s].color}}/>{SPECIES_INFO[s].name}
                  <b>{counts[s]}</b>
                </span>)}
              </div>
            </details>
          </div>
          {showDiagnostics&&<section className="evo-diagnostics" role="status"
            aria-label="WorldForge performance diagnostics">
            <strong>PERFORMANCE & WORLD HEALTH</strong>
            <span>SIMULATION: {workerMode==='worker'?'Background worker':
              workerMode==='starting'?'Ready on play':'Main-thread fallback'}
              {' · '+(lastSimulationMs.current===null?'not sampled':
                lastSimulationMs.current.toFixed(1)+' ms / tick')}</span>
            <span>WORKER MESSAGE: {lastTransferMs.current===null?'not sampled':
              lastTransferMs.current.toFixed(1)+' ms'}
              {' · Frame: '+(canvasDiagnostics?.frameMs.toFixed(1)??'—')+' ms'}</span>
            <span>PEOPLE: {world.agents.length.toLocaleString()}
              {' · DRAWN SPRITES: '+(canvasDiagnostics?.drawn??'—')}
              {' · SETTLEMENTS: '+world.settlements.length}</span>
            <small>Camera and visibility only change rendering, not NPC
              behavior. Worker ticks are applied in order; stale edits win.</small>
          </section>}
          {notice&&<div className="evo-notice" role="status">{notice}</div>}
        </section>
        <aside className="evo-world-sidebar">
          {overlay==='trade'&&<TradePanel world={world} town={settlement} onLocate={index=>{
            locateAtlasPoint({x:index%world.width,y:Math.floor(index/world.width)},1);
            mapScrollRef.current?.scrollIntoView({block:'nearest'});
            focusMap();
          }}/>}
          {(overlay!=='trade'||displayed)&&<section className="evo-section-card evo-inspector-card">
            <div className="evo-card-heading">
              <strong>{displayed?'Place details':'✧ START HERE'}</strong>
              <span>{displayed?'X '+displayed.x+' · Y '+displayed.y:''}</span>
            </div>
            {selectedSkyland?<div className="evo-selected-settlement" aria-label="Floating island details">
              <strong>{skylandName(selectedSkyland)}</strong>
              <span>{selectedSkyland.islands.length} islands · Main shelf {selectedSkyland.islands[0].height} elevation</span>
              <p>A stream crosses the main island and spills into a basin on the surface.</p>
              <button onClick={()=>findWaterfallBasin(selectedSkyland)}>Show waterfall basin</button>
            </div>:!displayed||!tile?<div className="evo-welcome-guide">
              <p><b>Press Play.</b> People make their own decisions as time passes.
                Select a person or place on the map to learn more.</p>
              <button className="evo-guide-descend" onClick={()=>navigate('descent')}>
                {world.descent?'Resume adventure':'Start an adventure'} ↗</button>
            </div>:<>
              {treeSelected&&<div className="evo-selected-settlement" aria-label="World Tree details">
                <strong>World Tree</strong>
                <p>{tree.approach!==undefined?'The tree rises out of the sea. Visit its roots from the coastal trail or by boat.':'Follow the root trail from the coast to the ancient grove.'}</p>
                <button onClick={()=>locateAtlasPoint({x:tree.x,y:tree.y},ATLAS_PLACE_ZOOM)}>
                  Inspect the roots</button>
                {treeShore!==undefined&&<button onClick={()=>locateAtlasPoint({
                  x:treeShore%world.width,y:Math.floor(treeShore/world.width)},ATLAS_PLACE_ZOOM)}>
                  Show coastal landing</button>}
                {!world.descent&&<button onClick={()=>{navigate('descent');setDescentTree(true);}}>
                  {tree.approach!==undefined?'Descend at the coastal grove':'Descend at the World Tree'}</button>}
              </div>}
              {treeShoreSelected&&tree&&<div className="evo-selected-settlement">
                <strong>World Tree landing</strong>
                <button onClick={()=>findAncientSite(tree.x,tree.y)}>Find the World Tree</button>
              </div>}
              {waterfallBasin&&<div className="evo-selected-settlement" aria-label="Waterfall basin details">
                <strong>{skylandName(waterfallBasin)} waterfall basin</strong>
                <span>Water from the floating islands lands here.</span>
                <button onClick={()=>findSkyland(waterfallBasin.id,true)}>Return to floating islands</button>
              </div>}
              {selectedVent&&<div className="evo-selected-settlement" aria-label="Volcano details">
                <strong>{volcanoName(selectedVent,world)}</strong>
                <span>{volcanoPhase(world,selectedVent)} · Volcanic shaft</span>
                <p>Follow the dry rim to the shaft when the magma recedes.</p>
                <button onClick={()=>openUnderworld(selectedVent.rim)}>Show in Underworld</button>
                <button onClick={()=>findCoast(drainageIndex===selectedVent.rim?selectedVent.index:selectedVent.rim)}>
                  {drainageIndex===selectedVent.rim?'Show crater':'Show crater rim'}</button>
                {!world.agents.some(agent=>agent.id===world.descent?.agentId)&&
                  <button onClick={()=>{navigate('descent');setDescentCrater(selectedVent.index);}}>
                    Descend at the crater rim</button>}
              </div>}
              {selectedCaldera&&<div className="evo-selected-settlement" aria-label="Caldera details">
                <strong>Caldera Lake</strong>
                {selectedCaldera.drainedAt===undefined?
                  <p>Rain collects behind the old rim. Spring runoff can cut through its lowest saddle.</p>:
                  <p>The rim breached. The stepped lakebed is open on foot.</p>}
                {outflow&&<button type="button" onClick={()=>{
                  setRiverMouth(outflow[outflow.length-2]);setShowRivers(true);findCoast(outflow[1]);
                }}>Follow the outflow</button>}
                {world.underworld?.outpost!==undefined&&
                  <button onClick={()=>findCoast(world.underworld!.outpost!)}>Show Ash Borne anchorage</button>}
              </div>}
              {selectedIsland?.age==='weathered'&&!selectedCaldera&&<div className="evo-selected-settlement">
                <strong>Weathered volcanic island</strong>
                <p>Rain feeds the forested slopes, with dry scrub on the sheltered side.</p>
                {world.underworld?.outpost!==undefined&&
                  <button onClick={()=>findCoast(world.underworld!.outpost!)}>Show Ash Borne anchorage</button>}
              </div>}
              {selectedIsland?.age==='atoll'&&<div className="evo-selected-settlement">
                <strong>Coral atoll</strong><p>Look for the channel through the reef into the lagoon.</p>
              </div>}
              {selectedOutpost&&<div className="evo-selected-settlement">
                <strong>Basalt Anchorage</strong><p>An Ash Borne outpost on the surface.</p>
              </div>}
              {selectedCave&&<div className="evo-selected-settlement" aria-label="Sea cave details">
                <strong>{selectedCave.cave.name}</strong>
                <span>{onCaveBeach?'Coastal landing':coastTide(world).low?
                  'Low tide · Entrance exposed':'High tide · Entrance flooded'}</span>
                {selectedCave.find&&<p>{CAVE_FINDS[selectedCave.find].name} recorded in the coastal journal.</p>}
                {onCaveBeach?<button onClick={()=>findCoast(selectedCave.cave.mouth)}>Show cave entrance</button>:
                  selectedCave.cave.shore!==selectedCave.cave.mouth&&
                  <button onClick={()=>findCoast(selectedCave.cave.shore)}>Show landing</button>}
              </div>}
              {settlement&&<AtlasTownCard town={settlement} building={building}
                landform={settlementGeography(world,settlement.y*world.width+settlement.x).landform}
                onOpen={()=>openSettlement(settlement.id)}
                onBuilding={plot=>locateAtlasPoint({x:plot.x,y:plot.y},ATLAS_TOWN_ZOOM)}/>}
              {ancientSite&&<div className="evo-selected-settlement">
                <strong>{ancientSiteName(ancientSite)}</strong>
                <span>Risk {ancientSite.danger}/100 ·
                  {' '}{ancientSite.visits??ancientSite.visitors.length} previous expeditions</span>
                {ancientSite.origin==='collapsed'&&<span>
                  {ancientSite.culture} settlement, abandoned in year {ancientSite.collapsed}.
                  {' '}{ancientSite.lostTopics?.length??0} archived ideas survive.</span>}
                <span>Explorers may uncover forgotten wisdom or be injured.
                  Knowledge is never guaranteed.</span>
                <button onClick={()=>navigate('knowledge')}>⌖ OPEN EXPEDITION JOURNAL ↗</button>
              </div>}
              {agent?<div className="evo-individual">
                <div className="evo-individual-title">
                  <PixelPortrait person={agent} compact
                    name={personName(world,world.lineage.find(r=>r.id===agent.id)??agent)}/>
                  <div><strong>{personName(world,world.lineage.find(r=>r.id===agent.id)??agent)}</strong>
                    <small>#{agent.id} · {agent.age} years old · Born year {agent.born}
                      · Generation {agent.generation}</small></div>
                </div>
                <div className="evo-inspector-heritage">
                  <strong>{ancestryLabel(agent.ancestry)}</strong>
                  <div className="evo-ancestry-bar" aria-label="Ancestry breakdown">
                    {SPECIES.map(s=><i key={s} style={{width:
                      (agent.ancestry[s]*100)+'%',
                      background:SPECIES_INFO[s].color}}/>)}
                  </div>
                  {hybridFraction(agent.ancestry)>.01&&<small>✧ MIXED ANCESTRY</small>}
                </div>
                <div className="evo-world-person-buttons">
                  <button onClick={()=>favoritePerson(agent.id)}
                    aria-label="Favorite individual"
                    aria-pressed={isPersonFavorite(world,agent.id)}>
                    {isPersonFavorite(world,agent.id)?'★ FOLLOWING':'☆ FAVORITE'}
                  </button>
                  <button onClick={()=>openPerson(agent.id)}>◉ PROFILE ↗</button>
                  <button className="evo-ancestry-open"
                    onClick={()=>focusPerson(agent.id)}>♡ FAMILY TREE ↗</button>
                  <button onClick={()=>navigate('powers')}>⚡ DIVINE POWERS ↗</button>
                </div>
                <div className="evo-vitals">
                  <label>ENERGY <b>{Math.round(agent.energy)}%</b>
                    <progress max="100" value={agent.energy}/></label>
                  <label>HEALTH <b>{Math.round(agent.health)}%</b>
                    <progress max="100" value={agent.health}/></label>
                </div>
                <div className="evo-mind-status" aria-label="Autonomous mind">
                  <small>◈ CURRENT INTENTION</small>
                  <strong>{agent.mind?GOAL_LABELS[agent.mind.goal]:'Awakening'}</strong>
                  <p>{agent.mind?.reason??'This person will choose a goal next year.'}</p>
                </div>
                <details className="evo-person-details">
                  <summary>✧ TRAITS, FAMILY & KNOWLEDGE</summary>
                  <RankProfile seed={world.settings.seed} person={agent} compact/>
                  <GeneticProfile person={agent} world={world}/>
                <div className="evo-individual-facts">
                  <span>Maturity <b>{Math.round(traitProfile(agent.ancestry).maturity)} years</b></span>
                  <span>Typical lifespan <b>{Math.round(traitProfile(agent.ancestry).lifespan)} years</b></span>
                  <span>Partner <b>{agent.partnerId?'#'+agent.partnerId:'None'}</b></span>
                  <span>Life stage <b>{lifeStage(agent)}</b></span>
                  {agent.development?.career&&<span>Career <b>
                    {CAREER_LABELS[agent.development.career]}</b></span>}
                  {agent.development?.householdId&&<span>Household <b>
                    #{agent.development.householdId}</b></span>}
                  {agent.development&&<span>Places explored <b>
                    {agent.development.knownBiomes.length} biomes</b></span>}
                  <span>Curiosity <b>{agent.genes.curiosity.toFixed(2)}×</b></span>
                  <span>Vigor <b>{agent.genes.vigor.toFixed(2)}×</b></span>
                  <span>Physical strength <b>{traitProfile(agent.ancestry).strength.toFixed(2)}×</b></span>
                  <span>Travel speed <b>{traitProfile(agent.ancestry).speed.toFixed(2)}×</b></span>
                  <span>Learned discoveries <b>{agent.knowledge?.length??0}</b></span>
                  {agent.parents&&<span>Parent IDs <b>{agent.parents.join(' + ')}</b></span>}
                </div>
                {!!agent.knowledge?.length&&<p className="evo-family-help">
                  Knowledge: {agent.knowledge.map(k=>TOPIC_INFO[k.topic].name).join(', ')}.
                </p>}
                </details>
              </div>:null}
              <details className="atlas-terrain-details" open={(!settlement&&!ancientSite&&!agent)||undefined}>
                <summary>Terrain & resources</summary>
                <div className="evo-biome-info">
                  <span className="evo-biome-swatch"
                    style={{background:BIOME_INFO[tile.biome].color}}/>
                  <div><strong>{BIOME_INFO[tile.biome].name}</strong>
                    <small>Food available: {tile.food.toFixed(1)} units
                      {altitude!==null?' · Elevation '+altitude+'/255':''}</small>
                    {treeCover!==undefined&&<small>Tree cover {Math.round(treeCover*100)}%</small>}
                    {fruit&&<small>{FRUIT[fruit.kind].tree} · {fruitStatus(world,fruit)}</small>}
                    {herd&&<small>{herd.kind==='fish'?WILDLIFE_LABELS.fish:ANIMAL_NAMES[herd.kind]} · {herd.size}</small>}
                  </div>
                </div>
                {climateNote&&<div className="evo-biome-info" role="group" aria-label="Local weather" data-weather={climateNote.kind}>
                  <span className="evo-biome-swatch" style={{background:'#7f9bb5'}}/>
                  <div><strong>{climateNote.title}</strong>
                    <small>{climateNote.detail}</small>
                  </div>
                </div>}
                {selectedTerrain&&displayed&&<TerrainCellPanel key={drainageIndex} cells={selectedTerrain}
                  onZoom={zoom>=ATLAS_PEOPLE_ZOOM?undefined:()=>locateAtlasPoint(displayed,ATLAS_PEOPLE_ZOOM,true)}/>}
                {hasPhysicalTerrain(world)&&displayed&&<div className="evo-biome-info">
                  <span className="evo-biome-swatch" style={{background:'#c7a879'}}/>
                  <div><strong>PHYSICAL TERRAIN</strong>
                    <small>Steepest adjacent rise/drop: {Math.round(terrainRuggedness(
                      world,displayed.y*world.width+displayed.x))} height units</small>
                    <small>Farm suitability: {Math.round(terrainFarmFactor(
                      world,displayed.y*world.width+displayed.x)*100)}% · slopes
                      affect travel, farming and building.</small>
                  </div>
                </div>}
                {drainage&&<div className="evo-biome-info">
                  <span className="evo-biome-swatch" style={{background:'#4aadd0'}}/>
                  <div><strong>{tile.biome==='water'?'Existing water body':
                    streamTier===3?'River':streamTier===2?'Stream':
                      streamTier===1?'Creek':'Drainage slope'}</strong>
                    <small>Contributing area: {drainage.catchment[drainageIndex]}
                      {' tiles · drains to '+(receiverIsWater?'existing water':'world edge')}
                      {drainage.pondDepth[drainageIndex]>=6?
                        ' · Potential depression':''}</small>
                    <small>Creek runoff can improve farm yields in v2.0 worlds.
                      Ships still require real water tiles.</small>
                  </div>
                </div>}
                {resource&&<div className="evo-biome-info">
                  <span className="evo-biome-swatch" style={{background:
                    RESOURCE_COLORS[resource.kind]}}/>
                  <div><strong>{RESOURCE_LABELS[resource.kind]}</strong>
                    <small>{resource.amount.toFixed(1)} / {resource.capacity.toFixed(1)}
                      {' units · renewable deposit'}</small></div>
                </div>}
              </details>
            </>}
          </section>}
          <details className="evo-section-card evo-world-actions evo-disclosure">
            <summary>⇩ SAVE, IMPORT & REPLAY</summary>
            <div className="evo-actions-buttons">
              <button onClick={()=>{setPlaying(false);downloadJson(world);}}>
                ⇩ EXPORT WORLD JSON
              </button>
              <button onClick={()=>fileRef.current?.click()}>⇧ IMPORT WORLD JSON</button>
              <input type="file" accept=".json,application/json" hidden ref={fileRef}
                onChange={importWorld}/>
              <button onClick={reset}>↺ REPLAY THIS SEED</button>
            </div>
            <p>Changes autosave in this browser. Export JSON for portable backups.
              Replay resets the simulation to its original conditions.</p>
          </details>
          <details className="evo-section-card evo-latest-events evo-disclosure">
            <summary>≋ RECENT WORLD EVENTS</summary>
            <div className="evo-card-heading"><strong>CHRONICLE</strong>
              <button onClick={()=>navigate('history')}>VIEW ALL ↗</button></div>
            {world.events.slice(-4).reverse().map(e=><div key={e.id} className="evo-event-small">
              <span>Y{e.year}</span><p>{e.message}</p>
            </div>)}
          </details>
        </aside>
      </div>
      </>}
    </main>}
    {chapterBanner&&tab!=='chronicle'&&<div className="evo-chapter-banner" role="status">
      <span aria-hidden="true">❦</span>
      <div><small>The Storyteller wrote Chapter {romanNumeral(chapterBanner.number)}</small>
        <strong>{chapterBanner.title}</strong>
        {chapterBanner.fate&&chapterBanner.fate.kind!=='omen'&&<em>{chapterBanner.fate.kind==='bounty'?
          'A gift of fate came with it.':'A turn of fate came with it.'}</em>}</div>
      <button type="button" onClick={()=>{setChapterBanner(null);navigate('chronicle');}}>Read it</button>
      <button type="button" className="is-close" aria-label="Dismiss" onClick={()=>setChapterBanner(null)}>✕</button>
    </div>}
  </div>;
}
