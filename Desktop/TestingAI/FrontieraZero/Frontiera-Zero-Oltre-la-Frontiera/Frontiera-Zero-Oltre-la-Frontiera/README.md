# Frontiera Zero 1.2 · Oltre la Frontiera

Frontiera Zero è un Battle Royale 2D offline per browser. L'isola di Kairon ospita bot, costruzioni, veicoli, bottino, Operazioni e progressione locale.

## Avvio

Estrai tutto lo ZIP in una cartella, apri `index.html` in un browser moderno e premi **Gioca**. Il gioco usa i file inclusi in `assets/` e funziona da `file://` oppure su un hosting statico. Per giocare bastano il browser e i file estratti.

**Comandi** mostra le associazioni correnti. Per impostazione iniziale usa **WASD** per muoverti, **Spazio** per lanciarti o saltare, **E** per interagire, **Tab** per lo zaino, **M** per la mappa ed **Esc** per la pausa. Puoi cambiare le associazioni, le preferenze touch, la sensibilità del mouse e la zona morta del controller. I controller con mappatura standard usano lo stick sinistro per muoversi, il destro per mirare e **Start** per la pausa.

## Esplorare Oltre la Frontiera

Apri la [carta dell'isola](mappa-oltre-la-frontiera.png) o seleziona **Esplora la mappa** dalla lobby. Le quattro nuove località sono segnate in ciano. In partita la mappa mostra il cerchio della tempesta, le Operazioni attive e i marcatori. Sottoterra e ai piani alti la minimappa passa alla planimetria del livello. Usa lo zoom della mappa tattica per leggere i punti secondari. I passaggi segreti restano da scoprire sul campo.

- **Cambia livello con Usa.** Bot, combattimento e bottino seguono il piano attivo. Le porte blindate si possono aprire e richiudere. In un caveau protetto, aziona prima il generatore. La tempesta continua a colpire secondo la proiezione del cerchio sulla superficie.
- **Muoviti tra le regioni.** Ponti, pontili, barche, tunnel, portali e teleferiche hanno percorsi utilizzabili. Prima di attivare un collegamento puoi leggere la destinazione. L'acqua rallenta chi nuota e il ghiaccio trattiene per un istante la direzione del movimento. A Cratere Zero usa la passerella centrale o la via perimetrale.
- **Scegli equipaggiamento e riparo.** Accovacciati e resta fermo nei cespugli della Selva per ridurre la visibilità a distanza. Raggiungi i forzieri delle strutture o i depositi avanzati. Alle Officine Orione il banco potenzia l'arma attiva per 15 monete di partita. Avvicinati all'officina a bordo del veicolo per ripristinare fino a 150 punti di integrità con 15 unità di metallo.
- **Segui gli indizi di Kairon.** I registri disseminati nelle strutture raccontano la provenienza dei campioni, l'incidente geotermico e il destino del progetto Zenith.

La [guida alle località](LOCALITA.md) riassume gli itinerari e le caratteristiche delle 13 località principali.

## Preferenze e dati locali

- **Grafica.** I preset impostano ombre, particelle, meteo, illuminazione, animazioni, decorazioni e risoluzione. La risoluzione è un limite alla densità del Canvas. Il limite FPS riguarda il rendering. Il risparmio energetico limita il rendering a 30 FPS e riduce la risoluzione. Il pannello sviluppatore mostra i tempi per fotogramma, le entità e il log degli errori. Le verifiche diagnostiche si aprono da Impostazioni o dalla pausa.
- **Profilo.** Aprendo l'aggiornamento nello stesso percorso o sotto la stessa origine del profilo precedente, il gioco legge il salvataggio esistente e lo migra allo schema 2. Il browser gestisce la disponibilità e l'isolamento dello spazio locale. Per trasferire i progressi tra browser, percorsi o origini, usa **Impostazioni → Esporta profilo**, poi **Importa profilo**. L'importazione legge il profilo JSON originale e i profili con schema 1 o 2. L'ultimo profilo valido precedente è disponibile come backup. Il ripristino delle impostazioni lascia intatta la progressione.
- **Replay.** Apri **Replay** dal fondo della lobby. La registrazione raccoglie eventi ed eliminazioni e campiona le posizioni e i livelli quattro volte al secondo. Le registrazioni 1.1 conservano l'isola storica. Seleziona un evento o un punto della timeline, cambia la velocità o scegli la visuale del giocatore, di un bot o libera. In visuale libera trascina il campo per spostare l'inquadratura. L'impostazione **Budget archivio replay** limita sia l'archivio via browser sia la finestra della registrazione corrente. L'archivio espelle prima le registrazioni più vecchie. Le partite più lunghe del budget conservano il segmento finale.
- **Editor mappa.** Apri **Editor mappa** dal fondo della lobby. Posiziona o seleziona oggetti, cambia coordinate e proprietà, duplica o annulla interventi, poi salva, esporta o avvia una prova. Le mappe sono modifiche applicate sopra una nuova istanza dell'isola ufficiale. Le prove in Allenamento o Battle Royale usano il layout personalizzato e lasciano invariati ricompense e statistiche di carriera. L'archivio contiene fino a 12 mappe con 240 oggetti ciascuna. Le modifiche della modalità Creativa preesistente si conservano nel profilo e sono indipendenti dall'editor della lobby.

## Operazioni di Kairon

In Singolo, Coppie, Squadre, Zero costruzioni e Arena, raggiungi un terminale contrassegnato con **!** o un ricognitore. Interagisci per attivare un'operazione. Ogni squadra può svolgerne una alla volta. Un terminale si esaurisce all'accettazione. Il gioco assegna fino a tre successi per la squadra del giocatore a partita.

| Operazione | Obiettivo |
| --- | --- |
| Taglia | Elimina il bersaglio prima della scadenza. Vale anche un'eliminazione accreditata a un compagno di squadra. |
| Ricognizione | Presidia il punto. Un avversario nel perimetro contende la cattura. |
| Recupero | Interagisci con il carico classificato prima che lo intercetti una squadra rivale. |
| Resistenza | Presidia il perimetro contro i bot. Il tempo utile avanza quando la tua squadra è presente e il perimetro è libero. |
| Caccia al tesoro | Raggiungi i due indizi e segui direzione e intensità del segnale fino alla cassa. |

La chiusura della tempesta può rendere impraticabile un obiettivo. Le operazioni usano il tempo di partita. Un successo assegna monete di partita, esperienza, munizioni e un'arma rara o superiore. Con lo zaino pieno l'arma cade a terra. Esperienza, monete non spese e statistiche confluiscono nel profilo una volta sola. Le modalità con rientri, Creativa e Personalizzata non offrono operazioni.

## Architettura

`index.html` carica script classici in ordine esplicito, in modo che l'avvio locale non richieda un server, un bundle o una fase di compilazione.

| Responsabilità | File |
| --- | --- |
| Cataloghi, regole delle modalità e preferenze | `game-data.js`, `preferences.js` |
| Profilo, schema, migrazione e recupero | `profile.js`, `settings-ui.js` |
| Stato della partita, entità, movimento e tempesta | `match.js` |
| Combattimento, costruzioni, veicoli e interazioni | `combat.js`, `inventory.js`, `contracts.js` |
| IA, simulazione e ciclo a passo fisso | `simulation.js`, `loop.js`, `spatial.js` |
| Isola, terreno, percorsi e mappe personalizzate | `map.js`, `custom-map.js`, `map-editor.js` |
| Rendering Canvas, HUD, audio e diagnostica | `renderer.js`, `art.js`, `audio.js`, `diagnostics.js` |
| Tastiera, mouse, touch e controller | `input.js`, `gamepad.js` |
| Registrazione e visualizzazione delle partite | `replay.js` |
| Località, ambienti verticali, pericoli e dispositivi | `frontier.js` |
| Lobby, menu e transizioni della partita | `game.js`, `style.css`, `tools.css` |

La simulazione avanza a passi di 1/60 s. Collisioni, IA, Operazioni e replay usano il tempo della partita. Canvas e HUD si aggiornano dal ciclo di presentazione. Il terreno è memorizzato in tasselli con cache limitata, con una superficie d'insieme per le inquadrature più ampie. Il renderer cerca oggetti, edifici e bottino nell'area visibile. I bot mantengono le frequenze decisionali differenziate e riusano percorsi del grafo stradale. Proiettili ed effetti continuano a usare i pool preesistenti.

## Verifiche di sviluppo

Per riprodurre le prove serve Node.js 24 e un browser Chromium con accesso locale a DevTools. Questi strumenti servono alla suite di sviluppo. Il gioco si apre direttamente nel browser.

```sh
node tests/browser.mjs
node tests/browser.mjs --browser="/percorso/al/browser" --baseline="/cartella/della/versione/originale" --atlas=mappa-oltre-la-frontiera.png
```

La suite apre `index.html` da disco in un profilo temporaneo. Verifica le nove modalità, collisioni, costruzioni, combattimento, veicoli, tempesta, bottino, IA, contratti, ricompense, migrazione, importazione ed esportazione del profilo, editor, replay, pausa e diagnostica. Il controller è simulato nella pagina. Il joystick touch e l'accesso a Cripta Nord sono verificati con eventi di input di Chrome DevTools sul layout mobile. Le nuove prove coprono superficie, attraversamenti, porte, caveau, proiettili ed esplosioni separati per livello, navigazione indoor, lava, portali e teleferiche.

Consulta il [CHANGELOG](CHANGELOG.md) per i risultati effettivi, i tempi comparativi e le verifiche ancora da fare.
