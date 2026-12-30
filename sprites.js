// Bilder laden und zeichnen: Figuren (fig/), Gegenstände und Symbole (bild/), dazu die zehn Schauplätze.
// Grafik: fps = 30 oder 60, wenig = Effekte reduziert (beides in den Einstellungen)
const OPT={fps:60,wenig:false,scharf:4}; // scharf = höchste Auflösung des Kampfes, sinkt von selbst auf langsamen Geräten (ui.js, bremse)
// Taktgeber: jede Schleife fragt hier, ob das nächste Bild schon dran ist. Er misst, wie schnell der Bildschirm ist, und nimmt jedes n-te Bild.
// So liegen alle Bilder gleich weit auseinander: 60 Hz -> 60, 90 Hz -> 90, 120 Hz -> 60, 144 Hz -> 72 Bilder je Sekunde (bei „30 FPS“ entsprechend weniger).
const takt=()=>{let alt=0,c=0,n=1,D=[];return t=>{const d=t-alt;alt=t;if(d>2&&d<400){D.push(d);if(D.length>=16){D.sort((a,b)=>a-b);n=Math.max(1,Math.floor(1000/D[8]/OPT.fps+.12));D=[];}}if(++c<n&&d<24)return false;c=0;return true;};}; // Kommt ein Bild ohnehin spät (ab 24 ms), wird nie noch eines ausgelassen
const cache={},urls={},SHEET={},FIG={};let SYMIMG=null;
const SYM=["gold","essenz","kristall","schluessel","waffe","helm","ruestung","ring","schild","kampf","bogen","herz","helden","portal","dungeon","amboss","truhe","stern","sternleer","sternbunt","glut","flut","wurzel","grab","licht","ton","tonaus","schloss","zahnrad","filter","aufgabe","kalender","rolle_alle","rolle_glut","rolle_flut","rolle_wurzel","rolle_grab","rolle_licht","buch","rolle_basis","kamera","perle","s_glut","s_flut","s_wurzel","s_grab","s_licht","sperre"]; // bild/symbole.png: 24 x 24 je Zeichen, 1 Bildpunkt = 1 Figurenpixel
async function bild(src){const im=new Image();try{im.src=URL.createObjectURL(await(await fetch(src)).blob());}catch(e){im.src=src;}await im.decode().catch(()=>new Promise(r=>{im.onload=im.onerror=r;}));return im;}
const FX={};
const FXPLAN={ulti:{w:92,h:104,n:16,x:46,y:94,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},kreis:{w:86,h:34,n:16,x:43,y:17,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},treffer:{w:44,h:44,n:8,x:22,y:22,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},geschoss:{w:36,h:22,n:4,x:24,y:11,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},heil:{w:48,h:66,n:14,x:24,y:60,z:{wurzel:0}}}; // Bilder je Effekt in fx/<Name>.png
async function loadBase(){const e=FXPLAN,[m,c]=await Promise.all([fetch('figur/figuren.json').then(r=>r.json()),bild('bild/symbole.png')]);
  await Promise.all([...Object.keys(e).map(async n=>{FX[n]={...e[n],im:await bild('fx/'+n+'.png')};}),ladeWelten()]);
  Object.assign(FIG,m);setU(1);SYMIMG=c;}
/* ---------- Figuren: gemalte Posen, 96 x 96, dazwischen fließende Zwischenbilder (Wunsch vom 29.12.2026: „die Animationen sollen smooth sein“).
   pose/<id>.png enthält oben (Zellen 128 x 128) Lauf, Angriff und Treffer, darunter ab Zeile 128 drei Zellen 96 x 96: Augen zu, Karte der Körperteile, Bewegungsfelder (werkzeuge/gleit.py).
   Zwischenbilder entstehen im Raster der Figur mit ihren echten Farben, nie überblendet oder weichgerechnet. Bewegt wird in ganzen Bildschirmpunkten. ---------- */
