// Beschwörung: Runenkreis und Portal, Farbwechsel als Vorahnung, Kugeln bei mehreren Helden, dann der große Auftritt.
// Alles in einem groben Raster (rund 200 Einheiten breit), damit es zum Pixelstil passt.
const hexzahl=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// Gemalte Vorlagen in sechs Grautönen, das Spiel färbt sie ein: Strudel (48 Bilder zu 46 x 46), Tunnel (256 x 160, Winkel mal Tiefe), Geisterdrache. Gebaut von werkzeuge/ritual.py
const PORTAL={im:null,x:47.3,y:47.8,r:20.9,steine:[]},TON={},ORT={im:null,fuss:319,kreis:335};
const alsToene=im=>{const c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height,x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]<128?255:Math.round(d[i*4]/51);return{a,w,h};};
fetch('fx/portal.json').then(r=>r.json()).then(j=>window.bild('fx/portal.png').then(im=>Object.assign(PORTAL,j,{im}))).catch(()=>{});
for(const n of['strudel','tunnel','drache'])window.bild('fx/'+n+'.png').then(im=>TON[n]=alsToene(im)).catch(()=>{});
window.bild('welt/ritual.webp').then(im=>ORT.im=im).catch(()=>{});
// Sechs flache Töne von fast schwarz über A und B bis fast weiß
const FT={};const ftoene=(cA,cB)=>FT[cA+cB]||(FT[cA+cB]=(()=>{const A=hexzahl(cA),B=hexzahl(cB),m=(p,q,u)=>p.map((v,i)=>v+(q[i]-v)*u|0);return Uint32Array.from([m([6,5,14],A,.08),m([8,6,20],A,.42),A,m(A,B,.55),B,m(B,[255,255,255],.72)].map(c=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0));})());
// auf = 0..1: so weit ist der Strudel offen; steine = so viele Edelsteine leuchten schon
function machPortal(){const D=64,c=document.createElement('canvas');c.width=c.height=D*2;const g=c.getContext('2d'),wi=g.createImageData(D*2,D*2),q=new Uint32Array(wi.data.buffer),RAND={};
  // Licht des Strudels auf der Innenkante des Rahmens, in zwei flachen Stufen
  const rand=f=>{if(RAND[f])return RAND[f];const e=document.createElement('canvas');e.width=e.height=96;const x=e.getContext('2d',{willReadFrequently:true});x.drawImage(PORTAL.im,0,0);const d=x.getImageData(0,0,96,96),C=hexzahl(f);for(let i=0;i<9216;i++){const r=Math.hypot(i%96+.5-PORTAL.x,(i/96|0)+.5-PORTAL.y)-PORTAL.r,j=i*4;if(!d.data[j+3])continue;d.data[j]=C[0];d.data[j+1]=C[1];d.data[j+2]=C[2];d.data[j+3]=r<2.5?150:r<5?84:r<8?36:0;}x.putImageData(d,0,0);return RAND[f]=e;};
  return{c,D,mal(t,cA,cB,kraft=1,auf=1,steine=5){const T=ftoene(cA,cB),S=TON.strudel,X=Math.round(D-PORTAL.x),Y=Math.round(D-PORTAL.y),mx=X+PORTAL.x,my=Y+PORTAL.y,R=(PORTAL.r+1)*weich(auf),n=Math.floor(t*15*kraft)%48;q.fill(0);
    for(let y=0;y<46;y++)for(let x=0;x<46;x++){const r=Math.hypot(x-22.5,y-22.5);if(r<PORTAL.r+1)q[(y+my-23|0)*128+(x+mx-23|0)]=S&&r<R?T[auf<1&&r>R-2?5:S.a[((n>>3)*46+y)*368+(n&7)*46+x]]:0xff100a0c;}
    g.putImageData(wi,0,0);if(!PORTAL.im)return;g.drawImage(PORTAL.im,X,Y);
    if(auf<1){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(6,6,16,${.5*(1-Math.round(weich(auf)*4)/4)})`;g.fillRect(X,Y,96,96);g.globalCompositeOperation='source-over';}
    if(auf>0){g.globalAlpha=auf*(Math.sin(t*5)>0?1:.8);g.drawImage(rand(cB),X,Y);g.globalAlpha=1;}
    // Edelsteine: leuchten nacheinander auf und funkeln reihum
    PORTAL.steine.forEach(([x,y,f],i)=>{if(i>=steine)return;const sx=Math.round(x)-4,sy=Math.round(y)-4;if(auf<1)g.drawImage(PORTAL.im,sx,sy,8,8,X+sx,Y+sy,8,8);const u=(t*.55+i*.2)%1;if(u<.3){const s=[1,2,3,2,1][u/.06|0]||1,ax=X+Math.round(x)-1,ay=Y+Math.round(y)-1;g.fillStyle=f;g.fillRect(ax-s,ay,s*2+1,1);g.fillRect(ax,ay-s,1,s*2+1);g.fillStyle='#fff';g.fillRect(ax-(s>1),ay,s>1?3:1,1);g.fillRect(ax,ay-(s>1),1,s>1?3:1);}});}};}
// Geisterdrache: der Körper schlängelt sich Spalte für Spalte. win = Neigung, sx = Verkürzung und Richtung (negativ: fliegt nach links)
const DR={};
function drache(q,x,y,win,sx,cA,cB,t,al=1,z=1){const D=TON.drache;if(!D||Math.abs(sx)<.08)return;const k=cA+cB,w=D.w,h=D.h;if(!DR[k]){const e=document.createElement('canvas');e.width=w;e.height=h;const x2=e.getContext('2d'),im=x2.createImageData(w,h),p=new Uint32Array(im.data.buffer),T=ftoene(cA,cB);for(let i=0;i<p.length;i++)if(D.a[i]<9)p[i]=T[D.a[i]];x2.putImageData(im,0,0);DR[k]=e;}
  if(!DR.c){DR.c=document.createElement('canvas');DR.c.width=w;DR.c.height=h+20;}const g=DR.c.getContext('2d');g.clearRect(0,0,w,h+20);for(let i=0;i<w;i++)g.drawImage(DR[k],i,0,1,h,i,10+Math.round(Math.sin(i*.08+t*8)*5*(1-i/w*.8)),1,h);
  q.save();q.translate(x,y);q.rotate(win);q.scale(sx*z,z);q.globalAlpha*=al;q.imageSmoothingEnabled=false;q.drawImage(DR.c,-Math.round(w*.6),-(h/2|0)-10);q.restore();}

const Ritual=(()=>{
  const FC={glut:['#2a0812','#6e1618','#ff7a2c','#ffe08a'],flut:['#081434','#12407e','#4cc4f5','#dcfbff'],wurzel:['#081e14','#1c5028','#9fe040','#f2ffb8'],grab:['#150830','#3e1a78','#b478ff','#f0e0ff'],licht:['#301a08','#7c4614','#ffce4a','#fff8d0']};
  const STUFE=[['#3b3aa8','#a59cff'],['#1f58d0','#7fd0ff'],['#8420d0','#e29cff'],['#d87a08','#ffe680'],['#3c3c4a','#f6f6fc']],AUF=[0,0,2.1,2.9,3.8],ENDE=[0,2.3,2.95,3.95,4.9],ZUEND=1.3; // Secrets: Schwarz und Weiß
  const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},hoch=t=>{t=Math.max(0,Math.min(1,t));return 1+2.7*(t-1)**3+1.7*(t-1)**2;},zu=(a,b)=>a+Math.random()*(b-a);
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let an=false,L=[],solo=[],si=0,ph='',t=0,last=0,box,cv,g,low,b,W,H,K,DP,best=1,fertig=null,P=[],ringe=[],blitze=[],leute=[],reihe=[],warte=0,ruf=null,blende=0,blendeC='#fff',ruck=0,sc=null,tk=takt(),wi=null,stufe=0,hall={},uhr=0,cam={z:1,x:0,y:0},lt=null,glut={},risse2=[];
  const klang=(k,n,o)=>{if(hall[k])return;hall[k]=1;Klang.play(n,o);};
  const px=(q,x,y,s,c)=>{q.fillStyle=c;q.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s);};
  const funke=(x,y,n,C,v,o={})=>{if(OPT.wenig)n=Math.ceil(n*.35);for(let i=0;i<n;i++){const a=o.a!==undefined?o.a+zu(-.5,.5)*(o.br||1):zu(0,6.283),s=v*zu(.35,1);P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.auf||0),g:o.g??60,l:zu(.4,1)*(o.l||1),t:0,c:C[i%C.length],s:Math.random()<.45?2:1});}};
  const ring=(x,y,r,c,o={})=>ringe.push({x,y,r,c,t:0,l:o.l||.6,f:o.f||1,w:o.w||3});
  function oval(q,x,y,rx,ry,c,w=1,von=0,bis=1,lueck=0){const n=Math.max(16,Math.ceil((rx+ry)*3.2));q.fillStyle=c;for(let i=Math.floor(n*von);i<n*bis;i++){if(lueck&&i%lueck>lueck*.6)continue;const a=i/n*6.2832;q.fillRect(Math.round(x+Math.cos(a)*rx),Math.round(y+Math.sin(a)*ry),w,w);}}
  function blitz(x,y,X,Y,c){if(OPT.wenig)return;const pts=[[x,y]],n=7;for(let i=1;i<n;i++)pts.push([x+(X-x)*i/n+zu(-9,9),y+(Y-y)*i/n+zu(-5,5)]);pts.push([X,Y]);blitze.push({pts,c,t:0,l:.16});funke(X,Y,6,['#fff',c],60,{auf:30});}
  function linie(q,p,c,w){q.fillStyle=c;for(let i=1;i<p.length;i++){const[a,e]=p[i-1],[x,y]=p[i],n=Math.max(Math.abs(x-a),Math.abs(y-e))|0||1;for(let k=0;k<=n;k++)q.fillRect(Math.round(a+(x-a)*k/n-w/2),Math.round(e+(y-e)*k/n-w/2),w,w);}}
  // Zeichen im Runenkreis, je 3 x 5 Punkte
  const RUNE=['101111101001010','010111101101111','110010011010110','111010111010101','101010111010010','011100111001110'];
  function rune(q,i,x,y,c){q.fillStyle=c;for(let k=0;k<15;k++)if(RUNE[i%6][k]==='1')q.fillRect(Math.round(x)-1+k%3,Math.round(y)-2+(k/3|0),1,1);}

  function mass(){const r=box.getBoundingClientRect();DP=Math.min(3,devicePixelRatio||1);K=Math.max(1,Math.round(r.width*DP/200));W=Math.ceil(r.width*DP/K);H=Math.ceil(r.height*DP/K);cv.width=W*K;cv.height=H*K;cv.style.width=W*K/DP+'px';cv.style.height=H*K/DP+'px';g=cv.getContext('2d');low=document.createElement('canvas');low.width=W;low.height=H;b=low.getContext('2d');sc=schauplatz();wi=machPortal();GB={};lt=null;}
  // Der Schauplatz: gemaltes Drachenheiligtum, unten bündig. os = Maßstab, oy = Oberkante
  let os=1,oy=0;
  function schauplatz(){const im=ORT.im;glut={};if(!im){os=1;oy=H-432;return drawScene(9,W,H);}os=Math.max(1,W/im.width,H/im.height);oy=Math.round(H-im.height*os);const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(im,Math.round((W-im.width*os)/2),oy,Math.round(im.width*os),Math.round(im.height*os));return c;}
  // Die goldenen Linien des gemalten Runenkreises in einer anderen Farbe, zum Aufleuchten
  function linien(f){if(glut[f])return glut[f];const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(sc,0,0);const d=q.getImageData(0,0,W,H),p=d.data,C=hexzahl(f),y0=oy+290*os;for(let i=0;i<W*H;i++){const j=i*4,y=i/W|0,x=i%W,n=Math.hypot((x-W/2)/(96*os),(y-oy-ORT.kreis*os)/(42*os));if(y>y0&&n<1&&p[j]>84&&p[j]>p[j+2]*1.5){p[j]=C[0];p[j+1]=C[1];p[j+2]=C[2];}else p[j+3]=0;}q.putImageData(d,0,0);return glut[f]=c;}
  const auf=()=>[W/2,oy+ORT.fuss*os-96+PORTAL.y,oy+ORT.kreis*os]; // Mitte der Öffnung, Boden
  // Kamera: der Punkt (x,y) steht in der Bildmitte, ohne über den Rand zu schauen
  const kam=()=>{const z=cam.z,hx=W/2/z,hy=H/2/z,x=Math.max(hx,Math.min(W-hx,cam.x)),y=Math.max(hy,Math.min(H-hy,cam.y));g.setTransform(K*z,0,0,K*z,Math.round((W/2-x*z)*K),Math.round((H/2-y*z)*K));};
  // Vorberechnete Winkel und Abstände, damit Strahlen und Tunnel Bildpunkt für Bildpunkt scharf bleiben
  function polar(X,Y){X=Math.round(X);Y=Math.round(Y);const k=[X,Y,W,H].join();if(lt&&lt.k===k)return lt;const n=W*H;lt={k,a:new Float32Array(n),d:new Float32Array(n),l:new Float32Array(n),im:b.createImageData(W,H)};lt.p=new Uint32Array(lt.im.data.buffer);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const dx=x-X+.5,dy=y-Y+.5;lt.a[i]=Math.atan2(dy,dx)/6.28318+1;lt.d[i]=Math.hypot(dx,dy);lt.l[i]=Math.log(lt.d[i]+2);}return lt;}
  const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47);
  // Strahlenkranz in flachen Tönen: n Strahlen in F, dazu n2 schmale in F2, um die Mitte ein Schein
  function strahlen(X,Y,F,n,dreh,schein,F2,n2,dreh2){const{a,d,p,im}=polar(X,Y),D=W*.62;for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const r=d[i],f=(a[i]*n+dreh)%1,q=BAY[(y&3)<<2|x&3]*.4;let v=(f<.5?2:1)+(r<schein?(1-r/schein)*2:0)-(r>D?(r-D)/H*2.1:0),T=F;if(n2&&(a[i]*n2+dreh2)%1<.2){T=F2;v=v*.8+.9;}v=v+q+.5|0;p[i]=T[v<0?0:v>4?4:v];}b.putImageData(im,0,0);}

  /* 1. Das Portal erwacht: Die Kamera senkt sich, Edelstein für Edelstein zündet, der Strudel reißt auf, Drachen umkreisen ihn, dann geht es hinein */
  function oeffnen(dt){const[X,Y,B]=auf(),viele=L.length>1,E=viele?2.55:ENDE[best],ST=PORTAL.steine,n=ST.length;let s=0;for(let i=1;i<=(viele?1:best);i++)if(t>(i===1?ZUEND:AUF[i]))s=i;
    const sog=Math.max(0,(t-E+.5)/.5),ran=weich(t/1.3);cam={z:1.18+.3*ran+.1*s+sog**3*11,x:X,y:H*.2+(Y+8-H*.2)*ran};
    if(s!==stufe){stufe=s;const C=STUFE[s];ring(X,Y,W*.75,C[1],{l:.55,w:5});ring(X,Y,W*.5,'#fff',{l:.4,w:2});if(s>1)ring(X,B,W*.6,C[1],{l:.7,f:.4,w:3});funke(X,Y,36+s*24,[C[1],'#fff',C[0]],120+s*45,{g:0});ruck=Math.max(ruck,4+s*2);blende=.6+s*.08;blendeC=s>1?C[1]:'#fff';for(let i=0;i<s+2;i++)blitz(X+zu(-14,14),Y+zu(-20,20),X+zu(-.45,.45)*W,i%2?B+zu(-8,14):Y-zu(60,150),C[1]);
      Klang.play(s===1?'schild':s===2?'talent':s>3?'legendaer':'ulti_licht',{v:.85});if(s>1)Klang.play('tod_boss',{v:.35+s*.1});}
    const wach=s>0,[c1,c2]=STUFE[s],kr=weich((t-.2)/1.1);b.drawImage(sc,0,0);b.fillStyle=`rgba(5,5,18,${wach?.34:.58-.2*ran})`;b.fillRect(0,0,W,H);
    // Der gemalte Runenkreis leuchtet von der Mitte nach außen auf
    if(kr>0){b.save();b.beginPath();b.ellipse(X,B,100*os*kr,44*os*kr,0,0,6.3);b.clip();b.globalAlpha=wach?.8+.2*(Math.sin(uhr*6)>0):.7;b.drawImage(linien(wach?c2:'#ffce4a'),0,0);b.restore();b.globalAlpha=1;}
    // Lichtsäule aus dem Portal bis in den Himmel
    if(wach){const k=weich((t-ZUEND)/.25);for(let i=0;i<4;i++){const w=Math.round((58+s*9-i*15)*k*(1+.05*Math.sin(uhr*9+i*2)));b.globalAlpha=[.13,.16,.2,.26][i];b.fillStyle=i>2?'#fff':i>1?c2:c1;b.fillRect(Math.round(X-w/2),0,w,Math.round(Y));}b.globalAlpha=1;}
    // Drachen: ab Episch einer, ab Legendär zwei, zum Schluss tauchen sie ins Portal
    const dr=vorn=>{if(s<2)return;for(let i=0;i<(s>2?2:1);i++){const u=t-AUF[2],ein=weich(u/.4),aus=1-weich((t-E+.55)/.4),a=u*(3.1+s*.3)+i*3.1416+1;if((Math.sin(a)>0)!==vorn)continue;const r=W*(.23+.5*(1-ein))*aus,x=X+Math.cos(a)*r,y=Y-6+Math.sin(a)*15+Math.sin(u*2.3+i*2)*24*aus,C=s>3?(i?['#08080c','#6c6c7c']:['#9a9aac','#ffffff']):[c1,c2];drache(b,x,y,Math.cos(a)*.22,-Math.sin(a)*(.55+.45*aus),C[0],C[1],uhr,1,.5+.4*aus);if(Math.random()<dt*40)P.push({x:x+zu(-20,20),y:y+zu(-6,6),vx:0,vy:zu(-10,10),g:0,l:.5,t:0,c:C[1],s:1});}};
    dr(false);
    // Kristallsplitter steigen auf und umkreisen das Portal
    const split=vorn=>{for(let i=0;i<12;i++){const u=weich((t-.3-i*.07)/.8);if(u<=0)continue;const a=i*2.4+t*(1.1+u*1.6+s*.5),r=(W*.42*(1-u)+W*(.3+.04*Math.sin(i*3)))*(1-weich(sog*1.4)),x=X+Math.cos(a)*r,y=B+(Y+Math.sin(i*5)*34-B)*u+Math.sin(a)*12;if(Math.sin(a)>0!==vorn)continue;const h=3+i%3*2,f=ST[i%n]?ST[i%n][2]:c2;for(let k=-h;k<=h;k++){const w=Math.max(1,Math.round((1-Math.abs(k)/h)*(2+i%2)));b.fillStyle=wach?k<0?c2:c1:f;b.fillRect(Math.round(x-w/2),Math.round(y+k),w,1);}px(b,x,y-h*.4,1,'#fff');}};
    split(false);const an=ST.filter((q,i)=>t>.4+i*.17).length;wi.mal(uhr,c1,c2,1+s*.35,(t-ZUEND)/.3,an);b.imageSmoothingEnabled=false;b.drawImage(wi.c,Math.round(X-PORTAL.x)-Math.round(wi.D-PORTAL.x),Math.round(Y-PORTAL.y)-Math.round(wi.D-PORTAL.y));
    // Jeder Edelstein wird von einem Strahl aus dem Himmel gezündet
    ST.forEach(([x,y,f],i)=>{const u=(t-.4-i*.17)/.32;if(u<0||u>1)return;const gx=Math.round(X-PORTAL.x+x)-1,gy=Math.round(Y-PORTAL.y+y);if(!hall['e'+i]){hall['e'+i]=1;Klang.play('karte',{v:.7});Klang.play('treffer',{v:.25});ring(gx,gy,26,f,{l:.35,w:2});funke(gx,gy,12,[f,'#fff'],75,{auf:20});ruck=Math.max(ruck,1.5);}
      const w=Math.max(1,Math.round(5*(1-u)));b.globalAlpha=.75;b.fillStyle=f;b.fillRect(gx-(w>>1)-1,0,w+2,gy);b.globalAlpha=1;b.fillStyle='#fff';b.fillRect(gx-(w>>1),0,w,gy);});
    split(true);dr(true);
    // Funken werden eingesogen
    if(wach)for(let i=0;i<46;i++){const u=(i*.317+uhr*(.55+s*.18+sog))%1,a=i*2.4+u*4.4,r=(1-u)**1.4*W*.6+4;px(b,X+Math.cos(a)*r,Y+Math.sin(a)*r*.92,u<.6?1:2,u>.75?'#fff':i%3?c2:c1);}
    if(wach&&Math.random()<dt*(1.5+s*1.8))blitz(X+zu(-16,16),Y+zu(-20,20),X+zu(-.4,.4)*W,Math.random()<.5?B+zu(-6,14):Y-zu(50,130),c2);
    if(viele)siegel(X,Y,E);
    if(sog>0){if(!hall.sog){hall.sog=1;Klang.play('magie_licht',{v:.8});}b.globalAlpha=Math.min(1,sog**2);b.fillStyle=c2;b.fillRect(0,0,W,H);b.globalAlpha=1;ruck=Math.max(ruck,sog*4);}
    if(t>E){ruck=7;blende=1.1;blendeC='#fff';start(!viele&&best>3?'geheim':'tunnel');}}
  // Ein Siegelstein je Held kreist um das Portal, wird vom Blitz entzündet und am Ende eingesaugt
  function siegel(X,Y,E){const n=L.length;for(const vorn of[0,1])for(let i=0;i<n;i++){const u=weich((t-.25-i*.04)/.5);if(u<=0)continue;const saug=1-weich((t-E+.4)/.36),a=i/n*6.2832+t*1.5+t*t*1.1,x=X+Math.cos(a)*W*.31*saug,y=Y+Math.sin(a)*H*.07*saug+(1-u)*H*.4+Math.sin(uhr*4+i)*2;if((Math.sin(a)>0?1:0)!==vorn)continue;
      const an2=t>ZUEND+.05+i*.055;if(an2&&!hall['si'+i]){hall['si'+i]=1;blitze.push({pts:[[X,Y],[(X+x)/2+zu(-9,9),(Y+y)/2+zu(-9,9)],[x,y]],c:'#7fd0ff',t:0,l:.15});funke(x,y,7,['#7fd0ff','#fff'],60);Klang.play('karte',{v:.45});}
      const g2=vorn?1.15:.85;for(let k=-8;k<=8;k++){const w=Math.round((1-Math.max(0,Math.abs(k)-3)/6)*9*g2);b.fillStyle='#0a0814';b.fillRect(Math.round(x-w/2)-1,Math.round(y+k*g2),w+2,1);}for(let k=-7;k<=7;k++){const w=Math.round((1-Math.max(0,Math.abs(k)-3)/6)*8*g2),h=Math.round(w/2);b.fillStyle=an2?'#3f8cf0':'#4a4178';b.fillRect(Math.round(x-w/2),Math.round(y+k*g2),w,1);b.fillStyle=an2?'#a8e4ff':'#6e64a0';b.fillRect(Math.round(x-w/2),Math.round(y+k*g2),Math.max(1,h-1),1);}
      rune(b,i,x,y,an2?'#fff':'#1c1440');}}

  /* 2. Mehrere Helden: Flug durch den Wirbeltunnel. Die Farbe steigt bis zur besten Seltenheit. */
  const FLUG=[0,1.45,2.15,3.0,3.9],WECHSEL=[0,0,.85,1.75,2.7];
  function tunnel(dt){const viele=L.length>1,D=viele?FLUG[best]:.85,X=W/2,Y=H*.46;let s=viele?1:best;if(viele)for(let i=2;i<=best;i++)if(t>WECHSEL[i])s=i;
    if(s!==stufe){stufe=s;blende=.95;blendeC=STUFE[s][1];ruck=4+s*2;ring(X,Y,W*1.1,'#fff',{l:.5,w:5});funke(X,Y,60,[STUFE[s][1],'#fff'],260,{g:0,l:.8});Klang.play(s>=3?'ulti_licht':'talent',{v:.95});for(let i=0;i<s*2;i++){const a=zu(0,6.28);blitz(X,Y,X+Math.cos(a)*W*.7,Y+Math.sin(a)*W*.7,STUFE[s][1]);}}
    const T=ftoene(...STUFE[s]),{a,d,l,p,im}=polar(X,Y),tx=TON.tunnel&&TON.tunnel.a,q=t*(150+s*45)+t*t*46+3200,dr=t*(26+s*9);
    for(let i=0,n=W*H;i<n;i++){const r=d[i];let k=0;if(tx&&r>9){const z=((l[i]*75-q)%160+160)%160|0;k=tx[z*256+((a[i]*256+l[i]*18+dr|0)&255)];if(r<20)k-=2;else if(r<34)k-=1;if(k<0)k=0;}p[i]=T[k];}b.putImageData(im,0,0);
    for(let i=0;i<44;i++){const u=((i*.618+t*(1.3+i%4*.3))%1)**2,A=i*2.4+dr*.02,r1=12+u*H*.62,n=3+u*40,c=Math.cos(A),e=Math.sin(A),w=u>.45?2:1;b.fillStyle=i%3?STUFE[s][1]:'#fff';for(let k=0;k<n;k++)b.fillRect(Math.round(X+c*(r1+k)),Math.round(Y+e*(r1+k)),w,w);}
    // Die Seelen der Helden wirbeln voraus, bei Legendären fliegt der Drache mit
    const n=L.length,eng=1-weich((t-D+.5)/.45);for(let i=0;i<n;i++){const A=i/n*6.2832+t*3.4,rr=(34+9*Math.sin(t*5+i*2))*weich(t/.4)*eng+4,x=X+Math.cos(A)*rr*1.25,y=Y+Math.sin(A)*rr;P.push({x,y,vx:Math.cos(A)*70,vy:Math.sin(A)*70,g:0,l:.32,t:0,c:STUFE[s][1],s:2});kugeln(x,y,4,['#fff',STUFE[s][1],STUFE[s][0]]);}
    if(s>2){const A=t*3.1,r=(70-20*Math.sin(t*2))*eng,x=X+Math.cos(A)*r*.8,y=Y+Math.sin(A)*r*1.2,w=A+1.5708,li=Math.cos(w)<0;drache(b,x,y,li?w+3.1416:w,li?-1:1,STUFE[s][0],STUFE[s][1],uhr,1,.55+.35*eng);}
    const kern=weich((t-D+.4)/.4);kugeln(X,Y,3+Math.sin(uhr*4)+kern*W*.8,['#fff',STUFE[s][1],STUFE[s][0]]);ruck=Math.max(ruck,1+kern*5);
    if(t>D){blende=1.3;blendeC='#fff';start(viele?'einschlag':'auftritt');}}
  function kugeln(x,y,r,[k,m,a]){for(const[f,c,al]of[[1.7,a,.55],[1.3,m,1],[.8,k,1]]){b.globalAlpha=al;b.fillStyle=c;const R=r*f;for(let j=-Math.floor(R);j<=R;j++){const w=Math.sqrt(R*R-j*j);b.fillRect(Math.round(x-w),Math.round(y+j),Math.round(w*2),1);}}b.globalAlpha=1;}

  /* 3. Kometen schlagen ein, aus jedem Krater wächst eine Lichtgestalt. Die Seltensten stehen vorn. */
  function aufstellen(){const n=L.length,ord=L.map((x,i)=>i).sort((p,q)=>L[q].r-L[p].r);let O;
    if(n<=3)O=[[0,.76],[-1,.62],[1,.62]].map(([a,y])=>[W/2+a*60,H*y,1]);else O=[[0,2],[-1,2],[1,2],[-.5,1],[.5,1],[-1.5,1],[1.5,1],[0,0],[-1,0],[1,0]].map(([a,z])=>[W/2+a*(z===1?49:60),H*[.475,.665,.855][z],.7]);
    leute=ord.map((i,k)=>({...L[i],k,X:O[k%O.length][0],Y:O[k%O.length][1],z:O[k%O.length][2],da:0,auf:0}));reihe=leute.slice().sort((p,q)=>p.r-q.r||q.k-p.k);}
  function einschlag(dt){let zeit=.3,alle=true;gruppe0(dt);
    reihe.forEach((q,i)=>{zeit+=q.r>=3&&(!i||reihe[i-1].r<3)?.55:i?.12:0;const T=(t-zeit)/.34;if(T<0){alle=false;return;}const C=STUFE[q.r];if(!q.los){q.los=1;Klang.play(q.r>=3?'ulti_licht':'magie_licht',{v:q.r>=3?.8:.35});}
      if(T<1){alle=false;const u=T*T,x=q.X+(1-u)*(W*.55),y=q.Y-(1-u)*H*.85;for(let k=0;k<5;k++)P.push({x:x+zu(-3,3)+k*2,y:y+zu(-3,3)-k*3,vx:zu(10,40),vy:zu(-60,-20),g:0,l:.45,t:0,c:[C[1],C[0],'#fff'][k%3],s:q.r>=3?3:2});kometen.push([x,y,q.r>=3?9:6,C]);}
      else if(!q.da){q.da=uhr;ruck=Math.max(ruck,q.r>=3?12:q.r===2?6:4);ring(q.X,q.Y,q.r>=3?120:52,C[1],{f:.27,l:.5,w:q.r>=3?5:3});ring(q.X,q.Y,q.r>=3?80:34,'#fff',{f:.27,l:.35,w:2});funke(q.X,q.Y,q.r>=3?60:20,[C[1],'#fff',C[0],'#6a5a80'],q.r>=3?210:120,{auf:70,g:260});if(q.r>=3){blende=.9;blendeC=C[1];for(let k=0;k<4;k++)blitz(q.X+zu(-50,50),0,q.X+zu(-8,8),q.Y,C[1]);}Klang.play(q.r>=3?'tod_boss':q.r===2?'krit':'wucht',{v:q.r>=3?.8:.6});}});
    if(alle&&t>zeit+.9)start('enthuellung');}
  let kometen=[];
  // Bühne mit Lichtsäulen, Aura und allen Figuren
  function gruppe0(dt,froh=0){b.drawImage(sc,0,0);const hell=weich(froh*2);b.fillStyle=`rgba(8,4,26,${.62-.2*hell})`;b.fillRect(0,0,W,H);
    for(const q of leute){if(!q.da)continue;const C=STUFE[q.r],a=q.auf?weich((uhr-q.auf)/.4):0,k=weich((uhr-q.da)/.12);
      if(q.r>=3&&(a||!q.auf)){b.globalAlpha=q.auf?.42*a:.3;b.fillStyle=C[1];const cy=q.Y-28;for(let i=0;i<10;i++){const A=i*.6283+uhr*.5,R=78;b.beginPath();b.moveTo(q.X,cy);b.lineTo(q.X+Math.cos(A-.11)*R,cy+Math.sin(A-.11)*R);b.lineTo(q.X+Math.cos(A+.11)*R,cy+Math.sin(A+.11)*R);b.fill();}b.globalAlpha=1;}
      if(q.r>1&&a){b.globalAlpha=.3*a;b.fillStyle=C[0];const R=30+2*Math.sin(uhr*4+q.k);for(let j=-R|0;j<=R;j++){const w=Math.sqrt(Math.max(0,R*R-j*j));b.fillRect(Math.round(q.X-w),Math.round(q.Y-28+j),Math.round(w*2),1);}b.globalAlpha=1;}
      oval(b,q.X,q.Y,24*q.z/.75*k,6.5*q.z/.75*k,C[1],q.r>1?2:1,0,1,q.r>1?0:6);
      const s=k*(1-a);if(s>.02)for(let i=0;i<4;i++){const w=(34-i*8)*s*(1+.06*Math.sin(uhr*3+i+q.k));b.globalAlpha=(.13+.05*i)*(q.r>=3?1.35:1);b.fillStyle=i>2?'#fff':C[1];b.fillRect(Math.round(q.X-w/2),0,Math.round(w),Math.round(q.Y));}b.globalAlpha=1;}
    ziehen();g.setTransform(K,0,0,K,0,0);
    for(const q of leute.slice().sort((p,z)=>p.Y-z.Y)){if(!q.da)continue;const z=q.z/U,T=uhr-q.da,a=q.auf?weich((uhr-q.auf-.06)/.32):0,sp=froh?froh-(q.k*.05):-1,jub=sp>0&&sp<.95,an2=jub?'ult':'idle',fr=jub?sp/.95:(uhr*.5+q.k*.17)%1;
      putSchatten(g,q.id,'idle',0,q.X,q.Y,0,z);if(a>0)putFig(g,q.id,an2,fr,q.X,q.Y,0,0,z);if(a<1){g.globalAlpha=(1-a)*weich(T/.35)*(q.auf?1:.86+.08*Math.sin(uhr*3+q.k));putFig(g,q.id,an2,fr,q.X,q.Y,0,1,z);g.globalAlpha=1;}}
    for(const[x,y,r,C]of kometen)if(r>8){g.setTransform(K,0,0,K,0,0);drache(g,x,y-14,-Math.atan2(H*.85,W*.55),-1,C[0],C[1],uhr,1,1.15);}
    for(const[x,y,r,C]of kometen){g.setTransform(K,0,0,K,0,0);if(r>8)continue;const vl=Math.hypot(W*.55,H*.85),vx=W*.55/vl,vy=-H*.85/vl;for(let k=22;k>0;k--){const u=k/22,R=r*(1.25-u)*(.9+zu(0,.25)),d=k*r*.62,sx=zu(-1.5,1.5)*u*2;g.globalAlpha=(1-u)*.8;g.fillStyle=u<.25?'#fff':u<.6?C[1]:C[0];g.fillRect(Math.round(x+vx*d-R/2+sx),Math.round(y+vy*d-R/2),Math.max(1,Math.round(R)),Math.max(1,Math.round(R*1.3)));}for(const[f,c]of[[1.6,C[0]],[1.15,C[1]],[.65,'#fff']]){g.fillStyle=c;g.globalAlpha=f>1.5?.6:1;const R=r*f;for(let j=-Math.floor(R);j<=R;j++){const w=Math.sqrt(R*R-j*j);g.fillRect(Math.round(x-w),Math.round(y+j),Math.round(w*2),1);}}}g.globalAlpha=1;kometen=[];}
  // Namen, Sterne und NEU, sobald ein Held enthüllt ist
  function schilder(sterne){for(const q of leute.slice().sort((p,z)=>p.Y-z.Y)){if(!q.auf||uhr-q.auf<.2)continue;const n=HERO[q.id].name.split(' ').pop();if(sterne)sternreihe(q.r,q.X,q.Y-2,q.r>3?.66:.75,1);schrift(n,q.X*K,(q.Y+(sterne?10:9))*K,HRAR[q.r].t,(q.z>.8?11:9.5)*K);if(q.neu)aufkleber('NEU',q.X+17*q.z/.75,q.Y-50*q.z/.75,-.2,.5,ROT,1);}}
  const ROT=['#c81e34','#ff6a5c','#6e0c22'];

  /* 4. Enthüllung: erst die Seltenen im Takt, dann jeder Epische mit Blitz, Legendäre mit eigenem Auftritt */
  function enthuellung(dt){gruppe0(dt);warte-=dt;const q=reihe.find(x=>!x.auf);
    if(warte<=0){if(!q){if(!ruf||uhr-ruf.t>.55)return start('gruppe');}
      else if(q.r>=3){if(!q.vor){q.vor=1;warte=.6;ruf=null;Klang.play('schild',{v:.8});}else{q.auf=uhr;solo=[q];start(q.r>3?'geheim':'auftritt');return;}}
      else{q.auf=uhr;const C=STUFE[q.r];ring(q.X,q.Y-26,q.r===2?70:34,C[1],{l:.4,w:q.r===2?4:2});funke(q.X,q.Y-26,q.r===2?40:14,[C[1],'#fff'],q.r===2?150:80,{g:30});
        if(q.r===2){warte=.72;ruck=6;blende=.5;blendeC=C[1];for(let k=0;k<3;k++)blitz(q.X+zu(-60,60),0,q.X+zu(-6,6),q.Y-10,C[1]);Klang.play('episch',{v:.7});ruf={q,t:uhr};}else{warte=.17;Klang.play('karte',{v:.9});Klang.play('treffer',{v:.4});}}}
    if(q?.vor&&!q.auf){const u=1-Math.max(0,warte)/.6;g.setTransform(K,0,0,K,0,0);g.globalAlpha=.72*u;g.fillStyle='#0a0418';g.fillRect(0,0,W,H);g.globalAlpha=1;const w=(6+u*u*W*1.3);for(const[f,c,al]of[[1,q.r>3?'#5c5c6c':'#d87a08',.5],[.7,q.r>3?'#e8e8f2':'#ffe680',.8],[.35,'#fff',1]]){g.globalAlpha=al;g.fillStyle=c;g.fillRect(q.X-w*f/2,0,w*f,H);}g.globalAlpha=1;putFig(g,q.id,'idle',0,q.X,q.Y,0,1,q.z/U*(1+u*.35));ruck=Math.max(ruck,u*5);}
    else schilder(0);
    if(ruf){const u=uhr-ruf.t;if(u<1.1){const d=HERO[ruf.q.id],e=weich(u/.14)*(1-weich((u-.95)/.15)),x=X0()+(1-e)*W*.8,C=FC[d.f];g.setTransform(K,0,0,K,0,0);g.fillStyle='#0a0814';g.fillRect(0,H*.05-3,W,(H*.145+6)*weich(e));g.fillStyle=C[1];g.fillRect(0,H*.05,W,H*.145*weich(e));schrift(d.name.toUpperCase(),x*K,(H*.05+21)*K,'#fff',22*K);sternreihe(ruf.q.r,x,H*.05+36,1);}}}
  const X0=()=>W/2;

  /* 5. Die ganze Truppe */
  function gruppe(dt){gruppe0(dt,Math.max(.001,t));if(!hall.gr){hall.gr=1;blende=.8;blendeC='#fff';Klang.play(best>=3?'sieg':'quest',{v:.8});ruck=5;for(let i=0;i<3;i++)ring(W/2,H*.62,W*(.6+i*.35),STUFE[best][1],{l:.5+i*.2,w:4});}
    if(Math.random()<dt*(18+best*16)&&t<6)P.push({x:zu(0,W),y:-3,vx:zu(-14,14),vy:zu(30,70),g:16,l:4,t:0,c:['#ffce4a','#fff3b0',STUFE[best][1],'#ff7a9c','#7df2c0'][Math.random()*5|0],s:Math.random()<.6?2:1});
    schilder(1);const u=weich(t/.25),neu=leute.filter(q=>q.neu).length;schrift(leute.length+' HELDEN',X0()*K,(H*.075)*K,best>=3?RAR[3].t:'#fff',24*K*(1.8-.8*u));if(neu)schrift(neu===1?'Einer davon ist neu':neu+' davon sind neu',X0()*K,(H*.075+14)*K,'#6fdc8a',11*K);
    if(t>1&&Math.sin(uhr*2.2)>-.6)schrift('Tippen zum Fortfahren',X0()*K,(H*.965)*K,'#d8d0f4',10*K);}

  /* Secret: Stille mit Herzschlag, Risse in der Dunkelheit, die Welt zerspringt, dahinter die eigene Kulisse, Nahaufnahme erst als Schatten, dann in Farbe */
  const GF={nyxaria:['#050508','#4a4a58','#ececf4','#ffffff'],elyrion:['#0c0c12','#8c8c9c','#ffffff','#ffffff']},GS={stille:1.7,riss:3.5,nah:5.1,farbe:6.5,licht:8.3,ende:9.1},UB=.855; // UB = Oberkante des unteren Balkens
  let GB={},GI={},risse=[],scherben=[];
  const ladeGeheim=id=>GI[id]||(GI[id]={},Promise.all([window.bild('fx/sec_'+id+'.webp'),window.bild('fx/nah_'+id+'.png')]).then(([k,n])=>Object.assign(GI[id],{k,n})),GI[id]);
  // Kulisse einmal auf das grobe Raster bringen; oben und unten bleibt etwas Rand für die Kamerafahrt
  function kulisse(id){const I=ladeGeheim(id);if(!I.k)return null;if(GB[id])return GB[id];const c=document.createElement('canvas'),z=Math.max((W+4)/I.k.width,(H+36)/I.k.height);c.width=W;c.height=H+36;const q=c.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(I.k,(W-I.k.width*z)/2,(c.height-I.k.height*z)/2,I.k.width*z,I.k.height*z);return GB[id]=c;}
  const dunkel=(im,c)=>{const k='d'+c;if(im[k])return im[k];const e=document.createElement('canvas');e.width=im.width;e.height=im.height;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,e.width,e.height);return im[k]=e;};
  function kulisseMalen(id,fahrt){const k=kulisse(id);b.fillStyle=GF[id][0];b.fillRect(0,0,W,H);if(k)b.drawImage(k,0,-Math.round(36*(1-fahrt)));
    // Stufige Strahlen drehen sich langsam um das Gestirn
    const X=W/2,Y=H*.3+36*(fahrt-.5)*.6;b.fillStyle=GF[id][2];for(let i=0;i<12;i++){const a=i*.5236+uhr*.09,w=i%2?.07:.035;b.globalAlpha=.1+.04*Math.sin(uhr*1.1+i);b.beginPath();b.moveTo(X+Math.cos(a)*44,Y+Math.sin(a)*44);b.lineTo(X+Math.cos(a-w)*H,Y+Math.sin(a-w)*H);b.lineTo(X+Math.cos(a+w)*H,Y+Math.sin(a+w)*H);b.fill();}b.globalAlpha=1;
    for(let i=0;i<(OPT.wenig?12:44);i++){const u=(i*.618+uhr*(.06+i%5*.025))%1,x=(i*53.3+Math.sin(uhr*.8+i)*9+W)%W;px(b,x,H*(1.02-u),i%4?1:2,i%3?GF[id][2]:GF[id][3]);}}
  function machRisse(){risse=[];const X=W/2,Y=H*.42;for(let i=0;i<9;i++){let a=i/9*6.2832+zu(-.2,.2),x=X,y=Y;const p=[[x,y]];while(p.length<16){const d=zu(9,24);a+=zu(-.42,.42);x+=Math.cos(a)*d;y+=Math.sin(a)*d;p.push([x,y]);if(p.length>3&&Math.random()<.42){let A=a+zu(.5,1)*(Math.random()<.5?-1:1),u=x,v=y;const n=[[u,v]];for(let k=0;k<4;k++){u+=Math.cos(A)*zu(6,15);v+=Math.sin(A)*zu(6,15);A+=zu(-.4,.4);n.push([u,v]);}risse.push({p:n,v:p.length/16,l:.25,w:1});}if(x<-20||x>W+20||y<-20||y>H+20)break;}risse.push({p,v:0,l:1,w:2});}}
  function rissMalen(u,C){for(const r of risse){const q=(u-r.v)/r.l;if(q<=0)continue;const n=Math.min(r.p.length,1+Math.ceil(q*(r.p.length-1))),p=r.p.slice(0,n);if(n<2)continue;b.globalAlpha=.3;linie(b,p,C[2],r.w*3+2);b.globalAlpha=1;linie(b,p,C[2],r.w+1);linie(b,p,'#fff',r.w);}}
  function zerspringen(){scherben=[];const Z=22,X=W/2,Y=H*.42;for(let y=0;y<H;y+=Z)for(let x=0;x<W;x+=Z)for(const o of[0,1]){const c=document.createElement('canvas');c.width=c.height=Z;const q=c.getContext('2d');for(let j=0;j<Z;j++){const w=o?j+1:Z-j-1;if(w>0)q.drawImage(low,x+(o?0:j+1),y+j,w,1,o?0:j+1,j,w,1);}const a=Math.atan2(y+Z/2-Y,x+Z/2-X),d=Math.hypot(x-X,y-Y),v=zu(70,210)*(1.3-Math.min(1,d/H));scherben.push({c,x,y,vx:Math.cos(a)*v+zu(-16,16),vy:Math.sin(a)*v-zu(10,70),w:d/H*.22});}}
  function geheim(dt){const x=solo[si],id=GF[x.id]?x.id:'nyxaria',d=HERO[x.id],C=GF[id],X=W/2,Y=H*.42,Z=GS;need([x.id]);
    if(t<Z.riss){b.fillStyle='#040406';b.fillRect(0,0,W,H);const u=t/Z.stille;
      // Sterne fallen langsam in die Mitte
      for(let i=0;i<60;i++){const q=(i*.618+t*.16)%1,a=i*2.4+q*1.2,r=(1-q)**1.3*H*.62;b.globalAlpha=Math.min(1,q*2)*.8;px(b,X+Math.cos(a)*r,Y+Math.sin(a)*r,q>.8?2:1,i%3?C[1]:C[2]);}b.globalAlpha=1;
      for(const[k,s]of[[0,.25],[1,.55],[2,.95],[3,1.25]])if(t>s&&!hall['hz'+k]){hall['hz'+k]=1;Klang.play('wucht',{v:k%2?.75:.5});ring(X,Y,k%2?70:46,C[2],{l:.6,w:k%2?3:2});ruck=Math.max(ruck,k%2?3:1.5);}
      const h=Math.max(0,1-Math.min(...[.25,.55,.95,1.25].map(s=>t>=s?t-s:9))*3);kugeln(X,Y,3+h*7+Math.max(0,t-Z.stille)*7,['#fff',C[2],C[1]]);
      if(t>Z.stille){const q=(t-Z.stille)/(Z.riss-Z.stille);if(!hall.ri){hall.ri=1;machRisse();Klang.play('krit',{v:1});}rissMalen(weich(q)*1.15,C);ruck=Math.max(ruck,1+q*6);for(let k=1;k<5;k++)if(q>k*.2&&!hall['rk'+k]){hall['rk'+k]=1;Klang.play(k%2?'schild':'krit',{v:.6+k*.1});funke(X,Y,14+k*6,[C[2],'#fff'],140,{g:0});}
        if(!OPT.wenig&&Math.random()<dt*7)blitz(X,Y,zu(0,W),Math.random()<.5?0:H,C[2]);}
      ziehen();return;}
    if(!hall.zs){hall.zs=1;zerspringen();blende=1.1;blendeC=C[3];ruck=13;blitze=[];Klang.play('tod_boss',{v:1});Klang.music('titan');for(let i=0;i<4;i++)ring(X,Y,W*(.5+i*.35),i%2?'#fff':C[2],{l:.6+i*.18,w:5});funke(X,Y,90,[C[2],C[3],C[1]],260,{g:40,l:1.4});}
    const s=t-Z.riss,fahrt=weich(s/(Z.ende-Z.riss));kulisseMalen(id,fahrt);
    if(t<Z.nah+.3){for(const q of scherben){const e=Math.max(0,s-q.w),X2=q.x+q.vx*e,Y2=q.y+q.vy*e+150*e*e;if(Y2>H+10||e>1.5)continue;b.globalAlpha=Math.min(1,(1.5-e)*2);b.drawImage(q.c,Math.round(X2),Math.round(Y2));}b.globalAlpha=1;}
    // Alles hinter der Nahaufnahme etwas abdunkeln
    const na=weich((t-Z.nah)/.55),far=weich((t-Z.farbe)/.5);if(na>0){b.globalAlpha=.42*na;b.fillStyle='#040406';b.fillRect(0,0,W,H);b.globalAlpha=1;}
    ziehen();const I=ladeGeheim(id);
    if(na>0&&I.n){// Ein Bildpunkt des Porträts ist immer eine ganze Zahl von Bildschirmpunkten groß; unten sitzt es auf dem Balken auf
      const im=I.n,p=Math.max(1,Math.round(W*K*.92/im.width)),z=p/K,w=im.width*z,h=im.height*z,x0=(id==='nyxaria'?Math.min(0,Math.round(W*K-im.width*p)):Math.round((W*K-im.width*p)/2))/K,y0=Math.round((H*UB-h+(1-na)*H*.5)*K)/K;g.imageSmoothingEnabled=false;
      if(!hall.na){hall.na=1;Klang.play('ulti_'+d.f,{v:.8});ring(X,H*.5,W*.8,C[2],{l:.8,w:4});}
      g.globalAlpha=.55*na;g.drawImage(dunkel(im,C[2]),x0-1.5,y0-1,w+3,h);g.globalAlpha=1;g.drawImage(dunkel(im,'#050507'),x0,y0,w,h);
      if(far>0){const k=Math.max(1,Math.round(im.height*far));g.drawImage(im,0,im.height-k,im.width,k,x0,y0+h-k*z,w,k*z);if(far<1){g.fillStyle='#fff';g.fillRect(x0-6,Math.round(y0+h-k*z)-1,w+12,2);g.fillStyle=C[2];g.fillRect(x0-14,Math.round(y0+h-k*z)+1,w+28,1);}}
      if(far>0&&!hall.fa){hall.fa=1;Klang.play('legendaer');blende=.5;blendeC=C[2];ruck=7;funke(X,H*.55,70,[C[2],C[3],'#fff'],210,{g:30,l:1.3});for(let i=0;i<3;i++)ring(X,H*.5,W*(.6+i*.3),i%2?'#fff':C[2],{l:.6+i*.2,w:4});}}
    // Schwarze Balken und Schrift
    const bal=weich(s/.5);g.fillStyle='#040406';g.fillRect(0,0,W,Math.round(bal*H*.07));const u0=H-bal*H*(1-UB);g.fillRect(0,u0,W,H-u0+1);g.fillStyle=C[2];g.globalAlpha=bal;g.fillRect(0,u0,W,1);g.globalAlpha=1;
    const T=t<Z.farbe?'EIN SECRET ERWACHT':d.name.toUpperCase(),n=Math.floor((t-(t<Z.farbe?Z.riss+.5:Z.farbe+.1))*(t<Z.farbe?16:18));if(n>0)schrift(T.slice(0,n),X*K,H*(t<Z.farbe?.93:.915)*K,t<Z.farbe?C[3]:C[2],(t<Z.farbe?15:24)*K);if(t>Z.farbe+.7)schrift(d.title,X*K,H*.957*K,'#fff',11*K);
    // Zum Schluss bricht das Licht durch
    if(t>Z.licht){const u=weich((t-Z.licht)/(Z.ende-Z.licht));for(const[f2,c,al]of[[1.5,C[1],.4],[1,C[2],.7],[.6,'#fff',1]]){g.globalAlpha=al*u;g.fillStyle=c;const w=u*W*f2;g.fillRect(X-w/2,0,w,H);}g.globalAlpha=1;ruck=Math.max(ruck,u*6);}
    if(t>Z.ende)start('auftritt');}

  /* Der Auftritt: Lichtgestalt fällt herab, landet, bekommt Farbe, zeigt ihre Ulti */
  function auftritt(dt){const x=solo[si],d=HERO[x.id],C=x.r>3?GF[x.id]||GF.nyxaria:FC[d.f],leg=x.r>=3,sec=x.r>3&&GF[x.id]&&kulisse(x.id),X=W/2,B=H*.62,z=2/U;
    const cy=B-54;if(sec)kulisseMalen(x.id,1);else strahlen(X,cy,ftoene(C[1],C[2]),leg?16:12,uhr*.35,92*weich((t-.1)/.4),x.r>3?ftoene('#8c8c9c','#ffffff'):ftoene('#d87a08','#ffe680'),leg?9:0,9-uhr*.5%1);
    const R=W*.4;b.globalAlpha=.55;b.fillStyle=C[0];b.beginPath();b.ellipse(X,B,R,R*.24,0,0,6.3);b.fill();b.globalAlpha=1;oval(b,X,B,R,R*.24,C[2],2);oval(b,X,B,R*.86,R*.206,C[3],1,0,1,7);for(let i=0;i<10;i++){const a=i*.6283+uhr*.5;rune(b,i,X+Math.cos(a)*R*.93,B+Math.sin(a)*R*.222,C[3]);}
    // Schwebende Teilchen der Fraktion
    for(let i=0;i<34;i++){const v=.5+i%5*.16,u=(i*.618+uhr*v*.28)%1,f=d.f,down=f==='wurzel',yy=down?u*H:H*(1-u),xx=(i*73.7+(f==='flut'?Math.sin(uhr*2+i)*6:down?Math.sin(uhr*1.5+i)*14:Math.sin(uhr+i)*5)+W)%W,c=i%3?C[2]:C[3];
      if(f==='flut'&&i%4===0){oval(b,xx,yy,3,3,C[3],1);px(b,xx-1,yy-1,1,'#fff');}else if(f==='licht'&&i%3===0){b.fillStyle=c;const q=Math.sin(uhr*5+i)>0?2:1;b.fillRect(xx-q|0,yy|0,q*2+1,1);b.fillRect(xx|0,yy-q|0,1,q*2+1);}else if(down){b.fillStyle=c;b.fillRect(xx|0,yy|0,Math.sin(uhr*4+i)>0?3:1,2);}else px(b,xx,yy,i%3?1:2,c);}
    if(sec&&!OPT.wenig&&t>.4&&Math.random()<dt*1.6)blitz(zu(0,W),0,zu(0,W),B+zu(-10,20),GF[x.id][2]);
    if(leg&&Math.random()<dt*50)P.push({x:zu(0,W),y:-3,vx:zu(-6,6),vy:zu(40,80),g:20,l:3.5,t:0,c:Math.random()<.5?'#ffce4a':'#fff3b0',s:Math.random()<.5?2:1});
    ziehen();
    // Figur
    const land=.38,fall=t<land?(1-(t/land)**2)*H*.62:0;need([x.id]);
    if(t>=land&&!hall['land'+si]){klang('land'+si,'wucht',{v:.9});ruck=leg?9:6;ring(X,B,W*.7,C[3],{f:.26,l:.5,w:4});ring(X,B,W*.5,C[2],{f:.26,l:.75,w:3});ring(X,cy,W*.8,C[2],{l:.6,w:2});funke(X,B,46,[C[2],C[3],'#fff'],150,{auf:50,g:170});funke(X,B,leg?34:14,['#6a6478','#48424f','#8c8698'],leg?190:120,{auf:90,g:330,l:1.4});
      risse2=[];for(let i=0;i<(leg?11:7);i++){let a=i/(leg?11:7)*6.2832+zu(-.2,.2),x2=X,y2=B;const p=[[x2,y2]];for(let k=0;k<(leg?6:4);k++){a+=zu(-.5,.5);const d=zu(7,17);x2+=Math.cos(a)*d;y2+=Math.sin(a)*d*.3;p.push([x2,y2]);}risse2.push(p);}}
    const gl=t-land;if(gl>0&&gl<1.5&&risse2.length){g.setTransform(K,0,0,K,0,0);g.globalAlpha=Math.min(1,(1.5-gl)*2);for(const p of risse2){const q=p.slice(0,2+Math.min(p.length,gl*40|0));linie(g,q,C[2],3);linie(g,q,'#fff',1);}g.globalAlpha=1;}
    const uu=(t-.95)/.95,ult=uu>0&&uu<1;if(uu>.4&&!hall['ult'+si]){klang('ult'+si,'ulti_'+d.f,{v:.35});ruck=Math.max(ruck,3);funke(X,cy,34,[C[2],C[3]],130,{g:20});ring(X,cy,W*.6,C[3],{l:.5,w:3});}
    const kreis=vorn=>{if(!leg||t<.95||t>2.7)return;const u=(t-.95)/1.75,C2=x.r>3?['#9a9aac','#ffffff']:['#d87a08','#ffe680'];for(let i=0;i<2;i++){const a=u*9+i*3.1416;if((Math.sin(a)>0)!==vorn)continue;g.setTransform(K,0,0,K,0,0);drache(g,X+Math.cos(a)*W*.36,B-10-u*150+Math.sin(a)*12-i*24,Math.cos(a)*.2-.12,-Math.sin(a),C2[0],C2[1],uhr,Math.min(1,u*8,(1-u)*4),1);}};kreis(false);
    g.setTransform(K,0,0,K,0,0);if(ult)putFx(g,'ulti',x.r>3?'sec':d.f,Math.min(.99,Math.max(0,(uu-.25)/.75)),X,B+4,0,2);
    putSchatten(g,x.id,'idle',0,X,B+2,0,z*(1-fall/H));const an2=t<land?'run':ult?'ult':'idle',fr=t<land?.3:ult?uu:(uhr*.5)%1;putFig(g,x.id,an2,fr,X,B+2-fall,0,0,z);const weiss=t<land?1:1-weich((t-land-.12)/.4);if(weiss>0){g.globalAlpha=weiss;putFig(g,x.id,an2,fr,X,B+2-fall,0,1,z);g.globalAlpha=1;}
    kreis(true);
    // Einschlag wie im Manga: für einen Wimpernschlag kehren sich alle Farben um
    if(leg&&!OPT.wenig&&t>=land&&t<land+.07){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W*K,H*K);g.globalCompositeOperation='source-over';g.setTransform(K,0,0,K,0,0);}
    if(t<land)for(let i=0;i<5;i++)P.push({x:X+zu(-24,24),y:B-fall-zu(20,110),vx:0,vy:-60,g:0,l:.3,t:0,c:i%2?'#fff':C[3],s:2});
    // Namensband
    const q=weich((t-.6)/.28);if(q>0){const y=Math.round(H*.735),h=46,rx=(1-q)*W;g.fillStyle='#0a0814';g.fillRect(Math.round(rx),y-3,W,h+6);g.fillStyle=C[1];g.fillRect(Math.round(rx),y,W,h);g.fillStyle=C[0];g.fillRect(Math.round(rx),y+3,W,h-6);g.fillStyle=C[2];for(let i=0;i<5;i++)g.fillRect(Math.round(rx+(i*61+uhr*90)%(W+50)-50),y+(i*11)%h,34,1);
      const S=K,Xx=(X+rx)*S;schrift(d.name.toUpperCase(),Xx,(y+20)*S,'#fff',Math.min(24,W*.9/Math.max(6,d.name.length)*1.7)*S);schrift(d.title+' · '+FACTION[d.f].el,Xx,(y+36)*S,C[3],11*S);
      const im=HRAR[x.r].name.toUpperCase();schrift(im,X*S,(H*.085)*S,HRAR[x.r].t,(x.r>3?34:leg?25:21)*S*(1+.6*(1-weich((t-.6)/.2))));
      // Sterne schlagen nacheinander ein, in gerader Reihe und im selben Raster wie die Figur
      const ns=anzahlSterne(x.r),sz=Math.max(1,Math.round(1.5*K))/K,ab=Math.min(17*sz+1,(W-24)/ns),kl=17*sz>ab+3,z2=kl?Math.max(1,Math.floor(ab/17*K))/K:sz;for(let i=0;i<ns;i++){const u=(t-.95-i*.12)/.14;if(u<=0)continue;const sx=X+(i-(ns-1)/2)*ab,sy=H*.085+27;klang('st'+si+i,'karte',{v:.8});if(u>=1&&!hall['sf'+si+i]){hall['sf'+si+i]=1;funke(sx,sy,12,x.r>3?['#c8c8d4','#fff']:['#ffe680','#fff'],80);ruck=Math.max(ruck,2);}
        const gross=u<.35?3:u<.7?2:1;pixelstern(sx,sy-(u<1?(1-u)*10:0),z2*gross,x.r,0,u>4?((t*.7-i*.12)%2.4)*2.2:-1,u<1?.9:Math.max(0,1-(u-1)*.8));}
      // Aufkleber schräg über der rechten Ecke des Namens
      const au=(t-1.45)/.2;if(au>0){g.setTransform(1,0,0,1,0,0);g.font=`${Math.round(Math.min(24,W*.9/Math.max(6,d.name.length)*1.7)*S)}px "Evermyth",monospace`;const nb=g.measureText(d.name.toUpperCase()).width/S;klang('neu'+si,x.neu?'krit':'karte',{v:.55});if(!hall['nf'+si]&&au>=1){hall['nf'+si]=1;ruck=Math.max(ruck,2);}
        aufkleber(x.neu?'NEU!':'DOPPELT',Math.min(W-(x.neu?24:32),X+nb/2+4),y-(x.neu?12:14),-.2,au<1?2.4-1.4*au:1+.04*Math.sin(uhr*5),x.neu?['#c81e34','#ff6a5c','#6e0c22']:['#5a4a94','#9a86dc','#2c2258'],Math.min(1,au*2));}
      if(t>1.6&&!x.neu)schrift('Gut für die Fusion',X*S,(y+h+14)*S,'#cfc0ff',10*S);}
    if(L.length<2&&t>1.9&&Math.sin(uhr*2.2)>-.6)schrift('Tippen zum Fortfahren',X*K,(H*.955)*K,'#aca3da',10*K);
    if(L.length>1&&t>4)weiter();}
  // Pixelsterne aus ui/: ein Sternpixel liegt immer auf ganzen Bildschirmpixeln, z = Größe eines Sternpixels in Einheiten
  const STB={};for(const n of['gold','gold_k','secret','secret_k'])window.bild('ui/st_'+n+'.png').then(im=>STB[n]=im);
  const weiss=im=>{if(im.w8)return im.w8;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);return im.w8=c;};
  const anzahlSterne=r=>r>3?6:r+2;
  function pixelstern(x,y,z,r,klein,glanz=-1,hell=0){const im=STB[(r>3?'secret':'gold')+(klein?'_k':'')];if(!im)return;const q=Math.max(1,Math.round(z*K)),X=Math.round(x*K-im.width*q/2),Y=Math.round(y*K-im.height*q/2);g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(im,X,Y,im.width*q,im.height*q);
    if(hell>0){g.globalAlpha*=hell;g.drawImage(weiss(im),X,Y,im.width*q,im.height*q);}
    if(glanz>=0&&glanz<1){const s=[0,1,2,1,0][glanz*5|0],cx=X+5*q,cy=Y+4*q;g.fillStyle='#fff';for(let i=-s-1;i<=s+1;i++){g.fillRect(cx+i*q,cy,q,q);g.fillRect(cx,cy+i*q,q,q);}}g.restore();}
  function sternreihe(r,x,y,z,klein){const n=anzahlSterne(r),im=STB.gold_k,w=(klein?10:16)*Math.max(1,Math.round(z*K))/K;for(let i=0;i<n;i++)pixelstern(x+(i-(n-1)/2)*w,y,z,r,klein);}
  function aufkleber(s,x,y,w,z,[c,hell,dunkel],al){g.globalAlpha=al;const p=15*K;g.setTransform(1,0,0,1,0,0);g.font=`${Math.round(p)}px "Evermyth",monospace`;const b2=Math.round(g.measureText(s).width/K)+12,h2=18,co=Math.cos(w)*z,si2=Math.sin(w)*z;g.setTransform(co*K,si2*K,-si2*K,co*K,x*K,y*K);
    const q=(X,Y,B2,H2,f)=>{g.fillStyle=f;g.fillRect(X,Y,B2,H2);},a=-b2/2,o=-h2/2;q(a-1,o+3,b2+2,h2,'rgba(10,8,20,.55)');q(a-2,o,b2+4,h2,'#0a0814');q(a,o-2,b2,h2+4,'#0a0814');q(a,o,b2,h2,c);q(a,o,b2,2,hell);q(a,o,2,h2,hell);q(a,o+h2-2,b2,2,dunkel);q(a+b2-2,o,2,h2,dunkel);
    g.setTransform(co,si2,-si2,co,x*K,y*K);g.textAlign='center';g.lineJoin='round';g.lineWidth=p*.24;g.strokeStyle='#0a0814';g.strokeText(s,0,p*.34);g.fillStyle='#fff';g.fillText(s,0,p*.34);g.globalAlpha=1;g.setTransform(K,0,0,K,0,0);}
  function schrift(s,x,y,c,p){g.setTransform(1,0,0,1,0,0);g.font=`${Math.round(p)}px "Evermyth",monospace`;g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';g.lineWidth=Math.max(3,p*.24);g.strokeStyle='#0a0814';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y);g.setTransform(K,0,0,K,0,0);}

  // Grobes Bild auf den Bildschirm bringen, mit Wackeln
  function ziehen(){const s=ruck>.3&&!calm&&!OPT.wenig?ruck:0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#040406';g.fillRect(0,0,W*K,H*K);kam();g.translate(Math.round(Math.sin(uhr*41)*s*K*.5)/K,Math.round(Math.cos(uhr*53)*s*K*.5)/K);g.imageSmoothingEnabled=false;g.drawImage(low,0,0);g.setTransform(K,0,0,K,0,0);}
  function vorne(dt){kam();P=P.filter(p=>(p.t+=dt)<p.l);for(const p of P){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;px(g,p.x,p.y,p.t>p.l*.7?1:p.s,p.c);}
    ringe=ringe.filter(q=>(q.t+=dt)<q.l);for(const q of ringe){const e=q.t/q.l,R=q.r*(1-(1-e)**3);oval(g,q.x,q.y,R,R*q.f,q.c,Math.max(1,Math.round(q.w*(1-e))),0,1,e>.6?5:0);}
    blitze=blitze.filter(q=>(q.t+=dt)<q.l);for(const q of blitze){linie(g,q.pts,q.c,3);linie(g,q.pts,'#fff',1);}
    g.setTransform(K,0,0,K,0,0);if(blende>.02){g.globalAlpha=Math.min(1,blende)*(OPT.wenig?.3:1);g.fillStyle=blendeC;g.fillRect(0,0,W,H);g.globalAlpha=1;}blende=Math.max(0,blende-dt*(blende>.6?2.4:3));ruck=Math.max(0,ruck-dt*14);}

  let start=p=>{ph=p;t=0;cam={z:1,x:W/2,y:H/2};if(p==='geheim'){for(const k of['hz0','hz1','hz2','hz3','ri','rk1','rk2','rk3','rk4','zs','na','fa'])delete hall[k];P=[];ringe=[];blitze=[];scherben=[];blende=0;ruck=0;Klang.duck(3.4);}if(p==='auftritt'){P=[];ringe=[];blitze=[];blende=1.25;blendeC='#fff';const x=solo[si];Klang.play(x.r>=3?'legendaer':x.r===2?'episch':'enthuellt');}
    if(p==='einschlag'){P=[];ringe=[];blitze=[];aufstellen();}if(p==='enthuellung'){warte=.25;P=[];}if(p==='gruppe'){ruf=null;box.querySelector('#rskip').hidden=true;}};
  function weiter(){if(eilig){if(eilig.length){solo=[eilig.shift()];return start('geheim');}eilig=null;P=[];ringe=[];blitze=[];return start('gruppe');}
    if(L.length>1){hall['land0']=0;for(const k of Object.keys(hall))if(/^(land|ult|st|sf|neu|nf)\d/.test(k))delete hall[k];blende=.9;blendeC='#fff';return start('enthuellung');}ende();}
  function ende(){if(!an)return;an=false;lt=null;glut={};leute=[];box.hidden=true;P=[];sc=wi=null;const f=fertig;fertig=null;f&&f();}
  function bild(T){if(!an)return;requestAnimationFrame(bild);if(!tk(T))return;const dt=Math.min(.05,last?(T-last)/1000:0);last=T;t+=dt;uhr+=dt;
    if(ph==='oeffnen'){oeffnen(dt);if(an&&ph==='oeffnen')ziehen();}else if(ph==='tunnel'){tunnel(dt);if(ph==='tunnel')ziehen();}else if(ph==='einschlag')einschlag(dt);else if(ph==='enthuellung')enthuellung(dt);else if(ph==='gruppe')gruppe(dt);else if(ph==='geheim')geheim(dt);else if(ph==='auftritt')auftritt(dt);if(an&&g)vorne(dt);}
  function tipp(){if(!an)return;if(ph==='oeffnen'&&t>.25)start(L.length>1?'tunnel':best>3?'geheim':'auftritt');else if(ph==='geheim'){if(t>1)start('auftritt');}else if(ph==='tunnel'&&t>.3){blende=1.2;blendeC='#fff';start(L.length>1?'einschlag':'auftritt');}
    else if(ph==='einschlag'&&t>.3){reihe.forEach(q=>q.da=q.da||uhr);start('enthuellung');}else if(ph==='enthuellung'){reihe.forEach(q=>{if(!q.auf&&q.r<3)q.auf=uhr;});warte=Math.min(warte,.05);}
    else if(ph==='gruppe'){if(t>.6)ende();}else if(ph==='auftritt'){if(t<1.9){if(t>.45){t=1.95;for(let i=0;i<5;i++)hall['st'+si+i]=1;}}else weiter();}}
  // Überspringen führt zum Gruppenbild. Nur ein Secret, den man noch nicht gesehen hat, bekommt vorher seinen Auftritt (eilig = noch offene Secrets)
  let eilig=null;
  function zumBild(){if(ph==='gruppe')return ende();if(!leute.length)aufstellen();const G=ph==='geheim'||eilig?[]:leute.filter(q=>q.r>3&&!q.auf);leute.forEach(q=>{q.da=q.da||uhr;q.auf=q.auf||uhr;});eilig=null;if(G.length){eilig=G;solo=[G.shift()];return start('geheim');}P=[];ringe=[];blitze=[];start('gruppe');}
  // L = gezogene Helden {id,r,neu}
  function play(l,f){L=l;fertig=f;best=Math.max(...l.map(x=>x.r));solo=l;si=0;leute=[];reihe=[];kometen=[];ruf=null;stufe=0;hall={};eilig=null;P=[];ringe=[];blitze=[];blende=0;ruck=0;last=0;uhr=0;an=true;
    box=document.querySelector('#ritual');cv=document.querySelector('#rc');box.hidden=false;mass();box.onclick=tipp;const s=box.querySelector('#rskip');s.hidden=l.length<2;s.onclick=e=>{e.stopPropagation();zumBild();};
    need(l.map(x=>x.id));l.forEach(x=>x.r>3&&GF[x.id]&&ladeGeheim(x.id));if(calm){if(l.length>1)zumBild();else{start('auftritt');t=1.95;}blende=0;}else{Klang.play('ritual');Klang.duck(1);start('oeffnen');}requestAnimationFrame(bild);}
  return{play,tipp,get an(){return an;},get ph(){return ph;},set ph(v){start(v);},get t(){return t;}};
})();
