// Spieldaten: Fraktionen, Helden, Talente, Sets, Gegner. Zum Balancen reicht es, hier Zahlen zu ändern.
const FACTION={
  glut:{name:'Glutorden',el:'Feuer',beats:'wurzel',color:'#e8702a',passive:'Angriffe entzünden Gegner mit 20 % Chance.',lore:'Ritter, die ihren Schwur im Feuer der Aschberge ablegen.'},
  flut:{name:'Gezeitenhof',el:'Wasser',beats:'glut',color:'#3fa3d8',passive:'Startet jeden Kampf mit einem Schild (12 % Leben).',lore:'Die letzten Krieger der versunkenen Stadt.'},
  wurzel:{name:'Wurzelvolk',el:'Natur',beats:'flut',color:'#74bb4a',passive:'Heilt sich jede Sekunde um 0,8 % Leben.',lore:'Der Wald erinnert sich an jede Axt. Und er vergibt nicht.'},
  grab:{name:'Grabzirkel',el:'Schatten',beats:'licht',color:'#a98be0',passive:'Heilt sich um 10 % des verursachten Schadens.',lore:'Könige und Mörder, die der Tod nicht behalten durfte.'},
  licht:{name:'Sternenwacht',el:'Licht',beats:'grab',color:'#f7cf52',passive:'Lädt Ultis 20 % schneller auf.',lore:'Wächter der schwebenden Inseln, dem Licht verschworen.'},
};
const ROLE={
  tank:{name:'Tank',icon:'schild',hp:1.55,atk:.7,def:1.6,spd:.92},
  kaempfer:{name:'Kämpfer',icon:'waffe',hp:1.08,atk:1.12,def:1,spd:1.05},
  schuetze:{name:'Fernkampf',icon:'bogen',hp:.8,atk:1.3,def:.7,spd:1},
  heiler:{name:'Heiler',icon:'herz',hp:.95,atk:.95,def:.9,spd:1},
};
const RAR=[{name:'Gewöhnlich',c:'#a9b4bd',t:'#b4bcd0'},{name:'Selten',c:'#56b4f4',t:'#6cbcff'},{name:'Episch',c:'#c284f4',t:'#cc94ff'},{name:'Legendär',c:'#fbb92e',t:'#ffc24a'},{name:'Mythisch',c:'#ff6b5e',t:'#ff7a6c'},{name:'Secret',c:'#d8d8e4',t:'#ffffff'}];// c Rahmen, t Schrift
const HRAR=[...RAR.slice(0,4),{name:'Secret',c:'#d8d8e4',t:'#ffffff'}];HRAR[-1]={name:'Einfach',c:'#9a7a58',t:'#c8a880'}; // Seltenheit der Helden: r 1 bis 3 = 3 bis 5 Sterne, 4 = Secret
// Fähigkeiten bestehen aus Bausteinen (op). m = Vielfaches des Angriffs, t = Dauer in Sekunden.
const HERO={
  brandt:{name:'Brandt',title:'Aschewächter',f:'glut',role:'tank',r:1,skill:'Aschewall',desc:'Zieht 4 s alle Gegner auf sich und erhält einen Schild in Höhe von 25 % Leben.',eig:{n:'Keiner mehr',d:'Fängt einmal pro Kampf den tödlichen Treffer eines Verbündeten ab. Der überlebt mit 1 Leben, Brandt nimmt 25 % des Schadens und bekommt einen Schild (40 % Leben).'},ops:[{op:'taunt',t:4},{op:'shield',to:'self',hp:.25}]},
  cinna:{name:'Cinna',title:'Funkenjägerin',f:'glut',role:'schuetze',r:1,skill:'Funkenregen',desc:'4 Schüsse auf zufällige Gegner, je 125 % Schaden. Jeder entzündet.',eig:{n:'Lebende Funken',d:'Jeder Treffer hinterlässt einen Funken, höchstens 5. Fällt das Ziel, springen sie weiter. Die Ulti zündet alle, je 30 % Schaden.'},ops:[{op:'dmg',to:'rand',n:4,m:1.25,add:{k:'burn',t:4,m:.25}}]},
  ignar:{name:'Ignar',title:'Zorn der Esse',f:'glut',role:'kaempfer',r:2,skill:'Ambossschlag',desc:'230 % Schaden an der vorderen Reihe, betäubt 1,5 s.',eig:{n:'Nur ein Schlag',d:'Sein Hammer wird immer heißer: drei Angriffe mit 80 % Schaden, der vierte mit 500 %.'},ops:[{op:'dmg',to:'front',m:2.3,add:{k:'stun',t:1.5}}]},
  ravik:{name:'Ravik',title:'Glutmönch',f:'glut',role:'heiler',r:2,skill:'Atem der Glut',desc:'Heilt das Team um 105 % Angriff. Es erhält 6 s lang 20 % mehr Angriff.',eig:{n:'Atem',d:'Atmet alle 4 s einen schlechten Effekt vom Team ein, auch Betäubung, und heilt den Befreiten um 100 % Angriff.'},ops:[{op:'heal',to:'team',m:1.05},{op:'buff',to:'team',k:'atkup',t:6,v:.2}]},
  vulkara:{name:'Vulkara',title:'Aschenkönigin',f:'glut',role:'schuetze',r:3,skill:'Krone aus Lava',desc:'195 % Schaden an allen Gegnern und starker Brand für 5 s.',eig:{n:'Druck im Berg',d:'Jeder Brandschaden an Gegnern baut Druck auf. Nach 15 Mal bricht der Vulkan aus: 140 % Schaden an allen.'},ops:[{op:'dmg',to:'all',m:1.95,add:{k:'burn',t:5,m:.4}}]},
  perla:{name:'Maris',title:'Tiefenpriesterin',f:'flut',role:'heiler',r:1,skill:'Flutsegen',desc:'Heilt die zwei schwächsten Verbündeten um 260 % Angriff.',eig:{n:'Luftglocke',d:'Fällt ein Verbündeter unter 25 % Leben, schließt ihn eine Blase 1 s lang unverwundbar ein. Zweimal pro Kampf.'},ops:[{op:'heal',to:'low',n:2,m:2.6}]},
  krabbo:{name:'Karkan',title:'Panzerbrecher',f:'flut',role:'tank',r:1,skill:'Schalenwall',desc:'Das ganze Team erhält 6 s lang 35 % mehr Verteidigung und einen kleinen Schild.',eig:{n:'Geteilte Schale',d:'Je 20 % verlorenes Leben bricht eine Platte ab und wird zum Schild für den schwächsten Verbündeten (7 % von Karkans Leben).'},ops:[{op:'buff',to:'team',k:'defup',v:.35,t:6},{op:'shield',to:'team',hp:.07}]},
  nerissa:{name:'Nerissa',title:'Speertänzerin',f:'flut',role:'kaempfer',r:2,skill:'Tiefenstoß',desc:'Springt nach hinten: 280 % Schaden am schwächsten Gegner, verlangsamt 4 s.',eig:{n:'Dreiertakt',d:'Jeder 3. Angriff trifft doppelt, je 60 % Schaden. Danach weicht sie 1 s lang dem nächsten Einzelangriff aus.'},ops:[{op:'dmg',to:'weak',m:2.8,add:{k:'slow',t:4,v:.4}}]},
  selka:{name:'Selka',title:'Harpunenjägerin',f:'flut',role:'schuetze',r:2,skill:'Weißer Hai',desc:'140 % Schaden an der hinteren Reihe, verlangsamt 4 s. Danach 170 % am schwächsten Gegner.',eig:{n:'Der Weiße',d:'Eine Haiflosse kreist im Boden. Alle 6 s beißt der Hai den schwächsten Gegner: 120 % Schaden.'},ops:[{op:'dmg',to:'back',m:1.4,add:{k:'slow',t:4,v:.4}},{op:'dmg',to:'weak',m:1.7}]},
  abyssos:{name:'Abyssos',title:'Krakenorakel',f:'flut',role:'schuetze',r:3,skill:'Stille der Tiefe',desc:'140 % Schaden an allen, friert sie 1,8 s ein.',eig:{n:'Er wusste es',d:'Sieht alle 12 s die nächste Gegner-Ulti voraus. Das Team bekommt davon 40 % weniger Schaden.'},ops:[{op:'dmg',to:'all',m:1.4,add:{k:'stun',t:1.8,ice:1}}]},
  morchel:{name:'Mykor',title:'Sporenschamane',f:'wurzel',role:'heiler',r:1,skill:'Sporenregen',desc:'Heilt das ganze Team über 6 s um insgesamt 180 % Angriff.',eig:{n:'Gut Ding will Weile',d:'Auf Verletzten wachsen Pilze. Je länger sie reifen, höchstens 6 s, desto stärker heilen sie: bis zu 110 % Angriff.'},ops:[{op:'buff',to:'team',k:'hot',m:.3,t:6}]},
  dornwolf:{name:'Dornfang',title:'Rudelführer',f:'wurzel',role:'kaempfer',r:1,skill:'Reißzahn',desc:'3 Bisse mit je 95 % Schaden. Jeder vergiftet das Ziel.',eig:{n:'Das Rudel',d:'Nach jedem 3. Angriff des Teams springt er dazu und beißt dasselbe Ziel mit 90 % Schaden, höchstens alle 2 s.'},ops:[{op:'dmg',to:'first',n:3,m:.95,add:{k:'poison',t:6,m:.22}}]},
  eschka:{name:'Eschka',title:'Hirschläuferin',f:'wurzel',role:'schuetze',r:2,skill:'Blattsalve',desc:'240 % Schaden an der hinteren Reihe, senkt Verteidigung 6 s um 50 %.',eig:{n:'Kein Pfeil bleibt zurück',d:'Ihre Pfeile bleiben im Ziel stecken. Beim 5. zieht sie alle heraus: 250 % Schaden.'},ops:[{op:'dmg',to:'back',m:2.4,add:{k:'defdown',t:6,v:.5}}]},
  bromm:{name:'Bromm',title:'Bärenhüter',f:'wurzel',role:'tank',r:2,skill:'Bärenruf',desc:'100 % Schaden an der vorderen Reihe. Zieht 4 s alle Gegner auf sich und heilt sich um 22 % Leben.',eig:{n:'Sie antwortet',d:'Unter 50 % Leben kämpft der Geist der Bärin 8 s lang mit. Jeder Hieb macht 100 % Schaden und heilt Bromm um 4 % Leben. Einmal pro Kampf.'},ops:[{op:'dmg',to:'front',m:1},{op:'taunt',t:4},{op:'healhp',to:'self',hp:.22}]},
  altborke:{name:'Altborke',title:'Waldvater',f:'wurzel',role:'tank',r:3,skill:'Wurzelgriff',desc:'90 % Schaden an allen Gegnern, betäubt sie 1,2 s, zieht sie 4 s auf sich und heilt sich um 16 % Leben.',eig:{n:'Jeder Schlag gezählt',d:'Wer ihn schlägt, bekommt eine Kerbe, höchstens 10. Seine Ulti macht je Kerbe 30 % mehr Schaden an diesem Gegner.'},ops:[{op:'dmg',to:'all',m:.9,add:{k:'stun',t:1.2}},{op:'taunt',t:4},{op:'healhp',to:'self',hp:.16}]},
  klapper:{name:'Skarn',title:'Gefallener Ritter',f:'grab',role:'kaempfer',r:1,skill:'Klinge der Gruft',desc:'260 % Schaden, senkt Verteidigung 5 s um 30 %.',eig:{n:'Ein Grund',d:'Wählt zu Beginn den schwächsten Verbündeten. Solange der lebt, macht Skarn 40 % mehr Schaden. Fällt er, sind es 90 % bis zum Ende.'},ops:[{op:'dmg',to:'first',m:2.6,add:{k:'defdown',t:5,v:.3}}]},
  wispra:{name:'Wispra',title:'Laternenseele',f:'grab',role:'schuetze',r:1,skill:'Kaltes Licht',desc:'85 % Schaden an allen, senkt ihren Angriff 5 s um 15 %.',eig:{n:'Nach Hause',d:'Ein gefallener Verbündeter kämpft 12 s lang als blauer Geist mit halber Kraft weiter.'},ops:[{op:'dmg',to:'all',m:.85,add:{k:'atkdown',t:5,v:.15}}]},
  moros:{name:'Graf Moros',title:'Blutfürst',f:'grab',role:'kaempfer',r:2,skill:'Letzter Tanz',desc:'300 % Schaden und heilt sich um die Hälfte davon.',eig:{n:'Tanzpartner',d:'Jeder Treffer in Folge auf dasselbe Ziel macht 8 % mehr Schaden, höchstens 5 Mal. Beim Wechsel beginnt er von vorn.'},ops:[{op:'dmg',to:'first',m:3,drain:.5}]},
  isolde:{name:'Isolde',title:'Eiserne Witwe',f:'grab',role:'tank',r:2,skill:'Offener Sarg',desc:'80 % Schaden an allen Gegnern, senkt 5 s lang ihren Angriff um 25 %. Zieht 4 s alle Gegner auf sich.',eig:{n:'Es klopft',d:'Sperrt alle 7 s den stärksten Gegner 2 s in ihren Sarg. Bosse werden stattdessen 3 s verlangsamt.'},ops:[{op:'dmg',to:'all',m:.8,add:{k:'atkdown',t:5,v:.25}},{op:'taunt',t:4}]},
  nekra:{name:'Nekra',title:'Grabfürstin',f:'grab',role:'heiler',r:3,skill:'Ruf der Gruft',desc:'Belebt einen Gefallenen mit 45 % Leben. Ist keiner gefallen: 150 % Schaden an allen. Heilt das Team um 90 % Angriff.',eig:{n:'Dreitausend Freunde',d:'Fällt jemand, egal auf welcher Seite, halten Hände aus dem Boden einen Gegner 1,5 s fest, höchstens alle 6 s.'},ops:[{op:'revive',hp:.45,m:1.5},{op:'heal',to:'team',m:.9}]},
  lumi:{name:'Seriel',title:'Lichtweberin',f:'licht',role:'heiler',r:1,skill:'Himmlische Gnade',desc:'Heilt das Team um 95 % Angriff und lädt allen 12 Energie auf.',eig:{n:'Geteiltes Licht',d:'35 % jeder ihrer Heilungen springt auf den nächsten Verletzten über.'},ops:[{op:'heal',to:'team',m:.95},{op:'energy',v:12}]},
  lio:{name:'Lio',title:'Sternengucker',f:'licht',role:'schuetze',r:1,skill:'Wünsch dir was',desc:'4 Sternschnuppen auf zufällige Gegner, je 130 % Schaden mit 15 % mehr Krit-Chance.',eig:{n:'Der fehlende Stern',d:'Jeder kritische Treffer lässt einen Stern leuchten, je 7 % mehr Krit-Chance. Beim 7. stürzt der fehlende Stern auf den stärksten Gegner: 600 % Schaden.'},ops:[{op:'dmg',to:'rand',n:4,m:1.3,crit:.15}]},
  orin:{name:'Orin',title:'Mondwächter',f:'licht',role:'tank',r:2,skill:'Mondphase',desc:'Schildet das Team um 14 % Leben und zieht 3 s Gegner auf sich.',eig:{n:'Vierzigtausend Nächte',d:'Kann nicht betäubt werden. Weckt alle 8 s einen betäubten Verbündeten. Ist keiner betäubt, schützt er den Schwächsten (10 % von Orins Leben).'},ops:[{op:'shield',to:'team',hp:.14},{op:'taunt',t:3}]},
  astra:{name:'Astra',title:'Kometenklinge',f:'licht',role:'kaempfer',r:2,skill:'Sternensturz',desc:'5 Hiebe auf zufällige Gegner, je 100 % Schaden mit +30 % Krit-Chance.',eig:{n:'Der Ruf',d:'Alle 7 s zieht ein Komet vorbei. Ihre nächsten 3 Angriffe sind sicher kritisch und machen 170 % Schaden.'},ops:[{op:'dmg',to:'rand',n:5,m:1,crit:.3}]},
  solarius:{name:'Solarius',title:'Himmelsdrache',f:'licht',role:'schuetze',r:3,skill:'Sonnenatem',desc:'190 % Schaden an allen. Das Team erhält 6 s lang 25 % mehr Angriff.',eig:{n:'Gesammelte Morgen',d:'Alle 6 s geht eine kleine Sonne auf: je 6 % mehr Angriff für das Team, höchstens 8.'},ops:[{op:'buff',to:'team',k:'atkup',v:.25,t:6},{op:'dmg',to:'all',m:1.9}]},
  // Neue 5-Sterne: stehen reihum im Fokus-Banner (ROTATION)
  sereth:{name:'Sereth',title:'Phönixtänzerin',f:'glut',role:'heiler',r:3,skill:'Tanz der Wiedergeburt',desc:'Belebt einen Gefallenen mit 40 % Leben. Ist keiner gefallen: 70 % Schaden an allen. Heilt das Team um 30 % Angriff und gibt 5 s lang 20 % mehr Tempo.',eig:{n:'Morgenrot',d:'Fällt sie, steht sie einmal pro Kampf nach 2 s mit 50 % Leben wieder auf und verbrennt alle Gegner.'},ops:[{op:'revive',hp:.4,m:.7},{op:'heal',to:'team',m:.3},{op:'buff',to:'team',k:'haste',v:.2,t:5}]},
  kaldrun:{name:'Kaldrun',title:'Vulkanritter',f:'glut',role:'tank',r:3,skill:'Erdbrand',desc:'120 % Schaden an der vorderen Reihe mit starkem Brand. Zieht 5 s alle Gegner auf sich und erhält einen Schild (30 % Leben).',eig:{n:'Die Brücke hält',d:'Fängt alle 3 s einen Einzelangriff auf die hintere Reihe ab. Ihn selbst treffen nur 15 % davon, und er bekommt einen Schild (6 % Leben).'},ops:[{op:'dmg',to:'front',m:1.2,add:{k:'burn',t:5,m:.45}},{op:'taunt',t:5},{op:'shield',to:'self',hp:.3}]},
  thalyra:{name:'Thalyra',title:'Sturmkapitänin',f:'flut',role:'kaempfer',r:3,skill:'Klinge der Gezeiten',desc:'6 Hiebe auf zufällige Gegner, je 95 % Schaden. Jeder verlangsamt 4 s.',eig:{n:'Zwölf Hängematten',d:'Jeder 12. Treffer ruft ihre Geistermannschaft: 12 kleine Hiebe mit je 40 % Schaden.'},ops:[{op:'dmg',to:'rand',n:6,m:.95,crit:.15,add:{k:'slow',t:4,v:.35}}]},
  nautharion:{name:'Nautharion',title:'Gletscherwächter',f:'flut',role:'tank',r:3,skill:'Ewiges Eis',desc:'90 % Schaden an der vorderen Reihe, friert sie 2 s ein. Das Team erhält einen Schild (14 % Leben) und 6 s lang 30 % mehr Verteidigung.',eig:{n:'Dreihundert Winter',d:'Bekommt alle 3 s eine Eisschicht, je 5 % weniger Schaden, höchstens 6. Die Ulti sprengt sie: je Schicht 30 % Schaden an der vorderen Reihe.'},ops:[{op:'dmg',to:'front',m:.9,add:{k:'stun',t:2,ice:1}},{op:'shield',to:'team',hp:.14},{op:'buff',to:'team',k:'defup',v:.3,t:6}]},
  fenyra:{name:'Fenyra',title:'Dschungelkönigin',f:'wurzel',role:'kaempfer',r:3,skill:'Pantherjagd',desc:'Drei Sprünge auf den schwächsten Gegner, je 160 % Schaden mit 25 % mehr Krit-Chance. Jeder vergiftet.',eig:{n:'Der Bruder',d:'Besiegt sie einen Gegner, springt ihr Panther den nächsten an: 350 % Schaden. Sie ist dabei 2 s nicht angreifbar.'},ops:[{op:'dmg',to:'weak',m:1.6,crit:.25,add:{k:'poison',t:6,m:.3}},{op:'dmg',to:'weak',m:1.6,crit:.25,add:{k:'poison',t:6,m:.3}},{op:'dmg',to:'weak',m:1.6,crit:.25,add:{k:'poison',t:6,m:.3}}]},
  oryndel:{name:'Oryndel',title:'Hüter des Urwalds',f:'wurzel',role:'heiler',r:3,skill:'Blüte des Lebens',desc:'Heilt das Team sofort um 125 % Angriff und über 6 s um weitere 210 %. Gibt 6 s lang 25 % mehr Verteidigung.',eig:{n:'Dritte Blüte',d:'Seine Heilungen lassen Blüten wachsen, höchstens eine je Sekunde. Die 3. löst alle schlechten Effekte und heilt 3,5 % Leben.'},ops:[{op:'heal',to:'team',m:1.25},{op:'buff',to:'team',k:'hot',m:.35,t:6},{op:'buff',to:'team',k:'defup',v:.25,t:6}]},
  morwenna:{name:'Morwenna',title:'Albtraumweberin',f:'grab',role:'schuetze',r:3,skill:'Fäden der Nacht',desc:'150 % Schaden an allen Gegnern, senkt 6 s lang ihren Angriff um 15 % und ihre Verteidigung um 25 %.',eig:{n:'Verwoben',d:'Verbindet zwei Gegner mit einem Faden. 12 % des Schadens an einem trifft auch den anderen.'},ops:[{op:'dmg',to:'all',m:1,add:{k:'atkdown',t:6,v:.15}},{op:'dmg',to:'all',m:.5,add:{k:'defdown',t:6,v:.25}}]},
  vargoth:{name:'Vargoth',title:'Knochenkönig',f:'grab',role:'tank',r:3,skill:'Thron aus Knochen',desc:'190 % Schaden an allen Gegnern und heilt sich um die Hälfte davon. Zieht 5 s alle Gegner auf sich.',eig:{n:'Sieben Knochen',d:'Jeder Gefallene, egal auf welcher Seite, macht ihn um 13 % härter und etwas größer und heilt ihn um 6 % Leben, höchstens 7 Mal.'},ops:[{op:'taunt',t:5},{op:'dmg',to:'all',m:1.9,drain:.5}]},
  celestine:{name:'Celestine',title:'Morgenpriesterin',f:'licht',role:'heiler',r:3,skill:'Goldener Morgen',desc:'Heilt das Team um 160 % Angriff, schildet es (9 % Leben) und lädt allen 15 Energie auf.',eig:{n:'Der siebte Schlag',d:'Läutet alle 5 s und heilt das Team um 40 % Angriff. Jeder 7. Schlag heilt es um 40 % Leben.'},ops:[{op:'heal',to:'team',m:1.6},{op:'shield',to:'team',hp:.09},{op:'energy',v:15}]},
  raikan:{name:'Raikan',title:'Donnerklinge',f:'licht',role:'kaempfer',r:3,skill:'Himmelsschnitt',desc:'260 % Schaden am schwächsten Gegner, danach 110 % an allen. Betäubt 1 s.',eig:{n:'Erst der Schnitt, dann der Donner',d:'Jeder Treffer schlägt 1,5 s später als Donner nochmal ein: 30 % des Schadens.'},ops:[{op:'dmg',to:'weak',m:2.6,crit:.2},{op:'dmg',to:'all',m:1.1,add:{k:'stun',t:1}}]},
  // Secrets: r 4, nur aus der Beschwörung und im Index von Anfang an als Schatten mit ihrer Chance zu sehen. ewig = Titel nach der fünften Fusion
  nyxaria:{name:'Nyxaria',title:'Mondverschlingerin',ewig:'Ewige Finsternis',f:'grab',role:'kaempfer',r:4,skill:'Mondfinsternis',desc:'200 % Schaden an allen Gegnern, heilt sich um ein Viertel davon und senkt ihren Angriff 5 s um 20 %. Danach 260 % am schwächsten Gegner.',eig:{n:'Bissen für Bissen',d:'Jede Ulti beißt ein Stück vom Mond ab. Nach 3 Bissen ist es dunkel: Gegner können sich nicht mehr heilen, und sie macht 45 % mehr Schaden.'},ops:[{op:'dmg',to:'all',m:2,drain:.25,add:{k:'atkdown',t:5,v:.2}},{op:'dmg',to:'weak',m:2.6}]},
  elyrion:{name:'Elyrion',title:'Bote des Morgens',ewig:'Ewige Dämmerung',f:'licht',role:'kaempfer',r:4,skill:'Weltenanbruch',desc:'220 % Schaden an allen Gegnern, senkt ihre Verteidigung 6 s um 35 %. Das Team erhält einen Schild (14 % Leben) und 6 s lang 25 % mehr Angriff.',eig:{n:'Es wird wieder hell',d:'Fällt der letzte Held des Teams, stehen einmal pro Kampf alle mit 25 % Leben wieder auf.'},ops:[{op:'dmg',to:'all',m:2.2,add:{k:'defdown',t:6,v:.35}},{op:'shield',to:'team',hp:.14},{op:'buff',to:'team',k:'atkup',v:.25,t:6}]},
};
const RMULT={'-1':.72,0:.85,1:1,2:1.16,3:1.36,4:1.62};
const BASE={hp:880,atk:74,def:44,spd:100,crit:.08,cd:1.5};

