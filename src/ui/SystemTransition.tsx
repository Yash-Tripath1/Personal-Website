import { useEffect, useRef } from "react";

// A lightweight screen-space star passage, independent of the WebGL scene.
// The system changes behind its opaque midpoint, without resetting the canvas.
export function SystemTransition({ start, duration }: { start: number; duration: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio, 1.5);
    el.width = w*dpr; el.height = h*dpr;
    ctx.scale(dpr,dpr);
    const stars = Array.from({length:w<768 ? 110 : 220},(_,i)=>({
      angle:((Math.sin(i*127.1)*43758.5453)%1)*Math.PI*2, seed:((i*73)%223)/223, speed:0.7+(i%7)*0.09,
    }));
    let raf=0;
    const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
    const draw=(now:number)=>{
      const p=Math.min(1,(now-start)/duration);
      el.style.opacity=String(smooth(0,.25,p)*(1-smooth(.75,1,p)));
      ctx.fillStyle="#0b091b"; ctx.fillRect(0,0,w,h);
      const scale=Math.max(w,h)*.7;
      if(!reduced){
        ctx.save();ctx.translate(w/2,h/2);ctx.rotate(p*.8);
        for(let i=0;i<3;i++){
          const angle=i*2.094+p;
          const x=Math.cos(angle)*scale*.22,y=Math.sin(angle)*scale*.22;
          const g=ctx.createRadialGradient(x,y,0,x,y,scale*.65);
          g.addColorStop(0,["#73549670","#417b8560","#97647d50"][i]);g.addColorStop(1,"#0b091b00");
          ctx.fillStyle=g;ctx.fillRect(-w,-h,w*2,h*2);
        }
        ctx.restore();
        for(const s of stars){
          const depth=(s.seed+p*s.speed)%1;
          const r=12+depth*depth*scale;
          const length=2+Math.pow(depth,3)*scale*.15;
          const angle=s.angle+p*.06;
          const x=Math.cos(angle),y=Math.sin(angle);
          ctx.strokeStyle=`rgba(${s.seed>.5?'205,190,255':'182,235,233'},${depth*.8})`;
          ctx.lineWidth=.5+depth;
          ctx.beginPath();ctx.moveTo(w/2+x*r,h/2+y*r);ctx.lineTo(w/2+x*(r+length),h/2+y*(r+length));ctx.stroke();
        }
        const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,scale*.22);
        g.addColorStop(0,"#e8deff80");g.addColorStop(.16,"#b3a5e530");g.addColorStop(1,"#b3a5e500");
        ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      }
      if(p<1)raf=requestAnimationFrame(draw);
    };
    raf=requestAnimationFrame(draw);
    return()=>cancelAnimationFrame(raf);
  },[start,duration]);
  return <canvas ref={canvas} className="system-passage" aria-hidden="true" />;
}
