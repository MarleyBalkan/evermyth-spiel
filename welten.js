// Schauplätze: je Welt vier gemalte Ebenen, dazu Wetter, Tiere und Licht.
// f = Ferne (deckend), m = Mitte (Bauwerke, Bäume), b = Boden (deckend), v = Vordergrund. Zwei Bildpixel ergeben eine Einheit.
// Alles wird auf ganze Bildschirmpixel gelegt und nie während der Bewegung neu skaliert, sonst flimmert das Bild.
const WELTEN=11,BW={},BU=new Map();
const wNr=i=>i===10?10:((i%10)+10)%10; // 10 = Halle im Turm
const WL={},ladeWelt=i=>WL[i]??=Promise.all(['f','m','b','v'].map(q=>bild('welt/'+i+q+'.webp'))).then(([f,m,b,v])=>{BW[i]={f,m,b,v};});
// Zum Start reichen Wiese und Portalhöhle, die aktuelle Welt lädt ui.js, der Rest folgt nacheinander im Hintergrund
const ladeWelten=()=>Promise.all([0,9].map(ladeWelt)),ladeRest=async()=>{for(let i=0;i<WELTEN;i++)await ladeWelt(i);};
// Welche Bildpunkte einer Welt von selbst leuchten (Lava, Kristalle, Pilze, Laternen); sie glimmen langsam auf und ab
const HELL={2:(r,g,b)=>b>150&&(g>150||r>130)&&Math.max(r,g,b)-Math.min(r,g,b)>60,3:(r,g,b)=>r>235&&g>150&&b<120,4:(r,g,b)=>r>200&&g>70&&b<90,5:(r,g,b)=>g>170&&b>200&&r<150,6:(r,g,b)=>(g>150&&b>130&&r<130)||(r>220&&g>150&&b<110),7:(r,g,b)=>r>235&&g>175&&b<130,8:(r,g,b)=>r>230&&g>180&&b<120,9:(r,g,b)=>Math.max(r,g,b)>190&&Math.max(r,g,b)-Math.min(r,g,b)>80,10:(r,g,b)=>r>215&&g>120&&b<110};
const PULS={2:[1.1,.1,.3],3:[.7,.05,.14],4:[1.3,.12,.38],5:[.8,.06,.22],6:[1.6,.1,.3],7:[1.2,.08,.26],8:[.8,.04,.16],9:[1,.1,.36],10:[2.6,.16,.32]};
// Die Bilder passen links und rechts nahtlos aneinander (werkzeuge/update2.py), so ist jede Welt endlos
function ebeneFertig(im,hell){const c=document.createElement('canvas'),W=im.width,H=im.height;c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:!!hell});g.drawImage(im,0,0);
  if(hell){const d=g.getImageData(0,0,W,H),a=d.data;let n=0;for(let i=0;i<a.length;i+=4){if(a[i+3]<128||!hell(a[i],a[i+1],a[i+2]))a[i+3]=0;else n++;}if(n<40)return null;g.putImageData(d,0,0);}return c;}
function buehne(i){let B=BU.get(i);if(B){BU.delete(i);BU.set(i,B);return B;}const q=BW[i];if(!q||!q.f||!q.f.width)return null;B={};for(const n of['f','m','b','v'])if(q[n]&&q[n].width)B[n]=ebeneFertig(q[n]);
  if(HELL[i])for(const n of['m','b','f'])if(q[n]&&q[n].width)B[n+'h']=ebeneFertig(q[n],HELL[i]);BU.set(i,B);if(BU.size>3)BU.delete(BU.keys().next().value);return B;}
