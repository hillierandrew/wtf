// @ts-nocheck
// schroom.exe ASCII art, copied from the uploaded HTML file (canvas engine, palette, animation and interactions unchanged).
// Only change: the 92x100 grid extends into spare width on wide screens / spare height on tall screens, keeping the
// file's cell shape, with the artwork centred horizontally and aligned to the bottom; ambient layers fill the extension.
'use strict';

/* ================================================================
   GRID
   ================================================================ */
const SW=92,SH=100;                    // the artwork's own grid (unchanged from the file)
let W=SW,H=SH,N=W*H,OX=0,OY=0;          // the drawn grid grows past it on wide/tall screens; the art sits centred (OX) and bottom-aligned (OY)
const ASP=2;           // a cell is twice as tall as it is wide
let CH=new Uint16Array(N);            // 0 = empty, 32 = opaque blank, else char code
let COL=new Uint16Array(N);           // index into PAL

/* palette: 60 hues x 4 saturations x 24 lightness steps, precomputed */
const HQ=60,SQ=4,LQ=24,SATS=[35,60,82,100];
const PAL=[];
for(let h=0;h<HQ;h++)for(let s=0;s<SQ;s++)for(let l=0;l<LQ;l++)
  PAL.push(`hsl(${h*6} ${SATS[s]}% ${(3+l*(94/(LQ-1))).toFixed(1)}%)`);
function colr(h,s,l){
  if(!(l>=0))l=0; if(!(h===h))h=0;
  h=((h%360)+360)%360;
  const hq=((h/6+.5)|0)%HQ, sq=s>=90?3:s>=70?2:s>=45?1:0;
  let lq=Math.round((l-3)/94*(LQ-1)); lq=lq<0?0:lq>LQ-1?LQ-1:lq;
  return (hq*SQ+sq)*LQ+lq;
}