let U=.5;const ganz=q=>Math.max(1,Math.round(q)); // U = Einheiten je Figurenpixel
function setU(K){U=1/K;for(const id in FIG){const f=FIG[id];f.z=f.boss?2:1;f.top=Math.min(f.boss?88:f.s?72:74,f.ay-f.y)*U*f.z;f.sb=Math.min(f.boss?63:26,Math.max(f.boss?38:15,f.fuss*.5+(f.boss?6:3)))*U*f.z;}}
let uhr=0;// Kennung mit Aussehen: nekra@3 = Nekra nach drei Fusionen. Ab 1 leuchten die Augen, bei 5 das ewige Aussehen
const nurId=id=>{const i=id.indexOf('@');return i<0?id:id.slice(0,i);},blick=id=>{const i=id.indexOf('@');return i<0?0:+id.slice(i+1)>=5?5:1;};
// Ewige Helden haben eigene Bilder unter id_e; solange es keine gibt, werden die normalen umgefärbt
const bildId=wer=>{const id=nurId(wer);return blick(wer)===5&&FIG[id+'_e']?id+'_e':id;};
// Die Handy-Seite erlaubt höchstens 512 Dateien. Darum liegen Figur und Porträt der Helden vom 28.12.2026 in figuren.json (neu.f, neu.k) und ihre Posen zusammen in pose/neu.png (neu.p = Lage). Gebaut von werkzeuge/neupack.py
const drin=(id,n)=>{const b=FIG[id]?.neu;if(b)return urls[n+'_'+id]||=URL.createObjectURL(new Blob([Uint8Array.from(atob(b[n]),c=>c.charCodeAt(0))],{type:'image/png'}));};
const BLATT={};const poseBild=async id=>{const b=FIG[id].neu;if(!b)return bild('pose/'+id+'.png');const im=await(BLATT[b.b||'neu']||=bild('pose/'+(b.b||'neu')+'.png')),[x,y,w,h]=b.p,c=document.createElement('canvas');c.width=w;c.height=h;if(im.width)c.getContext('2d').drawImage(im,x,y,w,h,0,0,w,h);else c.width=0;return c;};
const need=ids=>Promise.all([...new Set(ids.map(bildId))].map(id=>{if(!FIG[id])return;const s=SHEET[id]||(SHEET[id]={});if(!s.p){s.p=bild(spriteURL(id)).then(im=>{s.im=im;});poseBild(id).then(im=>{if(im.height>200)s.st=im;if(FIG[id].p&&im.width)s.po=im;});}return s.p;}));
const LICHT={glut:['#ffd24a','#ff5a2c'],flut:['#c8ffff','#2cc8ff'],wurzel:['#f0ff9a','#7cf03c'],grab:['#ffc8ff','#d850ff'],licht:['#ffffff','#ffd84a'],sec:['#ffffff','#b4b4c4']};
const EWIG={glut:['#1c0414','#8a0c44','#ff4a5a','#ffe0b0'],flut:['#040c30','#0c4a9c','#30dcec','#f0ffff'],wurzel:['#04201c','#0c7c60','#58f0a4','#fcffd0'],grab:['#12041e','#5c10a4','#f054e4','#ffecff'],licht:['#2c1408','#c07818','#ffe070','#ffffff'],sec:['#050508','#4c4c58','#dcdce6','#ffffff']};
// Rohbild einer Haltung im Originalraster, mit leuchtenden Augen oder ewigem Aussehen. fr: null = Standbild, 'zu' = Standbild mit geschlossenen Augen, sonst Name der Pose
const roh=new Map();
function rohbild(id,b,fr){const s=SHEET[id],zu=fr==='zu';if(zu&&!s.st)fr=null;if(!b&&!fr)return s.im;const k=id+b+(fr||''),da=roh.get(k);if(da)return da;const F=FIG[id],gr=fr&&!zu,c=document.createElement('canvas');c.width=gr?128:F.w;c.height=gr?128:F.h;const g=c.getContext('2d',{willReadFrequently:true});
  if(zu)g.drawImage(s.st,0,128,96,96,0,0,96,96);else if(gr)g.drawImage(s.po,F.p[fr][0]*128,0,128,128,0,0,128,128);else g.drawImage(s.im,0,0);const f=HERO[id]?.f;
  if(b&&f){const hx=q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16));if(b===5){const d=g.getImageData(0,0,c.width,c.height),a=d.data,R=EWIG[f].map(hx),W=c.width,H=c.height,al=new Uint8Array(W*H);
      for(let i=0;i<W*H;i++){const o=i*4;if(a[o+3]<128)continue;al[i]=1;const L=(a[o]*.3+a[o+1]*.59+a[o+2]*.11)/255;if(L<.06)continue;const mx=Math.max(a[o],a[o+1],a[o+2]),sat=(mx-Math.min(a[o],a[o+1],a[o+2]))/mx,q=Math.min(2.999,Math.pow(L,.85)*3.2),n=q|0,t=q-n,m=.42+.34*(1-sat)*(L<.75?1:.4);for(let j=0;j<3;j++)a[o+j]=a[o+j]*(1-m)+(R[n][j]*(1-t)+R[n+1][j]*t)*m;}
      const[h1,h2]=LICHT[f].map(hx);for(const[C,ring]of[[h1,1],[h2,2]]){const neu=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(al[i])continue;if((x&&al[i-1]===ring)||(x<W-1&&al[i+1]===ring)||(y&&al[i-W]===ring)||(y<H-1&&al[i+W]===ring))neu.push(i);}for(const i of neu){al[i]=ring+1;const o=i*4;a[o]=C[0];a[o+1]=C[1];a[o+2]=C[2];a[o+3]=ring===1?255:120;}}g.putImageData(d,0,0);}
    if(!fr&&F.au){const[h,m]=LICHT[f];for(const[x,y]of F.au){g.fillStyle=m;g.globalAlpha=.55;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);g.globalAlpha=1;g.fillStyle=h;g.fillRect(x,y,1,1);}}}
  roh.set(k,c);return c;}
