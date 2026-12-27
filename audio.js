// Musik- und Effekt-Player. Klangdateien liegen in ton/ (Quelle: tools/klang.py und tools/stuecke.py).
const Klang=(()=>{
  let S={ton:true,volM:.55,volS:.8,speed:1},ac=null,out,mBus,sBus,filt,fx=null,map=null,len=null,sync=.1,cur=null,want=null,duckT=0;const bufs={},lastT={};let voices=0;
  const GAP={treffer:.07,krit:.09,hieb:.06,wucht:.07,heilung:.12,schild:.15,tod:.08,muenze:.12,betaeubt:.2},TUNE=new Set(['treffer','krit','hieb','wucht','kralle','schuss','bogen','tod','magie_glut','magie_flut','magie_wurzel','magie_grab','magie_licht']);
  const get=async u=>(await fetch(u)).arrayBuffer(),dec=b=>new Promise((r,j)=>{const p=ac.decodeAudioData(b,r,j);p&&p.catch&&p.catch(j);});
  // Welche Musik in welcher Datei-Länge läuft, steht in ton/musik.json
  const files=(async()=>{try{const[a,b,c]=await Promise.all([get('ton/effekte.mp3'),fetch('ton/effekte.json').then(r=>r.json()),fetch('ton/musik.json').then(r=>r.json())]);map=b;len=c;return a;}catch(e){return null;}})();
  async function init(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.18;out=ac.createGain();out.connect(comp).connect(ac.destination);filt=ac.createBiquadFilter();filt.type='lowpass';filt.frequency.value=20000;filt.Q.value=.4;mBus=ac.createGain();mBus.connect(filt).connect(out);sBus=ac.createGain();sBus.connect(out);mix();
    const raw=await files;if(raw)try{const b=await dec(raw.slice(0)),d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.35|0);let k=0;for(let i=1;i<n;i++)if(Math.abs(d[i])>Math.abs(d[k]))k=i;sync=k/b.sampleRate;fx=b;}catch(e){}
    if(want)music(want);}
  function mix(s){if(s)S=s;if(!ac)return;const t=ac.currentTime;out.gain.setTargetAtTime(S.ton?1:0,t,.03);mBus.gain.setTargetAtTime(S.volM**1.5*1.6,Math.max(t,duckT),.08);sBus.gain.setTargetAtTime(S.volS**1.5*1.6,t,.03);if(S.ton&&want&&(!cur||cur.k!==want))music(want);}
  function play(n,o={}){if(!ac||!S.ton||!fx||!map||!map[n]||ac.state!=='running'||document.hidden)return;const t=ac.currentTime,big=n.startsWith('ulti')||n==='boss'||n==='tod_boss'||n==='legendaer';if(lastT[n]!==undefined&&t-lastT[n]<(GAP[n]||.04))return;if(voices>14&&!big)return;lastT[n]=t;
    const s=ac.createBufferSource(),g=ac.createGain(),[a,d]=map[n];s.buffer=fx;if(TUNE.has(n))s.playbackRate.value=.93+Math.random()*.14;g.gain.value=(o.v??1)*(TUNE.has(n)?1/Math.sqrt(S.speed||1):1);s.connect(g).connect(sBus);voices++;s.onended=()=>{voices--;g.disconnect();};s.start(t,sync+a,d);if(big)duck(Math.min(1.2,d*.6));}
  function duck(sec){if(!ac)return;const t=ac.currentTime,v=S.volM**1.5*1.6;duckT=t+sec;mBus.gain.cancelScheduledValues(t);mBus.gain.setTargetAtTime(v*.38,t,.04);mBus.gain.setTargetAtTime(v,t+sec,.3);}
  async function music(k){want=k;if(!ac||!S.ton||!len||!len[k]||(cur&&cur.k===k))return;
    if(!bufs[k])bufs[k]=get('ton/'+k+'.mp3').then(dec);let b;try{b=await bufs[k];}catch(e){delete bufs[k];return;}if(want!==k||(cur&&cur.k===k))return;
    const t=ac.currentTime,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=.3;s.loopEnd=.3+len[k];g.gain.setValueAtTime(cur?.001:.0001,t);g.gain.exponentialRampToValueAtTime(1,t+(cur?.9:.25));s.connect(g).connect(mBus);s.start(t,.26);
    if(cur){const c=cur;c.g.gain.cancelScheduledValues(t);c.g.gain.setTargetAtTime(0,t,.28);c.s.stop(t+1.6);}const alt=cur&&cur.k;cur={k,s,g};for(const q in bufs)if(q!==k&&q!==alt)delete bufs[q];}
  // Dumpf wie hinter einer Tür, solange ein Menü offen ist
  const dumpf=an=>{if(ac)filt.frequency.setTargetAtTime(an?1100:20000,ac.currentTime,an?.12:.25);};
  const wach=()=>{if(ac&&ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});};
  document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend().catch(()=>{}):wach();});
  return{start(s){S=s;init();wach();mix();},play,music,mix,duck,dumpf,wach,get info(){return{state:ac&&ac.state,cur:cur&&cur.k,want,fx:!!fx,sync,voices};}};
})();
