// Spielregeln ohne Grafik: Werte, Wirtschaft, Beute und die Kampfsimulation.
const now=()=>Date.now();
const pick=a=>a[Math.floor(Math.random()*a.length)];
const maxLv=s=>Math.max(0,...Object.values(s.heroes).map(h=>h.lv));
const RES=['gold','essenz','kristall','schluessel'];
const KEY_MAX=6,KEY_MS=20*60e3,FREI={basis:8*3600e3,alle:48*3600e3},CHEST_CAP=12*3600,PITY=100;
// Chancen je Ruf (28.12.2026, Vorgabe des Nutzers): Schlüssel = r, also Sterne minus 2. Fraktionstore haben die Chancen des Legendenrufs
const RATE={basis:{'-1':.56,0:.34,1:.085,2:.0145,3:.0005},alle:{1:.7842,2:.2,3:.0158}},WUNSCH=.7; // WUNSCH = Anteil der 4- und 5-Sterne, die von der Wunschliste kommen

function newState(){
  return{v:1,saved:now(),gold:300,essenz:40,kristall:600,schluessel:4,keyT:now(),stage:1,farm:0,auto:true,speed:1,ton:true,volM:.65,volS:.8,fps:60,wenig:false,
    heroes:{},team:[null,null,null,null,null],index:{},lohn:{},nextHero:1,jagd:null,platz:PLATZ0,tut:0,
    items:[],nextItem:1,beutel:BAG0,autoV:-1,pity:0,frei:{basis:0,alle:0},chestT:now(),chestI:now(),dun:{schmiede:1,gruft:1,mine:1},titanTier:0,titanBest:0,quest:0,
    rolle:{basis:10,alle:5,glut:0,flut:0,wurzel:0,grab:0,licht:0},pityB:{},wunsch:{},wahlS:0,turm:{alle:1,glut:1,flut:1,wurzel:1,grab:1,licht:1},turmAuto:true,
    tag:{d:'',n:{},ok:[]},woche:{d:'',n:{},ok:[]},login:{d:'',nr:0},
    n:{truhe:0,lvl:0,turm:0,turmk:0,tage:0,pull:0,equip:0,talent:0,dungeon:0,bestUp:0,titan:0,awake:0,win:0},seen:{},gesehen:{}};
}
/* ---------- Heldeninventar: jeder beschworene Held ist ein eigenes Exemplar mit eigener Kennung, z. B. brandt~7 ---------- */
const hid=u=>u?String(u).split('~')[0]:u; // Kennung -> Held in data.js
const PLATZ0=200,PLATZ_PLUS=10,PLATZ_PREIS=100,PLATZ_MAX=600;
const newHero=id=>({id,lv:1,aw:0,tal:[0,0,0]});
const anzahl=s=>Object.keys(s.heroes).length,istSecret=u=>HERO[hid(u)].r===4;
// Gleiche 3-Sterne-Helden auf Level 1 liegen auf einem Stapel und brauchen zusammen nur einen Platz
const getragen=s=>new Set(s.items.map(i=>i.on).filter(Boolean));
const stapelbar=(s,u,on)=>{const h=s.heroes[u];return HERO[hid(u)].r<=1&&h.lv===1&&!h.aw&&!h.lock&&!s.team.includes(u)&&!on.has(u);};
function belegt(s){const on=getragen(s),k=new Set();let n=0;for(const u in s.heroes){if(stapelbar(s,u,on))k.add(hid(u));else n++;}return n+k.size;}
function addHero(s,id){const uid=id+'~'+s.nextHero++,neu=!s.index[id];s.heroes[uid]=newHero(id);if(HERO[id].r===4)s.heroes[uid].lock=true;s.index[id]=1;return{uid,neu};}
// Alte Spielstände: Doppelte lagen als Zähler am Helden, jetzt werden daraus einzelne Exemplare
function altStand(s,d){if(d.chestI===undefined)s.chestI=s.chestT;const z=Object.values(s.pityB||{});if(z.length){s.pity=Math.min(PITY-1,Math.max(s.pity||0,...z));s.pityB={};}if(d.tut!==undefined)return s;s.tut=99;for(const u of Object.keys(s.heroes)){const h=s.heroes[u],id=hid(u),n=addHero(s,id).uid;s.heroes[n]={id,lv:h.lv,aw:h.aw||0,tal:h.tal||[0,0,0]};delete s.heroes[u];
    s.team=s.team.map(x=>x===u?n:x);s.items.forEach(i=>{if(i.on===u)i.on=n;});for(let k=h.dup||0;k>0;k--)addHero(s,id);}
  s.platz=Math.min(PLATZ_MAX,Math.max(s.platz,Math.ceil(belegt(s)/PLATZ_PLUS)*PLATZ_PLUS));return s;}
