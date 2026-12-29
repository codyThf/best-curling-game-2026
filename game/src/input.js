import { CANVAS_HEIGHT, CANVAS_WIDTH, PHYSICS, SHEET } from './constants.js';

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.spaceDown = false;
    this.lastPointerX = null;
    this.isDragging = false;

    this.onPointerMove = this.handlePointerMove.bind(this);
    this.onPointerDown = this.handlePointerDown.bind(this);
    this.onPointerUp = this.handlePointerUp.bind(this);
    this.onWheel = this.handleWheel.bind(this);
    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);

    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  toCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / (rect.width || CANVAS_WIDTH);
    const scaleY = CANVAS_HEIGHT / (rect.height || CANVAS_HEIGHT);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  handlePointerDown(event) {
    if (event.button !== 0) return;
    this.callbacks.onUnlockAudio();
    const pt = this.toCanvasCoords(event);
    this.isDragging = true;
    this.lastPointerX = pt.x;

    // Clicking on the left delivery area fires the stone immediately if aiming
    if (pt.x < SHEET.hogX && pt.y > SHEET.top && pt.y < SHEET.bottom) {
      this.callbacks.onDeliver();
      return;
    }
    this.callbacks.onAimPointer(pt.x, pt.y);
  }

  handlePointerMove(event) {
    const pt = this.toCanvasCoords(event);
    if (this.lastPointerX !== null) {
      const delta = Math.abs(pt.x - this.lastPointerX);
      if (delta > 3) {
        this.callbacks.onScrubSweep(Math.min(1, delta / 26));
      }
    }
    this.lastPointerX = pt.x;

    if (pt.y >= SHEET.top - 10 && pt.y <= SHEET.bottom + 10) {
      this.callbacks.onAimPointer(pt.x, pt.y);
    }
  }

  handlePointerUp() {
    this.isDragging = false;
  }

  handleWheel(event) {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 2.5 : -2.5;
    this.callbacks.onAdjustWeight(delta);
  }

  handleKeyDown(event) {
    this.callbacks.onUnlockAudio();
    const code = event.code;

    if (code === 'Space') {
      event.preventDefault();
      this.spaceDown = true;
      this.callbacks.onSweepKey(true);
      this.callbacks.onScrubSweep(PHYSICS.scrubBoost * 1.4);
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      this.callbacks.onAdjustWeight(2.5);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      event.preventDefault();
      this.callbacks.onAdjustWeight(-2.5);
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      event.preventDefault();
      this.callbacks.onSweepOrNudge(-1);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      event.preventDefault();
      this.callbacks.onSweepOrNudge(1);
    } else if (code === 'KeyQ' || code === 'KeyE' || code === 'KeyT') {
      this.callbacks.onToggleSpin();
    } else if (code === 'Enter' || code === 'KeyZ') {
      event.preventDefault();
      this.callbacks.onDeliver();
    } else if (code === 'Digit1') {
      this.callbacks.onPresetWeight('guard');
    } else if (code === 'Digit2') {
      this.callbacks.onPresetWeight('draw');
    } else if (code === 'Digit3') {
      this.callbacks.onPresetWeight('takeout');
    } else if (code === 'KeyM') {
      this.callbacks.onToggleMute();
    } else if (code === 'KeyP') {
      this.callbacks.onTogglePause();
    } else if (code === 'KeyR') {
      this.callbacks.onRestart();
    }
  }

  handleKeyUp(event) {
    if (event.code === 'Space') {
      this.spaceDown = false;
      this.callbacks.onSweepKey(false);
    }
  }
}
