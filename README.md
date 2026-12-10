# Frontiera Zero 2.0 Test · Neo Frontiera

Frontiera Zero è un Battle Royale 2D offline per browser. L'isola di Kairon ospita bot, costruzioni, veicoli, bottino, Operazioni e progressione locale. Il progetto è open source e sviluppato con il supporto di strumenti di IA.

## Avvio

Estrai l'archivio in una cartella e apri `index.html` in un browser moderno. Se il browser limita i file locali, avvia `python3 -m http.server 3000 --bind 127.0.0.1` nella cartella del gioco e apri `http://localhost:3000`. Puoi usare **Allenamento** dalla lobby per provare mira, interazioni e costruzioni.

- [Carta ufficiale di Kairon](mappa-neo-frontiera.png)
- [Località e itinerari](LOCALITA.md)
- [Guida a grafica, accessibilità e diagnostica](GUIDA-IMPOSTAZIONI.md)
- [Note di Neo Frontiera](NEO-FRONTIERA.md)
- [Collaudo e prestazioni misurate](VERIFICHE-2.0-TEST.md)

## Carriera e stagioni

Carriera mostra il livello, il prestigio, le medaglie, i record, le statistiche per modalità, l’archivio stagionale e le ultime 80 partite di carriera. Le voci con una registrazione ancora disponibile aprono direttamente il replay. Nei risultati puoi consultare i PE per evento, le ricompense appena ottenute e la variazione dei punti Arena.

- **Pass Battaglia.** Frattura Dimensionale è attiva dal 1° dicembre 2026 al 1° giugno 2027, in UTC. Rotta Zenith segue fino al 1° dicembre 2027. Ogni stagione ha 100 livelli principali e 50 bonus. Puoi riscuotere le ricompense singolarmente o tutte insieme. Il Premium costa 950 monete di gioco e rende riscattabili anche i livelli Premium già raggiunti. Le ricompense maturate restano riscuotibili dall’archivio.
- **Prestigio.** Dal livello 100 puoi scegliere di ricominciare dal livello 1 e sbloccare titolo, emblema e banner del prestigio successivo. Dopo il prestigio X la carriera continua con i gradi Leggenda Zero.
- **Armadietto e collezioni.** Cerca e filtra i cosmetici, guarda l’anteprima, aggiungili ai preferiti e salva fino a 20 preset. Le finiture specifiche di un’arma hanno precedenza sulla finitura generale. Da **Carriera → Profilo → Personalizza identità** puoi scegliere colore, cornice ed effetto del banner. I set assegnano in automatico le ricompense delle quattro soglie di completamento.
- **Missioni e maestria.** Le missioni di Ascesa vengono assegnate al salvataggio della partita. Gli incarichi tradizionali rimangono riscattabili nella relativa sezione. La maestria registra ogni arma fino al livello 50, incluso il piccone. Gli incarichi di fazione assegnano reputazione per Operazioni, esplorazione e recupero dei rifornimenti.
- **Arena.** La progressione competitiva è una graduatoria personale locale da Bronzo I a Leggenda. L’Arena usa bot a difficoltà Esperto.

Per costi, soglie, compatibilità e configurazione, consulta la [guida della progressione](GUIDA-PROGRESSIONE.md).

## Esplorare Kairon