/* ================================================================
   MATH / NOISE
   ================================================================ */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(x,y){
  let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263))|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return((h^(h>>>16))>>>0)/4294967296;
}
function vnoise(x,y){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
const fbm=(x,y)=>vnoise(x,y)*.55+vnoise(x*2.03+11.7,y*2.03+3.1)*.3+vnoise(x*4.1+7.3,y*4.1+19.9)*.15;

/* brightness ramp: dim -> hot */
const RC=[...(" .`'-,:;~=!+*ixoO0%#&8@")].map(c=>c.charCodeAt(0)), RN=RC.length;
const rch=l=>RC[clamp(Math.floor(l*RN),0,RN-1)];
const cc=s=>s.charCodeAt(0);
const MOSS=[...("\"'^,;:~vwWmM&%#@")].map(cc);

function putRaw(x,y,c,col){
  x=Math.round(x);y=Math.round(y);
  if(x<0||x>=W||y<0||y>=H)return;
  const i=y*W+x; CH[i]=c; COL[i]=col;
}
function put(x,y,c,col){putRaw(x+OX,y+OY,c,col)}   // scene coordinates -> drawn grid
function T(x,y,s,col,opaque){
  for(let i=0;i<s.length;i++){
    const c=s.charCodeAt(i);
    if(c===32){ if(opaque)put(x+i,y,32,0); continue; }
    put(x+i,y,c,typeof col==='function'?col(i,c):col);
  }
}

/* ================================================================
   POINTER
   ================================================================ */
const ptr={x:W/2,y:H/2,tx:W/2,ty:H/2,on:false,t:0};
const bursts=[];

/* ================================================================
   BACKGROUND: domain-warped tie-dye plasma, rendered as ASCII
   ================================================================ */
let BW=W>>1,BH=H>>1;
let bgV=new Float32Array(BW*BH),bgH=new Float32Array(BW*BH);
const CEN=[[46,140,.13,3,.5],[8,170,.17,-2,-.4],[88,50,.15,2,.6]];
function drawBG(t){
  for(let by=0;by<BH;by++)for(let bx=0;bx<BW;bx++){
    const X=bx*2+1-OX,Y=(by*2+1)*ASP-OY*ASP;
    const qx=fbm(X*.035+t*.04,Y*.035),qy=fbm(X*.035+5.2,Y*.035+1.3-t*.03);
    const wx=X+34*qx,wy=Y+34*qy;
    let v=0,hue=0;
    for(let k=0;k<3;k++){
      const c=CEN[k],dx=wx-c[0],dy=wy-c[1],d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
      v+=.5+.5*Math.sin(d*c[2]+a*c[3]-t*c[4]);
      if(k===0)hue=a*22+d*1.0+t*14+qx*90;
    }
    bgV[by*BW+bx]=v/3; bgH[by*BW+bx]=hue;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const bi=(y>>1)*BW+(x>>1);
    const v=bgV[bi]+(hash(x,y)-.5)*.14;
    const lv=clamp((v-.28)/.5,0,1);
    const idx=Math.min(6,Math.floor(lv*lv*8));
    if(idx<1)continue;
    const i=y*W+x;
    CH[i]=RC[idx]; COL[i]=colr(bgH[bi]+hash(y,x)*12,92,7+lv*20);
  }
}

/* stars, big stars, shooting star */
let STARS=Array.from({length:150},(_,i)=>({x:hash(i,9)*W,y:hash(i,8)*H*.8,z:.2+hash(i,7)*.8,p:hash(i,6)*6.28,h:hash(i,5)*360}));
let BIG=Array.from({length:13},(_,i)=>({x:4+hash(i,31)*(W-8),y:6+hash(i,32)*58,p:hash(i,33)*6.28,h:hash(i,34)*360}));
function drawStars(t,px){
  for(const s of STARS){
    const b=.5+.5*Math.sin(t*(1.5+s.z*3)+s.p);
    if(b<.3)continue;
    putRaw(s.x+px*s.z*3,s.y,s.z>.75?(b>.8?cc('*'):cc('+')):cc('.'),colr(s.h,40,45+b*45*s.z));
  }
  for(const s of BIG){
    const b=.5+.5*Math.sin(t*2.2+s.p); if(b<.35)continue;
    const l=40+b*50,c=colr(s.h,60,l),d=colr(s.h,60,l*.6),x=s.x+px*2;
    putRaw(x,s.y,cc('*'),c);
    putRaw(x-1,s.y,cc('-'),d);putRaw(x+1,s.y,cc('-'),d);putRaw(x,s.y-1,cc('|'),d);putRaw(x,s.y+1,cc('|'),d);
    if(b>.8){putRaw(x-2,s.y,cc('.'),d);putRaw(x+2,s.y,cc('.'),d)}
  }
  const k=Math.floor(t/7),lt=t-k*7;
  if(lt<1.1){
    const x0=W-(SW-70)+hash(k,3)*22,y0=2+hash(k,4)*12,sp=70;
    for(let j=0;j<16;j++){
      const d=Math.max(0,lt*sp-j*2);
      const x=x0-d,y=y0+d*.32;
      if(j===0&&lt*sp>0)putRaw(x,y,cc('@'),colr(190,30,95));
      else putRaw(x,y,j<4?cc('*'):j<9?cc('-'):cc('.'),colr(200-j*6,80,85-j*4));
    }
  }
}

/* ================================================================
   SPACE OBJECTS
   ================================================================ */
function planet(cx,cy,rr,t,hue,tl){
  const rx=rr*2.15,ry=rr*.34,ct=Math.cos(tl),st=Math.sin(tl);
  const hy=Math.ceil(rr/ASP+ry*1.4+rx*Math.abs(st)/ASP+2);
  for(let y=Math.floor(cy-hy);y<=Math.ceil(cy+hy);y++)for(let x=Math.floor(cx-rx-2);x<=Math.ceil(cx+rx+2);x++){
    const dx=x-cx,dyp=(y-cy)*ASP;
    const r2=(dx*dx+dyp*dyp)/(rr*rr);
    const u=dx*ct+dyp*st,v=-dx*st+dyp*ct;
    const e=(u/rx)*(u/rx)+(v/ry)*(v/ry);
    const ringIn=e<=1&&e>=.27;
    let ring=false;
    if(ringIn&&(v>0||r2>1)){
      const se=Math.sqrt(e),band=Math.sin(se*38)+.5*Math.sin(se*91+1);
      if(band>-.75){
        const lum=.3+.3*band+.12*(1-se);
        put(x,y,band>.55?cc('='):cc('-'),colr(hue+60+se*110+t*8,85,18+lum*60));
        ring=true;
      }
    }
    if(ring)continue;
    if(r2<=1){
      const nz=Math.sqrt(1-r2),nx=dx/rr,ny=-dyp/rr;
      const diff=Math.max(0,-nx*.55+ny*.45+nz*.7);
      const bs=dyp/rr*5+2.4*(fbm(dx*.07,dyp*.07+t*.02)-.5);
      let lum=.07+.8*diff+.25*Math.pow(1-nz,3);
      lum*=.8+.2*Math.sin(bs*1.3);
      put(x,y,rch(lum),colr(hue+80*Math.sin(bs*1.3)+nx*25,85,10+lum*66));
    }
  }
}
function moon(cx,cy,rr,t){
  const CR=[[-.3,.2,.28],[.35,-.25,.22],[.1,.5,.15],[-.5,-.4,.14],[.55,.3,.12]];
  for(let y=Math.floor(cy-rr/ASP)-1;y<=Math.ceil(cy+rr/ASP)+1;y++)for(let x=Math.floor(cx-rr)-1;x<=Math.ceil(cx+rr)+1;x++){
    const dx=x-cx,dyp=(y-cy)*ASP,r2=(dx*dx+dyp*dyp)/(rr*rr);
    if(r2>1)continue;
    const nz=Math.sqrt(1-r2),nx=dx/rr,ny=-dyp/rr;
    let lum=.1+.78*Math.max(0,-nx*.6+ny*.4+nz*.68)+.25*Math.pow(1-nz,3);
    for(const c of CR){
      const d=Math.hypot(nx-c[0],ny-c[1]);
      if(d<c[2])lum*=d>c[2]*.75?1.35:.62;
    }
    lum*=.85+.3*fbm(dx*.35,dyp*.2);
    put(x,y,rch(lum),colr(215+nx*15,25,12+lum*74));
  }
}
const UFO_L=[[-9,.0],[-6,.9],[-3,.3],[0,.6],[3,.1],[6,.8],[9,.2]];
function ufo(cx,cy,t,z){
  const bob=Math.sin(t*1.3)*1.2,x0=cx+Math.sin(t*.45)*3,y0=cy+bob;
  /* tractor beam */
  for(let s=3;s<=22;s++){
    const hw=3+s*.55,y=y0+s,f=1-s/24;
    for(let dx=-Math.ceil(hw);dx<=Math.ceil(hw);dx++){
      const e=Math.abs(dx)/hw; if(e>1)continue;
      const n=hash(dx+Math.floor(t*5),s);
      const lum=(.2+.5*f)*(1-e*.55)*(.55+.6*n);
      if(lum<.14)continue;
      put(x0+dx,y,n>.6?cc(':'):cc('.'),colr(110+s*4+t*30,90,10+lum*62*z));
    }
  }
  /* dome */
  for(let y=-4;y<=0;y++)for(let dx=-6;dx<=6;dx++){
    const nx=dx/6,ny=-y/4.0; if(nx*nx+ny*ny>1)continue;
    const nz=Math.sqrt(1-nx*nx-ny*ny),lum=.25+.5*nz+.3*Math.max(0,-nx*.5+ny*.6);
    put(x0+dx,y0+y,rch(lum*.85),colr(175,70,20+lum*55*z));
  }
  put(x0,y0-1,cc('@'),colr(110,90,50*z+10)); put(x0-1,y0-1,cc('('),colr(110,60,45*z+10)); put(x0+1,y0-1,cc(')'),colr(110,60,45*z+10));
  /* saucer disc */
  for(let y=0;y<=2;y++)for(let dx=-14;dx<=14;dx++){
    const nx=dx/14,ny=(y-1)/1.6; if(nx*nx+ny*ny>1)continue;
    const lum=.25+.55*(1-Math.abs(ny))*(1-nx*nx*.6)+.2*Math.max(0,-nx);
    put(x0+dx,y0+y,y===1?cc('='):rch(lum),colr(225,20,16+lum*62*z));
  }
  for(const [lx,ph] of UFO_L){
    const b=.5+.5*Math.sin(t*5+ph*7+lx);
    put(x0+lx*1.4,y0+1,cc('o'),colr(t*120+lx*35,100,25+b*60));
  }
}
function eye(cx,cy,rx,ry,t){
  /* look target */
  let tx,ty;
  if(ptr.on){tx=clamp((ptr.x-cx)/rx,-1,1);ty=clamp((ptr.y-cy)/ry,-1,1)}
  else{tx=Math.sin(t*.7)*.8;ty=Math.sin(t*.5+1)*.6}
  const ox=tx*rx*.34,oy=ty*ry*.42;
  const bt=t%5.3,open=bt<.24?Math.abs(bt-.12)/.12:1;
  const rye=Math.max(.3,ry*open);
  const icx=cx+ox,icy=cy+oy,irisR=ry*ASP*.62;
  if(open<.08){
    for(let dx=-rx;dx<=rx;dx++)put(cx+dx,cy,cc('='),colr(300,80,45-Math.abs(dx/rx)*18));
    return;
  }
  for(let y=Math.floor(cy-ry*1.3)-1;y<=Math.ceil(cy+ry*1.3)+1;y++)for(let x=Math.floor(cx-rx*1.3)-1;x<=Math.ceil(cx+rx*1.3)+1;x++){
    const dx=x-cx,dy=y-cy;
    const r2=(dx*dx)/(rx*rx)+(dy*dy)/(rye*rye);
    if(r2>1){ if(r2<=1.28)put(x,y,32,0); continue; }
    const rho=Math.sqrt(r2),nz=Math.sqrt(1-r2);
    const idx=x-icx,idy=(y-icy)*ASP,id=Math.hypot(idx,idy);
    if(rho>.9){put(x,y,rho>.96?cc('#'):cc('='),colr(310+dx*2,80,28+(1-rho)*300));continue}
    if(id<=irisR){
      const ia=Math.atan2(idy,idx),f=id/irisR;
      if(f<.38*(1+.12*Math.sin(t*2))){
        put(x,y,32,0);
        if(Math.abs(idx+irisR*.33)<.9&&Math.abs(idy+irisR*.4)<1.4)put(x,y,cc('@'),colr(190,20,96));
        continue;
      }
      const st=.5+.5*Math.sin(ia*22+vnoise(ia*3,f*5)*7);
      let lum=.3+.55*st*f+.12*nz; if(f>.86)lum*=.45;
      put(x,y,rch(lum),colr(110+f*200+t*25+st*40,100,24+lum*62));
      continue;
    }
    const ang=Math.atan2(dy*ASP*.5,dx);
    const vein=Math.pow(Math.abs(Math.sin(ang*13+4*vnoise(x*.2,y*.3))),40)*sstep(.35,.95,rho);
    if(vein>.4){put(x,y,hash(x,y)>.5?cc('~'):cc('-'),colr(355,85,34+vein*18));continue}
    const lum=.5+.38*nz;
    put(x,y,rch(lum*.85),colr(340,28,46+lum*50));
  }
  /* lashes */
  for(let k=0;k<22;k++){
    const th=-Math.PI*(.06+.88*k/21); /* top lid */
    const bx=cx+rx*Math.cos(th),by=cy+rye*Math.sin(th);
    for(let s=1;s<=3;s++){
      const lx=bx+Math.cos(th)*s*1.7,ly=by+Math.sin(th)*s*.85;
      const c=Math.abs(Math.cos(th))<.35?cc('|'):Math.cos(th)>0?cc('/'):cc('\\');
      put(lx,ly,c,colr(300+k*6,85,62-s*12));
    }
  }
  for(let k=0;k<12;k++){
    const th=Math.PI*(.12+.76*k/11),bx=cx+rx*Math.cos(th),by=cy+rye*Math.sin(th);
    put(bx+Math.cos(th)*1.5,by+Math.sin(th)*.8,Math.cos(th)>0?cc('\\'):cc('/'),colr(280+k*8,70,40));
  }
}

/* ---- bats ---- */
function inPoly(px,py,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],yi=P[i][1],xj=P[j][0],yj=P[j][1];if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))c=!c}return c}
function segD(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1;let u=((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1);u=clamp(u,0,1);return Math.hypot(px-x1-u*dx,py-y1-u*dy)}
function bat(cx,cy,sc,f,hue){
  const S=[1.2*sc,-1*sc],E=[8*sc,(-5*f-3)*sc],Tp=[17*sc,-9*f*sc];
  const P=[S,E,Tp,[13.5*sc,(-6.5*f+5)*sc],[9.5*sc,(-4*f+7.5)*sc],[5.5*sc,(-2*f+8)*sc],[1.2*sc,6*sc]];
  const rows=Math.ceil(12*sc/ASP)+2,cols=Math.ceil(19*sc)+1;
  for(let y=Math.floor(cy-rows);y<=Math.ceil(cy+rows);y++)for(let x=Math.floor(cx-cols);x<=Math.ceil(cx+cols);x++){
    const X=Math.abs(x-cx),Y=(y-cy)*ASP;
    const bodyD=Math.pow(X/(2.5*sc),2)+Math.pow((Y-1*sc)/(5*sc),2);
    if(bodyD<=1){
      put(x,y,bodyD>.7?cc('%'):cc('8'),colr(hue,45,20+(1-bodyD)*26));
      continue;
    }
    if(X<2.4*sc&&Y<-4.4*sc&&Y>-8.2*sc&&X>.2*sc){put(x,y,cc('^'),colr(hue,55,40));continue}
    if(inPoly(X,Y,P)){
      const d=Math.min(segD(X,Y,S[0],S[1],E[0],E[1]),segD(X,Y,E[0],E[1],Tp[0],Tp[1]));
      let edge=1e9;
      for(let i=0,j=P.length-1;i<P.length;j=i++)edge=Math.min(edge,segD(X,Y,P[j][0],P[j][1],P[i][0],P[i][1]));
      if(d<1.1)put(x,y,cc('/'),colr(hue+20,60,62));
      else if(edge<1.3)put(x,y,cc('+'),colr(hue+60,90,55));
      else put(x,y,hash(x,y)>.5?cc('#'):cc('%'),colr(hue,50,17+(edge/8)*10));
    }
  }
  const ex=1.0*sc;
  put(cx-ex,cy-.5,cc('o'),colr(0,100,60));put(cx+ex,cy-.5,cc('o'),colr(0,100,60));
}

/* ================================================================
   JELLYFISH
   ================================================================ */
const JELLY=[
  {cx:46,cy:24,Rx:20,Hr:9.5,L:19,z:1.0,hue:305,ph:0.0,seed:3},
  {cx:12,cy:31,Rx:9.5,Hr:4.5,L:12,z:.82,hue:185,ph:1.7,seed:5},
  {cx:79,cy:21,Rx:11.5,Hr:5.5,L:14,z:.88,hue:50,ph:3.1,seed:7},
  {cx:68,cy:41,Rx:6,Hr:3,L:9,z:.62,hue:335,ph:4.2,seed:9},
  {cx:25,cy:13,Rx:6.5,Hr:3,L:9,z:.55,hue:205,ph:2.3,seed:11},
  {cx:3,cy:12,Rx:5,Hr:2.5,L:8,z:.45,hue:135,ph:5.5,seed:13},
  {cx:88,cy:42,Rx:5.5,Hr:2.8,L:8,z:.5,hue:265,ph:.9,seed:15},
  {cx:37,cy:44,Rx:5,Hr:2.4,L:7,z:.42,hue:15,ph:3.7,seed:17},
].sort((a,b)=>a.z-b.z);

function jelly(J,t){
  const z=J.z,thrust=Math.sin(t*1.9+J.ph);
  let pullX=0,pullY=0;
  if(ptr.on){pullX=clamp((ptr.x-J.cx)*.06,-5,5)*z;pullY=clamp((ptr.y-J.cy)*.03,-3,3)*z}
  const cx=J.cx+Math.sin(t*.3+J.ph)*3+pullX;
  const cy=J.cy-thrust*1.3+Math.sin(t*.21+J.ph*2)*2+pullY;
  const Rx=J.Rx*(1+.07*thrust),Hr=J.Hr*(1-.1*thrust);
  const dim=.35+.65*z;

  /* trailing filaments with light pulses */
  const n=Math.max(5,Math.round(Rx*.85));
  for(let i=0;i<n;i++){
    const u=(i+.5)/n*2-1,xb=cx+u*Rx*.9,yb=cy+1.6*u*u+1;
    const len=Math.round(J.L*(.55+.6*hash(i,J.seed)));
    let px=xb;
    for(let s=1;s<=len;s++){
      const amp=Math.min(3.2,.12*s+.3);
      const x=xb+u*s*.06+Math.sin(t*2.2-s*.3+i*.8+J.ph)*amp;
      const dx=x-px;px=x;
      const f=1-s/len;
      const p=(((s-t*9-i*3.7)%16)+16)%16,pulse=p<2.5?1-p/2.5:0;
      const lum=(.2+.5*f)*dim+pulse*.65;
      const c=pulse>.85?cc('*'):pulse>.5?cc('o'):dx>.45?cc('\\'):dx<-.45?cc('/'):(s&1?cc('|'):cc(':'));
      put(x,yb+s,c,colr(J.hue+s*4+u*30+t*12,95,14+lum*66));
    }
  }

  /* bell */
  for(let y=Math.floor(cy-Hr)-2;y<=Math.ceil(cy+3);y++)for(let x=Math.floor(cx-Rx)-1;x<=Math.ceil(cx+Rx)+1;x++){
    const nx=(x-cx)/Rx; if(nx<-1||nx>1)continue;
    const yBot=cy+1.7*nx*nx+Math.sin(nx*Rx*.7+t*3+J.ph)*.45;
    const ny=(yBot-y)/Hr; if(ny<0)continue;
    const r2=nx*nx+ny*ny; if(r2>1)continue;
    const rho=Math.sqrt(r2),nz=Math.sqrt(1-r2),ang=Math.atan2(ny,nx);
    const diff=Math.max(0,-nx*.45+ny*.55+nz*.7);
    let lum=.05+.1*diff+.78*Math.pow(rho,5);
    const canal=Math.pow(Math.abs(Math.cos(ang*8+J.ph)),26)*(.2+.8*sstep(.12,.9,rho));
    lum+=.34*canal;
    if(ny>.2)lum+=.5*Math.exp(-Math.pow((rho-.42)/.08,2))*(.55+.45*Math.sin(ang*4+t));
    lum+=.1*vnoise(x*.35+t*.6,y*.5-t*.4)*(1-rho*.5);
    lum+=.55*Math.pow(Math.max(0,nx*-.4+ny*.6+nz*.7),30);
    if(ny<.12)lum+=.6*(1-ny/.12);
    lum=clamp(lum*Math.pow(z,.7),0,1.1);
    const hh=J.hue+22*rho+canal*28+Math.sin(t*.5+J.ph)*14;
    if(lum<.2&&rho<.9){
      if(hash(x,y+Math.floor(t*2))<.3)put(x,y,cc('.'),colr(hh,80,10+lum*70));
      continue;
    }
    put(x,y,rch(clamp(lum,0,1)),colr(hh,95,14+lum*70));
  }

  /* oral arms */
  for(let k=0;k<3;k++){
    const armLen=Math.round(J.L*.75);
    for(let s=0;s<armLen;s++){
      const xc=cx+(k-1)*Rx*.28+Math.sin(t*1.6-s*.25+k*1.3+J.ph)*(1+s*.1);
      const f=1-s/armLen,rib=.7+.3*Math.sin(s*1.4-t*3+k);
      for(let dx=-1;dx<=1;dx++){
        const lum=(.15+.5*f)*(dx?.55:1)*rib*dim;
        if(lum<.12)continue;
        put(xc+dx,cy+1+s,rch(lum),colr(J.hue+28+s*3+k*10+t*10,95,12+lum*74));
      }
    }
  }
}

/* ================================================================
   MUSHROOMS
   ================================================================ */
function mkSpots(seed,n){
  const a=[];
  for(let i=0;i<n;i++)a.push({u:(hash(i,seed)-.5)*1.5,v:.15+hash(i,seed+1)*.65,r:.9+hash(i,seed+2)*1.7});
  return a;
}
const SHROOMS=[
  /* back row (dim, far) */
  {cx:34,base:91,Rx:7,Hc:6,Sh:15,Sw:1.8,hue:25,seed:21,z:.45},
  {cx:78,base:90,Rx:6.5,Hc:5.5,Sh:13,Sw:1.7,hue:200,seed:22,z:.42},
  {cx:12,base:89,Rx:5.5,Hc:5,Sh:12,Sw:1.6,hue:160,seed:23,z:.4},
  {cx:55,base:92,Rx:6,Hc:5,Sh:11,Sw:1.6,hue:290,seed:24,z:.4},
  /* main row */
  {cx:84,base:97,Rx:8.5,Hc:7,Sh:36,Sw:2.2,hue:265,seed:25,z:.8},
  {cx:68,base:97,Rx:14.5,Hc:12,Sh:26,Sw:3.8,hue:175,seed:26,z:.9},
  {cx:23,base:97,Rx:19,Hc:17,Sh:18,Sw:5.2,hue:320,seed:27,z:1},
  {cx:5,base:97,Rx:6,Hc:5,Sh:16,Sw:1.9,hue:55,seed:28,z:.85},
  {cx:45,base:98,Rx:8.5,Hc:6.5,Sh:10,Sw:2.5,hue:15,seed:29,z:.95},
].sort((a,b)=>a.z-b.z);
SHROOMS.forEach(m=>{m.spots=mkSpots(m.seed,Math.round(m.Rx*.55))});

function mush(M,t){
  const {cx,base,Rx,Hc,Sh,Sw,hue,seed,z}=M,brim=base-Sh,dim=.4+.6*z;
  /* stem */
  for(let y=Math.floor(brim)-1;y<=base+1;y++){
    const s=clamp((base-y)/Sh,0,1.05);
    let hw=Sw*(1+.65*Math.pow(Math.max(0,1-s*3.2),2)+.12*Math.sin(s*6+seed));
    const ring=Math.abs(s-.8)<.05; if(ring)hw*=1.3;
    for(let x=Math.floor(cx-hw)-1;x<=Math.ceil(cx+hw)+1;x++){
      const nx=(x-cx)/hw; if(Math.abs(nx)>1)continue;
      const nz=Math.sqrt(1-nx*nx),tex=hash(x*3+seed,y);
      let lum=(.2+.7*Math.max(0,-nx*.5+nz*.8))*(.85+.3*tex);
      let c=tex<.08?cc(':'):tex<.16?cc(';'):rch(lum*.72);
      let col=colr(hue+35+nx*10,38,(14+lum*62)*dim);
      if(ring){c=cc('~');col=colr(hue+10,60,(30+lum*50)*dim)}
      if(s<.14+.12*vnoise(x*.4,seed)){c=MOSS[Math.floor(hash(x,y)*MOSS.length)];col=colr(105+tex*40,75,(18+tex*30)*dim)}
      put(x,y,c,col);
    }
  }
  /* cap */
  const lip=Math.max(1.6,Hc*.14);
  for(let y=Math.floor(brim-Hc)-1;y<=Math.ceil(brim+lip)+1;y++)for(let x=Math.floor(cx-Rx)-1;x<=Math.ceil(cx+Rx)+1;x++){
    const nx=(x-cx)/Rx; if(nx<-1||nx>1)continue;
    const under=lip*Math.sqrt(1-nx*nx);
    if(y>brim+under)continue;
    const topY=brim-Hc*Math.sqrt(1-nx*nx);
    if(y<topY)continue;
    if(y>brim){
      const c=nx<-.35?cc('/'):nx>.35?cc('\\'):cc('|');
      const l=(.3+.4*hash(x,y))*(1-Math.abs(nx)*.3);
      put(x,y,(x&1)?c:cc('!'),colr(hue+25,55,(16+l*52)*dim));
      continue;
    }
    const ny=(brim-y)/Hc,r2=nx*nx+ny*ny,rho=Math.sqrt(r2),nz=Math.sqrt(Math.max(0,1-r2));
    const ang=Math.atan2(ny,nx);
    const diff=Math.max(0,-nx*.5+ny*.55+nz*.68);
    const spec=Math.pow(Math.max(0,nx*-.35+ny*.55+nz*.76),26);
    let lum=.16+.62*diff+.5*spec+.18*Math.pow(1-nz,2)+.08*Math.sin(t*2+seed+rho*5);
    if(ny<.06)lum+=.25;
    let c=rch(clamp(lum,0,1)),hh=hue+85*Math.sin(rho*7+seed-t*.6)+45*Math.sin(ang*3+seed*2),sat=90,l=(12+lum*72)*(.5+.5*z);
    for(const sp of M.spots){
      const d=Math.hypot((nx-sp.u)*Rx,(ny-sp.v)*Hc*ASP);
      if(d<sp.r){c=d<sp.r*.55?cc('@'):cc('O');hh=55;sat=45;l=(70+(1-d/sp.r)*24)*(.55+.45*z);break}
      if(d<sp.r*1.25){c=cc('o');l*=1.25}
    }
    if(ny>.55&&vnoise(x*.3+seed,y*.45)>.62){c=MOSS[Math.floor(hash(x,y)*MOSS.length)];hh=105+hash(y,x)*45;sat=75;l=(20+hash(x,y)*28)*dim}
    put(x,y,c,colr(hh,sat,l));
  }
}

/* ================================================================
   GROUND: moss, grass, particles
   ================================================================ */
function groundY(x,k){
  return H-(k===0?7:12)-2*Math.sin(x*.13+k)-1.2*Math.sin(x*.31+1+k)-fbm(x*.1+k*7,k)*2.5;
}
function moss(t,only){
  for(let k=1;k>=0;k--){
    if(k!==only)continue;
    for(let x=0;x<W;x++){
      const gy=groundY(x,k);
      for(let y=Math.floor(gy);y<H;y++){
        const d=y-gy,n=fbm(x*.5+k*9,y*.9);
        const c=MOSS[clamp(Math.floor(n*MOSS.length*1.3),0,MOSS.length-1)];
        const l=(k?10:20)+n*34+(d<1.6?(k?10:22):0);
        putRaw(x,y,c,colr(k?170+n*40:95+n*60+Math.sin(t*.5+x*.1)*10,k?55:78,l));
        if(!k&&d<2&&hash(x,y)>.987)putRaw(x,y,cc('o'),colr(310+t*30,100,66));
      }
    }
  }
}
function grass(t){
  for(let x=0;x<W;x++){
    if(hash(x,66)<.5)continue;
    const gy=groundY(x,0),h=2+hash(x,77)*5;
    for(let s=0;s<=h;s++){
      const f=s/h,sway=Math.sin(t*1.4+x*.5+hash(x,3)*3)*h*.14*f*f;
      const px=x+sway,dx=sway-Math.sin(t*1.4+x*.5+hash(x,3)*3)*h*.14*Math.pow((s-1)/h,2);
      const c=dx>.25?cc('/'):dx<-.25?cc('\\'):cc('|');
      putRaw(px,gy-s+1,c,colr(95+hash(x,5)*80+f*30,85,24+f*34));
    }
    if(hash(x,91)>.9)putRaw(x+Math.sin(t*1.4+x*.5)*h*.14,gy-h,cc('*'),colr(hash(x,92)*360+t*40,100,60+10*Math.sin(t*3+x)));
  }
}
let FF=Array.from({length:34},(_,i)=>({a:hash(i,1)*6.28,rx:6+hash(i,2)*30,ry:4+hash(i,3)*16,cx:hash(i,4)*W,cy:52+hash(i,5)*38,s:.2+hash(i,6)*.5,h:hash(i,7)*360}));
function fireflies(t){
  for(const f of FF){
    const x=f.cx+Math.sin(t*f.s+f.a)*f.rx,y=f.cy+Math.sin(t*f.s*1.3+f.a*2)*f.ry,b=.5+.5*Math.sin(t*2.4+f.a*5);
    if(b<.25)continue;
    putRaw(x,y,cc('*'),colr(f.h+t*30,100,45+b*45));
    putRaw(x-1,y,cc('.'),colr(f.h+t*30,100,22+b*20));
  }
}
function spores(t){
  for(let i=0;i<70;i++){
    const x0=hash(i,1)*W,ph=hash(i,2)*6.28,sp=2+hash(i,3)*3.5;
    const run=(t*sp+hash(i,4)*55)%55,y=(H-12)-run,x=x0+Math.sin(t*.8+ph)*3+run*.04;
    const f=1-run/55;
    putRaw(x,y,[cc('.'),cc('\''),cc('*'),cc('o'),cc('+')][i%5],colr(i*37+t*40,100,25+f*55));
  }
}
function bubbles(t){
  for(let i=0;i<26;i++){
    const x0=hash(i,41)*W,sp=1.2+hash(i,42)*2,run=(t*sp+hash(i,43)*50)%50,y=48-run*.9,x=x0+Math.sin(t*.9+i)*2;
    if(y<4)continue;
    putRaw(x,y,i%3?cc('o'):cc('O'),colr(190+i*8,70,40+(1-run/50)*35));
  }
}
function drawBursts(dt,t){
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i];
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=14*dt;b.life-=dt;
    if(b.life<=0){bursts.splice(i,1);continue}
    putRaw(b.x,b.y,b.life>.5?cc('*'):b.life>.25?cc('+'):cc('.'),colr(b.h+t*80,100,30+b.life*60));
  }
}