function kachel(g,im,ox,y,z){const w=Math.round(im.width*z),h=Math.round(im.height*z),W=g.canvas.width;let x=-(((Math.round(ox)%w)+w)%w);for(;x<W;x+=w)g.drawImage(im,x,y,w,h);}
const bodenH=h=>Math.round(h*.53);
/* ---------- Leben: alles wird aus der Zeit berechnet, nichts springt ---------- */
const zf=(i,k)=>{const q=Math.sin(i*127.1+k*311.7+7.3)*43758.5453;return q-Math.floor(q);},um0=(v,n)=>((v%n)+n)%n;
let LS=1;const rp=v=>Math.round(v*LS)/LS,fl=(g,x,y,w,h)=>g.fillRect(rp(x),rp(y),w,h);
// Schwebende Teilchen: n Stück, Richtung v, Pendeln wob, Tiefe par (0 = weit weg)
function teile(g,w,h,t,cam,o){const n=Math.round(o.n*(OPT.wenig?.35:1)*w/234),y0=o.y0??0,y1=o.y1??h,H=y1-y0+8;for(let i=0;i<n;i++){const s=o.k||0,k=.6+zf(i,1+s)*.8,x=um0(zf(i,2+s)*w*7+o.v[0]*k*t-cam*(o.par??.6)+Math.sin(t*(o.wf||.9)*k+i)*(o.wob??5),w+8)-4,y=y0-4+um0(zf(i,3+s)*H*5+o.v[1]*k*t,H);
    g.globalAlpha=(o.a??.9)*(o.blink?.25+.75*Math.max(0,Math.sin(t*o.blink*k+i*2.1)):1);g.fillStyle=Array.isArray(o.c)?o.c[i%o.c.length]:o.c;const z=(o.z?o.z[i%o.z.length]:1)*1.5;if(o.kreuz&&i%3===0){fl(g,x-1,y,3,1);fl(g,x,y-1,1,3);}else if(o.blatt){const d=Math.sin(t*3*k+i*1.7);fl(g,x,y,d>.3?3:d>-.3?2.5:1.5,d>-.3?1.5:2.5);if(d>.3)fl(g,x+.5,y-.5,1.5,.5);}else fl(g,x,y,z*(o.lang||1),z);}g.globalAlpha=1;}
// Wolke aus gestuften Balken
const WOLKE=[[8,14],[4,24],[0,34],[2,30]];
function wolken(g,w,t,cam,c1,c2,n,y0,dy,v,a=.5){if(OPT.wenig)n=1;for(let i=0;i<n;i++){const x=um0(zf(i,11)*(w+90)*3+t*v*(.6+zf(i,12)*.7)-cam*.1,w+90)-60,y=y0+zf(i,13)*dy,q=.8+zf(i,14)*.8;g.globalAlpha=a;WOLKE.forEach(([dx,b],k)=>{g.fillStyle=k<2?c1:c2;fl(g,x+dx*q,y+k*2,Math.round(b*q),2);});}g.globalAlpha=1;}
// Vogelschwarm, Fledermäuse und Fische ziehen ab und zu vorbei
function schwarm(g,w,t,cam,c,o){const T=o.alle||17,p=(t+(o.ab||0))%T,z=Math.floor((t+(o.ab||0))/T),dir=z%2?-1:1,d=p/(o.dauer||9);if(d>1||OPT.wenig)return;const X=dir>0?-20+d*(w+60):w+20-d*(w+60),Y=o.y+zf(z,21)*(o.dy||16);g.fillStyle=c;for(let i=0;i<(o.n||5);i++){const m=1.6,x=X-dir*(i%2?i*8:i*7.2),y=Y+(i%2?-1:1)*i*3.4+Math.sin(t*2+i)*2,f=Math.sin(t*(o.schlag||7)+i*1.3),p=(a,b,w,h)=>fl(g,x+a*m,y+b*m,w*m,h*m);
    if(o.fisch){p(-2,0,4,1.5);p(-dir*3-(dir<0?0:0),f>0?-.5:0,1,2);}else if(o.fled){p(-.5,0,1,1.5);const u=f>0?-1:1;p(-2.5,u*.5,2,1);p(.5,u*.5,2,1);p(-3.5,u,1,1);p(2.5,u,1,1);}else{const u=f>.3?-1:f<-.3?1:0;p(-.5,0,1,1);p(-1.5,u*.5,1,.6);p(.5,u*.5,1,.6);p(-2.5,u,1,.6);p(1.5,u,1,.6);}}}