/* Fusion: fünf Stufen (h.aw). Futter = Held derselben Fraktion, nie ein Secret. */
const FUSION=[
  {n:'Erwacht',d:'Die Augen leuchten.'},
  {n:'Gestärkt',d:'Stärkere Fraktionsgabe.',s:'Stärkere Joker-Wirkung und Fraktionsgabe.'},
  {n:'Entfesselt',d:'Die Ulti wird 25 % stärker und wirkt länger.'},
  {n:'Erhaben',d:'Startet mit halber Energie.'},
  {n:'Ewig',d:'Neues Aussehen und endgültige Ulti: 60 % stärker, danach sofort 30 Energie.'}];
const FKOST={normal:[[['doppelt',1]],[['futter',2]],[['doppelt',1]],[['futter',4]],[['doppelt',2],['futter2',1]]],
  secret:[[['fuenf',5]],[['fuenf',10]],[['secret',1]],[['secret',1],['fuenf',10]],[['doppelt',1]]]};
const GABE={glut:[.2,.35],flut:[.12,.2],wurzel:[.008,.014],grab:[.1,.18],licht:[.2,.35]}; // Fraktionsgabe normal und ab Fusion 2
const GTEXT={glut:v=>`Angriffe entzünden Gegner mit ${v*100|0} % Chance.`,flut:v=>`Startet jeden Kampf mit einem Schild (${Math.round(v*100)} % Leben).`,wurzel:v=>`Heilt sich jede Sekunde um ${(v*100).toLocaleString('de-DE')} % Leben.`,grab:v=>`Heilt sich um ${Math.round(v*100)} % des verursachten Schadens.`,licht:v=>`Lädt Ultis ${Math.round(v*100)} % schneller auf.`};

