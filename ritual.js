// Beschwörung: Runenkreis und Portal, Farbwechsel als Vorahnung, Kugeln bei mehreren Helden, dann der große Auftritt.
// Alles in einem groben Raster (rund 200 Einheiten breit), damit es zum Pixelstil passt.
const hexzahl=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// Bühne ist der gemalte Schrein der Fraktion (welt/o_<f>.webp, 216 x 432). fuss = Zeile, in der die Figur auf dem Podest steht. Drache in sechs Grautönen, das Spiel färbt ihn ein.
const ORTE={glut:{fuss:250},flut:{fuss:255},wurzel:{fuss:303},grab:{fuss:247},licht:{fuss:255},alle:{fuss:300},basis:{fuss:305}},HIMMEL={im:null},TON={};
window.bild('welt/himmel.webp').then(im=>HIMMEL.im=im).catch(()=>{});
const alsToene=im=>{const c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height,x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]<128?255:Math.round(d[i*4]/51);return{a,w,h};};
window.bild('fx/w_kristall.png').then(im=>TON.kristall=alsToene(im)).catch(()=>{});
for(const n of['riss','blitz'])window.bild('fx/'+n+'.png').then(im=>TON[n+'_im']=im).catch(()=>{});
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
const BOD={im:null,w:96,h:104,y:86,z:['glut','flut','wurzel','grab','licht'],dauer:1.7};window.bild('fx/boden.png').then(im=>{BOD.im=im;});
function bodenFx(q,f,X,B,u,vorn,z=2){const r=BOD.z.indexOf(f),D=BOD.dauer;if(!BOD.im||r<0||u<0||u>=D)return;const s=u<.12?0:u<.26?1:u<D-.5?2:3,a=u>D-.3?Math.ceil((D-u)/.075)/4:1,oben=vorn?BOD.y:0,h=vorn?BOD.h-BOD.y:BOD.y;
  const mal=()=>q.drawImage(BOD.im,s*BOD.w,r*BOD.h+oben,BOD.w,h,Math.round(X)-BOD.w*z/2,Math.round(B)+(oben-BOD.y)*z,BOD.w*z,h*z);
  q.save();q.imageSmoothingEnabled=false;q.globalAlpha=a;mal();if(s===2&&!OPT.wenig){q.globalCompositeOperation='lighter';q.globalAlpha=u<.34?.55:[.05,.16,.26,.16][Math.floor(u*9)%4];mal();}q.restore();}
// Weiches Leuchten in flachen Stufen, das sich über das Bild legt statt es zu verdecken
function schein(q,x,y,R,c,a=1){const alt=q.globalCompositeOperation;q.globalCompositeOperation='lighter';q.fillStyle=c;for(let i=0;i<6;i++){const r=R*(1-i*.15);q.globalAlpha=.055*a;for(let j=-Math.floor(r);j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*.86);q.fillRect(Math.round(x)-w,Math.round(y)+j,w*2,1);}}q.globalAlpha=1;q.globalCompositeOperation=alt;}
// Beschwörungskristall (fx/w_kristall.png): 0 ganz, 1 mit Rissen, 2 zerspringt. Graustufen, eingefärbt in der Farbe der Seltenheit. auf = wie weit er aus dem Boden gewachsen ist
const DR={};
function tonBild(name,cA,cB){const D=TON[name];if(!D)return null;const k=name+cA+cB;if(DR[k])return DR[k];const e=document.createElement('canvas');e.width=D.w;e.height=D.h;const x=e.getContext('2d'),im=x.createImageData(D.w,D.h),p=new Uint32Array(im.data.buffer),T=ftoene(cA,cB);for(let i=0;i<p.length;i++)if(D.a[i]<9)p[i]=T[Math.min(5,D.a[i]+(D.a[i]>2?1:0))];x.putImageData(im,0,0);return DR[k]=e;}
/* Der Kristall steht immer in voller Größe und steckt im Boden: Der Fuß ist rund abgeschnitten, davor liegen Splitter, darunter ein dunkler Rand.
   Statt zu wachsen, füllt er sich von unten nach oben mit Licht (licht 0 bis 1). hoch = Größe der kleinen Nebenkristalle, nr 2 = zerspringt */
const KBILD=new Map();
function kristallBild(im,C,nr,hoch){const k=C[0]+C[1]+nr+'_'+hoch;let o=KBILD.get(k);if(o)return o;const w=im.width/3,n=Math.round(70*hoch),B=w+16,H=n+8,neu=()=>{const e=document.createElement('canvas');e.width=B;e.height=H;return e;},voll=neu(),g=voll.getContext('2d');g.imageSmoothingEnabled=false;
  g.drawImage(im,nr*w,0,w,n,8,0,w,n);const d=g.getImageData(0,0,B,n),p=d.data;let l=B,r=0;for(let y=n-4;y<n;y++)for(let x=0;x<B;x++)if(p[(y*B+x)*4+3]){l=Math.min(l,x);r=Math.max(r,x);}const m=(l+r)/2,h=Math.max(4,(r-l)/2+1);
  for(let x=l;x<=r;x++){const t=n-5+Math.round(4*Math.sqrt(Math.max(0,1-((x-m)/h)**2)));for(let y=t;y<n;y++)p[(y*B+x)*4+3]=0;const q=((t-1)*B+x)*4;if(p[q+3]){p[q]=8;p[q+1]=6;p[q+2]=16;}}
  g.putImageData(d,0,0);const dunkel=neu(),e=dunkel.getContext('2d');e.drawImage(voll,0,0);e.globalCompositeOperation='source-atop';e.fillStyle='rgba(10,6,26,.74)';e.fillRect(0,0,B,H);
  const weiss=neu(),f=weiss.getContext('2d');f.drawImage(voll,0,0);f.globalCompositeOperation='source-atop';f.fillStyle='#fff';f.fillRect(0,0,B,H);
  const fuss=neu(),u=fuss.getContext('2d');u.fillStyle='rgba(6,4,14,.8)';for(let y=-4;y<=4;y++){const b=Math.round((h+4)*Math.sqrt(1-(y/4.5)**2));u.fillRect(Math.round(m-b),n-4+y,b*2,1);}
  const split=neu(),v=split.getContext('2d');for(let i=0;i<7;i++){const a=.35+i*.41,x=Math.round(m+Math.cos(a)*(h+2)),y=n-4+Math.round(Math.sin(a)*4),s=2+i%2;v.fillStyle='#080610';v.fillRect(x-1,y-s,s+2,s+1);v.fillStyle=C[i%3?0:1];v.fillRect(x,y-s+1,s,s-1);}
  KBILD.set(k,o={voll,dunkel,weiss,fuss,split,n,m:Math.round(m),B,H});return o;}
function kristall(q,x,y,z,nr,C,licht=1,hoch=1){const im=tonBild('kristall',C[0],C[1]);if(!im)return;q.imageSmoothingEnabled=false;if(nr>1){const w=im.width/3,h=im.height;q.drawImage(im,nr*w,0,w,h,Math.round(x)-w/2*z,Math.round(y)+(4-h)*z,w*z,h*z);return;}
  const o=kristallBild(im,C,nr,hoch),X=Math.round(x)-o.m*z,Y=Math.round(y)+(4-o.n)*z,mal=(b,a,h)=>{if(h>0)q.drawImage(b,0,a,o.B,h,X,Y+a*z,o.B*z,h*z);},a=Math.round(o.n*(1-Math.max(0,Math.min(1,licht))));
  mal(o.fuss,0,o.H);mal(o.dunkel,0,a);mal(o.voll,a,o.H-a);if(a>0&&a<o.n)mal(o.weiss,a,2);mal(o.split,0,o.H);}
