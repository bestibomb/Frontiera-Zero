# Changelog

## 2.0 Test · Neo Frontiera

- Ridisegnate le tredici località di Kairon con materiali procedurali, coste stratificate, riflessi sull’acqua, architettura 2.5D e punti di riferimento originali. Le planimetrie esistenti ricevono superfici e porte blindate più leggibili.
- Rinnovati sagome, ombre, indicatori di rarità, traccianti, scie dei veicoli e feedback per armi, raccolta, forzieri e strutture danneggiate. I varchi delle pareti costruite corrispondono alle soglie della simulazione.
- Aggiunti zoom a pulsanti, ricentraggio e frecce per la mappa tattica. La carta PNG di Kairon usa lo stesso renderer e mostra le località principali.
- Aggiornati lobby, HUD, menu di progressione, schermate di schieramento e risultati. La lobby include le novità della versione.
- Aggiunti il preset Prestazioni, la preferenza Riduci animazioni e il report diagnostico JSON. La cache del terreno usa fino a 48 blocchi e i tetti hanno un limite di 8 MiB di pixel.
- La 2.0 Test legge lo schema profilo 3 e i salvataggi precedenti tramite la migrazione esistente. L’editor e l’archivio replay mantengono i rispettivi formati.

Consulta il [collaudo della 2.0 Test](VERIFICHE-2.0-TEST.md) per ambiente, risultati e limiti delle misure.

## 1.4 · Intelligenza artificiale e ordini

- Migliorata la ricerca dei bot dopo la perdita di visuale, l’uso delle coperture, la risposta al rumore e il comportamento nei passaggi tra piani.
- Aggiunti otto ordini di squadra, con ruoli di rianimazione, copertura e ritirata dalla tempesta.
- Aggiunte scorciatoie per comandi e allenamento. Le prove della versione sono descritte in [Verifiche del punto 7](VERIFICHE-PUNTO-7.md).

## 1.3 · Ascesa delle Leggende

- Introdotti livello di carriera, PE per evento, riepilogo di fine partita, dieci prestigi volontari e gradi Leggenda Zero oltre il prestigio X. Assist, maestria, esplorazione, boss, segreti, danni e altri contatori provengono dagli eventi della simulazione.
- Aggiunte le stagioni Frattura Dimensionale e Rotta Zenith. Ogni pass ha 100 livelli principali e 50 bonus, percorso gratuito, Premium in monete virtuali, anteprime, riscossione individuale e cumulativa. L’archivio conserva statistiche e ricompense maturate.
- Aggiunte maestria da 1 a 50 per tutte le dieci armi, 75 medaglie e 142 titoli nel catalogo a due stagioni. Nuove ricompense per maestria, reputazione delle tre fazioni, Arena competitiva e completamento delle dieci collezioni.
- Armadietto con anteprima Canvas, ricerca, filtri, preferiti, oggetti nuovi, equipaggiamento casuale e 20 preset. Identità con banner, colore, cornice, emblema, titolo ed effetto. Nuove finiture, scie, animazioni cosmetiche e schermate di schieramento sfruttano il rendering esistente.
- Negozio con rotazioni deterministiche, sconti giornalieri e settimanali, preventivi per pacchetti parzialmente posseduti, conferma e cronologia. Il profilo registra l’intera transazione di acquisto o riscossione prima di aggiornare l’interfaccia.
- Carriera con statistiche per modalità, grafico delle partite, record, cronologia filtrabile e collegamento ai replay disponibili. L’Arena presenta una graduatoria personale locale da Bronzo I a Leggenda, con promozioni, retrocessioni e ricompense stagionali.
- Schema 3 con migrazione dei profili originali e degli schemi 1 e 2, copia prima della migrazione, recupero, validazione e conservazione dei progressi storici. La migrazione conserva anche le coordinate creative oltre i limiti dell’isola 1.1.

### File aggiunti

- `ascent-data.js` contiene cataloghi, curve, stagioni, rarità, prezzi e ricompense.
- `ascent.js` consolida progressione, economia, statistiche e stagioni.
- `ascent-match.js` rileva gli eventi dell’avatar e risolve l’equipaggiamento cosmetico.
- `ascent-ui.js` e `ascent.css` implementano i menu e le anteprime.
- `tests/ascent.js` verifica i nuovi sistemi nel browser.
- `GUIDA-PROGRESSIONE.md` documenta economia, stime e configurazione.

