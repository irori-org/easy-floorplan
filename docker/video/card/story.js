import { plan } from './plan.js';

const clone = (x) => structuredClone(x);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const deepAll = (root, selector) => {
  const all = [...root.querySelectorAll(selector)];
  for (const el of root.querySelectorAll('*')) {
    if (el.shadowRoot) all.push(...deepAll(el.shadowRoot, selector));
  }
  return all;
};

// CDP screencast ignores deviceScaleFactor, so zoom the 1280x720 stage by 1.5x to fill 1920x1080.
const Z = 1.5;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const scenes = [
  'Your home as a live floorplan',
  'Draw walls and doors',
  'Choose a Home Assistant entity',
  'Tap to control lights',
  'Follows the sun',
  '3D view',
  '',
];

class VideoCard extends HTMLElement {
  /** @type {any} */
  config;
  /** @type {any} */
  _hass;
  /** @type {any} */
  movie;
  /** @type {any} */
  card;
  /** @type {any} */
  editor;
  /** @type {any} */
  edited;
  /** @type {Array<{ t: number; event: string; data: any }>} */
  events = [];
  /** @type {number | undefined} */
  started;
  /** @type {any} */
  sunState;
  /** @type {{ elevation: number; azimuth: number } | undefined} */
  sunTarget;
  /** @type {{ x: number; y: number } | undefined} */
  pointer;
  /** @type {ReturnType<typeof setInterval> | undefined} */
  sunHold;
  running = false;
  ramping = false;

  /** @param {string} selector @returns {any} */
  $(selector) {
    return this.shadowRoot?.querySelector(selector);
  }

