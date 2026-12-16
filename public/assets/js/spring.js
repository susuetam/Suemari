// Molas e curvas do kit d3motion, compartilhadas (carteira de cartões, página Compras).
// Cada mola clona a sua config, então mudar uma não afeta as outras.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, p) => a + (b - a) * p;

export const PRESETS = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  lead: { stiffness: 620, damping: 36 },
  trail: { stiffness: 190, damping: 19 },
  pop: { stiffness: 520, damping: 16 },
  fade: { stiffness: 420, damping: 32 },
};

export function createSpring(initial = 0, preset = 'settle') {
  const cfg = { ...(typeof preset === 'string' ? PRESETS[preset] || PRESETS.settle : preset) };
  let x = initial, v = 0, target = initial;
  return {
    get value() { return x; },
    get velocity() { return v; },
    get target() { return target; },
    setTarget(next, p) {
      target = next;
      const c = typeof p === 'string' ? PRESETS[p] : p;
      if (c) { cfg.stiffness = c.stiffness; cfg.damping = c.damping; }
    },
    snap(n) { x = n; target = n; v = 0; },
    step(dt = 1 / 60) {
      const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps;
      for (let i = 0; i < steps; i++) { v += (-cfg.stiffness * (x - target) - cfg.damping * v) * h; x += v * h; }
      return x;
    },
    isSettled(eps = 0.001) { return Math.abs(x - target) < eps && Math.abs(v) < eps; },
  };
}
const sprRaw = (p) => 1 - Math.exp(-6.5 * p) * (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p));
export const spring = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sprRaw(p) / sprRaw(1));
export const soft = (p) => { const f = (q) => 1 - Math.exp(-7 * q) * (1 + 7 * q); return p <= 0 ? 0 : p >= 1 ? 1 : f(p) / f(1); };
export const expo = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : (1 - Math.pow(2, -10 * p)) / (1 - Math.pow(2, -10)));