const kosten=lv=>{const r={gold:0,essenz:0};for(let l=1;l<lv;l++){r.gold+=costGold(l);r.essenz+=costEss(l);}return r;};
// Fusion: was die nächste Stufe kostet und wer dafür in Frage kommt. Team und Geschützte sind nie dabei.
const fKosten=(s,u)=>(istSecret(u)?FKOST.secret:FKOST.normal)[s.heroes[u].aw]||[];
const fArt=(s,u,t,x)=>{const a=HERO[hid(u)],b=HERO[hid(x)];return t==='doppelt'?hid(x)===hid(u):t==='secret'?b.r===4:t==='fuenf'?b.r===3:b.r<4&&(b.r>0||a.r<1)&&b.f===a.f&&(t!=='futter2'||s.heroes[x].aw>=2);};
// Schwächste zuerst, eigene Doppelte so spät wie möglich
const fWert=(s,u,x)=>HERO[hid(x)].r*1e7+s.heroes[x].aw*1e6+s.heroes[x].lv*10+(hid(x)===hid(u)?5:0);
const opfer=(s,u,t)=>Object.keys(s.heroes).filter(x=>x!==u&&!s.team.includes(x)&&!s.heroes[x].lock&&fArt(s,u,t,x)).sort((a,b)=>fWert(s,u,a)-fWert(s,u,b));
// Schnellfusion: füllt jede Gruppe mit den Schwächsten, Secrets wählt man immer selbst
function fFuell(s,u,wahl=[]){const K=fKosten(s,u),weg=new Set(wahl.flat());return K.map(([t,n],i)=>{const L=(wahl[i]||[]).slice();if(t==='secret'||(t==='doppelt'&&istSecret(u)))return L;for(const x of opfer(s,u,t)){if(L.length>=n)break;if(!weg.has(x)){L.push(x);weg.add(x);}}return L;});}
const fVoll=(s,u,w)=>{const K=fKosten(s,u);return K.length>0&&K.every(([,n],i)=>(w[i]||[]).length===n);};
// Reicht der Vorrat? Zählt auch Secrets, die man von Hand wählen muss
function fKann(s,u){const K=fKosten(s,u);if(!K.length)return false;const weg=new Set();for(const[t,n]of K.slice().reverse()){let k=0;for(const x of opfer(s,u,t)){if(k>=n)break;if(!weg.has(x)){weg.add(x);k++;}}if(k<n)return false;}return true;}
function fusion(s,u,w){if(!fVoll(s,u,w))return false;const L=w.flat(),K=fKosten(s,u);if(new Set(L).size!==L.length||L.some(x=>!s.heroes[x]||x===u||s.heroes[x].lock||s.team.includes(x))||K.some(([t],i)=>w[i].some(x=>!fArt(s,u,t,x))))return false;L.forEach(x=>entferne(s,x));s.heroes[u].aw++;s.n.awake++;return true;}
function entferne(s,u){const k=kosten(s.heroes[u].lv);s.gold+=k.gold;s.essenz+=k.essenz;s.items.forEach(i=>{if(i.on===u)i.on=null;});delete s.heroes[u];}
const ABSCHIED={'-1':1,0:2,1:5,2:25,3:120,4:3000},abschied=(s,u)=>ABSCHIED[HERO[hid(u)].r]*(1+s.heroes[u].aw);
const lvCap=h=>HERO[h.id].r===4?100+h.aw*10:50+h.aw*20;
const costGold=l=>Math.round(34*Math.pow(1.098,l-1)*(1+l*.06));
const costEss=l=>Math.round(5*Math.pow(1.082,l-1)*(1+l*.04));
const talPoints=h=>Math.floor(h.lv/5);
const talUsed=h=>h.tal[0]+h.tal[1]+h.tal[2];

/* ---------- Ausrüstung ---------- */
const itemMain=i=>SLOT[i.slot].main?'flat':'pct';
function rollRar(luck=0,min=0){const x=Math.random()/(1+luck);let r=x<.004?4:x<.03?3:x<.13?2:x<.45?1:0;return Math.max(r,min);}
function makeItem(s,ilv,o={}){
  const slot=o.slot||pick(Object.keys(SLOT)),r=o.r??rollRar(o.luck,o.min),keys=Object.keys(SUBS);const subs={};
  for(let k=0;k<Math.min(4,r+(r>3?0:0));k++){const a=pick(keys.filter(q=>!subs[q]));subs[a]=1;}
  const it={id:s.nextItem++,slot,r,ilv:Math.max(1,ilv),up:0,set:o.set||pick(Object.keys(SETS).filter(k=>!SETS[k].b)),subs,on:null,lock:false};
  if(!SLOT[slot].main)it.main=pick(RINGMAIN);if(r>1)it.e=pick(eigenFuer(slot));
  return it;}
// Besonderheit eines Teils. Teile aus älteren Spielständen bekommen eine feste nach ihrer Nummer
const eigenFuer=slot=>Object.keys(EIGEN).filter(k=>EIGEN[k].p.includes(slot)),eigen=i=>{if(i.r<2)return null;if(EIGEN[i.e])return i.e;const L=eigenFuer(i.slot);return L[i.id%L.length];};
// Fusion: jedes gleiche Teil gibt +10 % auf alle Werte, höchstens +5 (i.f). Das Aufwerten mit Gold (i.up) ist davon unabhängig
const FUS_MAX=5,fusMul=i=>1+(i.f||0)*.1;
const eigenVal=i=>EIGEN[eigen(i)].v*(1+(i.r-2)*.4)*fusMul(i),grundBonus=i=>{const[k,v]=SETS[i.set].g;return[k,v*(1+i.r*.15)*fusMul(i)];};
// Anteil am Grundwert: ein gewöhnliches Teil gibt etwa 18 %, ein mythisches etwa 60 %.
const itemPow=i=>(.18+.105*i.r)*(1+i.up*.09)*fusMul(i);
function itemFlat(i){const st=SLOT[i.slot].main;return Math.round(BASE[st]*growth(i.ilv)*itemPow(i));}
const ringVal=i=>SUBS[i.main].v*(2.2+i.r*1.1)*(1+i.up*.09)*fusMul(i);
const subVal=(k,n,i)=>SUBS[k].v*n*1.35*fusMul(i);
const itemScore=i=>Math.round((growth(i.ilv)*itemPow(i)*(SLOT[i.slot].main?1:1)+Object.entries(i.subs).reduce((a,[k,n])=>a+n*.05*growth(i.ilv),0))*100);
const upCost=i=>Math.round(26*Math.pow(1.075,i.ilv)*(1+i.r*.5)*Math.pow(1.24,i.up));
const sellVal=i=>Math.round(14*Math.pow(1.072,i.ilv)*(1+i.r*1.2)*(1+i.up*.4));
function upgradeItem(i){i.up++;if(i.up%3===0){const ks=Object.keys(i.subs),all=Object.keys(SUBS);
    if(ks.length<4&&(Math.random()<.5||!ks.length)){const a=pick(all.filter(k=>!i.subs[k]));i.subs[a]=1;return a;}const a=pick(ks);i.subs[a]++;return a;}return null;}
