# Frontiera Zero · Verifiche del punto 7

La base del progetto è `bestibomb/Frontiera-Zero` alla revisione `f70eeca` del branch `main`.

## Origine delle decisioni

- Il bersaglio avversario richiede distanza, stesso piano e una linea di vista che usa la griglia delle collisioni. La ricerca usa coordinate salvate all’avvistamento e si esaurisce a tempo. Un danno attiva lo stato di minaccia. Il tracciamento del danno e i crediti di eliminazione continuano a usare l’identità della sorgente.
- Spari, esplosioni e motori in movimento emettono indizi di posizione nella simulazione. Distanza, piano, età del rumore e squadra filtrano gli indizi. Il profilo audio controlla la riproduzione.
- Scelta dell’arma, ricarica e cure leggono l’inventario del bot. Salute e scudo determinano quando cercare copertura e la decisione di ripiegare resta attiva per un breve intervallo. La difficoltà incide sul tempo di reazione, sull’errore di mira e sulla durata della ricerca. I profili in `bot-ai.js` condividono il movimento e le regole delle armi.
- Gli ordini, le segnalazioni della squadra, i rientri, il cerchio della tempesta e i punti di un’operazione assegnata sono informazioni condivise della partita. I terminali e le pattuglie di Kairon conservano le regole del sistema delle operazioni. Il movimento riusa collisioni, percorsi stradali, porte, collegamenti e interazioni esistenti.

## Prove in Chromium

Chromium headless **156.0.8078.79** su Linux. Le prove dei bot usano scenari controllati nella simulazione del gioco. Le prove touch inviano eventi tramite Chrome DevTools a un viewport emulato di 390 × 844.

| Prova | Esito osservato |
| --- | --- |
| Perdita della visuale | Dopo il cambio di direzione dietro l’ostacolo il bot ha mantenuto la posizione dell’ultimo avvistamento. Lo sparo successivo, con effetti audio disattivati, ha spostato la ricerca verso la nuova zona. La ricerca è scaduta. |
| Rianimazione in Squadre | Corvo 1 ha iniziato a rianimare. Lince 1 si è posizionato per coprirlo. Un danno ha interrotto Corvo 1, poi Lince 1 ha completato la rianimazione. |
| Difesa Kairon | Tre compagni hanno scelto postazioni distinte. Dopo lo spostamento del cerchio la squadra ha segnalato la tempesta e convertito l’ordine in Ritirata. L’operazione è stata chiusa con esito negativo. |
| Costruttore in Zero costruzioni | Il bot ferito ha scelto un punto schermato da una roccia esistente. Il numero di strutture costruite è rimasto a zero. |
| Tastiera e mouse | T ha aperto la ruota. Il clic ha confermato Seguimi, Esc ha mantenuto l’ordine attivo e una nuova selezione lo ha sostituito con Difendi. |
| Ruota su touch | Apertura, annullamento e conferma di Seguimi riusciti. Joystick e mira hanno risposto insieme dopo la chiusura. |
| Avvio locale e salvataggi | Superate le verifiche di risorse locali, migrazione, esportazione e importazione del profilo su HTTP locale. L’avvio con doppio clic su `index.html` resta da verificare su un browser che permetta `file://`. Il Chromium gestito ha risposto con `ERR_BLOCKED_BY_ADMINISTRATOR` alla navigazione locale. |

## Misura a 100 partecipanti

Sessione Singolo con 100 partecipanti iniziali, tutti già atterrati nelle destinazioni generate con seed 41. Ogni misurazione esegue 180 passi a 60 Hz per tre secondi di simulazione. I valori sono le mediane di cinque misure dopo un giro di riscaldamento. La colonna IA somma il tempo nella funzione `bot` di tutti i bot per passo, compreso il movimento. Il costo delle sonde del timer è incluso in entrambe le versioni.

La prima misura ha rilevato 0,138 ms/passo sulla base e 0,463 ms/passo con la prima implementazione. La revisione finale interroga più spesso i bot che stanno seguendo un bersaglio, un indizio o un ordine. I bot senza stimoli prendono decisioni meno spesso e le deviazioni vengono calcolate quando il movimento incontra resistenza.

| Versione | IA per passo | Simulazione per passo | Rendering per frame |
| --- | ---: | ---: | ---: |
| Base `f70eeca` | 0,137 ms | 0,287 ms | 5,172 ms |
| Aggiornamento | 0,383 ms | 0,672 ms | 6,152 ms |

La revisione finale ha ridotto il costo IA misurato da 0,463 a 0,383 ms/passo. Nel confronto finale restano 0,246 ms/passo in più rispetto alla base. I numeri descrivono questo scenario iniziale e questa macchina.

Per ripetere la suite con Node.js e Chromium, estrai anche la revisione base in una cartella separata ed esegui `node tests/browser.mjs --baseline=/percorso/alla/base` dalla cartella del gioco aggiornato. Se il browser gestito blocca `file://`, puoi servire entrambe le cartelle sotto un unico server HTTP di loopback e passare `--http-base=http://127.0.0.1:PORTA/`.
