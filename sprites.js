// Bilder laden und zeichnen: Figuren (fig/), Gegenstände und Symbole (bild/), dazu die zehn Schauplätze.
// Grafik: fps = 30 oder 60, wenig = Effekte reduziert (beides in den Einstellungen)
const OPT={fps:60,wenig:false,scharf:4}; // scharf = höchste Auflösung des Kampfes, sinkt von selbst auf langsamen Geräten (ui.js, bremse)
// Taktgeber: jede Schleife fragt hier, ob das nächste Bild schon dran ist. Er misst, wie schnell der Bildschirm ist, und nimmt jedes n-te Bild.
// So liegen alle Bilder gleich weit auseinander: 60 Hz -> 60, 90 Hz -> 90, 120 Hz -> 60, 144 Hz -> 72 Bilder je Sekunde (bei „30 FPS“ entsprechend weniger).
const takt=()=>{let alt=0,c=0,n=1,D=[];return t=>{const d=t-alt;alt=t;if(d>2&&d<400){D.push(d);if(D.length>=16){D.sort((a,b)=>a-b);n=Math.max(1,Math.floor(1000/D[8]/OPT.fps+.12));D=[];}}if(++c<n&&d<24)return false;c=0;return true;};}; // Kommt ein Bild ohnehin spät (ab 24 ms), wird nie noch eines ausgelassen
const cache={},urls={},SHEET={},FIG={};let SYMIMG=null,FLUSS={};
const SYM=["gold","essenz","kristall","schluessel","waffe","helm","ruestung","ring","schild","kampf","bogen","herz","helden","portal","dungeon","amboss","truhe","stern","sternleer","sternbunt","glut","flut","wurzel","grab","licht","ton","tonaus","schloss","zahnrad"];
async function bild(src){const im=new Image();try{im.src=URL.createObjectURL(await(await fetch(src)).blob());}catch(e){im.src=src;}await im.decode().catch(()=>new Promise(r=>{im.onload=im.onerror=r;}));return im;}
const FX={};
async function loadBase(){const[m,c,e,f]=await Promise.all([fetch('figur/figuren.json').then(r=>r.json()),bild('bild/symbole.png'),fetch('fx/effekte.json').then(r=>r.json()),fetch('figur/fluss.json').then(r=>r.json()).catch(()=>({}))]);FLUSS=f;
  await Promise.all([...Object.keys(e).map(async n=>{FX[n]={...e[n],im:await bild('fx/'+n+'.png')};}),ladeWelten()]);
  Object.assign(FIG,m);setU(1);SYMIMG=c;}
/* ---------- Figuren: gemalte Einzelbilder, 96 x 96. Nichts wird gedreht, gestreckt oder weichgerechnet.
   pose/<id>.png enthält oben (Zellen 128 x 128) Lauf, Angriff und Treffer, darunter ab Zeile 128 die 16 Standbilder (96 x 96, zwei Reihen zu 8). Ein Figurenpixel liegt immer auf ganzen Bildschirmpixeln. ---------- */