// Gleiches Teil = gleiches Set, gleicher Platz, gleiche Seltenheit. Getragene, geschützte und selbst fusionierte Teile werden nie verbraucht, die schwächsten zuerst
const gleiche=(s,i)=>s.items.filter(x=>x!==i&&x.set===i.set&&x.slot===i.slot&&x.r===i.r&&!x.on&&!x.f);
const itemOpfer=(s,i)=>gleiche(s,i).filter(x=>!x.lock).sort((a,b)=>a.up-b.up||a.ilv-b.ilv);
const upGold=i=>{let g=0;for(let u=0;u<i.up;u++)g+=upCost({...i,up:u});return g;};
// Verbrauchte Teile geben ihr Aufwert-Gold zurück, und das Hauptteil übernimmt die höchste Stufe
function verbrauche(s,i,L){for(const x of L){s.gold+=upGold(x);i.ilv=Math.max(i.ilv,x.ilv);}s.items=s.items.filter(x=>!L.includes(x));}
const fusGeht=(s,i)=>(i.f||0)<FUS_MAX&&itemOpfer(s,i).length>0;
function itemFusion(s,i){if(!fusGeht(s,i))return false;verbrauche(s,i,itemOpfer(s,i).slice(0,1));i.f=(i.f||0)+1;return true;}
// Hochschmelzen: 3 gleiche Teile werden 1 Teil der nächsten Seltenheit. Schon fusionierte Exemplare zählen mit, übrige kommen einzeln zurück
const schmelzGeht=(s,i)=>i.r<4&&Math.min(2,i.f||0)+itemOpfer(s,i).length>=2;
function schmelzen(s,i){if(!schmelzGeht(s,i))return false;const drin=Math.min(2,i.f||0),rest=(i.f||0)-drin;verbrauche(s,i,itemOpfer(s,i).slice(0,2-drin));for(let k=0;k<rest;k++)s.items.push(makeItem(s,i.ilv,{set:i.set,slot:i.slot,r:i.r}));
  const alt=eigen(i);i.f=0;i.r++;const frei=Object.keys(SUBS).filter(k=>!i.subs[k]);if(Object.keys(i.subs).length<4)i.subs[pick(frei)]=1;else i.subs[pick(Object.keys(i.subs))]++;if(i.r>1)i.e=alt||pick(eigenFuer(i.slot));return true;}
const gearOf=(s,id)=>s.items.filter(i=>i.on===id);

/* ---------- Heldenwerte ---------- */
const growth=l=>Math.pow(1.052,l-1);
function heroStats(s,id,o={}){
  const h=s.heroes[id]||newHero(hid(id)),d=HERO[hid(id)],R=ROLE[d.role],g=growth(h.lv)*RMULT[d.r]*(1+h.aw*.1),gab=h.aw>=2?1:0;
  const p={hp:0,atk:0,def:0,spd:0},x={crit:BASE.crit,cd:BASE.cd,ls:0,thorns:0,dr:0,healp:0,shieldp:0,en0:0,enp:0,dot:0,bj:0,ex:0,es:0,s0:0,fr:0},flat={hp:0,atk:0,def:0},keys={};
  const add=(st,v)=>{if(st in p)p[st]+=v;else x[st]+=v;};
  TREE[d.role].forEach((b,i)=>b.nodes.slice(0,h.tal[i]).forEach(n=>{for(const k in n.s)add(k,n.s[k]);if(n.k)keys[n.k]=1;}));
  const cnt={};for(const i of o.gear||gearOf(s,id)){cnt[i.set]=(cnt[i.set]||0)+1;if(SLOT[i.slot].main)flat[SLOT[i.slot].main]+=itemFlat(i);else add(SUBS[i.main].s,ringVal(i));
    for(const k in i.subs)add(SUBS[k].s,subVal(k,i.subs[k],i));add(...grundBonus(i));const e=eigen(i);if(e)add(EIGEN[e].s,eigenVal(i));}
  const sets=[];for(const k in cnt){const n=Math.floor(cnt[k]/SETS[k].n);for(let j=0;j<n;j++){for(const q in SETS[k].s)add(q,SETS[k].s[q]);sets.push(k);}}
  const b=o.bonus||{};for(const k in b)add(k,b[k]);
  if(d.f==='grab')x.ls+=GABE.grab[gab];if(d.f==='licht')x.enp+=GABE.licht[gab];if(h.aw>=4)x.en0+=50;
  const st={hp:Math.round((BASE.hp*g+flat.hp)*R.hp*(1+p.hp)),atk:Math.round((BASE.atk*g+flat.atk)*R.atk*(1+p.atk)),def:Math.round((BASE.def*g+flat.def)*R.def*(1+p.def)),spd:Math.round(BASE.spd*R.spd*(1+p.spd)),...x,keys,sets};
  st.power=Math.round((st.hp*.16+st.atk*2.2*(1+Math.min(1,st.crit)*(st.cd-1))+st.def*1.1)*(st.spd/100)*(1+x.ls+x.enp*.5+x.healp*.5+x.shieldp*.3+x.dr+x.thorns*.4+x.s0*.6+x.bj*.35+x.ex*.35+x.es*.25+x.fr*.4+x.dot*.15+x.en0*.0015));
  return st;}
// Secrets sind Joker: Sie zählen für den Teambonus als jede Fraktion. Ab Fusion 2 legt jeder Joker noch 5 % drauf.
function teamBonus(s){const b=teamBonus0(s.team),j=s.team.filter(u=>u&&istSecret(u)&&s.heroes[u]?.aw>=2).length;if(!j||!b.s.atk)return b;return{...b,d:`${b.d}, Joker +${j*5} %`,s:{atk:b.s.atk+j*.05,hp:b.s.hp+j*.05}};}
function teamBonus0(team){const c={};let j=0;team.filter(Boolean).forEach(i=>{if(istSecret(i))return j++;const f=HERO[hid(i)].f;c[f]=(c[f]||0)+1;});const v=Object.values(c),m=Math.max(0,...v)+j;
  if(m>=5)return{name:'Reines Blut',d:'5 gleiche: +25 % Angriff und Leben',s:{atk:.25,hp:.25}};
  if(v.length+j===5&&v.every(n=>n===1))return{name:'Großes Bündnis',d:'5 Fraktionen: +18 % Angriff und Leben',s:{atk:.18,hp:.18}};
  if(m===4)return{name:'Kampfbund',d:'4 gleiche: +18 % Angriff und Leben',s:{atk:.18,hp:.18}};
  if(m===3)return{name:'Schwurbund',d:'3 gleiche: +12 % Angriff und Leben',s:{atk:.12,hp:.12}};
  return{name:'Kein Teambonus',d:'Ab 3 Helden einer Fraktion oder 5 verschiedenen',s:{}};}
