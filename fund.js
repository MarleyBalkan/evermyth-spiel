/* Fundszene der Secret-Ausrüstung, knapp 5 Sekunden, im Stil der Secret-Helden: Jedes Teil hat seinen eigenen gemalten Ort (fx/ort_*.webp) mit Altar.
   Splitter des Titans fliegen auf den Altar und werden zum versteinerten Teil, Blitze reißen es auf, der Stein platzt ab, das Teil steigt in Farbe auf. Antippen überspringt.
   Bilder aus mal19.py + bau19.py, hier werden sie nur bewegt. Raster: Fläche 216 breit, das Teil in Pixeln der Größe 2 wie die Helden */
const Fund=(()=>{
  let an=false,ende=null,cv=null;const W=216,G=128,LANDET=.95,SCHLAG=[1.25,1.65,2.0],BRICHT=2.3,ENDE=5;
  const FA={mond:['#1c1038','#8a6cf0','#d6c8ff'],orakel:['#06262e','#23b8c8','#b4fff6'],mantel:['#0c1444','#4a68f0','#c4d2ff'],spiegel:['#2a1040','#c85cf0','#d0fbff']};
  const weich=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);},zf=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5;return x-Math.floor(x);},cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;return[c,x];};
  function schluss(){if(!an)return;an=false;cv?.remove();cv=null;const f=ende;ende=null;f&&f();}
  // Der gemalte Blitz (fx/blitz.png, Graustufen) in der Farbe des Teils
  function faerben(im,C){const[c,x]=cvs(im.width,im.height);x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height),p=d.data,h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=h(C[1]),B=h(C[2]);for(let i=0;i<p.length;i+=4){const l=p[i]*p[i+3]/255;if(l<40){p[i+3]=0;continue;}const f=l>190?[255,255,255]:l>110?B:A;p[i]=f[0];p[i+1]=f[1];p[i+2]=f[2];p[i+3]=255;}x.putImageData(d,0,0);return c;}
  // Versteinerte Fassung des Teils und die Wege der Risse darin
  function stein(im){const[c,x]=cvs(G,G),mal=()=>x.drawImage(im,0,0,G,G);mal();x.globalCompositeOperation='saturation';x.fillStyle='#777';x.fillRect(0,0,G,G);x.globalCompositeOperation='multiply';x.fillStyle='#a3a1b6';x.fillRect(0,0,G,G);x.globalCompositeOperation='source-over';x.globalAlpha=.35;x.fillStyle='#77758c';x.fillRect(0,0,G,G);x.globalAlpha=1;x.fillStyle='#5c5a70';for(let i=0;i<150;i++)x.fillRect(Math.floor(zf(i,61)*64)*2,Math.floor(zf(i,62)*64)*2,2,2);x.globalCompositeOperation='destination-in';mal();x.globalCompositeOperation='source-over';
    const R=[];for(let k=0;k<12;k++){let X=32+(zf(k,3)-.5)*14,Y=32+(zf(k,4)-.5)*14,a=k*.52+zf(k,5);for(let n=0;n<44;n++){a+=(zf(n,65+k)-.5)*1.3;X+=Math.cos(a);Y+=Math.sin(a);R.push([Math.round(X)*2,Math.round(Y)*2,n]);}}return{c,R};}
  async function play(k,fertig){if(an)return;an=true;ende=fertig;const d=SECTEIL[k],C=FA[k],mein=cv=document.createElement('canvas');cv.id='fund';cv.setAttribute('role','img');cv.setAttribute('aria-label',d.n+' gefunden');cv.onclick=schluss;document.querySelector('#app,body').append(cv);
    let ort,teil,bl;try{[ort,teil,bl]=await Promise.all([window.bild(`fx/ort_${k}.webp`),window.bild('fx/fund.png'),window.bild('fx/blitz.png')]);}catch(e){return schluss();}if(mein!==cv)return;{const[c,x]=cvs(64,64);x.drawImage(teil,-64*Object.keys(FA).indexOf(k),0);teil=c;}
    const r=cv.getBoundingClientRect(),H=Math.round(W*r.height/r.width),K=Math.max(1,Math.round(r.width*Math.min(3,window.devicePixelRatio||1)/W));cv.width=W*K;cv.height=H*K;const g=cv.getContext('2d');
    // Der Ort füllt den Bildschirm, die Altarplatte (d.y, Anteil der Bildhöhe) bleibt sichtbar
    const m=Math.max(W/ort.width,H/ort.height),oh=ort.height*m,oy=Math.round(Math.max(H-oh,Math.min(0,H*.72-oh*ALTAR[k]))),B=Math.round(oy+oh*ALTAR[k]),X=W/2;
    const[OC,ox]=cvs(W,H+16);ox.drawImage(ort,(W-ort.width*m)/2,oy,ort.width*m,oh);ox.drawImage(OC,0,H-1,W,1,0,H,W,16);
    const blz=faerben(bl,C),bw=bl.width/4,S=stein(teil),[SC,sx]=cvs(G,G),[WC,wx]=cvs(G,G);wx.drawImage(teil,0,0,G,G);wx.globalCompositeOperation='source-in';wx.fillStyle='#fff';wx.fillRect(0,0,G,G);
    // Tiefster Punkt des Teils: so steht es auf dem Altar und schwebt nicht
    const q=S.c.getContext('2d').getImageData(0,0,G,G).data;let tief=G;for(let y=G-1;y>0;y--){let n=0;for(let x=0;x<G;x++)if(q[(y*G+x)*4+3])n++;if(n>3){tief=y+1;break;}}
    // 8 x 8 Brocken des versteinerten Teils, sie fliegen erst zusammen und platzen später ab
    const Z=16,T=[];for(let j=0;j<8;j++)for(let i=0;i<8;i++){let n=0;for(let y=0;y<Z;y+=2)for(let x=0;x<Z;x+=2)if(q[((j*Z+y)*G+i*Z+x)*4+3])n++;if(n>2)T.push({i,j,a:zf(i,j)*6.28,s:zf(i,j+9)});}
    let t=0,last=0,blitz=0,ruck=0,P=[],BL=[];const kl={},einmal=(q,f)=>{if(!kl[q]){kl[q]=1;f();}},ton=(q,v)=>window.Klang?Klang.play(q,{v}):0;
    const funke=(x,y,n,v,F=[C[1],C[2],'#ffffff'],auf=40,ge=140)=>{for(let i=0;i<n;i++){const w=Math.random()*6.28,q=v*(.25+Math.random());P.push({x,y,vx:Math.cos(w)*q,vy:Math.sin(w)*q-auf,g:ge,l:.4+Math.random()*.9,t:0,c:F[i%F.length],s:Math.random()<.35?3:2});}};
    const schrift=(s,x,y,p,c,w=W*.94)=>{g.font=`${Math.round(p*K)}px "Evermyth",monospace`;g.textAlign='center';const b=g.measureText(s).width;if(b>w*K)g.font=`${Math.floor(p*K*w*K/b)}px "Evermyth",monospace`;g.lineWidth=K*2;g.lineJoin='round';g.strokeStyle='#0a0814';g.strokeText(s,Math.round(x*K),Math.round(y*K));g.fillStyle=c;g.fillText(s,Math.round(x*K),Math.round(y*K));};
    const zeilen=(s,p)=>{g.font=`${Math.round(p*K)}px "Evermyth",monospace`;const z=[''];for(const w of s.split(' ')){const n=(z.at(-1)+' '+w).trim();if(g.measureText(n).width>W*.92*K&&z.at(-1))z.push(w);else z[z.length-1]=n;}return z;},text=zeilen(d.d,10);
    function bild(jetzt){if(mein!==cv)return;requestAnimationFrame(bild);const dt=Math.min(.05,last?(jetzt-last)/1000:0);last=jetzt;t+=dt;blitz=Math.max(0,blitz-dt*3);ruck=Math.max(0,ruck-dt*14);
      const n=SCHLAG.filter(s=>t>=s).length,frei=t-BRICHT,ty=B-tief+2;
      g.setTransform(K,0,0,K,0,OPT.wenig?0:Math.round(Math.sin(t*55)*ruck)*K);g.imageSmoothingEnabled=false;g.drawImage(OC,0,0);
      // Dunkelheit weicht mit jedem Blitz ein Stück, beim Aufbrechen ist der Ort ganz hell
      const dunkel=frei>0?0:Math.max(0,.84-.16*n-blitz*.4);if(dunkel){g.fillStyle=`rgba(5,4,14,${dunkel})`;g.fillRect(0,-9,W,H+18);}
      if(t<LANDET){einmal('zug',()=>ton('magie_licht',.6));g.fillStyle='#000';if(t<.2){g.globalAlpha=1-t/.2;g.fillRect(0,-9,W,H+18);g.globalAlpha=1;}
        // Splitter des Titans ziehen in einer Bahn heran und setzen sich zusammen
        for(const p of T){const e=weich((t-.05-p.s*.3)/.55),R=(1-e)*(120+p.s*90),w=p.a+(1-e)*2.2,x=X-G/2+p.i*Z+Math.cos(w)*R,y=ty+p.j*Z+Math.sin(w)*R*.8-(1-e)*70;g.drawImage(S.c,p.i*Z,p.j*Z,Z,Z,Math.round(x),Math.round(y),Z,Z);if(e<.98){g.fillStyle=C[1];g.fillRect(Math.round(x+6),Math.round(y+6),3,3);g.fillStyle='#fff';g.fillRect(Math.round(x+7),Math.round(y+7),1,1);}}}
      else if(frei<0){einmal('da',()=>{ton('wucht',.8);ruck=5;funke(X,B,34,90,['#8c8a9e','#5c5a70','#3c3a4c'],30,260);});
        const e=(t-SCHLAG[0])/(BRICHT-SCHLAG[0]),L=n*12+Math.max(0,e)*10,zit=e>.6&&!OPT.wenig?(Math.floor(t*30)%2?1:-1):0;sx.globalCompositeOperation='source-over';sx.clearRect(0,0,G,G);sx.drawImage(S.c,0,0);if(n){sx.globalCompositeOperation='source-atop';for(const[x,y,i]of S.R)if(i<L){sx.fillStyle=i<L-12?'#ffffff':C[2];sx.fillRect(x,y,2,2);if(i<L-20){sx.fillStyle=C[1];sx.fillRect(x+2,y,2,2);}}}g.drawImage(SC,X-G/2+zit,ty);}
      SCHLAG.forEach((s,i)=>{if(t>=s)einmal('b'+i,()=>{if(!OPT.wenig)BL.push({n:i,t:0,x:X+[-16,18,0][i]});blitz=OPT.wenig?.3:.8;ruck=5+i;ton('krit',.7+i*.1);ton('wucht',.5);funke(X,ty+G*.4,22+i*8,120,['#8c8a9e',C[2],'#ffffff'],50,240);});});
      if(frei>=0){einmal('auf',()=>{blitz=1;ruck=10;ton('tod_boss',.8);ton('enthuellt',.9);ton('legendaer',1);funke(X,ty+G/2,110,210,undefined,60,120);});
        const h=ty-Math.round(16*weich(frei/.7))-(frei>.7?Math.round(Math.sin((frei-.7)*2.2)*2):0);
        g.drawImage(teil,X-G/2,h,G,G);const w=1-weich((frei-.08)/.4);if(w>0){g.globalAlpha=w;g.drawImage(WC,X-G/2,h);g.globalAlpha=1;}
        if(frei<.75)for(const p of T){const vx=(p.i-3.5)*Z*(1.5+p.s*2.4),vy=-70-p.s*170+(p.j-4)*10;g.globalAlpha=frei>.5?(.75-frei)/.25:1;g.drawImage(S.c,p.i*Z,p.j*Z,Z,Z,Math.round(X-G/2+p.i*Z+vx*frei),Math.round(ty+p.j*Z+vy*frei+430*frei*frei),Z,Z);}g.globalAlpha=1;
        if(Math.random()<dt*26)P.push({x:X+(Math.random()-.5)*W*.8,y:B+10-Math.random()*40,vx:0,vy:-22-Math.random()*30,g:0,l:1.6,t:0,c:Math.random()<.4?'#ffffff':C[2],s:2});}
      for(const q of BL){q.t+=dt;if(q.t<.16||q.t>.22&&q.t<.3){const h=ty+G*.45;g.drawImage(blz,q.n*bw,0,bw,bl.height,Math.round(q.x-bw/2),-4,bw,h+4);}}
      P=P.filter(p=>(p.t+=dt)<p.l);for(const p of P){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;g.globalAlpha=Math.min(1,(p.l-p.t)*4);g.fillStyle=p.c;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s);}g.globalAlpha=1;
      if(frei>=0&&frei<.07&&!OPT.wenig){g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,-9,W,H+18);g.globalCompositeOperation='source-over';}
      else if(blitz>.02){g.globalAlpha=Math.min(.75,blitz*(OPT.wenig?.3:.6));g.fillStyle=C[2];g.fillRect(0,-9,W,H+18);g.globalAlpha=1;}
      // Schrift und Namensband wie bei den Helden
      const u=frei-.35;if(u>0){const e=weich(u/.22),y=Math.round(Math.min(H-70,Math.max(B+26,H*.79))),rx=Math.round((1-e)*W);g.setTransform(K,0,0,K,0,0);g.fillStyle='#0a0814';g.fillRect(rx,y-3,W,34);g.fillStyle=C[1];g.fillRect(rx,y,W,28);g.fillStyle=C[0];g.fillRect(rx,y+3,W,22);g.fillStyle=C[1];g.globalAlpha=.5;for(let i=0;i<4;i++)g.fillRect(Math.round(rx+(i*61+t*90)%(W+50)-50),y+6+i*5,30,1);g.globalAlpha=1;
        g.setTransform(1,0,0,1,0,0);schrift('SECRET',X,H*.1,25*(1+.6*(1-e)),'#ffffff');schrift(d.n.toUpperCase(),X+rx,y+20,17,'#ffffff');if(u>.4)text.forEach((s,i)=>schrift(s,X,y+44+i*12,10,C[2]));}
      if(t>ENDE)schluss();}
    requestAnimationFrame(bild);}
  const ALTAR={mond:.728,orakel:.757,mantel:.787,spiegel:.725};
  return{play,get an(){return an;},ende:schluss};})();
