# Impostazioni di Frontiera Zero 2.0 Test

Apri **Impostazioni** dall’ingranaggio in lobby o dalla pausa.

## Grafica

| Preset | Ombre | Particelle | Meteo e luci | Frequenza animazioni | Decorazioni | Densità Canvas massima |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Prestazioni | Spente | 0% | Spenti | 10 Hz | 20% | 0,65 |
| Basso | Spente | 35% | Spenti | 15 Hz | 50% | 0,8 |
| Medio | Attive | 70% | Attivi | 30 Hz | 75% | 1 |
| Alto | Attive | 100% | Attivi | 60 Hz | 100% | 1,55 |
| Ultra | Attive | 100% | Attivi | 120 Hz | 100% | 2 |
| Personalizzato | A scelta | A scelta | A scelta | A scelta | A scelta | A scelta |

La risoluzione interna imposta la densità massima del Canvas. Il renderer può ridurla in base al tempo dei fotogrammi. Il limite FPS regola la presentazione, mentre la simulazione usa passi da 1/60 di secondo. Il risparmio energetico riduce la densità e limita la presentazione a 30 FPS.

**Riduci animazioni** blocca il movimento decorativo e riduce le transizioni dell’interfaccia. Restano visibili posizione, spari, danni, tempesta e indicatori necessari alla partita. Il gioco rispetta anche la preferenza di sistema per la riduzione del movimento. Ombre, illuminazione e meteo sono regolabili separatamente.

## Input e dati

**Configura comandi** rimappa i tasti. Nelle impostazioni trovi sensibilità del mouse, dimensioni del joystick touch, zona morta del controller e colore dell’indicatore della mappa. La mappa tattica supporta rotellina, trascinamento, pulsanti di zoom e frecce da tastiera.

Esporta il profilo prima di cambiare cartella, browser o origine. Le mappe create nell’editor si esportano da **Editor mappa**. Per una copia di un singolo replay usa **Esporta** nella scheda della registrazione.

## Diagnostica

**Mostra FPS** aggiunge il contatore all’HUD. **Pannello diagnostico** mostra i tempi Canvas degli ultimi 180 fotogrammi, il budget di riferimento e gli errori. Aprilo durante una partita dalla pausa per esaminare le misure correnti. **Esporta report JSON** salva il report sul dispositivo. I dati includono browser, viewport, opzioni grafiche, conteggi, stime dei pixel in cache ed errori recenti.

**Modalità sviluppatore** aggiunge hitbox, percorsi dei bot e misure all’HUD. Da **Verifiche diagnostiche** puoi controllare griglia, pool, serializzazione del profilo e API controller.