const teamPower=s=>{const b=teamBonus(s).s;return s.team.filter(Boolean).reduce((a,i)=>a+heroStats(s,i,{bonus:b}).power,0);};

/* ---------- Gegner ---------- */
const foeMul=n=>Math.pow(1.078,n-1)*(1+Math.min(n,30)*.012);
function foe(id,n,slot,o={}){const M=MOB[id]||{...HERO[id]},R=ROLE[M.role],m=foeMul(n)*(o.k||1),B=M.boss;
  return{id,name:M.name,f:M.f,role:M.role,boss:!!B,skill:M.skill||(HERO[id]&&HERO[id].skill),ops:M.ops||(HERO[id]&&HERO[id].ops)||null,slot,
    hp:Math.round(BASE.hp*.52*m*R.hp*(B?5.2:1)*(o.hp||1)),atk:Math.round(BASE.atk*.56*m*R.atk*(B?1.55:1)),def:Math.round(BASE.def*.8*m*R.def),spd:Math.round(92*R.spd),crit:.05,cd:1.5,ls:0,thorns:0,dr:0,healp:0,shieldp:0,en0:0,enp:B?.1:-.15,dot:0,keys:{}};}
function stageFoes(n){const R=REGION[Math.floor((n-1)/10)%10],i=(n-1)%10;
  if(i===9)return[foe(R.boss,n,0),...(n>10?[foe(R.mobs[1],n,2),foe(R.mobs[1],n,4)]:[])];
  const c=Math.min(5,2+Math.floor(i/3)+(n>10?1:0));const out=[];for(let k=0;k<c;k++){const tank=k<2;out.push(foe(i===4&&k===0?R.elite:R.mobs[(k+(i%2))%2],n,k,i===4&&k===0?{hp:1.6}:{}));}
  return out;}
const dunLevel=l=>3+l*5;
function dungeonFoes(k,l){const D=DUNGEON[k],n=dunLevel(l);return[foe(D.boss,n,0),...D.adds.map((a,i)=>foe(a,n,i+1+(i>0?1:0)))].map((f,i)=>({...f,slot:[0,1,2,4][i]}));}
function titanFoe(s){const f=foe('splittertitan',Math.max(5,s.stage),0);f.hp=1e15;f.titan=1;f.atk=Math.round(f.atk*.8);return f;}

/* ---------- Belohnungen ---------- */
const stageGold=n=>Math.round(26*Math.pow(1.072,n-1)),stageEss=n=>Math.round(5*Math.pow(1.062,n-1));
const idleRate=s=>{const n=Math.max(1,s.stage-1);return{gold:stageGold(n)/26,essenz:stageEss(n)/26,kristall:.011+n*.0002};};
function chest(s){const sec=Math.min(CHEST_CAP,Math.max(0,(now()-s.chestT)/1000)),r=idleRate(s);
  return{sec,gold:Math.floor(r.gold*sec),essenz:Math.floor(r.essenz*sec),kristall:Math.floor(r.kristall*sec)};}
// Teile der Idle-Truhe: alle 30 Minuten 35 % Chance, 12 Stunden lang. Der Zufall hängt fest an der Uhrzeit, Neuladen ändert also nichts. Angefangene Zeit bleibt beim Öffnen erhalten
const TEIL_MS=30*60e3,TEIL_MAX=24,TEIL_CHANCE=.35;
function fest(saat,f){const alt=Math.random;let a=(Math.floor(saat/1000)^Math.floor(saat/4294967296)*2654435761)>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};try{Math.random();return f();}finally{Math.random=alt;}}
function chestTeile(s){const n=Math.min(TEIL_MAX,Math.max(0,Math.floor((now()-s.chestI)/TEIL_MS))),ilv=Math.max(1,s.stage-1),L=[];
  for(let k=0;k<n;k++){const i=fest(s.chestI+k*TEIL_MS,()=>Math.random()<TEIL_CHANCE?makeItem(s,ilv,{set:weltSet(ilv)}):null);if(i)L.push(i);}
  s.chestI=n===TEIL_MAX?now():s.chestI+n*TEIL_MS;return L;}
function give(s,r){for(const k of RES)if(r[k])s[k]+=r[k];if(r.rolle)s.rolle.alle+=r.rolle;if(r.brolle)s.rolle.basis+=r.brolle;if(r.frolle)for(const f in FACTION)s.rolle[f]+=r.frolle;for(const f in FACTION)if(r['r_'+f])s.rolle[f]+=r['r_'+f];}
function regenKeys(s){if(s.schluessel>=KEY_MAX){s.keyT=now();return;}const n=Math.floor((now()-s.keyT)/KEY_MS);if(n>0){s.schluessel=Math.min(KEY_MAX,s.schluessel+n);s.keyT+=n*KEY_MS;}}
// Beutel: 200 Plätze, erweiterbar wie das Heldeninventar. Legendär und Mythisch werden nie automatisch verkauft, sie passen immer hinein. autoV = bis zu welcher Seltenheit neue Teile gleich verkauft werden (-1 = aus)
const BAG0=200,BAG_MAX=600,beutelZahl=s=>s.items.filter(x=>!x.on).length;
function addItem(s,i){if(i.r<3&&(i.r<=s.autoV||beutelZahl(s)>=s.beutel)){i.weg=sellVal(i);s.gold+=i.weg;return false;}s.items.push(i);return true;}
// Fundorte: 70 % der Beute einer Welt kommt aus ihren eigenen Sets, 30 % aus den übrigen normalen. Im Endlos-Teil genauso
const weltNr=n=>Math.floor((n-1)/10)%10,NORMAL=Object.keys(SETS).filter(k=>!SETS[k].b);
const weltSet=n=>{const E=REGION[weltNr(n)].set;return pick(Math.random()<.7?E:NORMAL.filter(k=>!E.includes(k)));};
const fundort=set=>{if(set==='titan')return'Splittertitan';const D=Object.values(DUNGEON).find(d=>d.set===set);if(D)return D.name;const w=REGION.findIndex(r=>r.set.includes(set));return`${REGION[w].name} (Stufe ${w*10+1} bis ${w*10+10})`;};
const stufenLohn=(n,first)=>{const m=(first?2:1)*(n%10?1:3);return{gold:Math.round(stageGold(n)*m),essenz:Math.round(stageEss(n)*m)};},TEIL_ERST=.4,TEIL_WDH=.11;
function winStage(s,n){const first=n===s.stage,boss=n%10===0,r={...stufenLohn(n,first),items:[]};
  if(first){r.brolle=boss?5:1;r.kristall=boss?200:25;s.stage++;if(boss)r.rolle=2;}
  if(boss&&first){r.schluessel=1;r.items.push(makeItem(s,n,{min:2,luck:1,set:pick(REGION[weltNr(n)].set)}));}
  else if(Math.random()<(first?TEIL_ERST:TEIL_WDH)||n===2)r.items.push(makeItem(s,n,{set:weltSet(n)}));
  s.n.win++;give(s,r);r.items.forEach(i=>addItem(s,i));return r;}
