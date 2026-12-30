// Arranque y bucle: simulación a 20 pasos por segundo, minero a 60 y dibujo a la cadencia de la pantalla.
import './ui/style.css.js';
import { Scene } from './render/scene.js';
import { Game, TPS } from './sim/game.js';
import { serialize, deserialize } from './sim/save.js';
import { UI } from './ui/ui.js';
import { Overlay } from './ui/overlay.js';
import { bind } from './ui/input.js';
import { menu } from './ui/menu.js';
import { set, saveSet } from './ui/settings.js';
import { setAtlas } from './ui/dom.js';
import { UI_PNG } from './data/ui.gen.js';
import { Audio } from './audio/audio.js';
import * as DB from './storage.js';
const $ = i => document.getElementById(i);
class App {
  constructor() { this.g = null; this.paused = false; this.acc = 0; this.pacc = 0; this.al = 0; this.t0 = 0; this.savT = 0; this.fps = 60; this.slot = null; this.savedAt = 0; this.audio = new Audio(); this.speed = 1; }
  async init() {
    for (const k in UI_PNG) document.documentElement.style.setProperty('--' + k, `url(${UI_PNG[k]})`); if (matchMedia('(prefers-reduced-motion: reduce)').matches && !localStorage.getItem?.('estrato.ajustes')) { set.shake = 0; }
    await Promise.all([document.fonts?.load('400 16px Jersey'), document.fonts?.load('400 16px Barlow'), document.fonts?.load('600 16px Barlow'), DB.open()]); this.scene = await Scene.make($('gl'), set); setAtlas(await new Promise(r => this.scene.gl.rgba.toBlob(b => r(URL.createObjectURL(b))))); this.overlay = new Overlay($('ov'), this.scene); this.ui = new UI(this); bind(this, $('gl')); this.applySet(); addEventListener('resize', () => this.applySet()); addEventListener('beforeunload', e => { if (this.g && Date.now() - this.savedAt > 60000 && !this.bg) e.preventDefault(); }); $('boot')?.remove(); await this.backdrop(); await menu(this); requestAnimationFrame(t => this.frame(t));
  }
  /** Fondo del menú: un mundo real con una explotación pequeña en marcha. */
  async backdrop() { const g = await this.gen(Game.create(7, { free: true }), null); const P = (t, x, y, r = 0) => g.build(t, x, y, r, false, null, { far: 1 }).b; const f = P('generador', 806, 89); if (f) f.fuel = { combustible: 999 }; P('poste', 809, 89); const d = P('fundicion', 811, 89); if (d) { d.rec = 'cu'; d.inv = { cobre: 99999 }; } P('eolica', 791, 86); for (let x = 814; x < 824; x++) P('cinta', x, 91); P('cofre', 824, 90); this.g = g; this.bg = true; this.scene.attach(g); this.scene.cam.free = true; this.scene.cam.x = 800 * 16; this.scene.cam.y = 90 * 16; }
  applySet() {
    this.dpr = Math.min(3, devicePixelRatio || 1); const W = innerWidth * this.dpr | 0, H = innerHeight * this.dpr | 0, auto = Math.max(1, Math.round(Math.min(W / 600, H / 340))); this.scene.gl.resize(W, H, Math.min(8, set.zoom ? Math.round(set.zoom * Math.max(1, Math.round(this.dpr))) : auto)); document.documentElement.style.setProperty('--ui', set.ui); document.documentElement.style.setProperty('--mu', set.contraste ? '#e8e6e0' : '#aeb2bf'); document.documentElement.style.setProperty('--p3', set.contraste ? '#aeb2bf' : '#5a6278'); this.audio.apply();
  }
  zoom(d) { const r = Math.max(1, Math.round(this.dpr)), z = set.zoom || Math.round(this.scene.gl.scale / r); set.zoom = Math.max(1, Math.min(6, z + d)); saveSet(); this.applySet(); }
  /** Consume un generador sin congelar la página. */
  async gen(it, on) { let r, t = performance.now(); while (!(r = it.next()).done) if (performance.now() - t > 24) { on?.(r.value); await new Promise(q => setTimeout(q)); t = performance.now(); } return r.value; }
  begin(g, slot) { this.g = g; this.bg = false; this.slot = slot; this.acc = this.pacc = 0; this.paused = false; this.savT = 0; g.on('launch', b => this.scene.launch.push({ x: (b.x + b.w / 2) * 16, y: b.y * 16, v: 20 })); g.on('scan', e => { if (!e.quiet) this.scene.wave = { x: e.x, y: e.y, r: e.r, t: 0 }; }); this.scene.attach(g); this.ui.attach(g); this.audio.start(); this.audio.attach(g); $('menu').className = ''; }
  async newGame({ seed, free, name }, on) { const g = await this.gen(Game.create(seed, { free }), on); this.begin(g, { id: 's' + Date.now().toString(36), name }); this.ui.dialog('Turno de reapertura', 'La Compañía cerró este yacimiento hace once años y se llevó todo lo que pudo cargar. Te quedan la Central, un taladro de mano y unos lingotes. Mantén pulsado el ratón sobre la roca para picar, muévete con A y D, salta con Espacio. Los encargos de la derecha te guían.'); await this.save(); }
  async loadGame(id, on, back) { const { data, back: b } = back ? await DB.loadBack(id) : await DB.load(id); const g = await this.gen(deserialize(data), on); this.begin(g, { id, name: data.meta.name }); this.savedAt = data.meta.at; if (b) this.ui.dialog('Copia recuperada', 'El último guardado estaba dañado. Has vuelto al guardado anterior.'); else if (g.loadWarn.length) this.ui.dialog('Partida reparada', `Algunos datos no se pudieron leer y se han regenerado: ${g.loadWarn.slice(0, 5).join(', ')}.`); }
  async importSave(text, on) { const data = DB.unpack(text), g = await this.gen(deserialize(data), on); this.begin(g, { id: 's' + Date.now().toString(36), name: data.meta?.name || 'Importada' }); await this.save(); }
  async save(as, quiet) { if (!this.g || this.bg) return; if (as) this.slot = { id: 's' + Date.now().toString(36), name: `${this.slot?.name || 'Partida'} (copia)` }; try { await DB.save(this.slot.id, serialize(this.g, { name: this.slot.name })); this.savedAt = Date.now(); this.savT = 0; if (!quiet) this.ui.say(DB.kind() === 'mem' ? 'Guardada solo en esta sesión: el navegador bloquea el almacenamiento. Expórtala desde Ajustes.' : 'Partida guardada', DB.kind() === 'mem' ? 'bad' : 'good'); } catch (e) { this.savT = 0; this.ui.say(`No se pudo guardar (${e.name === 'QuotaExceededError' ? 'sin espacio' : e.message}). Exporta la partida a un archivo desde Ajustes.`, 'bad'); } }
  autosave() { if (this.g && !this.bg && this.savT > 5) this.save(false, true); }
  /** Partida como texto, para sitios que no dejan descargar archivos (por ejemplo, un marco aislado). */
  async copySave() { try { await navigator.clipboard.writeText(DB.pack(serialize(this.g, { name: this.slot?.name }))); this.ui.say('Partida copiada como texto. Pégala en Importar desde texto.', 'good'); } catch { this.ui.say('El navegador no dejó copiar. Prueba a exportar a archivo.', 'bad'); } }
  exportSave() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([DB.pack(serialize(this.g, { name: this.slot?.name }))], { type: 'text/plain' })); a.download = `estrato-${(this.slot?.name || 'partida').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.sav`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  async toMenu() { await this.save(false, true); this.release?.(); this.ui.menu = true; this.ui.panel = null; this.ui.sel = null; this.ui.multi.clear(); this.ui.render(); await this.backdrop(); await menu(this); }
  frame(t) {
    requestAnimationFrame(q => this.frame(q)); const dt = Math.min(.25, (t - this.t0) / 1000 || 0); this.t0 = t; const g = this.g, U = this.ui; if (!g) return; this.fps += (1 / Math.max(.001, dt) - this.fps) * .05; const stop = !this.bg && (this.paused || U.dlg || set.pausa && U.panel); this.stop = stop;
    if (!stop) {
      this.acc = Math.min(this.acc + dt * TPS * this.speed, 6 * this.speed); const lim = performance.now() + 22; while (this.acc >= 1 && performance.now() < lim) { g.step(); this.acc--; } this.al = Math.min(1, this.acc);
      if (!this.bg) { this.pacc = Math.min(this.pacc + dt, .15); while (this.pacc >= 1 / 60) { g.player.step(1 / 60); this.pacc -= 1 / 60; } if (U.mouse.in && U.px) { const p = this.scene.pick(U.px[0], U.px[1], this.dpr); U.mouse.x = p.x; U.mouse.y = p.y; } U.target = U.tool.k === 'mano' && U.mouse.in && !U.panel ? this.uiTarget() : null; if (this.mouseBtn.l && U.target && !U.panel && !g.player.dead) { g.player.dig(U.target[0], U.target[1], dt); if (Math.abs(U.mouse.x - g.player.x) > .5) g.player.face = U.mouse.x > g.player.x ? 1 : -1; } else g.player.mine = null; this.savT += dt; if (set.auto && this.savT > set.auto * 60) this.save(false, true); }
    }
    if (this.bg && U.menu) this.scene.cam.x = (802 + Math.sin(t / 14000) * 6 - innerWidth * this.dpr / this.scene.gl.scale / 16 * .16) * 16; this.scene.render(stop ? 0 : dt, this.al, U); if (!U.menu) { this.overlay.draw(g, U); U.tick(dt); this.audio.tick(dt, this.scene.cam, stop); } else { this.overlay.x.setTransform(1, 0, 0, 1, 0, 0); this.overlay.x.clearRect(0, 0, this.overlay.cv.width, this.overlay.cv.height); }
  }
  uiTarget() { return this.ui.target_(); }
}
const app = globalThis.app = new App(); app.init().catch(e => { console.error(e); const b = $('boot') || document.body.appendChild(document.createElement('div')); b.id = 'boot'; b.textContent = e.message; });
