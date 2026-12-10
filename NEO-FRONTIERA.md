# Frontiera Zero 2.0 Test · Neo Frontiera

## Contenuto della build

Neo Cartoon 2.5D usa asset procedurali originali e una camera dall’alto. Coste, dorsali, fondali, edifici, vegetazione e macchinari usano strati grafici. La luce del faro, la torre olografica, il radar, la lava e la tempesta usano animazioni locali. Il rilievo visivo riusa le forme e le coordinate di Kairon. Le pareti degli edifici si leggono attraverso un tetto che si apre all’ingresso. Sui piani separati le porte aperte mostrano la soglia libera.

La lobby include **Novità della 2.0 Test**. Carta tattica, minimappa, editor e replay usano i nuovi materiali. L’atlante indica la tempesta, le Operazioni, i membri della squadra, i rifornimenti e i passaggi segreti già scoperti. I nomi secondari compaiono aumentando lo zoom. La PNG è generata dalla stessa carta con seed `731`.

## Implementazione

1. **P0.** Inventario della 1.4, collaudo di riferimento e controllo dei formati di profilo, mappe e replay.
2. **P1.** Materiali, coste, rilievi, biomi e punti di riferimento delle 13 località.
3. **P2.** Tetti, piani, sprite, illuminazione e feedback visivi legati alle azioni di gioco.
4. **P3.** Lobby, finestre, HUD, navigazione della carta, schermate di partita e riduzione delle animazioni.
5. **P4.** Cache LRU, limite per gli sprite, dettaglio in base alla densità e culling degli effetti. I pannelli delle costruzioni seguono le soglie dei varchi usate dalla fisica.
6. **P5.** Collaudo da browser, rilievo delle prestazioni, carta, screenshot e guide.

`neo-terrain.js` disegna i materiali usando coordinate e maschere di `Island`. `neo-structures.js` disegna edifici e punti di riferimento. Le opzioni grafiche riusano `preferences.js`. L’economia, la temporizzazione delle stagioni e il bilanciamento delle armi continuano a usare i cataloghi della 1.4.

## Avvio e compatibilità

Estrai i file e apri `index.html`. Il gioco usa Canvas 2D, font locali e script classici. Puoi usare un server HTTP locale se il browser blocca l’avvio diretto. Il profilo usa lo schema 3 e accetta gli schemi storici già supportati. Le preferenze di movimento mancanti ricevono un valore predefinito. Il caricamento dei replay 1.1 usa la geometria storica con l’aspetto della 2.0 Test. Editor, replay, profilo e backup seguono le chiavi locali già esistenti.

## Misure e segnalazioni

Il [report di collaudo](VERIFICHE-2.0-TEST.md) riporta i risultati, i costi per fotogramma e i limiti osservati. Quando segnali un problema, indica versione, browser, modalità, località o piano, passaggi riproducibili, esito atteso e osservato. Per segnalazioni grafiche o di prestazioni puoi allegare uno screenshot e il JSON dal **Pannello diagnostico**. Il profilo e i replay restano file separati.

Per i comandi e i budget grafici consulta la [guida alle impostazioni](GUIDA-IMPOSTAZIONI.md).

## Schermate

[Lobby](docs/neo-frontiera/lobby.webp) · [Lobby mobile](docs/neo-frontiera/lobby-mobile.webp) · [Mappa tattica](docs/neo-frontiera/mappa-tattica.webp) · [Distretto Neon](docs/neo-frontiera/distretto-neon.webp) · [Lago Specchio](docs/neo-frontiera/lago-specchio.webp) · [Cripta Nord](docs/neo-frontiera/cripta-nord.webp) · [Stazione Zenith](docs/neo-frontiera/stazione-zenith.webp)