/* Bewegung: Schlüsselbilder [Zeit 0..1, Pose, vor, hoch], vor und hoch in Figurenpixeln. Genau zu dieser Zeit steht die gemalte Pose, dazwischen gleitet die Figur, und die Zwischenbilder ziehen die eine Pose in die andere.
   Zweimal dieselbe Pose = sie wird gehalten. Der Treffer fällt bei .5. Fehlt eine Pose, wird sie übersprungen. */
const BILDER={
  atk:[[0,'steh',0,0],[.13,'z1',-2,0],[.27,'aus',-5,0],[.41,'aus',-7.5,0],[.455,'z2',3,0],[.5,'hieb',9,0],[.6,'hieb',7,0],[.75,'z3',3.5,0],[.92,'steh',.6,0],[1,'steh',0,0]],
  ult:[[0,'steh',0,0],[.1,'z1',-2,0],[.2,'aus',-6,0],[.3,'aus',-4,5],[.41,'aus',-1,13],[.465,'ulti',4,7],[.5,'ulti',10,0],[.68,'ulti',7,0],[.83,'z3',3.5,0],[.96,'steh',.3,0],[1,'steh',0,0]],
  hit:[[0,'treff',-1,0],[.16,'treff',-5,0],[.45,'treff',-4,0],[1,'steh',0,0]],
  die:[[0,'treff',-2,0],[.12,'treff',-6,3.4],[.26,'treff',-9,0],[1,'treff',-10,0]]};
// Posen in der Reihenfolge ihrer Bewegungsfelder, genau wie in werkzeuge/gleit.py
const KETTE=[['steh','z1','aus','z2','hieb','z3','steh'],['steh','z1','aus','ulti','z3','steh'],['treff','steh'],['l1','l3','l2','l4','l1']],LAUF=['l1','l3','l2','l4'],TEIL=6; // TEIL = Schritte von einer Pose zur nächsten
const hatPose=(F,n)=>n==='steh'||!!F.p?.[n];
const felder=F=>{if(F.fe)return F.fe;const o={};let n=0;for(const K of KETTE){const L=K.filter(k=>hatPose(F,k));for(let i=1;i<L.length;i++)for(const q of[L[i-1]+'>'+L[i],L[i]+'>'+L[i-1]])if(L[i]!==L[i-1]&&!(q in o))o[q]=n++;}return F.fe=o;};
const PLAN=new Map(),planVon=(F,an)=>{const k=an+['z1','aus','z2','hieb','z3','ulti','treff'].filter(n=>F.p?.[n]).join('');let L=PLAN.get(k);if(!L){L=BILDER[an].map(e=>e[1]==='ulti'&&!F.p?.ulti?[e[0],'hieb',e[2],e[3]]:e).filter(e=>hatPose(F,e[1]));if(!L.length||L[0][0]>0)L.unshift([0,'steh',0,0]);PLAN.set(k,L);}return L;};
// Name des Bildes zwischen den Posen a und b: 'a', 'b' oder 'a>b:3'
const mitteBild=(a,b,s)=>{const k=Math.round(s*TEIL);return a===b||k<=0?a:k>=TEIL?b:a+'>'+b+':'+k;};
/* Atmen: Beine stehen fest, Hüfte, Brust, Kopf und alles Äußere (Haare, Umhang, Waffe) heben sich nacheinander, zusammen höchstens 2 Figurenpixel. Jeder Teil hebt sich mindestens so weit wie der darunter,
   an den Nähten wird ein Bildpunkt wiederholt. So geht nie eine Reihe verloren. Ergebnis: Hebung je Körperteil (0 Beine, 1 Hüfte, 2 Brust, 3 Kopf, 4 Äußeres unten, 5 Äußeres oben) */
