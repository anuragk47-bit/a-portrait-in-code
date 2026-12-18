"use strict";
const canvas=document.getElementById("art"),ctx=canvas.getContext("2d",{alpha:false}),
  frame=document.getElementById("frame"),detail=document.getElementById("detail"),
  replay=document.getElementById("replay"),motion=matchMedia("(prefers-reduced-motion: reduce)");
if(typeof PORTRAIT==="undefined"||!ctx)document.getElementById("err").hidden=false;
else {
  const {w,h,data}=PORTRAIT, grid=atob(data), cw=8,ch=13;
  const ramp=" .,:;irsXA253hMHGS#9B&@", noise=".:+*<>/01[]#@", dots=[];
  const width=canvas.width,height=canvas.height;
  const randomAt=i=>((Math.imul(i^0x72bcaf,0x45d9f3b)^(i<<11))>>>0)/4294967296;
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
  const glyphs=[...new Set(ramp+noise)].join(""), spriteW=10, spriteH=15;
  // Glyph atlas: the moving marks are real text, not pieces of the original photo.
  const atlas=document.createElement("canvas");
  atlas.width=glyphs.length*spriteW;atlas.height=32*spriteH;
  const glyphPen=atlas.getContext("2d");
  const base=document.createElement("canvas");
  base.width=canvas.width;base.height=canvas.height;
  const ink=base.getContext("2d");
  const font='13px ui-monospace, "DejaVu Sans Mono", Consolas, monospace';
  for(const pen of [ctx,ink,glyphPen]){pen.font=font;pen.textBaseline="top";}
  for(let row=1;row<32;row++){
    const v=Math.round(row*255/31);
    glyphPen.fillStyle='rgb('+v+' '+v+' '+v+')';
    for(let j=0;j<glyphs.length;j++)glyphPen.fillText(glyphs[j],j*spriteW,row*spriteH);
  }
  function glyph(char,x,y,tone){
    const row=clamp(Math.round(tone*31/255),0,31);
    if(row)ctx.drawImage(atlas,glyphs.indexOf(char)*spriteW,row*spriteH,spriteW,spriteH,
      Math.round(x),Math.round(y),spriteW,spriteH);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,v=grid.charCodeAt(i),n=Math.floor(v*(ramp.length-1)/255);
    if(!n)continue;
    const r=randomAt(i),r2=randomAt(i+33001),r3=randomAt(i+53003);
    const px=x*cw+.1,py=y*ch+.45;
    const fromX=px+(r-.5)*(260+500*r2),fromY=py+126+480*r3;
    const at=580+1050*y/h+340*Math.abs(x/w-.50)+400*r2+(255-v)*1.5;
    const shade=Math.min(255,Math.round((80+175*v/255)/8)*8);
    dots.push([px,py,ramp[n],at,shade,fromX,fromY,r,r3]);
    ink.fillStyle='rgb('+shade+' '+shade+' '+shade+')';
    ink.fillText(ramp[n],px,py);
  }
  const dust=Array.from({length:104},(_,i)=>[randomAt(i+85001)*width,randomAt(i+95201)*height,
    randomAt(i+87421),randomAt(i+98521)]);
  // A little depth and a repeating raking light keep the assembled portrait alive.
  const glints=dots.filter(d=>d[4]>147&&d[7]>.62);
  const orbiters=Array.from({length:36},(_,i)=>{
    const k=i+124001;
    return [randomAt(k),randomAt(k+3301),randomAt(k+7011),randomAt(k+8081)];
  });
  let flowStarted=performance.now(), aimX=0, aimY=0;
  const total=4350;
  const driftAt=(y,phase,lean)=>Math.round(
    (11*Math.sin(phase*.65)+lean)*(1-(y/height)*.7)+
    3*Math.sin(phase*1.22+y/height*4.7));
  function livingPortrait(phase,lightMs){
    const lean=aimX*58;
    const lift=5*Math.sin(phase*.82)+aimY*23;
    const scale=1+.010*Math.sin(phase*.63);
    const offset=(1-scale)*width*.5;
    for(let y=0;y<height;y+=ch){
      const s=Math.min(ch,height-y),py=Math.round(y+lift);
      ctx.drawImage(base,0,y,width,s,offset+driftAt(y,phase,lean),py,width*scale,s);
    }
    ctx.globalCompositeOperation="screen";
    const scan=-.35+((lightMs%8300)/8300)*1.85;
    for(const [x,y,char,at,tone,,,r,q] of glints){
      const dist=Math.abs(y/height+.35*x/width-scan);
      const glitter=dist<.105?(1-dist/.105)**2:0;
      const turn=.5+.5*Math.sin(phase*2.35+r*29+q*12);
      const strength=120*glitter+32*turn**7;
      if(strength>10)glyph(char,x*scale+offset+driftAt(y,phase,lean),y+lift,strength*(tone/255));
    }
    particles(lightMs,.82);
    for(const [r,q,z,k] of orbiters){
      const a=r*Math.PI*2+phase*(.17+q*.16);
      const x=width*(.50+(.35+.11*k)*Math.cos(a))+aimX*38*z;
      const y=height*(.52+.29*Math.sin(a)+.14*(z-.5))+.14*(x-width*.5);
      const twinkle=(.5+.5*Math.sin(phase*2.6+k*31))**3;
      glyph(noise[Math.floor(k*9)],x,y,(18+88*twinkle)*(q*.64+.36));
    }
    ctx.globalCompositeOperation="source-over";
  }
  function burst(now){
    if(!ring)return;
    const age=clamp((now-ring.start)/960);
    if(age>=1)return;
    ctx.globalCompositeOperation="screen";
    const flight=1-(1-age)**2;
    for(let i=0;i<42;i++){
      const a=(i/42)*Math.PI*2+randomAt(i+34291)*.26;
      const kick=48+315*randomAt(i+19171);
      glyph(noise[i%noise.length],ring.x+Math.cos(a)*kick*flight,
        ring.y+Math.sin(a)*kick*flight+86*age*age,170*(1-age)**1.42);
    }
    ctx.globalCompositeOperation="source-over";
  }
  let zoom=false,start=-Infinity,job=0,last=-Infinity,active=null,ring=null,touchId=null,paused=false;
  const maxX=width,maxY=height,pause=document.getElementById("pause");
  const shade=v=>{const c=clamp(Math.round(v/8)*8,0,255);return 'rgb('+c+' '+c+' '+c+')';};
  function background(){
    ctx.fillStyle="#050505";ctx.fillRect(0,0,width,height);
  }
  function particles(ms,intensity){
    for(const [x,y,r,q] of dust){
      const px=x+12*Math.sin(ms*.0009+q*18);
      const py=((y-ms*(.015+r*.040))%height+height)%height;
      const br=(14+37*r)*intensity*(.64+.36*Math.sin(ms*.002+q*26));
      glyph(noise[Math.floor(q*5)],px,py,br);
    }
  }
  function assemble(ms){
    background();
    particles(ms,.25+ease(0,520,ms)*(1-.4*ease(2100,3500,ms)));
    for(const [x,y,char,at,tone,sx,sy,r,q] of dots){
      const p=clamp((ms-at)/(830+q*420));
      if(!p)continue;
      const lock=1-(1-p)**3;
      const bend=Math.sin(Math.PI*p)*(1-p);
      const dx=(sx-x)*(1-lock)+Math.sin(q*13+p*9)*76*bend;
      const dy=(sy-y)*(1-lock)-Math.sin(r*14-p*6)*36*bend;
      const bloom=ease(.02,.32,p);
      const edge=1+(.63*Math.exp(-((p-.56)**2)/.015))*ease(.10,.33,p);
      const scrambled=p<.76 && r>.24;
      if(p>.12&&p<.56&&r>.76)
        glyph(noise[Math.floor(q*noise.length)],x+dx*.93,y+dy+18+q*23,tone*bloom*.24);
      glyph(scrambled?noise[(Math.floor(ms/82+r*noise.length))%noise.length]:char,x+dx,y+dy,tone*bloom*edge);
    }
    // A wide, soft scan catches the settled characters without lighting the black field.
    const scan=ease(510,3450,ms)*1.45*height-height*.17;
    const envelope=ease(570,950,ms)*(1-ease(3100,3650,ms));
    if(envelope>.02){
      ctx.globalCompositeOperation="source-atop";
      for(const [x,y,char,at,tone] of dots){
        const q=1-Math.abs(y-scan)/80;
        if(q>0&&ms-at>620)glyph(char,x,y,Math.min(255,tone*(1+q*q*.4*envelope)));
      }
      ctx.globalCompositeOperation="source-over";
    }
  }
  function drawFrame(now){
    job=0;
    const ms=now-start;
    const revealing=!motion.matches&&!paused&&ms<total;
    const ambient=!motion.matches&&!paused;
    if(now-last<(revealing?31:ambient?46:0)&&!active){if(ambient)queue();return;}
    last=now;
    if(revealing){
      assemble(ms);
      queue();return;
    }
    background();
    const lightMs=Math.max(0,now-flowStarted);
    const phase=lightMs*.001;
    const ax=active?(active.x-width*.5)/width:0,ay=active?(active.y-height*.5)/height:0;
    if(ambient){
      aimX+=(ax-aimX)*.16; aimY+=(ay-aimY)*.16;
      livingPortrait(phase,lightMs);
      burst(now);
    }else{
      aimX=aimY=0;
      ctx.drawImage(base,0,0);
    }
    const dx=ambient?driftAt(height*.5,phase,aimX*58):0;
    const dy=ambient?5*Math.sin(phase*.82)+aimY*23:0;
    const rs=ring?clamp((now-ring.start)/960,0,1):1;
    if(rs>=1)ring=null;
    if(active||ring){
      ctx.globalCompositeOperation="screen";
      let color="";
      for(const [x,y,char,_at,tone] of dots){
        let glow=0;
        if(active){
          const dx=x-active.x,dy=y-active.y;
          if(Math.abs(dx)<189&&Math.abs(dy)<189){
            const tail=Math.max(0,1-(dx*dx+dy*dy)/35721);
            glow=112*tail*tail;
          }
        }
        if(ring&&!motion.matches){
          const radius=16+rs*560;
          const off=Math.abs(Math.hypot(x-ring.x,y-ring.y)-radius);
          glow+=140*Math.max(0,1-off/51)*(1-rs);
        }
        if(glow<7)continue;
        const value=shade(glow*(.44+.56*tone/255));
        if(value!==color){ctx.fillStyle=value;color=value;}
        ctx.fillText(char,x+dx,y+dy);
      }
      ctx.globalCompositeOperation="source-over";
    }
    if(ring||ambient)queue();
  }
  function queue(){if(!job)job=requestAnimationFrame(drawFrame);}
  function setZoom(value){
    zoom=value;frame.classList.toggle("detail",zoom);
    detail.setAttribute("aria-pressed",String(zoom));
    detail.querySelector("span").textContent=zoom?"Full portrait":"Look closer";
    active=null;ring=null;queue();
  }
  function reveal(){
    active=null;ring=null;start=motion.matches||paused?-Infinity:performance.now();last=-Infinity;
    flowStarted=performance.now()+total;aimX=aimY=0;
    background();
    queue();
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return {x:clamp((e.clientX-r.left)*maxX/r.width,0,maxX),y:clamp((e.clientY-r.top)*maxY/r.height,0,maxY)};
  }
  function flash(p){
    const now=performance.now();
    if(now-start<total){start=-Infinity;flowStarted=now;}
    if(!motion.matches&&!paused)ring={...p,start:now};
    queue();
  }
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0)return;
    const p=point(e);active=p;flash(p);
    if(e.pointerType!=="mouse"){touchId=e.pointerId;canvas.setPointerCapture(e.pointerId);}
  });
  canvas.addEventListener("pointermove",e=>{
    if(e.pointerType==="mouse"||e.pointerId===touchId){active=point(e);queue();}
  });
  function release(e){if(e.pointerId===touchId){touchId=null;active=null;queue();}}
  for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,release);
  canvas.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){active=null;queue();}});
  canvas.addEventListener("blur",()=>{active=null;queue();});
  canvas.addEventListener("keydown",e=>{
    const offsets={ArrowLeft:[-40,0],ArrowRight:[40,0],ArrowUp:[0,-40],ArrowDown:[0,40]};
    const allowed=Object.hasOwn(offsets,e.key)||[" ","Enter","Escape"].includes(e.key);
    if(!allowed)return;
    e.preventDefault();
    if(e.key==="Escape"){active=null;ring=null;queue();return;}
    const p=active??{x:maxX*.54,y:maxY*.37};
    if(Object.hasOwn(offsets,e.key)){
      const [dx,dy]=offsets[e.key];
      active={x:clamp(p.x+dx,0,maxX),y:clamp(p.y+dy,0,maxY)};
      if(performance.now()-start<total){start=-Infinity;flowStarted=performance.now();}
      queue();
    }else{active=p;flash(p);}
  });
  function setPaused(value){
    paused=value;
    pause.querySelector("span").textContent=paused?"Resume motion":"Pause motion";
    pause.setAttribute("aria-pressed",String(paused));
    if(paused){start=-Infinity;ring=null;}
    else{flowStarted=Math.min(flowStarted,performance.now());}
    queue();
  }
  pause.onclick=()=>setPaused(!paused);
  pause.hidden=motion.matches;
  replay.onclick=()=>{setPaused(false);setZoom(false);reveal();};
  detail.onclick=()=>setZoom(!zoom);
  motion.addEventListener("change",()=>{pause.hidden=motion.matches;start=-Infinity;ring=null;flowStarted=performance.now();queue();});
  reveal();
}
