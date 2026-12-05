# Battle Royale 2D · Frontiera Zero

## Avvio

Estrai tutto lo ZIP in una cartella e apri `index.html` con un browser moderno. Lascia i file e la cartella `assets` nelle posizioni originali. Nel menu premi **Gioca** per avviare una partita locale con bot. Il gioco funziona offline e non richiede installazione.

Durante la partita, premi **Tab** per aprire lo zaino, **M** per la mappa ed **Esc** per il menu di pausa. Trovi l’elenco completo in **Comandi**.

## File

| File | Contenuto |
| --- | --- |
| `index.html` | Struttura della lobby e dell’interfaccia di gioco |
| `style.css` | Stili della lobby, dei menu e dell’interfaccia di gioco |
| `game.js` | Simulazione, combattimento, veicoli, bot, rendering e input |
| `game-data.js` | Profilo locale, configurazioni delle modalità e catalogo degli oggetti |
| `inventory.js` | Inventario e interfaccia dello zaino |
| `map.js` | Generazione dell’isola, terreno e cartografia |
| `art.js` | Illustrazioni e animazioni Canvas |
| `audio.js` | Effetti sonori e musica |
| `assets/` | Immagini della lobby, font Barlow Condensed e relativa licenza |

Gli script si caricano nell’ordine indicato in `index.html`. Puoi anche pubblicare la cartella con un hosting statico. Le partite restano locali e il profilo viene salvato dal browser.

## Operazioni di Kairon

In Singolo, Coppie, Squadre, Zero costruzioni e Arena, cerca i terminali contrassegnati con **!** sulla minimappa e sulla mappa tattica. Avvicinati e premi **E** oppure tocca **Usa**. Puoi attivare una sola operazione per squadra alla volta. Un terminale si esaurisce all'accettazione, anche se l'operazione fallisce. I ricognitori dell'isola offrono operazioni secondo le stesse regole.

| Operazione | Obiettivo |
| --- | --- |
| Taglia | Elimina il bersaglio indicato prima della scadenza. Vale anche un'eliminazione accreditata a un compagno di squadra. |
| Ricognizione | Presidia il punto indicato. Un avversario nel perimetro contende la cattura. |
| Recupero | Raggiungi il carico classificato e interagisci. Una pattuglia rivale sul posto può intercettarlo. |
| Resistenza | Mantieni il controllo del perimetro contro i bot. Il tempo utile avanza quando la tua squadra è presente e il perimetro è libero. |
| Caccia al tesoro | Raggiungi le due aree degli indizi. Segui poi la direzione e l'intensità del segnale per trovare la cassa nascosta. |

Le posizioni tengono conto del terreno, degli ostacoli e della prossima chiusura prevista. Un terminale resta utilizzabile se la generazione di un obiettivo sicuro non riesce. Un'operazione attiva può fallire se la tempesta rende impraticabile l'obiettivo, se la squadra viene neutralizzata, se il tempo scade o se i rivali mettono al sicuro il punto o il carico. Il gioco usa il tempo di partita, che si ferma nei menu che mettono in pausa la simulazione.

Ogni successo assegna monete di partita, esperienza, munizioni e un'arma rara o superiore. Con lo zaino pieno, l'arma cade a terra. La partita registra fino a tre successi per la squadra del giocatore. Esperienza, monete non spese e statistiche confluiscono nel profilo una volta sola a fine partita o tornando alla lobby. Le missioni giornaliere e settimanali seguono il calendario locale già usato dal profilo. Le modalità con rientri, Creativa e Personalizzata non offrono operazioni.

Per una verifica manuale, avvia una partita e raggiungi un terminale dopo l'atterraggio. Accetta un'operazione, apri la mappa tattica e confronta il simbolo dell'obiettivo con il riquadro a schermo. Completa l'obiettivo, verifica equipaggiamento e munizioni, poi torna alla lobby e controlla **Carriera** e **Missioni**. Ripeti lasciando scadere un'operazione e verifica che la ricompensa non venga assegnata.

Verifica di sviluppo in Chromium headless. Le prove hanno coperto i cinque tipi di operazione, la scadenza, la chiusura della tempesta, le catture contese, l'intercettazione dei bot, i quattro formati Battle Royale principali, le ricompense singole e il caricamento di un profilo precedente. Una prova con input da tastiera e touch ha verificato il riquadro a schermo e i simboli sulle mappe. La taratura si basa su simulazioni e prove di funzionalità, senza una sessione di bilanciamento su più partite complete.