const wog=a=>.5-.5*Math.cos(a);
// ATMEN = wie stark gerade geatmet wird. Vor und nach einer Bewegung wird es ruhig, damit die Haltung nahtlos übergeht: atemRuhe(seit, bis) in Sekunden
let ATMEN=1;const atemRuhe=(seit,bis)=>ATMEN=weich(Math.min(1,seit*2.2,bis*2.2));
function atem(F,ph){const a=ph*6.2832,w=wog(a)*ATMEN;if(F.s){const o=.9*wog(a-1.6)*ATMEN;return[0,0,0,0,o,o];}const h=.55*w,b=h+.75*w;const k=.7*ATMEN;return[0,h,b,b+k*wog(a-.7),h+k*wog(a-1.5),b+k*wog(a-1.5)];}
function bildplan(an,t,F,ph=t){const s=F.s?(ph===0&&an==='idle'?4:4-1.2*Math.cos(ph*6.2832)):0,B=F.boss?.6:1;t=Math.max(0,t);
  if(an==='run'){const q=(t%1)*4,i=Math.floor(q)&3,u=q-Math.floor(q);if(!F.p?.l1)return['steh',0,s+1.6*Math.abs(Math.sin(t*6.2832))];const L=LAUF.filter(n=>F.p[n]),v=t%1*L.length,j=Math.floor(v)%L.length;return[mitteBild(L[j],L[(j+1)%L.length],weich((v-Math.floor(v)-.15)/.7)),0,s+1.3*Math.abs(Math.sin(t*6.2832))];}
  if(BILDER[an]){const L=planVon(F,an);let i=0;while(i<L.length-1&&t>=L[i+1][0])i++;const a=L[i],b=L[Math.min(L.length-1,i+1)],u=b===a?0:Math.min(1,(t-a[0])/(b[0]-a[0])),schlag=a[1]==='aus'&&b[1]!=='aus'||a[1]==='z2',e=schlag?u*u*.6+u*.4:weich(u);return[mitteBild(a[1],b[1],e),(a[2]+(b[2]-a[2])*e)*B,s+(a[3]+(b[3]-a[3])*(an==='ult'&&b[3]>a[3]?1-(1-u)**2:an==='ult'&&b[3]<a[3]?u*u:e))*B];}
  return[ph===0?'steh':'i',0,s,ph];}