// Wesen der Fraktionen und der Secrets (fx/w_*.png, gemalt): Sie erscheinen ab 5 Sternen hinter dem Helden. Nie gedreht oder verzerrt, alle im Raster der Figuren
const WB={},WN={fleder:3,schwert:7};
for(const n of['phoenix','phoenix2','fleder','welle','ranke','schwert','maul','mond','schwinge'])window.bild('fx/w_'+n+'.png').then(im=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.scale(-1,1);x.drawImage(im,-im.width,0);WB[n]={im,sp:c};}).catch(()=>{});
// Bild nr aus dem Streifen n: Der Punkt (ax, ay) des Bildes liegt auf (x, y). von/bis = sichtbarer Teil der Höhe, sp = gespiegelt
function wbild(q,n,nr,x,y,z,sp=0,ax=.5,ay=.5,von=0,bis=1){const o=WB[n];if(!o)return;const a=WN[n]||1,w=o.im.width/a,h=o.im.height,y0=Math.round(h*von),h2=Math.round(h*bis)-y0;if(h2<1)return;q.imageSmoothingEnabled=false;q.drawImage(sp?o.sp:o.im,(sp?a-1-nr:nr)*w,y0,w,h2,Math.round(x)-Math.round(w*(sp?1-ax:ax))*z,Math.round(y)+(y0-Math.round(h*ay))*z,w*z,h2*z);}
let mondC=null;
// Der Mond wird angebissen: biss 0 bis 1
function mond(q,x,y,z,biss){const o=WB.mond;if(!o)return;const w=o.im.width,h=o.im.height;mondC=mondC||document.createElement('canvas');mondC.width=w;mondC.height=h;const g=mondC.getContext('2d');g.drawImage(o.im,0,0);if(biss>0){g.globalCompositeOperation='destination-out';const R=w*.56,cx=w*(1.62-1.12*biss),cy=h*(.5+.1*(1-biss));for(let j=0;j<h;j++){const d=R*R-(j-cy)**2;if(d>0){const b=Math.round(Math.sqrt(d));g.fillRect(Math.round(cx)-b,j,b*2,1);}}g.globalCompositeOperation='source-over';}q.imageSmoothingEnabled=false;q.drawImage(mondC,Math.round(x)-(w>>1)*z,Math.round(y)-(h>>1)*z,w*z,h*z);}
// wer = Fraktion oder Name des Secrets, u = Sekunden seit dem Erscheinen, z = Einheiten je Pixel, vorn = Teil vor dem Helden, RA = halbe Breite des Bildes
function wesen(q,wer,X,B,u,vorn,z=1,RA=108){if(u<0)return;const s=(v,l)=>{v=Math.max(0,Math.min(1,v/l));return v*v*(3-2*v);};
  if(wer==='glut'){if(vorn)return;const e=s(u,.6),fl=Math.floor(u*(u<1.3?7:3))%2;q.save();q.beginPath();q.rect(X-400,B-600,800,600);q.clip();const ab=fl&&WB.phoenix2;wbild(q,ab?'phoenix2':'phoenix',0,X,B-(-30+e*122+(fl?2:-1))*z,z,0,.5,ab?.02:.283);q.restore();}
  else if(wer==='flut'){if(vorn)return;const e=s(u,.55),w=Math.round(Math.sin(u*2.4)*2);q.save();q.beginPath();q.rect(X-400,B-600,800,600+7*z);q.clip();for(const m of[0,1])wbild(q,'welle',0,X+(m?1:-1)*(RA+(1-e)*60*z+w*z),B+(8+(1-e)*50-Math.abs(w))*z,z,m,0,1);q.restore();}
  else if(wer==='wurzel'){const R=vorn?[[-41,9,.5,.5,1],[41,9,.62,.5,0]]:[[-46,2,0,1,0],[46,2,.1,1,1],[-25,-3,.3,.9,1],[25,-3,.4,.9,0]];for(const[x,y,d,h,m]of R){const e=s(u-d,.7)*h;if(e>0)wbild(q,'ranke',0,X+x*z,B+(y+(1-h)*0)*z,z,m,.5,h>.6?1:h,h>.6?1-e:h-e,h>.6?1:h);}}
  else if(wer==='grab'){const n=OPT.wenig?12:30;for(let i=0;i<n;i++){if((i%4===0)!==vorn)continue;const v=u*(.4+zf(i,71)*.16)-(i/n)*.75;if(v<0)continue;const e=v%1,a=-Math.PI*(.04+.92*zf(i,72+Math.floor(v)%7)),r=e*(RA*1.35+20*z),x=X+Math.cos(a)*r+Math.sin(u*4+i)*3*z,y=B-22*z+Math.sin(a)*r*1.25+Math.cos(u*5+i*2)*3*z;wbild(q,'fleder',[0,1,2,1][Math.floor(u*11+i)%4],x,y,z,i%2);}}
  else if(wer==='licht'){if(vorn)return;for(let k=0;k<7;k++){const o=[3,2,4,1,5,0,6][k],e=s(u-k*.07,.22);if(!e)continue;const w=(o-3)*26*Math.PI/180,r=(46+(1-e)*70+(Math.floor(u*2.5+k*.5)%2))*z;q.globalAlpha=e<.4?.5:1;wbild(q,'schwert',o,X+Math.sin(w)*r,B-46*z-Math.cos(w)*r,z);}q.globalAlpha=1;}
  else if(wer==='nyxaria'){if(vorn)return;const e=s(u,.6),y=B-(20+e*66)*z,k=s(u-.55,.6);if(k>0){q.save();q.beginPath();q.rect(X-400,B-600,800,600);q.clip();wbild(q,'maul',0,X,y+(1-k)*60*z,z,0,.5,.6);q.restore();}if(u<1.9)mond(q,X,y,z,s(u-1.15,.65));}
  else if(wer==='elyrion'){if(vorn)return;for(const[d,y,h]of[[.25,-20,.8],[0,-40,1]])for(const m of[0,1]){const e=s(u-d,.55)*1,br=e*70*z;if(!e)continue;q.save();q.beginPath();q.rect(m?X-br:X,B-600,br,700);q.clip();wbild(q,'schwinge',0,X+(m?-3:3)*z,B+(y+(1-e)*14+Math.floor(u*1.6)%2)*z,z,m,0,1);q.restore();}}}
// Gemalte Blitze (fx/blitz.png, vier Säulen zu 40 x 160) und das Netz aus Rissen (fx/riss.png, 216 x 432): Stufen 0 bis 3, eingefärbt je Farbe
const BLI={};function stufenBild(name,C){const im=TON[name+'_im'];if(!im)return null;const k=name+C.join('');if(BLI[k])return BLI[k];const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data,F=C.map(hexzahl);for(let i=0;i<p.length;i+=4){const s=Math.round(p[i]/85);if(!s)p[i+3]=0;else{const f=F[s-1];p[i]=f[0];p[i+1]=f[1];p[i+2]=f[2];}}g.putImageData(d,0,0);return BLI[k]=c;}

