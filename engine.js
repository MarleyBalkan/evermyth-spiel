// Spielregeln ohne Grafik: Werte, Wirtschaft, Beute und die Kampfsimulation.
const now=()=>Date.now();
const pick=a=>a[Math.floor(Math.random()*a.length)];
const maxLv=s=>Math.max(0,...Object.values(s.heroes).map(h=>h.lv));
// Freischaltungen (Tabelle FREIAB in data.js). „Stufe X“ heißt immer: Stufe X ist geschafft. offen[k] = schon gefeiert, bei alten Spielständen von Anfang an
const offen=(s,k)=>!FREIAB[k]||!!s.offen[k]||s.stage>FREIAB[k].st;
const freiNeu=s=>Object.keys(FREIAB).find(k=>!s.offen[k]&&s.stage>FREIAB[k].st),freiNaechst=s=>Object.keys(FREIAB).find(k=>!offen(s,k));
function freiFeiern(s,k){if(s.offen[k]||!offen(s,k))return null;s.offen[k]=1;const r=konkret(s,{...FREIAB[k].r});give(s,r);if(r.teil){r.items=[makeItem(s,{slot:'waffe',r:1})];addItem(s,r.items[0]);}return r;}
/* ---------- Siegel und Zyklen (Umbau Schritt 2) ----------
   Jeder Welt-Boss gibt einmal ein Siegel: dauerhaft +1 % Leben, Angriff und Verteidigung fürs ganze Team. Das folgt direkt aus der höchsten Stufe, zählt also auch nachträglich */
const SIEGEL_PLUS=.01,siegelZahl=s=>Math.max(0,Math.min(10,Math.floor((s.stage-1)/10)))||0;
const dauerPlus=s=>{const w=siegelZahl(s)*SIEGEL_PLUS,a=wAura(s,wDa(s));return{hp:w+a.hp,atk:w+a.atk,def:w+a.def};};
/* ---------- Wächter (S.wae): st = Stücke an der Statue, b = lose Bruchstücke, k = Kokons, kern = Wächterkerne, seit = Kokons ohne Legendären, akt = steht hinter dem Team, hab = {Kennung:{lv,plus}},
   halle = die Halle ist da, dt/dk = Dungeons, die heute schon ein Bruchstück gaben, rt = Tag, an dem der Aschenrabe eines brachte, boss = Welt-Bosse, die ihre Kerne schon gaben ---------- */
