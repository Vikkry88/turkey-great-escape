// input.js — keyboard + mouse input for Turkey's Great Escape.
// Arrow keys / A D steer, Space / W / Up jumps, Shift dashes, H hides,
// P pauses, R restarts, Enter starts. Mouse move steers, click starts/dashes.

export class Input {
  constructor(doc) {
    this.doc = doc;
    this.keys = new Set();
    this.steer = 0; // -1 left .. +1 right, from keys or mouse
    this.mouseSteer = 0;
    this.jumpPressed = false;
    this.dashPressed = false;
    this.hidePressed = false;
    this.startPressed = false;
    this.restartPressed = false;
    this.pausePressed = false;
    this.anyPressed = false;
    this._bind();
  }

  _bind() {
    const onDown = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.anyPressed = true;
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.jumpPressed = true;
        e.preventDefault();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.dashPressed = true;
      if (e.code === 'KeyH' || e.code === 'KeyS' || e.code === 'ArrowDown') this.hidePressed = true;
      if (e.code === 'Enter') this.startPressed = true;
      if (e.code === 'KeyR') this.restartPressed = true;
      if (e.code === 'KeyP' || e.code === 'Escape') this.pausePressed = true;
    };
    const onUp = (e) => this.keys.delete(e.code);
    this.doc.addEventListener('keydown', onDown);
    this.doc.addEventListener('keyup', onUp);
    this.doc.addEventListener('mousemove', (e) => {
      // Mouse position steers: left half = left, right half = right.
      const x = e.clientX / (this.doc.defaultView?.innerWidth || 1280);
      this.mouseSteer = (x - 0.5) * 2;
    });
    this.doc.addEventListener('mousedown', () => {
      this.anyPressed = true;
      this.startPressed = true;
      this.dashPressed = true;
    });
    this.doc.addEventListener('blur', () => this.keys.clear());
  }

  // Poll once per frame: returns the current steering intent and consumes
  // the one-shot presses so a single keypress never fires twice.
  poll() {
    let steer = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) steer -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) steer += 1;
    if (steer === 0 && Math.abs(this.mouseSteer) > 0.25) steer = this.mouseSteer;
    this.steer = steer;
    const out = {
      steer,
      jump: this.jumpPressed,
      dash: this.dashPressed,
      hide: this.hidePressed,
      start: this.startPressed,
      restart: this.restartPressed,
      pause: this.pausePressed,
      any: this.anyPressed,
    };
    this.jumpPressed = false;
    this.dashPressed = false;
    this.hidePressed = false;
    this.startPressed = false;
    this.restartPressed = false;
    this.pausePressed = false;
    this.anyPressed = false;
    return out;
  }
}
