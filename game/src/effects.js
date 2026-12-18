// Visual effects layer: floating damage numbers, spark bursts, hero
// shakes, attack lunges, and the lantern confetti on victory. Everything
// lives in a pointer-events-none overlay so re-rendering the table never
// kills an effect mid-flight.

let layer = null;

export function initEffects(el) { layer = el; }

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// A number (or word) that floats up from an element and fades.
export function floatText(el, text, kind = 'damage') {
  if (!layer || !el) return;
  const { x, y } = centerOf(el);
  const node = document.createElement('div');
  node.className = `float-text float-${kind}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y - 10}px`;
  layer.appendChild(node);
  setTimeout(() => node.remove(), 1150);
}

// Small burst of suit-coloured sparks at an element.
export function burst(el, color = '#ffc53d', count = 10) {
  if (!layer || !el) return;
  const { x, y } = centerOf(el);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'spark-particle';
    p.style.background = color;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 34 + Math.random() * 46;
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 18}px`);
    layer.appendChild(p);
    setTimeout(() => p.remove(), 720);
  }
}

// Rising lanterns for the victory screen (and a few on a big chain).
export function lanternConfetti(count = 42) {
  if (!layer) return;
  const colors = ['#ff6a3d', '#3da9fc', '#4ecb71', '#ffc53d', '#ffefc2'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-lantern';
    p.style.background = colors[i % colors.length];
    p.style.left = `${Math.random() * 100}vw`;
    p.style.animationDelay = `${Math.random() * 1.4}s`;
    p.style.animationDuration = `${2.6 + Math.random() * 2.2}s`;
    const size = 9 + Math.random() * 13;
    p.style.width = `${size}px`;
    p.style.height = `${size * 1.25}px`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 6500);
  }
}

// Lunge an element toward a target element, then settle back.
export function lunge(el, targetEl) {
  if (!el || !targetEl) return;
  const a = centerOf(el);
  const b = centerOf(targetEl);
  const dx = (b.x - a.x) * 0.42;
  const dy = (b.y - a.y) * 0.42;
  el.style.transition = 'transform 140ms ease-out';
  el.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
  setTimeout(() => {
    el.style.transition = 'transform 220ms ease-in-out';
    el.style.transform = '';
  }, 150);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 480);
}