  setConfig(c) {
    this.config = c;
  }
  set hass(h) {
    this._hass = h;
    if (this.card) this.card.hass = h;
    if (this.editor) this.editor.hass = h;
  }
  get hass() {
    return this._hass;
  }
  getCardSize() {
    return 12;
  }
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' });
    // Home Assistant can load this file before the card bundle.
    Promise.all(['easy-floorplan-card', 'easy-floorplan-card-editor'].map((tag) => customElements.whenDefined(tag)))
      .then(() => this.build())
      .catch(console.error);
  }

  build() {
    if (!this.shadowRoot) return;
    this.shadowRoot.innerHTML = `<style>
      :host {
        display: block;
        font-family: 'Noto Sans', Arial, sans-serif;
        --primary-text-color: #29434c;
        --secondary-text-color: #70858b;
        --primary-color: #007e7a;
        --text-primary-color: white;
        --card-background-color: #fbfaf6;
        --ha-card-background: #fbfaf6;
        --ha-card-border-width: 0;
        --ha-card-box-shadow: none;
        --divider-color: #dce4e3;
        --secondary-background-color: #edf1ee;
        --ha-card-border-radius: 12px;
      }
      * { box-sizing: border-box; }
      .movie {
        position: fixed;
        inset: 0;
        zoom: 1.5;
        z-index: 10000;
        overflow: hidden;
        background: #f4f3ed;
        color: #29434c;
        transition: background 1400ms ease, color 1400ms ease;
      }
      .header {
        position: absolute;
        left: 48px;
        right: 48px;
        top: 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 44px;
        gap: 27px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 11px;
        font-size: 19px;
        font-weight: 600;
        letter-spacing: -0.5px;
        white-space: nowrap;
      }
      .logo { width: 36px; height: 36px; display: block; }
      .brand small {
        font-size: 11px;
        display: block;
        font-weight: 400;
        letter-spacing: 0;
        margin-top: 2px;
        color: #677e80;
        transition: color 1400ms ease;
      }
      h1 {
        font-size: 34px;
        font-weight: 500;
        line-height: 1.2;
        letter-spacing: -0.4px;
        margin: 0;
        text-align: right;
        opacity: 1;
        transition: opacity 180ms ease;
      }
      h1.fading { opacity: 0; }
      .media {
        position: absolute;
        left: 48px;
        right: 48px;
        top: 84px;
        bottom: 22px;
        background: #fbfaf6;
        border: 1px solid #dae3dd;
        border-radius: 15px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        transition: background 1400ms ease, border-color 1400ms ease;
      }
      .media > easy-floorplan-card {
        width: 810px;
        flex: none;
        display: block;
      }
      .media.with-controls > easy-floorplan-card {
        width: 735px;
      }
      .media > easy-floorplan-card-editor {
        width: 100%;
        height: 100%;
        overflow: hidden;
        display: none;
        padding: 10px;
        font-size: 16px;
      }
      .media.editing { background: #fff; }
      .media.editing > easy-floorplan-card { display: none; }
      .media.editing > easy-floorplan-card-editor { display: block; }
      .pointer-layer {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        overflow: hidden;
        pointer-events: none;
      }
      .cursor {
        position: absolute;
        left: 0;
        top: 0;
        pointer-events: none;
        z-index: 20;
        opacity: 0;
        filter: drop-shadow(0 4px 4px #0003);
        width: 38px;
        height: 51px;
        transform: translate(1300px, 500px);
        transition: opacity 180ms ease;
      }
      .ring {
        position: absolute;
        left: 0;
        top: 0;
        width: 98px;
        height: 98px;
        border: 4px solid #069e94;
        border-radius: 50%;
        opacity: 0;
        z-index: 19;
        pointer-events: none;
      }
      .ring.click { animation: ripple 0.55s ease-out; }
      @keyframes ripple {
        0% { opacity: 0.85; scale: 0.35; }
        100% { opacity: 0; scale: 1.15; }
      }
      .controls {
        position: absolute;
        bottom: 2px;
        right: 48px;
        display: flex;
        gap: 8px;
        z-index: 100;
      }
      .controls button {
        font: 600 14px inherit;
        padding: 8px 16px;
        border: 1px solid #b6cac0;
        border-radius: 7px;
        background: #fff;
        color: #1b574e;
        cursor: pointer;
      }
      .recording .controls { display: none; }
      .night {
        background: #10232c;
        color: #e6eeeb;
        --primary-text-color: #d1e3e6;
        --secondary-text-color: #aac1c7;
        --card-background-color: #19313b;
        --ha-card-background: #19313b;
        --divider-color: #40575e;
        --secondary-background-color: #223a43;
        --primary-color: #53c6b1;
      }
      .night .media { background: #19313b; border-color: #314b51; }
      .night .brand small { color: #a8bdc0; }
      .shade {
        position: absolute;
        inset: 80px 40px 16px;
        background: #f4f3ed;
        pointer-events: none;
        opacity: 0;
        z-index: 30;
        transition: opacity 220ms ease;
      }
      .debug { display: none; }
      .end {
        position: absolute;
        inset: 0;
        z-index: 10050;
        background: #f4f3ed;
        color: #29434c;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        opacity: 0;
        transition: opacity 420ms ease;
        pointer-events: none;
      }
      .end img { width: 64px; height: 64px; }
      .end b { font-size: 40px; font-weight: 600; letter-spacing: -0.6px; }
      .end span { font-size: 19px; color: #536b70; }
      .end em {
        font-style: normal;
        margin-top: 12px;
        font-size: 17px;
        font-weight: 600;
        color: #007e7a;
        letter-spacing: 0.1px;
      }
      .end.show { opacity: 1; }
    </style>
    <div class="movie" data-state="ready">
      <div class="header">
        <div class="brand">
          <img class="logo" src="/local/icon.svg" alt="">
          <div>Easy Floorplan<small>for Home Assistant</small></div>
        </div>
        <h1></h1>
      </div>
      <div class="media">
        <easy-floorplan-card></easy-floorplan-card>
        <easy-floorplan-card-editor></easy-floorplan-card-editor>
      </div>
      <div class="shade"></div>
      <div class="controls">
        <button id="play">Play full draft</button>
        <button id="edit">Preview editor</button>
        <button id="connect">Preview connection</button>
        <button id="sun">Preview night</button>
        <button id="three">Preview 3D</button>
      </div>
      <pre class="debug"></pre>
      <div class="end">
        <img src="/local/icon.svg" alt="">
        <b>Easy Floorplan</b>
        <span>Your home as a live floorplan for Home Assistant</span>
        <em>Available on HACS</em>
      </div>
    </div>
    <div class="pointer-layer" popover="manual">
      <div class="ring"></div>
      <svg class="cursor" viewBox="0 0 25 34">
        <path d="M2 2V27L8.5 20L14 32L19 29L13 18H23Z" fill="#fff" stroke="#1c3f45" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    </div>`;

    this.movie = this.$('.movie');
    this.card = this.$('easy-floorplan-card');
    this.editor = this.$('easy-floorplan-card-editor');
    this.card.setConfig(clone(plan));
    this.card.hass = this.hass;
    this.editor.hass = this.hass;

    this.$('#play').onclick = () =>
      this.run().catch((e) => {
        this.movie.dataset.state = 'error';
        this.movie.classList.remove('recording');
        this.$('.debug').textContent = e.stack || String(e);
        console.error(e);
      });
    this.$('#edit').onclick = () => this.editScene();
    this.$('#connect').onclick = () => this.previewConnect();
    this.$('#sun').onclick = () => this.previewNight();
    this.$('#three').onclick = () => this.preview3d();

    this.editor.addEventListener('config-changed', (ev) => {
      this.edited = clone(ev.detail.config);
      this.log('editor-config', ev.detail.config.floors[0].walls.length);
    });

    this.scene(0);
    this.raisePointer();
    this.events = [];
    this.serviceReset().then(() => this.sun(34, 150)).catch(console.error);
  }

  // Keep cursor and click ripple above native top-layer popovers (such as ha-entity-picker).
  raisePointer() {
    const layer = this.$('.pointer-layer');
    if (!layer?.showPopover) return;
    try {
      layer.hidePopover();
    } catch {}
    try {
      layer.showPopover();
    } catch {}
  }

  log(event, data) {
    this.events ??= [];
    this.events.push({
      t: Math.round(performance.now() - (this.started ?? performance.now())),
      event,
      data,
    });
    this.$('.debug').textContent = JSON.stringify(this.events);
  }

  async serviceReset() {
    await this.hass.callService('light', 'turn_on', {
      entity_id: 'light.living_room_rgbww_lights',
      rgb_color: [255, 184, 96],
      brightness: 235,
    });
    await this.hass.callService('light', 'turn_on', {
      entity_id: 'light.ceiling_lights',
      rgb_color: [92, 150, 255],
      brightness: 235,
    });
    await this.hass.callService('light', 'turn_on', {
      entity_id: 'light.kitchen_lights',
      rgb_color: [99, 216, 192],
      brightness: 210,
    });
    await this.hass.callService('light', 'turn_off', {
      entity_id: ['light.living_room_rgbww_lights', 'light.ceiling_lights', 'light.kitchen_lights'],
    });
    await this.hass.callService('input_boolean', 'turn_off', {
      entity_id: 'input_boolean.front_door',
    });
  }

  async sun(elevation, azimuth = 155) {
    this.sunTarget = { elevation, azimuth };
    this.sunState ??= this.hass.states['sun.sun'];
    const a = this.sunState?.attributes ?? {};
    await this.hass.callApi('POST', 'states/sun.sun', {
      state: elevation > 0 ? 'above_horizon' : 'below_horizon',
      attributes: { ...a, elevation, azimuth },
    });
    this.log('sun', [elevation, azimuth]);
  }

  async sunRamp(fromEl, toEl, fromAz, toAz, ms) {
    const steps = Math.round(ms / 110);
    let nightOn = false;
    for (let i = 0; i <= steps; i++) {
      const t = ease(i / steps);
      const el = Math.round((fromEl + (toEl - fromEl) * t) * 10) / 10;
      const az = Math.round((fromAz + (toAz - fromAz) * t) * 10) / 10;
      if (!nightOn && el <= 9) {
        nightOn = true;
        this.movie.classList.add('night');
      }
      await this.sun(el, az);
      await delay(Math.max(10, ms / steps - 15));
    }
  }

  scene(i, { editing = false, controls = false } = {}) {
    this.$('h1').textContent = scenes[i];
    this.$('h1').classList.remove('fading');
    this.$('.media').classList.toggle('editing', editing);
    this.$('.media').classList.toggle('with-controls', controls);
    this.$('.end').classList.toggle('show', i === 6);
    this.$('.cursor').style.opacity = 0;
    this.movie.dataset.scene = String(i);
    this.log('scene', i);
  }

  async swapTitle(i) {
    const h1 = this.$('h1');
    h1.classList.add('fading');
    await delay(190);
    h1.textContent = scenes[i];
    this.movie.dataset.scene = String(i);
    this.log('scene', i);
    h1.classList.remove('fading');
    await delay(160);
  }

  async cut(i, opts = {}) {
    const h1 = this.$('h1');
    h1.classList.add('fading');
    this.$('.shade').style.opacity = 1;
    await delay(230);
    this.scene(i, opts);
    this.$('.shade').style.opacity = 0;
    await delay(230);
  }

  async move(x, y, ms = 420) {
    const cursor = this.$('.cursor');
    cursor.style.opacity = 1;
    const from = this.pointer ?? { x: x - 90, y: y + 75 };
    const start = performance.now();
    await new Promise((resolve) => {
      const tick = () => {
        const t = Math.min(1, (performance.now() - start) / ms);
        const e = ease(t);
        const px = from.x + (x - from.x) * e;
        const py = from.y + (y - from.y) * e;
        cursor.style.transform = `translate(${px}px,${py}px)`;
        if (t < 1) requestAnimationFrame(tick);
        else resolve(undefined);
      };
      requestAnimationFrame(tick);
    });
    this.pointer = { x, y };
  }

  pulse(x, y) {
    const ring = this.$('.ring');
    ring.style.left = `${x - 49}px`;
    ring.style.top = `${y - 49}px`;
    ring.classList.remove('click');
    void ring.offsetWidth;
    ring.classList.add('click');
  }

  async act(el, type = 'click', moveMs = 420) {
    if (!el) throw new Error('Missing target for ' + type);
    const r = el.getBoundingClientRect();
    const x = r.x + r.width / 2;
    const y = r.y + r.height / 2;
    await this.move(x, y, moveMs);
    this.pulse(x, y);
    if (type === 'action') {
      el.dispatchEvent(new CustomEvent('action', { bubbles: true, composed: true, detail: { action: 'tap' } }));
    } else {
      el.click();
    }
    await delay(260);
  }

  async tapItem(id) {
    await this.act(this.card.shadowRoot.querySelector(`[data-id="${id}"]`), 'action', 420);
    this.log('tap', id);
  }

  async prepareEditor(config) {
    this.editor.setConfig(clone(config));
    this.editor.hass = this.hass;
    await this.editor.updateComplete;
    await delay(100);
    const ws = this.editor.shadowRoot.querySelector('.workspace');
    const m = this.$('.media').getBoundingClientRect();
    if (ws) {
      ws.style.height = `${Math.floor((m.bottom - ws.getBoundingClientRect().top) / Z - 12)}px`;
      await delay(60);
    }
    this.editor._fitView();
    const w = this.editor._canvasWrap;
    if (w) {
      const c = this.editor._config;
      this.editor._zoom = Math.min(1, Math.floor((w.clientHeight * c.width) / ((w.clientWidth - 2) * c.height) * 100) / 100);
      this.editor._scrollCanvas(0, 0);
      this.editor.requestUpdate();
      this.log('fit', [w.clientWidth, w.clientHeight, Math.round(w.getBoundingClientRect().width), this.editor._zoom]);
    }
    await this.editor.updateComplete;
    await delay(150);
  }

  svgPoint(x, y) {
    const svg = this.editor.shadowRoot.querySelector('.stage > svg');
    const q = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    return { x: q.x, y: q.y };
  }

  async dragPlan(from, to, ms = 850) {
    const svg = this.editor.shadowRoot.querySelector('.stage > svg');
    const a = this.svgPoint(from[0], from[1]);
    const b = this.svgPoint(to[0], to[1]);
    await this.move(a.x, a.y, 380);
    this.pulse(a.x, a.y);
    const opts = {
      bubbles: true,
      composed: true,
      pointerId: 21,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      buttons: 1,
    };
    svg.dispatchEvent(new PointerEvent('pointerdown', { ...opts, clientX: a.x, clientY: a.y }));
    const start = performance.now();
    await new Promise((resolve) => {
      const tick = () => {
        const t = Math.min(1, (performance.now() - start) / ms);
        const e = ease(t);
        const x = a.x + (b.x - a.x) * e;
        const y = a.y + (b.y - a.y) * e;
        this.$('.cursor').style.transform = `translate(${x}px,${y}px)`;
        svg.dispatchEvent(new PointerEvent('pointermove', { ...opts, clientX: x, clientY: y }));
        if (t < 1) requestAnimationFrame(tick);
        else resolve(undefined);
      };
      requestAnimationFrame(tick);
    });
    svg.dispatchEvent(new PointerEvent('pointerup', { ...opts, buttons: 0, clientX: b.x, clientY: b.y }));
    this.pointer = b;
    await delay(180);
  }

  async placeDoor(x, y) {
    const svg = this.editor.shadowRoot.querySelector('.stage > svg');
    const p = this.svgPoint(x, y);
    await this.move(p.x, p.y, 380);
    this.pulse(p.x, p.y);
    const o = {
      bubbles: true,
      composed: true,
      pointerId: 22,
      pointerType: 'mouse',
      clientX: p.x,
      clientY: p.y,
      button: 0,
      isPrimary: true,
    };
    svg.dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1 }));
    svg.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
    await delay(240);
  }

  // Keep the house's existing rooms, furniture and devices visible while drawing the last two walls
  // and their doors so Scene 1 flows directly into Scene 2 on the exact same canvas.
  editorStartConfig() {
    const c = clone(plan);
    c.title = 'Maple Street';
    c.floors[0].walls = c.floors[0].walls.filter((w) => !['living', 'hall'].includes(w.id));
    c.floors[0].openings = c.floors[0].openings.filter((o) => !['door-office', 'door-bath'].includes(o.id));
    c.floors[0].items = c.floors[0].items.map((i) => (i.id === 'kitchen-light' ? { ...i, entity: '' } : i));
    return c;
  }

  async editScene() {
    this.movie.classList.remove('night');
    this.scene(1, { editing: true });
    await this.prepareEditor(this.editorStartConfig());
  }

  async drawSequence() {
    await this.act(this.editor.shadowRoot.querySelector('button[title="Wall"]'), 'click', 340);
    await this.dragPlan([60, 420], [580, 420], 720);
    await this.dragPlan([760, 310], [760, 660], 560);
    await this.act(this.editor.shadowRoot.querySelector('button[title="Door"]'), 'click', 320);
    await this.placeDoor(420, 420);
    await this.placeDoor(760, 530);
    await delay(260);
    this.log('build-complete', this.edited?.floors[0].walls.length);
  }

  async selectKitchenLightOnCanvas() {
    const selectBtn = this.editor.shadowRoot.querySelector('button[title="Select"]');
    if (selectBtn) await this.act(selectBtn, 'click', 320);
    const p = this.svgPoint(830, 165);
    await this.move(p.x, p.y, 400);
    this.pulse(p.x, p.y);
    this.editor._selection = [{ kind: 'item', id: 'kitchen-light' }];
    await this.editor.updateComplete;
    await this.editor._choosePage('properties');
    await this.editor.updateComplete;
    const side = this.editor.shadowRoot.querySelector('.side');
    if (side) side.scrollTop = 0;
    await delay(250);
  }

  async previewConnect() {
    this.movie.classList.remove('night');
    this.scene(2, { editing: true });
    const c = clone(plan);
    c.title = 'Maple Street';
    c.floors[0].items = c.floors[0].items.map((i) => (i.id === 'kitchen-light' ? { ...i, entity: '' } : i));
    await this.prepareEditor(c);
    this.editor._selection = [{ kind: 'item', id: 'kitchen-light' }];
    await this.editor.updateComplete;
    await this.editor._choosePage('properties');
    await this.editor.updateComplete;
    const side = this.editor.shadowRoot.querySelector('.side');
    if (side) side.scrollTop = 0;
  }

  async bindEntity() {
    const picker = deepAll(this.editor.shadowRoot, 'ha-entity-picker')[0];
    if (!picker) throw new Error('Native entity picker missing');
    const generic = picker.shadowRoot.querySelector('ha-generic-picker');
    const field = generic.shadowRoot.querySelector('ha-picker-field');
    await this.act(field, 'click', 360);

    // Keep the native popover anchored cleanly inside the frame without overlapping Apply.
    for (let i = 0; i < 20; i++) {
      const pop = deepAll(document, 'wa-popover')[0];
      if (pop) {
        pop.style.zoom = String(1 / Z);
        await delay(50);
        const body = pop.shadowRoot?.querySelector('.body') || pop;
        const r = body.getBoundingClientRect();
        const maxRight = window.innerWidth - 110;
        if (r.right > maxRight) {
          const shift = Math.ceil((r.right - maxRight) * Z);
          body.style.position = 'relative';
          body.style.left = `${-shift}px`;
        }
        this.raisePointer();
        break;
      }
      await delay(25);
    }
    await delay(180);

    const roots = [];
    const walk = (root) => {
      roots.push(root);
      for (const x of root.querySelectorAll('*')) if (x.shadowRoot) walk(x.shadowRoot);
    };
    walk(document);
    let input = roots
      .flatMap((r) => [...r.querySelectorAll('input')])
      .find((e) => e.getBoundingClientRect().width > 0 && e.getAttribute('placeholder')?.toLowerCase() === 'search');
    if (!input) {
      input = roots
        .flatMap((r) => [...r.querySelectorAll('input')])
        .filter((e) => e.getBoundingClientRect().width > 0)
        .at(-1);
    }
    if (input) {
      input.value = 'lights';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
    await delay(800);

    const matches = [];
    const walk2 = (r) => {
      for (const el of r.querySelectorAll('*')) {
        if (
          el.tagName === 'HA-COMBO-BOX-ITEM' &&
          el.textContent.includes('Kitchen Lights') &&
          el.getBoundingClientRect().height > 0
        ) {
          matches.push(el);
        }
        if (el.shadowRoot) walk2(el.shadowRoot);
      }
    };
    walk2(document);
    if (!matches.length) throw new Error('Filtered native entity choice missing');
    this.raisePointer();
    await this.act(matches[0], 'click', 420);
    await delay(850);
    this.log('bound-entity', this.edited?.floors[0].items.find((i) => i.id === 'kitchen-light')?.entity);
    this.$('.cursor').style.opacity = 0;
  }

  livePlanWithControls(overrides = {}) {
    return {
      ...clone(plan),
      showViewControls: true,
      ...overrides,
    };
  }

  async previewNight() {
    this.scene(4, { controls: true });
    this.movie.classList.add('night');
    await this.sun(-8, 225);
    await this.hass.callService('light', 'turn_on', {
      entity_id: ['light.living_room_rgbww_lights', 'light.ceiling_lights', 'light.kitchen_lights'],
    });
    this.card.setConfig(this.livePlanWithControls());
    await this.card.updateComplete;
  }

  async preview3d() {
    this.scene(5, { controls: true });
    this.movie.classList.add('night');
    await this.sun(-8, 225);
    await this.hass.callService('light', 'turn_on', {
      entity_id: ['light.living_room_rgbww_lights', 'light.ceiling_lights', 'light.kitchen_lights'],
    });
    this.card.setConfig(this.livePlanWithControls({ view: '3d' }));
    await this.card.updateComplete;
  }

  async run() {
    if (this.running) return;
    this.running = true;
    try {
      await this.playStory();
    } finally {
      this.running = false;
      this.ramping = false;
      clearInterval(this.sunHold);
    }
  }

  async playStory() {
    this.events = [];
    this.movie.classList.add('recording');
    this.movie.classList.remove('night');
    this.movie.dataset.state = 'preparing';

    await this.serviceReset();
    await this.sun(34, 150);
    await this.hass.callService('light', 'turn_on', { entity_id: 'light.living_room_rgbww_lights' });
    this.card.setConfig(clone(plan));
    this.card._goToFloor(plan.floors, 'ground');
    await this.card.updateComplete;
    this.scene(0);

    // Wait for sun.sun and sunDimming brightness transitions to settle fully in daylight before epoch.
    for (let i = 0; i < 30; i++) {
      if ((this.hass.states['sun.sun']?.attributes?.elevation ?? -90) >= 30) break;
      await delay(100);
    }
    await delay(2600);

    this.sunHold = setInterval(() => {
      if (!this.ramping && this.sunTarget) {
        this.sun(this.sunTarget.elevation, this.sunTarget.azimuth).catch(() => {});
      }
    }, 700);

    this.started = performance.now();
    this.log('epoch', Date.now());
    this.movie.dataset.state = 'recording';

    // Scene 0: Live 2D daylit plan with sunlight + front door opening (~2.5 s)
    await delay(650);
    await this.hass.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.front_door' });
    this.log('front-door', 'open');
    await delay(1850);

    // Scene 1: Editor — draw the two missing interior walls and their doors (~5.2 s)
    await this.cut(1, { editing: true });
    this.hass.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.front_door' });
    await this.prepareEditor(this.editorStartConfig());
    await delay(180);
    await this.drawSequence();

    // Scene 2: Same editor canvas — select Kitchen light, pick entity, click Apply (~4.5 s)
    await this.swapTitle(2);
    await this.selectKitchenLightOnCanvas();
    await this.bindEntity();

    // Scene 3: Live 2D card with view controls — tap Reading lamp & Kitchen light in daylight (~2.8 s)
    await this.cut(3, { controls: true });
    this.card.setConfig(this.livePlanWithControls());
    this.card._goToFloor(plan.floors, 'ground');
    await this.card.updateComplete;
    await delay(280);
    await this.tapItem('lamp');
    await delay(340);
    await this.tapItem('kitchen-light');
    await delay(480);
    this.$('.cursor').style.opacity = 0;

    // Scene 4: Continuous day-to-night on the same card — sun sweeps and sets, night dims in (~3.3 s)
    await this.swapTitle(4);
    this.ramping = true;
    await this.sunRamp(34, -8, 150, 228, 2700);
    this.ramping = false;
    await delay(350);

    // Scene 5: Continuous switch to 3D via the card's own 3D button + 90 deg rotation (~3.5 s)
    await this.swapTitle(5);
    const btn3d = deepAll(this.card.shadowRoot, 'button[aria-label="3D isometric"]')[0];
    await this.act(btn3d, 'click', 380);
    this.log('view-3d', !!btn3d);
    await delay(750);
    const rot = deepAll(this.card.shadowRoot, 'button[aria-label="Rotate right"]')[0];
    await this.act(rot, 'click', 360);
    this.log('rotate', !!rot);
    await delay(1150);
    this.$('.cursor').style.opacity = 0;

    // Scene 6: End card (~2.0 s) — keep .night under .end so the card never flashes light during fade-in.
    this.scene(6);
    await delay(2000);

    this.movie.dataset.state = 'finished';
    clearInterval(this.sunHold);
    this.log('finished', Math.round(performance.now() - this.started));

    // Restore original sun elevation/azimuth.
    const origEl = this.sunState?.attributes?.elevation ?? 10;
    const origAz = this.sunState?.attributes?.azimuth ?? 180;
    await this.sun(origEl, origAz);
  }
}

customElements.define('easy-floorplan-video-card', VideoCard);