const Ritual=(()=>{
  const STUFE=[['#4c5a66','#c8d4dc'],['#1f58d0','#7fd0ff'],['#8420d0','#e29cff'],['#d87a08','#ffe680'],['#3c3c4a','#f6f6fc']],ROH=['#262244','#8d86c8'],AUF=[0,0,2.1,2.9,3.8],ENDE=[0,2.3,2.95,4.4,5.4],ZUEND=1.3; // Secrets: Schwarz und Weiß
  STUFE[-1]=['#5a4028','#d8b088']; // 1 Stern, 0 = 2 Sterne. ROH = noch verhüllt
  const weich=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},hoch=t=>{t=Math.max(0,Math.min(1,t));return 1+2.7*(t-1)**3+1.7*(t-1)**2;},zu=(a,b)=>a+Math.random()*(b-a);
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let an=false,L=[],solo=[],si=0,ph='',t=0,last=0,box,cv,g,low,b,W,H,K,DP,best=1,fertig=null,P=[],ringe=[],blitze=[],leute=[],reihe=[],warte=0,ruf=null,blende=0,blendeC='#fff',ruck=0,sc=null,tk=takt(),tor='glut',stufe=0,hall={},uhr=0,cam={z:1,x:0,y:0},lt=null,glut={};
  const klang=(k,n,o)=>{if(hall[k])return;hall[k]=1;Klang.play(n,o);};
  const px=(q,x,y,s,c)=>{q.fillStyle=c;q.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s);};
  const funke=(x,y,n,C,v,o={})=>{if(OPT.wenig)n=Math.ceil(n*.35);for(let i=0;i<n;i++){const a=o.a!==undefined?o.a+zu(-.5,.5)*(o.br||1):zu(0,6.283),s=v*zu(.35,1);P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.auf||0),g:o.g??60,l:zu(.4,1)*(o.l||1),t:0,c:C[i%C.length],s:Math.random()<.45?2:1});}};
  const ring=(x,y,r,c,o={})=>ringe.push({x,y,r,c,t:0,l:o.l||.6,f:o.f||1,w:o.w||3});
  // Blitze schlagen immer von oben in den Boden ein: gemalte Säule, erst grell weiß, dann farbig, dann nur noch der Kern
  function blitz(x,y,X,Y,c){if(OPT.wenig)return;const u=Math.max(y,Y);y=u<H*.5?H*.62:Math.min(u,H+10);blitze.push({x:Math.round(X),y:Math.round(y),n:Math.random()*4|0,li:Math.random()<.5,c,t:0,l:.3});ring(X,y,26,c,{f:.27,l:.3,w:2});funke(X,y,9,['#fff',c],80,{auf:50,g:160});}
  function blitzMalen(q){const e=q.t/q.l,im=stufenBild('blitz',e<.3?['#ffffff','#ffffff','#ffffff']:e<.65?[q.c,q.c,'#ffffff']:[q.c,q.c,q.c]);if(!im)return;g.save();g.translate(q.x,0);if(q.li)g.scale(-1,1);if(e>.65)g.globalAlpha=e<.85?.75:.4;for(let y=q.y,k=0;y>0;y-=158,k++)g.drawImage(im,((q.n+k)%4)*40,0,40,160,-20,y-160,40,160);g.restore();}
  function linie(q,p,c,w){q.fillStyle=c;for(let i=1;i<p.length;i++){const[a,e]=p[i-1],[x,y]=p[i],n=Math.max(Math.abs(x-a),Math.abs(y-e))|0||1;for(let k=0;k<=n;k++)q.fillRect(Math.round(a+(x-a)*k/n-w/2),Math.round(e+(y-e)*k/n-w/2),w,w);}}

  function mass(){const r=box.getBoundingClientRect();DP=Math.min(3,devicePixelRatio||1);K=Math.max(1,Math.round(r.width*DP/200));W=Math.ceil(r.width*DP/K);H=Math.ceil(r.height*DP/K);cv.width=W*K;cv.height=H*K;cv.style.width=W*K/DP+'px';cv.style.height=H*K/DP+'px';g=cv.getContext('2d');low=document.createElement('canvas');low.width=W+2*RAND;low.height=H+2*RAND;b=low.getContext('2d');b.translate(RAND,RAND);sc=schauplatz();GB={};lt=null;}
  // Der Schauplatz: der Schrein der Fraktion, das Podest steht auf 62 % der Höhe. os = Maßstab, oy = Oberkante
  let os=1,oy=0;
  function schauplatz(){const o=ORTE[tor],im=o.im,B=Math.round(H*.62);if(!im){os=1;oy=B-o.fuss;return drawScene(9,W,H);}os=Math.max(1,W/im.width,B/o.fuss,(H-B)/(im.height-o.fuss));oy=Math.round(B-o.fuss*os);const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(im,Math.round((W-im.width*os)/2),oy,Math.round(im.width*os),Math.round(im.height*os));return c;}
  const auf=()=>{const B=Math.round(H*.62);return[W/2,B-46,B];}; // Mitte der Lichtkugel, Boden
  // Kamera: der Punkt (x,y) steht in der Bildmitte, ohne über den Rand zu schauen
  const kam=()=>{const z=cam.z,hx=W/2/z,hy=H/2/z,x=Math.max(hx,Math.min(W-hx,cam.x)),y=Math.max(hy,Math.min(H-hy,cam.y));g.setTransform(K*z,0,0,K*z,Math.round((W/2-x*z)*K),Math.round((H/2-y*z)*K));};

  /* 1. Die Beschwörung: Die Kamera steht still, der Runenkreis zündet Ring für Ring, das Element der Fraktion strömt zusammen,
     eine Lichtkugel wächst. Mit jeder Stufe schlägt sie in die nächste Farbe um, reißt auf und gibt die Helden frei. */
  function oeffnen(dt){const[X,Y,B]=auf(),E=ENDE[Math.max(1,best)],F=FARBE[tor],ef=!FACTION[tor]?PODF[Math.floor(uhr*1.4)%5]:tor;let s=0;for(let i=1;i<=Math.max(1,best);i++)if(t>(i===1?ZUEND:AUF[i]))s=i;
    const sog=Math.max(0,(t-E+.45)/.45),ran=weich(t/1.5);
    if(s!==stufe){stufe=s;const C=STUFE[s];ring(X,Y,W*.75,C[1],{l:.6,w:5});ring(X,Y,W*.45,'#fff',{l:.4,w:2});ring(X,B,W*.6,C[1],{l:.7,f:.25,w:3});funke(X,Y,34+s*24,[C[1],'#fff',C[0]],110+s*45,{g:0});ruck=Math.max(ruck,3+s*2);blende=.45+s*.1;blendeC=s>1?C[1]:'#fff';hall.neu=uhr;for(let i=0;i<s;i++){const v=i%2?1:-1;blitz(X+v*W*.3,0,X+v*zu(.32,.46)*W,B+zu(-8,14),C[1]);}
      Klang.play(s===1?'schild':s===2?'talent':s>3?'legendaer':'ulti_licht',{v:.85});if(s>1)Klang.play('tod_boss',{v:.35+s*.1});}
    const wach=s>0,C=wach?STUFE[s===1?Math.min(1,best):s]:[F[1],F[2]],kr=weich((t-.25)/1.05),R=56;
    for(const[i,z]of[[1,.45],[2,.75],[3,1.05]])if(t>z)klang('rk'+i,'karte',{v:.5+i*.12});
    b.drawImage(sc,0,0);b.fillStyle=`rgba(5,5,18,${.5-.12*ran+.06*s})`;b.fillRect(0,0,W,H);
    if(wach)schein(b,X,B-46,(70+s*16)*weich((t-ZUEND)/.3),C[1],1.2);
    
    // Das Element strömt aus allen Ecken zur Mitte
    const strom=vorn=>{for(let i=0;i<70;i++){const u=(zf(i,41)+uhr*(.28+zf(i,42)*.3+s*.1+sog*.8))%1,a=i*2.4,r=(1-u)**1.5*W*(.5+zf(i,43)*.35)+3,x=X+Math.cos(a)*r,y=Y+(1-u)*(zf(i,44)-.35)*H*.42+Math.sin(a)*r*.3;if((Math.sin(a)>0)!==vorn||t<u*.5)continue;const c=i%4?F[2]:'#fff';px(b,x,y,u<.45?1:2,wach&&i%2?C[1]:c);if(u>.3)px(b,x+Math.cos(a)*4,y+Math.sin(a)*2,1,F[2]);}};
    // Ab Legendär erscheint das Wesen des besten Helden: Phönix, Wellen, Ranken, Fledermäuse, Lichtschwerter oder das eigene Wesen eines Secrets
    const top=L.reduce((a,x)=>x.r>a.r?x:a),wer=top.r>3?top.id:HERO[top.id].f,ud=s<3?-1:t-AUF[3];if(ud>=0){schein(b,X,B-84,90*weich(ud/.45),C[1],1.1);wesen(b,wer,X,B-4,ud,false,1,84);if(ud>.35&&!hall.bru){hall.bru=1;Klang.play('ulti_'+HERO[top.id].f,{v:.6});Klang.play('tod_boss',{v:.5});ruck=Math.max(ruck,8);ring(X,B-60,W*.8,C[1],{l:.5,w:4});ring(X,B-60,W*.5,'#fff',{l:.35,w:2});}}
    podestG(b,tor,X,B,uhr*(1+s*.5),wach?[C[0],C[0],C[1],'#ffffff']:F,kr);element(b,ef,X,B,uhr*(1+s*.35),false,{n:34,r:R*1.1,h:150});strom(false);
    // Der Beschwörungskristall steckt in voller Größe im Podest und füllt sich mit Licht, nichts wächst. Mit jeder Stufe zerspringt er und steht in der nächsten Farbe wieder da, ab Episch stehen kleine Kristalle daneben
    const seit=uhr-(hall.neu??-9),dann=s<best?(s?AUF[s+1]:ZUEND)-t:E-t,riss=dann<.42?1:0,KC=wach?C:[F[1],F[2]],wk=weich((t-.45)/.75)*(wach?1:.62),zi=riss?(Math.floor(uhr*30)%2?1:-1):0,pu=.75+.15*Math.sin(uhr*(5+s*2));
    {for(const[m,x,y,h]of[[2,-25,3,.62],[2,25,4,.55],[3,-43,7,.42],[3,43,6,.46]])if(s>=m)kristall(b,X+x,B+y,1,riss,KC,weich((t-AUF[m]-.05)/.25),h);
      if(seit<.13)kristall(b,X,B+5,1,2,STUFE[Math.max(1,s-1)]);kristall(b,X+zi,B+5,1,riss,KC,wk*(seit<.2?weich(seit/.2):1));schein(b,X,Y,(26+s*9)*pu+sog*70,C[1],.9+s*.2);}
    if(ud>=0)wesen(b,wer,X,B-4,ud,true,1,84);strom(true);element(b,ef,X,B,uhr*(1+s*.35),true,{n:34,r:R*1.1,h:150});
    if(sog>0){klang('sog','magie_licht',{v:.8});b.globalAlpha=weich((sog-.75)/.25);b.fillStyle='#fff';b.fillRect(0,0,W,H);b.globalAlpha=1;ruck=Math.max(ruck,sog*4);}
    if(t>E){ruck=7;blende=1.2;blendeC='#fff';start(best>3?'geheim':'auftritt');}}
  function kugeln(x,y,r,[k,m,a]){for(const[f,c,al]of[[1.7,a,.55],[1.3,m,1],[.8,k,1]]){b.globalAlpha=al;b.fillStyle=c;const R=r*f;for(let j=-Math.floor(R);j<=R;j++){const w=Math.sqrt(R*R-j*j);b.fillRect(Math.round(x-w),Math.round(y+j),Math.round(w*2),1);}}b.globalAlpha=1;}

  /* 3. Zehn Helden: Der Ewige Spiegel. Auf dem Tempelplatz steht der leere Rahmen, zehn Splitter fallen vom Himmel und rasten ein.
     Die Risse geben ein Vorzeichen, dann tritt jeder Held einzeln heraus, die Besten zuletzt. */
  const RAND=8; // so weit ist das grobe Bild auf jeder Seite größer als der Bildschirm, damit beim Wackeln nie ein leerer Rand zu sehen ist
  const SPG={im:null,teile:null,wolken:null,gross:{x:0,w:125,h:209,ox:34,oy:39,ow:57,oh:148},klein:{x:125,w:84,h:141,ox:23,oy:26,ow:38,oh:100},maske:209,riss:247}; // Maße aus werkzeuge/bau14.py
  for(const[k,n]of[['im','spiegel'],['teile','splitter'],['wolken','wolken']])window.bild('fx/'+n+'.png').then(im=>SPG[k]=im).catch(()=>{});
  const MITTE=[[.22,.93],[.8,.86],[.12,.66],[.9,.6],[.5,.74],[.1,.38],[.88,.33],[.32,.2],[.66,.1],[.5,.45]]; // Mitte jedes Splitters, der letzte ist das Herzstück
  const RUHE=1.5,FALL=[.4,.68,.82,1.2,1.32,1.43,1.85,2.05,2.17,2.98],FLUG=.45,VOR=RUHE+FALL[9]+.4;
  let sk=0,wz=0,da=[],fokus=null,fokusT=0,unten=28,geladen=0,eilig=null; // unten = so viel Platz braucht der Knopf
  const gefaerbt=(im,c)=>{const f=im.fb||(im.fb={});if(f[c])return f[c];const e=document.createElement('canvas');e.width=im.width;e.height=im.height;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,e.width,e.height);return f[c]=e;};
  function aufstellen(){leute=L.map((x,k)=>({...x,k,auf:0,los:Math.random()}));reihe=leute.slice().sort((p,q)=>p.r-q.r||p.los-q.los);sk=0;eilig=null;}
  // Panorama 216 x 648, füllt jedes Hochformat samt Rand. stand = Boden, auf dem der Spiegel steht
  const pm=()=>{const im=HIMMEL.im;return im?Math.max((W+2*RAND)/im.width,(H+2*RAND)/im.height):1;},platz=()=>H+RAND-151*pm()+14,stand=()=>Math.round(Math.max(platz(),Math.min(H-44,285)));
  function panorama(q){const im=HIMMEL.im;q.fillStyle='#120c2c';q.fillRect(-RAND,-RAND,W+2*RAND,H+2*RAND);if(!im)return;const m=pm();q.imageSmoothingEnabled=false;q.drawImage(im,Math.round((W-im.width*m)/2),Math.round(H+RAND-im.height*m+stand()-platz()),Math.round(im.width*m),Math.round(im.height*m));}
  const decke=(q,c)=>{q.fillStyle=c;q.fillRect(-RAND,-RAND,W+2*RAND,H+2*RAND);};
  // Nachthimmel mit Mond und ziehenden Wolken. offen = Wolken reißen auf, still = alles hält an, biss = der Mond verschwindet
  function himmel(dt,offen=0,still=0,biss=0){panorama(b);wz+=dt*(1-still);
    for(let i=0;i<34;i++){const f=Math.sin(wz*(2+zf(i,83)*4)+i);if(f<.1)continue;b.globalAlpha=f*(1-biss*.5);px(b,zf(i,82)*W,zf(i,81)*H*.42,f>.8?2:1,i%4?'#ffffff':'#c8b4ff');}b.globalAlpha=1;
    const my=Math.max(40,stand()-231);schein(b,W/2,my,64,biss>0?'#5a4a90':'#b8a8ff',.7*(1-biss));if(biss>.9){schein(b,W/2,my,58,'#ffffff',.9);b.fillStyle='#06040e';for(let j=-37;j<=37;j++){const w=Math.round(Math.sqrt(37*37-j*j));b.fillRect(Math.round(W/2)-w,my+j,w*2,1);}oval(b,W/2,my,37,37,'#ffffff',2);}mond(b,W/2,my,1,biss);
    if(SPG.wolken)for(let i=0;i<(OPT.wenig?4:7);i++){const l=W+340,x=((zf(i,92)+i/7)*l+wz*(5+zf(i,93)*8))%l-170,y=H*(.03+.34*zf(i,95)),weg=offen*(x+85<W/2?-1:1)*W*1.1;b.globalAlpha=.92;b.drawImage(SPG.wolken,0,i%3*40,170,40,Math.round(x+weg),Math.round(y),170,40);}b.globalAlpha=1;}
  const rahmen=(q,F,x,y,z)=>SPG.im&&q.drawImage(SPG.im,F.x,0,F.w,F.h,x,y,F.w*z,F.h*z);
  function spiegel(dt){const F=SPG.gross,X=W/2,Y=stand(),x0=Math.round(X-F.w/2),y0=Y-F.h,gx=x0+F.ox,gy=y0+F.oy,sec=best>3,gold=best===3,v=t-VOR,o=weich(v/.45),VD=sec?1.7:1.1,C=sec?['#8a90b8','#ffffff']:gold?['#ff9a1c','#ffe27a']:['#7a28e0','#d08cff'];
    const teil=(q,i,x,y,im=SPG.teile)=>im&&q.drawImage(im,i*F.ow,0,F.ow,F.oh,Math.round(x),Math.round(y),F.ow,F.oh);
    himmel(dt,gold?weich(v/.7):0,sec&&v>0?1:0,sec?weich(v/.8):0);decke(b,`rgba(5,3,18,${.08+(sec?.6*o:0)})`);
    // Fünf Sterne: Durch die offenen Wolken fällt goldenes Licht auf den Spiegel
    if(gold&&v>0){b.globalCompositeOperation='lighter';for(let i=0;i<4;i++){b.globalAlpha=.13*o;b.fillStyle=i>1?'#ffe9a8':'#ff9c30';for(let y=-RAND;y<Y;y+=4){const w=Math.round((26-i*6)+(y+RAND)*(.2-i*.035));b.fillRect(Math.round(X-w),y,w*2,4);}}b.globalAlpha=1;b.globalCompositeOperation='source-over';}
    if(v>0)schein(b,X,gy+F.oh/2,(sec?70:110)*o,C[1],sec?.5:1.2);
    b.imageSmoothingEnabled=false;b.globalAlpha=.5;b.fillStyle='#05030f';for(let i=0;i<5;i++)b.fillRect(x0-6+i*2,Y-3+i,F.w+12-i*4,1);b.globalAlpha=1;
    for(let i=0;i<10;i++)if(da[i]!==undefined){teil(b,i,gx,gy);const f=1-(t-da[i])/.28;if(f>0&&SPG.teile){b.globalAlpha=f;teil(b,i,gx,gy,gefaerbt(SPG.teile,'#ffffff'));b.globalAlpha=1;}}
    if(v>0&&SPG.teile){const pu=.75+.25*Math.sin(uhr*22);b.globalAlpha=o;teil(b,10,gx,gy,gefaerbt(SPG.teile,C[1]));b.globalAlpha=.5*o*pu;for(const[p,q]of[[-1,0],[1,0],[0,-1],[0,1]])teil(b,10,gx+p,gy+q,gefaerbt(SPG.teile,C[0]));b.globalAlpha=1;schein(b,X,gy+F.oh/2,46*o*pu,C[1],.7);}
    rahmen(b,F,x0,y0,1);ziehen(true);
    for(let i=0;i<10;i++){if(da[i]!==undefined)continue;const T=RUHE+FALL[i],gr=i===9,u=(t-T+FLUG)/FLUG;if(u<0)continue;klang('ko'+i,'magie_licht',{v:gr?.6:.28});const sx=(i%2?1:-1)*W*(.3+.5*zf(i,94)),sy=-(gy+F.oh+40),[mx,my]=MITTE[i],ort=e=>[gx+sx*(1-e),gy+sy*(1-e**1.6)],cx=mx*F.ow,cy=my*F.oh;
      if(u<1){for(let j=gr?54:34;j>=0;j--){const e=u-j*.011;if(e<0)continue;const[x,y]=ort(e);g.globalAlpha=(1-j/(gr?55:35))*.9;px(g,x+cx+(zf(j,i)-.5)*7,y+cy+(zf(i,j)-.5)*7,Math.max(1,Math.round((gr?8:5)-j*.12)),j<8?'#ffffff':j<20?'#dfe4ff':ROH[1]);}g.globalAlpha=1;const[x,y]=ort(u);if(gr)schein(g,x+cx,y+cy,44,'#ffffff',1);teil(g,i,x,y);}
      else{da[i]=t;const x=gx+cx,y=gy+cy;ruck=Math.max(ruck,gr?13:4);blende=Math.max(blende,gr?.75:.1);blendeC='#e8ecff';ring(x,y,gr?W*.9:34,'#ffffff',{l:gr?.6:.35,w:gr?5:2});if(gr){ring(x,y,W*.55,ROH[1],{l:.75,w:4});ring(X,Y,W*.8,'#dfe4ff',{f:.26,l:.6,w:4});funke(X,Y,40,['#6a6478','#48424f','#8c8698'],170,{auf:90,g:330});}funke(x,y,gr?80:14,['#ffffff','#dfe4ff',ROH[1]],gr?230:95,{g:gr?90:140});
        if(gr){Klang.play('wucht',{v:1});Klang.play('tod_boss',{v:.7});}Klang.play(i%3?i%3>1?'krit':'karte':'schild',{v:gr?.8:.4});}}
    // Vorzeichen: Farbe und Klang verraten die höchste Seltenheit, aber nicht den Helden
    if(v>0&&!hall.vor){hall.vor=1;if(sec)Klang.duck(2);else{Klang.play(gold?'ulti_licht':'talent',{v:.75});ruck=Math.max(ruck,gold?6:3);ring(X,gy+F.oh/2,W*.8,C[1],{l:.7,w:4});funke(X,gy+F.oh/2,gold?60:30,[C[1],C[0],'#fff'],gold?170:110,{g:10});}}
    if(sec&&v>.95&&!hall.vs){hall.vs=1;Klang.play('wucht',{v:.9});ruck=5;ring(X,gy+F.oh/2,W*.7,'#ffffff',{l:.6,w:2});}
    if(!sec&&v>0){ruck=Math.max(ruck,v*(gold?6:3));if(Math.random()<dt*(gold?70:35))P.push({x:X+zu(-30,30),y:gy+zu(10,F.oh),vx:zu(-20,20),vy:zu(-60,-20),g:0,l:.7,t:0,c:C[Math.random()*2|0],s:Math.random()<.4?2:1});}
    if(v>VD){blende=.85;blendeC=C[1];Klang.play('schild',{v:.6});naechster();}}
  const ROT=['#c81e34','#ff6a5c','#6e0c22'];
  // Zehn kleine Steine über dem Knopf zeigen, wer schon da war
  function perlen(){const n=reihe.length;if(n<2||n>10)return;reihe.forEach((q,i)=>{const x=Math.round(W/2+(i-(n-1)/2)*11),y=Math.round(H-unten-7),C=q.auf?STUFE[q.r]:ROH,k=q.auf?Math.max(0,1-(uhr-q.auf)*3):0;g.setTransform(K,0,0,K,0,0);for(const[r,c]of[[5+Math.round(k*3),'#0a0814'],[4+Math.round(k*3),C[0]],[2,C[1]]]){g.fillStyle=c;for(let j=-r;j<=r;j++)g.fillRect(x-(r-Math.abs(j)),y+j,(r-Math.abs(j))*2+1,1);}});}

  /* 4. Die Auftritte: Der Spiegel zeigt die Welt der Fraktion, der Held tritt heraus auf seine Plattform. Secrets behalten ihre eigenen Szenen (geheim, auftritt) */
  const DAUER=r=>r>2?4:r>1?2:.8,FARBZEIT=r=>r>2?1.05:r>1?.55:.12;
  function naechster(){const q=eilig?eilig.shift():reihe[sk++];if(!q){eilig=null;P=[];ringe=[];blitze=[];return start('gruppe');}
    for(const k of Object.keys(hall))if(/^(land|ult|we|st|sf|neu|nf)\d/.test(k)||/^h_/.test(k))delete hall[k];if(solo[0]&&solo[0].r>3)Klang.music('beschwoerung');q.auf=uhr;solo=[q];geladen=0;P=[];start(q.r>3?'geheim':'held');}
  let innenC=null,silC=null;
  // Das Glas: die Welt der Fraktion, durch die Risse geteilt. Am Anfang schlägt silbernes Licht heraus
  function glas(f,x,y,u,c){const F=SPG.klein,o=ORTE[f],im=o.im;innenC=innenC||document.createElement('canvas');innenC.width=F.ow;innenC.height=F.oh;const q=innenC.getContext('2d');q.imageSmoothingEnabled=false;q.fillStyle=FARBE[f][1];q.fillRect(0,0,F.ow,F.oh);if(im)q.drawImage(im,Math.round((F.ow-im.width)/2),F.oh-6-o.fuss);
    q.globalAlpha=.25;q.fillStyle=FARBE[f][2];q.fillRect(0,0,F.ow,F.oh);q.globalAlpha=.3;q.fillStyle='#ffffff';const s=(uhr*30)%150;for(let j=0;j<F.oh;j++)q.fillRect(Math.round(s-j*.5),j,7,1);q.globalAlpha=Math.max(0,1-u/.3);q.fillRect(0,0,F.ow,F.oh);q.globalAlpha=1;
    if(SPG.im){q.drawImage(gefaerbt(SPG.im,c),SPG.riss,0,F.ow,F.oh,0,0,F.ow,F.oh);q.globalCompositeOperation='destination-in';q.drawImage(SPG.im,SPG.maske,0,F.ow,F.oh,0,0,F.ow,F.oh);q.globalCompositeOperation='source-over';}b.imageSmoothingEnabled=false;b.drawImage(innenC,x,y,F.ow*2,F.oh*2);}
  // Schattenriss des Helden in einer Farbe, mit leuchtendem Rand
  function schattenriss(id,x,y,c,kante,a){silC=silC||document.createElement('canvas');silC.width=260;silC.height=230;const q=silC.getContext('2d'),mal=f=>{q.globalCompositeOperation='source-in';q.fillStyle=f;q.fillRect(0,0,260,230);};q.imageSmoothingEnabled=false;putFig(q,id,'idle',(uhr*.5)%1,130,210,0,1,2/U);
    g.imageSmoothingEnabled=false;g.globalAlpha=a;mal(kante);for(const[p,r]of[[-1,0],[1,0],[0,-1],[0,1]])g.drawImage(silC,x-130+p,y-210+r);mal(c);g.drawImage(silC,x-130,y-210);g.globalAlpha=1;}
  const FEDER=['0011000','0111100','1111110','0111111','0001101'],BLATT=['01110','11111','01110'];
  const muster=(M,x,y,sp,c)=>{g.fillStyle=c;M.forEach((z,j)=>{for(let i=0;i<z.length;i++)if(z[i]==='1')g.fillRect(Math.round(x)+(sp?z.length-1-i:i),Math.round(y)+j,1,1);});};
  // Kurzer Stoß des Elements: Glut, Wassertropfen, Blätter, Nebel oder Lichtfedern. Die Wesen (Welle, Phönix, Fledermäuse ...) kommen nur ab 5 Sternen
  function stoss(f,X,B,u,vorn){if(u<0||u>.75)return;const C=FARBE[f],e=u/.75,auf2=Math.sin(Math.PI*Math.min(1,e)),n=OPT.wenig?7:16;
    if(f==='flut'){for(let i=0;i<n*2;i++){if((i%2>0)!==vorn)continue;const v=(zf(i,55)*2-1)*(50+zf(i,56)*70),x=X+v*e*1.3,y=B-Math.sin(Math.PI*Math.min(1,e*1.05))*(40+zf(i,57)*110)+(vorn?6:-4),s=e<.7?i%3?2:3:1;px(g,x,y,s,i%3?C[2]:C[3]);if(s>1)px(g,x,y-s,1,'#ffffff');}}
    else if(f==='grab'){if(SPG.wolken){const im=gefaerbt(SPG.wolken,vorn?C[2]:C[1]);g.globalAlpha=(vorn?.4:.6)*(1-e);for(let i=0;i<4;i++)if((i%2>0)===vorn)g.drawImage(im,0,i%3*40,170,40,Math.round(X-85+(i%2?1:-1)*(10+e*80)),Math.round(B-24+i*7-e*16),170,40);g.globalAlpha=1;}}
    else if(f==='glut'){for(let i=0;i<n*2;i++){if((i%2>0)!==vorn)continue;const h=zf(i,51)*150*hoch(e),x=X+(zf(i,52)*2-1)*(40+e*50)+Math.sin(u*14+i)*3,s=e<.4?3:e<.7?2:1;px(g,x,B-h,s,i%3?C[2]:C[3]);px(g,x,B-h+s+1,1,C[1]);}}
    else for(let i=0;i<n;i++){if((i%2>0)!==vorn)continue;const a=i*2.4+u*5,r=24+hoch(e)*78,x=X+Math.cos(a)*r;g.globalAlpha=e>.7?(1-e)/.3:1;if(f==='wurzel')muster(BLATT,x,B-20-zf(i,53)*130+Math.sin(a)*14,i%2,i%3?C[2]:C[3]);else muster(FEDER,x,B-170+zf(i,54)*70+e*90,i%2,i%3?'#ffffff':C[3]);}g.globalAlpha=1;}
  const boden=()=>{const y=Math.round(Math.min(Math.max(H*.735,H*.62+44),H-unten-88));return[Math.round(Math.min(H*.62,y-26)),y];}; // Standhöhe des Helden, Oberkante des Namensbands
  function zeilen(s,p,w){g.font=`${Math.round(p*K)}px "Evermyth",monospace`;const z=[''];for(const x of s.split(' ')){const n=(z[z.length-1]+' '+x).trim();if(g.measureText(n).width>w*K&&z[z.length-1])z.push(x);else z[z.length-1]=n;}return z;}
  function held(dt){const q=solo[0],d=HERO[q.id],r=q.r,leg=r>2,C=FARBE[d.f],R=STUFE[r],X=W/2,[B,ty]=boden(),A=FARBZEIT(r),F=SPG.klein,x0=X-F.w,y0=B+8-F.h*2;
    need([q.id]);if(!SHEET[bildId(q.id)]?.im&&(geladen+=dt)<4)t=0; // Figur noch nicht geladen: Der Spiegel leuchtet weiter, bis sie da ist
    const u=t-A,uu=(u-.35)/.95,ult=r>1&&uu>0&&uu<1;
    himmel(dt);decke(b,'rgba(6,4,18,.5)');schein(b,X,B-110,(leg?130:100),leg?'#ffd76a':R[1],leg?1.2:.8);glas(d.f,Math.round(x0+F.ox*2),y0+F.oy*2,t,R[1]);rahmen(b,F,Math.round(x0),y0,2);decke(b,'rgba(6,4,18,.16)');
    podest(b,d.f,X,B,2);podestKreis(b,d.f,X,B,2,uhr,C,weich(t/.25));if(r>1&&u>0)element(b,d.f,X,B,uhr,false,{n:30,r:W*.44,h:190,tempo:1.1});
    if(leg&&u>0&&Math.random()<dt*50)P.push({x:zu(0,W),y:-3,vx:zu(-6,6),vy:zu(40,80),g:20,l:3.5,t:0,c:Math.random()<.5?'#ffce4a':'#fff3b0',s:Math.random()<.5?2:1});
    ziehen(true);
    if(t>0&&!hall.h_an){hall.h_an=1;ring(X,B-90,W*.6,'#ffffff',{l:.35,w:3});if(r<2)Klang.play('karte',{v:.8});else if(leg)Klang.play('ulti_'+d.f,{v:.6});else Klang.play('schild',{v:.6});}
    if(u>=0&&!hall.h_da){hall.h_da=1;ruck=Math.max(ruck,leg?12:r>1?7:4);if(r>1){blende=leg?.8:.4;blendeC=leg?'#fff3b0':R[1];}ring(X,B,W*.6,C[2],{f:.26,l:.5,w:3});if(r>1)ring(X,B-54,W*.8,R[1],{l:.6,w:3});funke(X,B-(r>1?54:10),leg?90:r>1?46:18,[C[2],C[3],'#fff'],leg?210:r>1?150:110,{auf:50,g:150});Klang.play(leg?'legendaer':r>1?'episch':'magie_'+d.f,{v:r>1?1:.8});if(r>1)Klang.play('wucht',{v:.8});}
    if(ult&&uu>.35&&!hall.h_ul){hall.h_ul=1;Klang.play('ulti_'+d.f,{v:.3});ruck=Math.max(ruck,3);funke(X,B-54,30,[C[2],C[3]],130,{g:20});}
    g.setTransform(K,0,0,K,0,0);if(leg)wesen(g,d.f,X,B-6,t-.12,false,2,W/2);if(r>1)bodenFx(g,d.f,X,B,u-.05,false);stoss(d.f,X,B,u,false);
    // Heraustreten: einfache Helden in drei schnellen Schritten, ab 4 Sternen erst als Schattenriss
    if(u<0&&r>1){const e=weich(t/(A*.7));if(t>.05)schattenriss(q.id,X,Math.round(B-(1-e)*18),'#0a0716',C[2],Math.min(1,t/.2));}
    else if(t>0){const st=r<2?Math.min(2,Math.floor(t/.045)):2,z=Math.round((1.4+st*.3)*K)/K,y=B-(2-st)*9,an2=ult?'ult':'idle',fr=ult?uu:(uhr*.5)%1,w=u<0?1:1-u/.22;if(st>1)putSchatten(g,q.id,'idle',0,X,B,0,z/U);putFig(g,q.id,an2,fr,X,y,0,0,z/U);if(w>0){g.globalAlpha=w;putFig(g,q.id,an2,fr,X,y,0,1,z/U);g.globalAlpha=1;}}
    g.setTransform(K,0,0,K,0,0);if(r>1)bodenFx(g,d.f,X,B,u-.05,true);if(leg)wesen(g,d.f,X,B-6,t-.12,true,2,W/2);stoss(d.f,X,B,u,true);if(r>1&&u>0)element(g,d.f,X,B,uhr,true,{n:30,r:W*.44,h:190,tempo:1.1});
    if(leg&&!OPT.wenig&&u>=0&&u<.07){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W*K,H*K);g.globalCompositeOperation='source-over';g.setTransform(K,0,0,K,0,0);}
    tafel(q,u-(r>1?.18:0),ty);perlen();if(t>DAUER(r))naechster();}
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
    if(!hall.gr){hall.gr=1;blende=.7;blendeC='#fff';Klang.play(best>=3?'sieg':'quest',{v:.8});}
    himmel(dt);decke(b,'rgba(6,4,20,.74)');b.save();b.beginPath();b.rect(-RAND,-RAND,W+2*RAND,M+RAND);b.clip();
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
  let GB={},GI={},scherben=[];
  const ladeGeheim=id=>GI[id]||(GI[id]={},Promise.all([window.bild('fx/sec_'+id+'.webp'),window.bild('fx/nah_'+id+'.png')]).then(([k,n])=>Object.assign(GI[id],{k,n})),GI[id]);
  // Kulisse einmal auf das grobe Raster bringen; oben und unten bleibt etwas Rand für die Kamerafahrt
  function kulisse(id){const I=ladeGeheim(id);if(!I.k)return null;if(GB[id])return GB[id];const c=document.createElement('canvas'),z=Math.max((W+4)/I.k.width,(H+36)/I.k.height);c.width=W;c.height=H+36;const q=c.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(I.k,(W-I.k.width*z)/2,(c.height-I.k.height*z)/2,I.k.width*z,I.k.height*z);return GB[id]=c;}
  const dunkel=(im,c)=>{const k='d'+c;if(im[k])return im[k];const e=document.createElement('canvas');e.width=im.width;e.height=im.height;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,e.width,e.height);return im[k]=e;};
  function kulisseMalen(id,fahrt){const k=kulisse(id);b.fillStyle=GF[id][0];b.fillRect(0,0,W,H);if(k)b.drawImage(k,0,-Math.round(36*(1-fahrt)));
    for(let i=0;i<(OPT.wenig?12:44);i++){const u=(i*.618+uhr*(.06+i%5*.025))%1,x=(i*53.3+Math.sin(uhr*.8+i)*9+W)%W;px(b,x,H*(1.02-u),i%4?1:2,i%3?GF[id][2]:GF[id][3]);}}
  // Die Dunkelheit springt wie schwarzes Glas: Ein gemaltes Netz aus Rissen bricht in fünf harten Stößen von der Mitte nach außen, dahinter flackert Licht
  const RISS=[0,.16,.34,.54,.74],RADIUS=[34,74,122,182,480];
  function rissMalen(q,C){const X=W/2,Y=H*.52;let k=0;for(let i=0;i<5;i++)if(q>=RISS[i])k=i;const frisch=(q-RISS[k])<.05,hell=stufenBild('riss',['#ffffff','#ffffff','#ffffff']),farbig=stufenBild('riss',Math.floor(uhr*11)%3?[C[1],C[2],'#ffffff']:[C[2],C[3],'#ffffff']);if(!hell)return;
    const x=Math.round(X-109),y=Math.round(Y-225);b.save();b.beginPath();b.arc(X,Y,RADIUS[k],0,7);b.clip();b.imageSmoothingEnabled=false;
    // Lichtsaum hinter den Rissen, wächst mit jedem Stoß
    b.globalAlpha=.22+.08*k;const saum=stufenBild('riss',[C[1],C[1],C[2]]);for(const[dx,dy]of k>1?[[-2,0],[2,0],[0,-2],[0,2],[-1,1],[1,-1]]:[[-1,0],[1,0],[0,1]])b.drawImage(saum,x+dx,y+dy);b.globalAlpha=1;b.drawImage(frisch?hell:farbig,x,y);b.restore();return k;}
  function zerspringen(){scherben=[];const Z=22,X=W/2,Y=H*.52;for(let y=0;y<H;y+=Z)for(let x=0;x<W;x+=Z)for(const o of[0,1]){const c=document.createElement('canvas');c.width=c.height=Z;const q=c.getContext('2d');for(let j=0;j<Z;j++){const w=o?j+1:Z-j-1;if(w>0)q.drawImage(low,RAND+x+(o?0:j+1),RAND+y+j,w,1,o?0:j+1,j,w,1);}const a=Math.atan2(y+Z/2-Y,x+Z/2-X),d=Math.hypot(x-X,y-Y),v=zu(70,210)*(1.3-Math.min(1,d/H));scherben.push({c,x,y,vx:Math.cos(a)*v+zu(-16,16),vy:Math.sin(a)*v-zu(10,70),w:d/H*.22});}}
  function geheim(dt){const x=solo[si],id=GF[x.id]?x.id:'nyxaria',d=HERO[x.id],C=GF[id],X=W/2,Y=H*.52,Z=GS;need([x.id]);
    if(t<Z.riss){b.fillStyle='#040406';b.fillRect(0,0,W,H);const u=t/Z.stille;
      // Sterne fallen langsam in die Mitte
      for(let i=0;i<60;i++){const q=(i*.618+t*.16)%1,a=(i%5)*1.2566+Math.sin(i*7.3)*.2+q*2.2,r=(1-q)**1.3*H*.62;b.globalAlpha=Math.min(1,q*2)*.8;px(b,X+Math.cos(a)*r,Y+Math.sin(a)*r,q>.8?2:1,i%3?C[1]:C[2]);}b.globalAlpha=1;
      for(const[k,s]of[[0,.25],[1,.55],[2,.95],[3,1.25]])if(t>s&&!hall['hz'+k]){hall['hz'+k]=1;Klang.play('wucht',{v:k%2?.75:.5});ring(X,Y,k%2?70:46,C[2],{l:.6,w:k%2?3:2});ruck=Math.max(ruck,k%2?3:1.5);}
      const h=Math.max(0,1-Math.min(...[.25,.55,.95,1.25].map(s=>t>=s?t-s:9))*3);kugeln(X,Y,3+h*7+Math.max(0,t-Z.stille)*7,['#fff',C[2],C[1]]);
      if(t>Z.stille){const q=(t-Z.stille)/(Z.riss-Z.stille);const k=rissMalen(q,C)||0;ruck=Math.max(ruck,1+q*3);if(!hall['rk'+k]){hall['rk'+k]=1;Klang.play(k%2?'schild':'krit',{v:.6+k*.1});ruck=5+k*2.5;blende=.25+k*.07;blendeC=k%2?C[2]:'#ffffff';funke(X,Y,16+k*9,[C[2],C[3],'#fff'],120+k*40,{g:0});ring(X,Y,RADIUS[Math.min(k,3)]*1.1,C[2],{l:.4,w:3});if(k)for(let i=0;i<k;i++)blitz(X,0,zu(.06,.94)*W,H*zu(.6,.95),C[2]);}}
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
    // Zum Schluss wird alles hell, dann steht der Kristall da
    if(t>Z.licht){const u=weich((t-Z.licht)/(Z.ende-Z.licht));g.globalAlpha=u;g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalAlpha=1;ruck=Math.max(ruck,u*6);}
    if(t>Z.ende)start('auftritt');}

  /* Der Auftritt: Der Kristall zerspringt, der Held steht da, sein Wesen erscheint, er zeigt seine Ulti */
  function auftritt(dt){const x=solo[si],d=HERO[x.id],C=x.r>3?GF[x.id]||GF.nyxaria:FARBE[d.f],leg=x.r>=3,sec=x.r>3&&GF[x.id]&&kulisse(x.id),X=W/2,B=H*.62,z=2/U;
    const cy=B-54,f0=x.r>3?tor:d.f;if(sec)kulisseMalen(x.id,1);else{const o=ORTE[f0],im=o.im;b.imageSmoothingEnabled=false;b.fillStyle='#07070f';b.fillRect(0,0,W,H);
      // Der Schrein der Fraktion im selben Raster wie die große Figur, davor ein ruhiger Schein
      if(im)b.drawImage(im,Math.round(X-im.width),Math.round(B-o.fuss*2),im.width*2,im.height*2);b.fillStyle='rgba(6,4,18,.42)';b.fillRect(0,0,W,H);
      schein(b,X,cy,92*weich((t-.3)/.4),leg?'#ffd76a':C[2],1.2);}
    const R=W*.42;podest(b,x.r>3?'sec':d.f,X,B,2);podestKreis(b,x.r>3?'sec':d.f,X,B,2,uhr,C,weich((t+.1)/.45));if(t>.38)element(b,d.f,X,B,uhr,false,{n:30,r:R*1.05,h:190,tempo:1.1});
    if(sec&&!OPT.wenig&&t>.4&&Math.random()<dt*1.6){const v=Math.random()<.5?1:-1;blitz(X+v*W*zu(.36,.5),0,X+v*W*zu(.38,.5),B+zu(-10,20),GF[x.id][2]);};
    if(leg&&Math.random()<dt*50)P.push({x:zu(0,W),y:-3,vx:zu(-6,6),vy:zu(40,80),g:20,l:3.5,t:0,c:Math.random()<.5?'#ffce4a':'#fff3b0',s:Math.random()<.5?2:1});
    ziehen();
    // Figur
    const land=.62,KC=STUFE[x.r],wer=x.r>3?x.id:d.f,uw=t-land-.2;need([x.id]);
    if(t>=land&&!hall['land'+si]){klang('land'+si,'wucht',{v:.9});ruck=leg?9:6;ring(X,B,W*.7,C[3],{f:.26,l:.5,w:4});ring(X,B,W*.5,C[2],{f:.26,l:.75,w:3});ring(X,cy,W*.8,C[2],{l:.6,w:2});funke(X,B,46,[C[2],C[3],'#fff'],150,{auf:50,g:170});funke(X,B,leg?34:14,['#6a6478','#48424f','#8c8698'],leg?190:120,{auf:90,g:330,l:1.4});}
    const uu=(t-1.2)/.95,ult=uu>0&&uu<1;if(uu>.4&&!hall['ult'+si]){klang('ult'+si,'ulti_'+d.f,{v:.35});ruck=Math.max(ruck,3);funke(X,cy,34,[C[2],C[3]],130,{g:20});ring(X,cy,W*.6,C[3],{l:.5,w:3});}
    g.setTransform(K,0,0,K,0,0);if(leg){wesen(g,wer,X,B-6,uw,false,2,W/2);if(uw>0&&!hall['we'+si]){hall['we'+si]=1;Klang.play('ulti_'+d.f,{v:.5});}}
    g.setTransform(K,0,0,K,0,0);if(x.r>1)bodenFx(g,d.f,X,B,t-1.3,false);
    putSchatten(g,x.id,'idle',0,X,B,0,z);const an2=ult?'ult':'idle',fr=ult?uu:(uhr*.5)%1,weiss=t<land?0:1-weich((t-land-.1)/.35);if(t>=land)putFig(g,x.id,an2,fr,X,B,0,0,z);
    // Der Kristall auf der Plattform bekommt Risse, zerspringt und gibt den Helden frei
    if(weiss>0){g.globalAlpha=weiss;putFig(g,x.id,an2,fr,X,B,0,1,z);g.globalAlpha=1;}
    g.setTransform(K,0,0,K,0,0);if(t<land){const n=t>land*.4?1:0;kristall(g,X+(n?(Math.floor(uhr*34)%2?1:-1)*(t>land*.75?2:1):0),B+4,2,n,KC,1);}else if(t<land+.26)kristall(g,X,B+4,2,2,KC);
    if(x.r>1)bodenFx(g,d.f,X,B,t-1.3,true);if(leg)wesen(g,wer,X,B-6,uw,true,2,W/2);if(t>land)element(g,d.f,X,B,uhr,true,{n:30,r:R*1.05,h:190,tempo:1.1});
    // Einschlag wie im Manga: für einen Wimpernschlag kehren sich alle Farben um
    if(leg&&!OPT.wenig&&t>=land&&t<land+.07){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W*K,H*K);g.globalCompositeOperation='source-over';g.setTransform(K,0,0,K,0,0);}
    if(t<land&&t>land*.4)for(let i=0;i<2;i++)P.push({x:X+zu(-30,30),y:B-zu(10,170),vx:zu(-90,90),vy:zu(-60,30),g:160,l:.5,t:0,c:i%2?'#fff':KC[1],s:2});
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
    blitze=blitze.filter(q=>(q.t+=dt)<q.l);g.imageSmoothingEnabled=false;for(const q of blitze)blitzMalen(q);
    g.setTransform(K,0,0,K,0,0);if(blende>.02){g.globalAlpha=Math.min(1,blende)*(OPT.wenig?.3:1);g.fillStyle=blendeC;g.fillRect(0,0,W,H);g.globalAlpha=1;}blende=Math.max(0,blende-dt*(blende>.6?2.4:3));ruck=Math.max(0,ruck-dt*14);}

  let start=p=>{ph=p;t=0;cam={z:1,x:W/2,y:H/2};if(p==='geheim'){for(const k of['hz0','hz1','hz2','hz3','rk0','rk1','rk2','rk3','rk4','zs','na','fa'])delete hall[k];P=[];ringe=[];blitze=[];scherben=[];blende=0;ruck=0;Klang.duck(3.4);}if(p==='auftritt'){P=[];ringe=[];blitze=[];blende=1.25;blendeC='#fff';const x=solo[si];Klang.play(x.r>=3?'legendaer':x.r===2?'episch':'enthuellt');}
    if(p==='gruppe'){fokus=null;stapelL=null;reihe.forEach(q=>q.auf=q.auf||uhr);const s=box.querySelector('#rskip');s.hidden=false;s.textContent='Weiter';knopf();}};
  const knopf=()=>{unten=Math.ceil((cv.getBoundingClientRect().bottom-box.querySelector('#rskip').getBoundingClientRect().top)*DP/K)+1;};
  const weiter=()=>L.length>1?naechster():ende();
  function ende(){if(!an)return;an=false;lt=null;glut={};leute=[];box.hidden=true;P=[];sc=wi=null;const f=fertig;fertig=null;f&&f();}
  function bild(T){if(!an)return;requestAnimationFrame(bild);if(!tk(T))return;const dt=Math.min(.05,last?(T-last)/1000:0);last=T;t+=dt;uhr+=dt;
    if(ph==='oeffnen'){oeffnen(dt);if(an&&ph==='oeffnen')ziehen();}else if(ph==='spiegel')spiegel(dt);else if(ph==='held')held(dt);else if(ph==='gruppe')gruppe(dt);else if(ph==='geheim')geheim(dt);else if(ph==='auftritt')auftritt(dt);if(an&&g)vorne(dt);}
  function tipp(e){if(!an)return;if(ph==='oeffnen'&&t>.25)start(best>3?'geheim':'auftritt');else if(ph==='geheim'){if(t>1)start('auftritt');}
    // Tippen: erst alle Splitter an ihren Platz, dann vom Vorzeichen zum ersten Helden, danach immer zum nächsten
    else if(ph==='spiegel'){if(t>.3&&t<VOR-.05){for(let i=0;i<10;i++)da[i]=da[i]??t;t=VOR;blende=.5;blendeC='#e8ecff';ruck=9;Klang.play('wucht');}else if(t>VOR+.3)naechster();}
    else if(ph==='held'){if(t>.12)naechster();}
    else if(ph==='gruppe'){if(fokus){if(uhr-fokusT>.2)fokus=null;return;}if(t<.6)return;const c=cv.getBoundingClientRect(),x=((e?.clientX??-1)-c.left)*DP/K,y=((e?.clientY??-1)-c.top)*DP/K,k=karten().find(k=>x>=k.x&&x<=k.x+k.w&&y>=k.y&&y<=k.y+k.h);if(k){fokus=k.q;fokusT=uhr;Klang.play('karte');}else if(!e||!e.clientX)ende();}else if(ph==='auftritt'){if(L.length<2&&t<1.9){if(t>.45){t=1.95;for(let i=0;i<5;i++)hall['st'+si+i]=1;}}else if(L.length<2||t>.45)weiter();}}
  // Überspringen führt zum Ergebnis. Neue 5-Sterne-Helden und Secrets bekommen vorher trotzdem ihren Auftritt (eilig = wer davon noch fehlt)
  function zumBild(){if(ph==='gruppe'){if(fokus){fokus=null;return;}return ende();}if(!eilig){eilig=reihe.filter(q=>!q.auf&&(q.r>3||q.r===3&&q.neu));reihe.forEach(q=>{if(!eilig.includes(q))q.auf=q.auf||uhr;});}ringe=[];blitze=[];naechster();}
  // L = gezogene Helden {id,r,neu}
  function play(l,f,wo){L=l;fertig=f;tor=wo||HERO[l[0].id].f;best=Math.max(...l.map(x=>x.r));solo=l;si=0;leute=[];reihe=[];ruf=null;stufe=0;hall={};eilig=null;da=[];wz=zu(0,60);stapelL=null;P=[];ringe=[];blitze=[];blende=0;ruck=0;last=0;uhr=0;an=true;
    box=document.querySelector('#ritual');cv=document.querySelector('#rc');box.hidden=false;mass();box.onclick=tipp;const s=box.querySelector('#rskip');s.hidden=l.length<2;s.textContent='Überspringen';fokus=null;s.onclick=e=>{e.stopPropagation();zumBild();};
    need(l.map(x=>x.id));l.forEach(x=>x.r>3&&GF[x.id]&&ladeGeheim(x.id));if(l.length>1){knopf();aufstellen();l.forEach(x=>kopfB(x.id));}if(calm){if(l.length>1){zumBild();t=9;}else{start('auftritt');t=1.95;}blende=0;}else{const v=l.length>1;Klang.play('ritual',{v:v?.45:1});Klang.duck(1);start(v?'spiegel':'oeffnen');}requestAnimationFrame(bild);}
  return{play,tipp,get an(){return an;},get ph(){return ph;},set ph(v){start(v);},get t(){return t;}};
})();
