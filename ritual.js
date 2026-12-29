// Beschwörung: Runenkreis und Portal, Farbwechsel als Vorahnung, Kugeln bei mehreren Helden, dann der große Auftritt.
// Alles in einem groben Raster (rund 200 Einheiten breit), damit es zum Pixelstil passt.
const hexzahl=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// Bühne ist der gemalte Schrein der Fraktion (welt/o_<f>.webp, 216 x 432). fuss = Zeile, in der die Figur auf dem Podest steht. Drache in sechs Grautönen, das Spiel färbt ihn ein.
const ORTE={glut:{fuss:250},flut:{fuss:255},wurzel:{fuss:303},grab:{fuss:247},licht:{fuss:255},alle:{fuss:300},basis:{fuss:305}},TON={};

const alsToene=im=>{const c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height,x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]<128?255:Math.round(d[i*4]/51);return{a,w,h};};
for(const f in ORTE)window.bild('welt/o_'+f+'.webp').then(im=>ORTE[f].im=im).catch(()=>{});
// Gemalte Plattformen (bild/podeste.png): je Fraktion eine Zeile zu 64, links 88 breit, rechts 72 breit für viele Helden. Zahl = Zeile, in der die Füße stehen.
const PODEST={im:null,glut:39,flut:39,wurzel:33,grab:29,licht:36,sec:39,alle:29,basis:40},PODF=['glut','flut','wurzel','grab','licht','sec','alle','basis'];
window.bild('bild/podeste.png').then(im=>PODEST.im=im).catch(()=>{});
// z = Einheiten je Pixel, (x, y) = Punkt, auf dem der Held steht
function podest(q,f,x,y,z=1,klein=0){const im=PODEST.im,i=PODF.indexOf(f);if(!im||i<0)return;const b=klein?72:88,fu=klein?64-(64-PODEST[f])*72/88:PODEST[f];q.imageSmoothingEnabled=false;q.drawImage(im,klein?88:0,i*64,b,64,Math.round(x-b*z/2),Math.round(y-fu*z),b*z,64*z);}
// Dasselbe Podest doppelt so fein (bild/podeste_g.png, Zeilen 176 x 128) für Portal und Beschwörung: Zeile der Füße, halbe Breite und halbe Tiefe der Oberseite
const PODG={im:null,glut:[78,52,22],flut:[75,60,21],wurzel:[66,52,19],grab:[55,62,17],licht:[64,62,22],sec:[61,65,21],alle:[57,64,22],basis:[80,47,17]};
window.bild('bild/podeste_g.png').then(im=>PODG.im=im).catch(()=>{});
function podestG(q,f,x,y,t,C,auf=1){const i=PODF.indexOf(f),P=PODG[f];if(!PODG.im||i<0)return podest(q,f,x,y,2);q.imageSmoothingEnabled=false;q.drawImage(PODG.im,0,i*128,176,128,Math.round(x)-88,Math.round(y)-P[0],176,128);if(C)runenkreis(q,Math.round(x),Math.round(y),P[1]-4,t,C,auf,P[2]/P[1]);}
// Gemalte Oberseite je Podest: halbe Breite und halbe Tiefe in Podestpixeln. Der Lichtkreis liegt damit genau auf der Fläche, im Pixelraster des Podests
const PLATTE={glut:[25,10],flut:[31,10],wurzel:[30,11],grab:[31,10],licht:[32,9],sec:[33,10],alle:[31,10],basis:[23,8]};
function podestKreis(q,f,x,y,z,t,C,auf=1,klein=0){const P=PLATTE[f]||PLATTE.sec,m=klein?72/88:1;q.save();q.translate(Math.round(x),Math.round(y-z));q.scale(z,z);runenkreis(q,0,0,Math.round(P[0]*m),t,C,auf,P[1]/P[0],klein);q.restore();}
// Farben der Fraktionen von dunkel nach hell
const FARBE={glut:['#2a0812','#6e1618','#ff7a2c','#ffe08a'],flut:['#081434','#12407e','#4cc4f5','#dcfbff'],wurzel:['#081e14','#1c5028','#9fe040','#f2ffb8'],grab:['#150830','#3e1a78','#b478ff','#f0e0ff'],licht:['#301a08','#7c4614','#ffce4a','#fff8d0'],alle:['#1c0a34','#5a2a90','#ffc84a','#fff4c8'],basis:['#0c1a1c','#1f4a4a','#ffb45c','#fff0cc']};
// Sechs flache Töne von fast schwarz über A und B bis fast weiß
const FT={};const ftoene=(cA,cB)=>FT[cA+cB]||(FT[cA+cB]=(()=>{const A=hexzahl(cA),B=hexzahl(cB),m=(p,q,u)=>p.map((v,i)=>v+(q[i]-v)*u|0);return Uint32Array.from([m([6,5,14],A,.08),m([8,6,20],A,.42),A,m(A,B,.55),B,m(B,[255,255,255],.72)].map(c=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0));})());
// Ellipse aus Punkten, von/bis = Ausschnitt, lueck = gestrichelt
function ovalRoh(q,x,y,rx,ry,c,w=1,von=0,bis=1,lueck=0){const n=Math.max(16,Math.ceil((rx+ry)*3.2));q.fillStyle=c;for(let i=Math.floor(n*von);i<n*bis;i++){if(lueck&&i%lueck>lueck*.6)continue;const a=i/n*6.2832;q.fillRect(Math.round(x+Math.cos(a)*rx),Math.round(y+Math.sin(a)*ry),w,w);}}
// Gleiche Kreise werden ab dem zweiten Mal als fertiges Bild kopiert statt Punkt für Punkt gemalt
const OV=new Map();function oval(q,x,y,rx,ry,c,w=1,von=0,bis=1,lueck=0){if(bis===1&&!von){rx=Math.round(rx);ry=Math.round(ry);}if(bis!==1||von||rx<6)return ovalRoh(q,x,y,rx,ry,c,w,von,bis,lueck);const k=rx+'_'+ry+c+w+'_'+lueck;let b=OV.get(k);if(b===undefined){if(OV.size>150)OV.clear();OV.set(k,0);return ovalRoh(q,x,y,rx,ry,c,w,von,bis,lueck);}
  if(!b){b=document.createElement('canvas');b.width=rx*2+w+2;b.height=ry*2+w+2;ovalRoh(b.getContext('2d'),rx+1,ry+1,rx,ry,c,w,0,1,lueck);OV.set(k,b);}const s=q.imageSmoothingEnabled;q.imageSmoothingEnabled=false;q.drawImage(b,Math.round(x)-rx-1,Math.round(y)-ry-1);q.imageSmoothingEnabled=s;}
const RUNE=['101111101001010','010111101101111','110010011010110','111010111010101','101010111010010','011100111001110']; // Zeichen im Runenkreis, je 3 x 5 Punkte
function rune(q,i,x,y,c){q.fillStyle=c;for(let k=0;k<15;k++)if(RUNE[i%6][k]==='1')q.fillRect(Math.round(x)-1+k%3,Math.round(y)-2+(k/3|0),1,1);}
// Runenkreis auf dem Boden: drei Ringe zünden nacheinander von innen nach außen (auf = 0 bis 1)
function runenkreis(q,X,B,R,t,C,auf=1,v=.25,klein=0){const z=(a,b)=>Math.max(0,Math.min(1,(auf-a)/(b-a))),a1=z(0,.4),a2=z(.25,.75),a3=z(.6,1);
  if(a1){q.globalAlpha=.3*a1;q.fillStyle=C[1];for(let j=-R*v|0;j<=R*v;j++){const w=Math.sqrt(Math.max(0,1-(j/(R*v))**2))*R;q.fillRect(Math.round(X-w),Math.round(B+j),Math.round(w*2),1);}q.globalAlpha=1;oval(q,X,B,R*.5,R*.5*v,C[3],1,0,a1);}
  if(a2){oval(q,X,B,R*.78,R*.78*v,C[2],1,0,a2,9);for(let i=0;i<8;i++)if(i/8<a2){const a=i*.7854-t*.35;if(klein){q.fillStyle=C[3];q.fillRect(Math.round(X+Math.cos(a)*R*.64),Math.round(B+Math.sin(a)*R*.64*v),1,1);}else rune(q,i,X+Math.cos(a)*R*.64,B+Math.sin(a)*R*.64*v,C[3]);}}
  if(a3){oval(q,X,B,R,R*v,C[2],1,0,a3);for(let i=0;i<12;i++)if(i/12<a3){const a=i*.5236+t*.5,x=X+Math.cos(a)*R,y=B+Math.sin(a)*R*v;q.fillStyle=C[3];q.fillRect(Math.round(x),Math.round(y),i%3?1:2,1);}}}
// Das Element der Fraktion steigt rund um die Mitte gerade auf (Blätter fallen): Glut, Blasen, Blätter, Seelen, Sterne. vorn = Hälfte vor oder hinter der Figur
function element(q,f,X,B,t,vorn,o={}){const C=FARBE[f],n=Math.round((o.n||26)*(OPT.wenig?.4:1)),R=o.r||62,Hh=o.h||120,tm=o.tempo||1;for(let i=0;i<n;i++){if((i%2>0)!==vorn)continue;const e=(zf(i,31)+t*(.12+zf(i,32)*.1)*tm)%1,x=Math.round(X+(zf(i,34)*2-1)*R*1.1+Math.sin(t*1.1+i*2.1)*3),y=Math.round(B-(f==='wurzel'?1-e:e)*Hh+(vorn?1:-1)*zf(i,33)*R*.2),k=e<.12||e>.88?0:1,c=C[i%3?2:3];q.fillStyle=c;
  if(f==='glut'){q.fillRect(x,y,1+k,1+k);if(k)q.fillRect(x+(Math.sin(t*9+i)>0),y-2,1,2);}
  else if(f==='flut'){const g=k?1+i%3:1;if(g<2)q.fillRect(x,y,2,2);else{oval(q,x,y,g,g,c);q.fillStyle='#fff';q.fillRect(x-1,y-1,1,1);}}
  else if(f==='wurzel'){const d=Math.sin(t*3+i*1.7);q.fillRect(x,y,d>.2?4:3,d>.2?2:3);q.fillStyle=C[1];q.fillRect(x+1,y+1,1,1);}
  else if(f==='grab'){const w=Math.round(Math.sin(t*6+i));q.fillRect(x-1,y-1,3,3);q.fillRect(x+w,y-4,1,3);if(k){q.fillStyle='#fff';q.fillRect(x,y,1,1);}}
  else{const g=k*(1+(Math.sin(t*4+i*2)>0));q.fillRect(x-g,y,g*2+1,1);q.fillRect(x,y-g,1,g*2+1);}}}
/* Bodeneffekt der Fraktion ab 4 Sternen (fx/boden.png aus bau15.py): Lavaring, Brandung, Wurzelkranz, Geisterfeuer, Lichtfedern. Vier gemalte Stufen, u in Sekunden.
   Der Held steht in der Mitte des Rings: erst die hintere Hälfte (vorn=false), dann der Held, dann die vordere */
const BOD={im:null,w:64,h:72,y:58,z:['glut','flut','wurzel','grab','licht'],dauer:1.7};window.bild('fx/boden.png').then(im=>{BOD.im=im;});
function bodenFx(q,f,X,B,u,vorn,z=2){const r=BOD.z.indexOf(f),D=BOD.dauer;if(!BOD.im||r<0||u<0||u>=D)return;const s=u<.12?0:u<.26?1:u<D-.5?2:3,a=u>D-.3?Math.ceil((D-u)/.075)/4:1,oben=vorn?BOD.y:0,h=vorn?BOD.h-BOD.y:BOD.y;
  const mal=()=>q.drawImage(BOD.im,s*BOD.w,r*BOD.h+oben,BOD.w,h,Math.round(X)-BOD.w*z/2,Math.round(B)+(oben-BOD.y)*z,BOD.w*z,h*z);
  q.save();q.imageSmoothingEnabled=false;q.globalAlpha=a;mal();if(s===2&&!OPT.wenig){q.globalCompositeOperation='lighter';q.globalAlpha=u<.34?.55:[.05,.16,.26,.16][Math.floor(u*9)%4];mal();}q.restore();}
