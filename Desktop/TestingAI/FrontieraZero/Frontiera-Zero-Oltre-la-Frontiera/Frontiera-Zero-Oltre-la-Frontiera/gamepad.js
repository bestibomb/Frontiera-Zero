const controllerState = {buttons: [], x: 0, y: 0, aim: null, fire: false, precise: false, sprint: false, crouch: false};
const padActions = [[0, 'jump'], [1, 'reload'], [2, 'use'], [3, 'build'], [4, 'inventory'],
  [5, 'map'], [8, 'back'], [12, 'material'], [14, 'slot-prev'], [15, 'slot-next'], [13, 'part-next']];
const padHint = {Space: 'A', KeyE: 'X', KeyR: 'B', KeyQ: 'Y', KeyM: 'RB', Tab: 'LB', Escape: 'Start', KeyG: 'Croce ↑'};
let activeInput = 'keyboard';

function useInput(device) {
  if (activeInput === device) return;
  const wasTouch = touchMode();
  activeInput = device;
  if (game && wasTouch !== touchMode()) setupTouch();
}

function controlHint(action, touchLabel) {
  if (activeInput === 'controller') return padHint[action] || keyHint(action);
  if (touchMode() && activeInput === 'touch') return touchLabel;
  return keyHint(action);
}

function radialStick(x, y, deadzone) {
  const magnitude = Math.hypot(x, y);
  if (magnitude <= deadzone) return {x: 0, y: 0};
  const scale = clamp((magnitude - deadzone) / (1 - deadzone), 0, 1) / magnitude;
  return {x: x * scale, y: y * scale};
}

function pollGamepad() {
  const c = controllerState, s = profile.status;
  let pad = null;
  if (s.controller && navigator.getGamepads) {
    try {
      pad = Array.prototype.find.call(navigator.getGamepads(), p => p?.connected && p.mapping === 'standard');
    } catch { /* The browser may restrict the Gamepad API. */ }
  }
  if (!pad) {
    if (c.buttons.length) {
      Object.assign(c, {buttons: [], x: 0, y: 0, aim: null, fire: false, precise: false, sprint: false, crouch: false});
      if (activeInput === 'controller') useInput(matchMedia('(pointer:coarse)').matches ? 'touch' : 'keyboard');
    }
    return;
  }
  const buttons = pad.buttons.map(b => b.pressed || b.value > .45);
  const pressed = i => buttons[i] && !c.buttons[i];
  const move = radialStick(pad.axes[0] || 0, pad.axes[1] || 0, s.deadzone);
  const aim = radialStick(pad.axes[2] || 0, pad.axes[3] || 0, s.deadzone);
  const edge = buttons.some((_, i) => pressed(i));
  if (edge || move.x || move.y || aim.x || aim.y) useInput('controller');
  const playing = activeInput === 'controller' && !dialogView;
  c.x = playing ? move.x : 0;
  c.y = playing ? move.y : 0;
  if (playing && (aim.x || aim.y)) c.aim = Math.atan2(aim.y, aim.x);
  c.fire = playing && !!buttons[7];
  c.precise = playing && !!buttons[6];
  c.sprint = playing && !!buttons[10];
  c.crouch = playing && !!buttons[11];
  const toggleMenu = pressed(9);
  const closeMenu = pressed(1) || dialogView === 'inventory' && pressed(4) || dialogView === 'map' && pressed(5);
  const dispatch = edge && padActions.find(([i]) => pressed(i));
  c.buttons = buttons;
  if (dialogView) {
    if (toggleMenu || closeMenu) closeForView();
  } else if (toggleMenu) openPause();
  else if (dispatch) {
    const [, command] = dispatch;
    if (command === 'slot-prev' || command === 'slot-next') {
      game.player.select((Math.max(0, game.player.inv.slot) + (command === 'slot-next' ? 1 : 4)) % 5);
      game.building = false;
    } else if (command === 'part-next') {
      if (game.building) choosePart((PARTS.indexOf(game.shape) + 1) % PARTS.length);
      else emote();
    } else if (command === 'back') action(game.building ? 'editwall' : 'pickaxe');
    else action(command);
  }
}