/* Talentbäume je Rolle: 3 Zweige mit 4 Stufen, die letzte Stufe verändert das Spiel. */
const T=(n,d,s,k)=>({n,d,s,k});
const TREE={
  tank:[
    {name:'Bollwerk',nodes:[T('Dicke Haut','+12 % Leben',{hp:.12}),T('Eisenherz','+18 % Verteidigung',{def:.18}),T('Zäh','6 % weniger Schaden',{dr:.06}),T('Unerschütterlich','Beginnt mit 25 % Lebensschild und spottet sofort.',{},'opener')]},
    {name:'Dornen',nodes:[T('Stacheln','Wirft 10 % Schaden zurück',{thorns:.1}),T('Wucht','+15 % Angriff',{atk:.15}),T('Mehr Stacheln','Wirft weitere 15 % zurück',{thorns:.15}),T('Vergeltung','Jeder 5. erlittene Treffer betäubt den Angreifer 1 s.',{},'retaliate')]},
    {name:'Beschützer',nodes:[T('Wachsam','+10 % Tempo',{spd:.1}),T('Reserve','+20 Start-Energie',{en0:20}),T('Schildkunst','Schilde +25 %',{shieldp:.25}),T('Leibwache','Fängt 20 % des Schadens an Verbündeten ab.',{},'guard')]}],
  kaempfer:[
    {name:'Berserker',nodes:[T('Schärfe','+12 % Angriff',{atk:.12}),T('Eifer','+10 % Tempo',{spd:.1}),T('Brutal','+30 % Krit-Schaden',{cd:.3}),T('Blutrausch','Unter 50 % Leben: +40 % Schaden.',{},'rage')]},
    {name:'Vampir',nodes:[T('Biss','+6 % Lebensraub',{ls:.06}),T('Vital','+12 % Leben',{hp:.12}),T('Tiefer Biss','+8 % Lebensraub',{ls:.08}),T('Unsterblich','Überlebt einmal pro Kampf einen tödlichen Treffer mit 30 % Leben.',{},'undying')]},
    {name:'Henker',nodes:[T('Auge','+8 % Krit-Chance',{crit:.08}),T('Fokus','+20 Start-Energie',{en0:20}),T('Präzise','+8 % Krit-Chance',{crit:.08}),T('Hinrichtung','+60 % Schaden an Gegnern unter 35 % Leben.',{},'execute')]}],
  schuetze:[
    {name:'Elementar',nodes:[T('Macht','+12 % Angriff',{atk:.12}),T('Nachglühen','Brand und Gift +40 %',{dot:.4}),T('Mehr Macht','+12 % Angriff',{atk:.12}),T('Kettenreaktion','Basisangriffe springen mit 50 % Schaden auf einen zweiten Gegner über.',{},'chain')]},
    {name:'Scharfschütze',nodes:[T('Zielen','+8 % Krit-Chance',{crit:.08}),T('Kopfschuss','+30 % Krit-Schaden',{cd:.3}),T('Ruhige Hand','+8 % Krit-Chance',{crit:.08}),T('Volltreffer','Krits geben 12 extra Energie.',{},'critenergy')]},
    {name:'Zeitweber',nodes:[T('Flink','+10 % Tempo',{spd:.1}),T('Vorbereitet','+25 Start-Energie',{en0:25}),T('Strom','+12 % Energie',{enp:.12}),T('Echo','Ulti wirkt mit 30 % Chance ein zweites Mal.',{},'echo')]}],
  heiler:[
    {name:'Segen',nodes:[T('Warme Hände','Heilung +15 %',{healp:.15}),T('Kraft','+12 % Angriff',{atk:.12}),T('Gnade','Heilung +15 %',{healp:.15}),T('Überfluss','Überheilung wird zum Schild.',{},'overheal')]},
    {name:'Zuflucht',nodes:[T('Robust','+15 % Leben',{hp:.15}),T('Schutz','+15 % Verteidigung',{def:.15}),T('Schildkunst','Schilde +25 %',{shieldp:.25}),T('Letztes Licht','Fällt der Heiler, wird das Team um 40 % Leben geheilt.',{},'lastlight')]},
    {name:'Antrieb',nodes:[T('Flink','+10 % Tempo',{spd:.1}),T('Vorbereitet','+25 Start-Energie',{en0:25}),T('Strom','+12 % Energie',{enp:.12}),T('Ansporn','Die Ulti gibt dem Team 5 s lang +20 % Tempo.',{},'haste')]}],
};
/* Ausrüstung */
const SLOT={waffe:{name:'Waffe',main:'atk'},helm:{name:'Helm',main:'hp'},ruestung:{name:'Rüstung',main:'def'},ring:{name:'Ring',main:null}};
/* Banner, Rollen, Türme, Aufgaben, Kalender */
const ROLLEN={basis:{name:'Wandererrolle',preis:20},alle:{name:'Legendenrolle',preis:150},glut:{name:'Feuerrolle',preis:120},flut:{name:'Wasserrolle',preis:120},wurzel:{name:'Naturrolle',preis:120},grab:{name:'Schattenrolle',preis:120},licht:{name:'Lichtrolle',preis:120}};
const WUNSCH_MAX=3;
const TURM={alle:{name:'Turm der Ewigkeit',scene:10},glut:{name:'Turm der Flammen',scene:4},flut:{name:'Turm der Tiefe',scene:1},wurzel:{name:'Turm der Wurzeln',scene:2},grab:{name:'Turm der Toten',scene:6},licht:{name:'Turm der Sterne',scene:8},pruef:{name:'Turm der Prüfung',scene:13}};
const TURMVOLK={glut:[['schleim','glutmaus','fuchs','laterne'],['magmakoloss','onifuerst']],flut:[['hauer','qualle','yeti','eiswolf'],['leviathan','frostkoloss']],wurzel:[['eber','goblin','kaefer','schnapper'],['orkherr','faulmutter']],grab:[['mumie','schaedel','spinne','kgolem'],['totenrichter','kristalldrache']],licht:[['skorpi','lichtauge','rahmen','kfalter'],['skorpionkoenig','sternfall']]};
/* Freischaltungen (29.12.2026): st = Stufe, die geschafft sein muss, n = Name, d = ein Satz, was es ist, bild = eigenes Zeichen, r = kleines Geschenk zum Ausprobieren. Wohin „Ansehen“ führt, steht in A.zeig (ui.js).
   Hier steht nur, was es im Spiel schon gibt */
