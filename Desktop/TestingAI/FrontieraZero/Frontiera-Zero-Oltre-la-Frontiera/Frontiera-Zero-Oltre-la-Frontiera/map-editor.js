let editorMap = decodeCustomMap({format: 'frontiera-zero-map', version: 1, name: 'Mappa personalizzata', objects: []});
let editorSelection = -1;
let editorTool = 'select';
let editorZoom = 1;
let editorCenter = {x: MAP_SIZE / 2, y: MAP_SIZE / 2};
let editorAtlas;
let mapUndo = [], mapRedo = [];

function editMapObjects(objects, selection) {
  mapUndo.push({map: editorMap, selection: editorSelection});
  if (mapUndo.length > 50) mapUndo.shift();
  mapRedo = [];
  editorMap = {...editorMap, objects};
  editorSelection = selection;
}

function restoreEditorState(source, destination) {
  if (!source.length) return;
  destination.push({map: editorMap, selection: editorSelection});
  const state = source.pop();
  editorMap = state.map;
  editorSelection = state.selection;
}

function loadEditorMap(map) {
  editorMap = decodeCustomMap(map);
  editorSelection = -1;
  editorZoom = 1;
  editorCenter = {x: MAP_SIZE / 2, y: MAP_SIZE / 2};
  editorTool = 'select';
  mapUndo = [];
  mapRedo = [];
  openMapEditor();
}

const editorLabels = {
  x: 'X', y: 'Y', width: 'Larghezza', height: 'Altezza', endX: 'X finale', endY: 'Y finale', door: 'Ingresso',
  radius: 'Raggio', kind: 'Veicolo', fuel: 'Carburante (%)', item: 'Oggetto', rarity: 'Rarità', quantity: 'Quantità',
  name: 'Nome località'
};

function editorOptions(options, current) {
  return options.map(([key, text]) => '<option value="' + escapeHtml(key) + '"' +
    (String(key) === String(current) ? ' selected' : '') + '>' + escapeHtml(text) + '</option>').join('');
}

function editorInspector(object) {
  if (!object) return '<p class="soft">Seleziona un oggetto sulla mappa o dall’elenco.</p>';
  const list = {
    door: ['N', 'S', 'E', 'W'].map(k => [k, k]), kind: Object.entries(VEHN),
    item: [...Object.keys(WEAPONS).filter(id => id !== 'pickaxe'), ...Object.keys(CONSUM)].map(id => [id, itemName(id)]),
    rarity: RAR.map((name, i) => [i, name])
  };
  return '<strong>' + MAP_TYPES[object.type] + '</strong>' + Object.entries(object).filter(([k]) => k !== 'type').map(([k, v]) =>
    '<label class="setting">' + editorLabels[k] + (list[k]
      ? '<select data-map-prop="' + k + '">' + editorOptions(list[k], v) + '</select>'
      : '<input data-map-prop="' + k + '" type="' + (typeof v === 'number' ? 'number' : 'text') + '" value="' +
        escapeHtml(v) + '" maxlength="38">') + '</label>').join('') +
    '<div class="row opts">' + button('map-duplicate', 'Duplica') + button('map-delete-object', 'Elimina oggetto') + '</div>';
}

