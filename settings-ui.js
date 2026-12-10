function settingRange(label, id, value, min, max, step = 1) {
  return '<label class="setting">' + label + '<span class="range-control"><output>' + value +
    '</output><input type="range" min="' + min + '" max="' + max + '" step="' + step +
    '" data-setting="' + id + '" value="' + value + '"></span></label>';
}

function openSettings() {
  const s = profile.status;
  dialog('settings', 'Impostazioni',
    '<h3 class="titleline">Grafica</h3>' +
    settingSelect('Preset', 'quality', [...Object.keys(GRAPHICS_PRESETS), 'Personalizzata'], s.quality,
      {Bassa: 'Basso', Media: 'Medio', Alta: 'Alto', Personalizzata: 'Personalizzato'}) +
    checkbox('Ombre', 'shadows', s.shadows) +
    settingRange('Particelle (%)', 'particles', s.particles, 0, 100, 5) +
    checkbox('Effetti atmosferici', 'atmosphere', s.atmosphere) +
    checkbox('Illuminazione', 'lighting', s.lighting) +
    checkbox('Riduci animazioni', 'reduceMotion', s.reduceMotion) +
    settingRange('Frequenza animazioni (Hz)', 'animations', s.animations, 5, 120, 5) +
    settingRange('Densità decorazioni (%)', 'decoration', s.decoration, 0, 100, 5) +
    settingRange('Risoluzione interna', 'resolution', s.resolution, .5, 2, .01) +
    settingSelect('Limite fotogrammi', 'fpsLimit', ['Monitor', 30, 45, 60, 90, 120], s.fpsLimit || 'Monitor') +
    checkbox('Risparmio energetico (max 30 FPS)', 'power', s.power) + checkbox('Mostra FPS', 'showFps', s.showFps) +
    '<h3 class="titleline">Audio</h3>' + settingRange('Volume', 'volume', s.volume, 0, 1, .01) +
    checkbox('Musica della lobby', 'music', s.music) + checkbox('Effetti sonori', 'sfx', s.sfx) +
    '<h3 class="titleline">Input e mappa</h3>' +
    settingRange('Sensibilità mouse', 'sensitivity', s.sensitivity, .25, 2, .05) +
    checkbox('Controller', 'controller', s.controller) + settingRange('Zona morta controller', 'deadzone', s.deadzone, .05, .6, .01) +
    settingSelect('Controlli touch', 'touch', ['Auto', 'Attivi', 'Disattivi'], s.touch) +
    checkbox('Joystick a destra', 'left', s.left) +
    settingRange('Dimensione pulsanti touch', 'buttons', s.buttons, .8, 1.35, .05) +
    settingRange('Corsa joystick touch', 'touchRange', s.touchRange, 18, 54) +
    '<label class="setting">Colore indicatore mappa<input type="color" data-setting="marker" value="' + s.marker + '"></label>' +
    button('controls', 'Configura comandi') +
    '<h3 class="titleline">Replay e sviluppo</h3>' + checkbox('Registra partite', 'recordReplay', s.recordReplay) +
    settingRange('Budget archivio replay (MiB)', 'replayBudget', s.replayBudget, .5, 3, .25) +
    checkbox('Modalità sviluppatore', 'debug', s.debug) + '<div class="row opts">' +
    button('diagnostic-report', 'Pannello diagnostico') + '</div>' +
    (s.debug ? button('debug-checks', 'Verifiche diagnostiche') : '') +
    '<h3 class="titleline">Salvataggio</h3><div class="row opts">' +
    button('profile-export', 'Esporta profilo') +
    (game ? '' : button('profile-import', 'Importa profilo') + button('profile-recover', 'Ripristina backup') +
      button('profile-delete', 'Azzera progressi')) + button('settings-reset', 'Ripristina impostazioni') + '</div>', 'PREFERENZE');
}

const CONTROL_LABELS = [
  'Muovi su', 'Muovi a sinistra', 'Muovi giù', 'Muovi a destra', 'Sprint', 'Accovacciati',
  'Lancio / salto / arrampicata', 'Interagisci', 'Ricarica / ruota', 'Costruzioni',
  'Muro', 'Suolo', 'Rampa', 'Tetto', 'Cambia materiale', 'Modifica muro',
  'Slot 1', 'Slot 2', 'Slot 3', 'Slot 4', 'Slot 5', 'Piccone', 'Inventario', 'Mappa', 'Emote', 'Ordini di squadra'
];

