# Guida della progressione

## Economia

Le monete del profilo sono la valuta permanente. Le monete ottenute in partita restano spendibili su cure e potenziamenti durante quello schieramento. A fine partita, la parte non spesa può confluire nel profilo fino a 125 monete. Una partita conclusa aggiunge 18 monete e una vittoria altre 52. Il saldo precedente viene importato al valore originale.

| Fonte | Ricompensa |
| --- | --- |
| Livello di carriera | 20 monete e titoli a soglie prestabilite |
| Avanzamento di prestigio | 200 monete, titolo, emblema e banner |
| Missioni giornaliere e settimanali | 110 PE e 30 monete oppure 360 PE e 95 monete |
| Missioni stagionali ed eventi | 520 PE e 120 monete, con valori dedicati per gli eventi |
| Missioni di fazione, maestria, prestigio, esplorazione | Da 155 a 650 PE e da 25 a 140 monete. I tipi pertinenti assegnano PE arma o reputazione |
| Medaglia | 10 monete, con un titolo quando previsto. Il riepilogo assegna 45 PE per medaglia fino a otto per partita |
| Traguardo maestria | 25 monete e cosmetico ogni cinque livelli |
| Collezione | 25, 45, 70 e 120 monete al 25%, 50%, 75% e 100%. Il completamento aggiunge un banner esclusivo |
| Pass | Ricompense in monete e cosmetici secondo il livello e il percorso |

I prezzi base per rarità sono 80, 120, 180, 260, 380, 520 e 650 monete. Gli articoli del catalogo originale mantengono i propri prezzi base. Le selezioni giornaliere offrono il 10% di sconto e quelle settimanali il 15%, con prevalenza dello sconto maggiore. I pacchetti costano l’80% del totale dei prezzi base degli oggetti mancanti, arrotondato per eccesso. Il preventivo viene ricalcolato alla conferma.

Il primo livello richiede 255 PE, il passaggio dal 99 al 100 ne richiede 1.950 e il percorso completo ne richiede 109.260. Un pass richiede 77.220 PE per il livello 100 e 82.000 PE aggiuntivi per il 150. La maestria dal livello 1 al 50 richiede 27.930 PE per arma. La Leggenda assegna un grado aggiuntivo ogni 5.000 PE oltre il livello 100 al prestigio X. Una carriera di cinque minuti, al 20° posto su 100, con tre eliminazioni e 300 danni, produce circa 600 PE in base alle formule, prima di missioni, medaglie e altri eventi. È un esempio di calcolo. La cadenza reale varia con la prestazione e va misurata su partite complete.

### Stime riproducibili

Il seguente modello pesa tre risultati di Singolo. Per i piazzamenti usa il bonus `ceil(115 × (1 − (piazzamento − 1) / 99)²)`. Il saldo di partita è quanto rimane dopo le spese. Il modello considera partecipazione, sopravvivenza, eliminazioni, danni, piazzamento e vittoria, più il saldo di partita e i premi monetari di fine partita.

| Scenario e peso | Minuti | Arrivo | Eliminazioni | Danni | Saldo partita | PE | Monete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Eliminazione anticipata · 35% | 3 | 55° | 1 | 150 | 20 | 333 | 38 |
| Buona partita · 55% | 5 | 20° | 3 | 300 | 45 | 597 | 63 |
| Vittoria · 10% | 8 | 1° | 8 | 900 | 125 | 1.202 | 195 |

La media ponderata è di circa **565 PE e 67 monete in 4,6 minuti**. I traguardi si stimano dividendo la soglia per la media e arrotondando il numero di partite per eccesso.

| Traguardo | Partite indicative | Tempo in campo |
| --- | ---: | ---: |
| Carriera 100 da livello 1 | 194 | 14 h 52 min |
| Pass 100 da livello 1 | 137 | 10 h 30 min |
| Pass bonus 150 da livello 1 | 282 | 21 h 37 min |
| Maestria 50 con un’arma | 166 | 12 h 44 min |
| Cosmetico raro al prezzo base | 3 | 14 min |
| Cosmetico leggendario al prezzo base | 6 | 28 min |

Per la maestria, lo scenario ipotizza otto colpi a segno, 200 danni, due eliminazioni e 160 secondi d’uso dell’arma, pari a 169 PE per partita. Le soglie sono stime di progetto con i valori configurati. Missioni, medaglie, livello, scoperte e traguardi possono accorciare i tempi. Le prove automatizzate verificano le regole e non misurano il comportamento medio di una popolazione di giocatori.

L’esperienza di sopravvivenza si ferma a 600 secondi per partita. Danni, eliminazioni, assist, boss, rianimazioni, premi di medaglia e monete hanno limiti per schieramento. I segreti e le località assegnano l’esperienza di scoperta la prima volta. Missioni e ricompense hanno una chiave di riscossione. Le sessioni ufficiali di Allenamento e Creativa aggiornano le statistiche della propria modalità senza assegnare premi. Le prove dell’editor sono isolate dal profilo. La modalità Personalizzata deve includere più di una squadra e durare almeno 45 secondi per assegnare premi. Le partite interrotte dalla lobby possono conservare una parte dei progressi già guadagnati. Il piazzamento, la vittoria e i punti Arena richiedono un risultato concluso.

## Aggiungere una stagione

