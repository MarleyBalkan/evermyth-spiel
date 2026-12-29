// Bilder laden und zeichnen: Figuren (fig/), Gegenstände und Symbole (bild/), dazu die zehn Schauplätze.
// Grafik: fps = 30 oder 60, wenig = Effekte reduziert (beides in den Einstellungen)
const OPT={fps:60,wenig:false,scharf:4}; // scharf = höchste Auflösung des Kampfes, sinkt von selbst auf langsamen Geräten (ui.js, bremse)
// Taktgeber: jede Schleife fragt hier, ob das nächste Bild schon dran ist. Er misst, wie schnell der Bildschirm ist, und nimmt jedes n-te Bild.
// So liegen alle Bilder gleich weit auseinander: 60 Hz -> 60, 90 Hz -> 90, 120 Hz -> 60, 144 Hz -> 72 Bilder je Sekunde (bei „30 FPS“ entsprechend weniger).
const takt=()=>{let alt=0,c=0,n=1,D=[];return t=>{const d=t-alt;alt=t;if(d>2&&d<400){D.push(d);if(D.length>=16){D.sort((a,b)=>a-b);n=Math.max(1,Math.floor(1000/D[8]/OPT.fps+.12));D=[];}}if(++c<n&&d<24)return false;c=0;return true;};}; // Kommt ein Bild ohnehin spät (ab 24 ms), wird nie noch eines ausgelassen
const cache={},urls={},SHEET={},FIG={};let SYMIMG=null;
const SYM=["gold","essenz","kristall","schluessel","waffe","helm","ruestung","ring","schild","kampf","bogen","herz","helden","portal","dungeon","amboss","truhe","stern","sternleer","sternbunt","glut","flut","wurzel","grab","licht","ton","tonaus","schloss","zahnrad","filter","aufgabe","kalender","rolle_alle","rolle_glut","rolle_flut","rolle_wurzel","rolle_grab","rolle_licht","buch","rolle_basis","kamera"]; // bild/symbole.png: 24 x 24 je Zeichen, 1 Bildpunkt = 1 Figurenpixel
async function bild(src){const im=new Image();try{im.src=URL.createObjectURL(await(await fetch(src)).blob());}catch(e){im.src=src;}await im.decode().catch(()=>new Promise(r=>{im.onload=im.onerror=r;}));return im;}
const FX={};
const FXPLAN={ulti:{w:92,h:104,n:16,x:46,y:94,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},kreis:{w:86,h:34,n:16,x:43,y:17,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},treffer:{w:44,h:44,n:8,x:22,y:22,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},geschoss:{w:36,h:22,n:4,x:24,y:11,z:{glut:0,flut:1,wurzel:2,grab:3,licht:4}},heil:{w:48,h:66,n:14,x:24,y:60,z:{wurzel:0}}}; // Bilder je Effekt in fx/<Name>.png
async function loadBase(){const e=FXPLAN,[m,c]=await Promise.all([fetch('figur/figuren.json').then(r=>r.json()),bild('bild/symbole.png')]);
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
// Die Handy-Seite erlaubt höchstens 512 Dateien. Darum liegen Figur und Porträt der Helden vom 28.12.2026 in figuren.json (neu.f, neu.k) und ihre Posen zusammen in pose/neu.png (neu.p = Lage). Gebaut von werkzeuge/neupack.py
const drin=(id,n)=>{const b=FIG[id]?.neu;if(b)return urls[n+'_'+id]||=URL.createObjectURL(new Blob([Uint8Array.from(atob(b[n]),c=>c.charCodeAt(0))],{type:'image/png'}));};
let neuPosen=null;const poseBild=async id=>{const b=FIG[id].neu;if(!b)return bild('pose/'+id+'.png');const im=await(neuPosen||=bild('pose/neu.png')),[x,y,w,h]=b.p,c=document.createElement('canvas');c.width=w;c.height=h;if(im.width)c.getContext('2d').drawImage(im,x,y,w,h,0,0,w,h);else c.width=0;return c;};
const need=ids=>Promise.all([...new Set(ids.map(bildId))].map(id=>{if(!FIG[id])return;const s=SHEET[id]||(SHEET[id]={});if(!s.p){s.p=bild(spriteURL(id)).then(im=>{s.im=im;});poseBild(id).then(im=>{if(im.height>200)s.st=im;if(FIG[id].p&&im.width)s.po=im;});}return s.p;}));
const LICHT={glut:['#ffd24a','#ff5a2c'],flut:['#c8ffff','#2cc8ff'],wurzel:['#f0ff9a','#7cf03c'],grab:['#ffc8ff','#d850ff'],licht:['#ffffff','#ffd84a'],sec:['#ffffff','#b4b4c4']};
const EWIG={glut:['#1c0414','#8a0c44','#ff4a5a','#ffe0b0'],flut:['#040c30','#0c4a9c','#30dcec','#f0ffff'],wurzel:['#04201c','#0c7c60','#58f0a4','#fcffd0'],grab:['#12041e','#5c10a4','#f054e4','#ffecff'],licht:['#2c1408','#c07818','#ffe070','#ffffff'],sec:['#050508','#4c4c58','#dcdce6','#ffffff']};
// Rohbild einer Haltung im Originalraster, mit leuchtenden Augen oder ewigem Aussehen
const roh=new Map();
function rohbild(id,b,fr){const s=SHEET[id],st=fr&&fr[0]==='i'?+fr.slice(1):-1;if(st>=0&&!s.st)fr=null;if(!b&&!fr)return s.im;const k=id+b+(fr||''),da=roh.get(k);if(da)return da;const F=FIG[id],c=document.createElement('canvas');c.width=fr&&st<0?128:F.w;c.height=fr&&st<0?128:F.h;const g=c.getContext('2d',{willReadFrequently:true});
  if(fr&&st>=0)g.drawImage(s.st,st%8*96,128+(st>>3)*96,96,96,0,0,96,96);else if(fr)g.drawImage(s.po,F.p[fr][0]*128,0,128,128,0,0,128,128);else g.drawImage(s.im,0,0);const f=HERO[id]?.f;
  if(b&&f){const hx=q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16));if(b===5){const d=g.getImageData(0,0,c.width,c.height),a=d.data,R=EWIG[f].map(hx),W=c.width,H=c.height,al=new Uint8Array(W*H);
      for(let i=0;i<W*H;i++){const o=i*4;if(a[o+3]<128)continue;al[i]=1;const L=(a[o]*.3+a[o+1]*.59+a[o+2]*.11)/255;if(L<.06)continue;const mx=Math.max(a[o],a[o+1],a[o+2]),sat=(mx-Math.min(a[o],a[o+1],a[o+2]))/mx,q=Math.min(2.999,Math.pow(L,.85)*3.2),n=q|0,t=q-n,m=.42+.34*(1-sat)*(L<.75?1:.4);for(let j=0;j<3;j++)a[o+j]=a[o+j]*(1-m)+(R[n][j]*(1-t)+R[n+1][j]*t)*m;}
      const[h1,h2]=LICHT[f].map(hx);for(const[C,ring]of[[h1,1],[h2,2]]){const neu=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(al[i])continue;if((x&&al[i-1]===ring)||(x<W-1&&al[i+1]===ring)||(y&&al[i-W]===ring)||(y<H-1&&al[i+W]===ring))neu.push(i);}for(const i of neu){al[i]=ring+1;const o=i*4;a[o]=C[0];a[o+1]=C[1];a[o+2]=C[2];a[o+3]=ring===1?255:120;}}g.putImageData(d,0,0);}
    if((!fr||st>=0&&st<8)&&F.au){const[h,m]=LICHT[f];for(const[x,y0]of F.au){const y=y0-(st>=0&&!F.s?HEB[st]:0);g.fillStyle=m;g.globalAlpha=.55;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);g.globalAlpha=1;g.fillStyle=h;g.fillRect(x,y,1,1);}}}
  roh.set(k,c);return c;}