let bindingCapture = null;
function openControls(focusAction) {
  bindingCapture = null;
  dialog('controls', 'Comandi',
    '<p class="soft">Clic sinistro per attaccare, destro per la mira precisa, rotella per lo zoom. Esc apre o chiude la pausa.</p>' +
    '<div class="ctrlgrid">' + Object.keys(DEFAULT_BINDINGS).map((id, i) =>
      '<label class="setting">' + CONTROL_LABELS[i] + '<button class="act" data-bind="' + id + '">' +
      escapeHtml(keyHint(id)) + '</button></label>').join('') + '</div><div class="row opts">' +
    button('bindings-reset', 'Ripristina tasti') + button('settings', 'Impostazioni') + '</div>' +
    '<h3 class="titleline">Touch</h3><p class="soft">Usa il joystick per muoverti. Trascina sul campo per mirare. Tieni premuto Fuoco per attaccare e trascina per orientare il tiro. Tocca uno slot per equipaggiarlo. In squadra, tocca Ordini per aprire la ruota.</p>' +
    '<h3 class="titleline">Controller standard</h3><p class="soft">Stick sinistro per il movimento, destro per mirare. RT attacca, LT mira precisa, A salta, X interagisce, B ricarica, Y attiva costruzioni. LB apre l’inventario, RB la mappa, Start la pausa. Premi gli stick per sprint e accovacciata. La croce direzionale cambia slot, materiale e struttura. Il tasto Indietro seleziona il piccone o modifica un muro durante la costruzione.</p>',
    'GUIDA DI CAMPO', true);
  if (typeof focusAction === 'string') $('dbody').querySelector('[data-bind="' + focusAction + '"]')?.focus();
}

function beginBinding(button) {
  if (bindingCapture) bindingCapture.textContent = keyHint(bindingCapture.dataset.bind);
  bindingCapture = button;
  button.textContent = 'Premi un tasto · Esc annulla';
}

function captureBinding(e) {
  if (dialogView !== 'controls' || !bindingCapture) return false;
  e.preventDefault();
  if (e.repeat) return true;
  const id = bindingCapture.dataset.bind, code = normalizeKey(e.code);
  if (code === 'Escape') {
    bindingCapture.textContent = keyHint(id);
  } else if (!VALID_KEY.test(code)) {
    toast('Tasto riservato o non supportato');
    return true;
  } else if (Object.entries(profile.status.bindings).some(([key, bound]) => key !== id && bound === code)) {
    toast('Tasto già assegnato a un altro comando');
    return true;
  } else {
    profile.status.bindings[id] = code;
    profile.save();
    bindingCapture.textContent = keyHint(id);
  }
  bindingCapture = null;
  return true;
}

document.addEventListener('input', e => {
  const range = e.target;
  if (range.type === 'range' && range.dataset.setting && range.previousElementSibling?.tagName === 'OUTPUT') {
    range.previousElementSibling.textContent = range.value;
  }
});

function downloadJson(name, content) {
  const url = URL.createObjectURL(new Blob([content], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function chooseJson(limit, receive) {
  const field = $('json-file');
  field.value = '';
  field.oncancel = () => { field.onchange = null; };
  field.onchange = async () => {
    field.onchange = null;
    const file = field.files[0];
    field.value = '';
    if (!file) return;
    try {
      if (file.size > limit) throw new Error('File troppo grande');
      receive(await file.text());
    } catch (error) {
      toast(error.message);
    }
  };
  field.click();
}

function settingsAction(actionName) {
  switch (actionName) {
    case 'bindings-reset':
      profile.status.bindings = {...DEFAULT_BINDINGS};
      profile.save();
      openControls();
      return true;
    case 'settings-reset':
      if (confirm('Ripristinare le impostazioni predefinite?') &&
          profile.replace({...profile.s, settings: defaultSettings()})) {
        if (game) setupTouch();
        syncHome();
        openSettings();
      }
      return true;
    case 'profile-export':
      downloadJson('frontiera-zero-profilo.json', profile.encode());
      return true;
    case 'profile-import':
      if (!game) chooseJson(PROFILE_MAX, text => {
        if (game || dialogView !== 'settings') return;
        const state = decodeProfile(text);
        if (confirm('Sostituire il profilo attuale con il salvataggio importato?') && profile.replace(state)) {
          syncHome();
          openSettings();
          toast('Profilo importato');
        }
      });
      return true;
    case 'profile-recover':
      if (!game) {
        try {
          const state = decodeProfile(profile.storage?.getItem(PROFILE_BACKUP));
          if (confirm('Sostituire il profilo attuale con il backup locale?') && profile.replace(state)) {
            syncHome();
            openSettings();
            toast('Backup ripristinato');
          }
        } catch { toast('Backup locale assente o danneggiato'); }
      }
      return true;
    case 'profile-delete':
      if (!game && confirm('Azzerare i progressi del profilo? Il salvataggio precedente rimarrà nel backup locale.') &&
          profile.replace({...normalizeProfile(), settings: profile.status})) {
        syncHome();
        openSettings();
        toast('Progressi azzerati');
      }
      return true;
    default:
      return false;
  }
}
