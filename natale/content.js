// Tutti i contenuti: il motore li combina, qui si cambia solo il tono.
const R = (n, i, e) => ({ n, in: i, e });
export const ROOMS = ['cucina', 'tavola', 'salotto', 'bagno', 'fuori', 'camera'];
export const PLACES = {
  casa: { t: 'Casa della nonna', e: '🏠', r: { cucina: R('la cucina', 'in cucina', '🍳'), tavola: R('la tavola', 'a tavola', '🍽️'), salotto: R('il salotto', 'in salotto', '🛋️'), bagno: R('il bagno', 'in bagno', '🛁'), fuori: R('il balcone', 'sul balcone', '❄️'), camera: R('la stanza dei cappotti', 'nella stanza dei cappotti', '🧥') } },
  baita: { t: 'Baita in montagna', e: '🏔️', r: { cucina: R('la cucina', 'in cucina', '🥘'), tavola: R('la tavolata', 'alla tavolata', '🍽️'), salotto: R('il camino', 'davanti al camino', '🔥'), bagno: R('la sauna', 'nella sauna', '🧖'), fuori: R('la neve', 'fuori nella neve', '🌨️'), camera: R('la soffitta', 'in soffitta', '🕸️') } },
  astronave: { t: 'Astronave di Babbo Natale', e: '🚀', r: { cucina: R('la cambusa', 'nella cambusa', '🥫'), tavola: R('la mensa di bordo', 'nella mensa di bordo', '🍽️'), salotto: R('il ponte di comando', 'sul ponte di comando', '🕹️'), bagno: R('la doccia spaziale', 'nella doccia spaziale', '🚿'), fuori: R('lo spazio aperto', 'nello spazio aperto', '🌌'), camera: R('la capsula letto', 'nella capsula letto', '🛏️') } },
  castello: { t: 'Castello stregato', e: '🏰', r: { cucina: R('la cucina reale', 'nella cucina reale', '🍗'), tavola: R('il banchetto', 'al banchetto', '🍽️'), salotto: R('la sala del trono', 'nella sala del trono', '👑'), bagno: R('il bagno reale', 'nel bagno reale', '🛁'), fuori: R('la torre', 'in cima alla torre', '🌬️'), camera: R('la segreta', 'nella segreta', '⛓️') } },
};
Object.assign(PLACES, {
  fabbrica: { t: 'Fabbrica dei giocattoli', e: '🎁', r: { cucina: R('la mensa degli elfi', 'nella mensa degli elfi', '🍪'), tavola: R('il nastro trasportatore', 'sul nastro trasportatore', '🧸'), salotto: R('la sala dei bottoni', 'nella sala dei bottoni', '🔴'), bagno: R('la vasca della cioccolata', 'nella vasca della cioccolata', '🍫'), fuori: R('la pista delle slitte', 'sulla pista delle slitte', '🛷'), camera: R('il magazzino dei pacchi', 'nel magazzino dei pacchi', '📦') } },
  nave: { t: 'Nave pirata', e: '🏴‍☠️', r: { cucina: R('la cambusa', 'nella cambusa', '🐟'), tavola: R('la tavolata dei pirati', 'alla tavolata dei pirati', '🍗'), salotto: R('il ponte', 'sul ponte', '⚓'), bagno: R('il mare', 'in mare', '🌊'), fuori: R('la vedetta', 'in cima alla vedetta', '🔭'), camera: R('la stiva', 'nella stiva', '💰') } },
  zoo: { t: 'Zoo di notte', e: '🦁', r: { cucina: R('il chiosco dei panini', 'al chiosco dei panini', '🌭'), tavola: R('il prato', 'sul prato', '🧺'), salotto: R('la gabbia dei leoni', 'nella gabbia dei leoni', '🦁'), bagno: R('la vasca dei pinguini', 'nella vasca dei pinguini', '🐧'), fuori: R('la giostra', 'sulla giostra', '🎠'), camera: R('la grotta dei pipistrelli', 'nella grotta dei pipistrelli', '🦇') } },
  scuola: { t: 'Scuola abbandonata', e: '🏫', r: { cucina: R('la mensa', 'in mensa', '🥣'), tavola: R('la cattedra', 'sulla cattedra', '🍎'), salotto: R('la palestra', 'in palestra', '🏀'), bagno: R('il bagno dei maschi', 'nel bagno dei maschi', '🚽'), fuori: R('il cortile', 'in cortile', '⛄'), camera: R('lo sgabuzzino del bidello', 'nello sgabuzzino del bidello', '🧹') } },
});
export const TRAITS = {
  goloso: ['🍰', 'mangia tutto', ['creatura', 'ospite']],
  rumoroso: ['📢', 'fa un gran rumore', ['creatura', 'ospite', 'oggetto']],
  permaloso: ['😤', 'si offende subito', ['creatura', 'ospite']],
  dormiglione: ['😴', 'si addormenta ovunque', ['creatura', 'ospite']],
  puzzolente: ['🧀', 'puzza un po\'', ['creatura', 'cibo', 'oggetto']],
  fragile: ['🥂', 'si rompe a guardarlo', ['oggetto']],
  infiammabile: ['🧨', 'prende fuoco facile', ['oggetto', 'cibo']],
  appiccicoso: ['🍯', 'si appiccica a tutto', ['cibo', 'oggetto', 'creatura']],
  magico: ['✨', 'è un po\' magico', ['creatura', 'oggetto', 'cibo']],
};
// Come ogni versione della famiglia chiama la stessa condizione
export const STATES = {
  libero: ['🌀', 'scatenat{x:o/a}', 'fuori controllo'],
  vola: ['🎈', 'vola!', 'non a terra'],
  gigante: ['🐘', 'GIGANTE', 'fuori misura'],
  balla: ['🪩', 'balla!', 'in agitazione'],
  gelo: ['🧊', 'ghiacciat{x:o/a}', 'surgelat{x:o/a}'],
  fuoco: ['🔥', 'fiammeggiante', 'in fiamme (lievi)'],
  bagnato: ['💧', 'zupp{x:o/a}', 'da asciugare'],
  colla: ['🍯', 'appiccicos{x:o/a}', 'non staccabile'],
  amore: ['💘', 'innamorat{x:o/a}', 'sentimentale'],
  sonno: ['💤', 'dorme', 'non collabora'],
  rotto: ['💥', 'in mille pezzi', 'da rimborsare'],
  mangiato: ['😋', 'nella pancia', 'non pervenut{x:o/a}'],
};
export const POWERS = {
  libero: { e: '🌀', k: 'SCATENA', a: 'Scatena', q: 'ha scatenato', h: '{x}: libertà!', ck: '{x} adesso fa quello che vuole!', ca: '{x} risulta fuori controllo.' },
  vola: { e: '🎈', k: 'FAI VOLARE', a: 'Fai decollare', q: 'ha fatto volare', h: '{x} decolla' },
  gigante: { e: '🐘', k: 'INGIGANTISCI', a: 'Ingrandisci', q: 'ha ingigantito', h: '{x} diventa enorme' },
  balla: { e: '🪩', k: 'FAI BALLARE', a: 'Fai ballare', q: 'ha fatto ballare', h: '{x} si mette a ballare' },
  gelo: { e: '🧊', k: 'CONGELA', a: 'Surgela', q: 'ha congelato', h: '{x} si congela' },
  amore: { e: '💘', k: 'INNAMORA', a: 'Innamora', q: 'ha fatto innamorare', h: '{x} ha gli occhi a cuore' },
  sonno: { e: '💤', k: 'ADDORMENTA', a: 'Addormenta', q: 'ha addormentato', h: '{x} russa come un trattore' },
  bagnato: { e: '💦', k: 'SPLASH!', a: 'Innaffia', q: 'ha innaffiato', h: '{x} è zupp{x:o/a}' },
  colla: { e: '🍯', k: 'APPICCICA', a: 'Incolla', q: 'ha incollato', h: '{x} resta appiccicat{x:o/a}' },
  fuoco: { e: '🎆', k: 'ACCENDI', a: 'Accendi', q: 'ha acceso', h: '{x} spara scintille' },
  doppio: { e: '👯', k: 'SDOPPIA', a: 'Sdoppia', q: 'ha sdoppiato', h: 'Adesso ci sono DUE: {x} e {y}' },
  sposta: { e: '💨', k: 'LANCIA', a: 'Lancia', q: 'ha spostato', h: '{x} finisce {r}', room: true },
};
export const FIXES = {
  sistema: { e: '🧯', t: 'Sistema', d: 'Torna tutto a posto. E per questo turno non si tocca più.', c: 2, h: 'Qualcuno rimette in riga {x}' },
  accompagna: { e: '🚪', t: 'Sposta', d: 'Con gentilezza, in un\'altra stanza.', c: 1, room: true, h: '{x} viene accompagnat{x:o/a} {r}' },
  insabbia: { e: '🧹', t: 'Insabbia', d: 'Sparisce subito. Tornerà. Peggio.', c: 1, h: '{x}? Mai vist{x:o/a}.' },
  occhio: { e: '😌', t: 'Chiudi un occhio', d: 'Ti ricarica la pazienza e fa felici i bambini.', c: -2, h: 'Un adulto finge di non vedere {x}' },
  colpa: { e: '👉', t: 'Dai la colpa', d: 'Lascia un indizio falso contro qualcuno.', c: 1, player: true, h: 'Compare un biglietto anonimo' },
};
export const EFFECTS = {
  bagnato: ['🌊', 'allaga tutto'], fuoco: ['🔥', 'fa scintille'], vola: ['🎈', 'toglie la gravità'],
  balla: ['🪩', 'fa ballare tutti'], libero: ['🌀', 'fa scappare tutti'], gelo: ['🧊', 'congela tutto'], gigante: ['🐘', 'ingrandisce tutto'], sonno: ['💤', 'addormenta tutti'], colla: ['🍯', 'incolla tutto'],
};
export const PROMPTS = {
  creatura: { q: 'Un animale o una creatura che NON dovrebbe stare qui', ph: 'la renna Gina', em: ['🦌', '🐧', '🦙', '🐔', '🐉', '🦝', '🐙', '👾', '🦖', '🐷', '🦄', '🐸'], ex: ['la renna Gina', 'il pinguino avvocato', 'il lama Osvaldo', 'la gallina atomica', 'il drago raffreddato', 'il procione elegante', 'la capra sindacalista', 'il polpo parrucchiere'] },
  ospite: { q: 'Un ospite che si presenta senza avvisare', ph: 'zio Gerardo', em: ['👵', '🧔', '🤵', '🧙', '🤶', '🕵️', '🤡', '🧟', '👮', '👽', '🧛', '👑'], ex: ['zio Gerardo', 'la prozia Clotilde', 'il vicino del terzo piano', 'la maestra di karate', 'il sindaco', 'il dentista di famiglia', 'il cantante famoso', 'la vigilessa'] },
  oggetto: { q: 'Un oggetto che nessuno deve toccare. MAI.', ph: 'il vaso della nonna', em: ['🏺', '🎄', '📺', '🎁', '🪆', '🎺', '🖼️', '💡', '🚽', '🧦', '🎩', '🤖'], ex: ['il vaso della nonna', 'la palla di Natale del 1962', 'il presepe di cristallo', 'il telecomando sacro', 'la trombetta dello zio', 'il servizio buono', 'il quadro storto', 'il pacco misterioso'] },
  cibo: { q: 'Il piatto più importante della cena', ph: 'il pandoro gigante', em: ['🍗', '🍝', '🎂', '🐟', '🍲', '🥧', '🧀', '🍮', '🍕', '🥦', '🍌', '🍫'], ex: ['il cotechino cosmico', 'la lasagna a dodici strati', 'il pandoro gigante', 'il capitone arrabbiato', 'la gelatina sospetta', 'il timballo segreto', 'il tacchino filosofo', 'la zuppa inglese'] },
};
export const DISASTERS = ['il terremoto di panettoni', 'la pioggia di brodo', 'il karaoke obbligatorio', 'la valanga di cappotti', 'il tornado di coriandoli', 'la rivolta dei tovaglioli', 'lo starnuto del secolo', 'la fuga dello spumante', 'il blackout con i brillantini', 'la tombola maledetta'];