// Fertiges Bild in Originalgröße (vergrößert wird erst beim Zeichnen). weg = 0..15: so weit ist die Figur schon in Pixel zerfallen
const fertig=new Map(),merke=(k,c)=>{fertig.set(k,c);if(fertig.size>900)fertig.delete(fertig.keys().next().value);return c;},hole=k=>{const c=fertig.get(k);if(c){fertig.delete(k);fertig.set(k,c);}return c;};
const weissen=(im,art=1)=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);if(art===2){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(70,150,255,.62)';g.fillRect(0,0,c.width,c.height);return c;}g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return c;}; // art 2 = blauer Geist (Wispra)
function fassung(id,n,white,b=0,weg=0){if(n==='steh')n=null;const zw=n&&n.includes('>');if(!white&&!weg&&!zw)return rohbild(id,b,n);const k=id+b+(n||'')+(white?'w'+(white===2?2:''):'')+weg,da=hole(k);if(da)return da;
  if(!white&&!weg)return merke(k,zwischen(id,b,n));const im=zw?fassung(id,n,0,b):rohbild(id,b,n);if(!weg)return merke(k,weissen(im,white));
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(white?weissen(im,white):im,0,0);
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const z=Math.sin(x*12.99+y*78.23)*43758.5;if(z-Math.floor(z)<weg/16+(y/im.height-.5)*-.3)g.clearRect(x,y,1,1);}return merke(k,c);}
// Zwischenbild: Jeder Bildpunkt holt sich seine Farbe aus der näheren Pose, verschoben nach dem Bewegungsfeld (13 x 13 Stützpunkte). Lose Punkte fallen weg, einzelne Löcher werden geschlossen
const DATEN=new Map();
function posenDaten(id,b,n){const k=id+b+n;let d=DATEN.get(k);if(d)return d;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true}),im=rohbild(id,b,n==='steh'?null:n);g.drawImage(im,n==='steh'?16:0,n==='steh'?26:0);d=new Uint32Array(g.getImageData(0,0,128,128).data.buffer);DATEN.set(k,d);if(DATEN.size>160)DATEN.delete(DATEN.keys().next().value);return d;}
function feld(id,q){const s=SHEET[id];if(!s.fe){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s.st,192,128,96,96,0,0,96,96);s.fe=g.getImageData(0,0,96,96).data;}const n=felder(FIG[id])[q];return n===undefined?null:[s.fe,n%7*13,(n/7|0)*13];}
function zwischen(id,b,n){const[ab,k]=n.split(':'),[A,Z]=ab.split('>'),s=k/TEIL,vor=s<=.5,fe=SHEET[id].st&&feld(id,vor?ab:Z+'>'+A);if(!fe)return rohbild(id,b,(vor?A:Z)==='steh'?null:vor?A:Z);
  const Q=posenDaten(id,b,vor?A:Z),m=vor?s:1-s,[f,fx,fy]=fe,c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),D=g.createImageData(128,128),o=new Uint32Array(D.data.buffer),st=12/127,HALB=0x80000000;
  for(let y=0;y<128;y++){const v=y*st,j=Math.min(11,v|0),r=v-j,z0=((fy+j)*96+fx)*4;for(let x=0;x<128;x++){const h=x*st,i=Math.min(11,h|0),q=h-i,p=z0+i*4,w1=(1-q)*(1-r),w2=q*(1-r),w3=(1-q)*r,w4=q*r,X=Math.round(x+((f[p]*w1+f[p+4]*w2+f[p+384]*w3+f[p+388]*w4)-128)*.5*m),Y=Math.round(y+((f[p+1]*w1+f[p+5]*w2+f[p+385]*w3+f[p+389]*w4)-128)*.5*m);if(X>=0&&X<128&&Y>=0&&Y<128)o[y*128+x]=Q[Y*128+X];}}
  const N=[-129,-128,-127,-1,1,127,128,129],alt=o.slice();for(let y=1;y<127;y++)for(let x=1;x<127;x++){const i=y*128+x,da=alt[i]>=HALB;let z=0;for(const d of N)if(alt[i+d]>=HALB)z++;if(da&&z<2)o[i]=0;else if(!da&&z>6)o[i]=alt[i-128]>=HALB?alt[i-128]:alt[i+128];}
  g.putImageData(D,0,0);return c;}
// Vorrat: Zwischenbilder der Kämpfer entstehen in den ruhigen Momenten, damit beim ersten Hieb nichts hakt. vorrat(ms) rechnet höchstens so lange
let VORRAT=[];const vorratFuer=L=>{VORRAT=[...L.map(w=>[w,'atem',0]),...L.flatMap(w=>['atk','run','hit','ult'].map(an=>[w,an,0]))];};
function vorrat(ms=2){const t0=performance.now();while(VORRAT.length&&performance.now()-t0<ms){const v=VORRAT[0],[wer,an]=v,id=bildId(wer),F=FIG[id],s=SHEET[id];if(!F?.p||v[2]>1){VORRAT.shift();continue;}if(!s?.po||!s.im||!s.st){VORRAT.push(VORRAT.shift());return;}const b=id.endsWith('_e')?0:blick(wer);if(an==='atem'){const w=v[2]<.5;koerper(id,b,w,!w);v[2]+=.6;continue;}let n;do{n=bildplan(an,v[2],F)[0];v[2]+=.01;}while(v[2]<=1&&(!n.includes('>')||fertig.has(id+b+n+'0')));if(n.includes('>'))fassung(id,n,0,b);}}
// Standbild in Körperteile zerlegt, für das Atmen: erst die Nähte (jeder Teil um 3 Punkte nach unten verlängert, wo etwas anderes anschließt), darüber die Teile selbst
function koerper(id,b,white,zu){const k='T'+id+b+(white?'w'+(white===2?2:''):'')+(zu?'z':''),da=hole(k);if(da)return da;const F=FIG[id],s=SHEET[id];
  if(!s.km){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s.st,96,128,96,96,0,0,96,96);const d=g.getImageData(0,0,96,96).data;s.km=new Uint8Array(9216);for(let i=0;i<9216;i++)s.km[i]=Math.round(d[i*4]/40);}
  let im=rohbild(id,b,zu?'zu':null);if(white)im=weissen(im,white);const W=im.width,H=im.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const a=new Uint32Array(g.getImageData(0,0,W,H).data.buffer),T=[],mach=()=>{const D=new ImageData(W,H);return[D,new Uint32Array(D.data.buffer),0];},L=[0,1,2,3,4,5].map(()=>[mach(),mach()]),km=(x,y)=>s.km[y*96+x];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,v=a[i];if(!v)continue;const p=km(x,y),E=L[p];E[1][1][i]=v;E[1][2]=1;if(y<H-1&&a[i+W]&&km(x,y+1)!==p)for(let j=1;j<4&&y+j<H&&a[i+j*W]&&km(x,y+j)!==p;j++){E[0][1][i+j*W]=v;E[0][2]=1;}}
  const bild1=([D])=>{const q=document.createElement('canvas');q.width=W;q.height=H;q.getContext('2d').putImageData(D,0,0);return q;};for(const n of[0,1])for(const p of[3,5,2,4,1,0])if(L[p][n][2])T.push([bild1(L[p][n]),p]);return merke(k,T);}