### File aggiornati

- `profile.js`, `index.html` e `game.js` integrano salvataggio, caricamento e menu.
- `match.js`, `combat.js`, `simulation.js` e `frontier.js` integrano registrazione delle partite, eventi di combattimento, movimento ed esplorazione.
- `art.js` e `renderer.js` applicano e disegnano i cosmetici.
- `tests/browser.mjs` e `tests/regression.js` aggiornano il collaudo desktop, le prove touch e la verifica della migrazione.
- `README.md` e `CHANGELOG.md` documentano la versione.

### Collaudo

32 prove superate in Chrome Headless 158 su Windows, partendo da `file://` con un profilo temporaneo. Le 19 verifiche ereditate coprono modalità, combattimento, bot, mappa, costruzioni, veicoli, Operazioni, editor, replay, diagnostica e input. Le 13 verifiche aggiunte coprono cataloghi, migrazione, corruzione, saldo insufficiente, acquisti e riscossioni duplicati, errore di scrittura, due schede, Premium retroattivo, cambio stagione, missioni scadute, prestigio X, telemetria, Arena, preset, cosmetici e navigazione touch a 390 × 844. Tutti gli script hanno superato il controllo sintattico con Node.js 24.

Confronto 1.2 → 1.3 nella stessa suite headless, risoluzione 1280 × 720, rendering software, 100 partecipanti, seed riproducibile e replay disabilitato. Mediana di cinque ripetizioni dopo il riscaldamento.

| Misura | 1.2 · Oltre la Frontiera | 1.3 · Ascesa delle Leggende |
| --- | ---: | ---: |
| Simulazione per passo | 0,175 ms | 0,202 ms |
| Rendering per chiamata | 7,713 ms | 5,573 ms |

### Limiti residui

I profili e il calendario dipendono da dati locali. Le statistiche nuove decorrono dall’aggiornamento. Il motore attuale registra critici, danni e precisione con la risoluzione di combattimento disponibile. I risultati touch provengono dall’emulazione di Chrome. L’autonomia, la fluidità su telefoni fisici e il bilanciamento su molte partite complete restano da misurare.


## 1.2 · Oltre la Frontiera

### Isola e località

- Estesa la griglia del mondo da 15.360 × 15.360 a 17.920 × 17.920 unità. Con un campionamento a passo di 128 unità, la superficie asciutta percorribile aumenta del 36,3%. Il dato include ponti e passerelle e dipende dalla risoluzione del campionamento.
- Rinnovate le nove località principali originali e conservati i sei punti secondari della 1.1. Aggiunti Distretto Neon, Avamposto Polare, Cratere Zero e Stazione Zenith, con nuovi collegamenti e punti minori sulle rotte.
- Distinti i biomi tramite terreno, vegetazione, architettura e segnaletica. Aggiunti lago ghiacciato, caldera e colate, anomalie, fondali recuperabili, fasci del faro, radar e animazioni di acqua ed energia. Tutta la grafica della nuova mappa è generata localmente in Canvas.
- Aggiunta la carta PNG. Atlante e minimappa includono la mappa estesa, i pericoli, le vie principali e gli indicatori esistenti. Quando cambia piano, la minimappa visualizza la relativa planimetria. Gli accessi segreti vengono marcati dopo il passaggio.

### Esplorazione e combattimento

- Tredici livelli esplorabili comprendono sotterranei, gallerie, cabine, stiva, piano superiore e tetto. I punti di transizione conservano la posizione fisica rispetto alla tempesta. Ogni livello gestisce muri, porte, visibilità, proiettili, esplosioni e distribuzione del bottino.
- Porte blindate richiudibili con controllo degli ingombri, generatori e caveau, registri narrativi, banco armi Orione e riparazione a bordo. I depositi protetti assegnano bottino con qualità superiore entro le categorie e rarità già esistenti.
- Accovacciarsi e restare fermi nei cespugli riduce la visibilità a distanza. Lava, anomalia Eco, ghiaccio e acqua influenzano movimento o danni. Le strade nel cratere consentono di evitare il danno della lava.
- Portali con indicazione della destinazione, teleferica di Cime di Rame, tunnel percorribili, collegamenti lacustri, Cargo Ambra e ulteriori veicoli. Alcuni partecipanti controllati dall’IA hanno ruoli di pattuglia Kairon.
- I bot separano bersagli e bottino per piano, aprono porte sul percorso, sfruttano transizioni e puntano alle uscite durante la tempesta. Il grafo stradale include i nuovi collegamenti. Le transizioni tra piani sono supportate dai nuovi replay. I replay 1.1 usano la geometria storica.

