import { useLayoutEffect, useState, useMemo, useRef } from 'react';
import { layoutGraph } from '../lib/graph';
import type { CatalogAchievement } from '../hooks/useAppData';
export function AchievementGraph({ items, title, selected, completed, onSelect }: { items: CatalogAchievement[]; title: string; selected: string | null; completed: Record<string, boolean>; onSelect: (id: string | null) => void }) {
  const graph = useMemo(()=>layoutGraph(items),[items]);
  const viewport=useRef<HTMLDivElement>(null), drag=useRef<{x:number;y:number;left:number;top:number;move:boolean}|null>(null);
  const lookup=new Map(items.map(a=>[a.id,a]));
  const [size,setSize]=useState({width:0,height:0});
  const [zoom,setZoom]=useState(0);
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!el)return;
    const measure=()=>setSize({width:el.clientWidth,height:el.clientHeight});
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  const fit=Math.min(1,size.width/graph.width,size.height/graph.height);
  const scale=zoom ? Math.max(fit,zoom) : fit;
  return <><div className="graph-viewport" ref={viewport} onPointerDown={e=>{if(e.pointerType==='touch')return;drag.current={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop,move:false};}} onPointerMove={e=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>5)d.move=true;if(d.move){e.currentTarget.scrollLeft=d.left-dx;e.currentTarget.scrollTop=d.top-dy;}}} onPointerUp={()=>{setTimeout(()=>{drag.current=null;},0);}} onPointerLeave={()=>{drag.current=null;}}>
    <div className="graph-scroll-area"><div className="graph-scaled" style={{width:Math.ceil(graph.width*scale),height:Math.ceil(graph.height*scale)}}>
    <div className="graph-plane" style={{width:graph.width,height:graph.height,transform:`scale(${scale})`}}>
      <svg width={graph.width} height={graph.height} aria-hidden="true">{graph.edges.map(e=>{const a=graph.nodes.find(n=>n.id===e.from)!,b=graph.nodes.find(n=>n.id===e.to)!;return <path key={e.to} d={`M${a.x+83},${a.y+26} H${a.x+125} V${b.y+26} H${b.x+35}`} fill="none" stroke="currentColor" strokeWidth="3"/>;})}</svg>
      {graph.nodes.map(n=>{const a=lookup.get(n.id),isRoot=n.id==='__root__';return <button key={n.id} className={'graph-node '+(isRoot?'root-node ':'')+(completed[n.id]?'done ':'')+(selected===n.id?'active':'')} style={{left:n.x,top:n.y}} aria-label={isRoot?title:(a?.title||'')+(completed[n.id]?', выполнено':'')} aria-pressed={selected===n.id} onClick={()=>{if(!drag.current?.move)onSelect(isRoot?null:n.id);}}><span className="node-icon">{isRoot?'◆':a?.icon_url?<img src={a.icon_url} alt="" loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden';}}/>:String(a?.order??1).padStart(2,'0')}</span><span className="node-title">{isRoot?title:a?.title}</span></button>})}
    </div>
    </div></div>
  </div><div className="graph-scale-controls"><button disabled={!zoom} onClick={()=>setZoom(0)}>Вся ветка</button><button aria-label="Приблизить карту" disabled={scale>=2} onClick={()=>setZoom(Math.min(2,Math.max(0.5,scale*1.6)))}>＋</button></div></>;
}
