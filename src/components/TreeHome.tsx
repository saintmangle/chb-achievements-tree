import { useEffect, useRef } from 'react';
import { TreeViewport } from './TreeViewport';
import type { CatalogBranch } from '../hooks/useAppData';
export const treeAreas = [
  [31,22,35,20],[14,28,22,10],[14,38,20,10],[18,47,20,10],[17,56,23,10],[17,64,20,9],[20,74,23,11],
  [74,12,39,17],[85,22,23,10],[84,33,23,10],[84,43,28,11],[85,53,23,9],[81,62,27,9],[79,73,34,13],[50,91,65,13],
];
export function TreeHome({ branches, selected, ratios, onSelect, onOpen }: { branches: CatalogBranch[]; selected: number | null; ratios: Record<number, number>; onSelect: (id: number | null) => void; onOpen: (id: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const original = useRef<ImageData | null>(null);
  const regions = useRef<Int8Array | null>(null);
  // Find whole painted foliage islands once, so two neighboring clouds never
  // inherit each other's progress along an artificial rectangular boundary.
  function segment(source: ImageData) {
    const {width,height,data}=source, labels=new Int8Array(width*height).fill(-1), seen=new Uint8Array(width*height);
    const green=(p:number)=>data[p*4+3]>10&&data[p*4+1]>data[p*4]*1.35&&data[p*4+1]>data[p*4+2]*1.1;
    for(let start=0;start<seen.length;start++) {
      if(seen[start]||!green(start))continue;
      const pixels=[start];seen[start]=1;let sx=0,sy=0;
      for(let k=0;k<pixels.length;k++) {const p=pixels[k],x=p%width,y=Math.floor(p/width);sx+=x;sy+=y;
        for(const n of [x>0?p-1:-1,x<width-1?p+1:-1,y>0?p-width:-1,y<height-1?p+width:-1])if(n>=0&&!seen[n]&&green(n)){seen[n]=1;pixels.push(n);}
      }
      const px=sx/pixels.length/width*100,py=sy/pixels.length/height*100;
      let nearest=0,dist=Infinity;
      for(let j=0;j<14;j++){const a=treeAreas[j],d=((px-a[0])/(a[2]/2))**2+((py-a[1])/(a[3]/2))**2;if(d<dist){dist=d;nearest=j;}}
      for(const p of pixels)labels[p]=nearest;
    }
    regions.current=labels;
  }
  const latest = useRef(ratios); latest.current = ratios;
  const selectedCloud = useRef(selected); selectedCloud.current = selected;
  function paint() {
    const ctx = canvas.current?.getContext('2d'), source = original.current; if (!ctx || !source) return;
    const out = new ImageData(new Uint8ClampedArray(source.data), source.width, source.height);
    const labels = regions.current;
    if (!labels) return;
    const palette = treeAreas.slice(0, 14).map((_, index) => {
      const progress = Math.sqrt(Math.min(1, Math.max(0, latest.current[index + 1] ?? 0)));
      const selected = selectedCloud.current === index + 1;
      const end = selected ? [64, 190, 96] : [32, 152, 64];
      const start = selected ? [223, 247, 235] : [255, 255, 255];
      return end.map((channel, k) => start[k] + (channel - start[k]) * progress);
    });
    for (let pixel = 0; pixel < labels.length; pixel++) {
      const i = pixel * 4;
      if (!source.data[i + 3]) continue;
      const branch = labels[pixel];
      if (branch >= 0) {
        // Original leaf fill is RGB(36,107,65). Preserve its ink contours.
        const shade = Math.min(1, source.data[i + 1] / 107);
        for (let k = 0; k < 3; k++) out.data[i + k] = palette[branch][k] * shade;
      } else {
        // Lift the brown wood to white, retaining the original black line work.
        const light = Math.min(255, source.data[i] * 255 / 85);
        out.data[i] = out.data[i + 1] = out.data[i + 2] = light;
      }
    }
    ctx.putImageData(out,0,0);
  }
  useEffect(()=>{const image=new Image();image.onload=()=>{const ctx=canvas.current?.getContext('2d');if(!ctx)return;ctx.drawImage(image,0,0,800,1000);original.current=ctx.getImageData(0,0,800,1000);segment(original.current);paint();};image.src=import.meta.env.BASE_URL+'art/tree.png';},[]);
  useEffect(()=>{paint();},[ratios,selected]);
  return <TreeViewport>
    <canvas style={{background: `url("${import.meta.env.BASE_URL}art/ground.png") center bottom / 100% auto no-repeat`}} ref={canvas} width={800} height={1000} role="img" aria-label="Твоё дерево достижений: листва окрашивается по мере выполнения" />
    <img src={import.meta.env.BASE_URL+'art/branch-labels.png'} alt="" draggable={false}
      style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',userSelect:'none'}} />
    {branches.filter(b=>b.id<=15&&b.active!==false).map(b=>{const p=treeAreas[b.id-1];if(!p)return null;return <button key={b.id} className={'tree-hit '+(selected===b.id?'selected':'')} style={{left:p[0]+'%',top:p[1]+'%',width:p[2]+'%',height:p[3]+'%'}} aria-label={b.title} aria-pressed={selected===b.id} onClick={()=>selected===b.id?onOpen(b.id):onSelect(b.id)}></button>})}
  </TreeViewport>;
}