// Weiches Leuchten in flachen Stufen, das sich über das Bild legt statt es zu verdecken
function schein(q,x,y,R,c,a=1){const alt=q.globalCompositeOperation;q.globalCompositeOperation='lighter';q.fillStyle=c;for(let i=0;i<6;i++){const r=R*(1-i*.15);q.globalAlpha=.055*a;for(let j=-Math.floor(r);j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*.86);q.fillRect(Math.round(x)-w,Math.round(y)+j,w*2,1);}}q.globalAlpha=1;q.globalCompositeOperation=alt;}
// Wesen der Fraktionen und der Secrets (fx/w_*.png, gemalt): Sie erscheinen ab 5 Sternen hinter dem Helden. Nie gedreht oder verzerrt, alle im Raster der Figuren
const WB={},WN={fleder:3,schwert:7};
const WLAGE={maul:[0,0,104,99],phoenix:[104,0,112,99],wal:[216,0,96,93],ranke:[312,0,52,92],schwinge:[364,0,56,85],statue4:[420,0,76,84],kokon:[0,99,58,77],k_blau_1:[58,99,58,77],k_blau_2:[116,99,58,77],k_gold_1:[174,99,58,77],k_gold_2:[232,99,58,77],k_vio_1:[290,99,58,77],k_vio_2:[348,99,58,77],mond:[406,99,76,76],schwert:[0,176,462,66],statue3:[0,242,75,65],phoenix2:[75,242,112,63],rabe:[187,242,44,49],k_blau_o:[231,242,60,45],k_gold_o:[291,242,60,45],k_vio_o:[351,242,60,44],statue2:[411,242,66,31],fleder:[0,307,78,18],statue1:[78,307,67,12]};window.bild('fx/wesen.png').then(b=>{for(const n in WLAGE){const[x,y,w,h]=WLAGE[n],neu=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},im=neu(),sp=neu(),g=sp.getContext('2d');im.getContext('2d').drawImage(b,x,y,w,h,0,0,w,h);g.scale(-1,1);g.drawImage(im,-w,0);WB[n]={im,sp};}}).catch(()=>{}); // ein Blatt, gebaut von werkzeuge/wesenblatt.py
// Bild nr aus dem Streifen n: Der Punkt (ax, ay) des Bildes liegt auf (x, y). von/bis = sichtbarer Teil der Höhe, sp = gespiegelt
function wbild(q,n,nr,x,y,z,sp=0,ax=.5,ay=.5,von=0,bis=1){const o=WB[n];if(!o)return;const a=WN[n]||1,w=o.im.width/a,h=o.im.height,y0=Math.round(h*von),h2=Math.round(h*bis)-y0;if(h2<1)return;q.imageSmoothingEnabled=false;q.drawImage(sp?o.sp:o.im,(sp?a-1-nr:nr)*w,y0,w,h2,Math.round(x)-Math.round(w*(sp?1-ax:ax))*z,Math.round(y)+(y0-Math.round(h*ay))*z,w*z,h2*z);}
let mondC=null;
// Der Mond wird angebissen: biss 0 bis 1
function mond(q,x,y,z,biss){const o=WB.mond;if(!o)return;const w=o.im.width,h=o.im.height;mondC=mondC||document.createElement('canvas');mondC.width=w;mondC.height=h;const g=mondC.getContext('2d');g.drawImage(o.im,0,0);if(biss>0){g.globalCompositeOperation='destination-out';const R=w*.56,cx=w*(1.62-1.12*biss),cy=h*(.5+.1*(1-biss));for(let j=0;j<h;j++){const d=R*R-(j-cy)**2;if(d>0){const b=Math.round(Math.sqrt(d));g.fillRect(Math.round(cx)-b,j,b*2,1);}}g.globalCompositeOperation='source-over';}q.imageSmoothingEnabled=false;q.drawImage(mondC,Math.round(x)-(w>>1)*z,Math.round(y)-(h>>1)*z,w*z,h*z);}
// wer = Fraktion oder Name des Secrets, u = Sekunden seit dem Erscheinen, z = Einheiten je Pixel, vorn = Teil vor dem Helden, RA = halbe Breite des Bildes
function wesen(q,wer,X,B,u,vorn,z=1,RA=108){if(u<0)return;const s=(v,l)=>{v=Math.max(0,Math.min(1,v/l));return v*v*(3-2*v);};
  if(wer==='glut'){if(vorn)return;const e=s(u,.6),fl=Math.floor(u*(u<1.3?7:3))%2;q.save();q.beginPath();q.rect(X-400,B-600,800,600);q.clip();const ab=fl&&WB.phoenix2;wbild(q,ab?'phoenix2':'phoenix',0,X,B-(-30+e*122+(fl?2:-1))*z,z,0,.5,ab?.02:.283);q.restore();}
  else if(wer==='flut'){if(vorn)return;/* Geisterwal: taucht hinter dem Helden aus der Tiefe auf und schwebt dort ruhig */const e=s(u,.9),y=B-(80*e-70*(1-e)+Math.round(Math.sin(u*1.3)*2))*z*.62;q.save();q.beginPath();q.rect(X-400,B-600,800,600+4*z);q.clip();wbild(q,'wal',0,X+Math.round(-9-(1-e)*30+Math.sin(u*.8)*2)*z,y,z);for(let i=0;i<(OPT.wenig?6:16);i++){const v=(zf(i,57)+u*.35)%1;q.fillStyle=i%3?'#4cc4f5':'#dcfbff';q.fillRect(Math.round(X+(zf(i,58)*2-1)*52*z),Math.round(B-v*110*z),z,z);}q.restore();}
  else if(wer==='wurzel'){const R=vorn?[[-41,9,.5,.5,1],[41,9,.62,.5,0]]:[[-46,2,0,1,0],[46,2,.1,1,1],[-25,-3,.3,.9,1],[25,-3,.4,.9,0]];for(const[x,y,d,h,m]of R){const e=s(u-d,.7)*h;if(e>0)wbild(q,'ranke',0,X+x*z,B+(y+(1-h)*0)*z,z,m,.5,h>.6?1:h,h>.6?1-e:h-e,h>.6?1:h);}}
  else if(wer==='grab'){const n=OPT.wenig?12:30;for(let i=0;i<n;i++){if((i%4===0)!==vorn)continue;const v=u*(.4+zf(i,71)*.16)-(i/n)*.75;if(v<0)continue;const e=v%1,a=-Math.PI*(.04+.92*zf(i,72+Math.floor(v)%7)),r=e*(RA*1.35+20*z),x=X+Math.cos(a)*r+Math.sin(u*4+i)*3*z,y=B-22*z+Math.sin(a)*r*1.25+Math.cos(u*5+i*2)*3*z;wbild(q,'fleder',[0,1,2,1][Math.floor(u*11+i)%4],x,y,z,i%2);}}
  else if(wer==='licht'){if(vorn)return;for(let k=0;k<7;k++){const o=[3,2,4,1,5,0,6][k],e=s(u-k*.07,.22);if(!e)continue;const w=(o-3)*26*Math.PI/180,r=(46+(1-e)*70+(Math.floor(u*2.5+k*.5)%2))*z;q.globalAlpha=e<.4?.5:1;wbild(q,'schwert',o,X+Math.sin(w)*r,B-46*z-Math.cos(w)*r,z);}q.globalAlpha=1;}
  else if(wer==='nyxaria'){if(vorn)return;const e=s(u,.6),y=B-(20+e*66)*z,k=s(u-.55,.6);if(k>0){q.save();q.beginPath();q.rect(X-400,B-600,800,600);q.clip();wbild(q,'maul',0,X,y+(1-k)*60*z,z,0,.5,.6);q.restore();}if(u<1.9)mond(q,X,y,z,s(u-1.15,.65));}
  else if(wer==='elyrion'){if(vorn)return;for(const[d,y,h]of[[.25,-20,.8],[0,-40,1]])for(const m of[0,1]){const e=s(u-d,.55)*1,br=e*70*z;if(!e)continue;q.save();q.beginPath();q.rect(m?X-br:X,B-600,br,700);q.clip();wbild(q,'schwinge',0,X+(m?-3:3)*z,B+(y+(1-e)*14+Math.floor(u*1.6)%2)*z,z,m,0,1);q.restore();}}}