// Lichtstrahlen, in Stufen gezeichnet
function strahlen(g,w,h,t,c,n,a,cam=0){if(OPT.wenig)return;g.fillStyle=c;for(let i=0;i<n;i++){const x=um0((i+.3)*w/n*1.3+Math.sin(t*.12+i*2)*8-cam*.15,w+60)-20,b=7+zf(i,31)*10;g.globalAlpha=a*(.55+.45*Math.sin(t*.45+i*1.9));for(let y=0;y<h;y+=4)fl(g,x-y*.34,y,Math.round(b+y*.05),4);}g.globalAlpha=1;}
// Nebel: ein grobes, fertiges Band, das langsam zieht
const NB={};function nebel(g,w,y,t,c,v,a,cam,z=1){const k=c;let im=NB[k];if(!im){im=NB[k]=document.createElement('canvas');im.width=256;im.height=30;const q=im.getContext('2d');q.fillStyle=c;for(let X=0;X<256;X+=2)for(let Y=0;Y<30;Y+=2){const u=X/256*6.2832,s=Math.sin(u*2+Y*.12)+.7*Math.sin(u*5-Y*.21+1)+.5*Math.sin(u*9+Y*.33+2),r=1-Math.abs(Y-16)/14,d=r*1.6+s*.55-.55;if(d>.15){q.globalAlpha=d>1?.95:d>.55?.65:.35;q.fillRect(X,Y,2,2);}}}
  g.globalAlpha=a;const B=256*z;for(let x=-um0(rp(cam-t*v),B);x<w;x+=B)g.drawImage(im,rp(x),rp(y),B,30*z);g.globalAlpha=1;}