/* Bewegung wie in alten Rollenspielen (27.12.2026, Liste mit 16 Wünschen): nur gemalte Einzelbilder, jedes steht einen Moment, nichts wird verformt oder überblendet.
   Je Bild: [ab wann 0..1, Name, vor, hoch], vor und hoch in ganzen Figurenpixeln. Fehlt ein Bild, nimmt ERSATZ das nächstbeste. */
const BILDER={
  atk:[[0,'steh',0,0],[.06,'z1',-1,0],[.17,'aus',-3,0],[.42,'z2',4,0],[.475,'hieb',8,0],[.62,'hieb',6,0],[.71,'z3',3,0],[.85,'steh',1,0],[.93,'steh',0,0]],
  ult:[[0,'steh',0,0],[.07,'z1',-1,0],[.17,'aus',-3,0],[.31,'aus',-2,6],[.37,'aus',-1,12],[.43,'ulti',3,7],[.48,'ulti',8,0],[.68,'ulti',6,0],[.79,'z3',3,0],[.9,'steh',0,0]],
  hit:[[0,'treff',-4,0],[.3,'treff',-3,0],[.6,'treff',-1,0],[.8,'steh',0,0]],
  die:[[0,'treff',-3,1],[.14,'treff',-6,3],[.28,'treff',-8,1],[.4,'treff',-9,0]]};