const FREIAB={
  kalender:{st:3,n:'Login-Kalender',d:'Jeden Tag liegt ein Geschenk für dich bereit. Verpasste Tage verfallen nicht.',bild:'kalender',r:{brolle:1}},
  schmiede:{st:5,n:'Schmiede',d:'Gegner lassen jetzt Ausrüstung fallen. In der Schmiede machst du sie stärker.',bild:'amboss',r:{teil:1}},
  tempo:{st:8,n:'Tempo 2×',d:'Mit dem runden Knopf im Kampf läuft alles doppelt so schnell.',bild:'tempo',r:{goldH:1}},
  talente:{st:10,n:'Talente',d:'Alle 5 Level bekommt ein Held einen Talentpunkt für eigene Stärken.',bild:'talent',r:{essH:1}},
  mine:{st:10,n:'Kristallriff',d:'Der erste Dungeon: Kristalle beim ersten Sieg, danach viel Gold.',bild:'riff',r:{schluessel:1}},
  fusion:{st:12,n:'Helden-Fusion',d:'Aus mehreren Helden wird ein stärkerer. Er bekommt neue Kräfte und ein höheres Höchstlevel.',bild:'fusion',r:{brolle:1}},
  tag:{st:15,n:'Tagesaufgaben',d:'Jeden Tag kleine Aufgaben. Jede gibt Punkte, die Punkte öffnen fünf Truhen.',bild:'aufgabe',r:{brolle:1}},
  gruft:{st:15,n:'Essenzgruft',d:'Ein Dungeon voller Essenz. Hier findest du auch Seelenperlen für den Aufstieg.',bild:'gruft',r:{schluessel:1}},
  turm:{st:20,n:'Turm der Ewigkeit',d:'Etage für Etage nach oben. Jede gibt Seelenperlen, alle 10 Etagen warten Legendenrollen.',bild:'turm',r:{essH:1}},
  aufstieg:{st:20,n:'Aufstieg',d:'Ab Level 30 brauchen Helden Seelenperlen, um weiter zu wachsen.',bild:'perle',r:{perlen:10}},
  schmiede_d:{st:25,n:'Kolossschmiede',d:'Dieser Dungeon gibt bei jedem Sieg sicher ein Ausrüstungsteil.',bild:'koloss',r:{schluessel:1}},
  jagd:{st:30,n:'Boss-Jagd',d:'Dein Team kämpft ohne Schlüssel immer wieder gegen einen besiegten Dungeon-Boss, auch wenn du weg bist.',bild:'jagd',r:{goldH:1}},
  wunsch:{st:30,n:'Wunschliste',d:'Wähle Helden aus, die du besonders gern hättest. Sie kommen dann viel öfter.',bild:'wunsch',r:{rolle:1}},
  woche:{st:35,n:'Wochenaufgaben',d:'Größere Ziele für die ganze Woche. Sie geben Legendenrollen.',bild:'woche',r:{brolle:1}},
  titan:{st:40,n:'Splittertitan',d:'Er fällt nie. Mach so viel Schaden wie möglich, jeder neue Rang gibt Kristalle.',bild:'titan',r:{schluessel:1}},
  tore:{st:45,n:'Fraktionstore',d:'Fünf Tore im Portal. Aus jedem kommen nur Helden einer Fraktion.',bild:'tore',r:{fraktion:1}},
  ftuerme:{st:50,n:'Fraktionstürme',d:'Fünf Türme, in jeden darf nur eine Fraktion. Dort gibt es Splitter für 5-Sterne-Helden.',bild:'ftuerme',r:{fraktion:1}},
  event:{st:60,n:'Wochen-Event',d:'Jede Woche ein anderes Ziel, von Montag bis Sonntag. Du findest es bei den Aufgaben.',bild:'event',r:{rolle:1}},
  labyrinth:{st:70,n:'Labyrinth der Schatten',d:'Zwölf Räume, zwei Läufe in der Woche. Nach jedem Kampf wählst du ein Relikt für diesen Lauf.',bild:'labyrinth',r:{essH:1}},
  pruefung:{st:80,n:'Turm der Prüfung',d:'100 Etagen, jeden Monat neu. Jeder zehnte Boss hat eine eigene Regel.',bild:'pruefung',r:{essH:1}},
  herz:{st:100,n:'Herz von Evermyth',d:'Deine zehn Siegel öffnen das Tor. Dahinter wartet der Endboss mit drei Phasen.',bild:'herz',r:{rolle:1}},
};
/* Zyklen: Ab Stufe 101 kommen die zehn Welten in dunklen Farben wieder. Name je Zyklus und Farbton: m = Farbe, die über die Welt gelegt wird, s = Licht in den Schatten */
const ZYKLUS=['','Finsternis','Blutmond','Ewiger Winter','Asche','Leere'];
const ZTON=[null,{m:'#6f63b4',s:'#120826'},{m:'#b04a50',s:'#1c0408'},{m:'#5a94c0',s:'#04101e'},{m:'#94785c',s:'#140c06'},{m:'#5c5c74',s:'#08080e'}];
/* Fähigkeiten der Bosse ab Zyklus II, im Turm der Prüfung und beim Endboss. alle = Sekunden zwischen zwei Einsätzen, warn = Sekunden Vorwarnung. Was sie tun, steht in KRAFTF (engine.js) */
const KRAFT={
  wut:{n:'Kriegsrausch',d:'Unter der Hälfte seines Lebens greift er schneller an.',alle:6},
  flut:{n:'Sturmflut',d:'Eine Welle trifft alle Helden und macht sie langsam.',alle:11,warn:1.2},
  sporen:{n:'Giftsporen',d:'Vergiftet alle Helden.',alle:9},
  stich:{n:'Lähmstich',d:'Betäubt den stärksten Angreifer kurz.',alle:10},
  beben:{n:'Erdbeben',d:'Trifft alle Helden, kündigt sich aber an.',alle:10,warn:1.2},
  panzer:{n:'Eispanzer',d:'Umgibt sich immer wieder mit einem Schild.',alle:9},
  ruf:{n:'Totenruf',d:'Ruft Helfer in den Kampf.',alle:16},
  fluch:{n:'Fluch',d:'Senkt den Angriff aller Helden.',alle:11},
  raub:{n:'Sternenhunger',d:'Raubt allen Helden Energie.',alle:9},
  dornen:{n:'Spiegelkristall',d:'Wirft einen Teil des Schadens zurück.'},
  heil:{n:'Dunkle Heilung',d:'Heilt sich immer wieder stark.',alle:9},
  schrei:{n:'Donnerschrei',d:'Betäubt immer wieder zwei Helden.',alle:7},
  herzschlag:{n:'Herzschlag',d:'Ein gewaltiger Schlag auf alle Helden, kündigt sich an.',alle:5.5,warn:1.5},
};
const KBOSS=['wut','flut','sporen','stich','beben','panzer','ruf','fluch','raub','dornen']; // die neue Fähigkeit je Welt in Zyklus II
/* Siegel der zehn Welt-Bosse, in der Reihenfolge der Welten */
const SIEGEL=['Siegel der Hauer','Siegel der Flut','Siegel der Sporen','Siegel des Stachels','Siegel der Glut','Siegel des Frosts','Siegel des Gerichts','Siegel der Masken','Siegel des Falls','Siegel der Kristalle'];
// k = Zähler in S.n, z = Ziel, ab = braucht diese Freischaltung, g und u = wohin der Knopf führt
const TAGWERK=[{t:'Gewinne 10 Kämpfe',k:'win',z:10,g:'kampf'},{t:'Öffne die Idle-Truhe',k:'truhe',z:1,g:'kampf'},{t:'Beschwöre 1 Held',k:'pull',z:1,g:'portal'},{t:'Gewinne 2 Dungeons',k:'dungeon',z:2,g:'dungeon',ab:'mine'},{t:'Level 3-mal auf',k:'lvl',z:3,g:'helden'},{t:'Kämpfe 1-mal im Turm',k:'turmk',z:1,g:'dungeon',u:'turm',ab:'turm'},{t:'Greife den Splittertitan an',k:'titan',z:1,g:'dungeon',u:'titan',ab:'titan'}];
const TAGLOHN={20:{goldH:1},40:{essH:1},60:{brolle:2},80:{schluessel:1},100:{kristall:100}};
const WOCHENWERK=[{t:'Gewinne 100 Kämpfe',k:'win',z:100,g:'kampf',r:{brolle:3}},{t:'Beschwöre 15 Helden',k:'pull',z:15,g:'portal',r:{kristall:100}},{t:'Gewinne 15 Dungeons',k:'dungeon',z:15,g:'dungeon',r:{rolle:1}},{t:'Erreiche an 5 Tagen 100 Punkte',k:'tage',z:5,g:'kampf',r:{rolle:1}}];
/* Wochen-Event ab Stufe 60, Montag bis Sonntag, fester Wechsel in dieser Reihenfolge. k = Zähler in S.n, z = Ziele, r = Belohnung je Ziel, bild = Reihe in bild/events.webp */
const EVL=[{kristall:40},{rolle:1},{kristall:60},{rolle:1,waehl:[{k:'splitter',n:6}],kokon:1}];
const EVENTS=[
  {k:'lruf',n:'Woche der Beschwörung',d:'Beschwöre Helden mit Legendenrollen.',w:'Legendenrufe',g:'portal',z:[10,25,50,80],r:[{rolle:2},{rolle:2,waehl:[{k:'splitter',n:5}]},{rolle:2,waehl:[{k:'splitter',n:5}]},{rolle:2,waehl:[{k:'splitter',n:10}],kokon:1}]},
  {k:'fus',n:'Woche der Fusion',d:'Fusioniere Helden oder Ausrüstung.',w:'Fusionen',g:'helden',z:[3,8,15,25],r:EVL},
  {k:'turm',n:'Woche der Türme',d:'Erklimme Etagen in einem der Türme.',w:'Etagen',g:'turm',z:[5,15,30,50],r:EVL},
  {k:'titan',n:'Woche des Titanen',d:'Fordere den Splittertitan heraus.',w:'Kämpfe',g:'titan',z:[3,7,12,18],r:EVL}];