// Kurze Striche, die als Welle über den Boden laufen: Wind im Gras, Lichtnetz unter Wasser
function welle(g,w,y0,h,t,cam,c,a,o={}){if(OPT.wenig)return;g.fillStyle=c;for(let i=0;i<(o.n||90);i++){const y=y0+3+zf(i,41)**.8*(h-y0-6),x=um0(zf(i,42)*w*3-cam,w),s=Math.sin(x*.045-t*(o.v||1.1)+y*.03);if(s<.45)continue;g.globalAlpha=a*(s-.45)*1.8;fl(g,x,y,o.b||2+Math.round((y-y0)/(h-y0)*3),o.hh||.5);}g.globalAlpha=1;}
// Feste Punkte am Boden oder in der Ferne, die nacheinander aufblitzen
function glanz(g,w,y0,y1,t,cam,c,n,par=1){if(OPT.wenig)n=Math.ceil(n/3);g.fillStyle=c;for(let i=0;i<n;i++){const s=Math.sin(t*(.7+zf(i,51)*.6)+i*2.4);if(s<.6)continue;const x=um0(zf(i,52)*w*3-cam*par,w),y=y0+zf(i,53)*(y1-y0),a=(s-.6)/.4;g.globalAlpha=a;fl(g,x,y,1,1);if(a>.5){g.globalAlpha=a*.6;fl(g,x-1,y,3,1);fl(g,x,y-1,1,3);}}g.globalAlpha=1;}
function schatten(g,w,y0,h,t,cam){if(OPT.wenig)return;g.fillStyle='#0c0a28';g.globalAlpha=.1;for(let i=0;i<2;i++){const x=um0(i*190+t*5-cam,w+200)-100,y=y0+18+i*52;for(let k=-3;k<=3;k++){const b=Math.sqrt(1-(k/3.6)**2)*(56+i*14);fl(g,x-b,y+k*5,b*2,5);}}g.globalAlpha=1;}
function falter(g,w,y0,h,t,cam,C){if(OPT.wenig)return;for(let i=0;i<3;i++){const x=um0(i*97+Math.sin(t*.35+i*2)*34+t*3-cam,w+12)-6,y=y0+20+i*30+Math.sin(t*1.1+i)*9,f=Math.sin(t*9+i)>0;g.fillStyle=C[i%C.length];if(f){fl(g,x-2.5,y-2,2,2.5);fl(g,x+.5,y-2,2,2.5);fl(g,x-2,y+.5,1.5,1);fl(g,x+.5,y+.5,1.5,1);}else{fl(g,x-1.5,y-2,1,3);fl(g,x+.5,y-2,1,3);}g.fillStyle='#1c1230';fl(g,x-.5,y-1.5,1,3);}}
// Polarlicht: schmale Vorhänge, die wandern
function polar(g,w,hz,t){if(OPT.wenig)return;for(let x=0;x<w;x+=3){const s=Math.sin(x*.03+t*.22)+.6*Math.sin(x*.071-t*.31+1),y=hz*.16+s*7,b=18+8*Math.sin(x*.05-t*.4);g.fillStyle=Math.sin(x*.018+t*.12)>0?'#4cf0a8':'#a070ff';for(let k=0;k<3;k++){g.globalAlpha=.055+.035*k*(1+.5*Math.sin(x*.09+t*.7));fl(g,x,y+k*b*.3,3,b*(1-k*.25));}}g.globalAlpha=1;}
// Irrlicht mit Schweif
function irrlicht(g,w,y0,h,t,cam,c,n){if(OPT.wenig)n=1;for(let i=0;i<n;i++)for(let k=5;k>=0;k--){const T=t-k*.11,x=um0(zf(i,61)*w*3+Math.sin(T*.5+i*2)*26+T*4-cam*.8,w+16)-8,y=y0-6+zf(i,62)*(h-y0)*.5+Math.sin(T*.9+i)*8;g.globalAlpha=k?.32-.05*k:.95;g.fillStyle=k?c:'#f0fff8';const z=k>3?1:2;fl(g,x-z/2,y-z/2,z,z);if(!k){g.globalAlpha=.22;g.fillStyle=c;fl(g,x-3,y-2,6,4);fl(g,x-2,y-3,4,6);}}g.globalAlpha=1;}
// Meteor, Tropfen, Sandböen, Rauch
function meteor(g,w,hz,t,c){const T=9,p=t%T,z=Math.floor(t/T);if(p>1.3||OPT.wenig)return;const u=p/1.3,x=w*(.35+zf(z,71)*.7)-u*w*.5,y=u*hz*.85;for(let k=9;k>=0;k--){g.globalAlpha=(1-k/10)*(1-u*.4);g.fillStyle=k<2?'#fff3c8':c;fl(g,x+k*2.6,y-k*2.2,k<3?2:1,k<3?2:1);}g.globalAlpha=1;}
function boeen(g,w,y0,h,t,cam){if(OPT.wenig)return;const st=.6+.4*Math.sin(t*.33);for(let i=0;i<16;i++){const v=70+zf(i,81)*90,L=14+zf(i,82)*34,x=um0(zf(i,83)*w*4+t*v-cam*.8,w+90)-60,y=y0-22+zf(i,84)*(h-y0+16)+Math.sin(t+i)*2;g.globalAlpha=.26*st;g.fillStyle=i%3?'#ffdc9a':'#fff0c8';fl(g,x,y,L,.5);fl(g,x+L*.3,y+1,L*.5,.5);}g.globalAlpha=1;}
function rauch(g,w,hz,t,cam,c){if(OPT.wenig)return;g.fillStyle=c;for(let i=0;i<18;i++){const u=um0(i/18+t*.035,1),x=um0(w*(.2+.55*(i%2))-cam*.12+Math.sin(u*5+i)*6+u*16,w+30)-15,y=hz*.52-u*hz*.55,r=3+u*9;g.globalAlpha=.16*(1-u);fl(g,x-r,y-r*.5,r*2,r);fl(g,x-r*.6,y-r*.8,r*1.2,r*1.6);}g.globalAlpha=1;}
function tropfen(g,w,y0,h,t,cam){if(OPT.wenig)return;for(let i=0;i<4;i++){const T=3.2+i*.7,p=(t+i*1.3)%T,z=Math.floor((t+i*1.3)/T),x=um0(zf(i+z*5,91)*w*2-cam,w),y=y0+12+zf(i+z*5,92)*(h-y0-30);if(p<.7){g.globalAlpha=.9;g.fillStyle='#b8f4ff';fl(g,x,y*(p/.7)**2,1,3);}else if(p<1.5){const u=(p-.7)/.8;g.globalAlpha=(1-u)*.7;g.fillStyle='#8cf0ff';const r=2+u*9;fl(g,x-r,y,3,.5);fl(g,x+r-3,y,3,.5);fl(g,x-r*.6,y-r*.22,r*1.2,.5);fl(g,x-r*.6,y+r*.22,r*1.2,.5);}}g.globalAlpha=1;}
// Was in welcher Welt lebt. hinten: zwischen Ferne und Boden, boden: auf dem Boden, vorn: vor den Figuren
const LEBEN=[
  {hinten(g,w,h,z,t,c){wolken(g,w,t,c,'#fff6dc','#ffdca8',3,z*.3,z*.3,2.2,.5);schwarm(g,w,t,c,'#3a2c4a',{y:z*.36});},boden(g,w,h,z,t,c){schatten(g,w,z,h,t,c);welle(g,w,z,h,t,c,'#fff3a8',.5);},vorn(g,w,h,z,t,c){falter(g,w,z,h,t,c,['#ffb84a','#8cd8ff','#fff0f0']);teile(g,w,h,t,c,{n:16,v:[7,-3],c:['#ffe9a0','#fffbe0'],y0:z*.6,blink:.7,z:[1,.5,1]});}},
  {hinten(g,w,h,z,t,c){strahlen(g,w,h*.7,t,'#a8f4ff',5,.13,c);schwarm(g,w,t,c,'#0c3a52',{y:z*.45,fisch:1,n:7,schlag:5,alle:12,dauer:10});},boden(g,w,h,z,t,c){welle(g,w,z,h,t,c,'#d8ffff',.5,{v:.8,b:5});},vorn(g,w,h,z,t,c){schwarm(g,w,t,c,'#ffb45a',{y:z*.8,fisch:1,n:4,schlag:6,alle:19,dauer:9,ab:8});teile(g,w,h,t,c,{n:14,v:[0,-13],c:['#c8f8ff','#8ce0f0'],wob:3,z:[1,2,1],a:.7});}},
  {hinten(g,w,h,z,t,c){strahlen(g,w,h*.6,t,'#7cf0c0',3,.07,c);nebel(g,w,z-26,t,'#2c8a78',3,.3,c*.3);},boden(g,w,h,z,t,c){glanz(g,w,z+6,h-10,t,c,'#8cffe0',12);},vorn(g,w,h,z,t,c){teile(g,w,h,t,c,{n:20,v:[2,-5],c:['#b4ff8a','#7cf0e0','#d0a0ff'],blink:.8,z:[1,1,2]});nebel(g,w,h-34,t,'#1c6a60',5,.28,c*1.2);}},
  {hinten(g,w,h,z,t,c){schwarm(g,w,t,c,'#4a1c28',{y:z*.42,n:3,schlag:2.4,alle:21,dauer:14});nebel(g,w,z-22,t,'#ffb45c',9,.25,c*.3);},boden(g,w,h,z,t,c){glanz(g,w,z+4,h-8,t,c,'#fff0b0',9);},vorn(g,w,h,z,t,c){boeen(g,w,z,h,t,c);teile(g,w,h,t,c,{n:18,v:[46,3],c:['#ffd890','#e8a85a'],y0:z*.8,z:[1,.5],a:.7});}},
  {hinten(g,w,h,z,t,c){rauch(g,w,z,t,c,'#1a0c14');meteor(g,w,z,t,'#ff8a3c');},boden(){},vorn(g,w,h,z,t,c){teile(g,w,h,t,c,{n:26,v:[4,-19],c:['#ff9a3c','#ffd45c','#ff5a2c'],wob:7,z:[1,1,1.5],blink:1.1});teile(g,w,h,t,c,{n:10,v:[-3,7],c:'#6a5a64',k:9,a:.6});}},
  {hinten(g,w,h,z,t,c){polar(g,w,z,t);teile(g,w,z,t,c,{n:22,v:[-4,9],c:'#a8c8f0',par:.2,z:[.5,1],a:.6,k:4});},boden(g,w,h,z,t,c){glanz(g,w,z+4,h-6,t,c,'#f0ffff',14);},vorn(g,w,h,z,t,c){nebel(g,w,h-30,t,'#c8e8ff',16,.16,c*1.2);teile(g,w,h,t,c,{n:44,v:[-9,21],c:['#ffffff','#e0f0ff'],wob:8,z:[1,1.4,1,1.8],a:.9});}},
  {hinten(g,w,h,z,t,c){wolken(g,w,t,c,'#4a4478','#2e2856',2,z*.2,z*.25,3,.45);schwarm(g,w,t,c,'#0c0818',{y:z*.4,fled:1,n:5,schlag:11,alle:14,dauer:7});nebel(g,w,z-20,t,'#7a88c0',4,.32,c*.35);},boden(g,w,h,z,t,c){nebel(g,w,z+34,t,'#6a78b0',-5,.15,c,1);},vorn(g,w,h,z,t,c){irrlicht(g,w,z,h,t,c,'#6cf0c8',3);nebel(g,w,h-32,t,'#5a6aa8',7,.3,c*1.2);}},
  {hinten(g,w,h,z,t,c){wolken(g,w,t,c,'#ffd0dc','#f0a8c8',2,z*.25,z*.2,1.6,.45);schwarm(g,w,t,c,'#5a2c54',{y:z*.36,n:4,alle:23});},boden(g,w,h,z,t,c){schatten(g,w,z,h,t,c);},vorn(g,w,h,z,t,c){teile(g,w,h,t,c,{n:30,v:[-11,12],c:['#ffd0e2','#ff8cb4','#fff4f8'],wob:12,wf:1.1,blatt:1});teile(g,w,h,t,c,{n:6,v:[1,-2],c:'#ffe08a',k:5,y0:z,blink:.9});}},
  {hinten(g,w,h,z,t,c){strahlen(g,w,z,t,'#fff6c8',4,.12,c);wolken(g,w,t,c,'#ffffff','#d8ecff',4,z*.3,z*.45,4,.7);schwarm(g,w,t,c,'#5a7ab0',{y:z*.3,n:6});},boden(g,w,h,z,t,c){schatten(g,w,z,h,t,c);glanz(g,w,z+4,h-8,t,c,'#ffe890',8);},vorn(g,w,h,z,t,c){nebel(g,w,h-24,t,'#ffffff',8,.3,c*1.2);teile(g,w,h,t,c,{n:12,v:[5,-4],c:['#fff3b0','#ffffff'],kreuz:1,blink:.8});}},
  {hinten(g,w,h,z,t,c){strahlen(g,w,z,t,'#c890ff',3,.08,c);glanz(g,w,z*.25,z-8,t,c,'#f8d8ff',14,.45);},boden(g,w,h,z,t,c){glanz(g,w,z+5,h-8,t,c,'#9cf4ff',10);tropfen(g,w,z,h,t,c);},vorn(g,w,h,z,t,c){teile(g,w,h,t,c,{n:18,v:[1,-4],c:['#d8a0ff','#8cf0ff'],blink:.7,kreuz:1});}},
  {hinten(g,w,h,z,t,c){strahlen(g,w,z,t,'#a8b8ff',3,.1,c);},boden(g,w,h,z,t,c){glanz(g,w,z+5,h-8,t,c,'#ffd88a',7);},vorn(g,w,h,z,t,c){teile(g,w,h,t,c,{n:12,v:[2,-9],c:['#ffc860','#ff9a3c'],blink:1});teile(g,w,h,t,c,{n:10,v:[1,1],c:'#a8a0d0',k:6,a:.4,z:[.5,1]});}}];