function openMapEditor() {
  if (game) return;
  const archive = customMapArchive();
  dialog('map-editor', 'Editor della mappa',
    '<div class="map-editor"><section><canvas id="editor-canvas" width="640" height="640" aria-label="Mappa modificabile"></canvas>' +
    '<label class="setting">Zoom <input id="editor-zoom" type="range" min="1" max="12" step=".25" value="' + editorZoom + '"></label>' +
    '<div class="row">' + button('map-focus', 'Centra selezione') + button('map-overview', 'Vista isola') +
    '<button class="act" data-action="map-undo"' + (mapUndo.length ? '' : ' disabled') + '>Annulla</button>' +
    '<button class="act" data-action="map-redo"' + (mapRedo.length ? '' : ' disabled') + '>Ripeti</button></div>' +
    '<p class="soft">Scegli uno strumento e tocca la mappa. Per spostare un oggetto, selezionalo e usa Sposta oppure modifica le coordinate. Usa Sposta visuale o trascina con il tasto destro per muovere la mappa.</p></section>' +
    '<section><label class="setting">Nome mappa <input id="editor-name" maxlength="48" value="' + escapeHtml(editorMap.name) + '"></label>' +
    '<label class="setting">Strumento <select id="editor-tool">' +
    editorOptions([['select', 'Seleziona'], ['move', 'Sposta'], ['pan', 'Sposta visuale'], ...Object.entries(MAP_TYPES)], editorTool) + '</select></label>' +
    '<label class="setting">Oggetti (' + editorMap.objects.length + '/' + MAP_ENTITY_LIMIT + ') <select id="editor-selection">' +
    editorOptions([[-1, 'Nessuna selezione'], ...editorMap.objects.map((o, i) => [i, (i + 1) + ' · ' + (o.name || MAP_TYPES[o.type])])], editorSelection) + '</select></label>' +
    editorInspector(editorMap.objects[editorSelection]) +
    '<h3 class="titleline">Archivio mappe</h3><div class="row opts">' + button('map-save', 'Salva') +
    button('map-export', 'Esporta') + button('map-import', 'Importa') + button('map-new', 'Nuova mappa') + '</div>' +
    (archive.length ? '<label class="setting">Mappe salvate <select id="editor-archive">' +
      editorOptions(archive.map((m, i) => [i, m.name]), Math.max(0, archive.findIndex(m => m.name === editorMap.name))) +
      '</select></label><div class="row">' + button('map-load', 'Carica') + button('map-delete-saved', 'Elimina mappa') + '</div>' : '') +
    '<h3 class="titleline">Partita di prova</h3><div class="row">' + button('map-training', 'Allenamento', 'act hot') +
    button('map-solo', 'Battle Royale') + '</div></section></div>', 'LABORATORIO DI KAIRON', true);

  const canvas = $('editor-canvas');
  canvas.style.touchAction = editorTool === 'pan' ? 'none' : '';
  canvas.oncontextmenu = event => event.preventDefault();
  let pan = null;
  canvas.onpointerdown = event => {
    if (event.button !== 2 && editorTool !== 'pan') return;
    canvas.setPointerCapture(event.pointerId);
    pan = {x: event.clientX, y: event.clientY, center: {...editorCenter}};
  };
  canvas.onpointermove = event => {
    if (!pan) return;
    const scale = MAP_SIZE / (editorZoom * canvas.getBoundingClientRect().width);
    editorCenter.x = clamp(pan.center.x - (event.clientX - pan.x) * scale, 0, MAP_SIZE);
    editorCenter.y = clamp(pan.center.y - (event.clientY - pan.y) * scale, 0, MAP_SIZE);
    drawEditor();
  };
  canvas.onlostpointercapture = () => { pan = null; };
  canvas.onclick = event => {
    if (editorTool === 'pan') return;
    const rect = canvas.getBoundingClientRect(), span = MAP_SIZE / editorZoom;
    const x = clamp(editorCenter.x + ((event.clientX - rect.left) / rect.width - .5) * span, 0, MAP_SIZE - 1);
    const y = clamp(editorCenter.y + ((event.clientY - rect.top) / rect.height - .5) * span, 0, MAP_SIZE - 1);
    const objects = [...editorMap.objects];
    if (editorTool === 'select') {
      let best = span * 14 / rect.width;
      editorSelection = -1;
      for (let i = objects.length - 1; i >= 0; i--) {
        const d = Math.hypot(objects[i].x - x, objects[i].y - y);
        if (d < best) {
          editorSelection = i;
          best = d;
        }
      }
    } else if (editorTool === 'move') {
      const o = objects[editorSelection];
      if (!o) return toast('Seleziona un oggetto da spostare');
      objects[editorSelection] = sanitizeMapObject({...o, x, y, endX: o.endX + x - o.x, endY: o.endY + y - o.y});
      editMapObjects(objects, editorSelection);
    } else {
      if (objects.length >= MAP_ENTITY_LIMIT) return toast('Limite oggetti raggiunto');
      objects.push(sanitizeMapObject({type: editorTool, x, y}));
      editMapObjects(objects, objects.length - 1);
    }
    openMapEditor();
  };
  $('editor-tool').onchange = e => {
    editorTool = e.target.value;
    canvas.style.touchAction = editorTool === 'pan' ? 'none' : '';
  };
  $('editor-name').onchange = e => { editorMap = {...editorMap, name: e.target.value.trim() || 'Mappa personalizzata'}; };
  $('editor-selection').onchange = e => { editorSelection = Number(e.target.value); openMapEditor(); };
  $('editor-zoom').oninput = e => { editorZoom = Number(e.target.value); drawEditor(); };
  for (const field of $('dbody').querySelectorAll('[data-map-prop]')) field.onchange = () => {
    const objects = [...editorMap.objects], old = objects[editorSelection], key = field.dataset.mapProp;
    objects[editorSelection] = sanitizeMapObject({...old, [key]: typeof old[key] === 'number' ? field.valueAsNumber || Number(field.value) : field.value});
    editMapObjects(objects, editorSelection);
    openMapEditor();
  };
  drawEditor();
}

