// Tutti i contenuti: il motore li combina, qui si cambia solo il tono.
const R = (n, i, e, en, enIn) => ({ n, in: i, e, en, enIn });
export const ROOMS = ['cucina', 'tavola', 'salotto', 'bagno', 'fuori', 'camera'];
export const PLACES = {
  casa: { t: ['Casa della nonna', "Grandma's place"], e: '🏠', r: { cucina: R('la cucina', 'in cucina', '🍳', "the kitchen", "in the kitchen"), tavola: R('la tavola', 'a tavola', '🍽️', "the dinner table", "at the dinner table"), salotto: R('il salotto', 'in salotto', '🛋️', "the living room", "in the living room"), bagno: R('il bagno', 'in bagno', '🛁', "the bathroom", "in the bathroom"), fuori: R('il balcone', 'sul balcone', '❄️', "the balcony", "out on the balcony"), camera: R('la stanza dei cappotti', 'nella stanza dei cappotti', '🧥', "the coat room", "in the coat room") } },
  baita: { t: ['Baita in montagna', "Mountain cabin"], e: '🏔️', r: { cucina: R('la cucina', 'in cucina', '🥘', "the kitchen", "in the kitchen"), tavola: R('la tavolata', 'alla tavolata', '🍽️', "the long table", "at the long table"), salotto: R('il camino', 'davanti al camino', '🔥', "the fireplace", "by the fireplace"), bagno: R('la sauna', 'nella sauna', '🧖', "the sauna", "in the sauna"), fuori: R('la neve', 'fuori nella neve', '🌨️', "the snow", "out in the snow"), camera: R('la soffitta', 'in soffitta', '🕸️', "the attic", "in the attic") } },
  astronave: { t: ['Astronave di Babbo Natale', "Santa's spaceship"], e: '🚀', r: { cucina: R('la cambusa', 'nella cambusa', '🥫', "the galley", "in the galley"), tavola: R('la mensa di bordo', 'nella mensa di bordo', '🍽️', "the mess hall", "in the mess hall"), salotto: R('il ponte di comando', 'sul ponte di comando', '🕹️', "the bridge", "on the bridge"), bagno: R('la doccia spaziale', 'nella doccia spaziale', '🚿', "the space shower", "in the space shower"), fuori: R('lo spazio aperto', 'nello spazio aperto', '🌌', "outer space", "in outer space"), camera: R('la capsula letto', 'nella capsula letto', '🛏️', "the sleep pod", "in the sleep pod") } },
  castello: { t: ['Castello stregato', "Haunted castle"], e: '🏰', r: { cucina: R('la cucina reale', 'nella cucina reale', '🍗', "the royal kitchen", "in the royal kitchen"), tavola: R('il banchetto', 'al banchetto', '🍽️', "the banquet", "at the banquet"), salotto: R('la sala del trono', 'nella sala del trono', '👑', "the throne room", "in the throne room"), bagno: R('il bagno reale', 'nel bagno reale', '🛁', "the royal bathroom", "in the royal bathroom"), fuori: R('la torre', 'in cima alla torre', '🌬️', "the tower", "up in the tower"), camera: R('la segreta', 'nella segreta', '⛓️', "the dungeon", "in the dungeon") } },
};
Object.assign(PLACES, {
  fabbrica: { t: ['Fabbrica dei giocattoli', "Toy factory"], e: '🎁', r: { cucina: R('la mensa degli elfi', 'nella mensa degli elfi', '🍪', "the elf canteen", "in the elf canteen"), tavola: R('il nastro trasportatore', 'sul nastro trasportatore', '🧸', "the conveyor belt", "on the conveyor belt"), salotto: R('la sala dei bottoni', 'nella sala dei bottoni', '🔴', "the control room", "in the control room"), bagno: R('la vasca della cioccolata', 'nella vasca della cioccolata', '🍫', "the chocolate vat", "in the chocolate vat"), fuori: R('la pista delle slitte', 'sulla pista delle slitte', '🛷', "the sleigh runway", "on the sleigh runway"), camera: R('il magazzino dei pacchi', 'nel magazzino dei pacchi', '📦', "the parcel depot", "in the parcel depot") } },
  nave: { t: ['Nave pirata', "Pirate ship"], e: '🏴‍☠️', r: { cucina: R('la cambusa', 'nella cambusa', '🐟', "the galley", "in the galley"), tavola: R('la tavolata dei pirati', 'alla tavolata dei pirati', '🍗', "the pirates' table", "at the pirates' table"), salotto: R('il ponte', 'sul ponte', '⚓', "the deck", "on the deck"), bagno: R('il mare', 'in mare', '🌊', "the sea", "in the sea"), fuori: R('la vedetta', 'in cima alla vedetta', '🔭', "the crow's nest", "up in the crow's nest"), camera: R('la stiva', 'nella stiva', '💰', "the hold", "down in the hold") } },
  zoo: { t: ['Zoo di notte', "Zoo after dark"], e: '🦁', r: { cucina: R('il chiosco dei panini', 'al chiosco dei panini', '🌭', "the snack stand", "at the snack stand"), tavola: R('il prato', 'sul prato', '🧺', "the lawn", "on the lawn"), salotto: R('la gabbia dei leoni', 'nella gabbia dei leoni', '🦁', "the lion cage", "in the lion cage"), bagno: R('la vasca dei pinguini', 'nella vasca dei pinguini', '🐧', "the penguin pool", "in the penguin pool"), fuori: R('la giostra', 'sulla giostra', '🎠', "the carousel", "on the carousel"), camera: R('la grotta dei pipistrelli', 'nella grotta dei pipistrelli', '🦇', "the bat cave", "in the bat cave") } },
  scuola: { t: ['Scuola abbandonata', "Abandoned school"], e: '🏫', r: { cucina: R('la mensa', 'in mensa', '🥣', "the canteen", "in the canteen"), tavola: R('la cattedra', 'sulla cattedra', '🍎', "the teacher's desk", "on the teacher's desk"), salotto: R('la palestra', 'in palestra', '🏀', "the gym", "in the gym"), bagno: R('il bagno dei maschi', 'nel bagno dei maschi', '🚽', "the boys' bathroom", "in the boys' bathroom"), fuori: R('il cortile', 'in cortile', '⛄', "the schoolyard", "in the schoolyard"), camera: R('lo sgabuzzino del bidello', 'nello sgabuzzino del bidello', '🧹', "the janitor's closet", "in the janitor's closet") } },
});
// Nomi dei due indicatori e della notizia: si cambiano solo qui
export const TRAITS = {
  goloso: ['🍰', ['ingordo', 'greedy'], ['creatura', 'ospite']],
  rumoroso: ['📢', ['rumoroso', 'loud'], ['creatura', 'ospite', 'oggetto']],
  permaloso: ['😤', ['permaloso', 'touchy'], ['creatura', 'ospite']],
  dormiglione: ['😴', ['pigro', 'lazy'], ['creatura', 'ospite']],
  puzzolente: ['🧀', ['puzzolente', 'smelly'], ['creatura', 'cibo', 'oggetto']],
  fragile: ['🥂', ['fragile', 'fragile'], ['oggetto']],
  infiammabile: ['🧨', ['esplosivo', 'explosive'], ['oggetto', 'cibo']],
  appiccicoso: ['🍯', ['appiccicoso', 'clingy'], ['cibo', 'oggetto', 'creatura']],
  magico: ['✨', ['maledetto', 'cursed'], ['creatura', 'oggetto', 'cibo']],
};
export const STATES = {
  libero: ['🌀', ['evas{x:o/a}', 'on the loose']], vola: ['🎈', ['per aria', 'airborne']], gigante: ['🐘', ['enorme', 'huge']], balla: ['🪩', ['balla', 'dancing']], gelo: ['🧊', ['congelat{x:o/a}', 'frozen']], fuoco: ['🔥', ['in fiamme', 'on fire']],
  bagnato: ['💧', ['fradici{x:o/a}', 'soaked']], colla: ['🍯', ['incollat{x:o/a}', 'glued']], amore: ['💘', ['innamorat{x:o/a}', 'in love']], sonno: ['💤', ['dorme', 'asleep']], rotto: ['💥', ['a pezzi', 'in pieces']], mangiato: ['😋', ['digerit{x:o/a}', 'digested']],
};
// n: nome sul tasto · q: "Chi ha…?" / "Who…?" · h: titolo
export const POWERS = {
  libero: { e: '🌀', n: ['Scatena', 'Unleash'], q: ['ha scatenato {x}', 'unleashed {x}'], h: ['{x} evade', '{x} breaks out'] },
  vola: { e: '🎈', n: ['Lancia in aria', 'Launch'], q: ['ha fatto volare {x}', 'launched {x}'], h: ['{x} decolla', '{x} takes off'] },
  gigante: { e: '🐘', n: ['Gonfia', 'Supersize'], q: ['ha gonfiato {x}', 'supersized {x}'], h: ['{x} diventa enorme', '{x} gets huge'] },
  balla: { e: '🪩', n: ['Fai ballare', 'Make it dance'], q: ['ha fatto ballare {x}', 'made {x} dance'], h: ['{x} balla. Male.', '{x} dances. Badly.'] },
  gelo: { e: '🧊', n: ['Congela', 'Freeze'], q: ['ha congelato {x}', 'froze {x}'], h: ['{x} diventa un ghiacciolo', '{x} turns into a popsicle'] },
  amore: { e: '💘', n: ['Cotta fatale', 'Fatal crush'], q: ['ha fatto innamorare {x}', 'made {x} fall in love'], h: ['{x} si innamora. Che imbarazzo.', '{x} falls in love. Awkward.'] },
  sonno: { e: '💤', n: ['Metti KO', 'Knock out'], q: ['ha messo KO {x}', 'knocked out {x}'], h: ['{x} crolla e russa', '{x} is out cold'] },
  bagnato: { e: '💦', n: ['Doccia fredda', 'Cold shower'], q: ['ha innaffiato {x}', 'soaked {x}'], h: ['{x} è fradici{x:o/a}', '{x} is soaked'] },
  colla: { e: '🍯', n: ['Incolla', 'Glue'], q: ['ha incollato {x}', 'glued {x}'], h: ['{x} resta incollat{x:o/a}', '{x} is stuck'] },
  fuoco: { e: '🎆', n: ['Accendi', 'Light up'], q: ['ha acceso {x}', 'lit up {x}'], h: ['{x} fa scintille', '{x} throws sparks'] },
  doppio: { e: '👯', n: ['Clona', 'Clone'], q: ['ha clonato {x}', 'cloned {x}'], h: ['Ora ce ne sono DUE: {x} e {y}', 'Now there are TWO: {x} and {y}'] },
  sposta: { e: '💨', n: ['Teletrasporta', 'Teleport'], q: ['ha spostato {x} {r}', 'dumped {x} {r}'], h: ['{x} si ritrova {r}', '{x} ends up {r}'], room: true },
};
export const FIXES = {
  sistema: { e: '🧯', n: ['Sistema', 'Fix'], d: ['Torna normale. E per questo turno è blindato.', 'Back to normal. Untouchable this round.'], c: 2, h: ['Qualcuno rimette in riga {x}', 'Someone straightens out {x}'] },
  accompagna: { e: '🚪', n: ['Sposta', 'Move'], d: ['Fuori dai piedi, in un\'altra stanza.', 'Out of the way, into another room.'], c: 1, room: true, h: ['{x} viene accompagnat{x:o/a} {r}', '{x} gets escorted out. Now {r}'] },
  insabbia: { e: '🧹', n: ['Insabbia', 'Cover up'], d: ['Sparisce subito. Tornerà. Peggio.', 'Gone. For now. It comes back worse.'], c: 1, h: ['{x}? Mai vist{x:o/a}.', '{x}? Never heard of it.'], q: ['ha insabbiato {x}', 'covered up {x}'] },
  occhio: { e: '😌', n: ['Lascia correre', 'Let it slide'], d: ['Recuperi pazienza. La dignità no.', 'You regain patience. Not dignity.'], c: -2, h: ['Un adulto ha visto {x}. E ha versato altro vino.', 'An adult saw {x}. And poured more wine.'] },
  colpa: { e: '👉', n: ['Incastra', 'Frame'], d: ['Semini una prova falsa contro qualcuno.', 'Plant fake evidence on someone.'], c: 1, player: true, h: ['Spunta una prova molto sospetta', 'Suspicious evidence turns up'] },
};
// [icona, sul tasto, nel titolo, voce bambini "{r} …"]
export const EFFECTS = {
  bagnato: ['🌊', ['allaga tutto', 'floods it all'], ['si nuota', 'it\'s a pool now']], fuoco: ['🔥', ['fa scintille', 'throws sparks'], ['volano scintille', 'sparks everywhere']], vola: ['🎈', ['spegne la gravità', 'kills gravity'], ['la gravità si è licenziata', 'gravity just quit']],
  balla: ['🪩', ['fa ballare tutti', 'makes all dance'], ['si balla, volenti o no', 'everybody dances, like it or not']], libero: ['🌀', ['scatena tutti', 'unleashes all'], ['è evasione di massa', 'it\'s a full prison break']], gelo: ['🧊', ['congela tutto', 'freezes it all'], ['si gela', 'it\'s the ice age']],
  gigante: ['🐘', ['gonfia tutto', 'supersizes all'], ['sono tutti giganti', 'everyone\'s a giant']], sonno: ['💤', ['stende tutti', 'knocks all out'], ['russano tutti', 'everyone\'s snoring']], colla: ['🍯', ['incolla tutto', 'glues it all'], ['non si stacca più nessuno', 'nobody\'s going anywhere']],
};
export const PROMPTS = {
  creatura: { em: ['🦌', '🐧', '🦙', '🐔', '🐉', '🦝', '🐙', '👾', '🦖', '🦂', '🐺', '🦈'], ex: [['la renna latitante', 'the fugitive reindeer'], ['il pinguino avvocato', 'the lawyer penguin'], ['il lama con precedenti', 'the llama with a record'], ['la gallina vendicativa', 'the vengeful chicken'], ['il drago in pausa', 'the off-duty dragon'], ['il procione ladro', 'the kleptomaniac raccoon'], ['la capra polemica', 'the argumentative goat'], ['il polpo ricattatore', 'the blackmailing octopus']] },
  ospite: { em: ['👵', '🧔', '🤵', '🧙', '🕵️', '🤡', '🧟', '👮', '👽', '🧛', '👑', '🥷'], ex: [['zio Gerardo', 'uncle Gerald'], ['la prozia spiona', 'the nosy great-aunt'], ['il vicino lagnoso', 'the whiny neighbour'], ['l\'ex di qualcuno', 'somebody\'s ex'], ['il sindaco', 'the mayor'], ['il dentista di famiglia', 'the family dentist'], ['la preside', 'the headmistress'], ['il cugino influencer', 'the influencer cousin']] },
  oggetto: { em: ['🏺', '🎄', '📺', '🎁', '🪆', '🎺', '🖼️', '💡', '🚽', '💣', '🎩', '🤖'], ex: [['il vaso della nonna', 'grandma\'s vase'], ['il regalo riciclato', 'the re-gifted gift'], ['il presepe di cristallo', 'the crystal nativity'], ['il joystick sacro', 'the sacred joystick'], ['il diario segreto', 'the secret diary'], ['il servizio buono', 'the good china'], ['il quadro inquietante', 'the creepy portrait'], ['il pacco che ticchetta', 'the ticking parcel']] },
  cibo: { em: ['🍗', '🍝', '🎂', '🐟', '🍲', '🥧', '🧀', '🍮', '🍕', '🥦', '🌶️', '🍫'], ex: [['il cotechino radioattivo', 'the radioactive sausage'], ['la lasagna infinita', 'the endless lasagna'], ['il pandoro scaduto', 'the expired pandoro'], ['il capitone vivo', 'the live eel'], ['la gelatina sospetta', 'the suspicious jelly'], ['il timballo segreto', 'the classified casserole'], ['il tacchino permaloso', 'the passive-aggressive turkey'], ['la zuppa di ieri', 'yesterday\'s soup']] },
};
export const DISASTERS = [['la rissa per il telecomando', 'the remote control brawl'], ['la pioggia di brodo', 'the broth storm'], ['il karaoke obbligatorio', 'the mandatory karaoke'], ['la valanga di cappotti', 'the coat avalanche'], ['il gruppo WhatsApp di famiglia', 'the family group chat'], ['la rivolta dei tovaglioli', 'the napkin uprising'], ['la domanda sul fidanzato', 'the «still single?» question'], ['la fuga dello spumante', 'the great prosecco escape'], ['il blackout di mezzanotte', 'the midnight blackout'], ['la tombola truccata', 'the rigged bingo']];
export const EVENTS = [
  ['🔔', ['Bussano. Tre colpi. Nessuno apra. Anzi, apriamo.', 'Three knocks. Nobody open it. Actually, open it.'], ['Suonano. Fingersi morti non funziona più.', 'Doorbell. Playing dead has stopped working.']],
  ['💡', ['Le luci lampeggiano. È il segnale, banda.', 'The lights are flickering. That\'s the signal, crew.'], ['Le luci lampeggiano. L\'elettricista è «quasi arrivato» da martedì.', 'The lights are flickering. The electrician\'s been «five minutes away» since Tuesday.']],
  ['🎶', ['Musica dal soffitto. Qualcuno festeggia senza di noi.', 'Music from the ceiling. Someone\'s partying without us.'], ['Musica dal soffitto. Sopra non abita nessuno.', 'Music from upstairs. We don\'t have an upstairs.']],
  ['📦', ['È arrivato un pacco. Ringhia.', 'A parcel just arrived. It growls.'], ['È arrivato un pacco. Mittente: noi. Tra dieci anni.', 'A parcel arrived. Sender: us. Ten years from now.']],
  ['🌨️', ['Nevica DENTRO. Era ora.', 'It\'s snowing INSIDE. Finally.'], ['Nevica dentro. L\'assicurazione ride ancora.', 'It\'s snowing inside. The insurance guy is still laughing.']],
  ['📞', ['Numero sconosciuto. Conosce i vostri nomi in codice.', 'Unknown number. It knows your code names.'], ['Ha chiamato il condominio. Ha solo respirato.', 'The neighbours called. They just breathed.']],
  ['👣', ['Impronte fresche verso {r.nome}. Seguiamole.', 'Fresh footprints near {r.nome}. Follow them.'], ['Impronte {r}. Avevo appena lavato. APPENA.', 'Footprints {r}. I had JUST mopped.']],
  ['🥁', ['Tamburi. O è la guerra o è il dolce.', 'Drums. It\'s either war or dessert.'], ['È l\'ora del discorso dello zio. Uscite bloccate.', 'Time for uncle\'s speech. All exits are blocked.']],
  ['🕯️', ['Una candela ha appena fatto l\'occhiolino. A te.', 'A candle just winked. At you.'], ['Una candela mi guarda. Ha ragione lei.', 'A candle is judging me. It has a point.']],
];
export const MISSION_ST = {
  vola: [['{x} ha chiuso con il pavimento. In aria!', '{x} is done with floors. Launch it!']],
  gigante: [['{x} vuole rispetto. Fall{x:o/a} ENORME.', '{x} wants respect. Make it HUGE.']],
  balla: [['Festa morta. Solo {x} può salvarla: fall{x:o/a} ballare.', 'This party\'s dead. Make {x} dance.']],
  libero: [['{x} ha scontato la pena. Fatel{x:o/a} evadere.', '{x} has done its time. Break it out.']],
  sonno: [['{x} sa troppo. Mettetel{x:o/a} KO.', '{x} knows too much. Knock it out.']],
  bagnato: [['{x} se la tira. Doccia fredda.', '{x} is acting way too cool. Cold shower.']],
  gelo: [['{x} scotta. Congelate le prove.', '{x} is hot evidence. Freeze it.']],
  amore: [['{x} odia tutti. Rovinate{x:gli/le} la reputazione: cotta fatale.', '{x} hates everyone. Ruin that reputation: fatal crush.']],
};
export const MISSION_ROOM = [['Portate {x} {r}. Niente domande, niente testimoni.', 'Get {x} {r}. No questions, no witnesses.']];
export const COVER = {
  contro: ['La banda dei piccoli punta a uno di questi. Quale?', 'The kids are after one of these. Which one?'],
  vola: ['Sotto {x} c\'è una macchia inspiegabile. Tenet{x:elo/ela} per aria.', 'There\'s a stain under {x} we can\'t explain. Keep it airborne.'], gigante: ['Hai detto a tutti che {x} è «enorme». Rendilo vero.', 'You told everyone {x} is «massive». Make it true.'], balla: ['Lo zio attacca con la politica. Serve {x} che balla. ORA.', 'Uncle\'s starting on politics. Get {x} dancing. NOW.'], libero: ['{x} deve sparire prima che faccia domande. Evasione.', '{x} has to vanish before it starts asking questions.'],
  gelo: ['{x} si può rivendere. Ma solo se resta surgelat{x:o/a}.', '{x} has resale value. But only frozen.'], amore: ['{x} ha il muso da ore. Trovate{x:gli/le} qualcuno.', '{x} has been sulking for hours. Find it a date.'], sonno: ['{x} sta raccontando le vacanze. Mettetel{x:o/a} a dormire.', '{x} is on holiday-story number nine. Put it to sleep.'], bagnato: ['{x} ha del sugo addosso. Prima che lo vedano: acqua.', '{x} is covered in sauce. Rinse it before anyone sees.'],
  room: ['{x} dov\'è adesso è una prova. Spostate tutto {r}.', '{x} is evidence where it is now. Get it {r}.'],
};
export const TABLE = {
  bambino: [['Fai dire a un adulto «non lo so»', 'Get an adult to say "I don\'t know"'], ['Fai ridere qualcuno senza dire una parola', 'Make someone laugh without a word'], ['Fatti raccontare la peggiore figuraccia di un adulto', 'Get an adult to tell you their worst blunder'], ['Fai brindare tutti a una cosa assurda', 'Make everyone toast something absurd'], ['Fai finire un tovagliolo in testa a qualcuno', 'Get a napkin onto someone\'s head'], ['Fai cantare qualcuno per due secondi', 'Get someone to sing for two seconds'], ['Convinci qualcuno che hai le prove', 'Convince someone you have proof'], ['Chiedi «sei proprio sicuro?» finché qualcuno crolla', 'Keep asking "are you sure?" until someone cracks'], ['Fai scambiare di posto due persone', 'Get two people to swap seats'], ['Fissa un adulto finché distoglie lo sguardo', 'Stare at an adult until they look away']],
  adulto: [['Fai dire a qualcuno «è colpa mia»', 'Get someone to say "it\'s my fault"'], ['Infila «a norma di legge» in una frase, da insospettabile', 'Slip "legally speaking" into a sentence, casually'], ['Fai un complimento serissimo a una forchetta', 'Pay a fork a very sincere compliment'], ['Fai dire «ai miei tempi» a chi è più grande di te', 'Get someone older to say "back in my day"'], ['Fai alzare qualcuno da tavola con una scusa pessima', 'Get someone to leave the table with a terrible excuse'], ['Accusa qualcuno in silenzio, solo con gli occhi', 'Accuse someone silently, eyes only'], ['Bisbiglia qualcosa al vicino, poi fissate la stessa persona', 'Whisper to your neighbour, then both stare at the same person'], ['Fai fare un brindisi a chi parla di meno', 'Get the quietest person to make a toast'], ['Fai ammettere a un bambino una cosa che non sapevi', 'Get a kid to confess something you didn\'t know'], ['Racconta il tuo peggior regalo in dieci secondi', 'Describe your worst present ever in ten seconds']],
};
export const PENANCE = [['Difenditi come {x} in tribunale.', 'Defend yourself as if you were {x} in court.'], ['Chiedi scusa {x.a} in diretta TV.', 'Apologise to {x} live on TV.'], ['Imita {x} finché qualcuno ride.', 'Impersonate {x} until someone laughs.'], ['Versa da bere al vicino come un maggiordomo che lo disprezza.', 'Pour your neighbour a drink like a butler who despises them.'], ['Fai un brindisi velenoso a chi ti ha accusato.', 'Give a venomous toast to whoever accused you.'], ['Parla come {x} fino al prossimo turno.', 'Talk like {x} until next round.'], ['Canta «Tanti auguri» come una minaccia.', 'Sing Happy Birthday like it\'s a threat.'], ['Confessa tutto usando solo le mani.', 'Confess everything using only your hands.']];
export const EXCUSES = [['Ero sotto il tavolo. Per lavoro.', 'I was under the table. For work.'], ['Ho un alibi. È il pandoro.', 'I have an alibi. It\'s the cake.'], ['Chiedetelo a chi sta sorridendo.', 'Ask whoever\'s smiling.'], ['Non parlo senza il mio pinguino avvocato.', 'Not a word without my lawyer.'], ['Bella domanda. Tu dov\'eri?', 'Great question. Where were YOU?']];
export const LURES = [
  ['📞', ['NONNA ti sta chiamando. Di nuovo.', 'GRANDMA is calling. Again.'], ['Rispondi', 'Answer']], ['🔋', ['Batteria 1%', 'Battery 1%'], ['Salvami', 'Save me']], ['👀', ['Qualcuno ha visto la tua cronologia', 'Someone saw your search history'], ['Cancella', 'Delete it']], ['🦟', ['Zanzara. Sullo schermo.', 'Mosquito. On your screen.'], ['Falla fuori', 'Get it']],
  ['🍪', ['Accetta tutti i cookie?', 'Accept all cookies?'], ['Rifiuta', 'Reject']], ['📸', ['Pubblico la tua foto peggiore tra 3…', 'Posting your worst photo in 3…'], ['FERMA', 'STOP']], ['🤫', ['Dai. Non se ne accorge nessuno.', 'Go on. Nobody\'s looking.'], ['Tocca', 'Touch']], ['💬', ['Stanno parlando di te nell\'altra chat', 'They\'re talking about you in the other chat'], ['Leggi', 'Read']], ['🚫', ['Sei troppo furbo per questo tasto', 'You\'re too smart for this button'], ['Dimostralo', 'Prove it']],
];
export const MAGIC = { vola: ['🎈', ['fa volare', 'launches']], gigante: ['🐘', ['gonfia', 'supersizes']], balla: ['🪩', ['fa ballare', 'makes dance']], libero: ['🌀', ['scatena', 'unleashes']], gelo: ['🧊', ['congela', 'freezes']], sonno: ['💤', ['stende', 'knocks out']], bagnato: ['💦', ['bagna', 'soaks']], colla: ['🍯', ['incolla', 'glues']], fuoco: ['🎆', ['accende', 'ignites']], amore: ['💘', ['innamora', 'smites']] };
export const MAGIC_EM = ['🪄', '👁️', '🧨', '🕶️', '🎤', '🧂', '📱', '🗿', '🦂', '💅', '⚡', '🃏'];
export const MAGIC_EX = [['lo sguardo della nonna', 'grandma\'s death stare'], ['il silenzio imbarazzante', 'the awkward silence'], ['il brindisi velenoso', 'the venomous toast'], ['l\'audio da sette minuti', 'the seven-minute voice note'], ['la scusa perfetta', 'the perfect excuse'], ['lo screenshot compromettente', 'the incriminating screenshot'], ['il complimento falso', 'the backhanded compliment'], ['il sopracciglio alzato', 'the raised eyebrow'], ['la battuta dello zio', 'the uncle joke'], ['il «dobbiamo parlare»', 'the «we need to talk»']];
export const WORDS = [['mia zia', 'my aunt'], ['il regolamento', 'the rulebook'], ['un calzino', 'a sock'], ['la Finlandia', 'Finland'], ['il commercialista', 'the accountant'], ['un complotto', 'a conspiracy'], ['la polizia', 'the police'], ['un ananas', 'a pineapple']];