const Ritual=(()=>{
  const STUFE=[['#4c5a66','#c8d4dc'],['#1f58d0','#7fd0ff'],['#8420d0','#e29cff'],['#d87a08','#ffe680'],['#3c3c4a','#f6f6fc']],ROH=['#262244','#8d86c8']; // Secrets: Schwarz und Weiß
  STUFE[-1]=['#5a4028','#d8b088']; // 1 Stern, 0 = 2 Sterne. ROH = noch verhüllt
  const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},hoch=t=>{t=Math.max(0,Math.min(1,t));return 1+2.7*(t-1)**3+1.7*(t-1)**2;},zu=(a,b)=>a+Math.random()*(b-a);
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let an=false,L=[],solo=[],si=0,ph='',t=0,last=0,box,cv,g,low,b,W,H,K,DP,best=1,fertig=null,P=[],ringe=[],leute=[],reihe=[],warte=0,ruf=null,blende=0,blendeC='#fff',ruck=0,tk=takt(),tor='glut',hall={},uhr=0,cam={z:1,x:0,y:0},lt=null,glut={};
  const klang=(k,n,o)=>{if(hall[k])return;hall[k]=1;Klang.play(n,o);};
  const px=(q,x,y,s,c)=>{q.fillStyle=c;q.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s);};
  const funke=(x,y,n,C,v,o={})=>{if(OPT.wenig)n=Math.ceil(n*.35);for(let i=0;i<n;i++){const a=o.a!==undefined?o.a+zu(-.5,.5)*(o.br||1):zu(0,6.283),s=v*zu(.35,1);P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.auf||0),g:o.g??60,l:zu(.4,1)*(o.l||1),t:0,c:C[i%C.length],s:Math.random()<.45?2:1});}};
  const ring=(x,y,r,c,o={})=>ringe.push({x,y,r,c,t:0,l:o.l||.6,f:o.f||1,w:o.w||3});
  function mass(){const r=box.getBoundingClientRect();DP=Math.min(3,devicePixelRatio||1);K=Math.max(1,Math.round(r.width*DP/200));W=Math.ceil(r.width*DP/K);H=Math.ceil(r.height*DP/K);cv.width=W*K;cv.height=H*K;for(const k in PL)delete PL[k];for(const k in PB)delete PB[k];cv.style.width=W*K/DP+'px';cv.style.height=H*K/DP+'px';g=cv.getContext('2d');low=document.createElement('canvas');low.width=W+2*RAND;low.height=H+2*RAND;b=low.getContext('2d');b.translate(RAND,RAND);GB={};lt=null;}
  // Kamera: der Punkt (x,y) steht in der Bildmitte, ohne über den Rand zu schauen
  const kam=()=>{const z=cam.z,hx=W/2/z,hy=H/2/z,x=Math.max(hx,Math.min(W-hx,cam.x)),y=Math.max(hy,Math.min(H-hy,cam.y));g.setTransform(K*z,0,0,K*z,Math.round((W/2-x*z)*K),Math.round((H/2-y*z)*K));};

  function kugeln(x,y,r,[k,m,a]){for(const[f,c,al]of[[1.7,a,.55],[1.3,m,1],[.8,k,1]]){b.globalAlpha=al;b.fillStyle=c;const R=r*f;for(let j=-Math.floor(R);j<=R;j++){const w=Math.sqrt(R*R-j*j);b.fillRect(Math.round(x-w),Math.round(y+j),Math.round(w*2),1);}}b.globalAlpha=1;}

  /* 3. Zehn Helden: Die Halle der Ewigen. In einer dunklen Gruft gehen zehn Feuerschalen an, vom Tor nach vorn.
     Die Farbe des Feuers ist das Vorzeichen, dann erwacht jeder Held einzeln aus dem Stein, die Besten zuletzt. */
  const RAND=8; // so weit ist das grobe Bild auf jeder Seite größer als der Bildschirm, damit beim Wackeln nie ein leerer Rand zu sehen ist
  /* Halle der Ewigen (fx/halle.webp, halle_aus.webp aus mal16.py + bau16.py, 240 x 517): die Gruft, in der die Helden der Legenden als Stein ruhen.
     FEUER = Flammen [x, y, Größe] in der Reihenfolge, in der sie angehen, TUER = Mitte, Oberkante, Unterkante des Tors */
  const HALLE={an:null,aus:null,f:{}},FEUER=[[104,276,3],[136,276,3],[149,288,4],[92,289,4],[82,300,5],[159,299,5],[171,317,7],[70,318,7],[46,348,9],[195,346,9]],TUER=[120,148,286];let wolken=null;
  // Kammer der Flamme (fx/kammer.webp, kammer_aus.webp aus mal17.py + bau17.py): Hier wird ein einzelner Held gerufen, eine einzige große Schale
  const KAMMER={an:null,aus:null,f:{}},GLUT=[[124,292,14]];let RAUM=HALLE,FE=FEUER;
  for(const[R,n]of[[HALLE,'halle'],[KAMMER,'kammer']])for(const[k,z]of[['an',''],['aus','_aus']])window.bild('fx/'+n+z+'.webp').then(im=>R[k]=im).catch(()=>{});window.bild('fx/wolken.png').then(im=>wolken=im).catch(()=>{});
  const RUHE=.8,FALL=[0,.28,.48,.66,1,1.14,1.26,1.36,1.75,2.2],VOR=RUHE+FALL[9]+.55;
  let sk=0,da=[],fokus=null,fokusT=0,unten=28,geladen=0,eilig=null; // unten = so viel Platz braucht der Knopf
  const gefaerbt=(im,c)=>{const f=im.fb||(im.fb={});if(f[c])return f[c];const e=document.createElement('canvas');e.width=im.width;e.height=im.height;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,e.width,e.height);return f[c]=e;};
  function aufstellen(){[RAUM,FE]=L.length>1?[HALLE,FEUER]:[KAMMER,GLUT];leute=L.map((x,k)=>({...x,k,auf:0,los:Math.random()}));reihe=leute.slice().sort((p,q)=>p.r-q.r||p.los-q.los);sk=0;eilig=null;}
  const decke=(q,c)=>{q.fillStyle=c;q.fillRect(-RAND,-RAND,W+2*RAND,H+2*RAND);};
  // Halle in einer Feuerfarbe (null = das gemalte Orange)
  const halleBild=c=>{const im=RAUM.an;if(!c||!im)return im;if(RAUM.f[c])return RAUM.f[c];const e=document.createElement('canvas');e.width=im.width;e.height=im.height;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='color';x.fillStyle=c;x.fillRect(0,0,e.width,e.height);return RAUM.f[c]=e;};
  const ort=()=>[Math.round((W-240)/2),Math.round(Math.max(H+RAND-517,Math.min(-RAND,H*.93-400)))];
  // Ein Lichtfleck in vier Stufen als Schablone
  const FLECK=document.createElement('canvas');FLECK.width=FLECK.height=64;{const x=FLECK.getContext('2d');for(const[R,a]of[[32,.16],[25,.28],[18,.45],[11,.9]]){x.fillStyle=`rgba(255,255,255,${a})`;for(let j=-R;j<R;j++){const w=Math.round(Math.sqrt(R*R-j*j));x.fillRect(32-w,32+j,w*2,1);}}}
  let lichtC=null;
  // kraft(i) = wie hell Feuer i brennt (0 bis 1,5), C = Farbe der Flammen
  function halle(kraft,C,dt=0){const[ox,oy]=ort();b.imageSmoothingEnabled=false;b.fillStyle='#05040c';b.fillRect(-RAND,-RAND,W+2*RAND,H+2*RAND);if(!RAUM.an||!RAUM.aus)return[ox,oy];b.drawImage(RAUM.aus,ox,oy);decke(b,'rgba(3,3,12,.42)');
    const im=halleBild(C),q0=lichtC=lichtC||document.createElement('canvas');if(q0.width!==240||q0.height!==517){q0.width=240;q0.height=517;}const q=q0.getContext('2d');q.globalCompositeOperation='source-over';q.clearRect(0,0,240,517);q.imageSmoothingEnabled=false;let an2=0;
    FE.forEach(([x,y,s],i)=>{const k=kraft(i);if(k<=0)return;an2++;const R=Math.round((34+s*8)*k*(1+.05*Math.sin(uhr*11+i*2.3)+.03*Math.sin(uhr*23+i)));q.drawImage(FLECK,x-R,y-R,R*2,R*2);});
    if(!an2)return[ox,oy];q.globalAlpha=FE.length>1?an2*.022:Math.min(.8,kraft(0)*.65);q.fillStyle='#fff';q.fillRect(0,0,240,517);q.globalAlpha=1;q.globalCompositeOperation='source-in';q.drawImage(im,0,0);q.globalCompositeOperation='source-over';
    // Schalen, die noch nicht brennen, bleiben leer; brennende flackern (jeder zweite Takt gespiegelt)
    FE.forEach(([x,y,s],i)=>{const k=kraft(i),w=s+3,h=s*2+4,y0=Math.round(y-s*1.5-2);if(k<=0){q.globalCompositeOperation='destination-out';for(let j=0;j<3;j++)q.drawImage(FLECK,x-w*2,y-w*2-s*.4,w*4,w*4);q.globalCompositeOperation='source-over';}else{if(!OPT.wenig&&Math.floor(uhr*8+i*1.7)%2){q.save();q.translate(x*2,0);q.scale(-1,1);q.globalCompositeOperation='lighten';q.drawImage(im,x-w,y0,w*2,h-4,x-w,y0-1,w*2,h-4);q.restore();}
      if(dt&&Math.random()<dt*(OPT.wenig?1:3.2)*k)P.push({x:ox+x+zu(-s/2,s/2),y:oy+y-s,vx:zu(-5,5),vy:zu(-34,-16),g:-8,l:zu(.6,1.4),t:0,c:C?(Math.random()<.5?C:'#ffffff'):(Math.random()<.5?'#ff9a3c':'#ffe08a'),s:1});}});
    b.drawImage(q0,ox,oy);return[ox,oy];}
  /* 1. bis 3.: Die Gruft liegt im Dunkeln. Zehn Feuerschalen gehen nacheinander an, die letzte nach einer Pause. Dann verrät das Feuer die Seltenheit:
     violett bis 4 Sterne, golden bei 5 Sternen. Bei einem Secret erlöschen alle auf einen Schlag, Stille, dann brennen sie weiß. Zum Schluss bricht Licht durch das Tor */
  function feuerhalle(dt){vorbauen();const sec=best>3,gold=best===3,v=t-VOR,aus=sec?1:0,o=weich((v-aus)/.35),VD=sec?2.3:1.35,C=sec?'#dfe4ff':gold?'#ffa024':'#a03cff',F=sec?ROH:STUFE[Math.max(2,Math.min(3,best))];
    const kraft=i=>{if(da[i]===undefined)return 0;const e=uhr-da[i],k=Math.min(1,e/.16)*(1+Math.max(0,.55-e)*.9);if(v<=0)return k;if(sec&&v<aus)return v<.1?1-v/.1:0;return(sec?Math.min(1,(v-aus)/.12):1)*(1+.45*o);};
    for(let i=0;i<10;i++)if(da[i]===undefined&&t>=RUHE+FALL[i]){da[i]=uhr;const[x,y,s]=FEUER[i],[ox,oy]=ort(),gr=i===9;ruck=Math.max(ruck,gr?6:1.5);funke(ox+x,oy+y,gr?34:10+s,['#ff9a3c','#ffe08a','#ff5a1c'],gr?120:50+s*4,{auf:50,g:60});Klang.play('magie_glut',{v:gr?.9:.35+s*.03});if(gr){Klang.play('ulti_glut',{v:.6});ring(ox+x,oy+y,W*.6,'#ffb45c',{l:.6,w:3});}}
    const[ox,oy]=halle(kraft,v>aus?C:null,dt);
    if(v>0){if(!hall.vz){hall.vz=1;if(sec){Klang.play('tod_boss',{v:.7});ruck=5;}}
      if(v>aus&&!hall.vf){hall.vf=1;ruck=Math.max(ruck,sec?12:gold?9:5);blende=Math.max(blende,sec?.6:.35);blendeC=C;Klang.play(sec?'enthuellt':gold?'legendaer':'episch',{v:.7});Klang.play('wucht',{v:.7});for(const[x,y,s]of FEUER)funke(ox+x,oy+y,8+s,[C,'#ffffff',F[1]],90,{auf:60,g:50});}
      // Das Tor: erst ein Spalt aus Licht, dann bricht es auf
      const e=(v-aus)/(VD-aus);if(e>0){const x=ox+TUER[0],y=oy+TUER[1],h=TUER[2]-TUER[1],br=Math.max(1,Math.round(1+e*e*e*18));b.globalCompositeOperation='lighter';b.fillStyle=gold?'#ff9a2a':C;const bogen=(w,j)=>Math.min(w,Math.round(22*Math.sqrt(Math.min(1,(j+2)/40))));for(const[m,a]of[[3.2,.2],[2,.3]]){b.globalAlpha=a*Math.min(1,e*3);const w=Math.round(br*m)+2;for(let j=0;j<h;j+=2)b.fillRect(x-bogen(w,j),y+j,bogen(w,j)*2,2);}
        b.globalAlpha=Math.min(1,e*3);b.fillStyle='#ffffff';for(let j=2;j<h;j+=2){const w=bogen(Math.ceil(br/2),j);b.fillRect(x-w,y+j,w*2,2);}b.globalAlpha=.16*e;b.fillStyle=gold?'#ff9a2a':C;for(let j=0;j<H+RAND-y-h;j+=3){const w=Math.round(br*1.5+j*.42*e);b.fillRect(x-w,y+h+j,w*2,3);}b.globalAlpha=1;b.globalCompositeOperation='source-over';schein(b,x,y+h/2,40+90*e,C,1.3*e);}}
    // Ruhe: Aus dem Schwarz wird die Gruft sichtbar
    if(t<.8)decke(b,`rgba(0,0,0,${1-weich(t/.8)})`);ziehen(true);
    if(v>VD){licht[0]=ox+TUER[0];licht[1]=oy+(TUER[1]+TUER[2])/2;if(HIMMEL.im&&reihe.length>1){halten('licht',0,'#e8e4ff');start('himmel');}else naechster();}}
  /* Zehn Helden, zweiter Teil: Der Himmel der zehn Sterne (fx/himmel.webp aus mal24.py + bau24.py, 240 x 633). Aus dem Steinkreis schießen zehn Lichter hoch, die Kamera fliegt mit. Ganz oben werden sie
     ein Sternbild und zeigen ihre Seltenheit, dann stürzen sie zurück: neun in die Steine, der beste nach einem Atemzug Stille mitten in den Kreis. Aus der Lichtsäule tritt der erste Held.
     Alles in Bildkoordinaten: x 0 bis 240, y 0 oben im Bild, darüber (negativ) nur Sterne. HZ = Zeitplan */
  const HIMMEL={im:null},STEINE=[[48,474],[194,474],[80,469],[159,469],[120,463],[33,513],[205,513],[60,536],[180,535]],KREIS=[120,532],GIPFEL=-190,HZ={auf:.35,kranz:1.6,farbe:2.1,fall:3.15,letzter:4.75,schlag:5.2,ende:6.2};
  window.bild('fx/himmel.webp').then(im=>HIMMEL.im=im).catch(()=>{});let sterneH=[];
  function strahlen(x,y,l,c,a){b.globalAlpha=a;b.fillStyle=c;for(let i=1;i<l;i++){const s=i<l*.4?2:1;b.fillRect(x-i,y,s,1);b.fillRect(x+i,y,s,1);b.fillRect(x,y-i,1,s);b.fillRect(x,y+i,1,s);if(i<l*.45){b.fillRect(x-i,y-i,1,1);b.fillRect(x+i,y-i,1,1);b.fillRect(x-i,y+i,1,1);b.fillRect(x+i,y+i,1,1);}}b.globalAlpha=1;}
  function himmel(dt){if(wartet()&&ueb.t<REIN)t=0;vorbauen();const Z=HZ,n=reihe.length,ox=Math.round((W-240)/2),tief=633-H-RAND,F=r=>STUFE[Math.max(0,Math.min(4,r))],B=F(best),eins=(k,f)=>{if(!hall[k]){hall[k]=1;f();}};
    // Kamera: mit hoch, oben halten, mit runter
    const u1=weich((t-Z.auf)/(Z.kranz-Z.auf)),u2=weich((t-Z.fall-.1)/.8),oben=GIPFEL-H*.5,cy=Math.round(tief+(oben-tief)*(u1-u2)+(u1>=1&&!u2?Math.sin((t-Z.kranz)*1.2)*3:0)),tempo=t<Z.kranz?Math.sin(Math.PI*Math.max(0,(t-Z.auf)/(Z.kranz-Z.auf))):t>Z.fall?Math.sin(Math.PI*Math.min(1,Math.max(0,(t-Z.fall-.1)/.8))):0;
    b.imageSmoothingEnabled=false;b.fillStyle='#100a18';b.fillRect(-RAND,-RAND,W+2*RAND,H+2*RAND);if(cy<RAND)for(let i=0;i<60;i++){const y=-400-Math.round(zf(i,41)*220)-cy;if(y<-RAND||y>H+RAND)continue;const f=zf(i,43),an=Math.sin(uhr*(1+f*3)+i)>-.5;b.fillStyle=f>.8?'#ffffff':f>.4?'#a9a4d8':'#5b5288';b.fillRect(Math.round(zf(i,42)*(W+2*RAND))-RAND,y,f>.93?2:1,f>.93?2:1);if(f>.95&&an)strahlen(Math.round(zf(i,42)*(W+2*RAND))-RAND,y,4,'#cfc8ff',.6);}
    b.drawImage(HIMMEL.im,ox,-cy);if(cy<RAND){b.save();b.translate(0,-cy);b.scale(1,-1);b.drawImage(HIMMEL.im,0,0,240,400,ox,0,240,400);b.restore();}
    // Fahrtwind
    if(tempo>.15&&!OPT.wenig){b.fillStyle='#b9b2ea';for(let i=0;i<26;i++){const l=(14+zf(i,51)*50)*tempo,v=(t<Z.kranz?1:-1)*(500+zf(i,52)*500),y=((zf(i,53)*900+uhr*v)%(H+120)+H+120)%(H+120)-60;b.globalAlpha=.12+.2*zf(i,54);b.fillRect(Math.round(zf(i,55)*W),Math.round(y),1,Math.round(l));}b.globalAlpha=1;}
    const KX=KREIS[0]+ox,KY=KREIS[1]-cy,still=t>Z.letzter-.75&&t<Z.schlag,offen=t>=Z.schlag,s5=t-Z.schlag;
    // Start: der Kreis glüht auf und wirft die Lichter hoch
    if(t<Z.auf+.5){const e=Math.min(1,t/Z.auf),a=t<Z.auf?e:1-(t-Z.auf)/.5;b.globalCompositeOperation='lighter';b.globalAlpha=.9*a;for(const[rx,ry]of[[74,29],[50,20],[24,10]])oval(b,KX,KY,rx,ry,'#cfc8ff',1);b.fillStyle='#cfc8ff';for(const[w,al]of[[26,.12],[16,.2],[7,.5]]){b.globalAlpha=al*a;b.fillRect(Math.round(KX-w*e),-RAND,Math.round(w*e)*2,KY+RAND);}b.globalAlpha=1;b.globalCompositeOperation='source-over';schein(b,KX,KY,70*e,'#8f86ff',a);}
    if(t>=Z.auf)eins('h1',()=>{ruck=9;Klang.play('ulti_licht',{v:.7});Klang.play('wucht',{v:.7});funke(KX,KY,40,['#ffffff','#cfc8ff','#8f86ff'],170,{auf:90,g:120});ring(KX,KY,W*.7,'#cfc8ff',{f:.4,l:.7,w:4});});
    if(still)decke(b,`rgba(4,2,12,${.62*weich((t-Z.letzter+.75)/.3)})`);
    if(!sterneH.length||t<.05)sterneH=reihe.map(()=>[]);
    // Wo ist Stern i gerade?
    const ringP=i=>{const w=i/n*6.283-1.571+(t-Z.kranz)*.12;return[120+Math.cos(w)*74,GIPFEL+Math.sin(w)*88];},ab=i=>i===n-1?Z.letzter:Z.fall+.55+i*.085,dau=i=>i===n-1?Z.schlag-Z.letzter:.38,ziel=i=>i===n-1?KREIS:STEINE[i%9];
    const wo=i=>{const v=(t-Z.auf-i*.022)/(Z.kranz-Z.auf-.2);if(v<0)return null;if(v<1){const e=weich(v),w=i/n*6.283+t*9,R=(5+20*Math.sin(Math.PI*v));return[120+Math.cos(w)*R,KREIS[1]+(GIPFEL-KREIS[1])*e+Math.sin(w)*R*.55];}
      const[rx,ry]=ringP(i),h=hoch(Math.min(1,(t-Z.kranz+.2-i*.022)/.45)),px0=120+(rx-120)*h,py0=GIPFEL+(ry-GIPFEL)*h,f=(t-ab(i))/dau(i);if(t<Z.fall)return[px0,py0];
      // Sturz: erst mit der Kamera über den Kreis, dann einschlagen
      const[zx,zy]=ziel(i),sx=i===n-1?120:zx+(120-zx)*.2+(i%2?26:-26),sy=i===n-1?tief+H*.3:tief+20+i%3*14,m=weich((t-Z.fall)/.75);if(f<0)return[px0+(sx-px0)*m,py0+(sy-py0)*m+(i===n-1?Math.sin(t*2.4)*3*m:0)];if(f>=1)return 0;const e=f*f*f;return[sx+(zx-sx)*e,sy+(zy-sy)*e];};
    const da2=[];for(let i=0;i<n;i++){const q=wo(i);da2.push(q);const r=reihe[i].r,C=F(r),bunt=t>Z.farbe+i*.06,S=sterneH[i];
      if(bunt)eins('f'+i,()=>{if(q){ring(q[0]+ox,q[1]-cy,r>2?46:22,C[1],{l:.5,w:r>2?4:2});funke(q[0]+ox,q[1]-cy,r>2?26:10,[C[0],C[1],'#ffffff'],r>2?110:60);}Klang.play(r>3?'enthuellt':r===3?'legendaer':r===2?'episch':'magie_licht',{v:r>2?.6:.22});if(r>2){ruck=Math.max(ruck,6);blende=.3;blendeC=C[1];}});
      if(q===0){eins('e'+i,()=>{const[zx,zy]=ziel(i),x=zx+ox,y=zy-cy,gut=i===n-1;if(gut)return;ruck=Math.max(ruck,3+Math.max(0,r)*1.6);ring(x,y+14,34,C[1],{f:.4,l:.5,w:3});funke(x,y,18,[C[1],C[0],'#ffffff','#57546a'],130,{auf:50,g:240});Klang.play(i%2?'krit':'wucht',{v:.32});});S.length=0;continue;}
      if(!q)continue;S.unshift([q[0],q[1]]);if(S.length>20)S.pop();const c1=bunt?C[1]:'#e8e4ff',c0=bunt?C[0]:'#8f86ff',gross=r>2&&bunt;
      b.globalCompositeOperation='lighter';for(let k=S.length-1;k>0;k--){const[ax,ay]=S[k],[bx,by]=S[k-1],L=Math.max(1,Math.ceil(Math.hypot(ax-bx,ay-by)/3)),s=k<5?3:k<11?2:1;b.fillStyle=k<8?c1:c0;b.globalAlpha=(1-k/S.length)*.7;for(let j=0;j<L;j++)b.fillRect(Math.round(ax+(bx-ax)*j/L+ox-s/2),Math.round(ay+(by-ay)*j/L-cy-s/2),s,s);}b.globalAlpha=1;b.globalCompositeOperation='source-over';
      const x=Math.round(q[0]+ox),y=Math.round(q[1]-cy),puls=1+.25*Math.sin(uhr*9+i*2),nah=still&&i===n-1?1+1.8*weich((t-Z.letzter+.75)/.6):1;schein(b,x,y,(gross?22:12)*nah,c0,1.1);if(t>Z.kranz-.1)strahlen(x,y,Math.round((gross?13:7)*puls*nah),c1,.9);px(b,x,y,gross?5:4,c1);px(b,x,y,gross?3:2,'#ffffff');}
    // Sternbild: Linien ziehen sich von Stern zu Stern und quer zur Krone
    if(t>Z.kranz+.15&&t<Z.fall+.15){const a=t>Z.fall?1-(t-Z.fall)/.15:1,e=(t-Z.kranz-.15)/.55;b.fillStyle='#b9b2ea';for(let i=0;i<n*2;i++){const p=da2[i%n],q=da2[i<n?(i+1)%n:(i+3)%n];if(!p||!q)continue;const g2=Math.min(1,e*2-(i%n)/n-(i<n?0:.6)),L=Math.hypot(q[0]-p[0],q[1]-p[1]);b.globalAlpha=(i<n?.75:.28)*a;for(let k=7;k<(L-7)*g2;k+=2)b.fillRect(Math.round(p[0]+(q[0]-p[0])*k/L+ox),Math.round(p[1]+(q[1]-p[1])*k/L-cy),1,1);}b.globalAlpha=1;}
    // Getroffene Steine brennen in ihrer Farbe
    if(t>Z.fall+.5){b.globalCompositeOperation='lighter';for(let i=0;i<n-1;i++){const s=t-ab(i)-dau(i);if(s<0)continue;const[zx,zy]=STEINE[i%9],C=F(reihe[i].r),x=zx+ox,y=zy-cy,h=Math.round((34+Math.sin(uhr*7+i)*4+80*Math.max(0,.3-s)*3)*(offen?1.6:1));for(const[w,al]of[[7,.16],[4,.28],[1,.8]]){b.fillStyle=w===1?'#ffffff':C[1];for(let j=0;j<h;j+=3){b.globalAlpha=al*(1-j/h);b.fillRect(x-w,y-j,w*2,3);}}b.globalAlpha=.3;b.fillStyle=C[0];b.fillRect(x-7,y,14,24);}b.globalAlpha=1;b.globalCompositeOperation='source-over';}
    if(t>Z.letzter-.75)eins('st',()=>{Klang.duck(1.4);Klang.play('magie_licht',{v:.5});});
    if(offen){eins('bum',()=>{ruck=17;blende=1;blendeC='#ffffff';Klang.play('tod_boss',{v:.9});Klang.play('ulti_licht',{v:.8});Klang.play(best>2?'legendaer':'episch',{v:.8});for(const[r,c,l]of[[1.5,'#ffffff',.7],[1.1,B[1],.9],[.7,B[0],1.1]])ring(KX,KY,W*r,c,{f:.4,l,w:6});funke(KX,KY,OPT.wenig?20:90,[B[1],B[0],'#ffffff','#57546a','#36344a'],260,{auf:130,g:300,l:1.4});});
      const e=Math.min(1,s5/.35),w0=10+26*weich(s5/.9);b.globalCompositeOperation='lighter';for(const[rx,ry]of[[74,29],[72,28],[50,20],[48,19],[24,10]]){b.globalAlpha=.9;oval(b,KX,KY,rx*e,ry*e,B[1],1);}
      for(const[m,al,c]of[[2.1,.16,B[0]],[1.45,.26,B[0]],[1,.45,B[1]],[.55,.9,'#ffffff']]){b.fillStyle=c;b.globalAlpha=al;for(let y=-RAND;y<KY;y+=4){const w=Math.round(w0*m*e+Math.sin(y*.09-uhr*22)*2);b.fillRect(KX-w,y,w*2,4);}}b.globalAlpha=1;b.globalCompositeOperation='source-over';schein(b,KX,KY,60+60*e,B[1],1.4);
      if(!OPT.wenig)for(let i=0;i<3;i++)P.push({x:KX+zu(-60,60),y:KY+zu(-10,24),vx:0,vy:zu(-190,-90),g:-60,l:zu(.4,.9),t:0,c:Math.random()<.5?B[1]:'#ffffff',s:Math.random()<.4?3:2});ruck=Math.max(ruck,2+s5*3);
      cam.z=1+.5*weich(s5/1.05)**2;cam.x=KX;cam.y=KY-30;}else if(still){cam.z=1+.06*weich((t-Z.letzter+.75)/.75);cam.x=W/2;cam.y=H*.45;}else cam.z=1;
    ziehen(true);if(t>Z.ende){const z=cam.z,hy=H/2/z,y=Math.max(hy,Math.min(H-hy,cam.y));licht[0]=W/2;licht[1]=Math.min(H*.7,(KY-30-y)*z+H/2);naechster();}}
  /* Ein einzelner Held: Die Kammer der Flamme. Ein Funke fällt in die kalte Schale, eine große Flamme schlägt hoch. Sie zeigt das Vorzeichen in ihrer Farbe
     (bei einem Secret erlischt sie erst und brennt dann weiß) und schießt als Säule nach oben, in ihr erscheint der Held als Statue */
  const ZUEND=.95,UM=2.05;
  function flamme(dt){vorbauen();const sec=best>3,gold=best===3,ein=best<2,v=t-UM,aus=sec?1.05:0,VD=aus+1.15,C=sec?'#dfe4ff':gold?'#ffa024':ein?'#4a90ff':'#a03cff',F=sec?ROH:STUFE[Math.max(1,Math.min(3,best))],[fx,fy,fs]=GLUT[0],e=Math.max(0,(v-aus)/1.15);
    const kraft=()=>{if(t<ZUEND)return 0;const u=t-ZUEND,k=Math.min(1,u/.12)*(1+Math.max(0,.5-u)*.8);if(v<=0)return k;if(sec&&v<aus)return v<.08?1:0;return 1.25+.35*Math.min(1,e);};
    const[ox,oy]=halle(kraft,v>aus?C:null,dt),x=ox+fx,y=oy+fy;
    // Der Funke fällt von oben in die Schale
    if(t>.35&&t<ZUEND){const u=(t-.35)/(ZUEND-.35),q=y-(1-u*u)*(y+20);px(b,x-1,q,3,'#fff3b0');px(b,x,q-4,1,'#ff9a3c');px(b,x,q-8,1,'#ff5a1c');if(Math.random()<dt*50)P.push({x:x+zu(-2,2),y:q-4,vx:zu(-6,6),vy:zu(-10,0),g:30,l:.5,t:0,c:'#ff9a3c',s:1});}
    if(t>=ZUEND&&!hall.zu){hall.zu=1;ruck=7;blende=.35;blendeC='#ffb45c';funke(x,y,60,['#ff9a3c','#ffe08a','#ff5a1c'],150,{auf:110,g:120});ring(x,y+8,W*.55,'#ffb45c',{f:.3,l:.6,w:3});Klang.play('magie_glut',{v:.9});Klang.play('ulti_glut',{v:.6});}
    if(sec&&v>0&&!hall.weg){hall.weg=1;ruck=5;Klang.play('tod_boss',{v:.7});funke(x,y,20,['#8c8a9e','#5c5a70'],40,{auf:40,g:-10});}
    if(v>aus){if(!hall.um){hall.um=1;ruck=sec?12:gold?9:5;blende=sec?.6:.35;blendeC=C;Klang.play(sec?'enthuellt':gold?'legendaer':ein?'schild':'episch',{v:.7});Klang.play('wucht',{v:.7});funke(x,y,46,[C,'#ffffff',F[1]],150,{auf:110,g:90});ring(x,y+8,W*.7,C,{f:.3,l:.6,w:4});ring(x,y,W*.5,'#ffffff',{l:.4,w:2});}
      // Säule aus Feuer: wächst aus der Schale nach oben, der Rand züngelt in ganzen Pixeln
      const h=Math.round((y+RAND+10)*hoch(Math.min(1,e*1.6)));b.globalCompositeOperation='lighter';for(const[m,c,a]of[[1,F[0],.5],[.68,C,.55],[.3,'#ffffff',.8]]){b.fillStyle=c;b.globalAlpha=a;for(let j=0;j<h;j+=2){const r=j/h,s=(fs*.8+e*e*24)*m*(1-r*r*.6)*Math.min(1,.55+j/40),z=2+r*4,l=Math.round(s+(Math.sin(j*.085-uhr*11)+Math.sin(j*.19-uhr*17)*.6)*z*m),q=Math.round(s+(Math.sin(j*.077-uhr*12+2)+Math.sin(j*.21-uhr*16+1)*.6)*z*m);if(l+q>0)b.fillRect(x-l,y+6-j,l+q,2);}}b.globalAlpha=1;b.globalCompositeOperation='source-over';schein(b,x,y-10,50+70*e,C,1.1*Math.min(1,e*2));
      for(let k=0;k<(OPT.wenig?1:3);k++)if(Math.random()<dt*40){const a=Math.random()*6.283,R=zu(40,110);P.push({x:x+Math.cos(a)*R,y:y+Math.sin(a)*R*.35,vx:-Math.cos(a)*R*1.6,vy:-Math.sin(a)*R*.5-zu(10,60),g:-40,l:.6,t:0,c:Math.random()<.5?C:'#ffffff',s:Math.random()<.3?2:1});}}
    if(t<.6)decke(b,`rgba(0,0,0,${1-weich(t/.6)})`);ziehen(true);if(v>VD){licht[0]=x;licht[1]=y;naechster();}}
  const ROT=['#c81e34','#ff6a5c','#6e0c22'];
  // Zehn kleine Steine über dem Knopf zeigen, wer schon da war
  function perlen(){const n=reihe.length;if(n<2||n>10)return;reihe.forEach((q,i)=>{const x=Math.round(W/2+(i-(n-1)/2)*11),y=Math.round(H-unten-7),C=q.auf?STUFE[q.r]:ROH,k=q.auf?Math.max(0,1-(uhr-q.auf)*3):0;g.setTransform(K,0,0,K,0,0);for(const[r,c]of[[5+Math.round(k*3),'#0a0814'],[4+Math.round(k*3),C[0]],[2,C[1]]]){g.fillStyle=c;for(let j=-r;j<=r;j++)g.fillRect(x-(r-Math.abs(j)),y+j,(r-Math.abs(j))*2+1,1);}});}

  /* 4. Die Auftritte: Im Schrein seiner Fraktion steht der Held als Statue. Risse in der Farbe der Seltenheit, der Stein platzt ab, er erwacht. Secrets behalten ihre eigenen Szenen (geheim, auftritt) */
  const DAUER=r=>r>2?4.4:r>1?2.4:1.05,FARBZEIT=r=>r>2?1.4:r>1?.8:.3;
  /* Übergänge. licht: Die Kamera fährt in das Licht des Fackelraums hinein, bis es alles füllt, und aus demselben Licht taucht der Schrein mit der Statue auf.
     blende: Von einem Podest zum nächsten wird das alte Bild weich ausgeblendet. So gibt es nirgends einen harten Schnitt */
  let ueb=null,hc=null;const licht=[0,0],REIN=.5,RAUS=.7;
  function halten(art,l,C){if(calm)return;hc=hc||document.createElement('canvas');if(hc.width!==cv.width||hc.height!==cv.height){hc.width=cv.width;hc.height=cv.height;}hc.getContext('2d').drawImage(cv,0,0);ueb={art,t:0,l,C,x:licht[0],y:licht[1]};blende=0;}
  const wartet=()=>!!ueb&&ueb.art==='licht'&&ueb.t<REIN+RAUS*.55;
  function uebergang(dt){const q=ueb;q.t+=dt;if(q.art==='blende'){const a=1-weich(q.t/q.l);if(a>.01){g.globalAlpha=a;g.drawImage(hc,0,0,W,H);g.globalAlpha=1;}if(q.t>=q.l)ueb=null;return;}
    const e=Math.min(1,q.t/REIN),rein=q.t<REIN,far=Math.hypot(Math.max(q.x,W-q.x),Math.max(q.y,H-q.y));
    if(rein){const z=1+1.7*e*e*e;g.save();g.translate(q.x,q.y);g.scale(z,z);g.translate(-q.x,-q.y);g.imageSmoothingEnabled=true;g.drawImage(hc,0,0,W,H);g.restore();
      const r=8+far*2.1*e*e,G=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r),v=hexzahl(q.C).join();G.addColorStop(0,`rgba(${v},1)`);G.addColorStop(.5,`rgba(${v},${.25+.75*e*e})`);G.addColorStop(1,`rgba(${v},0)`);g.globalAlpha=Math.min(1,e*2.2);g.fillStyle=G;g.fillRect(0,0,W,H);
      g.globalAlpha=weich((e-.55)/.45);g.fillStyle=q.C;g.fillRect(0,0,W,H);g.globalAlpha=1;}
    else{const a=1-weich((q.t-REIN)/RAUS);if(a>.01){g.globalAlpha=a;g.fillStyle=q.C;g.fillRect(0,0,W,H);g.globalAlpha=1;}if(q.t>=REIN+RAUS)ueb=null;}}
  // Alles Schwere wird schon im Fackelraum gebaut, höchstens ein Stück je Durchgang. Sonst stockt der Auftritt
  let vorZ=0;function vorbauen(){if(calm||++vorZ%2)return;for(const x of solo.length>1?solo:L){if(x.r>3&&GF[x.id]){if(ladeGeheim(x.id).k&&!GB[x.id]){kulisse(x.id);return;}if(ladeSiegel(x.id).c&&!PL[x.id]){platten(x.id,1);return;}}if(!STEIN.has(x.id)&&SHEET[bildId(x.id)]?.im){steinBauen(x.id);return;}}}
  function naechster(){if(ph==='halle'||ph==='kammer'||ph==='himmel')halten('licht',0,best>3?'#e6eaff':best===3?'#ffe3a6':best<2?'#cfe2ff':'#dcbcff');else halten('blende',.32);const q=eilig?eilig.shift():reihe[sk++];if(!q){if(L.length<2)return ende();eilig=null;P=[];ringe=[];if(ueb&&ueb.art==='blende')ueb.l=.5;return start('gruppe');}
    for(const k of Object.keys(hall))if(/^(land|ult|we|st|sf|neu|nf)\d/.test(k)||/^h_/.test(k))delete hall[k];if(solo[0]&&solo[0].r>3)Klang.music('beschwoerung');q.auf=uhr;solo=[q];geladen=0;P=[];start(q.r>3?'geheim':'held');}
  // Statue: die Figur als grauer Stein, einmal je Auftritt gebaut. Risse wachsen als Pixelwege, beim Aufbrechen fliegen die Stücke weg
  let steinC=null,steinR=null,steinT=null;const SB=260,SH=230,neuC=()=>{const e=document.createElement('canvas');e.width=SB;e.height=SH;return e;};
  const STEIN=new Map();function steinBauen(id){const da=STEIN.get(id);if(da){steinT=steinT||neuC();[steinC,steinR]=da;return;}steinC=neuC();steinT=steinT||neuC();const q=steinC.getContext('2d'),fig=()=>putFig(q,id,'idle',0,130,210,0,0,2/U);q.imageSmoothingEnabled=false;fig();q.globalCompositeOperation='color';q.fillStyle='#6f6d84';q.fillRect(0,0,SB,SH);q.globalCompositeOperation='multiply';q.fillStyle='#a9a7ba';q.fillRect(0,0,SB,SH);
    q.fillStyle='#77758c';for(let i=0;i<260;i++)q.fillRect(Math.floor(zf(i,61)*130)*2,Math.floor(zf(i,62)*115)*2,2,2);q.globalCompositeOperation='destination-in';fig();
    steinR=[];for(let k=0;k<9;k++){let x=65+Math.round((zf(k,63)-.5)*22),y=52+k*5,a=zf(k,64)*6.28;for(let n=0;n<34;n++){a+=(zf(n,65+k)-.5)*1.5;x+=Math.round(Math.cos(a)*1.3);y+=Math.round(Math.sin(a)*1.3);steinR.push([x*2,y*2,n]);}}STEIN.set(id,[steinC,steinR]);}
  function statue(X,B,e,C){const q=steinT.getContext('2d');q.globalCompositeOperation='source-over';q.clearRect(0,0,SB,SH);q.drawImage(steinC,0,0);q.globalCompositeOperation='source-atop';for(const[x,y,n]of steinR)if(n<e*36){q.fillStyle=n<e*36-9?C[1]:'#ffffff';q.fillRect(x,y,2,2);}g.imageSmoothingEnabled=false;const w=e>.55?(Math.floor(uhr*30)%2?1:-1):0;g.drawImage(steinT,X-130+w,B-210);}
  function truemmer(X,B,u){if(u<0||u>.6||!steinC)return;const Z=20;g.imageSmoothingEnabled=false;g.globalAlpha=u>.4?(.6-u)/.2:1;for(let j=0;j<11;j++)for(let i=0;i<13;i++){const m=zf(i,j+66),dx=(i-6)*Z,vx=dx*(1.6+m*2),vy=-60-m*150+(j-6)*8;g.drawImage(steinC,i*Z,j*Z,Z,Z,Math.round(X-130+i*Z+vx*u),Math.round(B-210+j*Z+vy*u+420*u*u),Z,Z);}g.globalAlpha=1;}
  const FEDER=['0011000','0111100','1111110','0111111','0001101'],BLATT=['01110','11111','01110'];
  const muster=(M,x,y,sp,c)=>{g.fillStyle=c;M.forEach((z,j)=>{for(let i=0;i<z.length;i++)if(z[i]==='1')g.fillRect(Math.round(x)+(sp?z.length-1-i:i),Math.round(y)+j,1,1);});};
  // Kurzer Stoß des Elements: Glut, Wassertropfen, Blätter, Nebel oder Lichtfedern. Die Wesen (Welle, Phönix, Fledermäuse ...) kommen nur ab 5 Sternen
  function stoss(f,X,B,u,vorn){if(u<0||u>.75)return;const C=FARBE[f],e=u/.75,auf2=Math.sin(Math.PI*Math.min(1,e)),n=OPT.wenig?7:16;
    if(f==='flut'){for(let i=0;i<n*2;i++){if((i%2>0)!==vorn)continue;const v=(zf(i,55)*2-1)*(50+zf(i,56)*70),x=X+v*e*1.3,y=B-Math.sin(Math.PI*Math.min(1,e*1.05))*(40+zf(i,57)*110)+(vorn?6:-4),s=e<.7?i%3?2:3:1;px(g,x,y,s,i%3?C[2]:C[3]);if(s>1)px(g,x,y-s,1,'#ffffff');}}
    else if(f==='grab'){if(wolken){const im=gefaerbt(wolken,vorn?C[2]:C[1]);g.globalAlpha=(vorn?.4:.6)*(1-e);for(let i=0;i<4;i++)if((i%2>0)===vorn)g.drawImage(im,0,i%3*40,170,40,Math.round(X-85+(i%2?1:-1)*(10+e*80)),Math.round(B-24+i*7-e*16),170,40);g.globalAlpha=1;}}
    else if(f==='glut'){for(let i=0;i<n*2;i++){if((i%2>0)!==vorn)continue;const h=zf(i,51)*150*hoch(e),x=X+(zf(i,52)*2-1)*(40+e*50)+Math.sin(u*14+i)*3,s=e<.4?3:e<.7?2:1;px(g,x,B-h,s,i%3?C[2]:C[3]);px(g,x,B-h+s+1,1,C[1]);}}
    else for(let i=0;i<n;i++){if((i%2>0)!==vorn)continue;const a=i*2.4+u*5,r=24+hoch(e)*78,x=X+Math.cos(a)*r;g.globalAlpha=e>.7?(1-e)/.3:1;if(f==='wurzel')muster(BLATT,x,B-20-zf(i,53)*130+Math.sin(a)*14,i%2,i%3?C[2]:C[3]);else muster(FEDER,x,B-170+zf(i,54)*70+e*90,i%2,i%3?'#ffffff':C[3]);}g.globalAlpha=1;}
  const boden=()=>{const y=Math.round(Math.min(Math.max(H*.735,H*.62+44),H-unten-88));return[Math.round(Math.min(H*.62,y-26)),y];}; // Standhöhe des Helden, Oberkante des Namensbands
  function zeilen(s,p,w){g.font=`${Math.round(p*K)}px "Evermyth",monospace`;const z=[''];for(const x of s.split(' ')){const n=(z[z.length-1]+' '+x).trim();if(g.measureText(n).width>w*K&&z[z.length-1])z.push(x);else z[z.length-1]=n;}return z;}
  function held(dt){const q=solo[0],d=HERO[q.id],r=q.r,leg=r>2,C=FARBE[d.f],R=STUFE[r],X=W/2,[B,ty]=boden(),A=FARBZEIT(r),o=ORTE[d.f];
    need([q.id]);if(!SHEET[bildId(q.id)]?.im&&(geladen+=dt)<4)t=0;if(wartet())t=0; // Figur noch nicht geladen: Es bleibt dunkel, bis sie da ist
    const u=t-A,uu=(u-.35)/.95,ult=r>1&&uu>0&&uu<1;
    b.imageSmoothingEnabled=false;b.fillStyle='#07070f';b.fillRect(-RAND,-RAND,W+2*RAND,H+2*RAND);if(o.im){const m=Math.max(2,Math.ceil((W+2*RAND)/o.im.width));b.drawImage(o.im,Math.round(X-o.im.width*m/2),Math.round(B-o.fuss*m),o.im.width*m,o.im.height*m);}
    decke(b,`rgba(6,4,18,${u<0?.68:.68-.28*weich(u/.3)})`);schein(b,X,B-54,(leg?110:86)*(u<0?.35+.5*Math.max(0,t/A)**2:1),u<0?R[1]:leg?'#ffd76a':C[2],leg?1.2:.9);
    podest(b,d.f,X,B,2);podestKreis(b,d.f,X,B,2,uhr,C,weich(t/.25));if(r>1&&u>0)element(b,d.f,X,B,uhr,false,{n:30,r:W*.44,h:190,tempo:1.1});
    if(leg&&u>0&&Math.random()<dt*50)P.push({x:zu(0,W),y:-3,vx:zu(-6,6),vy:zu(40,80),g:20,l:3.5,t:0,c:Math.random()<.5?'#ffce4a':'#fff3b0',s:Math.random()<.5?2:1});
    ziehen(true);
    if(!hall.h_st&&SHEET[bildId(q.id)]?.im){hall.h_st=1;steinBauen(q.id);}
    if(t>0&&!hall.h_an){hall.h_an=1;ring(X,B-90,W*.6,'#ffffff',{l:.35,w:3});if(r<2)Klang.play('karte',{v:.8});else if(leg)Klang.play('ulti_'+d.f,{v:.6});else Klang.play('schild',{v:.6});}
    if(u>=0&&!hall.h_da){hall.h_da=1;ruck=Math.max(ruck,leg?12:r>1?7:4);if(r>1){blende=leg?.8:.4;blendeC=leg?'#fff3b0':R[1];}ring(X,B,W*.6,C[2],{f:.26,l:.5,w:3});if(r>1)ring(X,B-54,W*.8,R[1],{l:.6,w:3});funke(X,B-54,26,['#8c8a9e','#5c5a70','#3c3a4c'],150,{auf:60,g:330});funke(X,B-(r>1?54:10),leg?90:r>1?46:18,[C[2],C[3],'#fff'],leg?210:r>1?150:110,{auf:50,g:150});Klang.play(leg?'legendaer':r>1?'episch':'magie_'+d.f,{v:r>1?1:.8});if(r>1)Klang.play('wucht',{v:.8});}
    if(ult&&uu>.35&&!hall.h_ul){hall.h_ul=1;Klang.play('ulti_'+d.f,{v:.3});ruck=Math.max(ruck,3);funke(X,B-54,30,[C[2],C[3]],130,{g:20});}
    g.setTransform(K,0,0,K,0,0);if(leg)wesen(g,d.f,X,B-6,u+.2,false,2,W/2);if(r>1)bodenFx(g,d.f,X,B,u-.05,false);stoss(d.f,X,B,u,false);
    // Erst Statue mit wachsenden Rissen, dann platzt der Stein ab
    if(u<0){if(hall.h_st){putSchatten(g,q.id,'idle',0,X,B,0,2/U);statue(X,B,t/A,R);if(t>A*.5&&Math.random()<dt*40)P.push({x:X+zu(-30,30),y:B-zu(20,130),vx:zu(-14,14),vy:0,g:240,l:.6,t:0,c:Math.random()<.5?'#8c8a9e':'#5c5a70',s:2});}}
    else{const an2=ult?'ult':'idle',fr=ult?uu:(uhr*.5)%1,w=1-u/.22;putSchatten(g,q.id,'idle',0,X,B,0,2/U);putFig(g,q.id,an2,fr,X,B,0,0,2/U);if(w>0){g.globalAlpha=w;putFig(g,q.id,an2,fr,X,B,0,1,2/U);g.globalAlpha=1;}g.setTransform(K,0,0,K,0,0);truemmer(X,B,u);}
    g.setTransform(K,0,0,K,0,0);if(r>1)bodenFx(g,d.f,X,B,u-.05,true);if(leg)wesen(g,d.f,X,B-6,u+.2,true,2,W/2);stoss(d.f,X,B,u,true);if(r>1&&u>0)element(g,d.f,X,B,uhr,true,{n:30,r:W*.44,h:190,tempo:1.1});
    if(leg&&!OPT.wenig&&u>=0&&u<.07){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W*K,H*K);g.globalCompositeOperation='source-over';g.setTransform(K,0,0,K,0,0);}
    tafel(q,u-(r>1?.18:0),ty);perlen();if(L.length<2){if(u>1.6&&Math.sin(uhr*2.2)>-.6)schrift('Tippen zum Fortfahren',X*K,H*.955*K,'#aca3da',10*K);}else if(t>DAUER(r))naechster();}
  // Seltenheit und Sterne oben, Name und Titel im Band, darunter ein Satz aus der Geschichte oder der Hinweis auf die Fusion. s = Sekunden seit der Name da ist
  function tafel(q,s,y){if(s<=0)return;const d=HERO[q.id],r=q.r,C=FARBE[d.f],X=W/2,h=46,e=weich(s/(r>1?.22:.1)),rx=(1-e)*W,np=Math.min(24,W*.9/Math.max(6,d.name.length)*1.7);
    g.fillStyle='#0a0814';g.fillRect(Math.round(rx),y-3,W,h+6);g.fillStyle=C[1];g.fillRect(Math.round(rx),y,W,h);g.fillStyle=C[0];g.fillRect(Math.round(rx),y+3,W,h-6);g.fillStyle=C[2];for(let i=0;i<5;i++)g.fillRect(Math.round(rx+(i*61+uhr*90)%(W+50)-50),y+(i*11)%h,34,1);
    schrift(d.name.toUpperCase(),(X+rx)*K,(y+20)*K,'#fff',np*K);if(r<3||s>.25)schrift((d.title?d.title+' · ':'')+FACTION[d.f].el,(X+rx)*K,(y+36)*K,C[3],11*K);
    schrift(HRAR[r].name.toUpperCase(),X*K,H*.085*K,HRAR[r].t,(r>2?25:21)*K*(1+.6*(1-e)));
    const ns=anzahlSterne(r),sz=Math.max(1,Math.round(1.5*K))/K,ab=Math.min(17*sz+1,(W-24)/ns);for(let i=0;i<ns;i++){const v=r>1?(s-.25-i*.11)/.13:1.5;if(v<=0)continue;const sx=X+(i-(ns-1)/2)*ab,sy=H*.085+27;if(r>1)klang('h_st'+i,'karte',{v:.8});if(r>1&&v>=1&&!hall['h_sf'+i]){hall['h_sf'+i]=1;funke(sx,sy,10,['#ffe680','#fff'],80);ruck=Math.max(ruck,2);}pixelstern(sx,sy-(v<1?(1-v)*10:0),sz*(v<.35?3:v<.7?2:1),r,0,-1,v<1?.9:Math.max(0,1-(v-1)*.8));}
    const au=(s-(r>1?.7:.08))/.15;if(au>0){g.setTransform(1,0,0,1,0,0);g.font=`${Math.round(np*K)}px "Evermyth",monospace`;const nb=g.measureText(d.name.toUpperCase()).width/K;klang('h_neu',q.neu?'krit':'karte',{v:.5});aufkleber(q.neu?'NEU!':'DOPPELT',Math.min(W-(q.neu?24:32),X+nb/2+4),y-(q.neu?12:14),-.2,au<1?2.4-1.4*au:1+.04*Math.sin(uhr*5),q.neu?ROT:['#5a4a94','#9a86dc','#2c2258'],Math.min(1,au*2));}
    if(!q.neu&&au>0)schrift('Gut für die Fusion',X*K,(r>2?H*.085+50:y+h+15)*K,'#cfc0ff',10*K);
    if(r>2&&s>.8&&typeof SPRUCH!=='undefined'&&SPRUCH[q.id]){const Z=zeilen(SPRUCH[q.id],10,W*.94),n=Math.floor((s-.8)*70);let k=0;Z.forEach((z,i)=>{const a=z.slice(0,Math.max(0,n-k));k+=z.length;if(a)schrift(a,X*K,(y+h+(Z.length>1?13:18)+i*12)*K,'#ffeec0',10*K);});}}

  /* 5. Das Ergebnis: Der beste Held steht groß in der oberen Hälfte, darunter liegen die übrigen als Karten, die Seltensten zuerst. Doppelte sind eine Karte mit ×Zahl */
  let stapelL=null;const KIM={},kopfB=id=>{if(!KIM[id]){KIM[id]=new Image();KIM[id].src=kopfURL(id);}return KIM[id].complete&&KIM[id].naturalWidth?KIM[id]:null;};
  function stapel(){if(stapelL)return stapelL;const m=new Map();for(const q of reihe.slice().reverse()){const s=m.get(q.id);if(s){s.n++;s.neu=s.neu||q.neu;}else m.set(q.id,{...q,n:1});}return stapelL=[...m.values()].sort((p,q)=>q.r-p.r||(q.neu?1:0)-(p.neu?1:0)||q.n-p.n);}
  const mitteY=()=>Math.round((H-unten)*.54);
  function karten(){const L2=stapel(),M=mitteY(),n=L2.length-1,A=[{q:L2[0],x:0,y:0,w:W,h:M}];if(!n)return A;const sp=n<6?n:Math.ceil(n/2),ze=Math.ceil(n/sp),o=M+17,hoehe=H-unten-3-o,w=Math.min(52,Math.floor((W-6)/sp)-3,Math.floor(hoehe/ze)-3-13),h=w+13,oy=o+Math.max(0,Math.floor((hoehe-ze*(h+3))/2));
    for(let i=0;i<n;i++){const z=Math.floor(i/sp),m=Math.min(sp,n-z*sp);A.push({q:L2[i+1],x:Math.round((W-m*(w+3)+3)/2)+(i%sp)*(w+3),y:oy+z*(h+3),w,h});}return A;}
  function karte(k,u){const{q,w,h}=k,d=HERO[q.id],C=FARBE[d.f],R=STUFE[q.r],x=k.x,y=Math.round(k.y+(1-hoch(Math.min(1,u)))*40),im=kopfB(q.id);g.setTransform(K,0,0,K,0,0);
    for(const[i,c]of[[-1,'#05030c'],[0,R[0]],[1,R[1]],[2,C[0]]]){g.fillStyle=c;g.fillRect(x+i,y+i,w-2*i,h-2*i);}g.globalAlpha=.55;g.fillStyle=C[1];g.fillRect(x+2,y+2,w-4,w-4);g.globalAlpha=1;
    // Kopfbild im Raster 36 x 36, jeder Bildpunkt ist eine ganze Zahl von Bildschirmpunkten groß
    if(im){const p=Math.max(1,Math.floor((w-4)*K/36)),s=36*p/K;g.imageSmoothingEnabled=false;g.drawImage(im,x+2+Math.floor((w-4-s)/2*K)/K,y+2+(w-4-s),s,s);}
    if(q.r>2&&!OPT.wenig){const v=(uhr*.35+q.k*.13)%1*3;if(v<1){g.save();g.beginPath();g.rect(x+2,y+2,w-4,w-4);g.clip();g.globalAlpha=.35;g.fillStyle='#fff';for(let j=0;j<w;j++)g.fillRect(Math.round(x-10+v*(w+30)-j*.5),y+2+j,6,1);g.restore();}}
    g.fillStyle='rgba(8,6,18,.92)';g.fillRect(x+2,y+w-2,w-4,h-w);g.fillStyle=R[1];g.fillRect(x+2,y+w-3,w-4,1);
    const ns=anzahlSterne(q.r),ab=Math.min(8.4,(w-8)/ns);for(let i=0;i<ns;i++)pixelstern(x+w/2+(i-(ns-1)/2)*ab,y+w-6,.7,q.r,1);
    schrift(d.name,(x+w/2)*K,(y+h-4)*K,HRAR[q.r].t,Math.min(8.5,w/Math.max(5,d.name.length)*1.75)*K);
    if(u<1.6){g.globalAlpha=Math.max(0,Math.min(1,(1.6-u)/.6));g.fillStyle='#fff';g.fillRect(x,y,w,h);g.globalAlpha=1;}
    if(q.n>1){g.fillStyle='#0a0814';g.fillRect(x+w-17,y-2,19,12);g.fillStyle=R[1];g.fillRect(x+w-16,y-1,17,10);g.fillStyle='#0a0814';g.fillRect(x+w-15,y,15,8);schrift('×'+q.n,(x+w-7.5)*K,(y+7.5)*K,'#fff',9*K);}
    if(q.neu)aufkleber('NEU',x+10,y+4,-.12,.5,ROT,1);}
  function gruppe(dt){const L2=stapel(),q=L2[0],d=HERO[q.id],sec=q.r>3&&GF[q.id]&&kulisse(q.id),C=sec?GF[q.id]:FARBE[d.f],R=STUFE[q.r],X=W/2,M=mitteY(),B=M-43,o=ORTE[d.f],n=reihe.length,neu=leute.filter(q=>q.neu).length;
    if(!hall.gr){hall.gr=1;blende=ueb?0:.7;blendeC='#fff';Klang.play(best>=3?'sieg':'quest',{v:.8});}
    halle(()=>1.1,null);decke(b,'rgba(6,4,20,.66)');b.save();b.beginPath();b.rect(-RAND,-RAND,W+2*RAND,M+RAND);b.clip();
    if(sec)kulisseMalen(q.id,1);else if(o.im){b.imageSmoothingEnabled=false;b.drawImage(o.im,Math.round(X-o.im.width),Math.round(B-o.fuss*2),o.im.width*2,o.im.height*2);decke(b,'rgba(6,4,18,.36)');}
    schein(b,X,B-60,100,q.r>2?'#ffd76a':R[1],1);podest(b,q.r>3?'sec':d.f,X,B,2);podestKreis(b,q.r>3?'sec':d.f,X,B,2,uhr,C,1);element(b,d.f,X,B,uhr,false,{n:24,r:W*.44,h:B});b.restore();ziehen(true);
    const z=Math.max(K,Math.min(2*K,Math.floor((B-14)/86*K)))/K,ju=(t-.35)/.95,jub=ju>0&&ju<1;putSchatten(g,q.id,'idle',0,X,B,0,z/U);putFig(g,q.id,jub?'ult':'idle',jub?ju:(uhr*.5)%1,X,B,0,0,z/U);if(t<.3){g.globalAlpha=1-t/.3;putFig(g,q.id,'idle',(uhr*.5)%1,X,B,0,1,z/U);g.globalAlpha=1;}element(g,d.f,X,B,uhr,true,{n:24,r:W*.44,h:B});
    g.setTransform(K,0,0,K,0,0);g.fillStyle='rgba(8,6,18,.84)';g.fillRect(0,M-26,W,26);g.fillStyle=R[1];g.fillRect(0,M-27,W,1);g.fillRect(0,M,W,1);sternreihe(q.r,X,M-26,1);
    schrift(d.name.toUpperCase()+(q.n>1?' ×'+q.n:''),X*K,(M-5)*K,'#fff',Math.min(17,W*.8/Math.max(6,d.name.length)*1.7)*K);if(q.neu)aufkleber('NEU!',W-24,M-36,-.15,.9,ROT,1);
    schrift(n+' HELDEN',X*K,17*K,best>=3?RAR[3].t:'#fff',15*K);schrift((neu?neu+' neu · ':'')+'Antippen zum Ansehen',X*K,(M+11)*K,neu?'#6fdc8a':'#d8d0f4',9*K);
    // Die einfachen Karten kommen zuerst, die seltensten zuletzt
    const KA=karten();for(let i=KA.length-1;i>0;i--){const k=KA[i],u=(t-.25-(KA.length-1-i)*.07)/.16;if(u<=0)continue;if(u>=1&&!k.q.fest){k.q.fest=uhr;Klang.play(k.q.r>2?'krit':'karte',{v:.6});funke(k.x+k.w/2,k.y+k.h/2,k.q.r>1?16:6,[STUFE[k.q.r][1],'#fff'],90,{g:80});}karte(k,u);}
    if(best>2&&Math.random()<dt*best*10&&t<6)P.push({x:zu(0,W),y:-3,vx:zu(-14,14),vy:zu(30,70),g:16,l:3,t:0,c:['#ffce4a','#fff3b0',STUFE[best][1]][Math.random()*3|0],s:Math.random()<.6?2:1});
    if(fokus)gross(uhr-fokusT);}
  // Angetippt: der Held groß vor seinem Schrein, mit Titel und Ulti
  function gross(u){const q=fokus,d=HERO[q.id],C=FARBE[d.f],R=STUFE[q.r],o=ORTE[d.f],im=o.im,X=W/2,y=Math.round(Math.min(H*.7,H-unten-76)),B=Math.round(Math.min(H*.62,y-24)),m=Math.max(1,B/o.fuss,(H-B)/(432-o.fuss)),uu=(u-.3)/.85,ult=uu>0&&uu<1,w=1-u/.2;
    g.setTransform(K,0,0,K,0,0);g.imageSmoothingEnabled=false;g.fillStyle=C[0];g.fillRect(0,0,W,H);if(im)g.drawImage(im,Math.round((W-im.width*m)/2),Math.round(B-o.fuss*m),Math.round(im.width*m),Math.round(im.height*m));g.globalAlpha=.3;g.fillRect(0,0,W,H);g.globalAlpha=1;
    schein(g,X,B-88,116,R[1],.8);podest(g,q.r>3?'sec':d.f,X,B,2);putSchatten(g,q.id,'idle',0,X,B,0,2/U);putFig(g,q.id,ult?'ult':'idle',ult?uu:(uhr*.5)%1,X,B,0,0,2/U);if(w>0){g.globalAlpha=w;putFig(g,q.id,'idle',0,X,B,0,1,2/U);g.globalAlpha=1;}
    g.fillStyle='rgba(8,6,18,.86)';g.fillRect(0,y,W,72);g.fillStyle=R[1];g.fillRect(0,y,W,1);g.fillRect(0,y+71,W,1);schrift(HRAR[q.r].name.toUpperCase(),X*K,H*.085*K,HRAR[q.r].t,21*K);sternreihe(q.r,X,H*.085+16,1);schrift(d.name+(q.n>1?' ×'+q.n:''),X*K,(y+24)*K,'#fff',Math.min(23,W*.9/Math.max(6,d.name.length)*1.7)*K);schrift((d.title?d.title+' · ':'')+FACTION[d.f].el,X*K,(y+42)*K,C[3],10.5*K);if(d.skill)schrift('Ulti: '+d.skill,X*K,(y+59)*K,'#ffe08a',10.5*K);}

  /* Secret: Stille mit Herzschlag, Risse in der Dunkelheit, die Welt zerspringt, dahinter die eigene Kulisse, Nahaufnahme erst als Schatten, dann in Farbe */
  const GF={nyxaria:['#1c0a34','#5c1cb0','#c08cff','#f4e8ff'],elyrion:['#3a2408','#c8820c','#ffd84a','#fffbe0']},GS={stille:1.7,riss:3.5,nah:5.1,farbe:6.5,licht:8.3,ende:9.1},UB=.855; // UB = Oberkante des unteren Balkens
  let GB={},GI={};
  const ladeGeheim=id=>GI[id]||(GI[id]={},Promise.all([window.bild('fx/sec_'+id+'.webp'),window.bild('fx/nah_'+id+'.png')]).then(([k,n])=>Object.assign(GI[id],{k,n})),GI[id]);
  // Kulisse einmal auf das grobe Raster bringen; oben und unten bleibt etwas Rand für die Kamerafahrt
  function kulisse(id){const I=ladeGeheim(id);if(!I.k)return null;if(GB[id])return GB[id];const c=document.createElement('canvas'),z=Math.max((W+4)/I.k.width,(H+36)/I.k.height);c.width=W;c.height=H+36;const q=c.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(I.k,(W-I.k.width*z)/2,(c.height-I.k.height*z)/2,I.k.width*z,I.k.height*z);return GB[id]=c;}
  const dunkel=(im,c)=>{const k='d'+c;if(im[k])return im[k];const e=document.createElement('canvas');e.width=im.width;e.height=im.height;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,e.width,e.height);return im[k]=e;};
  function kulisseMalen(id,fahrt){const k=kulisse(id);b.fillStyle=GF[id][0];b.fillRect(0,0,W,H);if(k)b.drawImage(k,0,-Math.round(36*(1-fahrt)));
    for(let i=0;i<(OPT.wenig?12:44);i++){const u=(i*.618+uhr*(.06+i%5*.025))%1,x=(i*53.3+Math.sin(uhr*.8+i)*9+W)%W;px(b,x,H*(1.02-u),i%4?1:2,i%3?GF[id][2]:GF[id][3]);}}
  // Die Dunkelheit springt wie schwarzes Glas: Ein gemaltes Netz aus Rissen bricht in fünf harten Stößen von der Mitte nach außen, dahinter flackert Licht
  /* Das Siegel (fx/siegel_, bruch_, weg_ je Secret aus mal17.py + bau17.py, 240 x 517): Relief im Stein, dahinter ist das Secret eingesperrt. In fünf Stößen laufen gemalte Risse
     von der Mitte bis zum Rand. weg = wann ein Bildpunkt bricht (0 bis 255), wo der Riss gerade ankommt, glüht er weiß */
  const RISS=[0,.17,.36,.56,.77],BIS=[26,62,108,168,256],RADIUS=[34,74,122,182,480],SI={};
  const ladeSiegel=id=>SI[id]||(SI[id]={},Promise.all([window.bild('fx/siegel_'+id+'.webp'),window.bild('fx/bruch_'+id+'.webp'),window.bild('fx/weg_'+id+'.png')]).then(L=>{const D=L.map(im=>{const c=document.createElement('canvas');c.width=240;c.height=517;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);return x.getImageData(0,0,240,517);}),c=document.createElement('canvas');c.width=240;c.height=517;/* Leuchtende Risse werden dunkle Spalten: Licht kommt nur aus dem Loch */const Z=new Uint32Array(D[1].data.buffer),G=new Uint32Array(D[0].data.buffer);for(let i=0;i<Z.length;i++){const r=Z[i]&255,g3=Z[i]>>8&255,b3=Z[i]>>16&255,m=Math.max(r,g3,b3),n=Math.min(r,g3,b3);if(m>96&&m-n>46||m>150)Z[i]=0xff0c080a;}Object.assign(SI[id],{ganz:G,bruch:Z,weg:D[2].data,c,x:c.getContext('2d'),im:new ImageData(240,517),f:-9});}).catch(()=>{}),SI[id]);
  // front = wie weit die Risse sind, nur bei Änderung neu gemalt
  function siegelMalen(id,front,C){const I=ladeSiegel(id);if(!I.c)return;const f=Math.round(front);if(I.f!==f){const p=new Uint32Array(I.im.data.buffer),w=I.weg,[r,g2,bl]=hexzahl(C[3]),glut=0xff000000|(bl>>1)<<16|(g2>>1)<<8|r>>1,B=I.bruch;for(let i=0,n=p.length;i<n;i++){const d=f-w[i*4];p[i]=d<0?I.ganz[i]:d<5&&f<250&&B[i]===0xff0c080a?glut:B[i];}I.x.putImageData(I.im,0,0);I.f=f;}
    b.imageSmoothingEnabled=false;b.drawImage(I.c,Math.round(W/2-120),Math.round(H*.52-258));}
  function rissMalen(q,C,id){let k=0;for(let i=0;i<5;i++)if(q>=RISS[i])k=i;const u=weich((q-RISS[k])/.1);siegelMalen(id,(k?BIS[k-1]:0)+(BIS[k]-(k?BIS[k-1]:0))*u,C);return k;}
  /* Der Boden bricht auf: Das Siegel ist in Steinplatten zerlegt (platten, gröber nach außen). Jeder Stoß hebt den nächsten Ring an, die Mitte wird herausgesprengt und fliegt auf die Kamera zu,
     aus dem Loch kommt Licht. Beim letzten Stoß reißt es alles weg */
  const PL={},LOCH=[0,20,44,80,126],HEBT=[30,62,104,160,480];
  // Das Zerlegen ist teuer, darum läuft es im Fackelraum in kleinen Portionen (plattenBau hält bei jedem yield an). Wer die Platten sofort braucht, baut den Rest am Stück
  const PB={};function platten(id,stueck){const I=ladeSiegel(id);if(!I.c)return null;if(PL[id])return PL[id];const B=PB[id]=PB[id]||plattenBau(id,I);let r;do r=B.next();while(!r.done&&!stueck);if(r.done){PL[id]=r.value;delete PB[id];}return PL[id];}
  function* plattenBau(id,I){const w=W,h=H,X=w/2,Y=h*.52,M=[[X,Y]];for(let k=1,r=15;r<Math.hypot(X,h*.56)+30;k++){const n=5+k*2;for(let i=0;i<n;i++){const a=(i+zf(i,k+80)*.55)/n*6.283+k*.7,q=r*(1+(zf(i,k+90)-.5)*.24);M.push([X+Math.cos(a)*q,Y+Math.sin(a)*q]);}r+=13+k*5.5;}
    const q0=document.createElement('canvas');q0.width=w;q0.height=h;const x0=q0.getContext('2d',{willReadFrequently:true}),e=document.createElement('canvas');e.width=240;e.height=517;e.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(I.bruch.buffer.slice(0)),240,517),0,0);x0.fillStyle='#14131c';x0.fillRect(0,0,w,h);x0.drawImage(e,Math.round(w/2-120),Math.round(h*.52-258));
    const D=new Uint32Array(x0.getImageData(0,0,w,h).data.buffer),N=new Uint8Array(w*h),B=M.map(()=>[w,h,0,0]);
    for(let y=0;y<h;y+=2){if(y%24===0)yield;for(let x=0;x<w;x+=2){let b0=1e9,k0=0;const wx=x+Math.sin(y*.31)*1.6,wy=y+Math.sin(x*.37)*1.6;for(let k=0;k<M.length;k++){const dx=wx-M[k][0],dy=wy-M[k][1],d=dx*dx+dy*dy;if(d<b0){b0=d;k0=k;}}for(let j=y;j<Math.min(h,y+2);j++)for(let i=x;i<Math.min(w,x+2);i++)N[j*w+i]=k0;const z=B[k0];z[0]=Math.min(z[0],x);z[1]=Math.min(z[1],y);z[2]=Math.max(z[2],Math.min(w-1,x+1));z[3]=Math.max(z[3],Math.min(h-1,y+1));}}
    const R=[];for(let k=0;k<M.length;k++){if(k%8===7)yield;R.push((()=>{const[a,c,d,f]=B[k],bw=d-a+1,bh=f-c+1;if(bw<1||bh<1)return null;const cs=[0,1].map(()=>{const n=document.createElement('canvas');n.width=bw;n.height=bh;return n;}),im=cs.map(n=>n.getContext('2d').createImageData(bw,bh)),px=im.map(i=>new Uint32Array(i.data.buffer));
      for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const i=(y+c)*w+x+a;if(N[i]!==k)continue;const o=y*bw+x,rand=(p,q)=>x+a+p<0||y+c+q<0||x+a+p>=w||y+c+q>=h?false:N[i+p+q*w]!==k,hell=rand(-1,0)||rand(0,-1),dun=rand(1,0)||rand(0,1);let v=D[i];if(hell||dun){const m2=hell?1.7:.35;v=0xff000000|Math.min(255,(v>>16&255)*m2+(hell?22:0))<<16|Math.min(255,(v>>8&255)*m2+(hell?18:0))<<8|Math.min(255,(v&255)*m2+(hell?18:0));}
        px[0][o]=v;px[1][o]=0xff140f12;}
      cs.forEach((n,i)=>n.getContext('2d').putImageData(im[i],0,0));const dx=a+bw/2-X,dy=c+bh/2-Y,r=Math.hypot(dx,dy)||1;return{c:cs,x:a,y:c,w:bw,h:bh,r,dx:r<4?0:dx/r,dy:r<4?-1:dy/r,z:zf(k,97)};})());}
    return R.filter(Boolean).sort((a,b)=>b.r-a.r);}
  // Das Licht im Loch: drei Bilder aus vier Farben mit zackigen Rändern, 128 x 128
  let lochC=null;const LI={};function lichtBild(id){if(LI[id])return LI[id];const C=['#0a0610',GF[id][0],GF[id][1],GF[id][2],GF[id][3],'#ffffff'].map(hexzahl);return LI[id]=[0,1,2].map(n=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),I=x.createImageData(128,128),p=new Uint32Array(I.data.buffer);for(let j=0;j<128;j++)for(let i=0;i<128;i++){const dx=i-63.5,dy=j-63.5,a=Math.floor((Math.atan2(dy,dx)+3.1416)/6.2832*44),r=Math.hypot(dx,dy)/64+(zf(a,n*7+3)-.5)*.2+(zf(a>>2,n*5+9)-.5)*.14,s=C[r<.07?5:r<.2?4:r<.4?3:r<.64?2:r<.88?1:0];p[j*128+i]=0xff000000|s[2]<<16|s[1]<<8|s[0];}x.putImageData(I,0,0);return c;});}
  // Eine Platte im Flug: wird größer, dreht nach außen weg und fällt. e = Sekunden seit dem Absprung
  function platteFlug(p,e){if(e<0||e>1.25)return;const v=90+p.z*110,m=1+e*(1.1+p.z)+e*e*(3.5+p.z*3),x=p.x+p.w/2+p.dx*v*e*1.5,y=p.y+p.h/2+p.dy*v*e-60*e+210*e*e,w=Math.round(p.w*m),h=Math.round(p.h*m*(1-.3*Math.abs(Math.sin(e*(3+p.z*4))))),X=Math.round(x-w/2),Y=Math.round(y-h/2);if(Y>H+20||X>W+20||X+w<-20)return;b.globalAlpha=e>1?(1.25-e)*4:1;const d=Math.max(2,Math.round(3*m));b.drawImage(p.c[1],X,Y+d,w,h);b.drawImage(p.c[0],X,Y,w,h);b.globalAlpha=1;}
  function bodenBruch(id,k,s,q){const R=platten(id);if(!R)return;b.imageSmoothingEnabled=false;const stoss=1+2.7*(Math.min(1,s/.2)-1)**3+1.7*(Math.min(1,s/.2)-1)**2;
    // Loch: oben die dunkle Bruchkante, darunter das Licht, am Rand tief und in der Mitte grell
    const M=lochC=lochC||document.createElement('canvas');if(M.width!==W||M.height!==H){M.width=W;M.height=H;}const m=M.getContext('2d'),T=lichtBild(id),D=(HEBT[k]*(k===4?.62:1.25)+Math.sin(uhr*9)*2)*2*(.75+.25*stoss);m.globalCompositeOperation='source-over';m.clearRect(0,0,W,H);for(const p of R)if(p.r<HEBT[k])m.drawImage(p.c[1],p.x,p.y);b.drawImage(M,0,0);
    m.globalCompositeOperation='destination-in';m.drawImage(M,0,5);m.globalCompositeOperation='source-in';m.imageSmoothingEnabled=false;m.drawImage(T[Math.floor(uhr*10)%3],Math.round(W/2-D/2),Math.round(H*.52-D/2),Math.round(D),Math.round(D));b.drawImage(M,0,0);
    for(const p of R){if(p.r>=HEBT[k]||p.r<LOCH[k])continue;const neu=k===0||p.r>=HEBT[k-1],a=(neu?stoss:1)*(1+k*.9)*(1-.55*(p.r-LOCH[k])/(HEBT[k]-LOCH[k])),zit=q>.5&&Math.random()<q*.5?1:0,x=Math.round(p.x+p.dx*a*1.7)+zit,y=Math.round(p.y+p.dy*a*1.3-a*(.8+p.z));b.drawImage(p.c[1],x,y+2+Math.round(a*.6));b.drawImage(p.c[0],x,y);}
    // Lichtsäulen aus dem Loch
    if(k&&!OPT.wenig){const C=GF[id],X=W/2,Y=H*.52;b.save();b.globalCompositeOperation='lighter';b.fillStyle=C[2];for(let i=0;i<9;i++){const w=i*.698+Math.sin(uhr*.5+i)*.12,br=.05+.02*k,l=H*(.3+.1*k)*(.8+.2*Math.sin(uhr*5+i*2));b.globalAlpha=.05+.018*k;b.beginPath();b.moveTo(X,Y);b.lineTo(X+Math.cos(w-br)*l,Y+Math.sin(w-br)*l);b.lineTo(X+Math.cos(w+br)*l,Y+Math.sin(w+br)*l);b.fill();}b.restore();}
    if(k)for(const p of R)if(p.r<LOCH[k]&&p.r>=LOCH[k-1])platteFlug(p,s-p.r*.0008);
    if(k>1)for(const p of R)if(p.r<LOCH[k-1]&&p.z>.4)platteFlug(p,s-.05-p.z*.12);}
  function geheim(dt){const x=solo[si],id=GF[x.id]?x.id:'nyxaria',d=HERO[x.id],C=GF[id],X=W/2,Y=H*.52,Z=GS;need([x.id]);
    if(t<Z.riss){decke(b,'#040406');const h=Math.max(0,1-Math.min(...[.25,.55,.95,1.25].map(s=>t>=s?t-s:9))*2.2),q=(t-Z.stille)/(Z.riss-Z.stille);
      // Das Siegel im Dunkeln: Jeder Herzschlag dahinter lässt das Relief aufleuchten, dann bricht es
      const k=q>0?rissMalen(q,C,id):(siegelMalen(id,-1,C),0);decke(b,`rgba(4,4,10,${q>0?Math.max(0,.42-q*.5):.8-.38*h-.15*weich(t/1.5)})`);if(q<=0&&h>0)schein(b,X,Y,40+h*60,C[2],h*.9);if(q>0){const z=q*(Z.riss-Z.stille)-RISS[k]*(Z.riss-Z.stille);bodenBruch(id,k,z,q);schein(b,X,Y,30+q*110,C[2],.3+q*.4);cam.z=1+.03*q+.05*Math.max(0,1-z/.28);}
      for(const[k,s]of[[0,.25],[1,.55],[2,.95],[3,1.25]])if(t>s&&!hall['hz'+k]){hall['hz'+k]=1;Klang.play('wucht',{v:k%2?.75:.5});ring(X,Y,k%2?70:46,C[2],{l:.6,w:k%2?3:2});ruck=Math.max(ruck,k%2?3:1.5);}
      if(q>0){ruck=Math.max(ruck,1+q*3);if(Math.random()<dt*(10+q*50)){const a=Math.random()*6.283,R=zu(8,RADIUS[Math.min(k,3)]);P.push({x:X+Math.cos(a)*R,y:Y+Math.sin(a)*R,vx:zu(-20,20),vy:zu(-10,20),g:220,l:.9,t:0,c:Math.random()<.4?C[2]:'#3c3a4c',s:Math.random()<.4?3:2});}if(!hall['rk'+k]){hall['rk'+k]=1;funke(X,Y,OPT.wenig?8:20+k*12,['#57546a','#36344a','#7a768e'],150+k*50,{g:260,auf:60,l:1.3});Klang.play(k%2?'schild':'krit',{v:.6+k*.1});ruck=7+k*3;blende=.12+k*.04;blendeC=C[2];funke(X,Y,16+k*9,[C[2],C[3],'#fff'],120+k*40,{g:0});ring(X,Y,RADIUS[Math.min(k,3)]*1.1,C[2],{l:.4,w:3});}}
      ziehen(true);return;}
    if(!hall.zs){hall.zs=1;cam.z=1;blende=.55;blendeC=C[2];ruck=13;Klang.play('tod_boss',{v:1});Klang.music('titan');ring(X,Y,W*.9,C[2],{l:.7,w:5});funke(X,Y,90,[C[2],C[3],C[1]],260,{g:40,l:1.4});}
    const s=t-Z.riss,fahrt=weich(s/(Z.ende-Z.riss));kulisseMalen(id,fahrt);
    if(s<1.7&&PL[id]){b.imageSmoothingEnabled=false;for(const p of PL[id])if(p.r>=LOCH[4])platteFlug(p,s-Math.max(0,p.r-LOCH[4])*.0014);}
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
    const bal=weich(s/.5);g.fillStyle='#040406';g.fillRect(0,0,W,Math.round(bal*H*.07));const ub=L.length>1?Math.min(H*UB,H-unten-58):H*UB,u0=H-bal*(H-ub);g.fillRect(0,u0,W,H-u0+1);g.fillStyle=C[2];g.globalAlpha=bal;g.fillRect(0,u0,W,1);g.globalAlpha=1;
    const T=t<Z.farbe?'EIN SECRET ERWACHT':d.name.toUpperCase(),n=Math.floor((t-(t<Z.farbe?Z.riss+.5:Z.farbe+.1))*(t<Z.farbe?16:18));if(n>0)schrift(T.slice(0,n),X*K,(L.length>1?ub+(t<Z.farbe?34:28):H*(t<Z.farbe?.93:.915))*K,t<Z.farbe?C[3]:C[2],(t<Z.farbe?15:24)*K);if(t>Z.farbe+.7)schrift(d.title,X*K,(L.length>1?ub+47:H*.957)*K,'#fff',11*K);
    // Zum Schluss wird alles hell, dann steht der Kristall da
    if(t>Z.licht){const u=weich((t-Z.licht)/(Z.ende-Z.licht));g.globalAlpha=u;g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalAlpha=1;ruck=Math.max(ruck,u*6);}
    if(t>Z.ende)start('auftritt');}

  /* Der Auftritt: Der Kristall zerspringt, der Held steht da, sein Wesen erscheint, er zeigt seine Ulti */
  function auftritt(dt){if(!SHEET[bildId(solo[si].id)]?.im&&(geladen+=dt)<4)t=-.9;else if(!hall.h_st){hall.h_st=1;steinBauen(solo[si].id);}const x=solo[si],d=HERO[x.id],C=x.r>3?GF[x.id]||GF.nyxaria:FARBE[d.f],leg=x.r>=3,sec=x.r>3&&GF[x.id]&&kulisse(x.id),X=W/2,B=H*.62,z=2/U;
    const cy=B-54,f0=x.r>3?tor:d.f;if(sec)kulisseMalen(x.id,1);else{const o=ORTE[f0],im=o.im;b.imageSmoothingEnabled=false;b.fillStyle='#07070f';b.fillRect(0,0,W,H);
      // Der Schrein der Fraktion im selben Raster wie die große Figur, davor ein ruhiger Schein
      if(im)b.drawImage(im,Math.round(X-im.width),Math.round(B-o.fuss*2),im.width*2,im.height*2);b.fillStyle='rgba(6,4,18,.42)';b.fillRect(0,0,W,H);
      schein(b,X,cy,92*weich((t-.3)/.4),leg?'#ffd76a':C[2],1.2);}
    const R=W*.42;podest(b,x.r>3?'sec':d.f,X,B,2);podestKreis(b,x.r>3?'sec':d.f,X,B,2,uhr,C,weich((t+.1)/.45));if(t>.38)element(b,d.f,X,B,uhr,false,{n:30,r:R*1.05,h:190,tempo:1.1});
    // Kleine Steine steigen rund um das Podest auf
    if(sec&&!OPT.wenig&&t>.2&&Math.random()<dt*16)P.push({x:X+zu(-.5,.5)*W,y:B+zu(4,40),vx:zu(-4,4),vy:zu(-16,-6),g:-18,l:zu(1.4,2.6),t:0,c:Math.random()<.3?C[2]:Math.random()<.5?'#57546a':'#36344a',s:Math.random()<.35?3:2});
    if(leg&&Math.random()<dt*50)P.push({x:zu(0,W),y:-3,vx:zu(-6,6),vy:zu(40,80),g:20,l:3.5,t:0,c:Math.random()<.5?'#ffce4a':'#fff3b0',s:Math.random()<.5?2:1});
    ziehen();
    // Figur
    const land=.62,VOR2=.9,KC=STUFE[x.r],wer=x.r>3?x.id:d.f,uw=t-land-.2;need([x.id]);
    if(t>=land&&!hall['land'+si]){klang('land'+si,'wucht',{v:.9});ruck=leg?9:6;ring(X,B,W*.7,C[3],{f:.26,l:.5,w:4});ring(X,B,W*.5,C[2],{f:.26,l:.75,w:3});ring(X,cy,W*.8,C[2],{l:.6,w:2});funke(X,B,46,[C[2],C[3],'#fff'],150,{auf:50,g:170});funke(X,B,leg?34:14,['#6a6478','#48424f','#8c8698'],leg?190:120,{auf:90,g:330,l:1.4});}
    const uu=(t-1.2)/.95,ult=uu>0&&uu<1;if(uu>.4&&!hall['ult'+si]){klang('ult'+si,'ulti_'+d.f,{v:.35});ruck=Math.max(ruck,3);funke(X,cy,34,[C[2],C[3]],130,{g:20});ring(X,cy,W*.6,C[3],{l:.5,w:3});}
    g.setTransform(K,0,0,K,0,0);if(leg){wesen(g,wer,X,B-6,uw,false,2,W/2);if(uw>0&&!hall['we'+si]){hall['we'+si]=1;Klang.play('ulti_'+d.f,{v:.5});}}
    g.setTransform(K,0,0,K,0,0);if(x.r>1)bodenFx(g,d.f,X,B,t-1.3,false);
    putSchatten(g,x.id,'idle',0,X,B,0,z);const an2=ult?'ult':'idle',fr=ult?uu:(uhr*.5)%1,weiss=t<land?0:1-weich((t-land-.1)/.35);if(t>=land)putFig(g,x.id,an2,fr,X,B,0,0,z);
    // Auch Secrets stehen erst als Statue da: Risse wachsen, der Stein platzt ab
    if(weiss>0){g.globalAlpha=weiss;putFig(g,x.id,an2,fr,X,B,0,1,z);g.globalAlpha=1;}
    g.setTransform(K,0,0,K,0,0);if(hall.h_st){if(t<land)statue(X,B,(t+VOR2)/(land+VOR2),KC);else truemmer(X,B,t-land);}
    if(x.r>1)bodenFx(g,d.f,X,B,t-1.3,true);if(leg)wesen(g,wer,X,B-6,uw,true,2,W/2);if(t>land)element(g,d.f,X,B,uhr,true,{n:30,r:R*1.05,h:190,tempo:1.1});
    // Einschlag wie im Manga: für einen Wimpernschlag kehren sich alle Farben um
    if(leg&&!OPT.wenig&&t>=land&&t<land+.07){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W*K,H*K);g.globalCompositeOperation='source-over';g.setTransform(K,0,0,K,0,0);}
    if(t<land&&t>-.1&&Math.random()<dt*50)P.push({x:X+zu(-30,30),y:B-zu(20,130),vx:zu(-14,14),vy:0,g:240,l:.6,t:0,c:Math.random()<.3?KC[1]:Math.random()<.5?'#8c8a9e':'#5c5a70',s:2});
    // Namensband
    const q=weich((t-.85)/.28);if(q>0){const y=Math.round(Math.min(Math.max(H*.735,B+44),L.length>1?H-unten-70:H)),h=46,rx=(1-q)*W;g.fillStyle='#0a0814';g.fillRect(Math.round(rx),y-3,W,h+6);g.fillStyle=C[1];g.fillRect(Math.round(rx),y,W,h);g.fillStyle=C[0];g.fillRect(Math.round(rx),y+3,W,h-6);g.fillStyle=C[2];for(let i=0;i<5;i++)g.fillRect(Math.round(rx+(i*61+uhr*90)%(W+50)-50),y+(i*11)%h,34,1);
      const S=K,Xx=(X+rx)*S;schrift(d.name.toUpperCase(),Xx,(y+20)*S,'#fff',Math.min(24,W*.9/Math.max(6,d.name.length)*1.7)*S);schrift(d.title+' · '+FACTION[d.f].el,Xx,(y+36)*S,C[3],11*S);
      const im=HRAR[x.r].name.toUpperCase();schrift(im,X*S,(H*.085)*S,HRAR[x.r].t,(x.r>3?34:leg?25:21)*S*(1+.6*(1-weich((t-.85)/.2))));
      // Sterne schlagen nacheinander ein, in gerader Reihe und im selben Raster wie die Figur
      const ns=anzahlSterne(x.r),sz=Math.max(1,Math.round(1.5*K))/K,ab=Math.min(17*sz+1,(W-24)/ns),kl=17*sz>ab+3,z2=kl?Math.max(1,Math.floor(ab/17*K))/K:sz;for(let i=0;i<ns;i++){const u=(t-1.15-i*.12)/.14;if(u<=0)continue;const sx=X+(i-(ns-1)/2)*ab,sy=H*.085+27;klang('st'+si+i,'karte',{v:.8});if(u>=1&&!hall['sf'+si+i]){hall['sf'+si+i]=1;funke(sx,sy,12,x.r>3?['#c8c8d4','#fff']:['#ffe680','#fff'],80);ruck=Math.max(ruck,2);}
        const gross=u<.35?3:u<.7?2:1;pixelstern(sx,sy-(u<1?(1-u)*10:0),z2*gross,x.r,0,u>4?((t*.7-i*.12)%2.4)*2.2:-1,u<1?.9:Math.max(0,1-(u-1)*.8));}
      // Aufkleber schräg über der rechten Ecke des Namens
      const au=(t-1.65)/.2;if(au>0){g.setTransform(1,0,0,1,0,0);g.font=`${Math.round(Math.min(24,W*.9/Math.max(6,d.name.length)*1.7)*S)}px "Evermyth",monospace`;const nb=g.measureText(d.name.toUpperCase()).width/S;klang('neu'+si,x.neu?'krit':'karte',{v:.55});if(!hall['nf'+si]&&au>=1){hall['nf'+si]=1;ruck=Math.max(ruck,2);}
        aufkleber(x.neu?'NEU!':'DOPPELT',Math.min(W-(x.neu?24:32),X+nb/2+4),y-(x.neu?12:14),-.2,au<1?2.4-1.4*au:1+.04*Math.sin(uhr*5),x.neu?['#c81e34','#ff6a5c','#6e0c22']:['#5a4a94','#9a86dc','#2c2258'],Math.min(1,au*2));}
      if(t>1.6&&!x.neu)schrift('Gut für die Fusion',X*S,(y+h+14)*S,'#cfc0ff',10*S);}
    if(L.length<2&&t>1.9&&Math.sin(uhr*2.2)>-.6)schrift('Tippen zum Fortfahren',X*K,(H*.955)*K,'#aca3da',10*K);
    if(L.length>1){perlen();if(t>(x.r>2?4:2.7))weiter();}}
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
  // voll = die Szene malt über den Rand hinaus (RAND). Sonst liegt das ruhige Bild darunter, damit am Rand nichts leer bleibt
  function ziehen(voll){const s=ruck>.3&&!calm&&!OPT.wenig?ruck:0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#040406';g.fillRect(0,0,W*K,H*K);kam();g.imageSmoothingEnabled=false;if(s&&!voll)g.drawImage(low,RAND,RAND,W,H,0,0,W,H);g.translate(Math.round(Math.sin(uhr*41)*s*K*.5)/K,Math.round(Math.cos(uhr*53)*s*K*.5)/K);if(voll)g.drawImage(low,-RAND,-RAND);else g.drawImage(low,RAND,RAND,W,H,0,0,W,H);g.setTransform(K,0,0,K,0,0);}
  function vorne(dt){kam();P=P.filter(p=>(p.t+=dt)<p.l);for(const p of P){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;px(g,p.x,p.y,p.t>p.l*.7?1:p.s,p.c);}
    ringe=ringe.filter(q=>(q.t+=dt)<q.l);for(const q of ringe){const e=q.t/q.l,R=q.r*(1-(1-e)**3);oval(g,q.x,q.y,R,R*q.f,q.c,Math.max(1,Math.round(q.w*(1-e))),0,1,e>.6?5:0);}
    g.setTransform(K,0,0,K,0,0);if(ueb)uebergang(dt);if(blende>.02){g.globalAlpha=Math.min(1,blende)*(OPT.wenig?.3:1);g.fillStyle=blendeC;g.fillRect(0,0,W,H);g.globalAlpha=1;}blende=Math.max(0,blende-dt*(blende>.6?2.4:3));ruck=Math.max(0,ruck-dt*14);}

  let start=p=>{ph=p;t=0;cam={z:1,x:W/2,y:H/2};if(p==='geheim'){for(const k of['hz0','hz1','hz2','hz3','rk0','rk1','rk2','rk3','rk4','zs','na','fa'])delete hall[k];P=[];ringe=[];blende=0;ruck=0;Klang.duck(3.4);}if(p==='auftritt'){t=-.9;P=[];ringe=[];blende=1.25;blendeC='#fff';const x=solo[si];Klang.play(x.r>=3?'legendaer':x.r===2?'episch':'enthuellt');}
    if(p==='gruppe'){fokus=null;stapelL=null;reihe.forEach(q=>q.auf=q.auf||uhr);const s=box.querySelector('#rskip');s.hidden=false;s.textContent='Weiter';knopf();}};
  const knopf=()=>{unten=Math.ceil((cv.getBoundingClientRect().bottom-box.querySelector('#rskip').getBoundingClientRect().top)*DP/K)+1;};
  const weiter=()=>L.length>1?naechster():ende();
  function ende(){if(!an)return;an=false;lt=null;glut={};leute=[];box.hidden=true;P=[];wi=null;const f=fertig;fertig=null;f&&f();}
  function bild(T){if(!an)return;requestAnimationFrame(bild);if(OPT.wenig&&!tk(T))return;const dt=Math.min(.05,last?(T-last)/1000:0);last=T;t+=dt;uhr+=dt;
    if(ph==='halle')feuerhalle(dt);else if(ph==='kammer')flamme(dt);else if(ph==='himmel')himmel(dt);else if(ph==='held')held(dt);else if(ph==='gruppe')gruppe(dt);else if(ph==='geheim')geheim(dt);else if(ph==='auftritt')auftritt(dt);if(an&&g)vorne(dt);}
  function tipp(e){if(!an)return;if(ph==='geheim'){if(t>1)start('auftritt');}
    // Tippen: erst brennen alle Feuer, dann vom Vorzeichen zum ersten Helden, danach immer zum nächsten
    else if(ph==='himmel'){if(t>.5&&t<HZ.letzter)t=Math.max(t,HZ.letzter-.35);}
    else if(ph==='kammer'){if(t>.25&&t<UM-.05){da[0]=da[0]??uhr;hall.zu=1;t=UM;}else if(t>UM+.3)naechster();}
    else if(ph==='halle'){if(t>.3&&t<VOR-.05){for(let i=0;i<10;i++)da[i]=da[i]??uhr;t=VOR;blende=.4;blendeC='#ffb45c';ruck=7;Klang.play('magie_glut');}else if(t>VOR+.3)naechster();}
    else if(ph==='held'){const a=FARBZEIT(solo[0].r);if(L.length<2&&t<a+1.6){if(t>.25)t=t<a?a:a+1.6;}else if(t>.12)naechster();}
    else if(ph==='gruppe'){if(fokus){if(uhr-fokusT>.2)fokus=null;return;}if(t<.6)return;const c=cv.getBoundingClientRect(),x=((e?.clientX??-1)-c.left)*DP/K,y=((e?.clientY??-1)-c.top)*DP/K,k=karten().find(k=>x>=k.x&&x<=k.x+k.w&&y>=k.y&&y<=k.y+k.h);if(k){fokus=k.q;fokusT=uhr;Klang.play('karte');}else if(!e||!e.clientX)ende();}else if(ph==='auftritt'){if(L.length<2&&t<1.9){if(t>.45){t=1.95;for(let i=0;i<5;i++)hall['st'+si+i]=1;}}else if(L.length<2||t>.45)weiter();}}
  // Überspringen führt zum Ergebnis. Neue 5-Sterne-Helden und Secrets bekommen vorher trotzdem ihren Auftritt (eilig = wer davon noch fehlt)
  function zumBild(){if(ph==='gruppe'){if(fokus){fokus=null;return;}return ende();}if(!eilig){eilig=reihe.filter(q=>!q.auf&&(q.r>3||q.r===3&&q.neu));reihe.forEach(q=>{if(!eilig.includes(q))q.auf=q.auf||uhr;});}ringe=[];naechster();}
  // L = gezogene Helden {id,r,neu}
  function play(l,f,wo){L=l;fertig=f;tor=wo||HERO[l[0].id].f;best=Math.max(...l.map(x=>x.r));solo=l;si=0;leute=[];reihe=[];ruf=null;hall={};eilig=null;da=[];stapelL=null;ueb=null;STEIN.clear();P=[];ringe=[];blende=0;ruck=0;last=0;uhr=0;an=true;
    box=document.querySelector('#ritual');cv=document.querySelector('#rc');box.hidden=false;mass();licht[0]=W/2;licht[1]=H*.5;box.onclick=tipp;const s=box.querySelector('#rskip');s.hidden=l.length<2;s.textContent='Überspringen';fokus=null;s.onclick=e=>{e.stopPropagation();zumBild();};
    need(l.map(x=>x.id));l.forEach(x=>x.r>3&&GF[x.id]&&(ladeGeheim(x.id),ladeSiegel(x.id)));unten=28;aufstellen();if(l.length>1){knopf();l.forEach(x=>kopfB(x.id));}if(calm){if(l.length>1){zumBild();t=9;}else{start('auftritt');t=1.95;}blende=0;}else{const v=l.length>1;Klang.play('ritual',{v:v?.45:1});Klang.duck(1);start(v?'halle':'kammer');}requestAnimationFrame(bild);}
  return{play,tipp,get an(){return an;},get ph(){return ph;},set ph(v){start(v);},get t(){return t;}};
})();
