// Personaggi di Natale: uno a testa, una sola abilità, una sola volta a partita. n nome, b battuta, ab abilità
export const ABIL = {
  miccia: ['💣', ['Brucia la miccia', 'Burn the fuse']], allunga: ['🧵', ['Allunga la miccia', 'Stretch the fuse']], annullaA: ['🙅', ['Blocca un adulto', 'Block an adult']], annullaB: ['🙅', ['Blocca un bambino', 'Block a kid']],
  scudo: ['🫥', ['Se ti accusano, paga un altro', 'If accused, someone else pays']], ladra: ['🫳', ['Ruba un punto a chi vince', 'Steal a point from the leader']], scambio: ['🔀', ['Scambia i bersagli degli altri', 'Swap everyone\'s targets']],
  bis: ['✌️', ['Fai due disastri a caso', 'Cause two random disasters']], video: ['📹', ['Fai la spia su qualcuno', 'Rat someone out']],
};
export const MOODS = { arrabbiato: ['😡', ['Arrabbiato', 'Angry']], contento: ['😁', ['Contento', 'Happy']], carico: ['🤪', ['Carico', 'Wired']], assonnato: ['😴', ['Assonnato', 'Sleepy']], dispettoso: ['😈', ['Dispettoso', 'Sneaky']], annoiato: ['🙄', ['Annoiato', 'Bored']] };
const r = (e, n, b, ab, m) => ({ e, n, b, ab, m });
export const ROLES_X = {
  vulcano: r('🌋', ['Vulcano in Pigiama', 'Volcano in Pyjamas'], ['Non sono arrabbiato. SONO CALMISSIMO.', 'I\'m not angry. I\'M VERY CALM.'], 'miccia', 'arrabbiato'),
  porte: r('🚪', ['Campione di Porte Sbattute', 'Door-Slamming Champion'], ['La porta ha iniziato per prima.', 'The door started it.'], 'annullaA', 'arrabbiato'),
  buono: r('😇', ['Troppo Buono, Sospetto', 'Suspiciously Well-Behaved'], ['Ho anche apparecchiato. Fatevi una domanda.', 'I even set the table. Ask yourself why.'], 'scudo', 'contento'),
  recita: r('🎤', ['Recita a Sorpresa', 'Surprise Recital'], ['Sono quarantadue strofe. Sedetevi.', 'It\'s forty-two verses. Sit down.'], 'bis', 'contento'),
  freni: r('🚀', ['Senza Freni', 'No Brakes'], ['Nove torroncini. Sento i colori.', 'Nine candies. I can hear colours.'], 'miccia', 'carico'),
  molla: r('🦘', ['Divano Olimpionico', 'Sofa Olympian'], ['Era già rotto. Quasi.', 'It was already broken. Almost.'], 'bis', 'carico'),
  zombie: r('🧟', ['Zombie del Cenone', 'Dinner Zombie'], ['Sbadiglio io, crollate voi.', 'I yawn, you drop.'], 'annullaA', 'assonnato'),
  sonnambulo: r('🥱', ['Sonnambulo Professionista', 'Professional Sleepwalker'], ['Dormivo. Ho testimoni. Dormivano.', 'I was asleep. I have witnesses. Also asleep.'], 'scudo', 'assonnato'),
  mente: r('🕶️', ['Mente Criminale', 'Criminal Mastermind'], ['Io non tocco niente. Io delego.', 'I touch nothing. I delegate.'], 'scambio', 'dispettoso'),
  calze: r('🧦', ['Ladro di Calze', 'Stocking Thief'], ['Era per terra. Dentro la tua calza.', 'It was on the floor. Inside your stocking.'], 'ladra', 'dispettoso'),
  noia: r('👀', ['Spia per Noia', 'Spy Out of Boredom'], ['Non avevo di meglio da fare. Ora so tutto.', 'I had nothing better to do. Now I know everything.'], 'video', 'annoiato'),
  quando: r('⏰', ['«Quando si apre?»', '"Can We Open Them Yet?"'], ['Lo chiedo solo ogni quattro minuti.', 'I only ask every four minutes.'], 'annullaA', 'annoiato'),
  ricicla: r('🎁', ['Ricicla-Regali', 'The Re-Gifter'], ['L\'ho visto e ho pensato a te. Nel 2019.', 'Saw it and thought of you. In 2019.'], 'ladra'),
  fidanzato: r('💍', ['«E il fidanzato?»', '"So, Seeing Anyone?"'], ['Chiedo. Non giudico. Giudico.', 'Just asking. Not judging. Judging.'], 'video'),
  dieta: r('🥗', ['A Dieta dal 7 Gennaio', 'Diet Starts in January'], ['Solo un assaggio. Di tutto. Due volte.', 'Just a taste. Of everything. Twice.'], 'ladra'),
  regista: r('📹', ['Filma Tutto', 'Films Everything'], ['Rifatelo, ma spontanei.', 'Do it again, but natural.'], 'video'),
  chef: r('👨‍🍳', ['Fuori dalla Mia Cucina', 'Out of My Kitchen'], ['Faccio da me. Poi ve lo rinfaccio.', 'I\'ll do it myself. You\'ll hear about it.'], 'annullaB'),
  divano: r('🛋️', ['Dorme dalle Tre', 'Asleep Since Three'], ['Non dormo. Riposo gli occhi. Dal 1998.', 'Not asleep. Resting my eyes. Since 1998.'], 'scudo'),
  conto: r('🧾', ['Divide il Conto al Centesimo', 'Splits the Bill to the Cent'], ['Tu hai preso due olive.', 'You had two olives.'], 'ladra'),
  tombola: r('🎲', ['Dittatura della Tombola', 'Bingo Dictator'], ['Le regole le faccio io. Da adesso.', 'I make the rules. Starting now.'], 'scambio'),
  semplice: r('🍝', ['«Quest\'Anno Cose Semplici»', '"Keeping It Simple This Year"'], ['Solo quattordici portate. Stasera.', 'Just fourteen courses. Tonight.'], 'allunga'),
  presto: r('🧥', ['«Noi Andiamo Presto»', '"We Can\'t Stay Long"'], ['Lo dico col cappotto addosso da tre ore.', 'I\'ve been saying it with my coat on for three hours.'], 'scudo'),
  meteo: r('🌡️', ['Vigile del Termostato', 'Thermostat Police'], ['Diciannove gradi. Mettetevi un maglione.', 'Nineteen degrees. Put on a jumper.'], 'annullaB'),
  luci: r('💡', ['Sbroglia le Lucine', 'Untangles the Lights'], ['Ne manca UNA. Nessuno si muova.', 'ONE bulb is out. Nobody move.'], 'allunga'),
};
export const moodRoles = m => Object.keys(ROLES_X).filter(k => ROLES_X[k].m === m);
export const adultRoles = Object.keys(ROLES_X).filter(k => !ROLES_X[k].m);
// Il guaio già in corso: condizione, titolo
export const TROUBLE = {
  fuoco: ['🔥', ['{x} va a fuoco', '{x} is on fire']], libero: ['🌀', ['{x} è in fuga', '{x} is on the loose']], gigante: ['🐘', ['{x} non smette di crescere', '{x} won\'t stop growing']],
  bagnato: ['🌊', ['{x} allaga tutto', '{x} is flooding the place']], vola: ['🎈', ['{x} ha preso il volo', '{x} has lift-off']], balla: ['🪩', ['{x} balla sui mobili', '{x} is dancing on the furniture']], colla: ['🍯', ['{x} resta attaccat{x:o/a} a tutto', '{x} is stuck to everything']],
};