// Ogni nome pronto ha la sua faccia
export const FACES = {'creatura': ['🦌', '🐧', '🦙', '🐔', '🐉', '🦝', '🐐', '🐙'], 'ospite': ['🧔', '👵', '😠', '💔', '🤵', '🦷', '👩\u200d🏫', '🤳'], 'oggetto': ['🏺', '🎁', '🔮', '🎮', '📔', '🍶', '🖼️', '📦'], 'cibo': ['🌭', '🥮', '🍞', '🐟', '🍮', '🥘', '🦃', '🍲']};

// Le carte: un gesto, un bersaglio. f = forza (quanto brucia o spegne, e quanto ci si fa notare), l = scritta, q = accusa, h = titolo
export const CARDS = {
  libero: [2, 'Scatena {x}|Unleash {x}'], vola: [1, 'Lancia {x}|Launch {x}'], gigante: [2, 'Gonfia {x}|Supersize {x}'], balla: [1, 'Fai ballare {x}|Make {x} dance'], gelo: [1, 'Congela {x}|Freeze {x}'],
  sonno: [1, 'Stendi {x}|Knock out {x}'], bagnato: [2, 'Innaffia {x}|Soak {x}'], colla: [1, 'Incolla {x}|Glue {x}'], fuoco: [3, 'Accendi {x}|Light up {x}'], doppio: [2, 'Clona {x}|Clone {x}'],
  rompi: [3, 'Spacca {x}|Smash {x}', '🔨', 'ha spaccato {x}|smashed {x}', '{x} va in mille pezzi|{x} is in a thousand pieces'], mangia: [3, 'Mangia {x}|Eat {x}', '😋', 'ha mangiato {x}|ate {x}', 'Gnam. Addio, {x}|Gulp. Goodbye, {x}'],
  sistema: [2, 'Sistema {x}|Fix {x}', '🧯', '', '{x} torna al suo posto|{x} is back in line'], insabbia: [3, 'Insabbia {x}|Hide {x}', '🧹', 'ha insabbiato {x}|covered up {x}', '{x}? Mai vist{x:o/a}|{x}? Never heard of it'],
  ripara: [2, 'Ripara {x}|Repair {x}', '🩹', '', '{x} è come nuov{x:o/a}. Quasi|{x} is good as new. Almost'], fuori: [1, 'Chiudi fuori {x}|Lock out {x}', '🚪', 'ha chiuso fuori {x}|locked out {x}', '{x} resta fuori|{x} is locked out'],
};
