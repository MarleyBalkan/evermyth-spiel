// Bilder laden und zeichnen: Figuren (fig/), Gegenstände und Symbole (bild/), dazu die zehn Schauplätze.
// Grafik: fps = 30 oder 60, wenig = Effekte reduziert (beides in den Einstellungen)
const OPT={fps:60,wenig:false};
// Taktgeber: jede Schleife fragt hier, ob das nächste Bild schon dran ist
const takt=()=>{let l=-1e9;return t=>{const d=1000/OPT.fps;if(t-l<d-2)return false;l=t-l>d*3?t:t-((t-l)%d>d-2?0:(t-l)%d);return true;};};
const cache={},urls={},SHEET={},FIG={};let SYMIMG=null;
const SYM=["gold","essenz","kristall","schluessel","waffe","helm","ruestung","ring","schild","kampf","bogen","herz","helden","portal","dungeon","amboss","truhe","stern","sternleer","sternbunt","glut","flut","wurzel","grab","licht","ton","tonaus","schloss","zahnrad"];
async function bild(src){const im=new Image();try{im.src=URL.createObjectURL(await(await fetch(src)).blob());}catch(e){im.src=src;}await im.decode().catch(()=>new Promise(r=>{im.onload=im.onerror=r;}));return im;}
const FX={};
async function loadBase(){const[m,c,e]=await Promise.all([fetch('figur/figuren.json').then(r=>r.json()),bild('bild/symbole.png'),fetch('fx/effekte.json').then(r=>r.json())]);
  await Promise.all([...Object.keys(e).map(async n=>{FX[n]={...e[n],im:await bild('fx/'+n+'.png')};}),ladeWelten()]);
  Object.assign(FIG,m);setU(1);SYMIMG=c;}
/* ---------- Figuren: gemalte Einzelbilder, 96 x 96. Nichts wird gedreht, gestreckt oder weichgerechnet.
   pose/<id>.png enthält oben (Zellen 128 x 128) Lauf, Angriff und Treffer, darunter ab Zeile 128 die 8 Standbilder (96 x 96). Ein Figurenpixel liegt immer auf ganzen Bildschirmpixeln. ---------- */
let U=.5;const ganz=q=>Math.max(1,Math.round(q)); // U = Einheiten je Figurenpixel
function setU(K){U=1/K;for(const id in FIG){const f=FIG[id];f.z=f.boss?2:1;f.top=Math.min(f.boss?88:f.s?72:74,f.ay-f.y)*U*f.z;f.sb=Math.min(f.boss?63:26,Math.max(f.boss?38:15,f.fuss*.5+(f.boss?6:3)))*U*f.z;}}
let uhr=0;// Kennung mit Aussehen: nekra@3 = Nekra nach drei Fusionen. Ab 1 leuchten die Augen, bei 5 das ewige Aussehen
const nurId=id=>{const i=id.indexOf('@');return i<0?id:id.slice(0,i);},blick=id=>{const i=id.indexOf('@');return i<0?0:+id.slice(i+1)>=5?5:1;};
// Ewige Helden haben eigene Bilder unter id_e; solange es keine gibt, werden die normalen umgefärbt
const bildId=wer=>{const id=nurId(wer);return blick(wer)===5&&FIG[id+'_e']?id+'_e':id;};
const need=ids=>Promise.all([...new Set(ids.map(bildId))].map(id=>{if(!FIG[id])return;const s=SHEET[id]||(SHEET[id]={});if(!s.p){s.p=bild('figur/'+id+'.png').then(im=>{s.im=im;});bild('pose/'+id+'.png').then(im=>{if(im.height>200)s.st=im;if(FIG[id].p&&im.width)s.po=im;});}return s.p;}));
const LICHT={glut:['#ffd24a','#ff5a2c'],flut:['#c8ffff','#2cc8ff'],wurzel:['#f0ff9a','#7cf03c'],grab:['#ffc8ff','#d850ff'],licht:['#ffffff','#ffd84a']};
const EWIG={glut:['#1c0414','#8a0c44','#ff4a5a','#ffe0b0'],flut:['#040c30','#0c4a9c','#30dcec','#f0ffff'],wurzel:['#04201c','#0c7c60','#58f0a4','#fcffd0'],grab:['#12041e','#5c10a4','#f054e4','#ffecff'],licht:['#2c1408','#c07818','#ffe070','#ffffff']};
const POSEN=['aus','hieb','ulti','treff','l1','l2'];
// Rohbild einer Haltung im Originalraster, mit leuchtenden Augen oder ewigem Aussehen
const roh=new Map();
function rohbild(id,b,fr){const s=SHEET[id],st=fr&&fr[0]==='i'?+fr[1]:-1;if(st>=0&&!s.st)fr=null;if(!b&&!fr)return s.im;const k=id+b+(fr||''),da=roh.get(k);if(da)return da;const F=FIG[id],c=document.createElement('canvas');c.width=fr&&st<0?128:F.w;c.height=fr&&st<0?128:F.h;const g=c.getContext('2d',{willReadFrequently:true});
  if(fr&&st>=0)g.drawImage(s.st,st*96,128,96,96,0,0,96,96);else if(fr)g.drawImage(s.po,F.p[fr][0]*128,0,128,128,0,0,128,128);else g.drawImage(s.im,0,0);const f=HERO[id]?.f;
  if(b&&f){const hx=q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16));if(b===5){const d=g.getImageData(0,0,c.width,c.height),a=d.data,R=EWIG[f].map(hx),W=c.width,H=c.height,al=new Uint8Array(W*H);
      for(let i=0;i<W*H;i++){const o=i*4;if(a[o+3]<128)continue;al[i]=1;const L=(a[o]*.3+a[o+1]*.59+a[o+2]*.11)/255;if(L<.06)continue;const mx=Math.max(a[o],a[o+1],a[o+2]),sat=(mx-Math.min(a[o],a[o+1],a[o+2]))/mx,q=Math.min(2.999,Math.pow(L,.85)*3.2),n=q|0,t=q-n,m=.42+.34*(1-sat)*(L<.75?1:.4);for(let j=0;j<3;j++)a[o+j]=a[o+j]*(1-m)+(R[n][j]*(1-t)+R[n+1][j]*t)*m;}
      const[h1,h2]=LICHT[f].map(hx);for(const[C,ring]of[[h1,1],[h2,2]]){const neu=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(al[i])continue;if((x&&al[i-1]===ring)||(x<W-1&&al[i+1]===ring)||(y&&al[i-W]===ring)||(y<H-1&&al[i+W]===ring))neu.push(i);}for(const i of neu){al[i]=ring+1;const o=i*4;a[o]=C[0];a[o+1]=C[1];a[o+2]=C[2];a[o+3]=ring===1?255:120;}}g.putImageData(d,0,0);}
    if((!fr||st>=0&&st!==6)&&F.au){const[h,m]=LICHT[f],ab=st>=0&&.5-.5*Math.cos(st*.7854-.7)>.5?1:0;for(const[x,y0]of F.au){const y=y0+ab;g.fillStyle=m;g.globalAlpha=.55;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);g.globalAlpha=1;g.fillStyle=h;g.fillRect(x,y,1,1);}}}
  roh.set(k,c);return c;}
