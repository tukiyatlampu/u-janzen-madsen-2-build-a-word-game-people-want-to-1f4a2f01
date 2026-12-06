// Keyboard input. Typed letters are queued and taken once by the loop, so a keypress
// between two frames is never lost; one-shot presses (forge, undo, pause, start) are
// queued as bit flags the same way.
export const ACTION_FORGE = 1;
export const ACTION_BACKSPACE = 2;
export const ACTION_PAUSE = 4;
export const ACTION_CONFIRM = 8;

export function createInput() {
  let typed = [];
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      typed.push(event.key.toLowerCase());
      event.preventDefault();
    } else if (event.key === 'Enter') {
      if (!event.repeat) actions |= ACTION_FORGE;
      event.preventDefault();
    } else if (event.key === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (event.key === 'Escape' || event.code === 'KeyP') {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Spacebar') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    }
  });
  // A key released while the tab is hidden never sends keyup; letters are one-shot
  // queues, so nothing sticks — but clear the queue on blur anyway.
  window.addEventListener('blur', () => {
    typed = [];
  });

  return {
    /** Letters typed since the last call, in order. */
    takeTyped() {
      const out = typed;
      typed = [];
      return out;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
