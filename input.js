const input = {
  keys: new Set(),
  heldCodes: new Map(),
  mouse: {
    x: 0,
    y: 0
  },
  hasMouse: false,
  aimWorld: null,
  touchAim: null,
  fire: false,
  precise: false,
  stick: {
    x: 0,
    y: 0
  },
  sprint: false,
  crouch: false,
  zoom: 1
};
function onKey(e) {
  if (captureBinding(e)) return;
  if (e.altKey || e.metaKey || e.ctrlKey && !game) return;
  const physical = normalizeKey(e.code);
  const code = Object.keys(DEFAULT_BINDINGS).find(action => profile.status.bindings[action] === physical) ||
    (physical === 'Escape' ? 'Escape' : null);
  if (dialogView) {
    if (e.code === 'Escape' || dialogView === 'map' && code === 'KeyM' && e.target.tagName !== 'INPUT' ||
        dialogView === 'inventory' && code === 'Tab' && !e.shiftKey && (e.code !== 'Tab' || !e.target.matches('input,select'))) {
      e.preventDefault();
      return closeForView();
    }
    if (e.code === 'Tab') {
      const items = [...$('dialog').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')];
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault();
        items.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
        e.preventDefault();
        items[0]?.focus();
      }
    }
    return;
  }
  if (!game || !code) return;
  useInput('keyboard');
  e.preventDefault();
  input.heldCodes.set(e.code, code);
  input.keys.add(code);
  if (e.repeat) return;
  const a = game.player;
  if (/^Digit[1-5]$/.test(code)) {
    a.select(+code.slice(-1) - 1);
    game.building = false;
    return;
  }
  const index = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'].indexOf(code);
  if (index >= 0) return choosePart(index);
  switch (code) {
    case 'Escape':
      openPause();
      break;
    case 'Space':
      game.jump();
      break;
    case 'KeyE':
      if (!a.alive) spectateNext();else game.interact();
      break;
    case 'KeyR':
      rotateOrReload();
      break;
    case 'KeyQ':
      toggleBuild();
      break;
    case 'KeyF':
      game.edit();
      break;
    case 'KeyG':
      cycleMat();
      break;
    case 'KeyM':
      openAtlas();
      break;
    case 'Tab':
      invSlot = Math.max(0, a.inv.slot);
      openInventory();
      break;
    case 'Digit6':
      a.select(-1);
      game.building = false;
      break;
    case 'KeyT':
      openSquadWheel();
      break;
    case 'KeyB':
      emote();
      break;
  }
}
addEventListener('keydown', onKey);
addEventListener('keyup', e => {
  const action = input.heldCodes.get(e.code);
  input.heldCodes.delete(e.code);
  if (action && !Array.from(input.heldCodes.values()).includes(action)) input.keys.delete(action);
});
addEventListener('blur', () => {
  resetInput();
  if (game && !game.ended && !game.paused) openPause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resetInput();
    resetFrameClock();
    if (game && !game.paused) openPause();
  }
});
screenCanvas.addEventListener('contextmenu', e => e.preventDefault());
let aimPointer = null;
function setAim(e, drag = null) {
  if (!game) return;
  useInput(e.pointerType === 'touch' ? 'touch' : 'keyboard');
  const sensitivity = profile.status.sensitivity;
  input.mouse.x = innerWidth / 2 + (e.clientX - innerWidth / 2) * sensitivity;
  input.mouse.y = innerHeight / 2 + (e.clientY - innerHeight / 2) * sensitivity;
  if (e.pointerType === 'touch') {
    const rect = screenCanvas.getBoundingClientRect();
    const dx = drag ? e.clientX - drag.x : e.clientX - rect.width / 2,
      dy = drag ? e.clientY - drag.y : e.clientY - rect.height / 2;
    if (Math.hypot(dx, dy) > 6) {
      input.touchAim = Math.atan2(dy, dx);
      input.aimWorld = {
        x: game.player.x + Math.cos(input.touchAim) * 108,
        y: game.player.y + Math.sin(input.touchAim) * 108
      };
    }
  } else {
    input.hasMouse = true;
    input.touchAim = null;
    input.aimWorld = game.screenWorld(input.mouse.x, input.mouse.y);
  }
}
screenCanvas.addEventListener('pointerdown', e => {
  if (!game || dialogView) return;
  screenCanvas.focus();
  setAim(e);
  if (e.pointerType === 'touch') {
    aimPointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY
    };
    screenCanvas.setPointerCapture(e.pointerId);
  } else if (e.button === 0) {
    input.fire = true;
    input.tapFire = true;
  } else if (e.button === 2) input.precise = true;
});
screenCanvas.addEventListener('pointermove', e => {
  if (!dialogView && (e.pointerType !== 'touch' || aimPointer?.id === e.pointerId)) setAim(e, e.pointerType === 'touch' ? aimPointer : null);
});
addEventListener('pointerup', e => {
  if (e.pointerType !== 'touch') {
    if (e.button === 0) input.fire = false;
    if (e.button === 2) input.precise = false;
  }
  if (aimPointer?.id === e.pointerId) aimPointer = null;
});
screenCanvas.addEventListener('pointercancel', () => {
  input.fire = false;
  aimPointer = null;
});
screenCanvas.addEventListener('wheel', e => {
  if (!game) return;
  e.preventDefault();
  input.zoom = clamp(input.zoom - Math.sign(e.deltaY) * .08, .72, 1.4);
}, {
  passive: false
});
function setupTouch() {
  const area = $('touch'),
    enabled = touchMode();
  $('arena').classList.toggle('touchactive', enabled);
  if (!enabled) {
    area.innerHTML = '';
    return;
  }
  const flip = profile.status.left ? 'left' : 'right',
    other = profile.status.left ? 'right' : 'left',
    scale = profile.status.buttons || 1;
  area.innerHTML = '<div class="stick" role="group" aria-label="Joystick" style="' + other + ':16px;' + flip + ':auto"><b></b></div>' + [['fire', 'Fuoco', 20, 89], ['jump', 'Salta', 86, 134], ['use', 'Usa', 85, 84], ['touchmenu', '✦', 17, 158], ['reload', 'R', 133, 98]].map(([k, s, x, y]) => '<button class="touchbtn ' + (k === 'fire' ? 'fire' : '') + '" ' + (k !== 'fire' ? 'data-action="' + k + '"' : 'id="touchfire"') + ' style="' + flip + ':' + x + 'px;bottom:' + y + 'px;transform:scale(' + scale + ')">' + s + '</button>').join('');
  const stick = area.querySelector('.stick'),
    cap = stick.querySelector('b');
  let stickId = null;
  const drag = e => {
    if (e.pointerId !== stickId) return;
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      n = Math.max(profile.status.touchRange, Math.hypot(x, y));
    input.stick = {
      x: x / n,
      y: y / n
    };
    cap.style.transform = 'translate(' + x / n * 27 + 'px,' + y / n * 27 + 'px)';
  };
  stick.onpointerdown = e => {
    useInput('touch');
    stickId = e.pointerId;
    stick.setPointerCapture(stickId);
    drag(e);
  };
  stick.onpointermove = drag;
  stick.onlostpointercapture = () => {
    stickId = null;
    input.stick = {
      x: 0,
      y: 0
    };
    cap.style.transform = '';
  };
  const use = area.querySelector('[data-action="use"]');
  use.onpointerdown = e => {
    if (e.pointerType === 'touch') use.setPointerCapture(e.pointerId);
  };
  use.onpointerup = e => {
    if (e.pointerType !== 'touch') return;
    const r = use.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) action('use');
  };
  use.onclick = e => {
    if (e.pointerType === 'touch') e.stopPropagation();
  };
  const fire = $('touchfire');
  let origin = null;
  fire.onpointerdown = e => {
    useInput('touch');
    input.fire = true;
    input.tapFire = true;
    origin = {
      x: e.clientX,
      y: e.clientY
    };
    fire.setPointerCapture(e.pointerId);
    if (input.touchAim == null) {
      const f = game.closest(game.agents.near(game.player.x, game.player.y, 450), game.player, 450, a => sameLayer(game.player, a) && a.team !== game.player.team && a.alive);
      input.touchAim = f ? game.look(game.player, f) : game.player.angle;
    }
  };
  fire.onpointermove = e => {
    if (origin) setAim(e, origin);
  };
  fire.onlostpointercapture = () => {
    input.fire = false;
    origin = null;
  };
}
window.addEventListener('resize', () => {
  if (game) {
    setupTouch();
    drawGame(game);
  }
});