// Welches Bild gehört zu Bewegung an im Moment t? z1 bis z3 und l3 sind Zwischenbilder, fehlen sie, springt das Nachbarbild ein
function haltungsbild(an,t,F){const p=F.p||{},da=(...L)=>L.find(n=>p[n])||null;let n=null;
  if(an==='run')n=p.l3?['l1','l3','l2','l3'][Math.floor(t*4)%4]:da(Math.floor(t*4)%2?'l2':'l1');
  else if(an==='atk')n=t<.06?null:t<.2?da('z1','aus'):t<.41?da('aus'):t<.49?da('z2','hieb'):t<.7?da('hieb'):t<.88?da('z3'):null;
  else if(an==='ult')n=t<.06?null:t<.18?da('z1','aus'):t<.46?da('aus'):t<.53?da('z2','ulti','hieb'):t<.86?da('ulti','hieb'):t<.95?da('z3'):null;
  else if(an==='hit')n=t<.8?da('treff'):null;else if(an==='die')n=da('treff');
  return n||'i'+(an==='idle'?Math.floor(t*8)%8:0);}
// Vergrößerte Fassung, immer ganzzahlig. weg = 0..7: so weit ist die Figur schon in Pixel zerfallen
const fertig=new Map();
function fassung(id,q,flip,white,b=0,fr=null,weg=0){const k=id+b+(fr||'')+'|'+q+(flip?'l':'')+(white?'w':'')+(weg||'');let c=fertig.get(k);if(c){fertig.delete(k);fertig.set(k,c);return c;}
  const im=rohbild(id,b,fr);c=document.createElement('canvas');c.width=im.width*q;c.height=im.height*q;const g=c.getContext('2d');g.imageSmoothingEnabled=false;if(flip){g.translate(c.width,0);g.scale(-1,1);}g.drawImage(im,0,0,c.width,c.height);
  if(white){g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';}
  if(weg)for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const z=Math.sin(x*12.99+y*78.23)*43758.5;if(z-Math.floor(z)<weg/8+(y/im.height-.5)*-.3)g.clearRect(x*q,y*q,q,q);}
  fertig.set(k,c);if(fertig.size>900)fertig.delete(fertig.keys().next().value);return c;}