export const EVENTS = [
  ['🔔', 'Suonano alla porta. Tre volte. Poi una risatina.', 'Suonano alla porta. Nessuno aspettava nessuno. Fare finta di niente non è più un\'opzione.'],
  ['💡', 'Le luci lampeggiano: è un messaggio in codice per voi!', 'Le luci lampeggiano. L\'elettricista risponderà il 7 gennaio.'],
  ['🎶', 'Dal soffitto arriva una musichetta. Il soffitto vuole giocare!', 'Dal soffitto arriva una musichetta. Sopra di noi non abita nessuno.'],
  ['📦', 'È arrivato un pacco che SALTELLA!', 'È arrivato un pacco non richiesto. Il mittente risulta essere "voi".'],
  ['🌨️', 'Nevica DENTRO! Finalmente!', 'Nevica dentro. L\'assicurazione ha riattaccato.'],
  ['📞', 'Il telefono fa le pernacchie. Ha una missione per voi.', 'Ha telefonato il condominio. Non ha detto niente: ha solo sospirato.'],
  ['👣', 'Impronte misteriose vanno verso {r.nome}!', 'Impronte non identificate {r}. Il pavimento era stato appena lavato.'],
  ['🥁', 'Si sente un tamburo lontano: è l\'ora degli eroi!', 'È l\'ora del brindisi. Qualcuno ha sostituito il discorso con un tamburo.'],
  ['🕯️', 'Una candela vi ha fatto l\'occhiolino.', 'Una candela si comporta in modo inappropriato.'],
];
export const MISSION_ST = {
  vola: ['{x} sogna di toccare il soffitto. FALL{x:O/A} VOLARE!', 'Il cielo chiama {x}. Serve un decollo, SUBITO!'],
  gigante: ['{x} è stuf{x:o/a} di sembrare piccol{x:o/a}. Fall{x:o/a} diventare GIGANTE!', 'Più grande è, più è Natale: INGIGANTITE {x}!'],
  balla: ['{x} ha il ritmo nel sangue. FALL{x:O/A} BALLARE!', 'La festa è moscia. Solo {x} può salvarla: FALL{x:O/A} BALLARE!'],
  libero: ['{x} vuole la libertà! SCATENATE {x}, eroi!', 'Hanno detto {x.a} di stare ferm{x:o/a}. Ingiustizia! LIBERTÀ!'],
  sonno: ['{x} è stanchissim{x:o/a}. FATE LA NINNA NANNA {x.a}!'],
  bagnato: ['{x} puzza un pochino. FATE SPLASH!'],
  gelo: ['{x} ha caldissimo. CONGELATE {x}!', 'Serve una statua di ghiaccio per la festa: CONGELATE {x}!'],
  amore: ['{x} si sente sol{x:o/a}. FATE INNAMORARE {x}!', 'Manca una storia d\'amore: FATE INNAMORARE {x}!'],
};
export const TABLE = {
  bambino: ['Fai dire a un adulto «non lo so»', 'Fai ridere qualcuno senza parlare', 'Convinci un adulto a fare il verso della renna', 'Fai brindare tutti a una cosa assurda', 'Fatti raccontare una marachella di quando un adulto era piccolo', 'Fai indossare un tovagliolo in testa a qualcuno', 'Fai dire «panettone» a chi è più lontano da te', 'Batti il cinque a tre persone diverse', 'Fai cantare a qualcuno due secondi di una canzone', 'Convinci qualcuno che hai un potere segreto', 'Chiedi «sei sicuro?» finché qualcuno ride', 'Fai scambiare di posto due persone'],
  adulto: ['Fai dire a qualcuno «è colpa mia»', 'Fatti spiegare una regola di un gioco da un bambino', 'Infila «a norma di legge» in una frase, senza farti scoprire', 'Fai un complimento serissimo a una posata', 'Convinci un bambino ad assaggiare qualcosa', 'Fai dire «una volta» alla persona più grande a tavola', 'Racconta un ricordo di Natale in dieci secondi', 'Fai alzare qualcuno da tavola con una scusa', 'Accusa qualcuno guardandolo negli occhi, in silenzio', 'Fai fare un brindisi a chi parla di meno', 'Bisbiglia qualcosa al vicino e fate finta di niente', 'Fai dire «ma chi è stato?» a un altro adulto'],
};
export const PENANCE = ['Fai il verso {x.di}. Con sentimento.', 'Chiedi scusa {x.a} come al telegiornale.', 'Imita {x} finché qualcuno ride.', 'Servi da bere al vicino come un maggiordomo offeso.', 'Fai un brindisi in onore {x.di}.', 'Parla come {x} fino al prossimo turno.', 'Canta «Tanti auguri» {x.a}, molto lentamente.', 'Racconta la tua difesa usando solo le mani.'];
export const EXCUSES = ['Ero sotto il tavolo, ma per lavoro.', 'Stavo contando i tortellini.', 'Io non so nemmeno cosa sia un interruttore.', 'Mi stavo guardando le scarpe. A lungo.', 'Avevo la bocca piena. Come sempre.'];
export const LURES = [
  ['📞', 'NONNA ti sta chiamando…', 'Rispondi'], ['🔋', 'Batteria 1%', 'Salva il telefono'], ['🎁', 'Hai vinto un pandoro!', 'Ritira'], ['🦟', 'C\'è una zanzara sullo schermo', 'Scacciala'],
  ['🍪', 'Accetta tutti i biscotti?', 'Accetta'], ['🆘', 'AIUTO SONO CHIUSO QUI DENTRO', 'Liberami'], ['🤫', 'Nessuno ti sta guardando', 'Tocca'], ['🧽', 'C\'è una ditata. Proprio qui.', 'Pulisci'], ['⏹️', 'Per fermare tutto, tocca qui', 'Ferma'],
];

// Poteri inventati: nome libero + uno o due effetti
export const MAGIC = { vola: ['🎈', 'fa volare'], gigante: ['🐘', 'ingigantisce'], balla: ['🪩', 'fa ballare'], libero: ['🌀', 'scatena'], gelo: ['🧊', 'congela'], sonno: ['💤', 'addormenta'], bagnato: ['💦', 'bagna'], colla: ['🍯', 'incolla'], fuoco: ['🎆', 'accende'], amore: ['💘', 'innamora'] };
export const MAGIC_EM = ['💨', '🍝', '🤧', '👃', '🦶', '🧦', '🎺', '🪄', '🦷', '🍌', '👅', '🐸'];
export const MAGIC_EX = ['la puzzetta cosmica', 'lo starnuto laser', 'il solletico atomico', 'la pernacchia magica', 'lo sguardo della nonna', 'il calzino volante', 'la danza dei gomiti', 'il ruttino spaziale', 'la spaghettata a sorpresa', 'il naso telecomando'];