### Compatibilità e collaudo eseguito

Diciannove prove riuscite in Chrome Headless 158 su Windows, partendo da `file://` con profilo temporaneo. La suite ha coperto le nove modalità, le Operazioni Kairon, la progressione, l'inventario, costruzioni, veicoli, editor, replay, diagnostica e controller simulato. Le prove dell'espansione hanno controllato generazione, crescita del terreno, collegamenti, accessibilità degli ingressi, porte e caveau, separazione dei proiettili e delle esplosioni, bot indoor, tempesta nei sotterranei, lava, portali, teleferica, officina e salvataggio del piano nei replay. Gli eventi touch di Chrome DevTools hanno verificato joystick e accesso a Cripta Nord a 390 × 844. La carta PNG e la schermata mobile della Cripta sono state ispezionate dopo la generazione. Tutti i file JavaScript hanno superato il controllo sintattico di Node.js 24.

#### Misure comparative

Stessa sessione Chrome Headless, viewport 1280 × 720 con densità 1, 100 partecipanti distribuiti sull’isola, seed ripetibile, preset predefinito e replay spento. Cinque ripetizioni dopo il riscaldamento. Ogni ripetizione misura 180 passi di simulazione e 90 chiamate a Canvas con lettura finale di un pixel.

| Mediana | 1.1 | 1.2 |
| --- | ---: | ---: |
| Simulazione per passo | 0,139 ms | 0,162 ms |
| Rendering per chiamata | 0,794 ms | 0,847 ms |

Queste misure riguardano il carico del test headless. La fluidità su hardware reale e la durata media di partite complete restano da misurare.

### Limiti e verifiche residue

- I piani usano aree 2D separate e punti di transizione. Le costruzioni dei giocatori restano disponibili sulla superficie. L'editor personalizza la superficie dell'isola ufficiale.
- L'IA usa il grafo stradale, collegamenti nominati e aggiramento locale. Il collaudo copre percorsi rappresentativi. Il comportamento nei combattimenti e le combinazioni di ostacoli dinamici richiedono altre partite complete.
- I replay registrano il piano dell'attore e mantengono i limiti di campionamento della 1.1. Porte, distruzione e bottino dinamico seguono la ricostruzione statica del livello.
- Restano da verificare bilanciamento e distribuzioni statistiche del bottino su più partite, Safari, Firefox, controller fisici e dispositivi mobili reali. Le dotazioni grafiche sono procedurali e riusano la scala degli sprite originali.

## 1.1

### Nuove funzioni

- Impostazioni grafiche persistenti con quattro preset, configurazione personalizzata, limite FPS, contatore e risparmio energetico.
- Rimappatura della tastiera con rilevamento dei conflitti, modifica della sensibilità del mouse e delle preferenze touch, rilevamento del dispositivo e controller tramite Gamepad API. Esc resta il comando di pausa e chiusura dei menu.
- Esportazione e importazione del profilo, migrazione dallo schema storico, backup locale, recupero e conferma delle operazioni che sostituiscono i progressi.
- Replay campionati con eventi ed eliminazioni, timeline, velocità, pausa, visuali libera, giocatore e bot, esportazione ed eliminazione. Il budget limita la memoria della finestra di registrazione e l'archivio persistente.
- Editor con terreno, strade, corsi d'acqua, edifici, decorazioni, spawn, bottino, veicoli, boss, ricognitori e località. Selezione, spostamento, proprietà, duplicazione, cancellazione, undo/redo e scambio JSON. Partite di prova in Allenamento e Battle Royale.
- Diagnostica disattivata all'avvio con overlay Canvas, hitbox, ostacoli, itinerari dei bot, tempi, coordinate, conteggi, log e verifiche rapide.

### Architettura e prestazioni