// Turm der Prüfung: die Regel jeder zehnten Etage (KRAFT). Im schweren Modus kommt die nächste dazu
const PRUEFREGEL=['wut','dornen','schrei','panzer','sporen','heil','ruf','raub','beben','herzschlag'];
/* Relikte im Labyrinth der Schatten: gelten nur für einen Lauf. r 2 = seltener, nach starken Kämpfen sicher. m = mal (+15 % und so weiter), p = dazu, k = Eigenschaft aus dem Kampf,
   g = Wirkung auf die Gegner, pow = Stärke der Ultis. Bilder r0 bis r23 in bild/symbole.png */
const RELIKT={
  r0:{n:'Aschendolch',r:1,d:'Alle Helden machen 15 % mehr Schaden.',m:{atk:.15}},
  r1:{n:'Runenschild',r:1,d:'Jeder Held beginnt jeden Kampf mit einem Schild von 15 % seines Lebens.',p:{s0:.15}},
  r2:{n:'Flasche des Blutfürsten',r:2,d:'Angriffe heilen den Helden um 8 % des Schadens.',p:{ls:.08}},
  r3:{n:'Geflügeltes Stundenglas',r:1,d:'Alle Helden greifen 15 % schneller an.',m:{spd:.15}},
  r4:{n:'Totenkerze',r:1,d:'40 % mehr Schaden gegen Gegner unter 35 % Leben.',p:{ex:.4}},
  r5:{n:'Dornenpanzer',r:1,d:'Angreifer bekommen 20 % ihres Schadens zurück.',p:{thorns:.2}},
  r6:{n:'Kriegshorn',r:2,d:'Jede Ulti macht das ganze Team 5 Sekunden lang 20 % schneller.',k:['haste']},
  r7:{n:'Maske der Klage',r:1,d:'Alle Gegner haben 12 % weniger Angriff.',g:{atk:-.12}},
  r8:{n:'Schlangengift',r:1,d:'Jeder vierte Treffer vergiftet den Gegner.',p:{gi:.25}},
  r9:{n:'Totem der Eule',r:1,d:'12 % mehr Chance auf kritische Treffer.',p:{crit:.12}},
  r10:{n:'Kranz der Wildnis',r:1,d:'Nach jedem gewonnenen Kampf heilen alle stehenden Helden 10 % ihres Lebens.',nach:.1},
  r11:{n:'Feder des Chronisten',r:1,d:'Alle Helden sammeln 25 % schneller Energie.',p:{enp:.25}},
  r12:{n:'Herz aus Frost',r:1,d:'Jeder vierte Treffer verlangsamt den Gegner.',p:{fr:.25}},
  r13:{n:'Seelenkette',r:2,d:'Jeder Angriff springt mit halbem Schaden auf einen zweiten Gegner.',k:['chain']},
  r14:{n:'Buch des Sehers',r:2,d:'Alle Ultis wirken 25 % stärker.',pow:1.25},
  r15:{n:'Sternenlaterne',r:1,d:'Jeder Held beginnt jeden Kampf mit 40 Energie mehr.',p:{en0:40}},
  r16:{n:'Knochentrommel',r:2,d:'Wer weniger als halbes Leben hat, macht 40 % mehr Schaden.',k:['rage']},
  r17:{n:'Drachenschuppe',r:2,d:'Alle Helden bekommen 10 % weniger Schaden.',p:{dr:.1}},
  r18:{n:'Blitzklinge',r:1,d:'Kritische Treffer machen 40 % mehr Schaden.',p:{cd:.4}},
  r19:{n:'Silberschale',r:1,d:'Jede Heilung ist 35 % stärker.',p:{healp:.35}},
  r20:{n:'Goldener Skarabäus',r:2,d:'Fällt dein ganzes Team, steht es einmal mit 40 % Leben wieder auf.'},
  r21:{n:'Beutel des Hehlers',r:1,d:'Händler schenken dir Tränke und Relikte. Am Ende gibt es 3 Wächterkerne dazu.'},
  r22:{n:'Verfluchter Würfel',r:2,d:'35 % mehr Schaden, aber 15 % weniger Leben.',m:{atk:.35,hp:-.15}},
  r23:{n:'Mondzepter',r:1,d:'Alle Helden haben 18 % mehr Leben.',m:{hp:.18}},
};
const WOCHENLOHN={rolle:2,kristall:100,kokon:1};
/* Wächter. Ein neuer Wächter braucht nur eine Zeile hier und zwei Figuren aus werkzeuge/figur27.py (w_<Kennung> und w_<Kennung>_z).
   r = Seltenheit (RAR), a = Aura auf Level 1, k = Name der Fähigkeit, ops = was sie tut: schild und heil in Anteilen des Lebens, energie in Punkten, gift und dmg in Anteilen des Angriffs, rein = Reinigung, c = Farbe, f = Aussehen der Effekte (kein Fraktionsvorteil) */