/* ---------- Zeichnen. g steht in Einheiten, ganzzahlig vergrößert. cam = Weg der Kamera in Einheiten ---------- */
function weltMass(g,h){const S=Math.abs(g.getTransform().a||1),z0=h-bodenH(h),ex=1;return{S,z0,z:Math.max(1,Math.round(S/2))};}
function weltHinten(g,i,w,h,cam=0,t=-1){i=wNr(i);const B=buehne(i);if(!B)return;const{S,z0,z}=weltMass(g,h),L=t>=0?LEBEN[i]:null,Y=Math.round(z0*S),alt=g.getTransform(),fein=()=>{g.imageSmoothingEnabled=z<1;g.imageSmoothingQuality='high';},roh=()=>{g.setTransform(1,0,0,1,0,0);fein();},ein=()=>{g.setTransform(alt);LS=S;};
  const p=PULS[i],gl=p&&t>=0&&!OPT.wenig?p[1]+(p[2]-p[1])*(.5+.5*Math.sin(t*p[0]))*(i===10?.8+.2*Math.sin(t*6.7):1):0,hell=(im,ox,y)=>{if(!im||gl<=0)return;g.globalCompositeOperation='lighter';g.globalAlpha=gl;kachel(g,im,ox,y,z);g.globalAlpha=1;g.globalCompositeOperation='source-over';};
  roh();const yf=Y+Math.round(5*S)-Math.round(B.f.height*z);kachel(g,B.f,cam*.12*S+60*S,yf,z);hell(B.fh,cam*.12*S+60*S,yf);if(L){ein();L.hinten(g,w,h,z0,t,cam);roh();}
  kachel(g,B.b,cam*S,Y,z);hell(B.bh,cam*S,Y);if(L){ein();L.boden(g,w,h,z0,t,cam);roh();}
  // Am Horizont liegt der Boden im Schatten, zum Betrachter hin wird er heller
  g.fillStyle='#0a0818';for(let k=0;k<6;k++){g.globalAlpha=.075;g.fillRect(0,Y,g.canvas.width,Math.round((26-k*4)*S));}g.globalAlpha=1;
  if(B.m){const ym=Y+Math.round(7*S)-Math.round(B.m.height*z),ox=cam*.5*S+20*S;kachel(g,B.m,ox,ym,z);hell(B.mh,ox,ym);}
  g.setTransform(alt);g.imageSmoothingEnabled=false;}
