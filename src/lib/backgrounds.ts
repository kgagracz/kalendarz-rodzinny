export type BackgroundPreset =
  | { id: string; name: string; group: 'solid'; color: string }
  | { id: string; name: string; group: 'gradient'; colors: [string, string]; angle: number }
  | { id: string; name: string; group: 'pattern'; base: string; pattern: PatternKind; ink: string[] };

export type PatternKind = 'dots' | 'stripes' | 'gingham' | 'confetti' | 'stars' | 'hearts' | 'waves';

export const BACKGROUND_GROUPS: { id: BackgroundPreset['group']; name: string }[] = [
  { id: 'solid', name: 'Pastelowe kolory' },
  { id: 'gradient', name: 'Gradienty' },
  { id: 'pattern', name: 'Wzory' },
];

export const BACKGROUNDS: BackgroundPreset[] = [
  { id: 'white', name: 'Biały', group: 'solid', color: '#ffffff' },
  { id: 'cream', name: 'Kremowy', group: 'solid', color: '#fbf7f0' },
  { id: 'powder', name: 'Pudrowy róż', group: 'solid', color: '#f8dfe3' },
  { id: 'peach', name: 'Brzoskwinia', group: 'solid', color: '#fde4d2' },
  { id: 'vanilla', name: 'Wanilia', group: 'solid', color: '#fff3d1' },
  { id: 'mint', name: 'Mięta', group: 'solid', color: '#d3efe2' },
  { id: 'sage', name: 'Szałwia', group: 'solid', color: '#dfe7d3' },
  { id: 'sky', name: 'Błękit', group: 'solid', color: '#d8e9f7' },
  { id: 'lavender', name: 'Lawenda', group: 'solid', color: '#e5ddf5' },
  { id: 'lilac', name: 'Liliowy', group: 'solid', color: '#efdcef' },

  { id: 'g-dawn', name: 'Świt', group: 'gradient', colors: ['#fde2e4', '#e2ecf9'], angle: 135 },
  { id: 'g-sea', name: 'Morska bryza', group: 'gradient', colors: ['#d4f1ee', '#e0e7ff'], angle: 160 },
  { id: 'g-orchard', name: 'Brzoskwiniowy sad', group: 'gradient', colors: ['#ffe2d1', '#fff6d6'], angle: 180 },
  { id: 'g-field', name: 'Lawendowe pole', group: 'gradient', colors: ['#e7dbf7', '#fbe3ec'], angle: 120 },
  { id: 'g-spring', name: 'Wiosenna łąka', group: 'gradient', colors: ['#e1f5e6', '#fdf7dc'], angle: 180 },
  { id: 'g-winter', name: 'Zimowy poranek', group: 'gradient', colors: ['#e6eff9', '#ffffff'], angle: 180 },
  { id: 'g-autumn', name: 'Złota jesień', group: 'gradient', colors: ['#fbe5c8', '#f6d5cf'], angle: 145 },

  { id: 'p-dots-pink', name: 'Groszki na różu', group: 'pattern', base: '#fbe7ea', pattern: 'dots', ink: ['#f4c3cc'] },
  { id: 'p-dots-mint', name: 'Groszki na mięcie', group: 'pattern', base: '#e2f4ec', pattern: 'dots', ink: ['#b9e3cf'] },
  { id: 'p-stripes', name: 'Cukierkowe paski', group: 'pattern', base: '#fff8ef', pattern: 'stripes', ink: ['#fde1d3', '#e0eefa', '#e3f4e8'] },
  { id: 'p-gingham', name: 'Kratka piknikowa', group: 'pattern', base: '#ffffff', pattern: 'gingham', ink: ['#c7dff2'] },
  { id: 'p-gingham-pink', name: 'Różowa kratka', group: 'pattern', base: '#ffffff', pattern: 'gingham', ink: ['#f6cdd6'] },
  { id: 'p-confetti', name: 'Konfetti', group: 'pattern', base: '#fffaf3', pattern: 'confetti', ink: ['#f9c5d1', '#bfe3d0', '#c9daf5', '#fde3a7', '#ddd0f5'] },
  { id: 'p-stars', name: 'Gwiazdki', group: 'pattern', base: '#e3edf9', pattern: 'stars', ink: ['#ffffff', '#fdf0c2'] },
  { id: 'p-hearts', name: 'Serduszka', group: 'pattern', base: '#fdecef', pattern: 'hearts', ink: ['#f7c3cf', '#fbd6de'] },
  { id: 'p-waves', name: 'Fale', group: 'pattern', base: '#e8f5f3', pattern: 'waves', ink: ['#c7e8e2'] },
];

export function getBackground(id: string): BackgroundPreset {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0];
}