- Divisi i componenti di partita, combattimento, simulazione, rendering, input e menu. Separati i cataloghi dal profilo e dalle strutture dati.
- Ciclo `requestAnimationFrame` con simulazione a 60 Hz, accumulatore limitato e presentazione con frequenza indipendente.
- Riutilizzo dei contenitori nella griglia spaziale e ricerca diretta della prima collisione. Movimento sugli assi con le verifiche geometriche originali. Una sola scansione dei partecipanti per verificare la conclusione della partita.
- Uso delle griglie per il culling di edifici, oggetti e bottino. Nuova cache a risoluzione ridotta per le inquadrature ampie. Riuso dei pool per proiettili ed effetti.
- Cache limitata dei percorsi tra nodi stradali. Le decisioni dei bot conservano i tempi basati sulla distanza già presenti.

### Correzioni

- Profili incompleti con impostazioni annidate caricano i valori predefiniti mancanti e conservano i progressi validi.
- Testo della cronologia del profilo renderizzato come testo anche quando contiene caratteri HTML.
- Il ritorno a una scheda sospesa azzera il debito di simulazione. La perdita del focus rilascia gli input e mette in pausa anche con l'inventario aperto.
- Le indicazioni in mappa e HUD seguono le associazioni correnti. Il rilascio del controller azzera lo stato degli stick e dei pulsanti.
- I segmenti di terreno di lunghezza zero mantengono una maschera circolare coerente con la larghezza dello strumento.

### Collaudo eseguito

Il collaudo ha completato **14 gruppi di prove** in Chrome Headless 158 su Windows, partendo da `file://` con un profilo temporaneo. Tutti i file JavaScript hanno superato anche il controllo di sintassi di Node.js 24.

- Avvio offline, nove modalità, logica dei bot, taglia, ricognizione contesa e scadenza delle Operazioni di Kairon.
- Movimento e ostacoli, passaggio dalla porta di un muro modificato, raccolta, inventario, proiettili, danno, tempesta, veicoli e accredito singolo delle ricompense.
- Migrazione dei dati storici, recupero del backup, esportazione e importazione del profilo dai comandi, preset, rimappatura e conflitti.
- Salvataggio e caricamento mappe, effetti di terreno e strade, spawn, boss, NPC, edifici, bottino, veicoli e annullamento delle modifiche, con progressione isolata.
- Replay con evento di eliminazione, limiti di memoria, visuali, velocità, pausa e timeline. Diagnostica attiva, pausa della simulazione e ripresa.
- Ingresso controller con Gamepad API simulata, zona morta e pausa. Joystick touch controllato con eventi di Chrome DevTools a 390 × 844. Pannelli dell'editor desktop e delle impostazioni mobile ispezionati con schermate.

#### Misure comparative

Stessa sessione di Chrome Headless su Windows, viewport 1280 × 720 con densità 1, 100 partecipanti distribuiti sull'isola dopo lo schieramento, seed ripetibile, preset predefinito e replay spento. Per ciascuna versione sono state misurate cinque ripetizioni dopo il riscaldamento. Ogni ripetizione esegue 180 passi di simulazione da 1/60 s e 90 chiamate a Canvas con lettura finale di un pixel.

| Mediana | Originale | 1.1 |
| --- | ---: | ---: |
| Simulazione per passo | 0,204 ms | 0,178 ms |
| Rendering per chiamata | 0,964 ms | 0,947 ms |

Le misure sono limitate a questo scenario e mostrano variabilità tra le ripetizioni. I tempi Canvas misurano il lavoro del test headless. Il frame rate effettivo in una partita visibile resta da verificare su hardware differenti.

### Limiti e verifiche residue

- I replay sono ricostruzioni visive. Le posizioni degli attori sono interpolate tra campioni e i veicoli sono campionati. Il replay non replica proiettili, bottino dinamico, distruzione degli oggetti di scenario o ogni animazione. Vengono campionate fino a 180 costruzioni attive per fotogramma.
- L'editor sovrappone gli elementi personalizzati all'isola ufficiale. Selezione, modifica e cancellazione si applicano agli elementi creati nell'editor. L'ultima posizione del boss inserita nella mappa determina il punto del Custode Solare. I ricognitori possono offrire operazioni nella prova Battle Royale, secondo le regole originali.
- Il profilo, le mappe e i replay dipendono dalla quota di archiviazione e dalle regole del browser per `file://`. I relativi JSON consentono il trasferimento di profili e mappe. Le esportazioni replay sono consultabili come dati, mentre il lettore integrato usa l'archivio locale.
- Restano da verificare Firefox, Safari e altri browser, un controller fisico, dispositivi mobili reali, il bilanciamento su più partite complete e il frame rate su diverse configurazioni hardware.