let U=.5;const ganz=q=>Math.max(1,Math.round(q)); // U = Einheiten je Figurenpixel
function setU(K){U=1/K;for(const id in FIG){const f=FIG[id];f.z=f.boss?2:1;f.top=Math.min(f.boss?88:f.s?72:74,f.ay-f.y)*U*f.z;f.sb=Math.min(f.boss?63:26,Math.max(f.boss?38:15,f.fuss*.5+(f.boss?6:3)))*U*f.z;}}
let uhr=0;// Kennung mit Aussehen: nekra@3 = Nekra nach drei Fusionen. Ab 1 leuchten die Augen, bei 5 das ewige Aussehen
const nurId=id=>{const i=id.indexOf('@');return i<0?id:id.slice(0,i);},blick=id=>{const i=id.indexOf('@');return i<0?0:+id.slice(i+1)>=5?5:1;};
// Ewige Helden haben eigene Bilder unter id_e; solange es keine gibt, werden die normalen umgefärbt
const bildId=wer=>{const id=nurId(wer);return blick(wer)===5&&FIG[id+'_e']?id+'_e':id;};
const need=ids=>Promise.all([...new Set(ids.map(bildId))].map(id=>{if(!FIG[id])return;const s=SHEET[id]||(SHEET[id]={});if(!s.p){s.p=bild('figur/'+id+'.png').then(im=>{s.im=im;});bild('pose/'+id+'.png').then(im=>{if(im.height>200)s.st=im;if(FIG[id].p&&im.width)s.po=im;});}return s.p;}));
const LICHT={glut:['#ffd24a','#ff5a2c'],flut:['#c8ffff','#2cc8ff'],wurzel:['#f0ff9a','#7cf03c'],grab:['#ffc8ff','#d850ff'],licht:['#ffffff','#ffd84a'],sec:['#ffffff','#b4b4c4']};
const EWIG={glut:['#1c0414','#8a0c44','#ff4a5a','#ffe0b0'],flut:['#040c30','#0c4a9c','#30dcec','#f0ffff'],wurzel:['#04201c','#0c7c60','#58f0a4','#fcffd0'],grab:['#12041e','#5c10a4','#f054e4','#ffecff'],licht:['#2c1408','#c07818','#ffe070','#ffffff'],sec:['#050508','#4c4c58','#dcdce6','#ffffff']};
// Rohbild einer Haltung im Originalraster, mit leuchtenden Augen oder ewigem Aussehen
const roh=new Map();
function rohbild(id,b,fr){const s=SHEET[id],st=fr&&fr[0]==='i'?+fr.slice(1):-1;if(st>=0&&!s.st)fr=null;if(!b&&!fr)return s.im;const k=id+b+(fr||''),da=roh.get(k);if(da)return da;const F=FIG[id],c=document.createElement('canvas');c.width=fr&&st<0?128:F.w;c.height=fr&&st<0?128:F.h;const g=c.getContext('2d',{willReadFrequently:true});
  if(fr&&st>=0)g.drawImage(s.st,st%8*96,128+(st>>3)*96,96,96,0,0,96,96);else if(fr)g.drawImage(s.po,F.p[fr][0]*128,0,128,128,0,0,128,128);else g.drawImage(s.im,0,0);const f=HERO[id]?.f;
  if(b&&f){const hx=q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16));if(b===5){const d=g.getImageData(0,0,c.width,c.height),a=d.data,R=EWIG[f].map(hx),W=c.width,H=c.height,al=new Uint8Array(W*H);
      for(let i=0;i<W*H;i++){const o=i*4;if(a[o+3]<128)continue;al[i]=1;const L=(a[o]*.3+a[o+1]*.59+a[o+2]*.11)/255;if(L<.06)continue;const mx=Math.max(a[o],a[o+1],a[o+2]),sat=(mx-Math.min(a[o],a[o+1],a[o+2]))/mx,q=Math.min(2.999,Math.pow(L,.85)*3.2),n=q|0,t=q-n,m=.42+.34*(1-sat)*(L<.75?1:.4);for(let j=0;j<3;j++)a[o+j]=a[o+j]*(1-m)+(R[n][j]*(1-t)+R[n+1][j]*t)*m;}
      const[h1,h2]=LICHT[f].map(hx);for(const[C,ring]of[[h1,1],[h2,2]]){const neu=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(al[i])continue;if((x&&al[i-1]===ring)||(x<W-1&&al[i+1]===ring)||(y&&al[i-W]===ring)||(y<H-1&&al[i+W]===ring))neu.push(i);}for(const i of neu){al[i]=ring+1;const o=i*4;a[o]=C[0];a[o+1]=C[1];a[o+2]=C[2];a[o+3]=ring===1?255:120;}}g.putImageData(d,0,0);}
    if((!fr||st>=0&&st!==12&&st!==13)&&F.au){const[h,m]=LICHT[f];for(const[x,y0]of F.au){const y=y0+(st>=0&&Math.cos(st*.3927-.9*(F.ay-y0)/(F.ay-F.y))<0?1:0);g.fillStyle=m;g.globalAlpha=.55;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);g.globalAlpha=1;g.fillStyle=h;g.fillRect(x,y,1,1);}}}
  roh.set(k,c);return c;}
/* Gleitende Bewegung: zwischen zwei Posen A und B zieht ein weiches Verschiebungsfeld (figur/fluss.json, gebaut mit werkzeuge/fluss.py)
   erst A zu B hin, ab der Mitte B von A her. Gezeigt wird immer genau ein scharfes Bild, nichts wird überblendet. */