// Boss-Teile sind mindestens episch, landen immer im Beutel und sind geschützt
function bossTeil(s,set,ilv,chance){if(Math.random()>=chance)return null;const x=Math.random(),i=makeItem(s,ilv,{set,r:x<.04?4:x<.26?3:2});i.lock=true;s.items.push(i);return i;}
function jagdLohn(s,k,l){const n=dunLevel(l),r={gold:Math.round(stageGold(n)*(k==='mine'?1.2:.6)),items:[]};if(k==='gruft')r.essenz=Math.round(stageEss(n)*.8);const i=bossTeil(s,DUNGEON[k].set,n,BEUTE.jagd);if(i)r.items.push(i);give(s,r);return r;}
function dungeonReward(s,k,l,first){const n=dunLevel(l),r={items:[]};
  if(k==='schmiede'){r.items.push(makeItem(s,n,{min:l>=10?2:1,luck:.6}));if(Math.random()<.5)r.items.push(makeItem(s,n,{min:1,luck:.6}));r.gold=stageGold(n)*3;}
  if(k==='gruft')r.essenz=stageEss(n)*26;
  if(k==='mine'){r.gold=stageGold(n)*24;r.kristall=first?150:15;}
  if(first&&k!=='mine')r.kristall=60;
  give(s,r);r.items.forEach(i=>addItem(s,i));const b=bossTeil(s,DUNGEON[k].set,n,BEUTE.key);if(b){r.items.unshift(b);r.boss=b;}return r;}
const titanStep=t=>9000*Math.pow(1.6,t);
function titanReward(s,dmg){let t=0;while(dmg>=titanStep(t))t++;const neu=Math.max(0,t-s.titanTier);const r={gold:Math.round(stageGold(s.stage)*(8+t)),essenz:Math.round(stageEss(s.stage)*(6+t)),kristall:neu*80,items:[]};
  s.titanTier=Math.max(t,s.titanTier);s.titanBest=Math.max(s.titanBest,Math.round(dmg));s.n.titan++;give(s,r);const b=bossTeil(s,'titan',Math.max(5,s.stage),BEUTE.titan);if(b){r.items.push(b);r.boss=b;}return{...r,neu,tier:t};}

/* ---------- Beschwören ---------- */
const SECRET=.0002; // Chance je Secret und Beschwörung, ohne Garantie. Steht im Portal und im Index.
// Sieben Tore (b): „basis“ = Wandererruf (1 bis 5 Sterne), „alle“ = Legendenruf (3 bis 5 Sterne), beide mit Helden jeder Fraktion, dazu die fünf Fraktionstore. Eine Legendenrolle („alle“) gilt auch in den Fraktionstoren.
// Wünsche: Im Fraktionstor zählen die der Fraktion, in den beiden Rufen alle zusammen.
const FRAKT=Object.keys(FACTION),tor=b=>FACTION[b]||b==='basis'?b:'alle',chancen=b=>RATE[b==='basis'?b:'alle'];
const wunschListe=(s,r,f)=>(FACTION[f]?s.wunsch[f]||[]:Object.values(s.wunsch).flat()).filter(i=>HERO[i]&&HERO[i].r===r);
// Preis für n Beschwörungen: erst Rollen der Fraktion, dann allgemeine Rollen, der Rest in Kristallen
function preis(s,b,n){const k=tor(b),r=Math.min(n,s.rolle[k]),a=!FACTION[k]?0:Math.min(n-r,s.rolle.alle),x=(n-r-a)*ROLLEN[k].preis;return{k,rollen:r,alle:a,kristall:x,geht:s.kristall>=x};}
function zahle(s,b,n){const p=preis(s,b,n);if(!p.geht)return false;s.rolle[p.k]-=p.rollen;s.rolle.alle-=p.alle;s.kristall-=p.kristall;return true;}
const pityVon=s=>s.pity; // ein Zähler für alle Tore
const secrets=f=>Object.keys(HERO).filter(i=>HERO[i].r===4&&(!f||HERO[i].f===f));
function pullOne(s,b,min=1){const f=FACTION[b]?b:null,basis=b==='basis',G=basis?[]:secrets(f),R=chancen(b);s.n.pull++;if(G.length&&(s.test?.secret||Math.random()<SECRET*G.length)){if(s.test)s.test.secret=0;return neuHeld(s,pick(G),4);}
  let x=Math.random(),r=basis?-1:1;for(const k of[3,2,1,0])if(R[k]){if(x<R[k]){r=k;break;}x-=R[k];}
  if(!basis){const p=s.pity+1;if(p>=PITY)r=3;r=Math.max(r,min);s.pity=r===3?0:p;}
  const w=wunschListe(s,r,f),alle=Object.keys(HERO).filter(i=>HERO[i].r===r&&(!f||HERO[i].f===f)),rest=alle.filter(i=>!w.includes(i));return neuHeld(s,pick(w.length&&(Math.random()<WUNSCH||!rest.length)?w:rest),r);}