const WAECHTER={
  steinwolf:{name:'Steinwolf',r:1,c:'#5fd8d0',f:'flut',a:{hp:.05,atk:.02,def:.08},k:'Kreis aus Stein',ops:[{op:'schild',v:.15}],t:'Er lag zerbrochen in der Halle, bis jemand seine Stücke wieder zusammentrug.'},
  moorkroete:{name:'Moorkröte',r:1,c:'#a4e83c',f:'wurzel',a:{hp:.08,atk:.04,def:.02},k:'Sumpfatem',ops:[{op:'gift',v:.45,t:6}],t:'Wo sie sitzt, wächst hundert Jahre lang nichts mehr. Außer Pilzen.'},
  laternenhirsch:{name:'Laternenhirsch',r:1,c:'#ffd45c',f:'licht',a:{hp:.03,atk:.06,def:.05},k:'Licht im Geweih',ops:[{op:'energie',v:20}],t:'Verirrte folgen seinen Lichtern. Die meisten kommen nach Hause.'},
  mondfalter:{name:'Mondfalter',r:2,c:'#a8c8ff',f:'flut',a:{hp:.1,atk:.04,def:.06},k:'Silberstaub',ops:[{op:'heil',v:.18},{op:'rein'}],t:'Er schläft bei Tag. Wer nachts seinen Staub atmet, vergisst jeden Schmerz.'},
  aschenrabe:{name:'Aschenrabe',r:2,c:'#ff8a3a',f:'glut',a:{hp:.03,atk:.11,def:.05},k:'Glutregen',ops:[{op:'dmg',v:2.6}],t:'Er trägt Bruchstücke zur Halle zurück. Niemand weiß, wer ihn schickt.'},
  sternenwal:{name:'Sternenwal',r:3,c:'#c8b8ff',f:'grab',a:{hp:.1,atk:.1,def:.08},k:'Fall der Sterne',ops:[{op:'dmg',v:2.4},{op:'schild',v:.14}],t:'Er zog durch den Himmel, bevor es Welten gab. Sein Lied hält die Sterne fest.'}};
const KALENDER=Array.from({length:28},(_,i)=>({...[{goldH:2},{kristall:50},{brolle:3},{schluessel:2},{kristall:50},{brolle:3},{rolle:2,kristall:100}][i%7],...(i===27?{waehl:[{k:'splitter',n:20}]}:{})})); // vier Wochen, danach von vorn
const SETS={
  raserei:{name:'Raserei',n:2,d:'+15 % Tempo',s:{spd:.15}},
  bollwerk:{name:'Bollwerk',n:2,d:'+20 % Leben',s:{hp:.2}},
  falke:{name:'Falkenauge',n:2,d:'+12 % Krit-Chance',s:{crit:.12}},
  zorn:{name:'Zorn',n:2,d:'+15 % Angriff',s:{atk:.15}},
  blut:{name:'Blutdurst',n:4,d:'+18 % Lebensraub, +15 % Angriff',s:{ls:.18,atk:.15}},
  sturm:{name:'Sturmkern',n:4,d:'+25 % Energie, +30 Start-Energie',s:{enp:.25,en0:30}},
  dornen:{name:'Dornenkleid',n:2,d:'15 % Dornen, +10 % Verteidigung',s:{thorns:.15,def:.1}},
  sonne:{name:'Sonnensegen',n:2,d:'+20 % Heilung und Schilde',s:{healp:.2,shieldp:.2}},
  runen:{name:'Runenwächter',n:2,d:'8 % weniger Schaden, Schild zum Start',s:{dr:.08,s0:.08}},
  eis:{name:'Ewiges Eis',n:4,d:'Treffer verlangsamen (+20 % Chance), +20 % Leben',s:{fr:.2,hp:.2}},
  nacht:{name:'Nachtklinge',n:4,d:'+45 % Krit-Schaden, +25 % Schaden an Geschwächten',s:{cd:.45,ex:.25}},
  // Boss-Sets (b:1) fallen nur bei ihrem Boss
  magma:{name:'Herz des Kolosses',b:1,n:4,d:'+30 % Angriff, Brand +50 %',s:{atk:.3,dot:.5}},
  richter:{name:'Letztes Urteil',b:1,n:4,d:'+20 % Lebensraub, +15 % Krit-Chance',s:{ls:.2,crit:.15}},
  tiefe:{name:'Zorn der Tiefe',b:1,n:4,d:'+25 % Leben, Heilung und Schilde +25 %',s:{hp:.25,healp:.25,shieldp:.25}},
  titan:{name:'Titanensplitter',b:1,n:4,d:'+20 % Angriff und Leben, 8 % weniger Schaden',s:{atk:.2,hp:.2,dr:.08}},
};
// Grundbonus: jedes Teil eines Sets bringt ihn schon allein mit
for(const[k,g]of Object.entries({raserei:['spd',.03],bollwerk:['hp',.04],falke:['crit',.025],zorn:['atk',.03],blut:['ls',.02],sturm:['enp',.04],dornen:['thorns',.03],sonne:['healp',.05],runen:['dr',.012],eis:['fr',.03],nacht:['cd',.07],magma:['dot',.12],richter:['ex',.06],tiefe:['shieldp',.07],titan:['bj',.06]}))SETS[k].g=g;
// Besonderheiten: s = Wert, v = Stärke bei Episch, p = auf welchen Teilen
const EIGEN={vampir:{n:'Blutsauger',s:'ls',v:.04,p:['waffe','ring']},jaeger:{n:'Bossjäger',s:'bj',v:.12,p:['waffe','ring']},henker:{n:'Henker',s:'ex',v:.15,p:['waffe']},erst:{n:'Erstschlag',s:'es',v:.15,p:['waffe','ring']},brand:{n:'Brandherz',s:'dot',v:.2,p:['waffe','ring']},frost:{n:'Frosthauch',s:'fr',v:.08,p:['waffe']},
  stachel:{n:'Stachelhaut',s:'thorns',v:.07,p:['ruestung','helm']},wall:{n:'Bollwerkskern',s:'dr',v:.03,p:['ruestung','helm']},wache:{n:'Frühwache',s:'s0',v:.08,p:['ruestung','helm']},segen:{n:'Segen',s:'healp',v:.1,p:['helm','ring']},schirm:{n:'Schildgeist',s:'shieldp',v:.12,p:['ruestung','ring']},geist:{n:'Wacher Geist',s:'en0',v:12,p:['helm','ring']},quell:{n:'Kraftquell',s:'enp',v:.06,p:['helm','ruestung']}};