const FS=12; // Schritte je Übergang, nur noch für putFigAlt
const rein=t=>{t=Math.max(0,Math.min(1,t));return t*t*t;},raus=t=>1-rein(1-t);
// Welche zwei Posen, und wie weit dazwischen? Werte unter 0 und über 1 holen aus und schwingen nach. Die Übergänge greifen ohne Halt ineinander.
function gleitplan(an,t,F){const p=F.p||{},h=(...L)=>L.find(n=>p[n])||'steh';
  if(an==='run'&&p.l1){const R=p.l3?['l1','l3','l2','l3']:['l1',h('l2','l1')],q=((t%1)+1)%1*R.length,i=q|0;return[R[i],R[(i+1)%R.length],q-i];}
  if(an.startsWith('land:'))return[an.slice(5),'steh',weich(t)];
  // Ausholen bis A, Schlag bis .5, nachschwingen, zurück. Zwischenbilder z1 (halb ausgeholt), z2 (Mitte des Schlags) und z3 (Waffe sinkt) nur, wenn es sie gibt
  if(an==='atk'||an==='ult'){const ult=an==='ult',a=h('aus'),b=ult?h('ulti','hieb'):h('hieb','aus'),A=ult?.4:.34,z3=p.z3&&b==='hieb';
    if(t<A){const q=t/A;if(!p.z1)return['steh',a,raus(q/.8)+.13*weich((q-.55)/.45)];return q<.36?['steh','z1',(q/.36)**1.35]:['z1',a,1-(1-Math.min(1,(q-.36)/.6))**1.7+.16*weich((q-.6)/.4)];}
    if(t<.5){const q=(t-A)/(.5-A);if(!p.z2||b!=='hieb')return[a,b,-.13*(1-weich(q*3))+1.0*(q*q*(1.6-.6*q))];return q<.52?[a,'z2',-.16*(1-weich(q*5))+(q/.52)**1.8]:['z2',b,((q-.52)/.48)**.85];}
    if(t<.68){const q=(t-.5)/.18,n=.17*Math.sin(q*3.1416)*(1-q*.35);return z3?[b,'z3',-n]:[a,b,1+n];}
    if(!z3)return[b,'steh',weich((t-.68)/.32)];
    return t<.83?[b,'z3',((t-.68)/.15)**1.4]:['z3','steh',1-(1-(t-.83)/.17)**1.7];}
  if(an==='hit'||an==='die'){const a=h('treff');return t<.25?['steh',a,raus(t/.25)]:an==='die'?['steh',a,1+.12*weich((t-.25)/.5)]:t<.45?['steh',a,1]:[a,'steh',weich((t-.45)/.55)];}
  return null;}
const haltungsbild=t=>'i'+(((Math.floor(t*16)%16)+16)%16);
// Eine Pose als 128 x 128 Punkte; 'steh' ist die Grundfigur
const zellen=new Map();function zelle(id,b,n){const k=id+b+n;let z=zellen.get(k);if(z)return z;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true});if(n==='steh')g.drawImage(rohbild(id,b,null),16,26);else g.drawImage(rohbild(id,b,n),0,0);z=new Uint32Array(g.getImageData(0,0,128,128).data.buffer);zellen.set(k,z);if(zellen.size>160)zellen.delete(zellen.keys().next().value);return z;}
function flussfeld(id,k){const f=FLUSS[id];let q=f&&f[k];if(!q)return null;if(typeof q==='string')q=f[k]=Int8Array.from(atob(q),c=>c.charCodeAt(0));return q;}
function gleitbild(id,b,A,B,n){const vor=n*2<FS,Z=zelle(id,b,vor?A:B),q=A===B?null:flussfeld(id,vor?A+'-'+B:B+'-'+A),m=(vor?n:FS-n)/FS*.5,c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128),o=new Uint32Array(d.data.buffer);
  if(!q||!m)o.set(Z);else for(let y=0;y<128;y++){const v=y*8/127,j=Math.min(7,v|0),fy=v-j;for(let x=0;x<128;x++){const u=x*8/127,i=Math.min(7,u|0),fx=u-i,k=j*9+i,w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy;
      const X=Math.round(x+m*(q[k]*w0+q[k+1]*w1+q[k+9]*w2+q[k+10]*w3)),Y=Math.round(y+m*(q[k+81]*w0+q[k+82]*w1+q[k+90]*w2+q[k+91]*w3));if(X>=0&&X<128&&Y>=0&&Y<128)o[y*128+x]=Z[Y*128+X];}}
  g.putImageData(d,0,0);return c;}
