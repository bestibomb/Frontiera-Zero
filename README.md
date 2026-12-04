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