/* ================================================================
   TEXT: cursed phrases, battle box, VHS + phone UI
   ================================================================ */
const PHRASES=["ur not ready","the mushrooms know","do NOT blink","sir this is a wendy's","it hums at 3am","buffering... 99%","who is drew","wifi: dreaming","you left the oven on","ok but why is it humming","the algorithm sees you","they are not bats","this is fine :)","tap the jellyfish","loading feelings.exe","error: moss not found"];
function glitchStr(s,t,seed){let o='';for(let i=0;i<s.length;i++){const c=s[i];o+=(c!==' '&&hash(i+seed,Math.floor(t*10))>.965)?"#@%&?!01/\\"[Math.floor(hash(i,seed)*10)]:c}return o}
function phrases(t){
  for(let ch=0;ch<2;ch++){
    const per=3.1,tt=t+ch*1.55,k=Math.floor(tt/per),lt=tt-k*per;
    if(lt>2.5)continue;
    const s=PHRASES[Math.floor(hash(k,ch+5)*PHRASES.length)];
    const x=Math.round(4+hash(k,ch+9)*(W-s.length-8)),y=Math.round(30+hash(k,ch+13)*24);
    const shown=Math.min(s.length,Math.floor(lt*28)),out=lt>2.1?Math.max(0,s.length-Math.floor((lt-2.1)*60)):shown;
    const str=glitchStr(s.slice(0,shown),t,k).slice(0,out);
    T(x-1,y,' '+str+' ',(i,c)=>colr(ch?170:330,100,70+10*Math.sin(t*9+i)),true);
  }
}
function battle(t){
  const x0=29,y0=57,w=34,h=4,tm=t%11;
  let l1='',l2='',sel=-1;
  if(tm<4.4){l1="A wild SHROOM appeared!".slice(0,Math.floor(tm*16))}
  else{l1="What will YOU do?".slice(0,Math.floor((tm-4.4)*16));if(tm>5.8){l2="  SPORE   PET   BAG   RUN";sel=Math.floor((tm-5.8)/1.1)%4}}
  const hue=(t*40)%360;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)put(x0+x,y0+y,32,0);
  const bc=(i)=>colr(hue+i*5,100,62);
  for(let x=1;x<w-1;x++){put(x0+x,y0,cc('='),bc(x));put(x0+x,y0+h-1,cc('='),bc(x))}
  for(let y=1;y<h-1;y++){put(x0,y0+y,cc('|'),bc(y*3));put(x0+w-1,y0+y,cc('|'),bc(y*3))}
  [[0,0],[w-1,0],[0,h-1],[w-1,h-1]].forEach(([a,b],i)=>put(x0+a,y0+b,cc('+'),bc(i*20)));
  T(x0+3,y0,"[ SHROOM Lv69 ]",colr(55,100,80));
  T(x0+3,y0+1,l1,colr(0,0,96));
  if(l2){T(x0+3,y0+2,l2,colr(160,100,75));const sx=[1,9,15,21][sel];put(x0+3+sx,y0+2,cc('>'),colr(55,100,85))}
  else if(Math.floor(t*2)%2&&tm<4.4&&l1.length>=23)put(x0+w-3,y0+h-2,cc('v'),colr(55,100,80));
}
function vhsUI(t){
  const d=new Date();
  T(5,6,"PLAY >>",colr(120,100,70));
  if(Math.floor(t*1.2)%2)T(70,6,"REC",colr(0,100,62)),put(69,6,cc('o'),colr(0,100,62));
  T(70,7,"CH 03",colr(0,0,80));
  const ds=`${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
  T(5,7,ds,colr(0,0,82));
}
function statusUI(t){
  const d=new Date();
  let hh=d.getHours()%12||12,mm=String(d.getMinutes()).padStart(2,'0');
  T(7,2,hh+":"+mm,colr(0,0,96));
  /* dynamic island: pill, breathes open every 9s */
  const ph=t%9,ex=ph>6?Math.sin(clamp((ph-6)/3,0,1)*Math.PI):0,w=Math.round(21+ex*14),x0=Math.round(46-w/2);
  for(let y=1;y<=3;y++)for(let x=0;x<w;x++)put(x0+x,y,32,0);
  for(let x=1;x<w-1;x++){put(x0+x,0,cc('_'),colr(230,15,26));put(x0+x,4,cc('"'),colr(230,15,22))}
  put(x0,1,cc('/'),colr(230,15,30));put(x0,2,cc('|'),colr(230,15,30));put(x0,3,cc('\\'),colr(230,15,30));
  put(x0+w-1,1,cc('\\'),colr(230,15,30));put(x0+w-1,2,cc('|'),colr(230,15,30));put(x0+w-1,3,cc('/'),colr(230,15,30));
  put(x0+w-4,2,cc('o'),colr(215,90,34+10*Math.sin(t*2)));
  if(ex>.6)T(x0+3,2,"schroom.exe",colr(var_h(t),100,70));
  /* signal + battery */
  T(66,2,".:il",colr(0,0,92));
  T(73,2,"5G",colr(0,0,92));
  T(77,2,"[#####]",colr(0,0,92));
  T(84,2,"=",colr(0,0,92));
  /* home indicator */
  for(let x=33;x<59;x++)put(x,H-2,cc('='),colr(0,0,95));
}
function var_h(t){return (t*60)%360}

/* ================================================================
   COMPOSE
   ================================================================ */
function compose(t,bootT,dt){
  CH.fill(0);COL.fill(0);
  const px=ptr.on?(ptr.x/W-.5)*2:Math.sin(t*.2)*.5;
  drawBG(t);
  drawStars(t,px);
  moon(10,52,7,t);
  planet(71,47,10.5,t,200,-.3);
  bubbles(t);
  for(const J of JELLY)if(J.z<.7)jelly(J,t);
  ufo(48,62,t,.65);
  for(const J of JELLY)if(J.z>=.7&&J.z<1)jelly(J,t);
  bat(20+Math.sin(t*.4)*10,38+Math.sin(t*.9)*3,1.35,Math.sin(t*6),275);
  bat(68+Math.sin(t*.35+2)*8,32+Math.sin(t*.8+1)*3,1,Math.sin(t*6.5+1.7),305);
  bat(46+Math.sin(t*.3+4)*14,70+Math.sin(t*1.1)*4,.8,Math.sin(t*7+3),255);
  for(const J of JELLY)if(J.z>=1)jelly(J,t);
  eye(26,49,15,5.5,t);
  moss(t,1);
  for(const M of SHROOMS)mush(M,t);
  moss(t,0);
  fireflies(t);
  spores(t);
  grass(t);
  drawBursts(dt,t);
  phrases(t);
  battle(t);
  vhsUI(t);
  statusUI(t);

  /* VHS tracking tear */
  const by=Math.floor(H-((t*9)%(H+12))),tmp=new Uint16Array(W),tmc=new Uint16Array(W);
  for(let r=0;r<3;r++){
    const y=by+r;if(y<0||y>=H)continue;
    const sh=Math.round(Math.sin(t*20+r)*3+(r===1?4:0));
    for(let x=0;x<W;x++){const i=y*W+((x-sh+W)%W);tmp[x]=CH[i];tmc[x]=COL[i]}
    for(let x=0;x<W;x++){CH[y*W+x]=tmp[x];COL[y*W+x]=tmc[x]}
  }

  /* boot reveal wavefront */
  if(bootT<2.8){
    const R=(bootT/2.4)*118;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const d=Math.hypot(x-46-OX,(y-OY-50)*ASP*.9),i=y*W+x;
      if(d>R){CH[i]=0}
      else if(d>R-5){
        CH[i]=("01#@%&*+<>/")[Math.floor(hash(x,y+Math.floor(bootT*30))*11)].charCodeAt(0);
        COL[i]=colr(160+d*3,100,60+(d-(R-5))*6);
      }
    }
  }
}

/* ================================================================
   RENDERING (canvas + multi-pass bloom)
   ================================================================ */

/* ================================================================
   RENDERING (canvas + multi-pass bloom) — mounted by the React door page
   ================================================================ */
export function mountDoorAscii(screen,cv){
const ctx=cv.getContext('2d');
const mk=()=>{const c=document.createElement('canvas');return{c,x:c.getContext('2d')}};
const A=mk(),B=mk(),C=mk(),D=mk();
const CHR=[];for(let i=0;i<128;i++)CHR.push(String.fromCharCode(i));
let cw=0,chh=0,cellW=0,cellH=0;
const CELL_RATIO=(430/SW)/(932/SH);   // the file's screen is 430x932 CSS px for 92x100 cells
function alloc(){
  N=W*H;CH=new Uint16Array(N);COL=new Uint16Array(N);
  BW=W>>1;BH=H>>1;bgV=new Float32Array(BW*BH);bgH=new Float32Array(BW*BH);
  OX=Math.floor((W-SW)/2);OY=H-SH;
  STARS=Array.from({length:Math.round(150*W/SW)},(_,i)=>({x:hash(i,9)*W,y:hash(i,8)*H*.8,z:.2+hash(i,7)*.8,p:hash(i,6)*6.28,h:hash(i,5)*360}));
  BIG=Array.from({length:Math.round(13*W/SW)},(_,i)=>({x:4+hash(i,31)*(W-8),y:6+hash(i,32)*58,p:hash(i,33)*6.28,h:hash(i,34)*360}));
  FF=Array.from({length:Math.round(34*W/SW)},(_,i)=>({a:hash(i,1)*6.28,rx:6+hash(i,2)*30,ry:4+hash(i,3)*16,cx:hash(i,4)*W,cy:OY+52+hash(i,5)*38,s:.2+hash(i,6)*.5,h:hash(i,7)*360}));
}
function resize(){
  const r=screen.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  cw=Math.max(8,Math.round(r.width*dpr));chh=Math.max(8,Math.round(r.height*dpr));
  cv.width=A.c.width=cw;cv.height=A.c.height=chh;
  B.c.width=cw>>1;B.c.height=chh>>1;C.c.width=cw>>2;C.c.height=chh>>2;D.c.width=cw>>3;D.c.height=chh>>3;
  /* keep every cell the same shape as in the file: fit the 92x100 art inside, extend the grid into any spare width/height */
  let nW,nH;
  if((r.width/Math.max(1,r.height))>=(SW*CELL_RATIO)/SH){nH=SH;nW=Math.max(SW,Math.round(SH/CELL_RATIO*r.width/Math.max(1,r.height)))}
  else{nW=SW;nH=Math.max(SH,Math.round(SW*CELL_RATIO*r.height/Math.max(1,r.width)))}
  if(nW!==W||nH!==H){W=nW;H=nH;alloc()}
  cellW=cw/W;cellH=chh/H;
}
function paint(glitch){
  const a=A.x;
  a.clearRect(0,0,cw,chh);
  a.font=`700 ${(cellH*.84).toFixed(2)}px "SF Mono",Menlo,Consolas,"Courier New",monospace`;
  a.textAlign='center';a.textBaseline='middle';
  let last=-1;
  for(let y=0;y<H;y++){
    const yy=(y+.54)*cellH;
    for(let x=0;x<W;x++){
      const i=y*W+x,c=CH[i];
      if(c>32){
        const k=COL[i];
        if(k!==last){last=k;a.fillStyle=PAL[k]}
        a.fillText(CHR[c],(x+.5)*cellW,yy);
      }
    }
  }
  B.x.clearRect(0,0,B.c.width,B.c.height);B.x.drawImage(A.c,0,0,B.c.width,B.c.height);
  C.x.clearRect(0,0,C.c.width,C.c.height);C.x.drawImage(B.c,0,0,C.c.width,C.c.height);
  D.x.clearRect(0,0,D.c.width,D.c.height);D.x.drawImage(C.c,0,0,D.c.width,D.c.height);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.fillStyle='#04020a';ctx.fillRect(0,0,cw,chh);
  ctx.drawImage(A.c,0,0);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=.35;ctx.drawImage(B.c,0,0,cw,chh);
  ctx.globalAlpha=.75;ctx.drawImage(C.c,0,0,cw,chh);
  ctx.globalAlpha=.85;ctx.drawImage(D.c,0,0,cw,chh);
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(glitch){
    for(let k=0;k<5;k++){
      const dpr=Math.min(2,window.devicePixelRatio||1),gs=cellH/(dpr*932/SH)*dpr;
      const y0=Math.floor(Math.random()*chh),hh=Math.floor(8+Math.random()*40)*gs,dx=(Math.random()-.5)*50*gs;
      ctx.drawImage(cv,0,y0,cw,hh,dx,y0,cw,hh);
    }
  }
}

/* ================================================================
   INPUT + LOOP (listeners on window so the keypad on top still gets every click)
   ================================================================ */
function setPtr(e){
  const r=screen.getBoundingClientRect();
  ptr.x=clamp((e.clientX-r.left)/r.width*W-OX,-OX,W-1-OX);
  ptr.y=clamp((e.clientY-r.top)/r.height*H-OY,-OY,H-1-OY);
  ptr.on=true;
}
function onDown(e){
  setPtr(e);
  for(let i=0;i<40;i++){
    const a=Math.random()*6.283,s=8+Math.random()*22;
    bursts.push({x:ptr.x+OX,y:ptr.y+OY,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.55-8,life:.6+Math.random()*.9,h:Math.random()*360});
  }
}
function onLeave(){ptr.on=false}
window.addEventListener('pointermove',setPtr,{passive:true});
window.addEventListener('pointerdown',onDown,{passive:true});
document.documentElement.addEventListener('pointerleave',onLeave);

const still=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
resize();
let ro=null;
if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(()=>{resize();if(still){compose(4,9,0);paint(false)}});ro.observe(screen)}

const t0=performance.now();
let lastTs=0,nextGlitch=5.5,glitchUntil=0,raf=0,stopped=false;
function loop(ts){
  if(stopped)return;
  raf=requestAnimationFrame(loop);
  if(document.hidden||ts-lastTs<30)return;
  const dt=Math.min(.1,(ts-lastTs)/1000||.033);lastTs=ts;
  const el=(ts-t0)/1000,t=el+1.5;
  if(el>nextGlitch){glitchUntil=el+.16;nextGlitch=el+4+Math.random()*6}
  compose(t,el,dt);
  paint(el<glitchUntil);
}
if(still){compose(4,9,0);paint(false)}
else raf=requestAnimationFrame(loop);

return ()=>{
  stopped=true;cancelAnimationFrame(raf);
  if(ro)ro.disconnect();
  window.removeEventListener('pointermove',setPtr);
  window.removeEventListener('pointerdown',onDown);
  document.documentElement.removeEventListener('pointerleave',onLeave);
};
}