Apri la [carta dell'isola](mappa-neo-frontiera.png) o seleziona **Esplora la mappa** dalla lobby. Le quattro località dell’espansione 1.2 sono segnate in ciano. In partita la mappa mostra il cerchio della tempesta, le Operazioni attive e i marcatori. Sottoterra e ai piani alti la minimappa passa alla planimetria del livello. Usa i pulsanti o la rotellina per leggere i punti secondari. Trascina la carta o focalizzala e usa le frecce. I passaggi segreti restano da scoprire sul campo.

- **Cambia livello con Usa.** Bot, combattimento e bottino seguono il piano attivo. Le porte blindate si possono aprire e richiudere. In un caveau protetto, aziona prima il generatore. La tempesta continua a colpire secondo la proiezione del cerchio sulla superficie.
- **Muoviti tra le regioni.** Ponti, pontili, barche, tunnel, portali e teleferiche hanno percorsi utilizzabili. Prima di attivare un collegamento puoi leggere la destinazione. L'acqua rallenta chi nuota e il ghiaccio trattiene per un istante la direzione del movimento. A Cratere Zero usa la passerella centrale o la via perimetrale.
- **Scegli equipaggiamento e riparo.** Accovacciati e resta fermo nei cespugli della Selva per ridurre la visibilità a distanza. Raggiungi i forzieri delle strutture o i depositi avanzati. Alle Officine Orione il banco potenzia l'arma attiva per 15 monete di partita. Avvicinati all'officina a bordo del veicolo per ripristinare fino a 150 punti di integrità con 15 unità di metallo.
- **Segui gli indizi di Kairon.** I registri disseminati nelle strutture raccontano la provenienza dei campioni, l'incidente geotermico e il destino del progetto Zenith.

La [guida alle località](LOCALITA.md) riassume gli itinerari e le caratteristiche delle 13 località principali.

## Preferenze e dati locali

- **Grafica.** Impostazioni offre cinque preset e una configurazione personalizzata. Il pannello diagnostico è disponibile da Impostazioni e dalla pausa, con esportazione JSON locale.
- **Profilo.** Aprendo l'aggiornamento nello stesso percorso o sotto la stessa origine del profilo precedente, il gioco legge il salvataggio esistente. Per gli schemi precedenti allo schema 3, la conversione mantiene il livello raggiunto e la frazione di avanzamento, oltre al pass originale e alle ricompense già riscosse. Il browser gestisce la disponibilità e l'isolamento dello spazio locale. Per trasferire i progressi tra browser, percorsi o origini, usa **Impostazioni → Esporta profilo**, poi **Importa profilo**. L'importazione legge il profilo JSON originale e i profili con schema 1, 2 o 3. Esporta il profilo dalla versione precedente prima di aprire il nuovo ZIP in una cartella diversa. Il browser può isolare lo spazio locale di percorsi diversi. L'ultimo profilo valido precedente è disponibile come backup. Il ripristino delle impostazioni lascia intatta la progressione.
- **Replay.** Apri **Replay** dal fondo della lobby. La registrazione raccoglie eventi ed eliminazioni e campiona le posizioni e i livelli quattro volte al secondo. Le registrazioni 1.1 conservano l'isola storica. Seleziona un evento o un punto della timeline, cambia la velocità o scegli la visuale del giocatore, di un bot o libera. In visuale libera trascina il campo per spostare l'inquadratura. L'impostazione **Budget archivio replay** limita sia l'archivio via browser sia la finestra della registrazione corrente. L'archivio espelle prima le registrazioni più vecchie. Le partite più lunghe del budget conservano il segmento finale.
- **Editor mappa.** Apri **Editor mappa** dal fondo della lobby. Posiziona o seleziona oggetti, cambia coordinate e proprietà, duplica o annulla interventi, poi salva, esporta o avvia una prova. Le mappe sono modifiche applicate sopra una nuova istanza dell'isola ufficiale. Le prove in Allenamento o Battle Royale usano il layout personalizzato e lasciano invariati ricompense e statistiche di carriera. L'archivio contiene fino a 12 mappe con 240 oggetti ciascuna. Le modifiche della modalità Creativa preesistente si conservano nel profilo e sono indipendenti dall'editor della lobby.

## Comandi di squadra

In Coppie e Squadre, dopo l’atterraggio premi **T** oppure seleziona **Ordini** accanto alla pausa. Lo stesso pulsante funziona su touch. Puoi cambiare il tasto da **Impostazioni → Comandi**. Usa **Tab** e **Invio** per scegliere dalla tastiera. **Esc** e **Annulla** chiudono la ruota. Conferma un altro ordine per sostituire quello attivo.

Apri la mappa con **M** e seleziona un punto per indicare una destinazione. Senza marcatore, la ruota usa il punto a cui stavi mirando. I riscontri dei compagni compaiono nel feed della partita. La croce azzurra sulla mappa indica la destinazione dell’ordine attivo.

| Ordine | Effetto |
| --- | --- |
| Seguimi | Mantiene la formazione intorno al giocatore in movimento. |
| Raggruppati | Raduna la squadra nel punto in cui è stato dato l’ordine. |
| Attacca | Indica un avversario visibile. Se si nasconde, i compagni controllano l’ultima posizione conosciuta. |
| Difendi | Distribuisce i compagni attorno al punto indicato. Con un’operazione attiva puoi indicare il suo terminale o il suo obiettivo. |
| Raccogli | Invia un compagno a recuperare una risorsa utile vicino al punto indicato. |
| Rianima | Assegna un soccorritore a un alleato a terra. Gli altri fanno copertura e un compagno disponibile può subentrare se il soccorritore subisce danni. |
| Ritirata | Ripiega verso un marcatore sicuro o verso l’interno del prossimo cerchio. |
| Esplora | Controlla l’area indicata e riferisce la presenza di avversari o bottino. |

Quando la tempesta minaccia la destinazione, la squadra segnala il cambio di rotta e ripiega. Per sfuggire a un avversario, interrompi la visuale con un ostacolo e cambia direzione in silenzio. Spari, esplosioni e veicoli in movimento forniscono ai bot un indizio sulla zona da controllare anche con gli effetti audio disattivati.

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
| Configurazione di carriera, PE, economia e stagioni | `ascent-data.js` |
| Progressione e transazioni di gioco | `ascent.js`, `ascent-match.js` |
| Interfacce di carriera, negozio e armadietto | `ascent-ui.js`, `ascent.css` |
| Profilo, schema, migrazione e recupero | `profile.js`, `settings-ui.js` |
| Stato della partita, entità, movimento e tempesta | `match.js` |
| Combattimento, costruzioni, veicoli e interazioni | `combat.js`, `inventory.js`, `contracts.js` |
| IA, simulazione e ciclo a passo fisso | `bot-ai.js`, `simulation.js`, `loop.js`, `spatial.js` |
| Isola, terreno, percorsi e mappe personalizzate | `map.js`, `custom-map.js`, `map-editor.js` |
| Rendering Canvas, HUD, audio e diagnostica | `renderer.js`, `art.js`, `audio.js`, `diagnostics.js` |
| Materiali, rilievi, edifici e punti di riferimento | `neo-terrain.js`, `neo-structures.js` |
| Tastiera, mouse, touch e controller | `input.js`, `gamepad.js` |
| Registrazione e visualizzazione delle partite | `replay.js` |
| Località, ambienti verticali, pericoli e dispositivi | `frontier.js` |
| Lobby, menu e transizioni della partita | `game.js`, `style.css`, `tools.css`, `neo.css` |

# Progetto Open-Source in continuo sviluppo
# Aperto a TUTTI per Modifiche.