const ERSATZ={z1:['aus'],aus:['z1'],z2:['hieb'],hieb:['aus'],z3:['hieb'],ulti:['hieb','aus'],treff:[],l2:['l1'],l3:['l1'],l4:['l3','l1']};
const HEB=[0,0,1,1,2,2,1,1,1]; // Standbilder aus stand.py (8 Bilder je Atemzug): so weit hebt sich der Kopf, 8 ist Bild 3 mit geschlossenen Augen
function bildplan(an,t,F,ph=t){const p=F.p||{},da=n=>n==='steh'||p[n]?n:(ERSATZ[n]||[]).find(k=>p[k])||'steh',B=F.boss?.6:1,nr=((Math.floor(ph*8)%8)+8)%8,s=F.s?[3,4,4,5,5,4,4,3][nr]:0;t=Math.max(0,t);
  if(an==='run'){const q=Math.floor((t%1)*4)&3;return p.l1?[da(['l1','l3','l2','l4'][q]),0,s+(q&1)]:['steh',0,s+[0,2,3,1][q]];}
  const L=BILDER[an];if(L){let r=L[0];for(const e of L)if(t>=e[0])r=e;return[da(r[1]),Math.round(r[2]*B),s+Math.round(r[3]*B)];}
  return[Math.floor(uhr/1.8)%3===2&&nr===3?'i8':'i'+nr,0,s];}
// Fertiges Bild in Originalgröße (vergrößert wird erst beim Zeichnen). weg = 0..7: so weit ist die Figur schon in Pixel zerfallen
const fertig=new Map();
function fassung(id,n,white,b=0,weg=0){if(n==='steh')n=null;if(n&&n[0]==='i'){if(!SHEET[id].st)n=null;}if(!white&&!weg)return rohbild(id,b,n);const k=id+b+(n||'')+(white?'w':'')+weg;let c=fertig.get(k);if(c){fertig.delete(k);fertig.set(k,c);return c;}
  const im=rohbild(id,b,n);c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
  if(white){g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';}
  if(weg)for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const z=Math.sin(x*12.99+y*78.23)*43758.5;if(z-Math.floor(z)<weg/8+(y/im.height-.5)*-.3)g.clearRect(x,y,1,1);}
  fertig.set(k,c);if(fertig.size>400)fertig.delete(fertig.keys().next().value);return c;}
const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Figur mit dem Standpunkt auf (x,y) in Einheiten von g; t = Fortschritt der Bewegung, ph = Takt des Atmens 0..1. z*U*Maßstab wird auf ganze Bildschirmpixel gerundet
function putFig(g,wer,an,t,x,y,links,white,z=1,ph){const id=bildId(wer),b=id.endsWith('_e')?0:blick(wer),F=FIG[id],s=SHEET[id];if(!F||!s||!s.im)return;const[n,vor,auf]=s.po?bildplan(an,t,F,ph??t):['i0',0,0];
  const T=g.getTransform(),q=ganz(z*U*F.z*Math.abs(T.a||1)),flip=!!links!==!!F.li,gr=n!=='steh'&&n[0]!=='i'?16:0,c=fassung(id,n,white,b,an==='die'?Math.max(0,Math.min(7,Math.floor((t-.28)*11))):0),d=links?-1:1,w=c.width,ax=F.ax+gr;
  const X=Math.round(T.a*x+T.e)+d*vor*q-(flip?w-ax:ax)*q,Y=Math.round(T.d*y+T.f)-auf*q-(F.ay+(gr?26:0))*q;
  g.save();g.setTransform(flip?-q:q,0,0,q,flip?X+w*q:X,Y);g.imageSmoothingEnabled=false;g.drawImage(c,0,0);g.restore();}
// Schatten am Boden: eine Ellipse aus ganzen Figurenpixeln
function putSchatten(g,wer,an,t,x,y,links,z=1){const id=bildId(wer),F=FIG[id];if(!F||!SHEET[id]?.im)return;const T=g.getTransform(),q0=ganz(z*U*Math.abs(T.a||1)),q=q0*F.z,[,vor,auf]=bildplan(an,t,F),d=links?-1:1,R=Math.max(6,Math.round(F.sb/U/F.z*(1-Math.max(0,auf-(F.s?3:0))*.03)*(F.s?.8:1))),H=Math.max(2,Math.round(R*.2)),X=Math.round(T.a*x+T.e)+d*vor*q,Y=Math.round(T.d*y+T.f)-q;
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
const itemURL=i=>'gear/'+i.slot+'_'+i.set+'.png';
const icon=n=>{if(cache[n])return cache[n];const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');g.drawImage(SYMIMG,SYM.indexOf(n)*24,0,24,24,0,0,24,24);return cache[n]=c;};