1. Definisci un ID permanente in `ascent-data.js` e aggiungi la configurazione a `seasons` in ordine di data. Indica `name`, `theme`, `description`, colori, `start` incluso e `end` escluso. Usa `Date.UTC(anno, meseDaZero, giorno)`. Mantieni in configurazione le stagioni già pubblicate affinché si possano aprire e riscuotere i loro pass.
2. Inserisci il prezzo virtuale in `premium`, i punti Arena iniziali in `rankReset` e la funzione `xp(livello)` per calcolare il costo del passaggio successivo. Il profilo inizializza il nuovo pass al primo accesso durante la stagione e conserva i progressi delle stagioni archiviate.
3. Definisci `tracks` con livelli consecutivi da 1. Ogni riga usa `{level, free, premium}`. Un premio è `{item: 'id-cosmetico'}` o `{coins: importo}`. Usa `null` per una corsia senza ricompensa, come quella gratuita nei livelli bonus.
4. Definisci `missions` con terne `[metrica, obiettivo, nome]`. Puoi aggiungere un `event` con nome, metrica, obiettivo e monete, e indicare gli oggetti stagionali in `shop`.
5. Verifica le date in **Carriera → Stagioni** e aggiungi un caso alla suite che attraversa la data finale con almeno una ricompensa arretrata.

Le nuove rotazioni seguono il giorno UTC e la settimana UTC con inizio lunedì. La data avanza con l’orologio del dispositivo e conserva l’ultimo giorno registrato per evitare un ritorno accidentale alla rotazione precedente. Un forte salto in avanti dell’orologio può anticipare l’archiviazione sul profilo locale. I salvataggi e l’orologio restano sotto il controllo del dispositivo.

## Aggiungere un cosmetico

Chiama `add(id, categoria, nome, rarità, colori, opzioni)` in `ascent-data.js`. L’ID deve essere univoco e va mantenuto se cambia il testo visibile. Scegli una categoria esistente tra `skin`, `pick`, `glider`, `bag`, `wrap`, `emote`, `elimination`, `trail`, `victory`, `banner`, `emblem`, `title` e `loading`. Fornisci tre colori esadecimali e una rarità numerica da 0 a 6.

- Imposta `source` coerentemente con lo sblocco. Gli articoli con origine `Negozio` entrano nel catalogo a rotazione. Per un articolo stagionale, usa `Negozio stagionale` e aggiungilo a `shop` nella stagione.
- Puoi assegnare `set`, `variantOf`, `weapon` per una mimetica specifica, `icon`, `description`, `animated` per un emblema e `price` per un’eccezione motivata. Inserisci nell’array dei membri ogni oggetto conteggiato nel completamento di un set.
- Collega gli oggetti da ottenere a una ricompensa del pass, a maestria, grado, medaglie, reputazione o prestigio. Controlla l’anteprima nell’armadietto e l’effetto durante la situazione pertinente, per esempio discesa, sprint, eliminazione o vittoria.
- Gli emblemi, i banner e i titoli personalizzano l’identità. Le livree modificano solo il rendering. La schermata cosmetica di schieramento è visibile all’inizio delle modalità con il bus.

## Configurare missioni e ricompense

Le missioni nuove vengono valutate quando la partita viene registrata. Modifica i pool in `ascent-data.js` o le soglie della categoria in `ascent.js`. Usa le metriche aggiornate dalla simulazione, per esempio `games`, `topTen`, `kills`, `damage`, `chests`, `builds`, `vehicleTravel` o `contractsCompleted`. Per una metrica nuova aggiungi prima l’evento a `ascent-match.js` e includilo nel consolidamento in `ascent.js`. Mantieni un obiettivo per metrica in ciascun pool. Gli ID delle missioni includono il periodo e la metrica.

Le medaglie usano `medalGroups` e soglie verificabili. I traguardi di arma sono in `mastery` e le condizioni per categoria in `masteryChallenge`. Un assist richiede almeno 20 danni recenti a un avversario eliminato da un alleato entro 25 secondi. I critici di Frontiera Zero sono moltiplicatori del danno. Il motore attuale non distingue una hitbox della testa. I compagni ricevono cure attraverso gli oggetti che usano, perciò il profilo traccia le rianimazioni effettive della squadra.

## Dati locali e verifiche

Lo schema 3 conserva l’esperienza totale, il saldo, il grado Arena, i cosmetici e gli indici del pass e delle missioni preesistenti. I contatori introdotti con Ascesa cominciano al momento dell’aggiornamento. Alla migrazione si salva una copia originale nella chiave `kairon.frontier.v1.before-ascent`. **Impostazioni → Ripristina backup** usa la copia precedente più recente. Per spostarsi tra cartelle o browser, esporta e importa il profilo JSON. I replay rimangono in un archivio locale distinto e si esportano da **Replay**.

La cronologia conserva 80 partite di Ascesa e mostra sotto di esse le partite già registrate nelle versioni precedenti. L’archivio degli acquisti conserva le ultime 100 operazioni. Le transazioni pubblicano il nuovo saldo e le ricompense solo dopo la scrittura del profilo. Una scheda con dati superati chiede di ricaricare. Il browser può rifiutare la scrittura se lo spazio locale è esaurito o disabilitato. Il riepilogo di una partita conclusa consente di riprovare il salvataggio finché la partita è ancora aperta.