/** Propozycja tła wg pory roku dla miesiąca 0..11 (okładka = -1). */
export const SEASONAL: Record<number, string> = {
  [-1]: 'p-confetti',
  0: 'g-winter', 1: 'p-hearts', 2: 'g-spring', 3: 'p-dots-mint', 4: 'g-field', 5: 'g-orchard',
  6: 'p-stripes', 7: 'g-sea', 8: 'g-autumn', 9: 'p-gingham', 10: 'sage', 11: 'p-stars',
};

/** Prosty deterministyczny generator liczb losowych – wzór wygląda tak samo w podglądzie i eksporcie. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    c.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a));
  }
  c.closePath();
  c.fill();
}

function heart(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.beginPath();
  c.moveTo(x, y + s * 0.35);
  c.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.35, x, y + s * 0.35);
  c.closePath();
  c.fill();
}

/**
 * Rysuje tło wektorowo w jednostkach mm (kontekst jest już przeskalowany przez Konvę),
 * dzięki czemu wzory są ostre przy dowolnym DPI eksportu.
 */
export function drawBackground(c: CanvasRenderingContext2D, bg: BackgroundPreset, w: number, h: number) {
  if (bg.group === 'solid') {
    c.fillStyle = bg.color;
    c.fillRect(0, 0, w, h);
    return;
  }
  if (bg.group === 'gradient') {
    const a = (bg.angle * Math.PI) / 180;
    const len = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
    const dx = (Math.sin(a) * len) / 2;
    const dy = (-Math.cos(a) * len) / 2;
    const g = c.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
    g.addColorStop(0, bg.colors[0]);
    g.addColorStop(1, bg.colors[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    return;
  }

  c.fillStyle = bg.base;
  c.fillRect(0, 0, w, h);
  const unit = Math.min(w, h) / 20; // skala wzoru względem strony
  const rand = rng(bg.id.length * 7919 + bg.pattern.length);

  switch (bg.pattern) {
    case 'dots': {
      const step = unit * 1.4;
      c.fillStyle = bg.ink[0];
      for (let row = 0, y = step / 2; y < h + step; row++, y += step * 0.866) {
        for (let x = row % 2 ? step : step / 2; x < w + step; x += step) {
          c.beginPath();
          c.arc(x, y, unit * 0.22, 0, Math.PI * 2);
          c.fill();
        }
      }
      break;
    }
    case 'stripes': {
      const sw = unit * 1.1;
      for (let i = 0, x = 0; x < w; i++, x += sw) {
        c.fillStyle = bg.ink[i % bg.ink.length];
        if (i % 2 === 0) c.fillRect(x, 0, sw, h);
      }
      break;
    }
    case 'gingham': {
      const sw = unit * 0.9;
      c.globalAlpha = 0.55;
      c.fillStyle = bg.ink[0];
      for (let x = 0; x < w; x += sw * 2) c.fillRect(x, 0, sw, h);
      for (let y = 0; y < h; y += sw * 2) c.fillRect(0, y, w, sw);
      c.globalAlpha = 1;
      break;
    }
    case 'confetti': {
      const n = Math.round((w * h) / (unit * unit * 1.2));
      for (let i = 0; i < n; i++) {
        c.fillStyle = bg.ink[Math.floor(rand() * bg.ink.length)];
        const x = rand() * w;
        const y = rand() * h;
        const r = unit * (0.12 + rand() * 0.18);
        if (rand() < 0.6) {
          c.beginPath();
          c.arc(x, y, r, 0, Math.PI * 2);
          c.fill();
        } else {
          c.save();
          c.translate(x, y);
          c.rotate(rand() * Math.PI);
          c.fillRect(-r * 1.6, -r * 0.45, r * 3.2, r * 0.9);
          c.restore();
        }
      }
      break;
    }
    case 'stars': {
      const n = Math.round((w * h) / (unit * unit * 2.2));
      for (let i = 0; i < n; i++) {
        c.fillStyle = bg.ink[Math.floor(rand() * bg.ink.length)];
        star(c, rand() * w, rand() * h, unit * (0.2 + rand() * 0.3));
      }
      break;
    }
    case 'hearts': {
      const step = unit * 2;
      for (let row = 0, y = step / 2; y < h + step; row++, y += step * 0.8) {
        for (let x = row % 2 ? step : step / 2; x < w + step; x += step) {
          c.fillStyle = bg.ink[(row + Math.round(x / step)) % bg.ink.length];
          heart(c, x, y, unit * 0.42);
        }
      }
      break;
    }
    case 'waves': {
      c.strokeStyle = bg.ink[0];
      c.lineWidth = unit * 0.18;
      c.lineCap = 'round';
      const amp = unit * 0.35;
      const len = unit * 2.2;
      for (let y = unit; y < h + unit; y += unit * 1.3) {
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x < w + len; x += len) {
          c.quadraticCurveTo(x + len / 4, y - amp, x + len / 2, y);
          c.quadraticCurveTo(x + (3 * len) / 4, y + amp, x + len, y);
        }
        c.stroke();
      }
      break;
    }
  }
}
