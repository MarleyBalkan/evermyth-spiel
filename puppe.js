// Puppe: zeichnet die Figuren mit der Grafikkarte. Über jeder Figur liegt ein Gitter; es wird bei jedem Bild neu verformt
// (Übergang zwischen zwei Posen, Atmen, wehende Kleidung, Neigung). Die Figurenpixel bleiben scharf, wandern aber stufenlos.
// Ohne WebGL zeichnet sprites.js wie früher (putFigAlt).
const machPuppe=()=>{
  const N=20,L0=-16,T0=-28,G=160; // Gitter N x N über dem Feld von L0/T0, G Figurenpixel groß (Posenraum 128 x 128)
  let gl=null,cv=null,pr=null,u={},vb=null,weg=false,ruhe=0;
  const tex=new Map(),mas=new Map(),kst=new Map(),dat=new Float32Array((N+1)*(N+1)*4);
  const VS='attribute vec2 p;attribute vec4 q;uniform vec4 o;uniform vec2 c;varying vec2 a,b;void main(){a=q.xy;b=q.zw;gl_Position=vec4((p*o.xy+o.zw)/c*2.-1.,0,1);}';
  const FS=`precision highp float;varying vec2 a,b;uniform sampler2D A,B;uniform float k,s,w,d,m;
  vec4 hol(sampler2D t,vec2 p){vec2 m=floor(p+.5);p=m+clamp((p-m)*k,-.5,.5);if(p.x<0.||p.y<0.||p.x>128.||p.y>128.)return vec4(0.);return texture2D(t,p/128.);}
  void main(){float n=.5+.25*sin(a.x*.19+a.y*.07)+.25*sin(a.y*.23-a.x*.05),v=smoothstep(.44,.56,s+(n-.5)*.24);vec4 f=v<=0.?hol(A,a):v>=1.?hol(B,b):mix(hol(A,a),hol(B,b),v);
  if(d>0.){vec2 z=floor(a);float h=fract(sin(dot(z,vec2(12.99,78.23)))*43758.5);if(h<d+(z.y/128.-.6)*-.35)f=vec4(0.);}
  gl_FragColor=mix(f,vec4(f.a),w)*m;}`;
  function start(){if(gl||weg)return!!gl;try{cv=document.createElement('canvas');cv.width=cv.height=64;gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
      if(!gl)throw 0;const sh=(t,q)=>{const x=gl.createShader(t);gl.shaderSource(x,q);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x;};
      pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(pr,0,'p');gl.bindAttribLocation(pr,1,'q');gl.linkProgram(pr);gl.useProgram(pr);for(const n of['o','c','A','B','k','s','w','d','m'])u[n]=gl.getUniformLocation(pr,n);
      const P=new Float32Array((N+1)*(N+1)*2),I=[];for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){P[(y*(N+1)+x)*2]=x/N*G;P[(y*(N+1)+x)*2+1]=y/N*G;if(x<N&&y<N){const i=y*(N+1)+x;I.push(i,i+1,i+N+1,i+1,i+N+2,i+N+1);}}
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,dat.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.uniform1i(u.A,0);gl.uniform1i(u.B,1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;tex.clear();setTimeout(()=>{weg=false;},1500);weg=true;});
    }catch(e){gl=null;weg=true;console.warn('Puppe ohne WebGL',e);}return!!gl;}
  // Bild einer Pose als 128 x 128; 'steh*' = Augen zu
  function karte(id,b,n){const zu=n==='steh*',c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true}),F=FIG[id];if(zu||n==='steh')g.drawImage(rohbild(id,b,null),16,26);else g.drawImage(rohbild(id,b,n),0,0);
    if(zu)for(const[x,y]of F.au||[]){const h=g.getImageData(x+16,Math.min(127,y+28),1,1).data;if(h[3]<100)continue;g.fillStyle=`rgb(${h[0]*.72|0},${h[1]*.72|0},${h[2]*.72|0})`;for(let i=-1;i<2;i++)for(let j=-1;j<1;j++)if(g.getImageData(x+16+i,y+26+j,1,1).data[3]>100)g.fillRect(x+16+i,y+26+j,1,1);}
    const d=g.getImageData(0,0,128,128).data;let a=128,o=128,e=0,f=0;for(let i=3,j=0;j<16384;i+=4,j++)if(d[i]>20){const x=j&127,y=j>>7;if(x<a)a=x;if(x>e)e=x;if(y<o)o=y;if(y>f)f=y;}kst.set(id+'|'+b+'|'+n,[a,o,e+1,f+1]);
    return c;}
  function textur(id,b,n){const k=id+'|'+b+'|'+n;let t=tex.get(k);if(t){tex.delete(k);tex.set(k,t);return t;}t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,karte(id,b,n));
    for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v);
    tex.set(k,t);if(tex.size>150){const[x,y]=tex.entries().next().value;gl.deleteTexture(y);tex.delete(x);}return t;}
  // Wie locker ist die Figur an welcher Stelle? Rumpf, Füße und blankes Metall sind starr, Haare, Umhänge und Flammen wehen
  function locker(id){let m=mas.get(id);if(m)return m;const F=FIG[id],c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(SHEET[id].im,16,26);const d=g.getImageData(0,0,128,128).data,st=new Float32Array(128*128);
    for(let i=0;i<16384;i++){const r=d[i*4],e=d[i*4+1],l=d[i*4+2],x=Math.max(r,e,l);if(d[i*4+3]>100&&x>120&&(x-Math.min(r,e,l))/x<.28)st[i]=1;}
    const fx=F.ax+16,fy=F.ay+26,h=F.ay-F.y,br=Math.max(12,(F.fuss||40)/2);m=new Float32Array((N+1)*(N+1));
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=L0+i/N*G,y=T0+j/N*G;let n=0,q=0;for(let b=-6;b<=6;b+=2)for(let a=-6;a<=6;a+=2){const X=x+a|0,Y=y+b|0;if(X>=0&&Y>=0&&X<128&&Y<128){q+=st[Y*128+X];}n++;}
      m[j*(N+1)+i]=Math.max(0,Math.min(1,(Math.abs(x-fx)-br*.6)/(br*1.1)))*(1-Math.min(1,q/n*3.5))*Math.max(0,Math.min(1,(fy-4-y)/12));}
    mas.set(id,m);return m;}
  const feld=(q,x,y,o)=>{const v=Math.max(0,Math.min(7.999,y*8/127)),w=Math.max(0,Math.min(7.999,x*8/127)),j=v|0,i=w|0,fy=v-j,fx=w-i,k=j*9+i,a=(1-fx)*(1-fy),b=fx*(1-fy),c=(1-fx)*fy,e=fx*fy;o[0]=.5*(q[k]*a+q[k+1]*b+q[k+9]*c+q[k+10]*e);o[1]=.5*(q[k+81]*a+q[k+82]*b+q[k+90]*c+q[k+91]*e);};
  const o1=[0,0],o2=[0,0];
  // Eine Figur malen: (cx,cy) = Ecke ihres Feldes auf der Leinwand, ab = sichtbarer Ausschnitt [x,y,b,h], q = Bildschirmpunkte je Figurenpixel
  function male(e,cx,cy,ab){const{W,fx,fy}=e;const{id,b,plan,P,q,flip,phase,leben,weiss}=e,F=FIG[id],A=plan[0],B=plan[1]||A,s=plan[1]?plan[2]:0,qa=A===B?null:flussfeld(id,A+'-'+B),qb=A===B?null:flussfeld(id,B+'-'+A),X0=F.ax+16,Y0=F.ay+26,h=F.ay-F.y,M=locker(id),p=phase*6.2832,str=P.str||1,nei=P.nei||0,boss=F.boss?.6:1,S1=s,S2=1-s;
    let n=0;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){let y=T0+j/N*G,x=L0+i/N*G;const ho=(Y0-y)/str;x=X0+(x-X0)*str-nei*ho-nei*ho*Math.max(0,ho)/h*.5;y=Y0-ho;const hh=ho/h,l=M[j*(N+1)+i]*leben,di=Math.abs(x-X0);
      y+=leben*1.15*boss*Math.max(0,Math.min(1,(hh-.22)/.4))*(.5-.5*Math.cos(p-.9*hh));x-=l*2.3*Math.sin(p-di*.16-hh*1.5)*boss;y-=l*1.5*Math.sin(p-di*.2+1.1)*boss;
      let ax=x,ay=y,bx=x,by=y;if(qa){feld(qa,x,y,o1);ax+=S1*o1[0];ay+=S1*o1[1];}if(qb){feld(qb,x,y,o2);bx+=S2*o2[0];by+=S2*o2[1];}dat[n++]=ax;dat[n++]=ay;dat[n++]=bx;dat[n++]=by;}
    const zu=A==='steh'&&s<.03&&leben>.9&&e.blinzelt?'steh*':A,ta=textur(id,b,zu),tb=B===A?ta:textur(id,b,B);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ta);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tb);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,dat);gl.viewport(0,0,cv.width,cv.height);const Yg=cv.height-cy-W;gl.scissor(ab[0],cv.height-ab[1]-ab[3],ab[2],ab[3]);
    gl.uniform2f(u.c,cv.width,cv.height);const sx=flip?-q:q;gl.uniform4f(u.o,sx,-q,cx+fx-(X0-L0)*sx,Yg+W-fy+(Y0-T0)*q);gl.uniform1f(u.k,q);gl.uniform1f(u.s,B===A?0:s);gl.uniform1f(u.w,weiss);gl.uniform1f(u.m,e.sicht??1);gl.uniform1f(u.d,(P.weg||0)/7);gl.drawElements(gl.TRIANGLES,N*N*6,gl.UNSIGNED_SHORT,0);}
  // Auftrag aus den Angaben von putFig; liefert auch den Platz auf dem Ziel
  function auftrag(T,wer,an,t,x,y,links,white,z,ph){const id=bildId(wer),b=id.endsWith('_e')?0:blick(wer),F=FIG[id],s=SHEET[id];if(!F||!s||!s.im)return null;const phase=ph??(an==='idle'?t:uhr*.55),plan=(s.po?gleitplan(an,t,F):null)||['steh'],P=pose(an,t,F,phase),q=z*U*F.z*Math.abs(T.a||1),d=links?-1:1;
    let ha=0;for(let i=0;i<id.length;i++)ha=(ha*31+id.charCodeAt(i))%97;const bz=(uhr+ha*.13+(ph||0)*1.7)%(3.4+ha%5*.35);
    const E=Math.round(G*q)+2,flip=!!links!==!!F.li,X=T.a*x+T.e+d*P.vor*q,Y=T.d*y+T.f-P.auf*q,fx=(flip?G-(F.ax+16-L0):F.ax+16-L0)*q+1,fy=(F.ay+26-T0)*q+1,X1=Math.floor(X-fx),Y1=Math.floor(Y-fy);
    if(F.li)P.nei=-(P.nei||0); // Neigung immer in Blickrichtung
    return{id,b,plan,P,q,flip,phase,leben:an==='idle'?1:an==='die'?.2:.3+.7*(1-Math.min(1,Math.min(t,1-t)*7)),weiss:+white||0,blinzelt:!Puppe.ruhig&&bz<.13,W:E,X:X1,Y:Y1,fx:X-X1,fy:Y-Y1};}
  // sichtbarer Teil der Figur auf einer Leinwand von w x h: Rand beider Posen plus Luft für Neigung und Schwung
  function ausschnitt(e,w,h){const F=FIG[e.id],R=[e.plan[0],e.plan[1]||e.plan[0]].map(n=>{textur(e.id,e.b,n);return kst.get(e.id+'|'+e.b+'|'+n);}),q=e.q,m=(12+Math.abs(e.P.nei||0)*100)*q,o=(10+Math.abs((e.P.str||1)-1)*110)*q,ax=F.ax+16,ay=F.ay+26,l=Math.min(R[0][0],R[1][0]),r=Math.max(R[0][2],R[1][2]),t=Math.min(R[0][1],R[1][1]),u2=Math.max(R[0][3],R[1][3]),X=e.X+e.fx,Y=e.Y+e.fy,
      x0=Math.max(0,Math.floor(X+(e.flip?ax-r:l-ax)*q-m)),x1=Math.min(w,Math.ceil(X+(e.flip?ax-l:r-ax)*q+m)),y0=Math.max(0,Math.floor(Y+(t-ay)*q-o)),y1=Math.min(h,Math.ceil(Y+(u2-ay)*q+8*q));return x1>x0&&y1>y0?[x0,y0,x1-x0,y1-y0]:null;}
  // Leinwand so klein wie möglich halten: Beim Kopieren in ein 2D-Bild wandert immer die ganze Fläche
  function platz(w,h){const r=n=>Math.ceil(n/64)*64,W=r(w),H=r(h);if(cv.width<W||cv.height<H){cv.width=Math.max(W,cv.width);cv.height=Math.max(H,cv.height);ruhe=0;}else if(cv.width*cv.height>W*H*2){if(++ruhe>90){cv.width=W;cv.height=H;ruhe=0;}}else ruhe=0;}
  return{
    get an(){return start();},
    ruhig:false,
    // Menüs und Beschwörung: eine Figur malen und in ein 2D-Bild kopieren
    sofort(g,...a){if(!start())return false;const e=auftrag(g.getTransform(),...a);if(!e)return true;const A=ausschnitt(e,g.canvas.width,g.canvas.height);if(!A)return true;platz(A[2],A[3]);const z=[0,0,A[2],A[3]];gl.scissor(0,cv.height-A[3],A[2],A[3]);gl.clear(gl.COLOR_BUFFER_BIT);male(e,e.X-A[0],e.Y-A[1],z);
      g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(cv,0,0,A[2],A[3],A[0],A[1],A[2],A[3]);g.restore();return true;},
    // Kampf: die Leinwand liegt selbst auf der Seite, nichts wird kopiert. w x h in Bildschirmpunkten; null ohne WebGL
    buehne(w,h){if(!start())return null;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}return cv;},
    // L = Aufträge [wer,an,t,x,y,links,weiß,z,takt,sichtbar] von hinten nach vorn
    alle(T,L){if(!start())return false;gl.scissor(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT);for(const a of L){const e=auftrag(T,...a);if(!e)continue;const A=ausschnitt(e,cv.width,cv.height);if(!A)continue;e.sicht=a[9]??1;male(e,e.X,e.Y,A);}return true;}
  };
};
const Puppe=machPuppe(),PuppeK=machPuppe(); // Menüs und Kampf haben je eine eigene Leinwand
