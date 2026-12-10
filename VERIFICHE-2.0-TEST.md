# Collaudo di Frontiera Zero 2.0 Test

Base `341c48fa49180d8316cae980f4d3ee5aa236cb17`, Frontiera Zero 1.4. Collaudo su Linux con Node.js 24.22.3 e Chromium Headless 156.0.8078.79, rendering software e profilo browser temporaneo.

## Risultati

| Esito | Verifiche |
| --- | --- |
| Superate | 39 prove della suite. Coprono risorse locali, nove modalità, avvio e vittoria, collisioni, costruzioni, combattimento, bot, veicoli, tempesta, Operazioni, inventario, progressione, importazione, backup e migrazione, editor, replay, planimetrie, controller simulato e touch emulato. |
| Superate | Sei prove specifiche per le novità della 2.0 Test. Coprono località e piani, cache, preset, preferenze, zoom e tastiera, report locale e schermata di vittoria. Sono incluse nel totale di 39. |
| Superata | Sessione di Allenamento con rete disattivata da DevTools dopo il caricamento delle risorse locali. |
| Superata | Impronta delle maschere di acqua, rilievi e strade identica alla 1.4 per l’isola ufficiale con seed 731. |
| Superati | Controllo sintattico dei file JavaScript e dei runner Node. |
| Superate | Undici schermate controllate a 320 × 568, 390 × 844, 768 × 1024 e 1440 × 900. Nessuna eccedenza orizzontale nella pagina o nelle finestre. |
| Fallite | Nessuna prova del collaudo finale. La prima verifica del nuovo schieramento ha individuato un colore Canvas mancante per la configurazione senza cosmetico. La correzione è coperta dalla regressione di avvio e dalla suite Ascesa. |
| Bloccata | Apertura diretta da `file://` nel Chromium gestito, con `ERR_BLOCKED_BY_ADMINISTRATOR`. Le prove sono partite da HTTP locale e hanno controllato che script, stile, font e immagini provenissero dai file dell’app. |
| Non eseguite | Safari, Firefox, browser desktop senza il limite sui file locali, telefoni e controller fisici, autonomia e sessioni prolungate con misurazioni di memoria. |

Verifica visiva delle schermate di [Neo Frontiera](NEO-FRONTIERA.md#schermate), della [carta ufficiale](mappa-neo-frontiera.png) e del gameplay in superficie e a Cripta Nord. Il viewport touch emulato è 390 × 844.

## Prestazioni comparative

Singolo con 100 partecipanti atterrati e seed pseudo-casuale 41. Preset Alto predefinito su entrambe le versioni, viewport 1280 × 720, densità 1, replay disattivato. Mediana di cinque ripetizioni dopo un giro di riscaldamento. Ogni ripetizione misura l’inizializzazione della partita, 180 passi di simulazione e 90 chiamate a Canvas con lettura finale di un pixel.

| Misura | 1.4 | 2.0 Test |
| --- | ---: | ---: |
| Inizializzazione della partita | 711,2 ms | 681,8 ms |
| Simulazione per passo | 0,568 ms | 0,524 ms |
| Rendering per chiamata | 6,776 ms | 8,158 ms |

In questo scenario il costo mediano del rendering cresce di circa il 20%. La variabilità del benchmark e la diversa distribuzione del lavoro nel frame limitano il confronto dei tempi di inizializzazione e simulazione.

## Misure durante il ciclo di partita

Allenamento con nove partecipanti riuniti presso Stazione Zenith, viewport 1280 × 720, densità emulata 1,5, limite 60 FPS e una sessione di otto secondi per preset. I tempi Canvas sono misurati dal gioco sugli ultimi 180 fotogrammi. Il contatore FPS riporta una media mobile. Questi tempi misurano il lavoro JavaScript di rendering e la chiamata a Canvas, con completamento del raster misurato separatamente nella prova comparativa.

| Preset | FPS osservati | Canvas effettivo | Canvas mediana / p95 | Heap JS indicativo | Pixel dei blocchi in cache |
| --- | ---: | --- | --- | ---: | ---: |
| Alto | 59 | 1920 × 1080 | 1,1 / 1,7 ms | 19,4 MiB | 20 MiB |
| Prestazioni | 60 | 832 × 468 | 0,9 / 1,3 ms | 25,1 MiB | 24 MiB |

La cache dei blocchi ha un limite nominale di 48 MiB di pixel RGBA, rispetto agli 80 MiB del limite precedente. I tetti hanno un limite dedicato di 8 MiB di pixel. Le stime escludono copie del browser, memoria GPU e altre risorse Canvas. La misura di heap è una lettura puntuale e risente della raccolta automatica della memoria. Le misure riguardano il carico della macchina di collaudo.

## Riproduzione

Per la suite normale esegui `node tests/browser.mjs` con Node.js 24 e Chromium disponibile. Per un ambiente che blocca `file://`, servi la cartella da `http://localhost:3000` e passa `--url=http://localhost:3000/index.html`. Il parametro `--no-sandbox=1` è stato usato nell’ambiente isolato del collaudo e attiva anche il rendering software.

Per il confronto, servi il checkout `341c48f` su un’altra porta locale e passa `--baseline-url=http://localhost:3002/index.html --same-terrain=1 --live=1`. Per rigenerare la carta aggiungi `--atlas=mappa-neo-frontiera.png`. Il runner salva le schermate ausiliarie con `--screenshots=percorso`.
