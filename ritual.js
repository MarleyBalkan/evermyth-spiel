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

  function mass(){const r=box.getBoundingClientRect();DP=Math.min(3,devicePixelRatio||1);K=Math.max(1,Math.round(r.width*DP/200));W=Math.ceil(r.width*DP/K);H=Math.ceil(r.height*DP/K);cv.width=W*K;cv.height=H*K;cv.style.width=W*K/DP+'px';cv.style.height=H*K/DP+'px';g=cv.getContext('2d');low=document.createElement('canvas');low.width=W;low.height=H;b=low.getContext('2d');sc=schauplatz();GB={};lt=null;}
  // Der Schauplatz: der Schrein der Fraktion, das Podest steht auf 62 % der Höhe. os = Maßstab, oy = Oberkante
  let os=1,oy=0;
  function schauplatz(){const o=ORTE[tor],im=o.im,B=Math.round(H*.62);if(!im){os=1;oy=B-o.fuss;return drawScene(9,W,H);}os=Math.max(1,W/im.width,B/o.fuss,(H-B)/(im.height-o.fuss));oy=Math.round(B-o.fuss*os);const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(im,Math.round((W-im.width*os)/2),oy,Math.round(im.width*os),Math.round(im.height*os));return c;}
  const auf=()=>{const B=Math.round(H*.62);return[W/2,B-46,B];}; // Mitte der Lichtkugel, Boden
  // Kamera: der Punkt (x,y) steht in der Bildmitte, ohne über den Rand zu schauen
  const kam=()=>{const z=cam.z,hx=W/2/z,hy=H/2/z,x=Math.max(hx,Math.min(W-hx,cam.x)),y=Math.max(hy,Math.min(H-hy,cam.y));g.setTransform(K*z,0,0,K*z,Math.round((W/2-x*z)*K),Math.round((H/2-y*z)*K));};

  /* 1. Die Beschwörung: Die Kamera steht still, der Runenkreis zündet Ring für Ring, das Element der Fraktion strömt zusammen,
     eine Lichtkugel wächst. Mit jeder Stufe schlägt sie in die nächste Farbe um, reißt auf und gibt die Helden frei. */
  function oeffnen(dt){const[X,Y,B]=auf(),viele=L.length>1,E=ENDE[Math.max(1,best)],F=FARBE[tor],ef=!FACTION[tor]?PODF[Math.floor(uhr*1.4)%5]:tor;let s=0;for(let i=1;i<=Math.max(1,best);i++)if(t>(i===1?ZUEND:AUF[i]))s=i;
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
    // Bei mehreren Helden schwebt für jeden ein Licht im Bogen über dem Kristall und stürzt am Ende hinein
    if(viele)for(let i=0;i<L.length;i++){const u=weich((t-.5-i*.06)/.5),a=Math.PI*(1.06+.88*(L.length>1?i/(L.length-1):.5)),r=(W*.36)*u*(1-weich(sog*1.5)),x=X+Math.cos(a)*r,y=Y+6+Math.sin(a)*r*1.05+Math.round(Math.sin(uhr*2+i));if(u>0)kugeln(x,y,2.4,['#fff',C[1],C[0]]);}
    if(ud>=0)wesen(b,wer,X,B-4,ud,true,1,84);strom(true);element(b,ef,X,B,uhr*(1+s*.35),true,{n:34,r:R*1.1,h:150});
    if(sog>0){klang('sog','magie_licht',{v:.8});b.globalAlpha=weich((sog-.75)/.25);b.fillStyle='#fff';b.fillRect(0,0,W,H);b.globalAlpha=1;ruck=Math.max(ruck,sog*4);}
    if(t>E){ruck=7;blende=1.2;blendeC='#fff';start(viele?'einschlag':best>3?'geheim':'auftritt');}}
  function kugeln(x,y,r,[k,m,a]){for(const[f,c,al]of[[1.7,a,.55],[1.3,m,1],[.8,k,1]]){b.globalAlpha=al;b.fillStyle=c;const R=r*f;for(let j=-Math.floor(R);j<=R;j++){const w=Math.sqrt(R*R-j*j);b.fillRect(Math.round(x-w),Math.round(y+j),Math.round(w*2),1);}}b.globalAlpha=1;}

  /* 3. Mehrere Helden, erster Teil: der Himmel. Schwarze Balken schließen sich, zehn Sternschnuppen ziehen über den Nachthimmel, die Kamera
     fällt mit ihnen durch die Wolken bis zum Tempelplatz. Dort schlagen sie ein, die verhüllten Kristalle erwachen von einfach bis selten und steigen dann auf. */
  function aufstellen(){const n=L.length,z=Math.max(1,Math.round((n>4?.5:.84)*K))/K,a0=Math.random()*6.283;
    leute=L.map((x,k)=>({...x,k,z,da:0,auf:0,wach:0,los:Math.random()}));
    const O=leute.map((_,i)=>{const a=n>3?Math.PI/2+(i+.5)*6.283/n:Math.PI/2+(i-(n-1)/2)*.9;return[Math.round(W/2+Math.cos(a)*W*.36),Math.round(platzY()+8+Math.sin(a)*42)];});
    misch(O);misch(leute);leute.forEach((q,i)=>{[q.X,q.Y]=O[i];q.platz=i;}); // Plätze mischen: Wer wo steht, verrät nichts
    reihe=leute.slice().sort((p,q)=>p.r-q.r||p.los-q.los);flug=leute.slice().sort((p,q)=>q.los-p.los);
    // Reihenfolge der großen Bilder: einfache Helden zu zweit oder dritt, ab 4 Sternen jeder allein, die Besten zuletzt
    schritte=[];sk=0;zs=0;const e=reihe.filter(q=>q.r<2);while(e.length)schritte.push(e.splice(0,e.length===4||e.length===2?2:e.length===1?1:3));for(const q of reihe)if(q.r>1)schritte.push([q]);}
  const misch=O=>{for(let i=O.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[O[i],O[j]]=[O[j],O[i]];}};
  let flug=[],schritte=[],sk=0,zs=0,fokus=null,fokusT=0;
  const START=.55,KOMET=.13,FLUG=1.55,balken=(u,d=.065)=>{if(u<=0)return;g.setTransform(K,0,0,K,0,0);g.fillStyle='#000';const h=Math.round(H*d*weich(u));g.fillRect(0,0,W,h);g.fillRect(0,H-h,W,h);};
  // Panorama: 216 breit, 648 hoch. weg = wie weit die Kamera noch über dem Platz steht
  function panorama(q,weg){const im=HIMMEL.im;if(!im){q.fillStyle='#120c2c';q.fillRect(0,0,W,H);return;}const m=Math.max(W/im.width,(H+60)/im.height);q.imageSmoothingEnabled=false;q.drawImage(im,Math.round((W-im.width*m)/2),Math.round(H-im.height*m+weg),Math.round(im.width*m),Math.round(im.height*m));}
  const platzY=()=>{const im=HIMMEL.im;return im?H-151*Math.max(W/im.width,(H+60)/im.height):H*.66;}; // Mitte des goldenen Rings
  const hoeheP=()=>{const im=HIMMEL.im;return im?im.height*Math.max(W/im.width,(H+60)/im.height)-H:0;};
  function einschlag(dt){const T1=START+(flug.length-1)*KOMET+FLUG,T2=T1+.8,gold=best>2;let zeit=T2;
    for(const q of reihe){zeit+=q.r>2?.8:q.r===2?.3:.08;q.tw=zeit;}
    const T3=zeit+.75,T4=T3+.85,weg=hoeheP()*(1-weich((t-.75)/(T1-1.1))),heb=Math.max(0,(t-T3)/(T4-T3));
    panorama(b,weg);
    // Sterne funkeln, solange der Himmel zu sehen ist
    if(weg>4)for(let i=0;i<46;i++){const y=zf(i,81)*H*1.1+weg-hoeheP()*1;if(y<0||y>H)continue;const f=Math.sin(uhr*(2+zf(i,83)*4)+i);if(f<.1)continue;b.globalAlpha=f;px(b,zf(i,82)*W,y,f>.8?2:1,i%4?'#ffffff':'#c8b4ff');}b.globalAlpha=1;
    // Vor dem Erwachen wird es dunkel, bei einem Legendären glüht danach der ganze Himmel
    const still=weich((t-T1)/.5)*(1-.45*weich((t-T2)/.4)),lw=gold&&reihe.find(q=>q.r>2&&q.wach);b.fillStyle=`rgba(5,3,18,${.12+.5*still})`;b.fillRect(0,0,W,H);
    if(lw){b.globalAlpha=.85*weich((uhr-lw.wach)/.3);b.globalCompositeOperation='overlay';b.fillStyle=best>3?'#ffffff':'#ffb428';b.fillRect(0,0,W,H);b.globalCompositeOperation='lighter';b.globalAlpha*=.24;b.fillStyle=best>3?'#a8a0c8':'#ff9c30';b.fillRect(0,0,W,H*.8);b.globalCompositeOperation='source-over';b.globalAlpha=1;}
    for(const q of leute)if(q.da){const C=q.wach?STUFE[q.r]:ROH;schein(b,q.X,q.Y+weg-22*q.z,(q.wach?q.r>2?60:q.r>1?44:30:24)*q.z*1.5+heb*20,C[1],1);}
    ziehen();g.setTransform(K,0,0,K,0,0);
    for(const q of leute.slice().sort((x,y)=>x.Y-y.Y)){if(!q.da)continue;const C=q.wach?STUFE[q.r]:ROH,h=heb?(heb*1.15-(q.platz%5)*.03):0,y=q.Y-(h>0?h*h*H*1.05:0),wk=h>0&&h<.25||t>T1&&t<T2?(Math.floor(uhr*30)%2?1:-1)*q.z:0;
      oval(g,q.X,q.Y,20*q.z,6*q.z,C[1],1,0,1,3);kristall(g,q.X+wk,y,q.z,h>0?1:0,C,q.wach?weich((uhr-q.wach)/.3):.35);
      if(h>.1&&Math.random()<dt*60)P.push({x:q.X+zu(-6,6),y,vx:zu(-8,8),vy:zu(20,70),g:0,l:.6,t:0,c:Math.random()<.5?'#fff':C[1],s:2});}
    // Sternschnuppen: großer Kopf, langer gestufter Schweif
    flug.forEach((q,i)=>{const u=(t-START-i*KOMET)/FLUG;if(u<0||q.da)return;klang('ko'+i,'magie_licht',{v:.35});const se=i%2?1:-1,sx=W/2+se*W*(.75+zf(i,91)*.2),sy=H*(.02+zf(i,92)*.3)-hoeheP(),P2=v=>{const e=v**1.7;return[sx+(q.X-sx)*v,sy+(q.Y-14-sy)*e+weg];};
      if(u<1){for(let j=60;j>=0;j--){const v=u-j*.0055;if(v<0)continue;const[x,y]=P2(v);g.globalAlpha=(1-j/61)**1.1;px(g,x+(j>5?(zf(j,i)-.5)*4:0),y+(j>5?(zf(i,j)-.5)*4:0),Math.max(1,Math.round((j<3?7:6-j*.1)*(.7+.5*u))),j<6?'#ffffff':j<18?'#e4dcff':j<36?ROH[1]:'#5a4ab0');}g.globalAlpha=1;}
      else{q.da=uhr;ruck=Math.max(ruck,7);blende=Math.max(blende,.22);blendeC='#d8d0ff';ring(q.X,q.Y,62,'#fff',{f:.3,l:.45,w:3});ring(q.X,q.Y,40,ROH[1],{f:.3,l:.6,w:4});funke(q.X,q.Y-6,20,['#fff',ROH[1],'#6a6478','#48424f'],150,{auf:90,g:330});Klang.play('wucht',{v:.5});}});
    if(t>T1&&t<T2){ruck=Math.max(ruck,(t-T1)*6);klang('beb','sog',{v:.7});for(let i=0;i<2;i++)P.push({x:zu(0,W),y:zu(H*.6,H*.9),vx:0,vy:zu(-90,-30),g:0,l:.7,t:0,c:ROH[1],s:1+(Math.random()<.3)});}
    if(t>T2&&!hall.we){hall.we=1;blende=.8;blendeC='#d8d0ff';for(let i=0;i<3;i++)ring(W/2,platzY(),W*(.6+i*.4),i%2?ROH[1]:'#fff',{f:.32,l:.6+i*.2,w:5});Klang.play('tod_boss',{v:.6});}
    for(const q of reihe){if(t<q.tw||q.wach||t<T2)continue;q.wach=uhr;const C=STUFE[q.r],G=q.r>2;ruck=Math.max(ruck,G?13:q.r===2?7:3);ring(q.X,q.Y,G?170:q.r===2?80:40,C[1],{f:.32,l:G?.7:.45,w:G?6:3});funke(q.X,q.Y-18,G?80:q.r===2?34:12,[C[1],'#fff',C[0]],G?230:130,{auf:70,g:200});
      if(q.r>1){blende=G?.6:.3;blendeC=C[1];}if(G){ring(W/2,H*.4,W,'#fff',{l:.5,w:3});for(const e of[.12,.88,.3])blitz(W*e,0,W*e,H*.62,C[1]);}Klang.play(G?'legendaer':q.r===2?'krit':'karte',{v:G?.8:.5});}
    // Atemstille vor dem ersten Legendären
    const nx=reihe.find(q=>!q.wach);if(nx&&nx.r>2&&t>T2){const u=1-Math.max(0,Math.min(1,(nx.tw-t)/.8));g.setTransform(K,0,0,K,0,0);g.globalAlpha=.8*u;g.fillStyle='#05030f';g.fillRect(0,0,W,H);g.globalAlpha=1;schein(g,nx.X,nx.Y-18,24+u*40,'#ffffff',1.1);kristall(g,nx.X+(Math.floor(uhr*34)%2?1:-1)*nx.z,nx.Y,nx.z,u>.5?1:0,ROH,.4+.6*u);klang('hz'+nx.k,'schild',{v:.7});}
    if(heb>0){klang('auf','sog',{v:.8});ruck=Math.max(ruck,heb*8);if(heb>.55){g.setTransform(K,0,0,K,0,0);g.globalAlpha=Math.min(1,(heb-.55)/.4);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalAlpha=1;}}
    balken(t/.4);if(t>T4){blende=1.1;blendeC='#fff';start('schau');}}

  /* 4. Heldenschau: Jeder Held kommt groß ins Bild. Einfache zu zweit oder dritt in schrägen Feldern wie im Comic, Epische und Legendäre mit ganzem Auftritt */
  const HALT=1.05,TAKT=.3;
  function stufig(y,s){const p=[];for(let x=0;x<=W;x+=6)p.push([x,Math.round(y+s*(1-2*x/W))]);return p;}
  // Ein Feld: Schauplatz der Fraktion, davor der Held so groß wie es passt. e = 0 draußen bis 1 an seinem Platz, u = Sekunden seit der Ankunft
  function feld(q,y0,h,seite,e,u,ganz){const d=HERO[q.id],C=FARBE[d.f],R=STUFE[q.r],s=ganz?0:9,oben=y0<=0?-20:y0,unten=y0+h>=H-1?H+20:y0+h-3,o1=stufig(oben,s),o2=stufig(unten,s),dx=Math.round((1-e)*W*1.15)*(seite?1:-1);
    g.save();g.setTransform(K,0,0,K,dx*K,0);g.beginPath();o1.forEach(([x,y],i)=>{if(i)g.lineTo(x,o1[i-1][1]);g.lineTo(x,y);});g.lineTo(W+6,o1[o1.length-1][1]);g.lineTo(W+6,o2[o2.length-1][1]);for(let i=o2.length-1;i>=0;i--){g.lineTo(o2[i][0]+6,o2[i][1]);g.lineTo(o2[i][0],o2[i][1]);}g.closePath();g.clip();
    const fuss=Math.round(ganz?H*.62:y0+h-(y0+h>=H-1?44:13)),im=ORTE[d.f].im,m=ganz?Math.max(1,fuss/ORTE[d.f].fuss,(H-fuss)/(432-ORTE[d.f].fuss)):1,sch=Math.round(Math.sin(uhr*.7+q.k)*5);
    g.imageSmoothingEnabled=false;g.fillStyle=C[0];g.fillRect(0,-20,W,H+40);if(im)g.drawImage(im,Math.round((W-im.width*m)/2)+sch,Math.round(fuss-ORTE[d.f].fuss*m),Math.round(im.width*m),Math.round(im.height*m));
    g.globalAlpha=.3;g.fillStyle=C[0];g.fillRect(0,-20,W,H+40);g.globalAlpha=1;
    // Streifen im Hintergrund rasen beim Ankommen und werden dann ruhig
    for(let i=0;i<16;i++){const v=260*Math.max(.12,1-u*1.3),l=20+zf(i,61)*50,x=((zf(i,62)*400+uhr*v*(1+zf(i,63)))%(W+90))-80;g.globalAlpha=.16+.3*Math.max(0,1-u*2);g.fillStyle=i%3?C[2]:'#fff';g.fillRect(Math.round(seite?W-x-l:x),Math.round(oben+zf(i,64)*(unten-oben)),Math.round(l),1+(i%4===0));}g.globalAlpha=1;
    const z=Math.max(K,Math.min(2*K,Math.floor((h-4)/88*K)))/K,X=ganz?W/2:Math.round(seite?W-46*z:46*z)+Math.round((1-hoch(Math.min(1,(u+.12)/.3)))*30)*(seite?1:-1);
    schein(g,X,fuss-44*z,58*z,R[1],.8);
    const ul=(u-.3)/.85,an2=ul>0&&ul<1?'ult':'idle',fr=an2==='ult'?ul:(uhr*.5+q.k*.2)%1;if(ganz)podest(g,q.r>3?'sec':d.f,X,fuss,2);putSchatten(g,q.id,'idle',0,X,fuss,0,z/U);putFig(g,q.id,an2,fr,X,fuss,!ganz&&seite,0,z/U);
    const w=u<.05?1:1-(u-.05)/.2;if(w>0){g.globalAlpha=w;putFig(g,q.id,an2,fr,X,fuss,!ganz&&seite,1,z/U);g.globalAlpha=1;}
    // Leuchtende Kanten in der Farbe der Seltenheit
    if(!ganz)for(const[L1,v]of[[o1,0],[o2,-2]])for(const[x,y]of L1){g.fillStyle=R[1];g.fillRect(x,y+v,6,2);}
    // Name und Sterne auf der freien Seite. g steht noch versetzt, schrift setzt sich selbst zurück
    const a=weich((u-.08)/.16);g.restore();if(a>0&&!ganz){const nx=(seite?W*.25:W*.75)+dx+(1-a)*(seite?-40:40),ny=fuss-4,p=Math.min(19,W*.52/Math.max(5,d.name.length)*1.75);g.fillStyle='rgba(8,6,18,.72)';g.fillRect(Math.round(nx-W*.27),Math.round(ny-34),Math.round(W*.54),40);g.fillStyle=R[1];g.fillRect(Math.round(nx-W*.27),Math.round(ny-34),Math.round(W*.54),1);g.fillRect(Math.round(nx-W*.27),Math.round(ny+5),Math.round(W*.54),1);
      sternreihe(q.r,nx,ny-23,.9);schrift(d.name,nx*K,(ny-1)*K,'#fff',p*K);if(q.neu&&u>.25)aufkleber('NEU!',nx+(seite?-W*.13:W*.13),ny-43,seite?-.1:.1,Math.max(.8,1.7-(u-.25)*6),ROT,1);}}
  const ROT=['#c81e34','#ff6a5c','#6e0c22'];
  // Zehn kleine Steine über dem Knopf zeigen, wer schon da war
  function perlen(){const n=reihe.length;if(n<2||n>10)return;reihe.forEach((q,i)=>{const x=Math.round(W/2+(i-(n-1)/2)*11),y=Math.round(H-34),C=q.auf?STUFE[q.r]:ROH,k=q.auf?Math.max(0,1-(uhr-q.auf)*3):0;g.setTransform(K,0,0,K,0,0);for(const[r,c]of[[5+Math.round(k*3),'#0a0814'],[4+Math.round(k*3),C[0]],[2,C[1]]]){g.fillStyle=c;for(let j=-r;j<=r;j++)g.fillRect(x-(r-Math.abs(j)),y+j,(r-Math.abs(j))*2+1,1);}});}
  function schau(dt){const G=schritte[sk];if(!G)return start('gruppe');zs+=dt;b.fillStyle='#07050f';b.fillRect(0,0,W,H);
    if(G[0].r>1){const q=G[0],leg=q.r>2,D=leg?1.25:.01;if(zs>=D){q.auf=uhr;solo=[q];zs=0;sk++;return start(q.r>3?'geheim':'auftritt');}
      // Alles schwarz, nur ein Kristall und ein Herzschlag. Licht wird hineingezogen
      const u=zs/D,X=W/2,B=H*.62,puls=Math.max(Math.exp(-((zs-.18)**2)/.006),Math.exp(-((zs-.72)**2)/.006));schein(b,X,B-50,50+60*u+40*puls,u>.55?STUFE[q.r][1]:ROH[1],.9+puls);ziehen();kristall(g,X+(u>.4&&Math.floor(uhr*32)%2?2:0),B,2,u>.45?1:0,u>.55?STUFE[q.r]:ROH,.3+.7*u);
      for(const[i,s]of[[0,.12],[1,.66]])if(zs>s&&!hall['hs'+sk+i]){hall['hs'+sk+i]=1;Klang.play('wucht',{v:.8});ruck=8;ring(X,B-50,W*.7,'#fff',{l:.5,w:3});}
      if(!OPT.wenig)for(let i=0;i<2;i++){const a=zu(0,6.283),r=zu(90,170);P.push({x:X+Math.cos(a)*r,y:B-50+Math.sin(a)*r,vx:-Math.cos(a)*r*2,vy:-Math.sin(a)*r*2,g:0,l:.45,t:0,c:Math.random()<.5?'#fff':STUFE[q.r][1],s:2});}
      balken(1,.12);perlen();return;}
    const n=G.length,E=(n-1)*TAKT+HALT+.25;ziehen();g.setTransform(K,0,0,K,0,0);
    G.forEach((q,i)=>{const u=zs-i*TAKT;if(u<0)return;if(!q.auf&&u>.13){q.auf=uhr;ruck=Math.max(ruck,q.r>0?9:7);blende=.35;blendeC=STUFE[q.r][1];Klang.play('wucht',{v:.6});Klang.play('karte',{v:.8});const y=H*(i+.6)/n;funke(i%2?W:0,y,26,[STUFE[q.r][1],'#fff'],210,{g:60,a:i%2?Math.PI:0,br:1.1});}
      const raus=Math.max(0,(zs-E)/.2);feld(q,Math.round(H*i/n),Math.round(H*(i+1)/n)-Math.round(H*i/n),i%2,raus?1-raus*raus:hoch(Math.min(1,u/.24)),Math.max(0,u-.13));});
    perlen();if(zs>E+.2){sk++;zs=0;blende=.45;blendeC='#fff';if(!schritte[sk])start('gruppe');}}

  /* 5. Die ganze Truppe: zehn große helle Karten an zufälligen Plätzen, die Besten schlagen zuletzt ein. Antippen zeigt den Helden groß */
  let unten=28; // so viel Platz braucht der Knopf „Weiter“
  function karten(){const n=leute.length,sp=n>4?2:1,ze=Math.ceil(n/sp),o=36,un=unten,h=Math.min(n>4?999:112,Math.floor((H-o-un)/ze)-3),w=Math.floor((W-3*(sp+1))/sp),oy=o+Math.max(0,Math.floor((H-o-un-ze*(h+3))/2));return leute.map((q,i)=>({q,x:3+(i%sp)*(w+3),y:oy+Math.floor(i/sp)*(h+3),w,h}));}
  function karte(k,e,froh){const{q,w,h}=k,d=HERO[q.id],C=FARBE[d.f],R=STUFE[q.r],r=reihe.indexOf(q),x=Math.round(k.x+(1-e)*(k.x+w/2<W/2?-W*.7:W*.7)),y=Math.round(k.y+(1-e)*30),im=ORTE[d.f].im,F=ORTE[d.f].fuss,z=Math.max(1,Math.round((h-1)/88*K))/K,X=x+Math.round(w/2)+3,B=y+h-3;
    g.setTransform(K,0,0,K,0,0);g.fillStyle='#05030c';g.fillRect(x-1,y-1,w+2,h+2);g.fillStyle=R[0];g.fillRect(x,y,w,h);g.fillStyle=R[1];g.fillRect(x+1,y+1,w-2,h-2);g.fillStyle='#0a0814';g.fillRect(x+2,y+2,w-4,h-4);
    g.save();g.beginPath();g.rect(x+3,y+3,w-6,h-6);g.clip();g.imageSmoothingEnabled=false;if(im)g.drawImage(im,Math.round(x+w/2-im.width/2),B-F-4);g.globalAlpha=.34;g.fillStyle=C[1];g.fillRect(x,y,w,h);g.globalAlpha=1;schein(g,X,B-h*.5,h*.62,R[1],q.r>1?1.1+.15*Math.sin(uhr*2.4+q.k):.7);
    if(q.r>1)for(let i=0;i<(q.r>2?12:6);i++){const v=(zf(i,q.k+50)+uhr*(.3+zf(i,q.k+51)*.25))%1;g.globalAlpha=1-v;px(g,x+zf(i,q.k+52)*w,y+h-v*h,i%3?1:2,i%2?'#fff':R[1]);}g.globalAlpha=1;g.restore();
    const sp=froh-r*.06,jub=sp>0&&sp<.95;putSchatten(g,q.id,'idle',0,X,B,0,z/U);putFig(g,q.id,jub?'ult':'idle',jub?sp/.95:(uhr*.5+q.k*.17)%1,X,B,0,0,z/U);if(e<1||k.blitz>0){g.globalAlpha=Math.min(1,e<1?1:k.blitz);putFig(g,q.id,'idle',0,X,B,0,1,z/U);g.globalAlpha=1;}
    g.setTransform(K,0,0,K,0,0);g.fillStyle='rgba(8,6,18,.82)';g.fillRect(x+3,y+h-14,w-6,11);g.fillStyle=R[1];g.fillRect(x+3,y+h-15,w-6,1);schrift(d.name,(x+w/2)*K,(y+h-5)*K,HRAR[q.r].t,Math.min(10.5,w/Math.max(6,d.name.length)*1.6)*K);
    const ns=anzahlSterne(q.r);for(let i=0;i<ns;i++)pixelstern(x+8,y+9+i*8.4,.8,q.r,1);
    // Ein Lichtpunkt läuft um den Rahmen der Legendären
    if(q.r>2){g.setTransform(K,0,0,K,0,0);const U2=2*(w+h);for(let j=0;j<14;j++){let p=(uhr*90-j*2+q.k*40)%U2;if(p<0)p+=U2;const[a,c]=p<w?[x+p,y]:p<w+h?[x+w,y+p-w]:p<2*w+h?[x+2*w+h-p,y+h]:[x,y+U2-p];g.globalAlpha=1-j/14;px(g,a,c,2,'#fff');}g.globalAlpha=1;}
    if(q.neu)aufkleber('NEU',x+w-15,y+8,.12,.62,ROT,1);}
  function gruppe(dt){panorama(b,0);b.fillStyle='rgba(6,4,20,.62)';b.fillRect(0,0,W,H);ziehen();const n=reihe.length,T=reihe.map((q,i)=>i*.09+(q.r>2?.45:0)+(i&&q.r>2&&reihe[i-1].r>2?.35:0)),ende1=T[n-1]+.35;
    if(!hall.gr){hall.gr=1;blende=.8;blendeC='#fff';Klang.play(best>=3?'sieg':'quest',{v:.8});}
    const KA=karten();reihe.forEach((q,i)=>{const u=(t-T[i])/.24;if(u<=0)return;const k=KA.find(x=>x.q===q);if(u>=1&&!q.fest){q.fest=uhr;const C=STUFE[q.r],X=k.x+k.w/2,Y=k.y+k.h/2;Klang.play(q.r>2?'krit':'karte',{v:.7});ruck=Math.max(ruck,q.r>2?10:3);if(q.r>1)ring(X,Y,q.r>2?W*.8:60,C[1],{l:.5,w:q.r>2?5:3});if(q.r>2){blende=.4;blendeC=C[1];}funke(X,Y,q.r>2?50:8,[C[1],'#fff'],q.r>2?200:90,{g:80});}
      k.blitz=q.fest?1-(uhr-q.fest)/.25:1;karte(k,hoch(Math.min(1,u)),t-ende1-.3);});
    if(best>1&&Math.random()<dt*(best*12)&&t<7)P.push({x:zu(0,W),y:-3,vx:zu(-14,14),vy:zu(30,70),g:16,l:4,t:0,c:['#ffce4a','#fff3b0',STUFE[best][1]][Math.random()*3|0],s:Math.random()<.6?2:1});
    const u=weich(t/.25),neu=leute.filter(q=>q.neu).length;schrift(n+' HELDEN',W/2*K,20*K,best>=3?RAR[3].t:'#fff',20*K*(1.8-.8*u));if(t>ende1)schrift((neu?neu+' neu · ':'')+'Antippen zum Ansehen',W/2*K,31*K,neu?'#6fdc8a':'#d8d0f4',9.5*K);
    if(fokus)gross(uhr-fokusT);}
  function gross(u){const q=fokus,d=HERO[q.id],R=STUFE[q.r],y=Math.round(H*.7);feld(q,0,H,0,1,u,true);g.setTransform(K,0,0,K,0,0);g.fillStyle='rgba(8,6,18,.86)';g.fillRect(0,y,W,72);g.fillStyle=R[1];g.fillRect(0,y,W,1);g.fillRect(0,y+71,W,1);schrift(HRAR[q.r].name.toUpperCase(),W/2*K,H*.085*K,HRAR[q.r].t,21*K);sternreihe(q.r,W/2,H*.085+16,1);schrift(d.name,W/2*K,(y+24)*K,'#fff',Math.min(23,W*.9/Math.max(6,d.name.length)*1.7)*K);schrift(d.title+' · '+FACTION[d.f].el,W/2*K,(y+42)*K,FARBE[d.f][3],10.5*K);schrift('Ulti: '+d.skill,W/2*K,(y+59)*K,'#ffe08a',10.5*K);}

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
  function zerspringen(){scherben=[];const Z=22,X=W/2,Y=H*.52;for(let y=0;y<H;y+=Z)for(let x=0;x<W;x+=Z)for(const o of[0,1]){const c=document.createElement('canvas');c.width=c.height=Z;const q=c.getContext('2d');for(let j=0;j<Z;j++){const w=o?j+1:Z-j-1;if(w>0)q.drawImage(low,x+(o?0:j+1),y+j,w,1,o?0:j+1,j,w,1);}const a=Math.atan2(y+Z/2-Y,x+Z/2-X),d=Math.hypot(x-X,y-Y),v=zu(70,210)*(1.3-Math.min(1,d/H));scherben.push({c,x,y,vx:Math.cos(a)*v+zu(-16,16),vy:Math.sin(a)*v-zu(10,70),w:d/H*.22});}}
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
    g.setTransform(K,0,0,K,0,0);if(ult)putFx(g,'ulti',d.f,Math.min(.99,Math.max(0,(uu-.25)/.75)),X,B+4,0,2);
    putSchatten(g,x.id,'idle',0,X,B,0,z);const an2=ult?'ult':'idle',fr=ult?uu:(uhr*.5)%1,weiss=t<land?0:1-weich((t-land-.1)/.35);if(t>=land)putFig(g,x.id,an2,fr,X,B,0,0,z);
    // Der Kristall auf der Plattform bekommt Risse, zerspringt und gibt den Helden frei
    if(weiss>0){g.globalAlpha=weiss;putFig(g,x.id,an2,fr,X,B,0,1,z);g.globalAlpha=1;}
    g.setTransform(K,0,0,K,0,0);if(t<land){const n=t>land*.4?1:0;kristall(g,X+(n?(Math.floor(uhr*34)%2?1:-1)*(t>land*.75?2:1):0),B+4,2,n,KC,1);}else if(t<land+.26)kristall(g,X,B+4,2,2,KC);
    if(leg)wesen(g,wer,X,B-6,uw,true,2,W/2);if(t>land)element(g,d.f,X,B,uhr,true,{n:30,r:R*1.05,h:190,tempo:1.1});
    // Einschlag wie im Manga: für einen Wimpernschlag kehren sich alle Farben um
    if(leg&&!OPT.wenig&&t>=land&&t<land+.07){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W*K,H*K);g.globalCompositeOperation='source-over';g.setTransform(K,0,0,K,0,0);}
    if(t<land&&t>land*.4)for(let i=0;i<2;i++)P.push({x:X+zu(-30,30),y:B-zu(10,170),vx:zu(-90,90),vy:zu(-60,30),g:160,l:.5,t:0,c:i%2?'#fff':KC[1],s:2});
    // Namensband
    const q=weich((t-.85)/.28);if(q>0){const y=Math.round(Math.max(H*.735,B+44)),h=46,rx=(1-q)*W;g.fillStyle='#0a0814';g.fillRect(Math.round(rx),y-3,W,h+6);g.fillStyle=C[1];g.fillRect(Math.round(rx),y,W,h);g.fillStyle=C[0];g.fillRect(Math.round(rx),y+3,W,h-6);g.fillStyle=C[2];for(let i=0;i<5;i++)g.fillRect(Math.round(rx+(i*61+uhr*90)%(W+50)-50),y+(i*11)%h,34,1);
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
  function ziehen(){const s=ruck>.3&&!calm&&!OPT.wenig?ruck:0;g.setTransform(1,0,0,1,0,0);g.fillStyle='#040406';g.fillRect(0,0,W*K,H*K);kam();g.translate(Math.round(Math.sin(uhr*41)*s*K*.5)/K,Math.round(Math.cos(uhr*53)*s*K*.5)/K);g.imageSmoothingEnabled=false;g.drawImage(low,0,0);g.setTransform(K,0,0,K,0,0);}
  function vorne(dt){kam();P=P.filter(p=>(p.t+=dt)<p.l);for(const p of P){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;px(g,p.x,p.y,p.t>p.l*.7?1:p.s,p.c);}
    ringe=ringe.filter(q=>(q.t+=dt)<q.l);for(const q of ringe){const e=q.t/q.l,R=q.r*(1-(1-e)**3);oval(g,q.x,q.y,R,R*q.f,q.c,Math.max(1,Math.round(q.w*(1-e))),0,1,e>.6?5:0);}
    blitze=blitze.filter(q=>(q.t+=dt)<q.l);g.imageSmoothingEnabled=false;for(const q of blitze)blitzMalen(q);
    g.setTransform(K,0,0,K,0,0);if(blende>.02){g.globalAlpha=Math.min(1,blende)*(OPT.wenig?.3:1);g.fillStyle=blendeC;g.fillRect(0,0,W,H);g.globalAlpha=1;}blende=Math.max(0,blende-dt*(blende>.6?2.4:3));ruck=Math.max(0,ruck-dt*14);}

  let start=p=>{ph=p;t=0;cam={z:1,x:W/2,y:H/2};if(p==='geheim'){for(const k of['hz0','hz1','hz2','hz3','rk0','rk1','rk2','rk3','rk4','zs','na','fa'])delete hall[k];P=[];ringe=[];blitze=[];scherben=[];blende=0;ruck=0;Klang.duck(3.4);}if(p==='auftritt'){P=[];ringe=[];blitze=[];blende=1.25;blendeC='#fff';const x=solo[si];Klang.play(x.r>=3?'legendaer':x.r===2?'episch':'enthuellt');}
    if(p==='einschlag'){P=[];ringe=[];blitze=[];aufstellen();}if(p==='gruppe'){fokus=null;const s=box.querySelector('#rskip');s.hidden=false;s.textContent='Weiter';unten=Math.ceil((cv.getBoundingClientRect().bottom-s.getBoundingClientRect().top)*DP/K)+1;}};
  function weiter(){if(eilig){if(eilig.length){solo=[eilig.shift()];return start('geheim');}eilig=null;P=[];ringe=[];blitze=[];return start('gruppe');}
    if(L.length>1){hall['land0']=0;for(const k of Object.keys(hall))if(/^(land|ult|st|sf|neu|nf)\d/.test(k))delete hall[k];blende=.9;blendeC='#fff';return start('schau');}ende();}
  function ende(){if(!an)return;an=false;lt=null;glut={};leute=[];box.hidden=true;P=[];sc=wi=null;const f=fertig;fertig=null;f&&f();}
  function bild(T){if(!an)return;requestAnimationFrame(bild);if(!tk(T))return;const dt=Math.min(.05,last?(T-last)/1000:0);last=T;t+=dt;uhr+=dt;
    if(ph==='oeffnen'){oeffnen(dt);if(an&&ph==='oeffnen')ziehen();}else if(ph==='einschlag')einschlag(dt);else if(ph==='schau')schau(dt);else if(ph==='gruppe')gruppe(dt);else if(ph==='geheim')geheim(dt);else if(ph==='auftritt')auftritt(dt);if(an&&g)vorne(dt);}
  function tipp(e){if(!an)return;if(ph==='oeffnen'&&t>.25)start(L.length>1?'einschlag':best>3?'geheim':'auftritt');else if(ph==='geheim'){if(t>1)start('auftritt');}else if(ph==='tunnel'&&t>.3){blende=1.2;blendeC='#fff';start(L.length>1?'einschlag':'auftritt');}
    else if(ph==='einschlag'){if(t>.3){P=[];ringe=[];blitze=[];blende=.8;blendeC='#fff';start('schau');}}
    else if(ph==='schau'){const G=schritte[sk],v=G&&(G.length-1)*TAKT+.3;if(G&&G[0].r<2)zs=zs<v?v:G.length*TAKT+HALT+.5;else zs=9;}
    else if(ph==='gruppe'){if(fokus){if(uhr-fokusT>.2)fokus=null;return;}if(t<.6)return;const c=cv.getBoundingClientRect(),x=((e?.clientX??-1)-c.left)*DP/K,y=((e?.clientY??-1)-c.top)*DP/K,k=karten().find(k=>x>=k.x&&x<=k.x+k.w&&y>=k.y&&y<=k.y+k.h);if(k){fokus=k.q;fokusT=uhr;Klang.play('karte');}else if(!e||!e.clientX)ende();}else if(ph==='auftritt'){if(t<1.9){if(t>.45){t=1.95;for(let i=0;i<5;i++)hall['st'+si+i]=1;}}else weiter();}}
  // Überspringen führt zum Gruppenbild. Nur ein Secret, den man noch nicht gesehen hat, bekommt vorher seinen Auftritt (eilig = noch offene Secrets)
  let eilig=null;
  function zumBild(){if(ph==='gruppe'){if(fokus){fokus=null;return;}return ende();}if(!leute.length)aufstellen();const G=ph==='geheim'||eilig?[]:leute.filter(q=>q.r>3&&!q.auf);leute.forEach(q=>{q.da=q.da||uhr;q.wach=q.wach||uhr;q.auf=q.auf||uhr;});eilig=null;if(G.length){eilig=G;solo=[G.shift()];return start('geheim');}P=[];ringe=[];blitze=[];start('gruppe');}
  // L = gezogene Helden {id,r,neu}
  function play(l,f,wo){L=l;fertig=f;tor=wo||HERO[l[0].id].f;best=Math.max(...l.map(x=>x.r));solo=l;si=0;leute=[];reihe=[];ruf=null;stufe=0;hall={};eilig=null;P=[];ringe=[];blitze=[];blende=0;ruck=0;last=0;uhr=0;an=true;
    box=document.querySelector('#ritual');cv=document.querySelector('#rc');box.hidden=false;mass();box.onclick=tipp;const s=box.querySelector('#rskip');s.hidden=l.length<2;s.textContent='Überspringen';fokus=null;s.onclick=e=>{e.stopPropagation();zumBild();};
    need(l.map(x=>x.id));l.forEach(x=>x.r>3&&GF[x.id]&&ladeGeheim(x.id));if(calm){if(l.length>1){zumBild();t=9;}else{start('auftritt');t=1.95;}blende=0;}else{Klang.play('ritual');Klang.duck(1);start('oeffnen');}requestAnimationFrame(bild);}
  return{play,tipp,get an(){return an;},get ph(){return ph;},set ph(v){start(v);},get t(){return t;}};
})();