const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Figur mit dem Standpunkt auf (x,y) in Einheiten von g; t = Fortschritt der Bewegung, ph = Takt des Atmens 0..1. z*U*Maßstab wird auf ganze Bildschirmpixel gerundet
function putFig(g,wer,an,t,x,y,links,white,z=1,ph){const id=bildId(wer),b=id.endsWith('_e')?0:blick(wer),F=FIG[id],s=SHEET[id];if(!F||!s||!s.im)return;let[n,vor,auf,pa]=s.po?bildplan(an,t,F,ph??t):['steh',0,0];if(n==='i'&&!s.st)n='steh';
  const T=g.getTransform(),q=ganz(z*U*F.z*Math.abs(T.a||1)),flip=!!links!==!!F.li,gr=n!=='steh'&&n!=='i'?16:0,d=links?-1:1,w=gr?128:F.w,ax=F.ax+gr;
  const X=Math.round(T.a*x+T.e+d*vor*q)-(flip?w-ax:ax)*q,Y=Math.round(T.d*y+T.f-auf*q)-(F.ay+(gr?26:0))*q;g.save();g.imageSmoothingEnabled=false;
  if(n==='i'){const h=atem(F,pa),zu=Math.floor(uhr/1.8)%3===2&&pa>.4&&pa<.49;for(const[c,p]of koerper(id,b,white,zu)){g.setTransform(flip?-q:q,0,0,q,flip?X+w*q:X,Y-Math.round(h[p]*q));g.drawImage(c,0,0);}}
  else{g.setTransform(flip?-q:q,0,0,q,flip?X+w*q:X,Y);g.drawImage(fassung(id,n,white,b,an==='die'?Math.max(0,Math.min(15,Math.floor((t-.28)*22))):0),0,0);}g.restore();}
