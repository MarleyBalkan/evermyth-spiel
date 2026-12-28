/* Fundszene der Secret-Ausrüstung, etwa 4 Sekunden: Der Splittertitan zerbricht, seine Splitter setzen sich zum Ewigen Spiegel zusammen, darin erscheint das Teil. Antippen überspringt sie.
   Alles in einem groben Raster (Fläche 216 breit), die Bilder sind gemalt (fx/spiegel.png aus mal18.py + bau18.py), hier werden nur ihre Stücke bewegt */
const Fund=(()=>{
  let an=false,ende=null,cv=null;const N=34,W=216,BR=180,HO=250;
  const weich=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);},zf=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5;return x-Math.floor(x);},cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const laden=()=>Promise.all([window.bild('fx/spiegel.png'),window.bild('welt/n9.webp')]);
  // Schneidet ein Bild in N zackige Stücke: jeder Punkt gehört zum nächsten Kern
  function stuecke(im){const w=im.width,h=im.height,x0=im.getContext('2d',{willReadFrequently:true}),D=x0.getImageData(0,0,w,h),p=new Uint32Array(D.data.buffer),da=[];for(let i=0;i<p.length;i+=7)if(p[i]>>>24)da.push(i);
    const K=[];for(let k=0;k<N;k++){const i=da[Math.floor((k+zf(k,3)*.8)/N*da.length)];K.push([i%w+(zf(k,5)-.5)*16,Math.floor(i/w)]);}
    const S=K.map(()=>({x0:w,y0:h,x1:0,y1:0,L:[]}));for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){if(!(p[i]>>>24))continue;let b=0,bd=1e9;for(let k=0;k<N;k++){const dx=x-K[k][0],dy=y-K[k][1],d=Math.abs(dx)+Math.abs(dy)+Math.max(Math.abs(dx),Math.abs(dy));if(d<bd){bd=d;b=k;}}const s=S[b];s.L.push(i);s.x0=Math.min(s.x0,x);s.x1=Math.max(s.x1,x);s.y0=Math.min(s.y0,y);s.y1=Math.max(s.y1,y);}
    return S.filter(s=>s.L.length>3).map(s=>{const c=cvs(s.x1-s.x0+1,s.y1-s.y0+1),x=c.getContext('2d'),d=x.createImageData(c.width,c.height),q=new Uint32Array(d.data.buffer);for(const i of s.L)q[(Math.floor(i/w)-s.y0)*c.width+i%w-s.x0]=p[i];x.putImageData(d,0,0);return{c,x:s.x0+c.width/2,y:s.y0+c.height/2};});}
  function schluss(){if(!an)return;an=false;cv?.remove();cv=null;const f=ende;ende=null;f&&f();}
  async function play(k,fertig){if(an)return;an=true;ende=fertig;const d=SECTEIL[k],mein=cv=document.createElement('canvas');cv.id='fund';cv.setAttribute('role','img');cv.setAttribute('aria-label',d.n+' gefunden');cv.onclick=schluss;document.querySelector('#app,body').append(cv);
    let M,bg,teil;try{need(['splittertitan']);[M,bg]=await laden();teil=await window.bild(`gear/${d.slot}_sec.png`);for(let i=0;i<40&&!SHEET[bildId('splittertitan')]?.im;i++)await new Promise(r=>setTimeout(r,50));}catch(e){return schluss();}if(mein!==cv)return;
    const r=cv.getBoundingClientRect(),H=Math.round(W*r.height/r.width),z=Math.min(3,window.devicePixelRatio||1),K=Math.max(1,Math.round(r.width*z/W));cv.width=W*K;cv.height=H*K;const g=cv.getContext('2d');
    const X=W/2,B=Math.round(H*.7),T=cvs(BR,HO),S=cvs(BR,HO),tg=T.getContext('2d',{willReadFrequently:true}),sg=S.getContext('2d',{willReadFrequently:true});tg.imageSmoothingEnabled=sg.imageSmoothingEnabled=false;putFig(tg,'splittertitan','idle',0,BR/2,HO-6,0,0,1);sg.drawImage(M,Math.round((BR-M.width)/2),HO-M.height);
    const a=stuecke(T),b=stuecke(S),n=Math.max(a.length,b.length),P=[];let t=0,last=0,blitz=0,ruck=0;const kl={},einmal=(q,f)=>{if(!kl[q]){kl[q]=1;f();}},ton=(q,v)=>window.Klang?Klang.play(q,{v}):0;
    const ox=X-BR/2,oy=B-HO,BRICHT=.95,BAU=1.75,GANZ=2.65,TEIL=2.95;
    const funke=(x,y,m,v)=>{for(let i=0;i<m;i++){const w=Math.random()*6.28,q=v*(.3+Math.random());P.push({x,y,vx:Math.cos(w)*q,vy:Math.sin(w)*q-20,l:.4+Math.random()*.8,t:0,c:Math.random()<.4?'#ffffff':Math.random()<.5?'#8fe8ff':'#c08cff',s:Math.random()<.3?2:1});}};
    const schrift=(s,y,p,c)=>{g.font=`${Math.round(p*K)}px "Evermyth",monospace`;g.textAlign='center';const w=g.measureText(s).width,m=Math.min(1,W*K*.94/w);if(m<1)g.font=`${Math.floor(p*K*m)}px "Evermyth",monospace`;g.lineWidth=K*2;g.lineJoin='round';g.strokeStyle='#0a0814';g.strokeText(s,X*K,y*K);g.fillStyle=c;g.fillText(s,X*K,y*K);};
    function bild(jetzt){if(mein!==cv)return;requestAnimationFrame(bild);const dt=Math.min(.05,last?(jetzt-last)/1000:0);last=jetzt;t+=dt;blitz=Math.max(0,blitz-dt*2.4);ruck=Math.max(0,ruck-dt*12);
      g.setTransform(K,0,0,K,0,OPT.wenig?0:Math.round(Math.sin(t*50)*ruck));g.imageSmoothingEnabled=false;const m=Math.max(W/bg.width,H/bg.height);g.drawImage(bg,X-bg.width*m/2,(H-bg.height*m)/2,bg.width*m,bg.height*m);g.fillStyle=`rgba(5,4,14,${.55+.3*weich((t-BRICHT)/.6)})`;g.fillRect(0,-9,W,H+18);
      // Schein hinter dem Spiegel in festen Stufen
      const s=weich((t-BAU)/1);if(s>0){g.globalCompositeOperation='lighter';for(const[q,al]of[[104,.10],[78,.12],[52,.16]]){g.globalAlpha=al*s;g.fillStyle='#6a5cff';g.beginPath();g.ellipse(X,B-118,q,q*1.35,0,0,7);g.fill();}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
      if(t<BRICHT){const u=t/BRICHT;if(u>.45)einmal('knack',()=>ton('wucht',.5));const w=u>.45?(Math.floor(t*30)%2?1:-1):0;g.drawImage(T,Math.round(ox+w),oy);
        // Risse: die Kanten der Stücke leuchten von der Mitte nach außen auf
        if(u>.25)for(let i=0;i<a.length;i++){const q=a[i],e=Math.hypot(q.x-BR/2,q.y-HO*.7)/110;if(e<(u-.25)*1.7){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,u)*(.25+.35*zf(i,9));g.drawImage(q.c,Math.round(ox+w+q.x-q.c.width/2),Math.round(oy+q.y-q.c.height/2));g.globalAlpha=1;g.globalCompositeOperation='source-over';}}}
      else{einmal('bruch',()=>{blitz=.9;ruck=6;ton('tod_boss',.8);ton('wucht',1);funke(X,B-70,90,190);});
        if(t<GANZ+.05)for(let i=0;i<n;i++){const p=a[i%a.length],q=b[i%b.length],w=zf(i,1)*6.28,R=40+zf(i,2)*62,e=1-Math.pow(1-Math.min(1,(t-BRICHT)/.7),3),hx=p.x+Math.cos(w)*R*e,hy=p.y-40*e+Math.sin(w)*R*.9*e,f=weich((t-BAU-zf(i,4)*.35)/.5),x=hx+(q.x-hx)*f,y=hy+(q.y-hy)*f+Math.sin(t*3+i)*2*(1-f)*e,c=f<.5?p.c:q.c;
          g.save();g.translate(Math.round(ox+x),Math.round(oy+y));const dr=Math.round((1-f)*e*(zf(i,6)*4-2));if(dr)g.rotate(dr*Math.PI/2);g.drawImage(c,-Math.round(c.width/2),-Math.round(c.height/2));if(f>.4&&f<.75){g.globalCompositeOperation='lighter';g.globalAlpha=.6;g.drawImage(c,-Math.round(c.width/2),-Math.round(c.height/2));}g.restore();}
        else g.drawImage(S,Math.round(ox),oy);
        if(t>BAU)einmal('bau',()=>ton('magie_licht',.8));if(t>GANZ)einmal('ganz',()=>{blitz=.7;ruck=3;ton('enthuellt',.9);funke(X,B-120,60,120);});}
      // Das Teil erscheint im Glas, erst als Licht, dann in Farbe
      const v=weich((t-TEIL)/.35);if(v>0){einmal('da',()=>{ton('legendaer',1);funke(X,B-110,50,100);});const y=Math.round(B-158-(1-v)*8),x=Math.round(X-48);g.globalAlpha=v;g.drawImage(teil,x,y,96,96);const l=1-weich((t-TEIL-.2)/.5);if(l>0){g.globalAlpha=l;g.filter='brightness(0) invert(1)';g.drawImage(teil,x,y,96,96);g.filter='none';}g.globalAlpha=1;if(Math.random()<dt*16)P.push({x:X+(Math.random()-.5)*90,y:B-60-Math.random()*110,vx:0,vy:-14,l:1,t:0,c:'#ffffff',s:1});}
      for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.l){P.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=50*dt;g.globalAlpha=Math.min(1,(p.l-p.t)*4);g.fillStyle=p.c;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s);}g.globalAlpha=1;
      if(blitz>0){g.globalAlpha=OPT.wenig?blitz*.4:blitz;g.fillStyle='#e8e4ff';g.fillRect(0,-9,W,H+18);g.globalAlpha=1;}
      g.setTransform(1,0,0,1,0,0);if(t>TEIL+.2){schrift('SECRET',H*.1,22,'#ffffff');schrift(d.n.toUpperCase(),H*.8,15,'#ffffff');}if(t>4.3)schluss();}
    requestAnimationFrame(bild);}
  return{play,get an(){return an;},ende:schluss};})();