function neuHeld(s,id,r){const o={id,r,...addHero(s,id)};s.heroes[o.uid].neu=1;return o;}
// Erster Held im Tutorial: immer ein epischer Angreifer, damit der Einstieg gelingt
function pullStart(s){const id=pick(Object.keys(HERO).filter(i=>HERO[i].r===2&&(HERO[i].role==='kaempfer'||HERO[i].role==='schuetze')));s.n.pull++;return neuHeld(s,id,2);}
// Verstärkung im Tutorial: Tank, Heiler und Fernkampf aus verschiedenen Fraktionen
function pullHilfe(s){const fr=new Set(Object.keys(s.heroes).map(u=>HERO[hid(u)].f));return['tank','heiler','schuetze'].map(ro=>{const a=Object.keys(HERO).filter(i=>HERO[i].r===1&&HERO[i].role===ro),b=a.filter(i=>!fr.has(HERO[i].f)),id=pick(b.length?b:a);fr.add(HERO[id].f);s.n.pull++;return neuHeld(s,id,1);});}
function pullMany(s,n,b){const out=[];for(let i=0;i<n;i++)out.push(pullOne(s,b,n===10&&i===9&&!out.some(o=>o.r>1)?2:1));return out;}

/* ---------- Tage, Wochen, Aufgaben, Kalender ---------- */
const tagKey=(t=now())=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const wochKey=(t=now())=>{const d=new Date(t);d.setHours(12);d.setDate(d.getDate()-(d.getDay()+6)%7);return tagKey(d);};
// Neuer Tag oder neue Woche: Zähler merken, Aufgaben zurücksetzen
function tageswechsel(s){let neu=false;if(s.tag.d!==tagKey()){s.tag={d:tagKey(),n:{...s.n},ok:[]};neu=true;}if(s.woche.d!==wochKey())s.woche={d:wochKey(),n:{...s.n},ok:[]};return neu;}
const werkStand=(s,art,q)=>Math.max(0,(s.n[q.k]||0)-(s[art].n[q.k]||0));
const werkBereit=(s,art,L)=>L.some((q,i)=>!s[art].ok.includes(i)&&werkStand(s,art,q)>=q.z)||(!s[art].ok.includes('alle')&&L.every((q,i)=>s[art].ok.includes(i)));
function werkHol(s,art,L,i){const o=s[art].ok;if(o.includes(i))return null;if(i==='alle'){if(!L.every((q,j)=>o.includes(j)))return null;const r=art==='tag'?TAGLOHN:WOCHENLOHN;o.push('alle');if(art==='tag')s.n.tage++;give(s,r);return r;}
  const q=L[i];if(!q||werkStand(s,art,q)<q.z)return null;o.push(i);give(s,q.r);return q.r;}
const loginBereit=s=>s.login.d!==tagKey();
function loginHol(s){if(!loginBereit(s))return null;const r=KALENDER[s.login.nr%KALENDER.length];s.login.d=tagKey();s.login.nr++;give(s,r);return r;}

/* ---------- Türme: endlos, jede Etage etwas schwerer ---------- */
const turmStufe=l=>2+Math.round(l*1.7);
function turmFoes(k,l){const n=turmStufe(l),F=Object.keys(FACTION),f=k==='alle'?F[(l-1)%5]:k,[M,B]=TURMVOLK[f];if(l%10===0)return[foe(B[(l/10-1)%2|0],n,0),foe(M[l%4],n,2),foe(M[(l+1)%4],n,4)];
  if(l%5===0){const H=Object.keys(HERO).filter(i=>HERO[i].r>0&&HERO[i].r<4&&(k==='alle'||HERO[i].f===k)),vorn=H.filter(i=>['tank','kaempfer'].includes(HERO[i].role)),hint=H.filter(i=>!vorn.includes(i)),w=(L,i)=>L[(l*3+i*5)%L.length],T=[w(vorn,0),w(vorn,1),w(hint,0),w(hint,1),w(hint,2)].slice(0,k==='alle'?5:4);return[...new Set(T)].map((id,i)=>foe(id,n,i,{k:.92}));}
  return Array.from({length:Math.min(5,3+(l>8)+(l>20))},(_,i)=>foe(M[(i+l)%4],n,i));}
function turmLohn(s,k,l){const n=turmStufe(l),z=l%10===0,r={gold:Math.round(stageGold(n)*6),kristall:z?100:20};if(k==='alle')r.rolle=z?5:1;else r['r_'+k]=z?3:1;s.turm[k]++;s.n.turm++;give(s,r);return r;}
// Fraktionstürme: das stärkste Team dieser Fraktion tritt von selbst an
function turmTeam(s,k){if(k==='alle')return s.team;const P={};for(const u in s.heroes)if(HERO[hid(u)].f===k)P[u]=heroStats(s,u).power;const L=Object.keys(P).sort((a,b)=>P[b]-P[a]).filter((u,i,a)=>a.findIndex(x=>hid(x)===hid(u))===i),vorn=L.filter(u=>['tank','kaempfer'].includes(HERO[hid(u)].role)).slice(0,2),rest=L.filter(u=>!vorn.includes(u)),T=[vorn[0]||null,vorn[1]||null,null,null,null];for(const i of[2,3,4,1,0])if(!T[i])T[i]=rest.shift()||null;return T;}