const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},rampe=(t,P)=>{for(let i=1;i<P.length;i++)if(t<=P[i][0]){const[a,x]=P[i-1],[b,y]=P[i];return x+(y-x)*weich((t-a)/(b-a));}return P[P.length-1][1];};
// Weg der ganzen Figur in ihren eigenen Pixeln: vor = nach vorn, auf = in die Höhe
function pose(an,t,F){const R=(...P)=>Math.round(rampe(t,P)),B=F.boss?.5:1,s=F.s?3+Math.round(1.6*Math.sin(t*6.2832)):0;
  if(an==='run')return{vor:0,auf:s+(Math.floor(t*4)%2?2:0)};
  if(an==='atk')return{vor:Math.round(R([0,0],[.3,-4],[.41,-4],[.49,9],[.7,7],[1,0])*B),auf:F.s?3:0};
  if(an==='ult')return{vor:Math.round(R([0,0],[.44,-3],[.54,8],[.8,6],[1,0])*B),auf:(F.s?3:0)+Math.round(R([0,0],[.18,0],[.42,14],[.53,0],[1,0])*B)};
  if(an==='hit')return{vor:Math.round(R([0,0],[.2,-5],[1,0])*B),auf:F.s?3:0};
  if(an==='die')return{vor:Math.round(-9*weich(t*1.6)*B),auf:Math.round(7*Math.sin(Math.min(1,t*1.8)*Math.PI)),weg:Math.max(0,Math.min(7,Math.floor((t-.3)*11.5)))};
  return{vor:0,auf:s};}
// Figur mit dem Standpunkt auf (x,y) in Einheiten von g; t = Fortschritt der Bewegung. z*U*Maßstab wird auf ganze Bildschirmpixel gerundet
function putFig(g,wer,an,t,x,y,links,white,z=1){const id=bildId(wer),b=id.endsWith('_e')?0:blick(wer),F=FIG[id],s=SHEET[id];if(!F||!s||!s.im)return;let fr=haltungsbild(an,t,F);if(fr[0]!=='i'&&!s.po)fr='i0';
  const T=g.getTransform(),q=ganz(z*U*F.z*Math.abs(T.a||1)),flip=!!links!==!!F.li,P=pose(an,t,F),gr=fr[0]==='i'?0:1,c=fassung(id,q,flip,white,b,fr,P.weg||0),d=links?-1:1,w=c.width/q,ax=F.ax+gr*16;
  const X=Math.round(T.a*x+T.e)+(d*P.vor-(flip?w-ax:ax))*q,Y=Math.round(T.d*y+T.f)-(P.auf+F.ay+gr*26)*q;
  g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(c,X,Y);g.restore();}
// Schatten am Boden: eine Ellipse aus ganzen Figurenpixeln
function putSchatten(g,wer,an,t,x,y,links,z=1){const id=bildId(wer),F=FIG[id];if(!F||!SHEET[id]?.im)return;const T=g.getTransform(),q0=ganz(z*U*Math.abs(T.a||1)),q=q0*F.z,P=pose(an,t,F),d=links?-1:1,R=Math.max(6,Math.round(F.sb/U/F.z*(1-Math.max(0,P.auf-(F.s?3:0))*.03)*(F.s?.8:1))),H=Math.max(2,Math.round(R*.2)),X=Math.round(T.a*x+T.e)+d*P.vor*q,Y=Math.round(T.d*y+T.f)-q;
  g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(12,8,26,.45)';for(let j=-H;j<=H;j++){const w=Math.round(R*Math.sqrt(1-(j/(H+.5))**2));g.fillRect(X-w*q,Y+j*q,w*2*q,q);}g.restore();}
// Effekt n in der Farbe der Fraktion f, t von 0 bis 1
function putFx(g,n,f,t,x,y,flip,z=1){const E=FX[n];if(!E||E.z[f]===undefined)return;const k=Math.min(E.n-1,Math.max(0,Math.floor(t*E.n))),T=g.getTransform(),q=ganz(z*U*Math.abs(T.a||1));g.save();g.setTransform(flip?-q:q,0,0,q,Math.round(T.a*x+T.e),Math.round(T.d*y+T.f));g.imageSmoothingEnabled=false;g.drawImage(E.im,k*E.w,E.z[f]*E.h,E.w,E.h,-E.x,-E.y,E.w,E.h);g.restore();}
const aus=(im,x,y,w,h,W=w,H=h,dx=0,dy=0)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(im,x,y,w,h,dx,dy,w,h);return c.toDataURL();};
// Ganze Figur, Porträt, Symbol, Ausrüstung
const spriteURL=id=>'figur/'+id+'.png',kopfURL=id=>'kopf/'+id+'.png',PLATZ={stern:'ui/stern.png',waffe:'ui/k_waffe.png',helm:'ui/k_helm.png',ruestung:'ui/k_ruestung.png',ring:'ui/k_ring.png'};
const iconURL=n=>PLATZ[n]||urls['i'+n]||(urls['i'+n]=aus(SYMIMG,SYM.indexOf(n)*24,0,24,24));
const itemURL=i=>'gear/'+i.slot+'_'+i.set+'.png';
const icon=n=>{if(cache[n])return cache[n];const c=document.createElement('canvas');c.width=c.height=12;const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(SYMIMG,SYM.indexOf(n)*24,0,24,24,0,0,12,12);return cache[n]=c;};