const WERT={hp:'+# Leben',atk:'+# Angriff',def:'+# Verteidigung',spd:'+# Tempo',crit:'+# Krit-Chance',cd:'+# Krit-Schaden',ls:'+# Lebensraub',enp:'+# Energie',healp:'+# Heilung',shieldp:'+# stärkere Schilde',dot:'+# Schaden durch Brand und Gift',thorns:'# Schaden zurückwerfen',dr:'# weniger Schaden',bj:'+# Schaden an Bossen',ex:'+# Schaden an Gegnern unter 35 % Leben',es:'+# Schaden an Gegnern über 80 % Leben',s0:'Schild zum Start: # vom Leben',fr:'# Chance, Gegner zu verlangsamen',en0:''};
const SUBS={atkp:{n:'Angriff',s:'atk',v:.03},hpp:{n:'Leben',s:'hp',v:.03},defp:{n:'Verteidigung',s:'def',v:.04},spdp:{n:'Tempo',s:'spd',v:.02},crit:{n:'Krit-Chance',s:'crit',v:.015},cd:{n:'Krit-Schaden',s:'cd',v:.04}};
const RINGMAIN=['atkp','hpp','spdp','crit','cd'];
/* Gebiete */
const REGION=[ // Je Welt 10 Stufen, die zehnte ist der Boss. set = Sets, die hier fallen, m = Musik
  {name:'Sonnenwiesen',set:['zorn','bollwerk'],m:'wiese',mobs:['eber','goblin'],elite:'dornwolf',boss:'orkherr'},
  {name:'Korallenbucht',set:['runen'],m:'kampf1',mobs:['hauer','qualle'],elite:'krabbo',boss:'leviathan'},
  {name:'Pilzwald',set:['dornen'],m:'kampf2',mobs:['kaefer','schnapper'],elite:'morchel',boss:'faulmutter'},
  {name:'Goldene Wüste',set:['sonne'],m:'wueste',mobs:['skorpi','mumie'],elite:'ignar',boss:'skorpionkoenig'},
  {name:'Aschberge',set:['raserei'],m:'kampf0',mobs:['schleim','glutmaus'],elite:'cinna',boss:'magmakoloss'},
  {name:'Frostgipfel',set:['eis'],m:'frost',mobs:['yeti','eiswolf'],elite:'nerissa',boss:'frostkoloss'},
  {name:'Friedhof der Könige',set:['blut'],m:'kampf3',mobs:['spinne','schaedel'],elite:'klapper',boss:'totenrichter'},
  {name:'Blütentempel',set:['nacht'],m:'blueten',mobs:['fuchs','laterne'],elite:'eschka',boss:'onifuerst'},
  {name:'Himmelsinseln',set:['falke'],m:'kampf4',mobs:['rahmen','lichtauge'],elite:'orin',boss:'sternfall'},
  {name:'Kristallgrotte',set:['sturm'],m:'kristall',mobs:['kgolem','kfalter'],elite:'astra',boss:'kristalldrache'},
];
const MOB={
  goblin:{name:'Goblin',role:'kaempfer',f:'wurzel'},eber:{name:'Keiler',role:'tank',f:'wurzel'},
  qualle:{name:'Mondqualle',role:'schuetze',f:'flut'},hauer:{name:'Haiwächter',role:'kaempfer',f:'flut'},
  kaefer:{name:'Hornkäfer',role:'tank',f:'wurzel'},schnapper:{name:'Fangblüte',role:'schuetze',f:'wurzel'},
  skorpi:{name:'Skorpion',role:'kaempfer',f:'licht'},mumie:{name:'Grabwächter',role:'tank',f:'grab'},
  schleim:{name:'Aschehund',role:'tank',f:'glut'},glutmaus:{name:'Glutteufel',role:'schuetze',f:'glut'},
  eiswolf:{name:'Eiswolf',role:'kaempfer',f:'flut'},yeti:{name:'Schneetroll',role:'tank',f:'flut'},
  schaedel:{name:'Fluchkopf',role:'schuetze',f:'grab'},spinne:{name:'Gruftspinne',role:'kaempfer',f:'grab'},
  fuchs:{name:'Geistfuchs',role:'kaempfer',f:'glut'},laterne:{name:'Irrlaterne',role:'schuetze',f:'glut'},
  lichtauge:{name:'Richtauge',role:'schuetze',f:'licht'},rahmen:{name:'Lichtritter',role:'kaempfer',f:'licht'},
  kgolem:{name:'Quarzgolem',role:'tank',f:'grab'},kfalter:{name:'Buntfalter',role:'schuetze',f:'licht'},
  orkherr:{name:'Ork-Kriegsherr',boss:1,role:'kaempfer',f:'wurzel',skill:'Kriegsaxt',ops:[{op:'dmg',to:'front',m:1.6,add:{k:'defdown',t:5,v:.25}}]},
  leviathan:{name:'Leviathan',boss:1,role:'kaempfer',f:'flut',skill:'Flutwelle',ops:[{op:'dmg',to:'front',m:1.9,add:{k:'slow',t:4,v:.35}}]},
  faulmutter:{name:'Pilzkönigin',boss:1,role:'heiler',f:'wurzel',skill:'Sporenwolke',ops:[{op:'dmg',to:'all',m:.8,add:{k:'poison',t:6,m:.22}},{op:'healhp',to:'self',hp:.06}]},
  skorpionkoenig:{name:'Skorpionkönig',boss:1,role:'kaempfer',f:'licht',skill:'Giftstachel',ops:[{op:'dmg',to:'weak',m:2.2,add:{k:'poison',t:8,m:.5}}]},
  magmakoloss:{name:'Magmakoloss',boss:1,role:'tank',f:'glut',skill:'Eruption',ops:[{op:'dmg',to:'all',m:1.2,add:{k:'burn',t:4,m:.2}}]},
  frostkoloss:{name:'Frostkoloss',boss:1,role:'tank',f:'flut',skill:'Eiszeit',ops:[{op:'dmg',to:'all',m:.9,add:{k:'slow',t:5,v:.4}},{op:'shield',to:'self',hp:.05}]},
  totenrichter:{name:'Totenrichter',boss:1,role:'kaempfer',f:'grab',skill:'Urteil',ops:[{op:'dmg',to:'weak',m:3,drain:.4}]},
  onifuerst:{name:'Oni-Fürst',boss:1,role:'kaempfer',f:'glut',skill:'Donnerkeule',ops:[{op:'dmg',to:'front',m:1.7,add:{k:'stun',t:1.2}},{op:'buff',to:'self',k:'atkup',v:.2,t:6}]},
  sternfall:{name:'Gefallener Stern',boss:1,role:'schuetze',f:'licht',skill:'Blendung',ops:[{op:'dmg',to:'rand',n:4,m:1.1,add:{k:'stun',t:1}}]},
  kristalldrache:{name:'Kristalldrache',boss:1,role:'schuetze',f:'grab',skill:'Prismenatem',ops:[{op:'dmg',to:'all',m:1.3,add:{k:'defdown',t:5,v:.3}}]},
  herz:{name:'Herz von Evermyth',boss:1,role:'kaempfer',f:'grab',skill:'Weltenschlag',ops:[{op:'dmg',to:'all',m:1.1,add:{k:'defdown',t:4,v:.2}}]},herzling:{name:'Herzsplitter',role:'schuetze',f:'grab'},
  splittertitan:{name:'Splittertitan',boss:1,role:'tank',f:'grab',skill:'Weltenriss',ops:[{op:'dmg',to:'all',m:1.5}]},
};
// Helden mit 1 und 2 Sternen: gezähmte Kreaturen, Name, Rolle und Fraktion kommen aus MOB (r -1 = 1 Stern, 0 = 2 Sterne). Es gibt sie nur im Wandererruf.
for(const[id,r,title,skill,desc,ops]of[
  ['schleim',-1,'Der Rauchende','Ascheknurren','Zieht 2 s Gegner auf sich und erhält einen Schild (10 % Leben).',[{op:'taunt',t:2},{op:'shield',to:'self',hp:.1}]],
  ['glutmaus',-1,'Der Zündler','Funkenwurf','2 Schüsse auf zufällige Gegner, je 90 % Schaden.',[{op:'dmg',to:'rand',n:2,m:.9}]],
  ['fuchs',0,'Der Neunte Schweif','Irrlicht','140 % Schaden am vordersten Gegner und entzündet ihn.',[{op:'dmg',to:'front',m:1.4,add:{k:'burn',t:4,m:.15}}]],
  ['laterne',0,'Der Vergessene Schein','Dochtglut','3 Schüsse auf zufällige Gegner, je 80 % Schaden.',[{op:'dmg',to:'rand',n:3,m:.8}]],
  ['qualle',-1,'Die Treibende','Nesselfaden','110 % Schaden am schwächsten Gegner, macht ihn langsamer.',[{op:'dmg',to:'weak',m:1.1,add:{k:'slow',t:3,v:.15}}]],
  ['hauer',-1,'Der Strandwächter','Zahnhieb','130 % Schaden am vordersten Gegner.',[{op:'dmg',to:'front',m:1.3}]],
  ['eiswolf',0,'Der Weiße Jäger','Frostbiss','150 % Schaden am schwächsten Gegner, macht ihn langsamer.',[{op:'dmg',to:'weak',m:1.5,add:{k:'slow',t:3,v:.2}}]],
  ['yeti',0,'Der Lawinenrufer','Schneewall','Zieht 3 s Gegner auf sich und erhält einen Schild von 14 % Leben.',[{op:'taunt',t:3},{op:'shield',to:'self',hp:.14}]],
  ['goblin',-1,'Der Langfinger','Hinterhalt','130 % Schaden am schwächsten Gegner.',[{op:'dmg',to:'weak',m:1.3}]],
  ['kaefer',-1,'Der Panzerkäfer','Hornschild','Erhält einen Schild von 14 % Leben.',[{op:'shield',to:'self',hp:.14}]],
  ['eber',0,'Der Heckenbrecher','Sturmlauf','Zieht 2 s Gegner auf sich und macht 100 % Schaden am vordersten.',[{op:'taunt',t:2},{op:'dmg',to:'front',m:1}]],
  ['schnapper',0,'Die Hungrige Blüte','Dornenspucke','2 Schüsse auf zufällige Gegner, je 90 % Schaden, vergiften.',[{op:'dmg',to:'rand',n:2,m:.9,add:{k:'poison',t:4,m:.12}}]],
  ['schaedel',-1,'Der Murmelnde','Fluchwort','110 % Schaden am schwächsten Gegner.',[{op:'dmg',to:'weak',m:1.1}]],
  ['spinne',-1,'Die Netzweberin','Giftbiss','90 % Schaden am vordersten Gegner und vergiftet ihn.',[{op:'dmg',to:'front',m:.9,add:{k:'poison',t:4,m:.12}}]],
  ['mumie',0,'Der Letzte Diener','Bandagenwall','Zieht 3 s Gegner auf sich und heilt sich um 8 % Leben.',[{op:'taunt',t:3},{op:'healhp',to:'self',hp:.08}]],
  ['kgolem',0,'Der Wandelnde Fels','Kristallhaut','Erhält einen Schild von 20 % Leben.',[{op:'shield',to:'self',hp:.2}]],
  ['lichtauge',-1,'Das Wachende','Blicklanze','110 % Schaden am schwächsten Gegner.',[{op:'dmg',to:'weak',m:1.1}]],
  ['rahmen',-1,'Der Leere Ritter','Lichthieb','130 % Schaden am vordersten Gegner.',[{op:'dmg',to:'front',m:1.3}]],
  ['skorpi',0,'Der Dünengänger','Sonnenstachel','130 % Schaden am vordersten Gegner und vergiftet ihn.',[{op:'dmg',to:'front',m:1.3,add:{k:'poison',t:4,m:.15}}]],
  ['kfalter',0,'Der Farbenträger','Prismenstaub','3 Schüsse auf zufällige Gegner, je 80 % Schaden.',[{op:'dmg',to:'rand',n:3,m:.8}]]
])HERO[id]={name:MOB[id].name,title,f:MOB[id].f,role:MOB[id].role,r,skill,desc,ops,tier:1};
const DUNGEON={
  schmiede:{name:'Kolossschmiede',set:'magma',icon:'amboss',boss:'magmakoloss',adds:['schleim','schleim'],scene:4,desc:'Immer 1 Teil, oft 2. Ab Stufe 10 mindestens Episch'},
  gruft:{name:'Essenzgruft',set:'richter',icon:'essenz',boss:'totenrichter',adds:['spinne','schaedel','spinne'],scene:6,desc:'Viel Essenz zum Leveln'},
  mine:{name:'Kristallriff',set:'tiefe',icon:'kristall',boss:'leviathan',adds:['qualle','qualle'],scene:1,desc:'Kristalle beim ersten Sieg, danach Gold'},
};
// Aufgabenreihe. ab = braucht eine Freischaltung: Bis dahin heißt die Aufgabe „Schaffe Stufe X“
const QUESTS=[
  {t:'Besiege 3 Stufen',g:'kampf',f:s=>[s.stage-1,3],r:{kristall:60}},
  {t:'Beschwöre 2 Helden',g:'portal',f:s=>[s.n.pull,2],r:{gold:400,essenz:60}},
  {t:'Bring einen Helden auf Level 5',g:'helden',f:s=>[maxLv(s),5],r:{kristall:60}},
  {t:'Stelle 5 Helden ins Team',g:'helden',u:'team',f:s=>[s.team.filter(Boolean).length,5],r:{kristall:90}},
  {t:'Lege 2 Ausrüstungsteile an',ab:'schmiede',g:'helden',f:s=>[s.n.equip,2],r:{gold:800}},
  {t:'Besiege den ersten Boss (Stufe 10)',g:'kampf',f:s=>[s.stage-1,10],r:{kristall:180,schluessel:2}},
  {t:'Lerne 2 Talente',ab:'talente',g:'helden',f:s=>[s.n.talent,2],r:{kristall:60}},
  {t:'Gewinne einen Dungeon',ab:'mine',g:'dungeon',f:s=>[s.n.dungeon,1],r:{kristall:90}},
  {t:'Fusioniere ein Teil bis +1',ab:'schmiede',g:'schmiede',f:s=>[s.n.bestUp,1],r:{gold:3000}},
  {t:'Schaffe Stufe 20',g:'kampf',f:s=>[s.stage-1,20],r:{kristall:240,schluessel:3}},
  {t:'Sammle 10 verschiedene Helden',g:'portal',f:s=>[Object.keys(s.index).length,10],r:{kristall:240}},
  {t:'Fusioniere einen Helden',ab:'fusion',g:'helden',f:s=>[s.n.awake,1],r:{kristall:150}},
  {t:'Schaffe Stufe 30',g:'kampf',f:s=>[s.stage-1,30],r:{kristall:300}},
  {t:'Fordere den Splittertitan heraus',ab:'titan',g:'dungeon',u:'titan',f:s=>[s.n.titan,1],r:{kristall:120}},
  {t:'Durchquere fünf Welten (Stufe 50)',g:'kampf',f:s=>[s.stage-1,50],r:{kristall:600}},
  {t:'Besiege den Kristalldrachen (Stufe 100)',g:'kampf',f:s=>[s.stage-1,100],r:{kristall:1200}},
].map(q=>q.ab?{...q,f:s=>offen(s,q.ab)?q.f(s):[s.stage-1,FREIAB[q.ab].st],vor:s=>offen(s,q.ab)?null:`Schaffe Stufe ${FREIAB[q.ab].st}`}:q);
const FORM={waffe:{raserei:'Dolche',bollwerk:'Hammer',falke:'Bogen',zorn:'Axt',blut:'Schwert',sturm:'Stab',dornen:'Dornenkeule',sonne:'Sonnenzepter',runen:'Wächterschild',eis:'Eisspeer',nacht:'Schattenklingen'},helm:{raserei:'Kapuze',bollwerk:'Helm',falke:'Federhut',zorn:'Knochenhelm',blut:'Krone',sturm:'Magierhut',dornen:'Dornenhelm',sonne:'Stirnreif',runen:'Steinhelm',eis:'Eiskrone',nacht:'Schattenkapuze'},
  ruestung:{raserei:'Weste',bollwerk:'Panzer',falke:'Wams',zorn:'Knochenpanzer',blut:'Mantel',sturm:'Robe',dornen:'Rindenpanzer',sonne:'Priestergewand',runen:'Steinpanzer',eis:'Eispanzer',nacht:'Schattenkleid'},ring:{raserei:'Flammenring',bollwerk:'Wappenring',falke:'Falkenring',zorn:'Hornring',blut:'Blutring',sturm:'Sternring',dornen:'Dornenring',sonne:'Sonnenring',runen:'Siegelring',eis:'Frostring',nacht:'Mondring'}};