// Fertiges Bild in Originalgröße (vergrößert wird erst beim Zeichnen). weg = 0..7: so weit ist die Figur schon in Pixel zerfallen
const fertig=new Map();
function fassung(id,plan,white,b=0,weg=0){const n=plan[1]?Math.round(plan[2]*FS):0,k=id+b+plan[0]+(plan[1]?'>'+plan[1]+n:'')+(white?'w':'')+(weg||'');let c=fertig.get(k);if(c){fertig.delete(k);fertig.set(k,c);return c;}
  if(white||weg){const im=fassung(id,plan,0,b);c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
    if(white){g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';}
    if(weg)for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const z=Math.sin(x*12.99+y*78.23)*43758.5;if(z-Math.floor(z)<weg/8+(y/im.height-.5)*-.3)g.clearRect(x,y,1,1);}}
  else c=plan[1]?gleitbild(id,b,plan[0],plan[1],n):rohbild(id,b,plan[0]);
  fertig.set(k,c);if(fertig.size>700)fertig.delete(fertig.keys().next().value);return c;}
const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},rampe=(t,P)=>{for(let i=1;i<P.length;i++)if(t<=P[i][0]){const[a,x]=P[i-1],[b,y]=P[i];return x+(y-x)*weich((t-a)/(b-a));}return P[P.length-1][1];};
// Weg der ganzen Figur in ihren eigenen Pixeln: vor = nach vorn, auf = in die Höhe, nei = Neigung nach vorn, str = Streckung, weg = 0..7 zerfallen
function pose(an,t,F,ph=t){const R=(...P)=>rampe(t,P),B=F.boss?.5:1,s=F.s?3+1.6*Math.sin(ph*6.2832):0,w=Math.sin(ph*6.2832);
  if(an==='run')return{vor:0,auf:s+1.6*Math.abs(Math.sin(t*6.2832)),nei:.07*B,str:1+.018*Math.sin(t*12.566)};
  if(an==='atk')return{vor:R([0,0],[.3,-4],[.38,-5],[.5,8],[.62,10],[1,0])*B,auf:s,nei:R([0,0],[.3,-.09],[.37,-.1],[.5,.13],[.62,.1],[.82,-.015],[1,0])*B,str:R([0,1],[.3,.955],[.38,.95],[.48,1.05],[.6,.97],[.8,1.01],[1,1])};
  if(an==='ult')return{vor:R([0,0],[.4,-3],[.52,8],[.7,8],[1,0])*B,auf:s+R([0,0],[.14,0],[.4,15],[.5,2],[.55,0],[1,0])*B,nei:R([0,0],[.34,-.1],[.5,.14],[.66,.08],[.85,-.015],[1,0])*B,str:R([0,1],[.12,.92],[.3,1.06],[.46,1.05],[.55,.92],[.7,1.02],[1,1])};
  if(an==='hit')return{vor:R([0,0],[.25,-5],[1,0])*B,auf:s,nei:R([0,0],[.25,-.13],[.6,.03],[1,0])*B,str:R([0,1],[.2,.95],[.5,1.02],[1,1])};
  if(an==='die')return{vor:-10*weich(t*1.4)*B,auf:7*Math.sin(Math.min(1,t*1.8)*Math.PI),nei:-.42*weich(t*1.2)*B,weg:Math.max(0,Math.min(7.4,(t-.28)*11))};
  return{vor:0,auf:s,nei:.012*Math.sin(ph*6.2832+.8)*B,str:1+.008*w};}