const WMAX=30,WPLUS=5,WZWEIT=3,STATUE=20,JE_KOKON=10,WDOPPELT=5,WPITY=30,WCHANCE={1:.7,2:.25,3:.05},KERN={boss:5,titan:3};
const wNeu=()=>({st:0,b:0,k:0,kern:0,seit:0,akt:'',hab:{},halle:0,dt:'',dk:[],rt:'',boss:0,n:0});
const wDa=s=>s.wae?.hab[s.wae.akt]?s.wae.akt:'',wWach=s=>Object.keys(s.wae.hab).length>0,wKosten=lv=>3+Math.floor(lv/2),wBild=(id,h)=>'w_'+id+(h?.plus>=WZWEIT?'_z':'');
const wFaktor=h=>(1+.03*(h.lv-1))*(1+.1*h.plus),wKraft=h=>(1+.015*(h.lv-1))*(1+.06*h.plus);
function wAura(s,id,h=s.wae?.hab[id]){const a=WAECHTER[id]?.a;if(!a||!h)return{hp:0,atk:0,def:0};const f=wFaktor(h);return{hp:a.hp*f,atk:a.atk*f,def:a.def*f};}
function wEinheit(s){const id=wDa(s);if(!id)return null;const h=s.wae.hab[id],W=WAECHTER[id];return{w:id,id:wBild(id,h),name:W.name,skill:W.k,c:W.c,f:W.f,ops:W.ops,k:wKraft(h)};}
// Bruchstücke: die ersten 20 setzen den Steinwolf zusammen, danach werden je 10 zu einem Kokon
function bruch(s,n){const w=s.wae;w.halle=w.halle||1;const a=Math.min(n,STATUE-w.st);w.st+=a;w.b+=n-a;const k=Math.floor(w.b/JE_KOKON);w.b-=k*JE_KOKON;w.k+=k;return n;}
function wWecken(s){const w=s.wae;if(w.st<STATUE||wWach(s))return false;w.hab.steinwolf={lv:1,plus:0};w.akt='steinwolf';return true;}
function wBekommen(s,id){const w=s.wae,h=w.hab[id],r=WAECHTER[id].r;if(!h){w.hab[id]={lv:1,plus:0};return{id,r,neu:1};}if(h.plus<WPLUS){h.plus++;return{id,r,plus:h.plus};}bruch(s,WDOPPELT);return{id,r,bruch:WDOPPELT};}
function wZiehen(s,n){const w=s.wae;if(!wWach(s)||w.k<n)return null;w.k-=n;w.n+=n;return Array.from({length:n},()=>{w.seit++;const x=Math.random(),r=w.seit>=WPITY||x<WCHANCE[3]?3:x<WCHANCE[3]+WCHANCE[2]?2:1;if(r===3)w.seit=0;return wBekommen(s,pick(Object.keys(WAECHTER).filter(i=>WAECHTER[i].r===r)));});}
function wLevel(s,id){const w=s.wae,h=w.hab[id];if(!h||h.lv>=WMAX||w.kern<wKosten(h.lv))return false;w.kern-=wKosten(h.lv);h.lv++;return true;}
const wBezahlt=lv=>{let k=0;for(let l=1;l<lv;l++)k+=wKosten(l);return k;};
function wZurueck(s,id){const h=s.wae.hab[id],k=wBezahlt(h.lv);s.wae.kern+=k;h.lv=1;return k;} // alle Kerne kommen zurück
// Der erste Sieg des Tages in jedem Dungeon gibt ein Bruchstück
const wDunOffen=(s,k)=>s.wae.dt!==tagKey()||!s.wae.dk.includes(k);
function wDungeon(s,k){const w=s.wae;if(!wDunOffen(s,k))return 0;if(w.dt!==tagKey()){w.dt=tagKey();w.dk=[];}w.dk.push(k);return 1;}
const rabeDa=s=>!!s.wae.halle&&s.wae.rt!==tagKey();
function rabeHol(s){if(!rabeDa(s))return 0;s.wae.rt=tagKey();return bruch(s,1);}
// Wächterkerne für jeden besiegten Welt-Boss, auch nachträglich
function wBoss(s){const n=Math.max(0,Math.floor((s.stage-1)/10)),k=Math.max(0,n-s.wae.boss)*KERN.boss;s.wae.boss=Math.max(n,s.wae.boss);s.wae.kern+=k;return k;}
const zyklus=n=>Math.floor((n-1)/100); // 0 = die ersten zehn Welten, 1 = Zyklus II und so weiter
const roem=n=>{let r='';for(const[v,z]of[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){r+=z;n-=v;}return r;},zykName=z=>`Zyklus ${roem(z+1)}${ZYKLUS[z]?' – '+ZYKLUS[z]:''}`;
const RES=['gold','essenz','kristall','schluessel'];
const KEY_MAX=6,KEY_MS=20*60e3,FREI={basis:8*3600e3,alle:48*3600e3},CHEST_CAP=12*3600,PITY=100;
// Chancen je Ruf (28.12.2026, Vorgabe des Nutzers): Schlüssel = r, also Sterne minus 2. Fraktionstore haben die Chancen des Legendenrufs
const RATE={basis:{'-1':.56,0:.34,1:.085,2:.0145,3:.0005},alle:{1:.7842,2:.2,3:.0158}},WUNSCH=.7; // WUNSCH = Anteil der 4- und 5-Sterne, die von der Wunschliste kommen

function newState(){
  return{v:1,saved:now(),gold:300,essenz:40,kristall:600,schluessel:4,keyT:now(),stage:1,farm:0,auto:true,speed:2,ton:true,volM:.65,volS:.8,fps:60,wenig:false,
    heroes:{},team:[null,null,null,null,null],index:{},lohn:{},nextHero:1,jagd:null,platz:PLATZ0,tut:0,
    items:[],nextItem:1,iidx:{},beutel:BAG0,autoV:-1,pity:0,frei:{basis:0,alle:0},chestT:now(),chestI:now(),dun:{schmiede:1,gruft:1,mine:1},titanTier:0,titanBest:0,quest:0,
    rolle:{basis:10,alle:5,glut:0,flut:0,wurzel:0,grab:0,licht:0},pityB:{},wunsch:{},wahlS:0,offen:{},herz:0,sgl:0,rahmen:null,ev:{w:'',ok:[]},pruef:{m:'',l:1},wae:wNeu(),lab:labNeu(),profil:PROFIL0(),lern:{},perlen:0,splitter:{glut:0,flut:0,wurzel:0,grab:0,licht:0},waehl:[],turm:{alle:1,glut:1,flut:1,wurzel:1,grab:1,licht:1},turmAuto:true,
    tag:{d:'',n:{},ok:[]},woche:{d:'',n:{},ok:[]},login:{d:'',nr:0},
    n:{lruf:0,fus:0,truhe:0,lvl:0,auf:0,turm:0,turmk:0,tage:0,pull:0,equip:0,talent:0,dungeon:0,bestUp:0,titan:0,awake:0,win:0},seen:{},gesehen:{}};
}
/* ---------- Heldeninventar: jeder beschworene Held ist ein eigenes Exemplar mit eigener Kennung, z. B. brandt~7 ---------- */
const hid=u=>u?String(u).split('~')[0]:u; // Kennung -> Held in data.js
const PLATZ0=200,PLATZ_PLUS=10,PLATZ_PREIS=100,PLATZ_MAX=600;
const newHero=id=>({id,lv:1,aw:0,tal:[0,0,0],ess:0,auf:0,pe:0}); // ess und pe = wirklich bezahlte Essenz und Seelenperlen, genau die kommen beim Abschied zurück. auf = Zahl der Aufstiege
const anzahl=s=>Object.keys(s.heroes).length,istSecret=u=>HERO[hid(u)].r===4;
// Gleiche 3-Sterne-Helden auf Level 1 liegen auf einem Stapel und brauchen zusammen nur einen Platz
const getragen=s=>new Set(s.items.map(i=>i.on).filter(Boolean));
const stapelbar=(s,u,on)=>{const h=s.heroes[u];return HERO[hid(u)].r<=1&&h.lv===1&&!h.aw&&!h.lock&&!s.team.includes(u)&&!on.has(u);};
function belegt(s){const on=getragen(s),k=new Set();let n=0;for(const u in s.heroes){if(stapelbar(s,u,on))k.add(hid(u));else n++;}return n+k.size;}
function addHero(s,id){const uid=id+'~'+s.nextHero++,neu=!s.index[id];s.heroes[uid]=newHero(id);if(HERO[id].r===4)s.heroes[uid].lock=true;s.index[id]=1;return{uid,neu};}
// Alte Spielstände: Doppelte lagen als Zähler am Helden, jetzt werden daraus einzelne Exemplare
// Vor dem Balance-Umbau (28.12.2026) war Essenz billiger: Helden aus alten Spielständen merken sich, was sie damals gekostet haben
const essAlt=lv=>{let e=0;for(let l=1;l<lv;l++)e+=Math.round(5*Math.pow(1.082,l-1)*(1+l*.04));return e;};
// Umbau vom 29.12.2026: Wer schon spielt, behält alles Freigeschaltete und bekommt Perlen und Splitter für geschaffte Turm-Etagen einmal nachgezahlt
function schritt1Alt(s){for(const k in FREIAB)if(FREIAB[k].st<=50)s.offen[k]=1;const r={perlen:0};for(const k in s.turm)for(let l=1;l<s.turm[k];l++){r.perlen+=turmPerlen(k,l);if(k!=='alle')r['s_'+k]=(r['s_'+k]||0)+turmSplitter(l);}give(s,r);s.nachlohn=r;s.quest=({10:9,11:10,12:11,13:12})[s.quest]??s.quest;if(s.tut<99)s.tut=[0,1,2,3,3,4,4,5,6][s.tut]??6;s.tag.ok=[];s.woche.ok=[];}
function altStand(s,d){wBoss(s);for(const u in s.heroes){const h=s.heroes[u];if(h.ess===undefined)h.ess=essAlt(h.lv);if(h.auf===undefined){h.auf=SPERRE.filter(g=>g<=h.lv).length;h.pe=0;}}if(d.offen===undefined&&(d.stage>1||d.n?.pull))schritt1Alt(s);itemStufe(s);teileUmbauen(s);if(d.chestI===undefined)s.chestI=s.chestT;const z=Object.values(s.pityB||{});if(z.length){s.pity=Math.min(PITY-1,Math.max(s.pity||0,...z));s.pityB={};}if(d.tut!==undefined)return s;s.tut=99;for(const u of Object.keys(s.heroes)){const h=s.heroes[u],id=hid(u),n=addHero(s,id).uid;s.heroes[n]={id,lv:h.lv,aw:h.aw||0,tal:h.tal||[0,0,0],ess:h.ess};delete s.heroes[u];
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
function fusion(s,u,w){if(!fVoll(s,u,w))return false;const L=w.flat(),K=fKosten(s,u);if(new Set(L).size!==L.length||L.some(x=>!s.heroes[x]||x===u||s.heroes[x].lock||s.team.includes(x))||K.some(([t],i)=>w[i].some(x=>!fArt(s,u,t,x))))return false;L.forEach(x=>entferne(s,x));s.heroes[u].aw++;s.n.awake++;s.n.fus++;return true;}
function entferne(s,u){const k=kosten(s.heroes[u].lv);s.gold+=k.gold;s.essenz+=s.heroes[u].ess||0;s.perlen+=s.heroes[u].pe||0;s.items.forEach(i=>{if(i.on===u)i.on=null;});delete s.heroes[u];}
const ABSCHIED={'-1':1,0:2,1:5,2:25,3:120,4:3000},abschied=(s,u)=>ABSCHIED[HERO[hid(u)].r]*(1+s.heroes[u].aw);
const LVCAP={'-1':50,0:50,1:50,2:65,3:80,4:110},lvCap=h=>{const r=HERO[h.id].r;return LVCAP[r]+h.aw*(r===4?15:20);};
const costGold=l=>Math.round(34*Math.pow(1.098,l-1)*(1+l*.06));
const costEss=l=>Math.round(5*Math.pow(1.094,l-1)*(1+l*.05));
// Aufstieg: Bei diesen Leveln ist ein Held gesperrt, bis er mit Seelenperlen aufsteigt
const SPERRE=[30,50,70,90,110,130,150,170],PERLEN=[10,40,100,220,450,900,1800,3500];
const gesperrt=h=>h.lv<lvCap(h)&&h.lv>=(SPERRE[h.auf||0]??1e9),aufKosten=h=>PERLEN[h.auf||0];
function aufsteigen(s,u){const h=s.heroes[u];if(!h||!gesperrt(h)||!offen(s,'aufstieg')||s.perlen<aufKosten(h))return false;const k=aufKosten(h);s.perlen-=k;h.pe=(h.pe||0)+k;h.auf=(h.auf||0)+1;s.n.auf++;s.n.lvl++;return true;}
const talPoints=h=>Math.floor(h.lv/5);
const talUsed=h=>h.tal[0]+h.tal[1]+h.tal[2];

/* ---------- Ausrüstung ---------- */
const itemMain=i=>SLOT[i.slot].main?'flat':'pct';
function rollRar(luck=0,min=0){const x=Math.random()/(1+luck);let r=x<.004?4:x<.03?3:x<.13?2:x<.45?1:0;return Math.max(r,min);}
// Teile haben keine Stufe: Alle wachsen mit der höchsten geschafften Stufe mit (seit 28.12.2026). ITEMST wird bei jedem Rechnen neu gesetzt
let ITEMST=1;const itemStufe=s=>ITEMST=Math.max(1,s.stage-1);
function makeItem(s,o={}){
  const slot=o.slot||pick(Object.keys(SLOT)),r=o.r??rollRar(o.luck,o.min),keys=Object.keys(SUBS);const subs={};
  for(let k=0;k<Math.min(4,r);k++){const a=pick(keys.filter(q=>!subs[q]));subs[a]=1;}
  const it={id:s.nextItem++,slot,r,set:o.set||pick(Object.keys(SETS).filter(k=>!SETS[k].b)),subs,on:null,lock:false};
  if(!SLOT[slot].main)it.main=pick(RINGMAIN);if(r>1)it.e=pick(eigenFuer(slot));
  return it;}
// Secret-Teile: r 5, set 'sec', kein Set, keine Fusion, immer geschützt
function secTeil(s,k){const d=SECTEIL[k],i={id:s.nextItem++,slot:d.slot,r:5,set:'sec',sec:k,subs:{...d.subs},on:null,lock:true};if(d.slot==='ring')i.main='atkp';s.items.push(i);fund(s,i);return i;}
// Item-Index: 0/fehlt = nie gefunden, 1 = gefunden, 2 = Belohnung abgeholt. Die Seltenheit ist egal
const iKey=i=>i.sec||i.slot+'_'+i.set,fund=(s,i)=>{const k=iKey(i);if(!s.iidx[k])s.iidx[k]=1;};
// Besonderheit eines Teils. Teile aus älteren Spielständen bekommen eine feste nach ihrer Nummer
const eigenFuer=slot=>Object.keys(EIGEN).filter(k=>EIGEN[k].p.includes(slot)),eigen=i=>{if(i.r<2||i.sec)return null;if(EIGEN[i.e])return i.e;const L=eigenFuer(i.slot);return L[i.id%L.length];};
// Fusion: i.f = 0 bis 5, jede Stufe ist so stark wie früher drei Gold-Aufwertungen. Ein Secret-Teil ist so stark wie ein mythisches auf +5
const FUS_MAX=5,fusMul=i=>1+(i.sec?FUS_MAX:i.f||0)*.27,rW=i=>Math.min(4,i.r);
const eigenVal=i=>EIGEN[eigen(i)].v*(1+(i.r-2)*.4),grundBonus=i=>{const[k,v]=SETS[i.set].g;return[k,v*(1+i.r*.15)];};
// Anteil am Grundwert: ein gewöhnliches Teil gibt etwa 18 %, ein mythisches etwa 60 %.
const itemPow=i=>(.18+.105*rW(i))*fusMul(i);
function itemFlat(i){const st=SLOT[i.slot].main;return Math.round(BASE[st]*growth(ITEMST)*itemPow(i));}
const ringVal=i=>SUBS[i.main].v*(2.2+rW(i)*1.1)*fusMul(i);
const subVal=(k,n)=>SUBS[k].v*n*1.35;
const itemWert=i=>i.r*10+(i.f||0); // nur zum Sortieren
const altUpCost=(ilv,r,up)=>Math.round(26*Math.pow(1.075,ilv)*(1+r*.5)*Math.pow(1.24,up));
const fusGold=i=>altUpCost(ITEMST,i.r,(i.f||0)*3);
const sellVal=i=>Math.round(14*Math.pow(1.072,ITEMST)*(1+i.r*1.2)*(1+(i.f||0)*1.2));
// Bei jeder Stufe wird ein Bonus stärker oder ein neuer kommt dazu. i.fb merkt sich welcher, damit Zurücksetzen ihn wieder nehmen kann
function bonusPlus(i){const ks=Object.keys(i.subs),frei=Object.keys(SUBS).filter(k=>!i.subs[k]),a=ks.length<4&&(Math.random()<.5||!ks.length)?pick(frei):pick(ks);i.subs[a]=(i.subs[a]||0)+1;return a;}
// Gleiches Teil = gleiches Set, gleicher Platz, gleiche Seltenheit, auf +0, nicht angelegt. Von selbst gewählt werden nur ungeschützte (itemOpfer), von Hand darf man alle nehmen
const gleiche=(s,i)=>i.sec?[]:s.items.filter(x=>x!==i&&!x.sec&&x.set===i.set&&x.slot===i.slot&&x.r===i.r&&!x.on&&!x.f);
const itemOpfer=(s,i)=>gleiche(s,i).filter(x=>!x.lock);
const opferOk=(s,i,L,n)=>{const G=gleiche(s,i);return L.length===n&&new Set(L).size===n&&L.every(x=>G.includes(x));};
const fusGeht=(s,i)=>!i.sec&&(i.f||0)<FUS_MAX&&itemOpfer(s,i).length>0;
function itemFusion(s,i,x){itemStufe(s);const g=fusGold(i);if(i.sec||(i.f||0)>=FUS_MAX||!opferOk(s,i,[x],1)||s.gold<g)return null;s.gold-=g;s.items=s.items.filter(q=>q!==x);
  (i.ein=i.ein||[]).push({...x,lock:false});const b=bonusPlus(i);(i.fb=i.fb||[]).push(b);i.f=(i.f||0)+1;if(i.f>(i.fm||0)){i.fm=i.f;s.n.fus++;}s.n.bestUp=Math.max(s.n.bestUp,i.f);return b;}
// Zurücksetzen: auf +0, alle wirklich eingesetzten Teile kommen zurück, das Gold nicht
function zurueck(s,i){if(!i.f)return 0;for(const k of i.fb||[])if(i.subs[k]&&--i.subs[k]<1)delete i.subs[k];const L=i.ein||[];s.items.push(...L);delete i.ein;delete i.fb;i.f=0;return L.length;}
// Hochschmelzen: 3 gleiche Teile werden 1 Teil der nächsten Seltenheit. Teile, die schon in der Fusion stecken, zählen mit, übrige kommen zurück
const drinZahl=i=>Math.min(2,(i.ein||[]).length);
function schmelzen(s,i,L){const n=2-drinZahl(i);if(i.sec||i.r>3||!opferOk(s,i,L,n))return false;const ein=(i.ein||[]).slice(0,2-n);zurueck(s,i);s.items=s.items.filter(x=>!L.includes(x)&&!ein.includes(x));
  const alt=eigen(i);i.r++;const frei=Object.keys(SUBS).filter(k=>!i.subs[k]);if(Object.keys(i.subs).length<4)i.subs[pick(frei)]=1;else i.subs[pick(Object.keys(i.subs))]++;if(i.r>1)i.e=alt||pick(eigenFuer(i.slot));delete i.fm;s.n.fus++;return true;}
// Zwei überzählige Secret-Teile gegen eins, das noch fehlt. Das letzte Exemplar und angelegte Teile bleiben
const secFehlt=s=>Object.keys(SECTEIL).filter(k=>!s.items.some(i=>i.sec===k));
const secUeber=s=>Object.keys(SECTEIL).flatMap(k=>s.items.filter(i=>i.sec===k).sort((a,b)=>!!b.on-!!a.on).slice(1).filter(i=>!i.on));
function secTausch(s,k){const L=secUeber(s).slice(0,2);if(L.length<2||!secFehlt(s).includes(k))return null;s.items=s.items.filter(i=>!L.includes(i));return secTeil(s,k);}
// Alte Teile: Je drei Gold-Aufwertungen werden eine Fusionsstufe, der Rest kommt als Gold zurück. Schon fusionierte Exemplare zählen dazu, überzählige kommen als Teile zurück
function teileUmbauen(s){const neu=[];for(const i of s.items){if(i.ilv!==undefined){const up=i.up||0,f0=i.f||0,a=Math.floor(up/3),b=Math.min(f0,FUS_MAX-a);for(let u=a*3;u<up;u++)s.gold+=altUpCost(i.ilv,i.r,u);
      const fb=[],q={...i.subs};for(let k=0;k<a;k++){const m=Object.keys(q).sort((x,y)=>q[y]-q[x])[0];if(!m)break;if(q[m]>1||Object.keys(q).length>Math.min(4,i.r)){fb.push(q[m]>1?m:Object.keys(q).at(-1));if(--q[fb.at(-1)]<1)delete q[fb.at(-1)];}}
      const kopie=()=>makeItem(s,{set:i.set,slot:i.slot,r:i.r}),ein=[];for(let k=0;k<b;k++){ein.push(kopie());fb.push(bonusPlus(i));}for(let k=b;k<f0;k++)neu.push(kopie());
      i.f=a+b;if(i.f){i.fb=fb;i.ein=ein;}delete i.ilv;delete i.up;}fund(s,i);}s.items.push(...neu);s.n.bestUp=Math.max(0,...s.items.map(i=>i.f||0));}
const gearOf=(s,id)=>s.items.filter(i=>i.on===id);

/* ---------- Heldenwerte ---------- */
const growth=l=>Math.pow(1.052,l-1);
function heroStats(s,id,o={}){
  itemStufe(s);const h=s.heroes[id]||newHero(hid(id)),d=HERO[hid(id)],R=ROLE[d.role],g=growth(h.lv)*RMULT[d.r]*(1+h.aw*.1),gab=h.aw>=2?1:0;
  const p={hp:0,atk:0,def:0,spd:0},x={crit:BASE.crit,cd:BASE.cd,ls:0,thorns:0,dr:0,healp:0,shieldp:0,en0:0,enp:0,dot:0,bj:0,ex:0,es:0,s0:0,fr:0},flat={hp:0,atk:0,def:0},keys={};
  const add=(st,v)=>{if(st in p)p[st]+=v;else x[st]+=v;};
  TREE[d.role].forEach((b,i)=>b.nodes.slice(0,h.tal[i]).forEach(n=>{for(const k in n.s)add(k,n.s[k]);if(n.k)keys[n.k]=1;}));
  const cnt={};let sec=0;for(const i of o.gear||gearOf(s,id)){if(i.sec){keys['i_'+i.sec]=1;sec=1;}else cnt[i.set]=(cnt[i.set]||0)+1;if(SLOT[i.slot].main)flat[SLOT[i.slot].main]+=itemFlat(i);else add(SUBS[i.main].s,ringVal(i));
    for(const k in i.subs)add(SUBS[k].s,subVal(k,i.subs[k]));if(i.sec)continue;add(...grundBonus(i));const e=eigen(i);if(e)add(EIGEN[e].s,eigenVal(i));}
  const sets=[];for(const k in cnt){const n=Math.floor(cnt[k]/SETS[k].n);for(let j=0;j<n;j++){for(const q in SETS[k].s)add(q,SETS[k].s[q]);sets.push(k);}}
  const b=o.bonus||{};for(const k in b)add(k,b[k]);
  if(d.f==='grab')x.ls+=GABE.grab[gab];if(d.f==='licht')x.enp+=GABE.licht[gab];if(h.aw>=4)x.en0+=50;
  const W=dauerPlus(s),st={hp:Math.round((BASE.hp*g+flat.hp)*R.hp*(1+p.hp)*(1+W.hp)),atk:Math.round((BASE.atk*g+flat.atk)*R.atk*(1+p.atk)*(1+W.atk)),def:Math.round((BASE.def*g+flat.def)*R.def*(1+p.def)*(1+W.def)),spd:Math.round(BASE.spd*R.spd*(1+p.spd)),...x,keys,sets};
  st.power=Math.round((st.hp*.16+st.atk*2.2*(1+Math.min(1,st.crit)*(st.cd-1))+st.def*1.1)*(st.spd/100)*(1+x.ls+x.enp*.5+x.healp*.5+x.shieldp*.3+x.dr+x.thorns*.4+x.s0*.6+x.bj*.35+x.ex*.35+x.es*.25+x.fr*.4+x.dot*.15+x.en0*.0015)*(sec?1.15:1));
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
// Die Gegner ab Stufe 51 rechnen mit Siegeln und einem Wächter. WARTEN = Stellschraube für alle Stufen ab 51 (1 = wie geplant)
// Bis Stufe 50 etwas flacher, danach noch etwas flacher: gemessen mit test/balance.js (Zahlen in UEBERGABE.md)
const WARTEN=1,foeMul=n=>Math.pow(1.067,Math.min(n,50)-1)*Math.pow(1.072,Math.max(0,n-50))*(1+Math.min(n,60)*.12+Math.max(0,Math.min(n,60)-8)*.08)*(n>50?WARTEN:1);
// Die Eigenheiten machen ein Team rund 10,5 % stärker (gemessen auf den Stufen 12 bis 110). Gegner ohne Eigenheit bekommen dasselbe dazu. Geprüft mit je 12 Läufen über 60 Tage: vorher Stufe 105,2, jetzt 104,8
const EIGK=.105;
function foe(id,n,slot,o={}){const M=MOB[id]||{...HERO[id]},R=ROLE[M.role],m=foeMul(n)*(o.k||1)*(MOB[id]||!HERO[id]?.eig?1+EIGK*Math.min(1,n/10):1),B=M.boss;
  return{id,name:M.name,f:M.f,role:M.role,boss:!!B,skill:M.skill||(HERO[id]&&HERO[id].skill),ops:M.ops||(HERO[id]&&HERO[id].ops)||null,eig:B?null:HERO[id]?.eig,slot,
    hp:Math.round(BASE.hp*.52*m*R.hp*(B?5.2:1)*(o.hp||1)),atk:Math.round(BASE.atk*.56*m*R.atk*(B?1.55:1)*(o.atk||1)),def:Math.round(BASE.def*.8*m*R.def),spd:Math.round(92*R.spd),crit:.05,cd:1.5,ls:0,thorns:0,dr:0,healp:0,shieldp:0,en0:0,enp:B?.1:-.15,dot:0,keys:{}};}
function stageFoes(n){return volk(REGION[Math.floor((n-1)/10)%10],(n-1)%10,n,zyklusKraft(n));}
function volk(R,i,n,kr){
  if(i===9)return[{...foe(R.boss,n,0),kr,helfer:R.mobs[0],st0:n},...(n>10?[foe(R.mobs[1],n,2),foe(R.mobs[1],n,4)]:[])];
  const c=Math.min(5,2+Math.floor(i/3)+(n>10?1:0));const out=[];for(let k=0;k<c;k++){const tank=k<2;out.push(foe(i===4&&k===0?R.elite:R.mobs[(k+(i%2))%2],n,k,i===4&&k===0?{hp:1.6}:{}));}
  return out;}
// Ab Zyklus II bekommt jeder Boss in jedem Zyklus eine Fähigkeit dazu, höchstens vier (KRAFT und KBOSS in data.js)
const zyklusKraft=n=>{const w=weltNr(n);return Array.from({length:Math.min(4,zyklus(n))},(_,j)=>KBOSS[(w+j*3)%10]);};
// Endboss, so stark wie ein Gegner von Stufe 105. Drei Phasen: angreifen, Helfer rufen, schnelle starke Schläge mit Vorwarnung
const HERZ_ST=105,herzOffen=s=>s.stage>100;
const herzFoes=()=>[{...foe('herz',HERZ_ST,0,{hp:.95,atk:.77}),phasen:[[.66,2],[.33,3]],helfer:'herzling',st0:HERZ_ST,fuehrer:1}];
function herzSieg(s){if(s.herz)return null;s.herz=1;const r={rolle:10,waehl:[{k:'held'}]};give(s,r);s.rahmen=s.team.filter(Boolean).sort((a,b)=>heroStats(s,b).power-heroStats(s,a).power)[0]||null;return r;}
const dunLevel=l=>3+l*5;
function dungeonFoes(k,l){const D=DUNGEON[k],n=dunLevel(l);return[foe(D.boss,n,0),...D.adds.map((a,i)=>foe(a,n,i+1+(i>0?1:0)))].map((f,i)=>({...f,slot:[0,1,2,4][i]}));}
function titanFoe(s){const f=foe('splittertitan',Math.max(5,s.stage),0);f.hp=1e15;f.titan=1;f.atk=Math.round(f.atk*.8);return f;}

/* ---------- Belohnungen ---------- */
const stageGold=n=>Math.round(26*Math.pow(1.072,n-1)),stageEss=n=>Math.round(5*Math.pow(1.062,n-1));
const idleRate=s=>{const n=Math.max(1,s.stage-1);return{gold:stageGold(n)/26*.35,essenz:stageEss(n)/26*.35,kristall:.0012};};
function chest(s){const sec=Math.min(CHEST_CAP,Math.max(0,(now()-s.chestT)/1000)),r=idleRate(s);
  return{sec,gold:Math.floor(r.gold*sec),essenz:Math.floor(r.essenz*sec),kristall:Math.floor(r.kristall*sec)};}
// Teile der Idle-Truhe: alle 30 Minuten 35 % Chance, 12 Stunden lang. Der Zufall hängt fest an der Uhrzeit, Neuladen ändert also nichts. Angefangene Zeit bleibt beim Öffnen erhalten
const TEIL_MS=30*60e3,TEIL_MAX=24,TEIL_CHANCE=.35;
function fest(saat,f){const alt=Math.random;let a=(Math.floor(saat/1000)^Math.floor(saat/4294967296)*2654435761)>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};try{Math.random();return f();}finally{Math.random=alt;}}
function chestTeile(s){if(!offen(s,'schmiede')){s.chestI=now();return[];}const n=Math.min(TEIL_MAX,Math.max(0,Math.floor((now()-s.chestI)/TEIL_MS))),n0=Math.max(1,s.stage-1),L=[];
  for(let k=0;k<n;k++){const i=fest(s.chestI+k*TEIL_MS,()=>Math.random()<TEIL_CHANCE?makeItem(s,{set:weltSet(n0)}):null);if(i)L.push(i);}
  s.chestI=n===TEIL_MAX?now():s.chestI+n*TEIL_MS;return L;}
// Belohnung in festen Zahlen: goldH und essH sind Stunden der Idle-Truhe, fraktion ist eine Rolle für ein zufälliges Fraktionstor
function konkret(s,r){r={...r};const i=idleRate(s);if(r.goldH){r.gold=(r.gold||0)+Math.round(i.gold*3600*r.goldH);delete r.goldH;}if(r.essH){r.essenz=(r.essenz||0)+Math.round(i.essenz*3600*r.essH);delete r.essH;}if(r.fraktion){r['r_'+pick(FRAKT)]=r.fraktion;delete r.fraktion;}return r;}
function give(s,r){for(const k of RES)if(r[k])s[k]+=r[k];if(r.perlen)s.perlen+=r.perlen;if(r.bruch)bruch(s,r.bruch);if(r.kokon)s.wae.k+=r.kokon;if(r.kern)s.wae.kern+=r.kern;if(r.waehl)s.waehl.push(...r.waehl.map(w=>({...w})));for(const f in FACTION)if(r['s_'+f])s.splitter[f]+=r['s_'+f];if(r.rolle)s.rolle.alle+=r.rolle;if(r.brolle)s.rolle.basis+=r.brolle;if(r.frolle)for(const f in FACTION)s.rolle[f]+=r.frolle;for(const f in FACTION)if(r['r_'+f])s.rolle[f]+=r['r_'+f];}
function regenKeys(s){if(s.schluessel>=KEY_MAX){s.keyT=now();return;}const n=Math.floor((now()-s.keyT)/KEY_MS);if(n>0){s.schluessel=Math.min(KEY_MAX,s.schluessel+n);s.keyT+=n*KEY_MS;}}
// Beutel: 200 Plätze, erweiterbar wie das Heldeninventar. Legendär und Mythisch werden nie automatisch verkauft, sie passen immer hinein. autoV = bis zu welcher Seltenheit neue Teile gleich verkauft werden (-1 = aus)
const BAG0=200,BAG_MAX=600,beutelZahl=s=>s.items.filter(x=>!x.on).length;
function addItem(s,i){itemStufe(s);fund(s,i);if(i.r<3&&(i.r<=s.autoV||beutelZahl(s)>=s.beutel)){i.weg=sellVal(i);s.gold+=i.weg;return false;}s.items.push(i);return true;}
// Fundorte: 70 % der Beute einer Welt kommt aus ihren eigenen Sets, 30 % aus den übrigen normalen. Im Endlos-Teil genauso
const weltNr=n=>Math.floor((n-1)/10)%10,NORMAL=Object.keys(SETS).filter(k=>!SETS[k].b);
const weltSet=n=>{const E=REGION[weltNr(n)].set;return pick(Math.random()<.7?E:NORMAL.filter(k=>!E.includes(k)));};
const fundort=set=>{if(set==='titan')return'Splittertitan';const D=Object.values(DUNGEON).find(d=>d.set===set);if(D)return D.name;const w=REGION.findIndex(r=>r.set.includes(set));return`${REGION[w].name} (Stufe ${w*10+1} bis ${w*10+10})`;};
// Kristalle und Rollen beim ersten Sieg
const erstLohn=n=>n%10===0?{kristall:100,rolle:2,brolle:3,schluessel:1}:n%5===0?{kristall:10,brolle:2}:{kristall:10};
const stufenLohn=(n,first)=>{const m=(first?2:1)*(n%10?1:3);return{gold:Math.round(stageGold(n)*m),essenz:Math.round(stageEss(n)*m)};},TEIL_ERST=.4,TEIL_WDH=.11;
function winStage(s,n){const first=n===s.stage,boss=n%10===0,r={...stufenLohn(n,first),items:[]};
  if(first){Object.assign(r,erstLohn(n));s.stage++;}const teile=offen(s,'schmiede');
  if(boss&&first){r.items.push(makeItem(s,{min:2,luck:1,set:pick(REGION[weltNr(n)].set)}));}
  else if(teile&&Math.random()<(first?TEIL_ERST:TEIL_WDH))r.items.push(makeItem(s,{set:weltSet(n)}));
  s.n.win++;give(s,r);r.items.forEach(i=>addItem(s,i));if(boss&&first)r.kern=wBoss(s);return r;}
// Boss-Teile sind mindestens episch, landen immer im Beutel und sind geschützt
function bossTeil(s,set,chance){if(Math.random()>=chance)return null;const x=Math.random(),i=makeItem(s,{set,r:x<.04?4:x<.26?3:2});i.lock=true;s.items.push(i);fund(s,i);return i;}
function jagdLohn(s,k,l){const n=dunLevel(l),r={gold:Math.round(stageGold(n)*(k==='mine'?1.2:.6)*.2),items:[]};if(k==='gruft')r.essenz=Math.round(stageEss(n)*.8*.2);const i=bossTeil(s,DUNGEON[k].set,BEUTE.jagd);if(i)r.items.push(i);give(s,r);return r;}
function dungeonReward(s,k,l,first){const n=dunLevel(l),r={items:[],bruch:wDungeon(s,k)};
  if(k==='schmiede'){r.items.push(makeItem(s,{min:l>=10?2:1,luck:.6}));if(Math.random()<.5)r.items.push(makeItem(s,{min:1,luck:.6}));r.gold=stageGold(n)*3;}
  if(k==='gruft'){r.essenz=stageEss(n)*26;r.perlen=Math.round(2+.25*l);}
  if(k==='mine'){r.gold=stageGold(n)*24;if(first)r.kristall=40;}
  if(first&&k!=='mine')r.kristall=20;
  give(s,r);r.items.forEach(i=>addItem(s,i));const b=bossTeil(s,DUNGEON[k].set,BEUTE.key);if(b){r.items.unshift(b);r.boss=b;}return r;}
const titanStep=t=>9000*Math.pow(1.6,t);
function titanReward(s,dmg){let t=0;while(dmg>=titanStep(t))t++;const neu=Math.max(0,t-s.titanTier);const r={gold:Math.round(stageGold(s.stage)*(8+t)),essenz:Math.round(stageEss(s.stage)*(6+t)),kristall:neu*30,kern:KERN.titan,items:[]};
  s.titanTier=Math.max(t,s.titanTier);s.titanBest=Math.max(s.titanBest,Math.round(dmg));s.n.titan++;give(s,r);const b=bossTeil(s,'titan',BEUTE.titan);if(b){r.items.push(b);r.boss=b;}if(s.stage>100&&Math.random()<BEUTE.secret)r.secret=secTeil(s,pick(Object.keys(SECTEIL)));return{...r,neu,tier:t};}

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
function pullOne(s,b,min=1){if(tor(b)==='alle')s.n.lruf++;const f=FACTION[b]?b:null,basis=b==='basis',G=basis?[]:secrets(f),R=chancen(b);s.n.pull++;if(G.length&&(s.test?.secret||Math.random()<SECRET*G.length)){if(s.test)s.test.secret=0;return neuHeld(s,pick(G),4);}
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
function tageswechsel(s){let neu=false;s.ev.w=s.ev.w||s.woche.d||wochKey();if(s.tag.d!==tagKey()){if(offen(s,'tag'))for(const z of TAGSTUFEN)tagHol(s,z);s.tag={d:tagKey(),n:{...s.n},ok:[]};neu=true;}if(s.woche.d!==wochKey()){evEnde(s);s.woche={d:wochKey(),n:{...s.n},ok:[]};s.ev={w:wochKey(),ok:[]};}if(s.pruef.m!==monatKey())s.pruef={m:monatKey(),l:1};return neu;} // volle Truhen vom Vortag gehen nicht verloren
/* Wochen-Event: fester Wechsel, gezählt wird ab Montag (Zähler aus S.woche). Was erreicht, aber nicht abgeholt wurde, kommt beim Wechsel von selbst (S.evPost ist nur das Fenster dazu) */
const evNr=w=>(((Math.round((new Date(w+'T12:00')-new Date('2026-12-28T12:00'))/6048e5))%4)+4)%4,evVon=(w=wochKey())=>EVENTS[evNr(w)],evNaechst=()=>EVENTS[(evNr(wochKey())+1)%4];
const evStand=(s,E=evVon(s.ev.w||wochKey()))=>werkStand(s,'woche',E),evBereit=s=>offen(s,'event')&&evVon(s.ev.w||wochKey()).z.some((z,i)=>!s.ev.ok.includes(i)&&evStand(s)>=z);
function evHol(s,i){const E=evVon(s.ev.w||wochKey());if(!offen(s,'event')||!E.r[i]||s.ev.ok.includes(i)||evStand(s,E)<E.z[i])return null;s.ev.ok.push(i);const r=konkret(s,E.r[i]);give(s,r);return r;}
function evEnde(s){if(!s.ev.w||s.ev.w!==s.woche.d||!offen(s,'event'))return;const E=evVon(s.ev.w),r={};E.z.forEach((z,i)=>{const x=evHol(s,i);if(x)for(const k in x)r[k]=Array.isArray(x[k])?[...(r[k]||[]),...x[k]]:(r[k]||0)+x[k];});if(Object.keys(r).length)s.evPost={n:E.n,r};}
const werkStand=(s,art,q)=>Math.max(0,(s.n[q.k]||0)-(s[art].n[q.k]||0));
// Tagesaufgaben: je 20 Punkte, nur was schon frei ist. Bei 20, 40, 60, 80 und 100 Punkten wartet eine Truhe
const TAGSTUFEN=[20,40,60,80,100],tagListe=s=>TAGWERK.filter(q=>!q.ab||offen(s,q.ab)),tagPunkte=s=>Math.min(100,tagListe(s).filter(q=>werkStand(s,'tag',q)>=q.z).length*20);
const tagBereit=s=>offen(s,'tag')&&TAGSTUFEN.some(z=>!s.tag.ok.includes(z)&&tagPunkte(s)>=z);
function tagHol(s,z){if(!TAGLOHN[z]||!offen(s,'tag')||s.tag.ok.includes(z)||tagPunkte(s)<z)return null;s.tag.ok.push(z);if(z===100)s.n.tage++;const r=konkret(s,TAGLOHN[z]);give(s,r);return r;}
const wochBereit=s=>offen(s,'woche')&&(WOCHENWERK.some((q,i)=>!s.woche.ok.includes(i)&&werkStand(s,'woche',q)>=q.z)||(!s.woche.ok.includes('alle')&&WOCHENWERK.every((q,i)=>s.woche.ok.includes(i))));
function wochHol(s,i){const o=s.woche.ok;if(!offen(s,'woche')||o.includes(i))return null;let r;if(i==='alle'){if(!WOCHENWERK.every((q,j)=>o.includes(j)))return null;r=WOCHENLOHN;}else{const q=WOCHENWERK[i];if(!q||werkStand(s,'woche',q)<q.z)return null;r=q.r;}o.push(i);r=konkret(s,r);give(s,r);return r;}
// Login-Kalender: 28 Tage, verpasste Tage verfallen nicht, danach von vorn
const loginBereit=s=>offen(s,'kalender')&&s.login.d!==tagKey();
function loginHol(s){if(!loginBereit(s))return null;const r=konkret(s,KALENDER[s.login.nr%KALENDER.length]);s.login.d=tagKey();s.login.nr++;give(s,r);return r;}

/* ---------- Splitter und Wahl-Belohnungen ---------- */
const SPLITTER=50; // so viele Splitter einer Fraktion ergeben einen zufälligen 5-Sterne-Helden dieser Fraktion, nie einen Secret
const fuenfer=f=>Object.keys(HERO).filter(i=>HERO[i].r===3&&HERO[i].f===f);
function splitterRuf(s,f){if(!(s.splitter[f]>=SPLITTER))return null;s.splitter[f]-=SPLITTER;s.n.pull++;return neuHeld(s,pick(fuenfer(f)),3);}
// waehl = Belohnungen, bei denen man die Fraktion noch aussuchen darf: {k:'held'} oder {k:'splitter',n}. Sie bleiben liegen, bis man wählt
function waehle(s,f){const w=s.waehl[0];if(!w||!FACTION[f])return null;s.waehl.shift();if(w.k==='splitter'){s.splitter[f]+=w.n;return{['s_'+f]:w.n};}return{held:neuHeld(s,pick(fuenfer(f)),3)};}

/* ---------- Türme: endlos, jede Etage etwas schwerer ---------- */
// Turm der Prüfung (k = 'pruef'): Etage 1 bis 100, danach 101 bis 200 als schwerer Modus. Etage e ist so schwer wie Stufe 60 + 0,7 x e, jede zehnte ein Boss mit eigener Regel. Jeden Monat neu (monatswechsel)
const turmStufe=(l,k)=>k==='pruef'?60+.7*l:2+Math.round(l*1.7),turmL=(s,k)=>k==='pruef'?s.pruef.l:s.turm[k];
const pruefRegel=l=>{const i=Math.floor((l-1)%100/10);return l>100?[PRUEFREGEL[i],PRUEFREGEL[(i+3)%10]]:[PRUEFREGEL[i]];},pruefFoes=l=>volk(REGION[Math.floor((l-1)%100/10)],(l-1)%10,turmStufe(l,'pruef'),pruefRegel(l));
const monatKey=()=>tagKey().slice(0,7),monatRest=()=>{const d=new Date(now());return(new Date(d.getFullYear(),d.getMonth()+1,1)-d)/1e3;};
function turmFoes(k,l){if(k==='pruef')return pruefFoes(l);const n=turmStufe(l),F=Object.keys(FACTION),f=k==='alle'?F[(l-1)%5]:k,[M,B]=TURMVOLK[f];if(l%10===0)return[foe(B[(l/10-1)%2|0],n,0),foe(M[l%4],n,2),foe(M[(l+1)%4],n,4)];
  if(l%5===0){const H=Object.keys(HERO).filter(i=>HERO[i].r>0&&HERO[i].r<4&&(k==='alle'||HERO[i].f===k)),vorn=H.filter(i=>['tank','kaempfer'].includes(HERO[i].role)),hint=H.filter(i=>!vorn.includes(i)),w=(L,i)=>L[(l*3+i*5)%L.length],T=[w(vorn,0),w(vorn,1),w(hint,0),w(hint,1),w(hint,2)].slice(0,k==='alle'?5:4);return[...new Set(T)].map((id,i)=>foe(id,n,i,{k:.92}));}
  return Array.from({length:Math.min(5,3+(l>8)+(l>20))},(_,i)=>foe(M[(i+l)%4],n,i));}
const turmPerlen=(k,l)=>k==='pruef'?0:Math.round(k==='alle'?4+.2*l:2+.1*l),turmSplitter=l=>l%10===5?3:l%10===0?7:0;
// Belohnung einer Etage ohne Teile, auch für die Vorschau. teil = ein Teil, mindestens Episch
const TURMEXTRA={glut:{goldH:2},flut:{essH:2},wurzel:{schluessel:2},grab:{teil:1},licht:{kristall:30}};
function turmGabe(k,l){const r={};if(k==='pruef'){if(l<=100){if(l%10===0)r.rolle=1;if(l%20===0)r.kristall=60;if(l===100)r.waehl=[{k:'held'}];}else{if(l%10===0)r.teil=1;if(l%20===0)r.waehl=[{k:'splitter',n:6}];}return r;}if(k==='alle'){if(l%5===0){r.kristall=50;r.teil=1;}if(l%10===0)r.rolle=2;if(l%50===0)r.waehl=[{k:'held'}];}else if(l%5===0){r['s_'+k]=turmSplitter(l);if(l%10===0)r['r_'+k]=1;Object.assign(r,TURMEXTRA[k]);}return r;}
function turmLohn(s,k,l){const n=turmStufe(l,k),m=k==='alle'?8:4,g=konkret(s,turmGabe(k,l)),r={...g,gold:(g.gold||0)+stageGold(n)*m,essenz:(g.essenz||0)+stageEss(n)*m,perlen:turmPerlen(k,l),items:[]};if(k==='pruef')s.pruef.l++;else s.turm[k]++;s.n.turm++;give(s,r);if(r.teil)r.items.push(makeItem(s,{min:2,luck:.6}));r.items.forEach(i=>addItem(s,i));return r;}
// Fraktionstürme: das stärkste Team dieser Fraktion tritt von selbst an
function turmTeam(s,k){if(k==='alle'||k==='pruef')return s.team;const P={};for(const u in s.heroes)if(HERO[hid(u)].f===k)P[u]=heroStats(s,u).power;const L=Object.keys(P).sort((a,b)=>P[b]-P[a]).filter((u,i,a)=>a.findIndex(x=>hid(x)===hid(u))===i),vorn=L.filter(u=>['tank','kaempfer'].includes(HERO[hid(u)].role)).slice(0,2),rest=L.filter(u=>!vorn.includes(u)),T=[vorn[0]||null,vorn[1]||null,null,null,null];for(const i of[2,3,4,1,0])if(!T[i])T[i]=rest.shift()||null;return T;}

/* ---------- Kampf ---------- */
const VORTEIL=.25; // Feuer > Natur > Wasser > Feuer, Licht und Schatten schlagen sich gegenseitig
const SCHLECHT=['stun','poison','burn','slow','atkdown','defdown'],WLADEN={schlag:1.6,ulti:8};
const ULTT=.45,rate=(B,u)=>(u.spd/100)*(1+B.has(u,'haste'))*(1-(B.has(u,'slow')||0)); // Ausholzeit der Ulti; Tempo, mit dem der nächste Angriff näher rückt
// Plätze: 0,1 vorn · 2,3,4 hinten
class Battle{
  constructor(heroes,foes,o={}){this.u=[];this.t=0;this.over=null;this.ev=[];this.limit=o.limit||90;this.dealt=0;this.auto=true;this.wait=o.wait??.9;this.stat={ein:0,einAdv:0,aus:0,ausAdv:0,heil:0};
    this.still=0;this.wirft=null;this.brand=[0,0];this.schlag=[{n:0},{n:0}];this.warte=[0,0];this.nacht=[0,0];this.geist=[];this.uhren=[]; // für die Eigenheiten (EIG)
    if(heroes.w)this.w={...heroes.w,side:0,en:35,out:0,healed:0,healp:0,dot:0,keys:{},atk:heroes.reduce((a,h)=>a+h.atk,0)/(heroes.length||1)};
    heroes.forEach(h=>this.u.push(this.unit(h,0)));foes.forEach(f=>this.u.push(this.unit(f,1)));
    for(const u of this.u){if(u.keys.i_orakel){u.en=100;this.ev.push({e:'sec',u,k:'orakel'});}if(u.f==='flut'&&!u.boss)u.sh+=u.max*GABE.flut[u.gab||0];if(u.s0)u.sh+=u.max*u.s0;if(u.keys.opener){u.sh+=u.max*.25;this.st(u,{k:'taunt',t:4});}}}
  unit(d,side){return{...d,side,max:d.hp,cur:d.hp,en:Math.min(90,d.en0||0),cdw:Math.random()*.5+.35,sh:0,st:[],dead:false,hits:0,out:0,healed:0,tick:1,e:{},...(d.kr?.length?{thorns:(d.thorns||0)+(d.kr.includes('dornen')?.12:0),kt:Object.fromEntries(d.kr.filter(k=>KRAFT[k].alle).map((k,i)=>[k,KRAFT[k].alle*.6+i*2])),kw:{}}:{})};}
  has(u,k){let v=0;for(const s of u.st)if(s.k===k)v=Math.max(v,s.v||1);return v;}
  st(u,e,src){if(u.dead||u.weg>0)return;if(e.k==='stun'&&u.wachsam)return;if(e.k==='stun'&&u.side===0){if(this.t<(u.wach||0))return;u.wach=this.t+e.t+3;} // Nach jeder Betäubung ist ein Held 3 Sekunden sicher, so ist nie ein ganzes Team dauerhaft handlungsunfähig
    if(e.k==='stun'&&(u.boss)){e={...e,t:e.t*.4};}const o=u.st.find(s=>s.k===e.k&&(e.k!=='poison'||s.n>=5));const x={...e,dps:e.m&&src?src.atk*e.m*(1+(src.dot||0)):0,src};
    if(o&&e.k!=='poison'){o.t=Math.max(o.t,e.t);o.dps=Math.max(o.dps||0,x.dps);o.v=Math.max(o.v||0,e.v||0);}else if(e.k==='poison'){if(u.st.filter(s=>s.k==='poison').length<5)u.st.push(x);}else u.st.push(x);
    this.ev.push({e:'status',u,k:e.k});}
  lebt(s){return this.u.filter(u=>u.side===s&&!u.dead);}
  al(s){return this.u.filter(u=>u.side===s&&!u.dead&&!(u.weg>0));} // weg = eingesperrt: kein Ziel und handelt nicht
  // Auslöser der Eigenheiten. eh = Schlag, ew = fester Schaden, eheil = Heilung aus einer Eigenheit (löst keine weitere aus), nach = etwas später, auf = steht wieder auf
  ruf(u,w,z){const E=u.eig&&EIG[u.id];return E&&E[w]&&(!u.dead||E.tot||w==='selbst')?E[w](this,u,z):undefined;}
  zeig(u,k,o={}){this.ev.push({e:'eig',u,k,...o});}
  eh(u,b,m,o={}){if(this.over)return 0;this.still++;const d=this.hit(u,b,m,{...o,eig:1});this.still--;return d;}
  ew(a,b,d,leise){if(this.over)return;this.still++;this.hurt(b,d,a,{eig:1,quiet:leise});this.still--;}
  eheil(a,b,v,leise){this.still++;this.heal(a,b,v,leise);this.still--;}
  nach(t,f){this.uhren.push({t,f});}
  auf(d,hp){d.dead=false;d.cur=d.max*hp;d.en=0;d.cdw=1;d.st=[];d.weg=0;this.ev.push({e:'revive',u:d});}
  gefallen(b,a){const eig=this.still>0;this.ruf(b,'selbst',{a,eig});for(const x of this.u.slice())if(x!==b&&x.eig)this.ruf(x,x.side===b.side?'freund':'feind',{b,a,eig});}
  geister(dt){for(const g of this.geist){g.t-=dt;g.cdw-=dt;if(g.cdw>0||g.t<=0)continue;g.cdw+=g.alle;const a=g.a,h=a.role==='heiler'&&schwach(this.al(a.side).filter(x=>x.cur<x.max*.85));if(h){this.ev.push({e:'geist',u:g.u,g,b:h,heal:1});this.eheil(a,h,a.atk*.7);continue;}const b=this.target(a);if(!b)continue;this.ev.push({e:'geist',u:g.u,g,b});const d=this.eh(a,b,g.m);g.u.out+=d;if(g.heil)this.eheil(g.u,g.u,g.u.max*g.heil,1);}if(this.geist.some(g=>g.t<=0))this.geist=this.geist.filter(g=>g.t>0);}
  front(s){const a=this.al(s),t=a.filter(u=>this.has(u,'taunt'));if(t.length)return t;const f=a.filter(u=>u.slot<2);return f.length?f:a;}
  target(u){const F=this.front(1-u.side);if(u.role==='schuetze'&&!F.some(x=>this.has(x,'taunt'))&&u.side===0){const a=this.al(1-u.side);return a.reduce((m,x)=>x.cur<m.cur?x:m,a[0]);}return F.reduce((m,x)=>Math.abs(x.slot%2-u.slot%2)<Math.abs(m.slot%2-u.slot%2)?x:m,F[0]);}
  hit(a,b,m,o={}){if(!b||b.dead||a.dead||b.weg>0)return 0;const frei=!o.eig&&!this.still;if(frei&&a.eig){const z={b,m,ulti:this.wirft?.u===a&&!this.wirft.kraft};this.ruf(a,'trifft',z);m=z.m;}
    let atk=a.atk*(1+this.has(a,'atkup')*1-this.has(a,'atkdown')*1+(a.mehr||0));let df=b.def*(1+this.has(b,'defup')-this.has(b,'defdown'));
    let d=atk*m*(1-df/(df+atk*2.6))*(.93+Math.random()*.14);const crit=Math.random()<a.crit+(o.crit||0);if(crit)d*=a.cd;
    if(FACTION[a.f].beats===b.f)d*=1+VORTEIL;if(a.keys.rage&&a.cur<a.max*.5)d*=1.4;if(a.keys.execute&&b.cur<b.max*.35)d*=1.6;if(a.bj&&b.boss)d*=1+a.bj;if(a.ex&&b.cur<b.max*.35)d*=1+a.ex;if(a.es&&b.cur>b.max*.8)d*=1+a.es;d*=(1-Math.min(.6,b.dr))*(1-(b.haut||0));
    const g=!b.keys.guard&&this.al(b.side).find(x=>x.keys.guard&&x!==b);if(g){this.hurt(g,d*.2,a,{quiet:1});d*=.8;}
    if(this.hurt(b,d,a,{crit,adv:FACTION[a.f].beats===b.f,eig:o.eig,flaeche:o.to==='all'||o.to==='front'||o.to==='back'})===0)return 0;if(frei)this.ruf(a,'traf',{b,d,crit});if(o.eig)return d;
    const ls=a.ls+(o.drain||0);if(ls>0)this.heal(a,a,d*ls,1);
    if(b.thorns&&!o.th&&!b.dead)this.hurt(a,d*b.thorns,b,{quiet:1});
    if(crit&&a.keys.critenergy)this.energy(a,12);
    if(a.f==='glut'&&Math.random()<GABE.glut[a.gab||0])this.st(b,{k:'burn',t:3,m:.2},a);
    if(a.fr&&Math.random()<a.fr)this.st(b,{k:'slow',t:2.5,v:.3},a);if(a.gi&&Math.random()<a.gi)this.st(b,{k:'poison',t:4,m:.16},a);
    if(o.add)this.st(b,o.add,a);
    if(b.keys.retaliate&&++b.hits%5===0)this.st(a,{k:'stun',t:1},b);
    return d;}
  hurt(b,d,a,o={}){if(b.dead||b.unv>0||b.weg>0)return;
    if(!o.eig&&!this.still&&!o.quiet&&a&&a.side!==b.side){const z={b,d,a,dot:o.dot,flaeche:o.flaeche};if(this.ruf(b,'treffer',z))return 0;for(const x of this.al(b.side))if(x!==b&&this.ruf(x,'mit',z))return 0;d=z.d;}
    d=b.gott?1:Math.max(1,d);const raw=d;if(b.sh>0){const q=Math.min(b.sh,d);b.sh-=q;d-=q;}b.cur-=d;if(a){a.out+=raw;if(a.side===0)this.dealt+=raw;}const S1=this.stat;if(b.side===0){S1.ein+=raw;if(o.adv)S1.einAdv+=raw;}else{S1.aus+=raw;if(o.adv)S1.ausAdv+=raw;}
    if(b.phasen?.length&&b.cur<=b.max*b.phasen[0][0]){const[p,k]=b.phasen.shift();b.cur=b.max*p;b.unv=1.8;b.st=[];this.phase(b,k);}
    this.energy(b,Math.min(12,raw/b.max*45));this.ev.push({e:'dmg',u:b,a,v:raw,crit:o.crit,adv:o.adv,dot:o.dot,quiet:o.quiet,eig:o.eig});if(!o.eig&&!this.still)for(const x of this.al(1-b.side))this.ruf(x,'gegner',{b,d:raw});if(b.dead)return;
    if(b.cur<=0){if(b.keys.i_mantel&&!b.mantel){b.mantel=1;b.cur=1;b.unv=3;this.ev.push({e:'sec',u:b,k:'mantel'});return;}if(b.keys.undying&&!b.used){b.used=1;b.cur=b.max*.3;this.ev.push({e:'text',u:b,s:'Unsterblich!'});return;}
      b.cur=0;b.dead=true;b.totT=this.t;b.st=[];b.sh=0;b.pilz=null;b.bluete=0;this.ev.push({e:'die',u:b});if(b.fuehrer)this.lebt(b.side).forEach(x=>{x.dead=true;x.cur=0;x.st=[];this.ev.push({e:'die',u:x});});if(b.keys.lastlight)this.al(b.side).forEach(x=>this.heal(b,x,x.max*.4));this.gefallen(b,a);}}
  heal(a,b,v,quiet){if(b.dead||this.nacht[b.side])return;v*=1+(a.healp||0);const n=Math.min(v,b.max-b.cur);b.cur+=n;a.healed+=n;if(b.side===0)this.stat.heil+=n;if(a.keys.overheal&&v>n)b.sh=Math.min(b.max*.3,b.sh+(v-n));if(!quiet||n>b.max*.04)this.ev.push({e:'heal',u:b,v});if(a!==b||!quiet)if(a.eig&&!this.still)this.ruf(a,'heilung',{b,n,v});}
  energy(u,v){if(!u.dead&&u.en<100)u.en=Math.min(100,u.en+v*(1+u.enp));}
  who(u,o){const E=this.al(1-u.side),A=this.al(u.side);switch(o.to){case'all':return E;case'front':{const f=E.filter(x=>x.slot<2);return f.length?f:E;}case'back':{const f=E.filter(x=>x.slot>1);return f.length?f:E;}
    case'rand':return Array.from({length:o.n||1},()=>pick(E));case'weak':return[E.reduce((m,x)=>x.cur<m.cur?x:m,E[0])];case'first':return Array(o.n||1).fill(this.target(u));
    case'self':return[u];case'team':return A;case'low':return A.slice().sort((a,b)=>a.cur/a.max-b.cur/b.max).slice(0,o.n||1);}return[];}
  // Der Wächter hinter dem Team: kein Ziel, stirbt nicht. Angriffe und Ultis der Helden laden ihn, voll geladen wirkt er
  laden(v){const w=this.w;if(w&&w.en<100)w.en=Math.min(100,w.en+v);}
  wache(dt){const w=this.w,E=this.al(1).filter(x=>!(x.unv>0));if(w.en<100||!E.length||!this.al(0).length)return;if(!(w.hold>0)){w.hold=ULTT;this.ev.push({e:'wan',u:w});}w.hold-=dt;if(w.hold>0)return;w.hold=0;w.en=0;this.ev.push({e:'wkraft',u:w});const A=this.al(0);
    for(const o of w.ops){if(o.op==='schild')A.forEach(b=>{b.sh=Math.min(b.max*.6,b.sh+b.max*o.v*w.k);this.ev.push({e:'shield',u:b});});
      if(o.op==='heil')A.forEach(b=>this.heal(w,b,b.max*o.v*w.k));
      if(o.op==='rein')A.forEach(b=>b.st=b.st.filter(s=>!SCHLECHT.includes(s.k)));
      if(o.op==='energie')A.forEach(b=>this.energy(b,o.v*w.k));
      if(o.op==='gift')E.forEach(b=>this.st(b,{k:'poison',t:o.t,m:o.v*w.k},w));
      if(o.op==='dmg')E.forEach(b=>this.hurt(b,w.atk*o.v*w.k*(1-b.def/(b.def+w.atk*2.6))*(.93+Math.random()*.14),w));}}
  cast(u){if(u.dead||u.en<100||this.over)return;u.en=0;const vorher=this.wirft;this.wirft={u};if(u.side===0&&!u.echoing)this.laden(WLADEN.ulti);const erst=u.keys.i_spiegel&&!u.spiegel;if(erst)u.spiegel=1;this.ev.push({e:'cast',u,s:u.skill});const k=u.pow||1,lang=1+(k-1)*.5;
    for(const o of u.ops){if(!this.al(1-u.side).length)break;
      if(o.op==='dmg')this.who(u,o).forEach(b=>this.hit(u,b,o.m*k,o));
      if(o.op==='heal')this.who(u,o).forEach(b=>this.heal(u,b,u.atk*o.m*k));
      if(o.op==='healhp')this.who(u,o).forEach(b=>this.heal(u,b,b.max*o.hp));
      if(o.op==='shield')this.who(u,o).forEach(b=>{b.sh=Math.min(b.max*.6,b.sh+u.max*(o.to==='self'?1:.8)*o.hp*k*(1+u.shieldp));this.ev.push({e:'shield',u:b});});
      if(o.op==='buff')this.who(u,o).forEach(b=>this.st(b,{k:o.k,t:o.t*lang,v:o.v,m:o.m},u));
      if(o.op==='taunt')this.st(u,{k:'taunt',t:o.t*lang});
      if(o.op==='energy')this.al(u.side).forEach(b=>b!==u&&this.energy(b,o.v));
      if(o.op==='revive'){const d=this.u.find(x=>x.side===u.side&&x.dead);if(d)this.auf(d,o.hp);else this.al(1-u.side).forEach(b=>this.hit(u,b,o.m*k));}}
    this.wirft=vorher;if(!this.still)this.ruf(u,'ulti');
    if(u.aw>=5)this.energy(u,30);
    if(u.keys.haste)this.al(u.side).forEach(b=>this.st(b,{k:'haste',t:5,v:.2}));
    // Der Spiegelsplitter wiederholt die erste Ulti sicher. Das Echo des Zeitwebers kommt dann nicht noch dazu
    if(erst){if(this.al(1-u.side).length){u.echoing=1;u.en=100;this.ev.push({e:'sec',u,k:'spiegel'});this.cast(u);u.echoing=0;}}
    else if(u.keys.echo&&!u.echoing&&Math.random()<.3){u.echoing=1;u.en=100;this.ev.push({e:'text',u,s:'Echo!'});this.cast(u);u.echoing=0;}}
  // Neue Einheiten mitten im Kampf, höchstens fünf je Seite
  rufe(u,n,hp){const da=new Set(this.lebt(u.side).map(x=>x.slot));for(const p of[1,3,2,4])if(n>0&&!da.has(p)){const x=this.unit(foe(u.helfer,u.st0,p,{hp,k:.9}),u.side);x.neuT=0;this.u=this.u.filter(q=>!(q.side===u.side&&q.dead&&q.slot===p));this.u.push(x);this.ev.push({e:'da',u:x});n--;}}
  phase(u,k){this.ev.push({e:'phase',u,n:k});u.phase=k;if(k===2)this.rufe(u,3,.6);if(k===3){u.spd*=1.3;u.kr=['herzschlag'];u.kt={herzschlag:2.5};u.kw={};}}
  // Fähigkeiten aus KRAFT: laufen auf eigener Uhr, starke kündigen sich an
  kraft(u,dt){for(const k in u.kt){const K=KRAFT[k];u.kt[k]-=dt;if(u.kt[k]>0)continue;if(K.warn&&!u.kw[k]){u.kw[k]=1;u.kt[k]=K.warn;this.ev.push({e:'warn',u,k,t:K.warn});continue;}u.kw[k]=0;u.kt[k]=K.alle;this.ev.push({e:'kraft',u,k});if(K.warn)this.wirft={u,kraft:1};KRAFTF[k](this,u);if(K.warn)this.wirft=null;if(this.over||u.dead)return;}}
  aus(s){return!this.warte[s]&&!this.u.some(u=>u.side===s&&!u.dead);}
  step(dt){if(this.over)return;if(this.wait>0){this.wait-=dt;return;}this.t+=dt;if(!this.los){this.los=1;for(const u of this.u.slice())if(!u.dead)this.ruf(u,'start');}if(this.w)this.wache(dt);
    if(this.uhren.length){const L=this.uhren;this.uhren=[];for(const x of L)if((x.t-=dt)<=0){if(!this.over)x.f();}else this.uhren.push(x);}if(this.geist.length)this.geister(dt);
    const rage=this.t>45?1+(this.t-45)*.05:1;
    for(const u of this.u){if(u.dead)continue;if(u.unv>0)u.unv-=dt;if(u.blase>0)u.blase-=dt;if(u.weg>0){u.weg-=dt;continue;}if(u.eig){this.ruf(u,'takt',dt);if(u.dead)continue;}
      u.tick-=dt;if(u.tick<=0){u.tick+=1;let dot=0,src=null,hot=0;for(const s of u.st){if(s.k==='burn'||s.k==='poison'){dot+=s.dps;src=s.src;if(s.k==='burn')this.brand[u.side]++;}if(s.k==='hot'){hot+=s.dps;if(s.src?.eig&&!this.nacht[u.side])this.ruf(s.src,'heilung',{b:u,n:0});}}
        if(u.f==='wurzel'&&!u.boss)hot+=u.max*GABE.wurzel[u.gab||0];if(hot)this.heal(u,u,hot,hot<u.max*.02);if(dot){this.hurt(u,dot,src,{dot:1});if(u.dead)continue;}}
      for(const s of u.st)s.t-=dt;if(u.st.some(s=>s.t<=0))u.st=u.st.filter(s=>s.t>0);
      if(this.has(u,'stun'))continue;if(u.kt)this.kraft(u,dt);if(u.dead)continue;
      if(u.en>=100&&u.ops&&(this.auto||u.side===1)){if(!(u.hold>0)){u.hold=ULTT;}u.hold-=dt;if(u.hold<=0){u.hold=0;this.cast(u);u.cdw=Math.max(u.cdw,.7);}continue;}
      u.cdw-=dt*(u.spd/100)*(1+this.has(u,'haste'))*(1-(this.has(u,'slow')||0));
      if(u.cdw<=0){u.cdw+=1.55;const b=u.role==='heiler'&&u.side===0&&this.al(0).some(x=>x.cur<x.max*.85)?null:this.target(u);
        if(!b&&u.role==='heiler'){const w=this.who(u,{to:'low'})[0];this.ev.push({e:'atk',u,b:w,heal:1});this.laden(WLADEN.schlag);this.heal(u,w,u.atk*.7);this.energy(u,20);continue;}
        if(!b)continue;this.ev.push({e:'atk',u,b});const z={b,m:u.side?rage:1,crit:0,mal:1};this.ruf(u,'angriff',z);const sl=this.schlag[u.side];sl.n++;sl.b=b;if(u.side===0)this.laden(WLADEN.schlag);if(u.keys.i_mond&&(u.na=(u.na||0)+1)%10===0){this.ev.push({e:'sec',u,k:'mond'});this.al(1-u.side).forEach(x=>this.hit(u,x,1));}else for(let i=0;i<z.mal;i++)this.hit(u,b,z.m,{crit:z.crit});this.energy(u,20);
        if(u.keys.chain){const e=this.al(1-u.side).filter(x=>x!==b);if(e.length)this.hit(u,pick(e),.5);}}
      if(this.aus(1)){this.over='win';break;}if(this.aus(0)){this.over='lose';break;}}
    if(!this.over&&this.aus(1))this.over='win';if(!this.over&&this.aus(0))this.over='lose';if(!this.over&&this.t>=this.limit)this.over='time';}
}
/* ---------- Eigenheiten der Helden ----------
   Eine Tabelle für alle. Die Klasse Battle ruft nur feste Auslöser, hier steht, was dann geschieht. Namen und Sätze stehen in data.js (eig).
   start   Kampfstart                       takt     jeder Schritt (dt), auch betäubt
   angriff vor dem eigenen Basisangriff     trifft   vor jedem eigenen Treffer (z.m = Stärke, z.ulti)    traf  nach jedem eigenen Treffer (z.d, z.crit)
   treffer selbst getroffen (wahr = abgewehrt)   mit  ein Verbündeter wird getroffen (wahr = abgefangen)   gegner  ein Gegner hat Schaden genommen
   ulti    nach der eigenen Ulti            heilung  nach einer eigenen Heilung
   feind   Gegner fällt      freund  Verbündeter fällt      selbst  selbst fallen     (tot:1 = auch gefallen noch wach)
   Schaden aus einer Eigenheit (B.eh, B.ew) löst keine weitere aus. u.e = Merkzettel des Helden. EZ = alle Zahlen */
const EZ={
  brandt:{mal:1,ab:.25,schild:.4,ruhe:1.5},
  cinna:{max:5,m:.3},
  ignar:{ruhe:.8,schlag:5},
  ravik:{alle:4,heil:1},
  vulkara:{voll:15,m:1.4},
  sereth:{nach:2,hp:.5,brand:.3},
  kaldrun:{alle:3,ab:.15,schild:.06},
  perla:{unter:.25,t:1,mal:2},
  krabbo:{je:.2,schild:.07},
  nerissa:{jeder:3,m:.6,weich:1},
  selka:{alle:6,m:1.2},
  abyssos:{alle:12,ab:.4},
  thalyra:{jeder:12,n:12,m:.4},
  nautharion:{alle:3,je:.05,max:6,m:.3},
  morchel:{reif:6,heil:1.1},
  dornwolf:{jeder:3,alle:2,m:.9},
  eschka:{voll:5,m:2.5},
  bromm:{unter:.5,t:8,m:1,heil:.04},
  altborke:{max:10,je:.3},
  fenyra:{m:3.5,unv:2},
  oryndel:{voll:3,hp:.035},
  klapper:{lebt:.4,tot:.9},
  wispra:{t:12,k:.5},
  moros:{je:.08,max:5},
  isolde:{alle:7,t:2,boss:3},
  nekra:{t:1.5,alle:6},
  morwenna:{teil:.12},
  vargoth:{heil:.06,je:.13,max:7},
  lumi:{teil:.35},
  lio:{voll:7,m:6,je:.07},
  orin:{alle:8,schild:.1},
  astra:{alle:7,n:3,m:1.7},
  solarius:{alle:6,je:.06,max:8},
  celestine:{alle:5,klein:.4,jeder:7,gross:.4},
  raikan:{nach:1.5,teil:.3},
  nyxaria:{voll:3,m:.45},
  elyrion:{hp:.25},
  paar:{k:.1}
};
const stark=L=>L.reduce((m,x)=>!m||x.atk>m.atk?x:m,null),schwach=L=>L.reduce((m,x)=>!m||x.cur/x.max<m.cur/m.max?x:m,null);
// Uhr eines Helden: wahr, wenn sie abgelaufen ist (und stellt sie neu)
const uhrAb=(u,dt,alle)=>{u.e.t-=dt;if(u.e.t>0)return false;u.e.t=alle;return true;};
const EIG={
  /* Glutorden */
  brandt:{mit(B,u,z){const b=z.b;if(u.e.n>=EZ.brandt.mal||z.d<b.cur+b.sh)return;u.e.n=(u.e.n||0)+1;b.sh=0;b.cur=1;B.zeig(u,'brandt',{b});b.unv=EZ.brandt.ruhe;B.ew(z.a,u,z.d*EZ.brandt.ab);if(!u.dead){u.sh=Math.min(u.max*.6,u.sh+u.max*EZ.brandt.schild);B.ev.push({e:'shield',u});}return true;}},
  cinna:{traf(B,u,z){if(!z.b.dead)z.b.funken=Math.min(EZ.cinna.max,(z.b.funken||0)+1);},
    feind(B,u,z){const n=z.b.funken,x=n&&B.al(1-u.side)[0];z.b.funken=0;if(x){x.funken=Math.min(EZ.cinna.max,(x.funken||0)+n);B.zeig(u,'cinna',{b:x,von:z.b});}},
    ulti(B,u){for(const b of B.al(1-u.side))if(b.funken){const n=b.funken;b.funken=0;B.zeig(u,'cinna',{b,n});B.eh(u,b,EZ.cinna.m*n);}}},
  ignar:{angriff(B,u,z){u.e.n=(u.e.n||0)+1;if(u.e.n>=4){u.e.n=0;z.m*=EZ.ignar.schlag;B.zeig(u,'ignar',{b:z.b});}else z.m*=EZ.ignar.ruhe;}},
  ravik:{start(B,u){u.e.t=3;},takt(B,u,dt){u.e.t-=dt;if(u.e.t>0)return;const S=B.al(u.side).filter(x=>x.st.some(s=>SCHLECHT.includes(s.k))),x=S.find(x=>B.has(x,'stun'))||schwach(S);if(!x)return;u.e.t=EZ.ravik.alle;
    const s=x.st.find(s=>s.k==='stun')||x.st.filter(s=>SCHLECHT.includes(s.k)).sort((a,b)=>b.t-a.t)[0];x.st=x.st.filter(q=>q!==s);B.zeig(u,'ravik',{b:x});B.eheil(u,x,u.atk*EZ.ravik.heil);}},
  vulkara:{start(B,u){u.e.alt=B.brand[1-u.side];u.e.n=0;},takt(B,u){const n=B.brand[1-u.side];u.e.n+=n-u.e.alt;u.e.alt=n;if(u.e.n<EZ.vulkara.voll)return;u.e.n-=EZ.vulkara.voll;B.zeig(u,'vulkara');B.al(1-u.side).forEach(b=>B.eh(u,b,EZ.vulkara.m));}},
  sereth:{selbst(B,u){if(u.e.n)return;u.e.n=1;const Z=EZ.sereth;B.warte[u.side]++;B.zeig(u,'glut');B.nach(Z.nach,()=>{B.warte[u.side]--;if(!u.dead)return;B.auf(u,Z.hp);B.zeig(u,'sereth');B.al(1-u.side).forEach(b=>B.st(b,{k:'burn',t:4,m:Z.brand},u));});}},
  kaldrun:{start(B,u){u.e.t=0;},takt(B,u,dt){u.e.t-=dt;},mit(B,u,z){if(z.dot||z.flaeche||z.b.slot<2||u.e.t>0)return;u.e.t=EZ.kaldrun.alle;B.zeig(u,'kaldrun',{b:z.b});B.ew(z.a,u,z.d*EZ.kaldrun.ab);u.sh=Math.min(u.max*.6,u.sh+u.max*EZ.kaldrun.schild);return true;}},
  /* Gezeitenhof */
  perla:{start(B,u){u.e.n=EZ.perla.mal;},takt(B,u){if(!u.e.n)return;const x=B.al(u.side).find(x=>x.cur<x.max*EZ.perla.unter&&!(x.unv>0));if(!x)return;u.e.n--;x.unv=EZ.perla.t;x.blase=EZ.perla.t;B.zeig(u,'perla',{b:x});}},
  krabbo:{start(B,u){u.e.n=0;},takt(B,u){const Z=EZ.krabbo;if(u.e.n>=4||1-u.cur/u.max<Z.je*(u.e.n+1))return;u.e.n++;const L=B.al(u.side),x=schwach(L.length>1?L.filter(x=>x!==u):L);x.sh=Math.min(x.max*.6,x.sh+u.max*Z.schild);B.zeig(u,'krabbo',{b:x});B.ev.push({e:'shield',u:x});}},
  nerissa:{angriff(B,u,z){u.e.n=(u.e.n||0)+1;if(u.e.n<EZ.nerissa.jeder)return;u.e.n=0;z.mal=2;z.m*=EZ.nerissa.m;u.e.weich=B.t+EZ.nerissa.weich;B.zeig(u,'nerissa',{b:z.b});},treffer(B,u,z){if(!(u.e.weich>B.t)||z.dot||z.flaeche)return;u.e.weich=0;B.zeig(u,'weich');return true;}},
  selka:{start(B,u){u.e.t=3;},takt(B,u,dt){if(!uhrAb(u,dt,EZ.selka.alle))return;const b=schwach(B.al(1-u.side));if(!b)return;B.zeig(u,'selka',{b});B.eh(u,b,EZ.selka.m);}},
  abyssos:{start(B,u){u.e.t=0;},takt(B,u,dt){if(u.e.w&&B.wirft!==u.e.w){u.e.w=null;u.e.t=EZ.abyssos.alle;}u.e.t-=dt;},
    treffer(B,u,z){return EIG.abyssos.mit(B,u,z);},mit(B,u,z){const w=B.wirft;if(u.e.t>0||!w||w.u.side===u.side||w.u!==z.a)return;if(u.e.w!==w){u.e.w=w;B.zeig(u,'abyssos');}z.d*=1-EZ.abyssos.ab;}},
  thalyra:{traf(B,u){const Z=EZ.thalyra;u.e.n=(u.e.n||0)+1;if(u.e.n<Z.jeder)return;u.e.n=0;B.zeig(u,'thalyra');for(let i=0;i<Z.n;i++)B.nach(.15+i*.06,()=>{const L=B.al(1-u.side);if(L.length)B.eh(u,pick(L),Z.m);});}},
  nautharion:{start(B,u){u.e.t=EZ.nautharion.alle;u.e.n=0;},takt(B,u,dt){const Z=EZ.nautharion;if(u.e.n>=Z.max){u.e.t=Z.alle;return;}if(!uhrAb(u,dt,Z.alle))return;u.e.n++;u.haut=u.e.n*Z.je;B.zeig(u,'eis');},
    ulti(B,u){const n=u.e.n;if(!n)return;u.e.n=0;u.haut=0;B.zeig(u,'nautharion',{n});B.who(u,{to:'front'}).forEach(b=>B.eh(u,b,EZ.nautharion.m*n));}},
  /* Wurzelvolk */
  morchel:{takt(B,u,dt){const Z=EZ.morchel;for(const x of B.al(u.side)){if(x.pilz==null){if(x.cur<x.max*.92)x.pilz=0;continue;}x.pilz+=dt;if(x.pilz<Z.reif&&(x.cur>x.max*.3||x.pilz<2))continue;const r=Math.min(1,x.pilz/Z.reif);x.pilz=null;B.zeig(u,'morchel',{b:x});B.eheil(u,x,u.atk*Z.heil*r*r);}}},
  dornwolf:{start(B,u){u.e.alt=B.schlag[u.side].n;u.e.t=0;},takt(B,u,dt){const Z=EZ.dornwolf,s=B.schlag[u.side];u.e.t-=dt;if(s.n-u.e.alt<Z.jeder||u.e.t>0||B.has(u,'stun'))return;u.e.alt=s.n;u.e.t=Z.alle;const b=s.b&&!s.b.dead&&!(s.b.weg>0)?s.b:B.target(u);if(!b)return;B.zeig(u,'dornwolf',{b});B.eh(u,b,Z.m);}},
  eschka:{traf(B,u,z){const b=z.b,Z=EZ.eschka;if(b.dead)return;b.pfeil=(b.pfeil||0)+1;if(b.pfeil<Z.voll)return;b.pfeil=0;B.zeig(u,'eschka',{b});B.eh(u,b,Z.m);}},
  bromm:{takt(B,u){const Z=EZ.bromm;if(u.e.n||u.cur>=u.max*Z.unter)return;u.e.n=1;B.geist.push({k:'baer',heil:Z.heil,u,a:{...u,keys:{}},m:Z.m,t:Z.t,max:Z.t,cdw:.5,alle:1.2});B.zeig(u,'bromm');}},
  altborke:{treffer(B,u,z){if(!z.dot)z.a.kerbe=Math.min(EZ.altborke.max,(z.a.kerbe||0)+1);},trifft(B,u,z){if(z.ulti)z.m+=EZ.altborke.je*(z.b.kerbe||0);}},
  fenyra:{feind(B,u,z){if(z.a!==u||z.eig)return;const b=schwach(B.al(1-u.side));u.unv=Math.max(u.unv||0,EZ.fenyra.unv);u.e.weg=EZ.fenyra.unv;B.zeig(u,'fenyra',{b});if(b)B.eh(u,b,EZ.fenyra.m);},takt(B,u,dt){if(u.e.weg>0)u.e.weg-=dt;}},
  oryndel:{heilung(B,u,z){const b=z.b;if(b.dead||B.t-(b.blT??-9)<1)return;b.blT=B.t;b.bluete=(b.bluete||0)+1;if(b.bluete<EZ.oryndel.voll)return;b.bluete=0;b.st=b.st.filter(s=>!SCHLECHT.includes(s.k));B.zeig(u,'oryndel',{b});B.eheil(u,b,b.max*EZ.oryndel.hp);}},
  /* Grabzirkel */
  klapper:{start(B,u){const L=B.al(u.side).filter(x=>x!==u);u.e.z=L.reduce((m,x)=>!m||x.max*x.atk<m.max*m.atk?x:m,null);if(u.e.z)B.zeig(u,'schwur',{b:u.e.z});},freund(B,u,z){if(z.b!==u.e.z||u.e.n)return;u.e.n=1;B.zeig(u,'klapper');},trifft(B,u,z){z.m*=1+(u.e.n?EZ.klapper.tot:EZ.klapper.lebt);}},
  wispra:{freund(B,u,z){const Z=EZ.wispra,b=z.b;B.geist=B.geist.filter(g=>g.b!==b);B.geist.push({k:'geist',u,b,a:{...b,dead:false,st:[],keys:{},atk:b.atk*Z.k,ls:0,e:{}},m:1,t:Z.t,max:Z.t,cdw:.5,alle:1.55});B.zeig(u,'wispra',{b});}},
  moros:{trifft(B,u,z){const Z=EZ.moros;u.e.n=u.e.b===z.b?Math.min(Z.max,u.e.n+1):0;u.e.b=z.b;z.m*=1+Z.je*u.e.n;}},
  isolde:{start(B,u){u.e.t=4;},takt(B,u,dt){const Z=EZ.isolde;u.e.t-=dt;if(u.e.t>0)return;const b=stark(B.al(1-u.side).filter(x=>x.boss||x.side===1||B.t>=(x.wach||0)));if(!b)return;u.e.t=Z.alle;
    if(b.boss){B.st(b,{k:'slow',t:Z.boss,v:.4},u);B.zeig(u,'isolde',{b,boss:1});return;}b.weg=Z.t;b.hold=0;if(b.side===0)b.wach=B.t+Z.t+3;B.zeig(u,'isolde',{b});}},
  nekra:{haende(B,u){if(B.t<(u.e.t||0))return;const L=B.al(1-u.side).filter(x=>!B.has(x,'stun')&&(x.side===1||B.t>=(x.wach||0))),b=stark(L.filter(x=>!x.boss))||L[0];if(!b)return;u.e.t=B.t+EZ.nekra.alle;B.zeig(u,'nekra',{b});B.st(b,{k:'stun',t:EZ.nekra.t,hand:1},u);},feind(B,u){EIG.nekra.haende(B,u);},freund(B,u){EIG.nekra.haende(B,u);}},
  morwenna:{takt(B,u){const f=u.e.f;if(f&&!f[0].dead&&!f[1].dead)return;const L=B.al(1-u.side);if(L.length<2){u.e.f=null;return;}const a=B.target(u),b=stark(L.filter(x=>x!==a));u.e.f=[a,b];B.zeig(u,'morwenna',{b:a});},
    gegner(B,u,z){const f=u.e.f;if(!f)return;const i=f.indexOf(z.b);if(i<0||f[1-i].dead)return;B.ew(u,f[1-i],z.d*EZ.morwenna.teil,1);}},
  vargoth:{mehr(B,u){const Z=EZ.vargoth;if((u.e.n||0)>=Z.max)return;u.e.n=(u.e.n||0)+1;u.haut=1-Math.pow(1-Z.je,u.e.n);B.eheil(u,u,u.max*Z.heil);B.zeig(u,'vargoth');},feind(B,u){EIG.vargoth.mehr(B,u);},freund(B,u){EIG.vargoth.mehr(B,u);}},
  /* Sternenwacht */
  lumi:{heilung(B,u,z){const x=schwach(B.al(u.side).filter(x=>x!==z.b&&x.cur<x.max));if(!x||z.n<1)return;B.zeig(u,'lumi',{b:x,von:z.b});B.eheil(u,x,z.n*EZ.lumi.teil);}},
  lio:{angriff(B,u,z){z.crit=EZ.lio.je*(u.e.n||0);},traf(B,u,z){const Z=EZ.lio;if(!z.crit)return;u.e.n=(u.e.n||0)+1;if(u.e.n<Z.voll)return;u.e.n=0;const b=stark(B.al(1-u.side));if(!b)return;B.zeig(u,'lio',{b});B.nach(.35,()=>B.eh(u,b,Z.m));}},
  orin:{start(B,u){u.wachsam=1;u.e.t=0;},takt(B,u,dt){u.e.t-=dt;if(u.e.t>0)return;let x=B.al(u.side).find(x=>B.has(x,'stun'));u.e.t=EZ.orin.alle;if(!x){x=schwach(B.al(u.side));x.sh=Math.min(x.max*.6,x.sh+u.max*EZ.orin.schild);B.zeig(u,'mond',{b:x});B.ev.push({e:'shield',u:x});return;}x.st=x.st.filter(s=>s.k!=='stun');B.zeig(u,'orin',{b:x});}},
  astra:{start(B,u){u.e.t=3;u.e.n=0;},takt(B,u,dt){if(uhrAb(u,dt,EZ.astra.alle)){u.e.n=EZ.astra.n;B.zeig(u,'astra');}},angriff(B,u,z){if(u.e.n>0){u.e.n--;z.crit=1;z.m*=EZ.astra.m;}}},
  solarius:{start(B,u){u.e.t=EZ.solarius.alle;u.e.n=0;},takt(B,u,dt){const Z=EZ.solarius;if(u.e.n>=Z.max||!uhrAb(u,dt,Z.alle))return;u.e.n++;B.u.forEach(x=>{if(x.side===u.side)x.mehr=(x.mehr||0)+Z.je;});B.zeig(u,'solarius');}},
  celestine:{start(B,u){u.e.t=EZ.celestine.alle;u.e.n=0;},takt(B,u,dt){const Z=EZ.celestine;if(!uhrAb(u,dt,Z.alle))return;const g=++u.e.n>=Z.jeder;if(g)u.e.n=0;B.zeig(u,'celestine',{gross:g});B.al(u.side).forEach(x=>B.eheil(u,x,g?x.max*Z.gross:u.atk*Z.klein,!g));}},
  raikan:{traf(B,u,z){const b=z.b,d=z.d*EZ.raikan.teil;B.nach(EZ.raikan.nach,()=>{if(b.dead)return;B.zeig(u,'raikan',{b});B.ew(u,b,d);});}},
  /* Secrets */
  nyxaria:{start(B,u){u.e.n=0;const x=B.al(u.side).find(x=>x.id==='elyrion');if(!x)return;for(const q of[u,x]){for(const k of['atk','def','max','cur'])q[k]*=1+EZ.paar.k;q.paar=1;}B.zeig(u,'paar',{b:x});},
    ulti(B,u){if(u.e.n>=EZ.nyxaria.voll)return;u.e.n++;B.mond={n:u.e.n,side:u.side};if(u.e.n>=EZ.nyxaria.voll)B.nacht[1-u.side]=1;B.zeig(u,'nyxaria',{n:u.e.n});},trifft(B,u,z){if(u.e.n>=EZ.nyxaria.voll)z.m*=1+EZ.nyxaria.m;}},
  elyrion:{tot:1,letzter(B,u){if(u.e.n||u.totT===-9||B.lebt(u.side).length||B.warte[u.side])return;u.e.n=1;B.zeig(u,'elyrion');B.u.forEach(x=>{if(x.side===u.side&&x.dead)B.auf(x,EZ.elyrion.hp);});},freund(B,u){EIG.elyrion.letzter(B,u);},selbst(B,u){EIG.elyrion.letzter(B,u);}},
};
// Was die Fähigkeiten tun (Namen, Texte und Takt stehen in KRAFT)
const KRAFTF={
  wut:(B,u)=>{if(u.cur<u.max*.5)B.st(u,{k:'haste',t:6,v:.35});},
  flut:(B,u)=>B.al(1-u.side).forEach(b=>B.hit(u,b,.8,{add:{k:'slow',t:4,v:.3}})),
  sporen:(B,u)=>B.al(1-u.side).forEach(b=>B.st(b,{k:'poison',t:6,m:.16},u)),
  stich:(B,u)=>{const L=B.al(1-u.side),b=L.sort((a,c)=>c.atk-a.atk)[0];if(b)B.st(b,{k:'stun',t:2},u);},
  beben:(B,u)=>B.al(1-u.side).forEach(b=>B.hit(u,b,1.1)),
  panzer:(B,u)=>{u.sh=Math.min(u.max*.2,u.sh+u.max*.06);B.ev.push({e:'shield',u});},
  ruf:(B,u)=>B.rufe(u,2,.6),
  fluch:(B,u)=>B.al(1-u.side).forEach(b=>B.st(b,{k:'atkdown',t:5,v:.25},u)),
  raub:(B,u)=>B.al(1-u.side).forEach(b=>{b.en=Math.max(0,b.en-22);}),
  heil:(B,u)=>B.heal(u,u,u.max*.05),
  schrei:(B,u)=>{const L=B.al(1-u.side);for(let i=0;i<2&&L.length>1;i++)B.st(L.splice(Math.floor(Math.random()*L.length),1)[0],{k:'stun',t:1.6},u);},
  herzschlag:(B,u)=>B.al(1-u.side).forEach(b=>B.hit(u,b,1.3)),
};
// Hauptgrund einer Niederlage, aus den echten Kampfdaten: front, heilung, schaden oder fraktion
function verlustGrund(B){const H=B.u.filter(u=>u.side===0),F=B.u.filter(u=>u.side===1),q=B.stat,T=Math.max(1,B.t),W={schaden:0,front:0,heilung:0,fraktion:0};
  const rest=F.reduce((a,u)=>a+(u.dead?0:u.cur),0)/Math.max(1,F.reduce((a,u)=>a+u.max,0));W.schaden=B.over==='time'?2:.12+rest*.8;
  const vorn=H.filter(u=>u.slot<2),tv=vorn.length?Math.max(...vorn.map(u=>u.dead?u.totT??T:T)):0;W.front=vorn.length?Math.max(0,.55-tv/T)*2.4:1.1; // dass die Front zuerst fällt, ist normal, auffällig ist es erst in der ersten Hälfte
  const heiler=H.some(u=>u.role==='heiler');if(T>7)W.heilung=heiler?.7*Math.max(0,1-q.heil/Math.max(1,q.ein)/.3):.7;
  const f=q.einAdv/Math.max(1,q.ein)-q.ausAdv/Math.max(1,q.aus);if(f>.3)W.fraktion=.5+f*.7;
  return Object.keys(W).reduce((a,k)=>W[k]>W[a]?k:a,'schaden');}
function teamUnits(s){const b=teamBonus(s).s,U=s.team.map((uid,slot)=>{if(!uid)return null;const id=hid(uid),d=HERO[id],h=s.heroes[uid];return{id,uid,slot,name:d.name,f:d.f,role:d.role,skill:d.skill,ops:d.ops,eig:d.eig,aw:h.aw,gab:h.aw>=2?1:0,pow:h.aw>=5?1.6:h.aw>=3?1.25:1,...heroStats(s,uid,{bonus:b})};}).filter(Boolean);U.w=wEinheit(s);return U;}

/* ---------- Labyrinth der Schatten (S.lab): w = Woche, n = verbrauchte Läufe, best = weitester Raum, sieg = bezwungene Läufe, lauf = laufender Lauf:
   n = Stufe beim Start, karte[Raum 1 bis 12][Bahn 0 bis 2] = {a:Art, g:Welt, i:Kampf} oder null, r/p = letzter Raum und Bahn, weg = Bahnen bisher, team, leih = geliehene Helden, hp = Leben je Platz von 0 bis 1,
   rel = Relikte, raum = betretener Kampf (beginnt nach einer Pause von vorn), wahl = offene Auswahl {t:'relikt'|'haendler'|'leih'}, kern/teil = Beute bisher, t = Kampfzeit, wieder = Skarabäus verbraucht ---------- */
const LAB={laeufe:2,raeume:12,zeit:45,boss:60},LABKERN={kampf:1,stark:3,boss:10},LABKAMPF=['kampf','stark','boss'],LABMZ={kampf:10,stark:18,boss:0},LABWARE={2:120,3:350,4:800}, // Schattenmünzen je Sieg, Kristallpreise der Ausrüstung
  labNeu=()=>({w:'',n:0,best:0,sieg:0,lauf:null});
const labFrei=s=>LAB.laeufe-(s.lab.w===wochKey()?s.lab.n:0);
function labKarte(){const K=[],kampf=()=>({a:'kampf',g:Math.floor(Math.random()*10),i:[1,2,3,5,6,7,8][Math.floor(Math.random()*7)]}),art=a=>a==='kampf'?kampf():a==='stark'?{a,g:Math.floor(Math.random()*10),i:4}:{a};let leih=0,vor=[];
  for(let r=1;r<LAB.raeume;r++){const leer=Math.random()<.22?Math.floor(Math.random()*3):-1,Z=[0,1,2].filter(p=>p!==leer),X=[],mag=['quelle','haendler','leih'].filter(a=>!vor.includes(a)&&!(a==='leih'&&leih>1));
    X.push('kampf');if(r<3)X.push(r===2?'stark':'kampf','kampf');else{X.push(r===6?'leih':r===11?'quelle':Math.random()<.62&&mag.length?pick(mag):'stark');X.push(r===11?'haendler':Math.random()<.45?'stark':'kampf');}
    const T=X.slice(0,Z.length);for(let i=T.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[T[i],T[j]]=[T[j],T[i]];}const zeile=[null,null,null];Z.forEach((p,i)=>zeile[p]=art(T[i]));vor=T.filter(a=>!LABKAMPF.includes(a));if(T.includes('leih'))leih++;K.push(zeile);}
  K.push([null,{a:'boss',g:Math.floor(Math.random()*10),i:9,kr:[pick(['fluch','beben','sporen','raub','stich'])]},null]);return K;}
// Von einer Bahn geht es geradeaus oder eine Bahn zur Seite. Ist dort nichts, dann zum nächsten Raum
function labWege(L,r=L.r,p=L.p){const Z=L.karte[r];if(!Z)return[];const da=[0,1,2].filter(i=>Z[i]);if(!r)return da;const n=da.filter(i=>Math.abs(i-p)<2);return n.length?n:da;}
function labStart(s){if(!offen(s,'labyrinth')||s.lab.lauf||labFrei(s)<1||!s.team.some(Boolean))return false;const l=s.lab;if(l.w!==wochKey()){l.w=wochKey();l.n=0;}l.n++;l.lauf={n:Math.round(s.stage-1-Math.max(0,80-s.stage)*.4),karte:labKarte(),r:0,p:1,weg:[],team:[...s.team],leih:{},hp:s.team.map(u=>u?1:0),rel:[],raum:null,wahl:null,kern:0,mz:0,teil:0,t:0,wieder:0};return true;}
const labHat=(L,id)=>L.rel.includes(id),labPreis=(L,x)=>labHat(L,'r21')?0:x==='heil'?12:RELIKT[x].r>1?32:20;
// Drei Relikte zur Wahl, nie eines doppelt. Nach starken Kämpfen sind es seltenere
function labRelikte(L,stark){const A=Object.keys(RELIKT).filter(i=>!labHat(L,i)),W=[];while(W.length<3&&A.length){const q=A.filter(i=>RELIKT[i].r===2),t=(stark||Math.random()<.22)&&q.length?q:A.filter(i=>RELIKT[i].r===1).length?A.filter(i=>RELIKT[i].r===1):A,x=pick(t);A.splice(A.indexOf(x),1);W.push(x);}return W;}
// Wer für den Leihhelden Platz macht: zuerst ein leerer Platz oder ein Gefallener, sonst der am stärksten Verletzte
const labPlatz=L=>L.hp.reduce((m,x,i)=>x<L.hp[m]?i:m,0);
function labGeh(s,p){const L=s.lab.lauf;if(!L||L.raum||L.wahl||!labWege(L).includes(p))return null;const Z=L.karte[L.r][p];L.r++;L.p=p;L.weg.push(p);if(LABKAMPF.includes(Z.a)){L.raum=Z;return Z.a;}
  if(Z.a==='quelle')L.hp=L.hp.map((q,i)=>!L.team[i]?0:q>0?Math.min(1,q+.45):.3);
  if(Z.a==='haendler')L.wahl={t:'haendler',ids:labRelikte(L).slice(0,2),ware:[0,1].map(()=>makeItem(s,{min:2,luck:.6}))};
  if(Z.a==='leih'){const da=new Set(L.team.filter(Boolean).map(hid)),W=[];for(const r of[3,2,2]){const A=Object.keys(HERO).filter(i=>HERO[i].r===r&&!da.has(i)&&!W.includes(i));W.push(pick(A));}L.wahl={t:'leih',ids:W};}return Z.a;}
function labNimm(s,x){const L=s.lab.lauf,W=L?.wahl;if(!W)return false;if(x==='weiter'&&W.t!=='relikt'){L.wahl=null;return true;}
  if(W.t==='relikt'){if(!W.ids.includes(x))return false;L.rel.push(x);L.wahl=null;return true;}
  if(W.t==='haendler'){if(x[0]==='w'){const n=+x[1],i=W.ware?.[n];if(!i||W[x]||s.kristall<LABWARE[i.r]||i.r<3&&beutelZahl(s)>=s.beutel)return false;s.kristall-=LABWARE[i.r];W[x]=1;const av=s.autoV;s.autoV=-1;addItem(s,i);s.autoV=av;return true;}
    const heil=x==='heil';if(!heil&&!W.ids.includes(x)||W[x])return false;const g=labPreis(L,x);if((L.mz||0)<g)return false;L.mz=(L.mz||0)-g;W[x]=1;if(heil)L.hp=L.hp.map(q=>q>0?Math.min(1,q+.35):q);else L.rel.push(x);return true;}
  if(W.t==='leih'){if(!W.ids.includes(x))return false;const i=labPlatz(L),da=L.team.filter(u=>u&&s.heroes[u]),lv=Math.max(1,...da.map(u=>s.heroes[u].lv)),aw=Math.min(5,Math.round(da.reduce((a,u)=>a+(s.heroes[u].aw||0),0)/(da.length||1))),u=x+'~L'+L.r;L.leih[u]={...newHero(x),lv,aw};L.team[i]=u;L.hp[i]=1;L.wahl=null;return true;}return false;}
// Leihhelden tragen nichts, darum bekommen sie so viel dazu, wie die Ausrüstung den eigenen Helden im Schnitt gibt
function labTeam(s){const L=s.lab.lauf,T=L.team.map(u=>u&&(s.heroes[u]||L.leih[u])?u:null),s2={...s,team:T,heroes:{...s.heroes,...L.leih}},U=teamUnits(s2),E=T.filter(u=>u&&s.heroes[u]);if(E.length&&T.some(u=>L.leih[u])){const q={hp:0,atk:0,def:0};for(const u of E){const a=heroStats(s2,u),b=heroStats(s2,u,{gear:[]});for(const k in q)q[k]+=a[k]/b[k]/E.length;}for(const x of U)if(L.leih[x.uid])for(const k in q)x[k]*=q[k];}
  for(const x of U)for(const id of L.rel){const R=RELIKT[id];for(const k in R.m)x[k]*=1+R.m[k];for(const k in R.p)x[k]=(x[k]||0)+R.p[k];if(R.k)x.keys={...x.keys,...Object.fromEntries(R.k.map(k=>[k,1]))};if(R.pow)x.pow=(x.pow||1)*R.pow;}return U;}
// Stärke: Raum 1 liegt weit unter der eigenen Stufe, der Boss etwas darüber. LABAB und LABJE gemessen mit test/balance.js laby
const LABAB=16,LABJE=1.5,labStufe=(L,a)=>Math.max(1,Math.round(L.n-LABAB+L.r*LABJE+(a==='stark'?3:0)));
function labFoes(L){const Z=L.raum,F=volk(REGION[Z.g],Z.i,labStufe(L,Z.a),Z.kr||[]);for(const id of L.rel){const g=RELIKT[id].g;for(const k in g)F.forEach(f=>f[k]*=1+g[k]);}return F;}
function labBattle(s){const L=s.lab.lauf,B=new Battle(labTeam(s),labFoes(L),{limit:L.raum.a==='boss'?LAB.boss:LAB.zeit});for(const u of B.u)if(!u.side){const q=L.hp[u.slot];if(q>0)u.cur=u.max*q;else{u.dead=true;u.cur=u.sh=0;u.totT=-9;}}return B;}
// Nach dem Kampf: 'weiter' (Relikt wählen), 'sieg', 'wieder' (Skarabäus) oder 'aus'
function labNach(s,B){const L=s.lab.lauf,a=L.raum.a;L.t+=B.t;if(B.over!=='win'){if(labHat(L,'r20')&&!L.wieder){L.wieder=1;L.hp=L.hp.map((q,i)=>L.team[i]?.4:0);return'wieder';}return'aus';}
  for(const u of B.u)if(!u.side)L.hp[u.slot]=u.dead?0:Math.max(.01,u.cur/u.max);const n=L.rel.reduce((a,i)=>a+(RELIKT[i].nach||0),0);if(n)L.hp=L.hp.map(q=>q>0?Math.min(1,q+n):q);
  L.kern+=LABKERN[a];L.mz=(L.mz||0)+LABMZ[a];if(a==='stark'&&Math.random()<.25)L.teil++;L.raum=null;if(a==='boss'){L.teil++;return'sieg';}L.wahl={t:'relikt',ids:labRelikte(L,a==='stark')};if(!L.wahl.ids.length)L.wahl=null;return'weiter';}
// Ende des Laufs, egal wie: Die Beute gehört immer dem Spieler
function labSchluss(s,sieg){const L=s.lab.lauf,raum=L.raum?L.r-1:L.r,r={kern:L.kern+(sieg&&labHat(L,'r21')?3:0),items:[]};if(sieg){r.waehl=[{k:'splitter',n:4}];s.lab.sieg++;}s.lab.best=Math.max(s.lab.best,raum);s.lab.lauf=null;give(s,r);for(let i=0;i<L.teil;i++){const x=makeItem(s,{min:2,luck:.6});r.items.push(x);addItem(s,x);}return{...r,raum,rel:L.rel,t:L.t};}

/* ---------- Automatik-Helfer ---------- */
// Höchstens ein Secret-Teil je Held: Es wird mit jedem Secret-Teil und ohne eins durchgerechnet, das Stärkste gewinnt
// Gesucht wird die höchste Stärke im Ganzen, also samt Set-Boni: Startpunkte sind die einzeln besten Teile und jedes mögliche Set-Paar (auch zwei Paare oder 4 gleiche), die besten werden Platz für Platz nachgebessert
function besteTeile(s,id){const P=Object.keys(SLOT),frei=s.items.filter(i=>!i.on||i.on===id),alt=gearOf(s,id),kraft=G=>heroStats(s,id,{gear:G}).power;let best=alt,bv=kraft(alt);
  const S0=[null];for(const i of frei)if(i.sec&&!S0.some(x=>x&&x.sec===i.sec))S0.push(i);
  // je Platz das beste Teil allein (E) und das beste je Set (M)
  const E={},M={};for(const p of P){M[p]={};for(const i of frei)if(i.slot===p&&!i.sec){const v=kraft([i]);if(!E[p]||v>E[p].v)E[p]={i,v};const q=M[p][i.set];if(!q||v>q.v)M[p][i.set]={i,v};}}
  for(const x of S0){const Q=P.filter(p=>!x||p!==x.slot),K=[],nimm=w=>{const G=Q.map(p=>(w[p]||E[p])?.i).filter(Boolean);if(x)G.push(x);K.push({G,v:kraft(G)});};nimm({});K.push({G:x?[...alt.filter(i=>!i.sec&&i.slot!==x.slot),x]:alt.filter(i=>!i.sec),v:0});
    const paare=(L,w)=>{for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++)for(const k in M[L[a]])if(M[L[b]][k]){const z={...w,[L[a]]:M[L[a]][k],[L[b]]:M[L[b]][k]};nimm(z);if(!w)paare(L.filter((_,i)=>i>a&&i!==b),z);}};paare(Q,null);
    K.sort((a,b)=>b.v-a.v);for(const k of [...K.slice(0,5),K[K.length-1]]){let G=k.G,v=kraft(G),neu=true;for(let z=0;z<4&&neu;z++){neu=false;for(const p of Q){const R=G.filter(i=>i.slot!==p);for(const i of frei)if(i.slot===p&&!i.sec&&!G.includes(i)){const w=kraft([...R,i]);if(w>v+1e-6){v=w;G=[...R,i];neu=true;}}}}if(v>bv+1e-6){bv=v;best=G;}}}
  return best;}
/* Bestes Team: höchste Teamstärke samt Fraktionsbonus. Ein Tank und ein Heiler zählen mit, weil ein Team ohne sie früher fällt. Vorn (Platz 0 und 1) stehen Tanks und Kämpfer, hinten (2 bis 4) Schützen und Heiler.
   teamWert(s,team) ist die Zahl, nach der verglichen wird */
const VORN=['tank','kaempfer'],rolleVon=u=>HERO[hid(u)].role;
function teamWert(s,team,kr){const T=team.filter(Boolean),b=teamBonus({team:T,heroes:s.heroes}).s,f=kr||((u,b)=>heroStats(s,u,{bonus:b}).power);let v=0,h=0,t=0,n=0;for(const u of T){v+=f(u,b);const r=rolleVon(u);if(r==='heiler')h=1;if(r==='tank')t=1;if(VORN.includes(r))n++;}return T.length<4?v:v*(h?1:.88)*(t?1:.93)*(n>1?1:.95)*(n>3?.95:1);}
function aufstellen(s,T){const rang=u=>rolleVon(u)==='tank'?0:rolleVon(u)==='kaempfer'?1:rolleVon(u)==='schuetze'?2:3,L=[...T].sort((a,b)=>rang(a)-rang(b)||heroStats(s,b).hp-heroStats(s,a).hp),v=L.splice(0,Math.min(2,L.length)),h=L.findIndex(u=>rolleVon(u)==='heiler');if(h>=0&&L.length===3)L.splice(1,0,L.splice(h,1)[0]);return[v[0]||null,v[1]||null,L[0]||null,L[1]||null,L[2]||null];}
let teamMerk={k:'',t:null};
function besteAufstellung(s){const Q={};for(const u in s.heroes){const p=heroStats(s,u).power,i=hid(u);if(!Q[i]||p>Q[i].p)Q[i]={u,p};}const L=Object.values(Q).sort((a,b)=>b.p-a.p),key=L.map(x=>x.u+x.p+'.'+(s.heroes[x.u].aw||0)).join();if(teamMerk.k===key)return[...teamMerk.t];
  const Z={},kr=(u,b)=>{const k=u+'|'+(b.atk||0)+'|'+(b.hp||0);return Z[k]??=heroStats(s,u,{bonus:b}).power;},top=(n,f)=>L.filter(f||(()=>1)).slice(0,n).map(x=>x.u),rol=['tank','kaempfer','schuetze','heiler'].flatMap(r=>top(2,x=>rolleVon(x.u)===r));let best=[],bv=-1;
  const suche=A=>{const C=[...new Set(A)],n=Math.min(5,C.length),W=[];(function r(i){if(W.length===n){const v=teamWert(s,W,kr);if(v>bv){bv=v;best=[...W];}return;}for(let q=i;q<=C.length-(n-W.length);q++){W.push(C[q]);r(q+1);W.pop();}})(0);};
  suche([...top(8),...rol]);for(const f of FRAKT)suche([...top(5,x=>HERO[hid(x.u)].f===f),...top(3),...rol.filter(u=>['heiler','tank'].includes(rolleVon(u)))]);
  teamMerk={k:key,t:aufstellen(s,best)};return[...teamMerk.t];}
/* Profil: Das Level entsteht aus allem, was man je geschafft hat, darum haben alte Spielstände sofort das richtige */
const PROFIL0=()=>({name:'',bild:''}),NAME_MAX=14,nameRein=x=>String(x||'').replace(/[^\p{L}\p{N} _.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,NAME_MAX);
const profXp=s=>(s.stage-1)*30+s.n.win+s.n.pull*5+s.n.dungeon*8+s.n.turm*10+Object.keys(s.index).length*25;
function profLevel(s){let x=profXp(s),l=1,b=60;while(x>=b){x-=b;l++;b+=15;}return{l,x,b};}
function autoEquip(s,id){const alt=gearOf(s,id),neu=besteTeile(s,id);let c=0;for(const i of alt)if(!neu.includes(i))i.on=null;for(const i of neu)if(i.on!==id){i.on=id;c++;s.n.equip++;}return c;}
function levelUp(s,id){const h=s.heroes[id],g=costGold(h.lv),e=costEss(h.lv);if(h.lv>=lvCap(h)||gesperrt(h)||s.gold<g||s.essenz<e)return false;s.gold-=g;s.essenz-=e;h.ess=(h.ess||0)+e;h.lv++;s.n.lvl++;return true;}
if(typeof module!=='undefined')module.exports={};
