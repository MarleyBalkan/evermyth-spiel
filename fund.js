/* Fundszene der Secret-Ausrüstung, knapp 5 Sekunden, im Stil der Secret-Helden: Jedes Teil hat seinen eigenen gemalten Ort (fx/ort_*.webp) mit Altar.
   Splitter des Titans fliegen auf den Altar und werden zum versteinerten Teil, Blitze reißen es auf, der Stein platzt ab, das Teil steigt in Farbe auf. Antippen überspringt.
   Bilder aus mal19.py + bau19.py, hier werden sie nur bewegt. Raster: Fläche 216 breit, das Teil in Pixeln der Größe 2 wie die Helden */
const Fund=(()=>{
  let an=false,ende=null,cv=null;const W=216,G=128,LANDET=.95,SCHLAG=[1.25,1.65,2.0],BRICHT=2.3,ENDE=5;
  const FA={mond:['#1c1038','#8a6cf0','#d6c8ff'],orakel:['#06262e','#23b8c8','#b4fff6'],mantel:['#0c1444','#4a68f0','#c4d2ff'],spiegel:['#2a1040','#c85cf0','#d0fbff']};
  const weich=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);},zf=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5;return x-Math.floor(x);},cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;return[c,x];};
  function schluss(){if(!an)return;an=false;cv?.remove();cv=null;const f=ende;ende=null;f&&f();}
  // Versteinerte Fassung des Teils und die Wege der Risse darin
  function stein(im){const[c,x]=cvs(G,G),mal=()=>x.drawImage(im,0,0,G,G);mal();x.globalCompositeOperation='saturation';x.fillStyle='#777';x.fillRect(0,0,G,G);x.globalCompositeOperation='multiply';x.fillStyle='#a3a1b6';x.fillRect(0,0,G,G);x.globalCompositeOperation='source-over';x.globalAlpha=.35;x.fillStyle='#77758c';x.fillRect(0,0,G,G);x.globalAlpha=1;x.fillStyle='#5c5a70';for(let i=0;i<150;i++)x.fillRect(Math.floor(zf(i,61)*64)*2,Math.floor(zf(i,62)*64)*2,2,2);x.globalCompositeOperation='destination-in';mal();x.globalCompositeOperation='source-over';
    const R=[];for(let k=0;k<12;k++){let X=32+(zf(k,3)-.5)*14,Y=32+(zf(k,4)-.5)*14,a=k*.52+zf(k,5);for(let n=0;n<44;n++){a+=(zf(n,65+k)-.5)*1.3;X+=Math.cos(a);Y+=Math.sin(a);R.push([Math.round(X)*2,Math.round(Y)*2,n]);}}return{c,R};}
  async function play(k,fertig){if(an)return;an=true;ende=fertig;const d=SECTEIL[k],C=FA[k],mein=cv=document.createElement('canvas');cv.id='fund';cv.setAttribute('role','img');cv.setAttribute('aria-label',d.n+' gefunden');cv.onclick=schluss;document.querySelector('#app,body').append(cv);
    let ort,teil;try{[ort,teil]=await Promise.all([window.bild(`fx/ort_${k}.webp`),window.bild('fx/fund.png')]);}catch(e){return schluss();}if(mein!==cv)return;{const[c,x]=cvs(64,64);x.drawImage(teil,-64*Object.keys(FA).indexOf(k),0);teil=c;}
    const r=cv.getBoundingClientRect(),H=Math.round(W*r.height/r.width),K=Math.max(1,Math.round(r.width*Math.min(3,window.devicePixelRatio||1)/W));cv.width=W*K;cv.height=H*K;const g=cv.getContext('2d');
    // Der Ort füllt den Bildschirm, die Altarplatte (d.y, Anteil der Bildhöhe) bleibt sichtbar
    const m=Math.max(W/ort.width,H/ort.height),oh=ort.height*m,oy=Math.round(Math.max(H-oh,Math.min(0,H*.72-oh*ALTAR[k]))),B=Math.round(oy+oh*ALTAR[k]),X=W/2;
    const[OC,ox]=cvs(W,H+16);ox.drawImage(ort,(W-ort.width*m)/2,oy,ort.width*m,oh);ox.drawImage(OC,0,H-1,W,1,0,H,W,16);
    const S=stein(teil),[SC,sx]=cvs(G,G),[WC,wx]=cvs(G,G);wx.drawImage(teil,0,0,G,G);wx.globalCompositeOperation='source-in';wx.fillStyle='#fff';wx.fillRect(0,0,G,G);
    // Tiefster Punkt des Teils: so steht es auf dem Altar und schwebt nicht
    const q=S.c.getContext('2d').getImageData(0,0,G,G).data;let tief=G;for(let y=G-1;y>0;y--){let n=0;for(let x=0;x<G;x++)if(q[(y*G+x)*4+3])n++;if(n>3){tief=y+1;break;}}
    // 8 x 8 Brocken des versteinerten Teils, sie fliegen erst zusammen und platzen später ab
    const Z=16,T=[];for(let j=0;j<8;j++)for(let i=0;i<8;i++){let n=0;for(let y=0;y<Z;y+=2)for(let x=0;x<Z;x+=2)if(q[((j*Z+y)*G+i*Z+x)*4+3])n++;if(n>2)T.push({i,j,a:zf(i,j)*6.28,s:zf(i,j+9)});}
    let t=0,last=0,blitz=0,ruck=0,P=[];const kl={},einmal=(q,f)=>{if(!kl[q]){kl[q]=1;f();}},ton=(q,v)=>window.Klang?Klang.play(q,{v}):0;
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
      SCHLAG.forEach((s,i)=>{if(t>=s)einmal('b'+i,()=>{blitz=.3;ruck=7+i*2;ton('krit',.7+i*.1);ton('wucht',.5);funke(X,ty+G*.4,34+i*14,150,['#8c8a9e',C[2],'#ffffff'],50,240);});});
      if(frei>=0){einmal('auf',()=>{blitz=1;ruck=10;ton('tod_boss',.8);ton('enthuellt',.9);ton('legendaer',1);funke(X,ty+G/2,110,210,undefined,60,120);});
        const h=ty-Math.round(16*weich(frei/.7))-(frei>.7?Math.round(Math.sin((frei-.7)*2.2)*2):0);
        g.drawImage(teil,X-G/2,h,G,G);const w=1-weich((frei-.08)/.4);if(w>0){g.globalAlpha=w;g.drawImage(WC,X-G/2,h);g.globalAlpha=1;}
        if(frei<.75)for(const p of T){const vx=(p.i-3.5)*Z*(1.5+p.s*2.4),vy=-70-p.s*170+(p.j-4)*10;g.globalAlpha=frei>.5?(.75-frei)/.25:1;g.drawImage(S.c,p.i*Z,p.j*Z,Z,Z,Math.round(X-G/2+p.i*Z+vx*frei),Math.round(ty+p.j*Z+vy*frei+430*frei*frei),Z,Z);}g.globalAlpha=1;
        if(Math.random()<dt*26)P.push({x:X+(Math.random()-.5)*W*.8,y:B+10-Math.random()*40,vx:0,vy:-22-Math.random()*30,g:0,l:1.6,t:0,c:Math.random()<.4?'#ffffff':C[2],s:2});}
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

/* Halle der Wächter: Ein Kokon liegt auf dem Steinaltar (fx/orte27.webp), pulsiert, bekommt Risse und bricht auf. Der erste Riss ist immer blau, der zweite verrät die Seltenheit in ihrer Farbe.
   Dann steht der Wächter als Umriss da, danach in Farbe. Vor einem Legendären wird es dunkel und still. weckt: statt des Kokons zerspringt die fertige Statue des Steinwolfs.
   Antippen = weiter, der Knopf „Überspringen“ beendet alles. L = Ergebnisse aus wZiehen. Kokons und Statue liegen auf fx/wesen.png (WB in ritual.js), gebaut von werkzeuge/kokon27.py */
const Brut=(()=>{
  const W=240,ALT=.727,ART={1:['blau','#4ab8ff','#d8f4ff'],2:['vio','#c26cff','#f0dcff'],3:['gold','#ffb92e','#fff2c8']};
  let an=false,cv=null,kn=null,fert=null;
  const schluss=()=>{if(!an)return;an=false;cv?.remove();kn?.remove();cv=kn=null;const f=fert;fert=null;f&&f();};
  const weich=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x)),fl=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
  async function play(L,o={},fertig){if(an||!L.length)return;an=true;fert=fertig;const mein=cv=document.createElement('canvas');cv.id='fund';cv.setAttribute('role','img');cv.setAttribute('aria-label',o.weckt?'Der Steinwolf erwacht':'Ein Kokon bricht auf');
    const ziel=document.querySelector('#handy')||document.body;ziel.append(cv);kn=document.createElement('button');kn.className='btn sm grau';kn.id='brutweg';kn.textContent='Überspringen';kn.onclick=e=>{e.stopPropagation();schluss();};ziel.append(kn);
    const figs=L.map(q=>'w_'+q.id+(q.plus>=3?'_z':''));need(figs);let ort;try{ort=await window.bild('fx/orte27.webp');for(let i=0;i<80&&!(WB.kokon&&figs.every(f=>SHEET[bildId(f)]?.im));i++)await new Promise(r=>setTimeout(r,50));}catch(e){return schluss();}if(mein!==cv)return;
    const r=cv.getBoundingClientRect(),H=Math.round(W*r.height/r.width),K=Math.max(1,Math.round(r.width*Math.min(3,window.devicePixelRatio||1)/W));cv.width=W*K;cv.height=H*K;const g=cv.getContext('2d');
    const m=Math.max(1,H/ort.height),oh=ort.height*m,oy=Math.round(Math.max(H-oh,Math.min(0,H*.7-oh*ALT))),B=Math.round(oy+oh*ALT)+5,X=W/2,[OC,ox]=fl(W,H+16);ox.imageSmoothingEnabled=false;ox.drawImage(ort,0,0,240,ort.height,Math.round((W-240*m)/2),oy,Math.round(240*m),Math.round(oh));ox.drawImage(OC,0,H-1,W,1,0,H,W,16);
    const ton=(q,v=.7)=>window.Klang?Klang.play(q,{v}):0,wenig=OPT.wenig,[T1,t1]=fl(W,H);let nr=-1,t=0,last=0,P=[],ruck=0,kl={},ZT=null,q=null;
    const einmal=(k,f)=>{if(!kl[k]){kl[k]=1;f();}},stoff=n=>WB[n]?.im,funke=(x,y,n,v,F,auf=40,ge=150)=>{if(wenig)n=Math.ceil(n*.4);for(let i=0;i<n;i++){const w=Math.random()*6.28,s=v*(.25+Math.random());P.push({x,y,vx:Math.cos(w)*s,vy:Math.sin(w)*s-auf,g:ge,l:.4+Math.random()*.9,t:0,c:F[i%F.length],s:Math.random()<.4?3:2});}};
    // Stücke eines Bildes: 8 x 8 Pixel große Brocken, sie fliegen beim Aufbrechen weg
    const brocken=(b,x,y,v)=>{const d=b.getContext('2d').getImageData(0,0,b.width,b.height).data;for(let j=0;j<b.height;j+=8)for(let i=0;i<b.width;i+=8){const k=(Math.min(b.height-1,j+4)*b.width+Math.min(b.width-1,i+4))*4;if(!d[k+3])continue;const dx=i+4-b.width/2,dy=j+4-b.height*.6,l=Math.hypot(dx,dy)||1;P.push({b,sx:i,sy:j,x:x+i,y:y+j,vx:dx/l*v*(.5+Math.random()),vy:dy/l*v*(.5+Math.random())-60,g:300,l:.7+Math.random()*.5,t:0});}};
    const text=(s,x,y,p,c)=>{g.font=`${Math.round(p*K)}px "Evermyth",monospace`;g.textAlign='center';const b=g.measureText(s).width,z=W*.94*K;if(b>z)g.font=`${Math.floor(p*K*z/b)}px "Evermyth",monospace`;g.lineWidth=K*2.4;g.lineJoin='round';g.strokeStyle='#0a0814';g.strokeText(s,Math.round(x*K),Math.round(y*K));g.fillStyle=c;g.fillText(s,Math.round(x*K),Math.round(y*K));};
    const naechst=()=>{if(++nr>=L.length)return schluss();q=L[nr];t=0;kl={};P=[];ruck=0;const v=L.length>1&&q.r<3?.62:1,R1=(o.weckt?1.3:1.5)*v,R2=R1+.75*v,D=q.r>2?R2+.7:0,BR=D?D+1.5:R2+.85*v;ZT={v,R1,R2,D,BR,FARBE:BR+.55*(v<1?.8:1)};};naechst();
    const klick=()=>{if(!ZT)return;if(t<ZT.FARBE+.15){if(t<ZT.BR)t=ZT.BR;else t=ZT.FARBE;}else naechst();};cv.onclick=klick;
    const figur=(z,x,y,hell)=>{const id=figs[nr];g.save();if(z<1){t1.setTransform(1,0,0,1,0,0);t1.globalCompositeOperation='source-over';t1.clearRect(0,0,W,H);t1.imageSmoothingEnabled=false;putFig(t1,id,'idle',.1,x,y,0,0,1/U);t1.globalCompositeOperation='source-in';t1.fillStyle=ART[q.r][1];t1.fillRect(0,0,W,H);for(const[a,b]of[[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,1],[-1,1],[1,-1]])g.drawImage(T1,a,b);t1.fillStyle='#05060c';t1.fillRect(0,0,W,H);g.drawImage(T1,0,0);}
      else{putFig(g,id,hell>0?'ult':'idle',hell>0?.55:(t*.3)%1,x,y,0,0,1/U);if(hell>0){g.globalAlpha=hell;putFig(g,id,'ult',.55,x,y,0,1,1/U);}}g.restore();};
    function bild(jetzt){if(mein!==cv)return;requestAnimationFrame(bild);const dt=Math.min(.05,last?(jetzt-last)/1000:0);last=jetzt;t+=dt;ruck=Math.max(0,ruck-dt*12);const Z=ZT,A=ART[q.r],B1=ART[1],frei=t-Z.BR,n=nr;
      g.setTransform(K,0,0,K,0,wenig?0:Math.round(Math.sin(t*50)*ruck*K));g.imageSmoothingEnabled=false;g.globalAlpha=1;g.drawImage(OC,0,0);
      const dunkel=Z.D&&t>Z.D-.5&&frei<0?weich((t-Z.D+.5)/.5)*.93:frei<0?.12:frei<.9&&Z.D?.4*(1-frei/.9):0;if(dunkel){g.fillStyle=`rgba(4,3,10,${dunkel})`;g.fillRect(0,-9,W,H+18);}
      if(frei<0){ // Kokon oder Statue
        const p=Z.D&&t>Z.D-.2?0:Math.max(0,Math.sin((t%(.62*Z.v+.1))/(.62*Z.v+.1)*Math.PI)**6),im=o.weckt?stoff('statue4'):stoff(t<Z.R1?'kokon':t<Z.R2?'k_blau_1':`k_${A[0]}_2`),s=ruck>.2&&!wenig?Math.round(Math.sin(t*70)*Math.min(2,ruck)):0;
        einmal('herz'+Math.floor(t/(.62*Z.v+.1)),()=>{if(!Z.D||t<Z.D-.3)ton('wucht',.28);});
        if(im){const x=Math.round(X-im.width/2)+s,y=Math.round(B-im.height+4);if(!(Z.D&&t>Z.D)){g.globalAlpha=.55;g.fillStyle='#05060c';g.fillRect(x+8,B+1,im.width-16,4);g.globalAlpha=1;}g.drawImage(im,x,y);
          if(p>.05){g.globalCompositeOperation='lighter';g.globalAlpha=p*(t<Z.R1?.35:.6);g.drawImage(im,x,y);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
          if(Z.D&&t>Z.D-.5){g.globalAlpha=weich((t-Z.D+.5)/.5)*.9;g.fillStyle='#04030a';g.fillRect(x-2,y-2,im.width+4,im.height+8);g.globalAlpha=.25+.3*Math.max(0,Math.sin((t-Z.D)*4.2));g.globalCompositeOperation='lighter';g.drawImage(im,x,y);g.globalCompositeOperation='source-over';g.globalAlpha=1;}}
        if(t>=Z.R1)einmal('r1',()=>{ruck=o.weckt?5:4;ton('krit',.7);funke(X,B-38,16,70,[B1[1],B1[2],'#8a8aa8']);});
        if(t>=Z.R2)einmal('r2',()=>{ruck=7;ton('krit',.9);ton('wucht',.6);if(q.r>1)ton('magie_licht',.6);funke(X,B-38,30,100,[A[1],A[2],'#ffffff']);if(Z.D&&window.Klang)Klang.duck(3.2);});
        if(t>=Z.R2&&!(Z.D&&t>Z.D-.4)&&!wenig&&Math.random()<.5)funke(X+(Math.random()-.5)*40,B-20-Math.random()*50,1,20,[A[1],A[2]],50,-20);}
      else{einmal('auf',()=>{const im=o.weckt?stoff('statue4'):stoff(`k_${A[0]}_2`);if(im)brocken(im,Math.round(X-im.width/2),Math.round(B-im.height+4),130);ruck=q.r>2?10:7;ton('tod_boss',.6);ton('enthuellt',.8);if(q.r>2)ton('legendaer',.9);funke(X,B-40,q.r>2?120:60,q.r>2?170:120,[A[1],A[2],'#ffffff']);});
        const ab=Z.FARBE-Z.BR,schale=o.weckt?null:stoff(`k_${A[0]}_o`),F=FIG[bildId(figs[n])],mx=X+Math.round(F.ax-F.x-F.b/2),hoch=Math.round((1-weich(frei/ab))*-16),yy=B+(F.s?-8+Math.round(Math.sin(t*1.5)*2):0)-hoch;
        // Lichtstrahl von oben, bei Legendären breiter
        g.globalAlpha=.34*Math.min(1,frei*4)*(frei>ab?.7+.15*Math.sin(t*2):1);g.fillStyle=A[1];const br=q.r>2?58:40;g.fillRect(X-br,0,br*2,B);g.fillStyle=A[2];g.fillRect(X-br*.55,0,br*1.1,B);g.globalAlpha=1;
        if(t<Z.FARBE)figur(0,mx,yy);else{einmal('farbe',()=>{ton(q.r>2?'ulti_licht':'heilung',.7);funke(X,B-46,50,130,[A[1],A[2],'#ffffff']);if(schale)brocken(schale,Math.round(X-schale.width/2),B-schale.height+6,90);ruck=4;});figur(1,mx,yy,Math.max(0,1-(t-Z.FARBE)/.3)*.8);}
        if(schale&&t<Z.FARBE)g.drawImage(schale,Math.round(X-schale.width/2),B-schale.height+6);
        if(frei<.13){g.globalAlpha=1-frei/.13;g.fillStyle=wenig?A[2]:'#ffffff';g.fillRect(0,-9,W,H+18);g.globalAlpha=1;}
        if(t>Z.FARBE&&!wenig&&Math.random()<.35)P.push({x:X+(Math.random()-.5)*120,y:B+4,vx:0,vy:-30-Math.random()*30,g:0,l:1.3,t:0,c:Math.random()<.4?'#ffffff':A[1],s:2});}
      P=P.filter(p=>(p.t+=dt)<p.l);for(const p of P){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=p.t>p.l*.7?(p.l-p.t)/(p.l*.3):1;if(p.b)g.drawImage(p.b,p.sx,p.sy,8,8,Math.round(p.x),Math.round(p.y),8,8);else{g.fillStyle=p.c;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s);}}g.globalAlpha=1;
      g.setTransform(1,0,0,1,0,0);if(L.length>1)text(`${nr+1} von ${L.length}`,X,H*.075,12,'#cfc8ea');
      if(t>Z.FARBE+.2){const D=WAECHTER[q.id],y=Math.round(H*.83);g.globalAlpha=Math.min(1,(t-Z.FARBE-.2)/.2);g.fillStyle='rgba(6,5,14,.8)';g.fillRect(0,(y-24)*K,W*K,62*K);g.fillStyle=A[1];g.fillRect(0,(y-25)*K,W*K,K);g.fillRect(0,(y+38)*K,W*K,K);
        text(D.name.toUpperCase(),X,y,21,'#ffffff');text(RAR[q.r].name,X,y+14,11,RAR[q.r].t);text(o.weckt?'Er ist erwacht':q.neu?'Neu in der Halle':q.plus===3?'Stärke +3 und ein neues Aussehen':q.plus?`Stärke +${q.plus}`:`Schon auf +5: ${q.bruch} Bruchstücke`,X,y+30,13,q.neu||o.weckt?'#8df59a':'#ffe08a');g.globalAlpha=1;}
      if(L.length>1&&t>Z.FARBE+(q.r>2||q.neu?2.4:1.15))naechst();}
    requestAnimationFrame(bild);}
  return{play,get an(){return an;},ende:schluss};})();