/* ---------- Kampf ---------- */
const VORTEIL=.25; // Feuer > Natur > Wasser > Feuer, Licht und Schatten schlagen sich gegenseitig
const ULTT=.45,rate=(B,u)=>(u.spd/100)*(1+B.has(u,'haste'))*(1-(B.has(u,'slow')||0)); // Ausholzeit der Ulti; Tempo, mit dem der nächste Angriff näher rückt
// Plätze: 0,1 vorn · 2,3,4 hinten
class Battle{
  constructor(heroes,foes,o={}){this.u=[];this.t=0;this.over=null;this.ev=[];this.limit=o.limit||90;this.dealt=0;this.auto=true;this.wait=o.wait??.9;
    heroes.forEach(h=>this.u.push(this.unit(h,0)));foes.forEach(f=>this.u.push(this.unit(f,1)));
    for(const u of this.u){if(u.f==='flut'&&!u.boss)u.sh+=u.max*GABE.flut[u.gab||0];if(u.s0)u.sh+=u.max*u.s0;if(u.keys.opener){u.sh+=u.max*.25;this.st(u,{k:'taunt',t:4});}}}
  unit(d,side){return{...d,side,max:d.hp,cur:d.hp,en:Math.min(90,d.en0||0),cdw:Math.random()*.5+.35,sh:0,st:[],dead:false,hits:0,out:0,healed:0,tick:1};}
  has(u,k){let v=0;for(const s of u.st)if(s.k===k)v=Math.max(v,s.v||1);return v;}
  st(u,e,src){if(u.dead)return;if(e.k==='stun'&&(u.boss)){e={...e,t:e.t*.4};}const o=u.st.find(s=>s.k===e.k&&(e.k!=='poison'||s.n>=5));const x={...e,dps:e.m&&src?src.atk*e.m*(1+(src.dot||0)):0,src};
    if(o&&e.k!=='poison'){o.t=Math.max(o.t,e.t);o.dps=Math.max(o.dps||0,x.dps);o.v=Math.max(o.v||0,e.v||0);}else if(e.k==='poison'){if(u.st.filter(s=>s.k==='poison').length<5)u.st.push(x);}else u.st.push(x);
    this.ev.push({e:'status',u,k:e.k});}
  al(s){return this.u.filter(u=>u.side===s&&!u.dead);}
  front(s){const a=this.al(s),t=a.filter(u=>this.has(u,'taunt'));if(t.length)return t;const f=a.filter(u=>u.slot<2);return f.length?f:a;}
  target(u){const F=this.front(1-u.side);if(u.role==='schuetze'&&!F.some(x=>this.has(x,'taunt'))&&u.side===0){const a=this.al(1-u.side);return a.reduce((m,x)=>x.cur<m.cur?x:m,a[0]);}return F.reduce((m,x)=>Math.abs(x.slot%2-u.slot%2)<Math.abs(m.slot%2-u.slot%2)?x:m,F[0]);}
  hit(a,b,m,o={}){if(!b||b.dead||a.dead)return 0;
    let atk=a.atk*(1+this.has(a,'atkup')*1-this.has(a,'atkdown')*1);let df=b.def*(1+this.has(b,'defup')-this.has(b,'defdown'));
    let d=atk*m*(1-df/(df+atk*2.6))*(.93+Math.random()*.14);const crit=Math.random()<a.crit+(o.crit||0);if(crit)d*=a.cd;
    if(FACTION[a.f].beats===b.f)d*=1+VORTEIL;if(a.keys.rage&&a.cur<a.max*.5)d*=1.4;if(a.keys.execute&&b.cur<b.max*.35)d*=1.6;if(a.bj&&b.boss)d*=1+a.bj;if(a.ex&&b.cur<b.max*.35)d*=1+a.ex;if(a.es&&b.cur>b.max*.8)d*=1+a.es;d*=1-Math.min(.6,b.dr);
    const g=!b.keys.guard&&this.al(b.side).find(x=>x.keys.guard&&x!==b);if(g){this.hurt(g,d*.2,a,{quiet:1});d*=.8;}
    this.hurt(b,d,a,{crit,adv:FACTION[a.f].beats===b.f});
    const ls=a.ls+(o.drain||0);if(ls>0)this.heal(a,a,d*ls,1);
    if(b.thorns&&!o.th&&!b.dead)this.hurt(a,d*b.thorns,b,{quiet:1});
    if(crit&&a.keys.critenergy)this.energy(a,12);
    if(a.f==='glut'&&Math.random()<GABE.glut[a.gab||0])this.st(b,{k:'burn',t:3,m:.2},a);
    if(a.fr&&Math.random()<a.fr)this.st(b,{k:'slow',t:2.5,v:.3},a);
    if(o.add)this.st(b,o.add,a);
    if(b.keys.retaliate&&++b.hits%5===0)this.st(a,{k:'stun',t:1},b);
    return d;}
  hurt(b,d,a,o={}){if(b.dead)return;d=b.gott?1:Math.max(1,d);const raw=d;if(b.sh>0){const q=Math.min(b.sh,d);b.sh-=q;d-=q;}b.cur-=d;if(a){a.out+=raw;if(a.side===0)this.dealt+=raw;}
    this.energy(b,Math.min(12,raw/b.max*45));this.ev.push({e:'dmg',u:b,a,v:raw,crit:o.crit,adv:o.adv,dot:o.dot,quiet:o.quiet});
    if(b.cur<=0){if(b.keys.undying&&!b.used){b.used=1;b.cur=b.max*.3;this.ev.push({e:'text',u:b,s:'Unsterblich!'});return;}
      b.cur=0;b.dead=true;b.st=[];b.sh=0;this.ev.push({e:'die',u:b});if(b.keys.lastlight)this.al(b.side).forEach(x=>this.heal(b,x,x.max*.4));}}
  heal(a,b,v,quiet){if(b.dead)return;v*=1+(a.healp||0);const n=Math.min(v,b.max-b.cur);b.cur+=n;a.healed+=n;if(a.keys.overheal&&v>n)b.sh=Math.min(b.max*.3,b.sh+(v-n));if(!quiet||n>b.max*.04)this.ev.push({e:'heal',u:b,v});}
  energy(u,v){if(!u.dead&&u.en<100)u.en=Math.min(100,u.en+v*(1+u.enp));}
  who(u,o){const E=this.al(1-u.side),A=this.al(u.side);switch(o.to){case'all':return E;case'front':{const f=E.filter(x=>x.slot<2);return f.length?f:E;}case'back':{const f=E.filter(x=>x.slot>1);return f.length?f:E;}
    case'rand':return Array.from({length:o.n||1},()=>pick(E));case'weak':return[E.reduce((m,x)=>x.cur<m.cur?x:m,E[0])];case'first':return Array(o.n||1).fill(this.target(u));
    case'self':return[u];case'team':return A;case'low':return A.slice().sort((a,b)=>a.cur/a.max-b.cur/b.max).slice(0,o.n||1);}return[];}
  cast(u){if(u.dead||u.en<100||this.over)return;u.en=0;this.ev.push({e:'cast',u,s:u.skill});const k=u.pow||1,lang=1+(k-1)*.5;
    for(const o of u.ops){if(!this.al(1-u.side).length)break;
      if(o.op==='dmg')this.who(u,o).forEach(b=>this.hit(u,b,o.m*k,o));
      if(o.op==='heal')this.who(u,o).forEach(b=>this.heal(u,b,u.atk*o.m*k));
      if(o.op==='healhp')this.who(u,o).forEach(b=>this.heal(u,b,b.max*o.hp));
      if(o.op==='shield')this.who(u,o).forEach(b=>{b.sh=Math.min(b.max*.6,b.sh+u.max*(o.to==='self'?1:.8)*o.hp*k*(1+u.shieldp));this.ev.push({e:'shield',u:b});});
      if(o.op==='buff')this.who(u,o).forEach(b=>this.st(b,{k:o.k,t:o.t*lang,v:o.v,m:o.m},u));
      if(o.op==='taunt')this.st(u,{k:'taunt',t:o.t*lang});
      if(o.op==='energy')this.al(u.side).forEach(b=>b!==u&&this.energy(b,o.v));
      if(o.op==='revive'){const d=this.u.find(x=>x.side===u.side&&x.dead);if(d){d.dead=false;d.cur=d.max*o.hp;d.en=0;d.cdw=1;this.ev.push({e:'revive',u:d});}else this.al(1-u.side).forEach(b=>this.hit(u,b,o.m*k));}}
    if(u.aw>=5)this.energy(u,30);
    if(u.keys.haste)this.al(u.side).forEach(b=>this.st(b,{k:'haste',t:5,v:.2}));
    if(u.keys.echo&&!u.echoing&&Math.random()<.3){u.echoing=1;u.en=100;this.ev.push({e:'text',u,s:'Echo!'});this.cast(u);u.echoing=0;}}
  step(dt){if(this.over)return;if(this.wait>0){this.wait-=dt;return;}this.t+=dt;const rage=this.t>45?1+(this.t-45)*.05:1;
    for(const u of this.u){if(u.dead)continue;
      u.tick-=dt;if(u.tick<=0){u.tick+=1;let dot=0,src=null,hot=0;for(const s of u.st){if(s.k==='burn'||s.k==='poison'){dot+=s.dps;src=s.src;}if(s.k==='hot')hot+=s.dps;}
        if(u.f==='wurzel'&&!u.boss)hot+=u.max*GABE.wurzel[u.gab||0];if(hot)this.heal(u,u,hot,hot<u.max*.02);if(dot){this.hurt(u,dot,src,{dot:1});if(u.dead)continue;}}
      for(const s of u.st)s.t-=dt;if(u.st.some(s=>s.t<=0))u.st=u.st.filter(s=>s.t>0);
      if(this.has(u,'stun'))continue;
      if(u.en>=100&&u.ops&&(this.auto||u.side===1)){if(!(u.hold>0)){u.hold=ULTT;}u.hold-=dt;if(u.hold<=0){u.hold=0;this.cast(u);u.cdw=Math.max(u.cdw,.7);}continue;}
      u.cdw-=dt*(u.spd/100)*(1+this.has(u,'haste'))*(1-(this.has(u,'slow')||0));
      if(u.cdw<=0){u.cdw+=1.55;const b=u.role==='heiler'&&u.side===0&&this.al(0).some(x=>x.cur<x.max*.85)?null:this.target(u);
        if(!b&&u.role==='heiler'){const w=this.who(u,{to:'low'})[0];this.ev.push({e:'atk',u,b:w,heal:1});this.heal(u,w,u.atk*.7);this.energy(u,20);continue;}
        if(!b)continue;this.ev.push({e:'atk',u,b});this.hit(u,b,(u.side?rage:1));this.energy(u,20);
        if(u.keys.chain){const e=this.al(1-u.side).filter(x=>x!==b);if(e.length)this.hit(u,pick(e),.5);}}
      if(!this.al(1).length){this.over='win';break;}if(!this.al(0).length){this.over='lose';break;}}
    if(!this.over&&!this.al(1).length)this.over='win';if(!this.over&&!this.al(0).length)this.over='lose';if(!this.over&&this.t>=this.limit)this.over='time';}
}
function teamUnits(s){const b=teamBonus(s).s;return s.team.map((uid,slot)=>{if(!uid)return null;const id=hid(uid),d=HERO[id],h=s.heroes[uid];return{id,uid,slot,name:d.name,f:d.f,role:d.role,skill:d.skill,ops:d.ops,aw:h.aw,gab:h.aw>=2?1:0,pow:h.aw>=5?1.6:h.aw>=3?1.25:1,...heroStats(s,uid,{bonus:b})};}).filter(Boolean);}

/* ---------- Automatik-Helfer ---------- */
function autoEquip(s,id){let c=0;for(const slot of[...Object.keys(SLOT),...Object.keys(SLOT)]){const cur=s.items.find(i=>i.on===id&&i.slot===slot);const f=s.items.filter(i=>!i.on&&i.slot===slot);if(!f.length)continue;
    const val=i=>{const g=gearOf(s,id).filter(x=>x.slot!==slot);return heroStats(s,id,{gear:[...g,i]}).power;};let best=cur,bv=cur?val(cur):0;for(const i of f){const v=val(i);if(v>bv){bv=v;best=i;}}
    if(best!==cur){if(cur)cur.on=null;best.on=id;c++;s.n.equip++;}}return c;}
function levelUp(s,id){const h=s.heroes[id],g=costGold(h.lv),e=costEss(h.lv);if(h.lv>=lvCap(h)||s.gold<g||s.essenz<e)return false;s.gold-=g;s.essenz-=e;h.lv++;s.n.lvl++;return true;}
if(typeof module!=='undefined')module.exports={};