function drawEditor() {
  const c = $('editor-canvas').getContext('2d'), size = c.canvas.width;
  editorAtlas ||= new Island(731);
  const k = size / MAP_SIZE * editorZoom;
  c.fillStyle = '#327d88';
  c.fillRect(0, 0, size, size);
  c.save();
  c.translate(size / 2 - editorCenter.x * k, size / 2 - editorCenter.y * k);
  editorAtlas.drawMap(c, 0, 0, MAP_SIZE * k, MAP_SIZE * k);
  for (const [i, o] of editorMap.objects.entries()) {
    const x = o.x * k, y = o.y * k;
    const color = ({water: '#6be7ff', land: '#c4e783', hill: '#fcbf7c', road: '#ded3a6', boss: '#ff8b67',
      spawn: '#8df3a6', loot: '#ebadff'})[o.type] || '#fbda8a';
    c.strokeStyle = color;
    c.lineWidth = 2;
    if (o.type === 'water' || o.type === 'road') line(c, x, y, o.endX * k, o.endY * k, color, Math.max(2, o.width * k));
    else if (o.type === 'house') c.strokeRect(x - o.width * k / 2, y - o.height * k / 2, o.width * k, o.height * k);
    else if (o.type === 'hill' || o.type === 'land') {
      c.beginPath();
      c.ellipse(x, y, o.width * k / 2, o.height * k / 2, 0, 0, tau);
      c.stroke();
    }
    dot(c, x, y, i === editorSelection ? 7 : 4, color, '#0f1d27', 2);
    if (i === editorSelection || editorZoom >= 4) txt(c, o.name || MAP_TYPES[o.type], x, y - 10, '#fff');
  }
  c.restore();
}

function mapEditorAction(command) {
  if (command === 'editor') { openMapEditor(); return true; }
  if (dialogView !== 'map-editor') return false;
  const objects = editorMap.objects;
  const selected = objects[editorSelection];
  if (command === 'map-save') {
    const archive = customMapArchive(), saved = archive.findIndex(m => m.name === editorMap.name);
    if (saved < 0 && archive.length >= 12) { toast('Archivio pieno · massimo 12 mappe'); return true; }
    if (saved >= 0) archive[saved] = editorMap;
    else archive.push(editorMap);
    if (persistMaps(archive)) toast('Mappa salvata');
  } else if (command === 'map-load' || command === 'map-delete-saved') {
    const archive = customMapArchive(), index = Number($('editor-archive')?.value);
    if (!archive[index]) return true;
    if (command === 'map-load') {
      if (!mapUndo.length || confirm('Sostituire la mappa aperta con quella selezionata?')) loadEditorMap(archive[index]);
      return true;
    }
    if (!confirm('Eliminare la mappa selezionata dall’archivio?')) return true;
    archive.splice(index, 1);
    persistMaps(archive);
  } else if (command === 'map-export') downloadJson('frontiera-zero-mappa.json', JSON.stringify(editorMap));
  else if (command === 'map-import') {
    chooseJson(MAP_MAX_BYTES, text => {
      if (dialogView !== 'map-editor') return;
      const map = decodeCustomMap(JSON.parse(text));
      if (!mapUndo.length || confirm('Sostituire la mappa aperta con la mappa importata?')) loadEditorMap(map);
    });
    return true;
  } else if (command === 'map-new') {
    if (!objects.length || confirm('Creare una nuova mappa al posto di quella aperta?')) {
      loadEditorMap({...editorMap, name: 'Mappa personalizzata', objects: []});
    }
    return true;
  } else if (command === 'map-undo') restoreEditorState(mapUndo, mapRedo);
  else if (command === 'map-redo') restoreEditorState(mapRedo, mapUndo);
  else if (command === 'map-overview') {
    editorZoom = 1;
    editorCenter = {x: MAP_SIZE / 2, y: MAP_SIZE / 2};
  } else if (command === 'map-focus') {
    if (!selected) { toast('Seleziona un oggetto'); return true; }
    editorCenter = {x: selected.x, y: selected.y};
    editorZoom = Math.max(4, editorZoom);
  } else if (command === 'map-delete-object' && selected) {
    editMapObjects(objects.filter((_, i) => i !== editorSelection), -1);
  } else if (command === 'map-duplicate' && selected) {
    if (objects.length >= MAP_ENTITY_LIMIT) { toast('Limite oggetti raggiunto'); return true; }
    editMapObjects([...objects, sanitizeMapObject({...selected, x: selected.x + 95, y: selected.y + 95,
      endX: selected.endX + 95, endY: selected.endY + 95})], objects.length);
  } else if (command === 'map-training' || command === 'map-solo') {
    startGame(structuredClone(editorMap), command === 'map-training' ? 'training' : 'solo');
    return true;
  } else return false;
  openMapEditor();
  return true;
}