// Was gerade zu sehen ist, als Text: Menüs malen nur, wenn sich daran etwas ändert. q = Bildschirmpunkte je Figurenpixel
const bildKenn=(an,t,F,q)=>{const[n,vor,auf,ph]=bildplan(an,t,F);return n+Math.round(vor*q)+','+Math.round(auf*q)+(n==='i'?atem(F,ph).map(v=>Math.round(v*q)).join()+(ph>.4&&ph<.49):'');};
// Schatten am Boden: eine Ellipse aus ganzen Figurenpixeln
function putSchatten(g,wer,an,t,x,y,links,z=1){const id=bildId(wer),F=FIG[id];if(!F||!SHEET[id]?.im)return;const T=g.getTransform(),q0=ganz(z*U*Math.abs(T.a||1)),q=q0*F.z,[,vor,auf]=bildplan(an,t,F),d=links?-1:1,R=Math.max(6,Math.round(F.sb/U/F.z*(1-Math.max(0,auf-(F.s?3:0))*.03)*(F.s?.8:1))),H=Math.max(2,Math.round(R*.2)),X=Math.round(T.a*x+T.e+d*vor*q),Y=Math.round(T.d*y+T.f)-q;
  g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(12,8,26,.45)';for(let j=-H;j<=H;j++){const w=Math.round(R*Math.sqrt(1-(j/(H+.5))**2));g.fillRect(X-w*q,Y+j*q,w*2*q,q);}g.restore();}
// Effekt n in der Farbe der Fraktion f, t von 0 bis 1
// Secrets (f = 'sec') bekommen dieselben Effekte in Schwarz und Weiß
function grauFx(E){const c=document.createElement('canvas');c.width=E.im.width;c.height=E.h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(E.im,0,-E.z.licht*E.h);const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4){const m=(p[i]*.35+p[i+1]*.55+p[i+2]*.1)/255,v=Math.min(1,m**1.6*1.25)*255;p[i]=p[i+1]=v;p[i+2]=Math.min(255,v+8);}x.putImageData(d,0,0);return c;}
function putFx(g,n,f,t,x,y,flip,z=1){const E=FX[n],sec=f==='sec';if(!E||!E.im||!sec&&E.z[f]===undefined)return;const bl=sec?E.grau||=grauFx(E):E.im,zy=sec?0:E.z[f]*E.h;const k=Math.min(E.n-1,Math.max(0,Math.floor(t*E.n))),T=g.getTransform(),q=ganz(z*U*Math.abs(T.a||1));g.save();g.setTransform(flip?-q:q,0,0,q,Math.round(T.a*x+T.e),Math.round(T.d*y+T.f));g.imageSmoothingEnabled=false;g.drawImage(bl,k*E.w,zy,E.w,E.h,-E.x,-E.y,E.w,E.h);g.restore();}
const aus=(im,x,y,w,h,W=w,H=h,dx=0,dy=0)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(im,x,y,w,h,dx,dy,w,h);return c.toDataURL();};
// Ganze Figur, Porträt, Symbol, Ausrüstung
const spriteURL=id=>drin(id,'f')||'figur/'+id+'.png',TIERE=['schleim','glutmaus','fuchs','laterne','qualle','hauer','eiswolf','yeti','goblin','kaefer','eber','schnapper','schaedel','spinne','mumie','kgolem','lichtauge','rahmen','skorpi','kfalter'],TIERIMG=new Image(),kopfURL=id=>{const i=TIERE.indexOf(id);if(i<0)return drin(id,'k')||'kopf/'+id+'.png';if(!TIERIMG.naturalWidth)return'';return urls['k'+id]||=tierKopf(i);},tierKopf=i=>{const c=document.createElement('canvas');c.width=c.height=180;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(TIERIMG,i*36,0,36,36,0,0,180,180);return c.toDataURL();},PLATZ={stern:'ui/stern.png'};
TIERIMG.src='kopf/tiere.png'; // Porträts der Kreaturen (1 und 2 Sterne), 36 x 36 je Kopf
const iconURL=n=>PLATZ[n]||urls['i'+n]||(urls['i'+n]=aus(SYMIMG,SYM.indexOf(n)*24,0,24,24));
// Große Zeichen, 48 x 48, unter den kleinen in bild/symbole.png (werkzeuge/bau26.py): GSPALTE je Reihe
const GSYM=["perle","s_glut","s_flut","s_wurzel","s_grab","s_licht","schloss0","schloss1","schloss2","tk0","tk1","tk2","tk3","tk4","to0","to1","to2","to3","to4","tempo","talent","riff","fusion","gruft","turm","koloss","jagd","wunsch","woche","titan","tore","ftuerme","kalender","aufgabe","amboss","sg0","sg1","sg2","sg3","sg4","sg5","sg6","sg7","sg8","sg9","sgleer","herz","herztor","event","labyrinth","pruefung","kokon","bruch","kern","whalle","pfote","r0","r1","r2","r3","r4","r5","r6","r7","r8","r9","r10","r11","r12","r13","r14","r15","r16","r17","r18","r19","r20","r21","r22","r23","rkampf","rstark","rquelle","rhaendler","rleih","rboss","rstart","rtuer","smuenze","gilde","rang","puppe"],GSPALTE=20;
const grossURL=n=>{const i=GSYM.indexOf(n);return urls['G'+n]||(urls['G'+n]=aus(SYMIMG,i%GSPALTE*48,24+Math.floor(i/GSPALTE)*48,48,48));};
const itemURL=i=>'gear/'+i.slot+'_'+i.set+'.png';
const icon=n=>{if(cache[n])return cache[n];const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');g.drawImage(SYMIMG,SYM.indexOf(n)*24,0,24,24,0,0,24,24);return cache[n]=c;};