const BOSSNAME={magma:{waffe:'Magmahammer',helm:'Schlackenhelm',ruestung:'Kolosspanzer',ring:'Glutherzring'},richter:{waffe:'Richtklinge',helm:'Totenhaube',ruestung:'Seelenpanzer',ring:'Urteilsring'},
  tiefe:{waffe:'Flutzepter',helm:'Schwingen der Tiefe',ruestung:'Schuppenwams',ring:'Perlauge'},titan:{waffe:'Weltenspalter',helm:'Titanenhelm',ruestung:'Splitterharnisch',ring:'Kernring'}};
// Chance auf ein Boss-Teil pro Sieg: mit Schlüssel, auf der Jagd ohne Schlüssel, beim Splittertitan
const BEUTE={key:.06,jagd:.003,titan:.08,secret:.005};
/* Secret-Ausrüstung: Splitter des Ewigen Spiegels. Nur beim Splittertitan, sobald Stufe 100 geschafft ist. subs = feste Zusatzwerte in Punkten wie bei normalen Teilen */
const SECTEIL={
  mond:{slot:'waffe',n:'Mondbiss',d:'Jeder 10. normale Angriff trifft alle Gegner.',subs:{atkp:3,spdp:2,crit:2,cd:2},l:'In der Nacht, als Nyxaria den Mond verschlang, blieb ihr ein Stück davon zwischen den Zähnen. Jemand hat es zur Klinge geschliffen. Seitdem hat sie Hunger, und beim zehnten Hieb wird niemand mehr verschont.'},
  orakel:{slot:'helm',n:'Blick des Orakels',d:'Startet jeden Kampf mit voller Ulti-Energie.',subs:{hpp:2,atkp:3,spdp:2,crit:2},l:'Das Orakel sah jeden Kampf, bevor er begann, nur den eigenen Tod sah es nie. Als der Spiegel zerbrach, fiel sein letzter Blick in diesen Helm. Wer ihn trägt, weiß schon, wie es ausgeht.'},
  mantel:{slot:'ruestung',n:'Mantel der Langen Nacht',d:'Der erste tödliche Treffer im Kampf lässt den Träger bei 1 Leben. Danach ist er 3 Sekunden unverwundbar.',subs:{hpp:3,defp:3,spdp:1,atkp:1},l:'Es gab eine Nacht, die hundert Jahre dauerte. Die Überlebenden webten aus ihrem letzten Dunkel einen Mantel. Der Tod greift hinein und findet beim ersten Mal nur Sterne.'},
  spiegel:{slot:'ring',n:'Splitter des Ewigen Spiegels',d:'Die erste Ulti im Kampf wirkt zweimal.',subs:{atkp:2,crit:3,cd:2,hpp:1},l:'Der Ewige Spiegel zeigte jedem, was er noch werden kann. Der Splittertitan zerschlug ihn und trug die Scherben im Leib. Diese hier hat ihr Gegenüber behalten, und es schlägt mit zu.'}};
const GUETE=['','Meister','Runen','Königs','Welten'];
