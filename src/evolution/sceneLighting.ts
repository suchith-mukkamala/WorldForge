import type {PlacedArt} from './atlasBuildingArt';
import type {Point} from './motion';

/** The light the atlas is drawn in. This is only how the map looks: the
 * simulation has no hours, and nothing here is saved with the world. */
export type TimeOfDay='morning'|'noon'|'evening'|'night';
export const TIMES_OF_DAY:readonly TimeOfDay[]=['morning','noon','evening','night'];
export const TIME_OF_DAY_LABEL:Record<TimeOfDay,string>={
  morning:'Morning',noon:'Noon',evening:'Evening',night:'Night'};

/** A shadow falls away from the sun. `lean` moves each pixel sideways by
 * that fraction of its height above the ground, `drop` squashes it onto the
 * ground plane. A positive drop throws the shadow up the screen, behind. */
type Shadow={lean:number;drop:number;alpha:number};
export type SceneLight={
  shadow?:Shadow;
  /** Colors laid over the whole scene, each with its own blend mode. */
  tint?:readonly {color:string;mode:GlobalCompositeOperation}[];
  /** How strongly windows and lanterns glow, 0 for none. */
  glow:number;
};

export const SCENE_LIGHT:Record<TimeOfDay,SceneLight>={
  morning:{shadow:{lean:-1.05,drop:.42,alpha:.24},
    tint:[{color:'rgba(255,226,196,.3)',mode:'multiply'},{color:'rgba(255,214,170,.24)',mode:'soft-light'}],glow:0},
  noon:{shadow:{lean:.32,drop:.26,alpha:.24},glow:0},
  evening:{shadow:{lean:1.25,drop:.46,alpha:.3},
    tint:[{color:'rgba(255,168,132,.4)',mode:'multiply'},{color:'rgba(255,128,64,.07)',mode:'screen'}],glow:.35},
  night:{shadow:{lean:.5,drop:.3,alpha:.1},
    tint:[{color:'rgba(16,26,72,.58)',mode:'multiply'}],glow:1},
};

type Canvas=HTMLCanvasElement|OffscreenCanvas;
const silhouettes=new WeakMap<object,Canvas>();
function makeCanvas(width:number,height:number):Canvas{
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas;
}
/** One dark copy of a sprite, made once and reused for every frame. */
function silhouette(image:CanvasImageSource&{width:number;height:number}){
  const cached=silhouettes.get(image);
  if(cached)return cached;
  const canvas=makeCanvas(Math.max(1,image.width),Math.max(1,image.height));
  const ctx=canvas.getContext('2d') as CanvasRenderingContext2D|null;
  if(!ctx)return;
  ctx.drawImage(image,0,0);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#0b1622';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  silhouettes.set(image,canvas);
  return canvas;
}

/** Cast every tree and building's shadow across the ground before the
 * sprites are drawn. Each sprite's dark copy is sheared around the point
 * where it meets the ground, so tall things throw long shadows. */
export function paintCastShadows(ctx:CanvasRenderingContext2D,sprites:readonly PlacedArt[],
  light:SceneLight,people:readonly Point[]=[]):void{
  const shadow=light.shadow;
  if(!shadow||!sprites.length&&!people.length)return;
  ctx.save();
  ctx.globalAlpha=shadow.alpha;
  const base=ctx.getTransform();
  for(const {art,x,y,scale} of sprites){
    const dark=silhouette(art.image as CanvasImageSource&{width:number;height:number});
    if(!dark)continue;
    const {left,top,right,bottom}=art.bounds;
    // Where the sprite meets the ground, in its own pixels.
    const anchor=(art as {anchor?:Point}).anchor??{x:(left+right)/2,y:bottom};
    ctx.setTransform(base);
    // x' = gx + u - lean*v, y' = gy + drop*v, with v measured from the ground.
    ctx.transform(1,0,-shadow.lean,shadow.drop,
      Math.round(x+anchor.x*scale),Math.round(y+anchor.y*scale));
    ctx.drawImage(dark,left,top,right-left,bottom-top,
      (left-anchor.x)*scale,(top-anchor.y)*scale,(right-left)*scale,(bottom-top)*scale);
  }
  ctx.setTransform(base);
  ctx.fillStyle='#0b1622';
  // People are small: a short sheared bar is enough.
  for(const p of people){
    const height=7,x=Math.round(p.x),y=Math.round(p.y);
    ctx.beginPath();
    ctx.moveTo(x-1.5,y);ctx.lineTo(x+1.5,y);
    ctx.lineTo(x+1.5+shadow.lean*height,y-shadow.drop*height);
    ctx.lineTo(x-1.5+shadow.lean*height,y-shadow.drop*height);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

let tintScratch:Canvas|undefined;
/** Lay the time of day's color over everything already drawn. The tint is
 * mixed on a copy and then trimmed to what was drawn, so clear canvas beyond
 * the world's rim stays clear instead of taking on a tinted rectangle. */
export function paintLightingTint(ctx:CanvasRenderingContext2D,light:SceneLight):void{
  if(!light.tint)return;
  const {width,height}=ctx.canvas;
  if(!tintScratch||tintScratch.width!==width||tintScratch.height!==height)tintScratch=makeCanvas(width,height);
  const mix=tintScratch.getContext('2d') as CanvasRenderingContext2D|null;
  if(!mix)return;
  mix.globalCompositeOperation='copy';
  mix.drawImage(ctx.canvas,0,0);
  for(const {color,mode} of light.tint){
    mix.globalCompositeOperation=mode;
    mix.fillStyle=color;
    mix.fillRect(0,0,width,height);
  }
  mix.globalCompositeOperation='destination-in';
  mix.drawImage(ctx.canvas,0,0);
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.globalCompositeOperation='copy';
  ctx.drawImage(tintScratch,0,0);
  ctx.restore();
}

let glowSprite:Canvas|undefined;
function glow(){
  if(glowSprite)return glowSprite;
  const size=64,canvas=makeCanvas(size,size);
  const ctx=canvas.getContext('2d') as CanvasRenderingContext2D|null;
  if(!ctx)return;
  const gradient=ctx.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
  gradient.addColorStop(0,'rgba(255,196,110,.9)');
  gradient.addColorStop(.35,'rgba(255,160,80,.38)');
  gradient.addColorStop(1,'rgba(255,140,60,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,size,size);
  glowSprite=canvas;
  return canvas;
}
/** Warm light pooling around lit buildings after dark. */
export function paintNightGlows(ctx:CanvasRenderingContext2D,sprites:readonly PlacedArt[],
  light:SceneLight):void{
  const sprite=light.glow>0?glow():undefined;
  if(!sprite||!sprites.length)return;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=.55*light.glow;
  for(const {art,x,y,scale} of sprites){
    const width=(art.bounds.right-art.bounds.left)*scale;
    const height=(art.bounds.bottom-art.bounds.top)*scale;
    const anchor=(art as {anchor?:Point}).anchor;
    const gx=anchor?x+anchor.x*scale:x+(art.bounds.left+art.bounds.right)/2*scale;
    const gy=anchor?y+anchor.y*scale:y+art.bounds.bottom*scale;
    const radius=Math.max(6,Math.min(60,width*.95));
    ctx.drawImage(sprite,gx-radius,gy-height*.25-radius*.7,radius*2,radius*1.4);
  }
  ctx.restore();
}