// Figur mit dem Standpunkt auf (x,y) in Einheiten von g; t = Fortschritt der Bewegung. z*U*Maßstab wird auf ganze Bildschirmpixel gerundet
// ph = Takt des Atmens 0..1
function putFig(g,wer,an,t,x,y,links,white,z=1,ph){if(Puppe.an&&Puppe.sofort(g,wer,an,t,x,y,links?1:0,white,z,ph))return;putFigAlt(g,wer,an,t,x,y,links,white,z);}
function putFigAlt(g,wer,an,t,x,y,links,white,z=1){const id=bildId(wer),b=id.endsWith('_e')?0:blick(wer),F=FIG[id],s=SHEET[id];if(!F||!s||!s.im)return;let plan=s.po?gleitplan(an,t,F):null;if(!plan)plan=[haltungsbild(an==='idle'?t:0)];
  const T=g.getTransform(),q=ganz(z*U*F.z*Math.abs(T.a||1)),flip=!!links!==!!F.li,P=pose(an,t,F),gr=plan[1]?1:0,c=fassung(id,plan,white,b,Math.floor(P.weg||0)),d=links?-1:1,w=c.width,ax=F.ax+gr*16;
  const X=Math.round(T.a*x+T.e+d*P.vor*q)-(flip?w-ax:ax)*q,Y=Math.round(T.d*y+T.f-P.auf*q)-(F.ay+gr*26)*q;
  g.save();g.setTransform(flip?-q:q,0,0,q,flip?X+w*q:X,Y);g.imageSmoothingEnabled=false;g.drawImage(c,0,0);g.restore();}
// Schatten am Boden: eine Ellipse aus ganzen Figurenpixeln
function putSchatten(g,wer,an,t,x,y,links,z=1){const id=bildId(wer),F=FIG[id];if(!F||!SHEET[id]?.im)return;const T=g.getTransform(),q0=ganz(z*U*Math.abs(T.a||1)),q=q0*F.z,P=pose(an,t,F),d=links?-1:1,R=Math.max(6,Math.round(F.sb/U/F.z*(1-Math.max(0,P.auf-(F.s?3:0))*.03)*(F.s?.8:1))),H=Math.max(2,Math.round(R*.2)),X=Math.round(T.a*x+T.e+d*P.vor*q),Y=Math.round(T.d*y+T.f)-q;
  g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(12,8,26,.45)';for(let j=-H;j<=H;j++){const w=Math.round(R*Math.sqrt(1-(j/(H+.5))**2));g.fillRect(X-w*q,Y+j*q,w*2*q,q);}g.restore();}
// Effekt n in der Farbe der Fraktion f, t von 0 bis 1
// Secrets (f = 'sec') bekommen dieselben Effekte in Schwarz und Weiß
function grauFx(E){const c=document.createElement('canvas');c.width=E.im.width;c.height=E.h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(E.im,0,-E.z.licht*E.h);const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4){const m=(p[i]*.35+p[i+1]*.55+p[i+2]*.1)/255,v=Math.min(1,m**1.6*1.25)*255;p[i]=p[i+1]=v;p[i+2]=Math.min(255,v+8);}x.putImageData(d,0,0);return c;}
function putFx(g,n,f,t,x,y,flip,z=1){const E=FX[n],sec=f==='sec';if(!E||!E.im||!sec&&E.z[f]===undefined)return;const bl=sec?E.grau||=grauFx(E):E.im,zy=sec?0:E.z[f]*E.h;const k=Math.min(E.n-1,Math.max(0,Math.floor(t*E.n))),T=g.getTransform(),q=ganz(z*U*Math.abs(T.a||1));g.save();g.setTransform(flip?-q:q,0,0,q,Math.round(T.a*x+T.e),Math.round(T.d*y+T.f));g.imageSmoothingEnabled=false;g.drawImage(bl,k*E.w,zy,E.w,E.h,-E.x,-E.y,E.w,E.h);g.restore();}
const aus=(im,x,y,w,h,W=w,H=h,dx=0,dy=0)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(im,x,y,w,h,dx,dy,w,h);return c.toDataURL();};
// Ganze Figur, Porträt, Symbol, Ausrüstung
const spriteURL=id=>'figur/'+id+'.png',kopfURL=id=>'kopf/'+id+'.png',PLATZ={stern:'ui/stern.png',waffe:'ui/k_waffe.png',helm:'ui/k_helm.png',ruestung:'ui/k_ruestung.png',ring:'ui/k_ring.png'};
const iconURL=n=>PLATZ[n]||urls['i'+n]||(urls['i'+n]=aus(SYMIMG,SYM.indexOf(n)*72,0,72,72));
const itemURL=i=>'gear/'+i.slot+'_'+i.set+'.png';
const icon=n=>{if(cache[n])return cache[n];const c=document.createElement('canvas');c.width=c.height=12;const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(SYMIMG,SYM.indexOf(n)*72,0,72,72,0,0,12,12);return cache[n]=c;};