function weltVorn(g,i,w,h,cam=0,t=-1){i=wNr(i);const B=buehne(i);if(!B)return;const{S,z0,z}=weltMass(g,h),alt=g.getTransform();LS=S;if(t>=0)LEBEN[i].vorn(g,w,h,z0,t,cam);
  if(B.v){g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=z<1;const H=Math.round(B.v.height*z),y=Math.round(h*S)-H+Math.round(5*S),ox=cam*1.25*S;
    if(t>=0&&!OPT.wenig){const s=Math.sin(t*1.1),n=3,hh=B.v.height;for(let k=0;k<n;k++){const a=Math.floor(hh*k/n),b=Math.floor(hh*(k+1)/n),W=Math.round(B.v.width*z),ya=y+Math.round(a*z),yb=y+Math.round(b*z),dx=Math.round(s*(n-1-k)*S*.35);let x=-(((Math.round(ox)%W)+W)%W)-W;for(;x<g.canvas.width+W;x+=W)g.drawImage(B.v,0,a,B.v.width,b-a,x+dx,ya,W,yb-ya);}}else kachel(g,B.v,ox,y,z);
    g.setTransform(alt);g.imageSmoothingEnabled=false;}}
// Ruhiges Standbild für Menüs, Portal und Ritual. e = Bildpunkte je Einheit
function drawScene(i,w,h,e=1,cam=0){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#171030';g.fillRect(0,0,w,h);g.setTransform(e,0,0,e,0,0);weltHinten(g,i,w/e,h/e,cam);g.setTransform(1,0,0,1,0,0);return c;}
function szene(g,i,w,h){weltHinten(g,i,w,h);}
// Boss-Stufen: dunkler Rand in der Farbe des Gegners
const BR={};function bossRand(g,w,h,c){const k=c+w+'_'+h;let b=BR[k];if(!b){for(const q in BR)delete BR[q];b=BR[k]=document.createElement('canvas');b.width=w;b.height=h;const q=b.getContext('2d');for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const u=Math.abs(x-w/2)/(w/2),v=Math.abs(y-h/2)/(h/2),d=u*u*.75+v*v*.7,s=Math.floor(Math.max(0,d-.42)*7+((x/3+y/3)%2)*.5)/7;if(s<=0)continue;q.globalAlpha=Math.min(.7,s*.95);q.fillStyle=c;q.fillRect(x,y,3,3);}}g.drawImage(b,0,0);}
