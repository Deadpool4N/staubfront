// Vermittler zwischen Staubfront auf Roblox und Staubfront im Browser.
// Der Roblox-Server meldet sich per HTTPS (POST /roblox), Browser halten eine WebSocket-Verbindung (/spiel).
// Weitergereicht werden nur Spieldaten: Positionen, Schüsse, Treffer. Keine Namen, kein Chat, nichts wird gespeichert.
import { DurableObject } from 'cloudflare:workers';

const VERSION = 1, GAESTE = 3, TOT = 15000, MAXTEXT = 4096, MAXSTAND = 65536;
const json = (d, status = 200, h = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', ...h } });
const erlaubt = (env, o) => String(env.ERLAUBT || '').split(',').map(s => s.trim()).includes(o || '');

async function gleich(a, b) {
  const e = new TextEncoder(), [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', e.encode(String(s)))));
  return crypto.subtle.timingSafeEqual(x, y);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), raum = () => env.RAUM.get(env.RAUM.idFromName('alle')), o = req.headers.get('origin');
    if (u.pathname === '/roblox' && req.method === 'POST') {
      if (!env.SCHLUESSEL || env.SCHLUESSEL.length < 8) return json({ f: 'Kein Schlüssel eingestellt' }, 503);
      if (+(req.headers.get('content-length') || 0) > MAXSTAND) return json({ f: 'zu groß' }, 413);
      const t = await req.text(); if (t.length > MAXSTAND) return json({ f: 'zu groß' }, 413);
      let d; try { d = JSON.parse(t); } catch { return json({ f: 'kein JSON' }, 400); }
      if (!d || !(await gleich(d.k ?? '', env.SCHLUESSEL))) return json({ f: 'falscher Schlüssel' }, 403);
      if (d.v !== VERSION) return json({ f: 'andere Version' }, 409);
      if (typeof d.r !== 'string' || !/^[\w-]{8,64}$/.test(d.r)) return json({ f: 'kein Raum' }, 400);
      return json(await raum().roblox(d.r, d.n | 0, d.s));
    }
    if (u.pathname === '/spiel') {
      if (req.headers.get('upgrade') !== 'websocket') return json({ f: 'nur WebSocket' }, 426);
      if (!erlaubt(env, o)) return json({ f: 'nicht erlaubt' }, 403);
      return raum().fetch(req);
    }
    if (u.pathname === '/stand') return json(await raum().stand(), 200, erlaubt(env, o) ? { 'access-control-allow-origin': o } : {});
    return new Response('Der Staubfront-Vermittler läuft.' + (env.SCHLUESSEL ? '' : ' Es fehlt noch der Schlüssel (SCHLUESSEL).'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};

export class Raum extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.R = new Map(); this.nr = 0; }
  frisch() { const t = Date.now(); for (const [k, r] of this.R) if (t - r.t > TOT) { for (const g of r.g.values()) this.raus(g, 'Der Roblox-Server ist zu.'); this.R.delete(k); } return [...this.R.values()]; }
  raus(g, t) { try { g.ws.send(JSON.stringify({ t: 'weg', g: t })); g.ws.close(1000, 'weg'); } catch { } }
  stand() { const L = this.frisch(); return { server: L.length, roblox: L.reduce((a, r) => a + r.n, 0), web: L.reduce((a, r) => a + r.g.size, 0), frei: L.reduce((a, r) => a + Math.max(0, GAESTE - r.g.size), 0) }; }

  // Takt vom Roblox-Server: neues Lagebild rein, gesammelte Eingaben der Gäste raus
  roblox(id, n, s) {
    let r = this.R.get(id); if (!r) { if (this.R.size >= 50) return { g: [], p: {}, e: [] }; this.R.set(id, r = { g: new Map(), e: [], n: 0, t: 0 }); }
    r.t = Date.now(); r.n = Math.max(0, Math.min(100, n)); this.frisch();
    if (s && r.g.size) { const t = JSON.stringify({ t: 's', s }); for (const g of r.g.values()) try { g.ws.send(t); } catch { } }
    const p = {}; for (const [i, g] of r.g) if (g.p) p[i] = g.p; const e = r.e; r.e = []; return { g: [...r.g.keys()], p, e };
  }

  async fetch() {
    const [aussen, ws] = Object.values(new WebSocketPair()); ws.accept(); const r = this.frisch().filter(r => r.g.size < GAESTE).sort((a, b) => b.n - a.n)[0];
    if (!r) { ws.send(JSON.stringify({ t: 'leer' })); ws.close(1000, 'leer'); return new Response(null, { status: 101, webSocket: aussen }); }
    do this.nr = this.nr % 150 + 1; while (r.g.has(100 + this.nr)); const id = 100 + this.nr, g = { ws, p: null, z: 0, zt: 0 }; r.g.set(id, g); ws.send(JSON.stringify({ t: 'da', v: VERSION, id }));
    ws.addEventListener('message', m => {
      const t = Date.now(); if (t - g.zt > 1000) { g.zt = t; g.z = 0; } if (++g.z > 40 || typeof m.data !== 'string' || m.data.length > MAXTEXT) return;
      let d; try { d = JSON.parse(m.data); } catch { return; }
      if (Array.isArray(d?.p) && d.p.length === 10 && d.p.every(Number.isFinite)) g.p = d.p;
      if (Array.isArray(d?.e)) for (const x of d.e.slice(0, 30)) if (Array.isArray(x) && typeof x[0] === 'string' && x[0].length < 4 && r.e.length < 400) r.e.push([id, x[0], x[1] ?? 0]);
    });
    const ab = () => { if (r.g.get(id) === g) r.g.delete(id); }; ws.addEventListener('close', ab); ws.addEventListener('error', ab);
    return new Response(null, { status: 101, webSocket: aussen });
  }
}
