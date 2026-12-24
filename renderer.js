/**
 * PopCap Dynomite Deluxe — Chibi White Duck & Painted White Egg Edition (800x600)
 * Renders glossy 3D white eggs with bold colorful patterns ("trứng trắng họa tiết màu"),
 * adorable chibi white duck helpers (white feathers, yellow beak), flying bonus duck,
 * giant yellow webbed duck stomp foot, and juicy PopCap VFX.
 */
const EGG_PALETTE = [
  { id: 0, name: 'red',    base: '#e6221c', light: '#ff6b6b', dark: '#9e0e0a', pattern: 'zigzag'  },
  { id: 1, name: 'blue',   base: '#1971d6', light: '#4dabf7', dark: '#0b3d82', pattern: 'waves'   },
  { id: 2, name: 'yellow', base: '#f59f00', light: '#ffd43b', dark: '#a66300', pattern: 'stars'   },
  { id: 3, name: 'green',  base: '#2b9e38', light: '#51cf66', dark: '#145c1c', pattern: 'spots'   },
  { id: 4, name: 'purple', base: '#9c36b5', light: '#cc5de8', dark: '#5a146e', pattern: 'rings'   },
  { id: 5, name: 'orange', base: '#f76707', light: '#ff922b', dark: '#9c3a00', pattern: 'stripes' },
  { id: 6, name: 'pink',   base: '#e64980', light: '#f783ac', dark: '#8c1d45', pattern: 'diamond' }
];

class DinoRenderer {
  constructor(canvas, eggRadius, playBounds) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.R = eggRadius;
    this.bounds = playBounds;
    this.eggCache = new Map();

    // Load PopCap 2.5D prehistoric valley backdrop
    this.bgImage = new Image();
    this.bgLoaded = false;
    this.bgImage.onload = () => { this.bgLoaded = true; };
    this.bgImage.src = 'assets/playfield_bg.jpg';

    // Load generated Chibi White Duck character sprite (transparent PNG) and warm-grade it to match sunlit jungle
    this.duckImage = new Image();
    this.duckWarmCanvas = null;
    this.duckLoaded = false;
    this.duckImage.onload = () => {
      this.duckWarmCanvas = this._buildWarmDuckSprite(this.duckImage);
      this.duckLoaded = true;
    };
    this.duckImage.src = 'assets/chibi_duck.png';

    // Load all 7 Meme Duck cutouts (peeking out from left pillar to react to gameplay!)
    this.trollSprites = {};
    const memeFiles = {
      teeth: 'assets/troll_duck.png',
      chad: 'assets/troll_chad.png',
      confused: 'assets/troll_confused.png',
      smug: 'assets/troll_smug.png',
      shy: 'assets/troll_shy.png',
      cry: 'assets/troll_cry.png',
      swag: 'assets/troll_swag.png'
    };
    for (const [key, src] of Object.entries(memeFiles)) {
      const im = new Image();
      im.src = src;
      this.trollSprites[key] = im;
    }

    this._buildEggSprites();
  }

  // Warm-grade the white chibi duck sprite so it blends natively with the warm sunlit PopCap jungle!
  _buildWarmDuckSprite(img) {
    const off = document.createElement('canvas');
    off.width = img.width;
    off.height = img.height;
    const g = off.getContext('2d');
    g.drawImage(img, 0, 0);

    // Multiply subtle warm sunlit cream-gold tint over the feathers so they aren't stark cold studio white
    g.globalCompositeOperation = 'source-atop';
    const sunGrad = g.createLinearGradient(0, 0, 0, img.height);
    sunGrad.addColorStop(0, 'rgba(255, 244, 210, 0.22)');
    sunGrad.addColorStop(0.65, 'rgba(255, 224, 165, 0.14)');
    sunGrad.addColorStop(1, 'rgba(130, 82, 32, 0.24)'); // warm wooden deck bounce shadow at bottom
    g.fillStyle = sunGrad;
    g.fillRect(0, 0, img.width, img.height);

    return off;
  }

  _buildEggSprites() {
    const size = Math.ceil(this.R * 2.7);
    const half = size / 2;

    for (const col of EGG_PALETTE) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      this._paintWhitePatternEgg(off.getContext('2d'), half, half, this.R, col);
      this.eggCache.set(`color_${col.id}`, off);
    }

    // Special: Bomb Egg
    {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      this._paintBombEgg(off.getContext('2d'), half, half, this.R);
      this.eggCache.set('special_bomb', off);
    }

    // Special: Wild / Rainbow Egg
    {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      this._paintWildEgg(off.getContext('2d'), half, half, this.R);
      this.eggCache.set('special_wild', off);
    }

    // Special: Fossil Egg
    {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      this._paintFossilEgg(off.getContext('2d'), half, half, this.R);
      this.eggCache.set('special_fossil', off);
    }
  }

  // Authentic plump asymmetric oval egg silhouette
  _eggPath(g, cx, cy, r) {
    const w = r * 0.94;
    const hTop = r * 1.07;
    const hBot = r * 0.96;
    g.beginPath();
    g.moveTo(cx, cy - hTop);
    g.bezierCurveTo(
      cx + w * 0.78, cy - hTop * 0.95,
      cx + w * 1.06, cy + hBot * 0.08,
      cx + w * 0.95, cy + hBot * 0.52
    );
    g.bezierCurveTo(
      cx + w * 0.84, cy + hBot * 0.95,
      cx + w * 0.42, cy + hBot,
      cx, cy + hBot
    );
    g.bezierCurveTo(
      cx - w * 0.42, cy + hBot,
      cx - w * 0.84, cy + hBot * 0.95,
      cx - w * 0.95, cy + hBot * 0.52
    );
    g.bezierCurveTo(
      cx - w * 1.06, cy + hBot * 0.08,
      cx - w * 0.78, cy - hTop * 0.95,
      cx, cy - hTop
    );
    g.closePath();
  }

  // Glossy 3D White Eggshell with Bold Vivid Colored Pattern ("trứng trắng họa tiết màu")
  _paintWhitePatternEgg(g, cx, cy, r, col) {
    // 1. Soft 2.5D contact shadow + Pure White Glossy Eggshell Base
    g.save();
    g.shadowColor = 'rgba(15, 25, 10, 0.44)';
    g.shadowBlur = 5;
    g.shadowOffsetX = 1.5;
    g.shadowOffsetY = 3.5;

    this._eggPath(g, cx, cy, r);
    const shellGrad = g.createRadialGradient(
      cx - r * 0.34, cy - r * 0.38, r * 0.1,
      cx + r * 0.06, cy + r * 0.08, r * 1.15
    );
    shellGrad.addColorStop(0, '#ffffff');
    shellGrad.addColorStop(0.58, '#fbf8f1');
    shellGrad.addColorStop(0.86, '#ebe3d3');
    shellGrad.addColorStop(1, '#cfc3ae');
    g.fillStyle = shellGrad;
    g.fill();
    g.restore();

    // 2. Clipped interior: Bold High-Contrast Colored Pattern + 3D Spherical Shading
    g.save();
    this._eggPath(g, cx, cy, r);
    g.clip();

    g.fillStyle = col.base;
    g.strokeStyle = col.base;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (col.pattern === 'zigzag') {
      // Bold red zigzag tribal bands + crimson dots
      g.lineWidth = 4.6;
      for (const yOff of [-4, 8]) {
        g.beginPath();
        g.moveTo(cx - r * 1.1, cy + yOff);
        for (let x = -r * 1.1; x <= r * 1.1; x += 10) {
          g.lineTo(cx + x + 5, cy + yOff - 6);
          g.lineTo(cx + x + 10, cy + yOff);
        }
        g.stroke();
      }
      g.fillStyle = col.light;
      for (const [dx, dy] of [[-9, -13], [8, -12], [0, 16]]) {
        g.beginPath();
        g.arc(cx + dx, cy + dy, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    } else if (col.pattern === 'waves') {
      // Bold royal blue wavy bands + bubbles
      g.lineWidth = 4.5;
      for (const yOff of [-5, 7]) {
        g.beginPath();
        for (let x = -r * 1.1; x <= r * 1.1; x += 2) {
          const y = cy + yOff + Math.sin(x * 0.32) * 4;
          if (x === -r * 1.1) g.moveTo(cx + x, y);
          else g.lineTo(cx + x, y);
        }
        g.stroke();
      }
      g.fillStyle = col.light;
      for (const [dx, dy, sr] of [[-8, -14, 3.5], [7, -13, 3], [0, 16, 3.6]]) {
        g.beginPath();
        g.arc(cx + dx, cy + dy, sr, 0, Math.PI * 2);
        g.fill();
      }
    } else if (col.pattern === 'stars') {
      // Sunny golden-yellow belt + bold stars
      g.fillStyle = col.light;
      g.fillRect(cx - r, cy - 3, r * 2, 7);
      g.fillStyle = col.base;
      this._drawStar(g, cx - 8, cy - 6, 7.2);
      this._drawStar(g, cx + 8, cy + 5, 7.2);
      this._drawStar(g, cx - 4, cy + 12, 5.2);
      this._drawStar(g, cx + 6, cy - 13, 5);
    } else if (col.pattern === 'spots') {
      // Vibrant emerald green organic polka spots
      const spots = [
        [-9, -6, 6.2], [9, -3, 5.8], [0, 6, 6.8],
        [-10, 11, 5.0], [10, 11, 4.6], [1, -14, 4.8]
      ];
      for (const [sx, sy, sr] of spots) {
        g.fillStyle = sr > 5.5 ? col.base : col.light;
        g.beginPath();
        g.ellipse(cx + sx, cy + sy, sr, sr * 0.88, 0.25, 0, Math.PI * 2);
        g.fill();
      }
    } else if (col.pattern === 'rings') {
      // Bold purple rings & center dots
      g.lineWidth = 3.6;
      for (const [rx, ry, rr] of [[-8, -4, 6], [8, 3, 6], [-2, 11, 5.2], [5, -13, 4.5]]) {
        g.strokeStyle = col.base;
        g.beginPath();
        g.arc(cx + rx, cy + ry, rr, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = col.light;
        g.beginPath();
        g.arc(cx + rx, cy + ry, rr * 0.42, 0, Math.PI * 2);
        g.fill();
      }
    } else if (col.pattern === 'stripes') {
      // Bold orange vertical/curved tiger stripes
      g.lineWidth = 5;
      for (const xOff of [-11, 0, 11]) {
        g.strokeStyle = xOff === 0 ? col.base : col.light;
        g.beginPath();
        g.moveTo(cx + xOff - 3, cy - r * 1.1);
        g.quadraticCurveTo(cx + xOff + 4, cy, cx + xOff - 2, cy + r * 1.1);
        g.stroke();
      }
    } else if (col.pattern === 'diamond') {
      // Vivid pink diamonds
      for (const [dx, dy, s] of [[-9, -3, 6.2], [9, -1, 6.2], [0, 9, 6.5], [0, -13, 5.2]]) {
        g.fillStyle = dy > 0 ? col.base : col.light;
        g.beginPath();
        g.moveTo(cx + dx, cy + dy - s);
        g.lineTo(cx + dx + s, cy + dy);
        g.lineTo(cx + dx, cy + dy + s);
        g.lineTo(cx + dx - s, cy + dy);
        g.closePath();
        g.fill();
      }
    }

    // Subtle colored inner tint along bottom edge so color identity reads instantly
    const colorRim = g.createRadialGradient(
      cx - r * 0.25, cy - r * 0.3, r * 0.5,
      cx, cy + r * 0.1, r * 1.15
    );
    colorRim.addColorStop(0, 'rgba(0,0,0,0)');
    colorRim.addColorStop(0.75, 'rgba(0,0,0,0.04)');
    colorRim.addColorStop(1, 'rgba(40,30,20,0.28)');
    g.fillStyle = colorRim;
    g.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6);

    // Crisp glossy PopCap specular highlight (top-left)
    g.fillStyle = 'rgba(255, 255, 255, 0.92)';
    g.beginPath();
    g.ellipse(cx - r * 0.32, cy - r * 0.42, r * 0.27, r * 0.14, -0.72, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = 'rgba(255, 255, 255, 0.72)';
    g.beginPath();
    g.arc(cx - r * 0.11, cy - r * 0.65, r * 0.085, 0, Math.PI * 2);
    g.fill();

    g.restore();

    // 3. Crisp color-coded outer border (makes color-matching effortless!)
    this._eggPath(g, cx, cy, r);
    g.strokeStyle = col.base;
    g.lineWidth = 2.4;
    g.stroke();

    this._eggPath(g, cx, cy, r + 0.6);
    g.strokeStyle = col.dark;
    g.lineWidth = 1.1;
    g.stroke();
  }

  _paintBombEgg(g, cx, cy, r) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 3;
    this._eggPath(g, cx, cy, r);
    const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 2, cx, cy, r * 1.1);
    grad.addColorStop(0, '#6e7580');
    grad.addColorStop(0.45, '#2b2f36');
    grad.addColorStop(1, '#0c0d10');
    g.fillStyle = grad;
    g.fill();
    g.restore();

    g.save();
    g.strokeStyle = '#ff595e';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(cx, cy + 3, r * 0.44, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#ffd43b';
    this._drawStar(g, cx, cy + 3, r * 0.34);

    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath();
    g.ellipse(cx - r * 0.3, cy - r * 0.4, r * 0.22, r * 0.11, -0.7, 0, Math.PI * 2);
    g.fill();

    this._eggPath(g, cx, cy, r);
    g.strokeStyle = '#050505';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  _paintWildEgg(g, cx, cy, r) {
    g.save();
    this._eggPath(g, cx, cy, r);
    g.clip();
    const cols = ['#ff4d4d', '#ffd43b', '#51cf66', '#339af0', '#cc5de8', '#ff922b'];
    const slice = (Math.PI * 2) / cols.length;
    for (let i = 0; i < cols.length; i++) {
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, r * 1.3, i * slice, (i + 1) * slice);
      g.closePath();
      g.fillStyle = cols[i];
      g.fill();
    }
    g.fillStyle = '#fffbe6';
    this._drawStar(g, cx, cy + 2, r * 0.4);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.ellipse(cx - r * 0.3, cy - r * 0.4, r * 0.26, r * 0.14, -0.7, 0, Math.PI * 2);
    g.fill();
    g.restore();

    this._eggPath(g, cx, cy, r);
    g.strokeStyle = '#fff3bf';
    g.lineWidth = 2.2;
    g.stroke();
  }

  _paintFossilEgg(g, cx, cy, r) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 3;
    this._eggPath(g, cx, cy, r);
    const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 2, cx, cy, r * 1.15);
    grad.addColorStop(0, '#f3e1bd');
    grad.addColorStop(0.55, '#b89664');
    grad.addColorStop(1, '#5e4524');
    g.fillStyle = grad;
    g.fill();
    g.restore();

    g.save();
    g.strokeStyle = '#fffaf0';
    g.lineWidth = 2.8;
    g.lineCap = 'round';
    g.beginPath();
    for (let a = 0; a < Math.PI * 3.3; a += 0.2) {
      const rad = a * 1.12;
      const px = cx + Math.cos(a) * rad;
      const py = cy + 2 + Math.sin(a) * rad;
      if (a === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();

    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.ellipse(cx - r * 0.3, cy - r * 0.42, r * 0.22, r * 0.11, -0.7, 0, Math.PI * 2);
    g.fill();

    this._eggPath(g, cx, cy, r);
    g.strokeStyle = '#473116';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  _drawStar(g, cx, cy, radius) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? radius : radius * 0.44;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }

  drawEgg(egg, x, y, time = 0, scale = 1, shakeX = 0) {
    const ctx = this.ctx;
    let key = `color_${egg.color}`;
    if (egg.special === 'bomb') key = 'special_bomb';
    else if (egg.special === 'wild') key = 'special_wild';
    else if (egg.special === 'fossil') key = 'special_fossil';

    const sprite = this.eggCache.get(key);
    if (!sprite) return;
    const w = sprite.width * scale;
    const h = sprite.height * scale;

    ctx.save();
    ctx.translate(x + shakeX, y);
    if (egg.special === 'wild') {
      ctx.rotate(Math.sin(time * 3.5) * 0.18);
    }
    ctx.drawImage(sprite, -w / 2, -h / 2, w, h);

    if (egg.special === 'bomb') {
      const sparkR = 3 + Math.sin(time * 24) * 1.8;
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.arc(0, -this.R * 1.05, sparkR + 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(0, -this.R * 1.05, sparkR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSceneBackground(width, height, time, dangerRatio) {
    const ctx = this.ctx;
    if (this.bgLoaded) {
      ctx.drawImage(this.bgImage, 0, 0, width, height);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#3898ec');
      sky.addColorStop(0.6, '#90d8f8');
      sky.addColorStop(1, '#2b6e28');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
    }

    if (dangerRatio > 0.68) {
      const pulse = (Math.sin(time * 9) * 0.5 + 0.5) * (dangerRatio - 0.68) * 0.65;
      ctx.fillStyle = `rgba(255, 45, 35, ${pulse.toFixed(3)})`;
      ctx.fillRect(this.bounds.left, 0, this.bounds.right - this.bounds.left, this.bounds.bottom);
    }
  }

  drawCeiling(ceilingY, mode, stompFootAnim = 0) {
    const ctx = this.ctx;
    const x = this.bounds.left;
    const w = this.bounds.right - this.bounds.left;
    const cx = (this.bounds.left + this.bounds.right) / 2;

    if (ceilingY > 2) {
      ctx.save();
      const slab = ctx.createLinearGradient(0, 0, 0, ceilingY);
      slab.addColorStop(0, '#5e564a');
      slab.addColorStop(0.75, '#8c8170');
      slab.addColorStop(1, '#474036');
      ctx.fillStyle = slab;
      ctx.fillRect(x, 0, w, ceilingY);

      ctx.strokeStyle = 'rgba(35, 28, 20, 0.5)';
      ctx.lineWidth = 2;
      for (let sx = x + 64; sx < x + w - 10; sx += 64) {
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, ceilingY - 6);
        ctx.stroke();
      }

      ctx.fillStyle = '#b5a892';
      ctx.fillRect(x, ceilingY - 8, w, 4);
      ctx.fillStyle = '#2b241c';
      ctx.fillRect(x, ceilingY - 4, w, 4);
      ctx.restore();
    }

    // Giant 2.5D Webbed Mama Duck Foot!
    // Always resting on the ceiling in Stomped mode, and pops down on every stomp in Endless/Fossil!
    if (mode === 'stomped') {
      this._drawGiantDuckFoot(cx, Math.max(ceilingY - 2, 26));
    } else if (stompFootAnim > 0) {
      // Smooth stomp-in and retract animation
      const pop = stompFootAnim > 0.7 ? (1 - stompFootAnim) / 0.3 : stompFootAnim / 0.7;
      const footBottomY = Math.max(10, ceilingY + pop * 36);
      this._drawGiantDuckFoot(cx, footBottomY);
    }
  }

  _drawGiantDuckFoot(cx, bottomY) {
    const ctx = this.ctx;
    ctx.save();

    // Soft cast shadow onto ceiling beam
    ctx.fillStyle = 'rgba(20, 12, 4, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY + 1, 76, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Fluffy white feathered upper duck leg descending from top
    const ankleY = bottomY - 34;
    if (ankleY > -10) {
      const legGrad = ctx.createLinearGradient(cx - 38, 0, cx + 38, 0);
      legGrad.addColorStop(0, '#e8dec8');
      legGrad.addColorStop(0.35, '#fffdf7');
      legGrad.addColorStop(0.75, '#f5ecd9');
      legGrad.addColorStop(1, '#c9bba0');
      ctx.fillStyle = legGrad;
      ctx.strokeStyle = '#6b5b43';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 34, -4);
      ctx.lineTo(cx - 32, ankleY);
      // Cute fluffy feather scallops at the ankle
      ctx.quadraticCurveTo(cx - 20, ankleY + 10, cx - 10, ankleY + 2);
      ctx.quadraticCurveTo(cx, ankleY + 12, cx + 10, ankleY + 2);
      ctx.quadraticCurveTo(cx + 20, ankleY + 10, cx + 32, ankleY);
      ctx.lineTo(cx + 34, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Orange lower shin connecting ankle to webbed foot
    ctx.fillStyle = '#f59f00';
    ctx.strokeStyle = '#7c3f00';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - 22, ankleY - 2, 44, 20, 8);
    ctx.fill();
    ctx.stroke();

    // 3. Translucent golden-orange webbing membrane between the 3 splayed toes
    const webGrad = ctx.createLinearGradient(cx, bottomY - 26, cx, bottomY);
    webGrad.addColorStop(0, '#ff922b');
    webGrad.addColorStop(1, '#e8590c');
    ctx.fillStyle = webGrad;
    ctx.strokeStyle = '#7c3200';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 56, bottomY - 4);
    ctx.quadraticCurveTo(cx - 32, bottomY - 14, cx - 18, bottomY - 10);
    ctx.lineTo(cx - 14, bottomY - 24);
    ctx.lineTo(cx + 14, bottomY - 24);
    ctx.lineTo(cx + 18, bottomY - 10);
    ctx.quadraticCurveTo(cx + 32, bottomY - 14, cx + 56, bottomY - 4);
    ctx.quadraticCurveTo(cx + 28, bottomY - 8, cx + 14, bottomY - 1);
    ctx.quadraticCurveTo(cx, bottomY - 6, cx - 14, bottomY - 1);
    ctx.quadraticCurveTo(cx - 28, bottomY - 8, cx - 56, bottomY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Three plump 2.5D splayed duck toes (left, center, right)
    const toes = [
      { x: cx - 44, y: bottomY - 8, rx: 22, ry: 10, rot: -0.28 },
      { x: cx + 44, y: bottomY - 8, rx: 22, ry: 10, rot: 0.28 },
      { x: cx,      y: bottomY - 6, rx: 16, ry: 11.5, rot: 0 }
    ];
    for (const toe of toes) {
      ctx.save();
      ctx.translate(toe.x, toe.y);
      ctx.rotate(toe.rot);
      const tGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, toe.rx * 1.1);
      tGrad.addColorStop(0, '#ffe066');
      tGrad.addColorStop(0.55, '#ffa94d');
      tGrad.addColorStop(1, '#d9480f');
      ctx.fillStyle = tGrad;
      ctx.strokeStyle = '#6e2800';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, toe.rx, toe.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glossy highlight on each duck toe
      ctx.fillStyle = 'rgba(255, 252, 220, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-toe.rx * 0.2, -toe.ry * 0.35, toe.rx * 0.4, toe.ry * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  drawDangerVine(dangerY, time, inDanger) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = inDanger
      ? `rgba(255, 55, 45, ${0.7 + Math.sin(time * 14) * 0.3})`
      : 'rgba(120, 75, 25, 0.65)';
    ctx.lineWidth = inDanger ? 4 : 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(this.bounds.left + 4, dangerY);
    ctx.lineTo(this.bounds.right - 4, dangerY);
    ctx.stroke();
    ctx.restore();
  }

  drawAimGuide(points) {
    if (!points || points.length < 2) return;
    const ctx = this.ctx;
    ctx.save();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const alpha = Math.max(0.22, 0.92 - (i / points.length) * 0.7);
      const rad = Math.max(2.8, 5.4 - (i / points.length) * 2.4);
      ctx.fillStyle = `rgba(255, 252, 220, ${alpha.toFixed(2)})`;
      ctx.strokeStyle = `rgba(60, 28, 5, ${(alpha * 0.75).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSlingshotAndDinos(cx, cy, angle, recoil, currentEgg, nextEgg, dinoMood, time) {
    const ctx = this.ctx;

    // 1. Left Meme White Duck (with iconic bowl-cut hair!) + Woven Next Egg Nest
    this._drawMemeDuck(cx - 126, cy + 12, dinoMood, time, 'bowlcut', angle);
    if (nextEgg) {
      ctx.save();
      ctx.fillStyle = '#854d1c';
      ctx.strokeStyle = '#3b1e06';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx - 72, cy + 25, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c48a47';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx - 72, cy + 23, 16, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.restore();
      this.drawEgg(nextEgg, cx - 72, cy + 10, time, 0.72);
    }

    // 2. Right Meme White Duck (with sprouting pink flower!)
    this._drawMemeDuck(cx + 126, cy + 12, dinoMood, time + 1.1, 'flower', angle);

    // 3. Classic PopCap Wooden Y-Slingshot
    ctx.save();
    ctx.translate(cx, cy);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(angle + Math.PI / 2);

    const kick = recoil * 10;

    // Carved aiming tip
    ctx.fillStyle = '#fff3d1';
    ctx.strokeStyle = '#4a2608';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -52 + kick);
    ctx.lineTo(-10, -30 + kick);
    ctx.lineTo(10, -30 + kick);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wooden Y-fork arms
    ctx.strokeStyle = '#3b1c06';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, -22 + kick * 0.35);
    ctx.quadraticCurveTo(-16, 2, 0, 14);
    ctx.moveTo(20, -22 + kick * 0.35);
    ctx.quadraticCurveTo(16, 2, 0, 14);
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 32);
    ctx.stroke();

    ctx.strokeStyle = '#9c5a22';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(-20, -22 + kick * 0.35);
    ctx.quadraticCurveTo(-16, 2, 0, 14);
    ctx.moveTo(20, -22 + kick * 0.35);
    ctx.quadraticCurveTo(16, 2, 0, 14);
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 32);
    ctx.stroke();

    ctx.strokeStyle = '#e0b77c';
    ctx.lineWidth = 3;
    for (const ry of [16, 21, 26]) {
      ctx.beginPath();
      ctx.moveTo(-6, ry);
      ctx.lineTo(6, ry);
      ctx.stroke();
    }

    // Taut elastic slingshot band
    ctx.strokeStyle = '#4a2508';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-20, -20 + kick * 0.35);
    ctx.quadraticCurveTo(0, 12 + kick * 1.4, 20, -20 + kick * 0.35);
    ctx.stroke();
    ctx.strokeStyle = '#f5deb3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, -20 + kick * 0.35);
    ctx.quadraticCurveTo(0, 12 + kick * 1.4, 20, -20 + kick * 0.35);
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    if (currentEgg) {
      const pull = recoil * 9;
      const ex = cx - Math.cos(angle) * pull;
      const ey = cy - Math.sin(angle) * pull;
      this.drawEgg(currentEgg, ex, ey, time, 0.98);
    }
  }

  /**
   * Iconic Derpy Meme White Duck (thick dark-brown outline, chubby blob body,
   * huge round eyes with tiny dot pupils, puffy yellow duck lips with 2 nostrils).
   * Supports 5 live expressions: 'idle', 'shy', 'bored', 'angry', 'celebrate', 'panic'!
   */
  _drawMemeDuck(x, y, mood, time, variant = 'bowlcut', aimAngle = -Math.PI / 2) {
    const ctx = this.ctx;
    const INK = '#453e37';

    // Cycle idle sub-expressions gently every few seconds (derpy -> shy 👉👈 -> smug/bored!)
    let expr = mood;
    if (mood === 'idle') {
      const cycle = Math.floor(time * 0.35 + (variant === 'flower' ? 1.5 : 0)) % 4;
      if (cycle === 2) expr = 'shy';
      else if (cycle === 3) expr = 'bored';
    }

    ctx.save();

    let bounce = Math.sin(time * 4.5) * 2.2;
    let tilt = Math.sin(time * 2.2) * 0.035;
    if (expr === 'celebrate') {
      bounce = -Math.abs(Math.sin(time * 13)) * 13;
      tilt = Math.sin(time * 13) * 0.12;
    } else if (expr === 'panic') {
      bounce = Math.sin(time * 26) * 2.4;
      tilt = Math.sin(time * 26) * 0.07;
    } else if (expr === 'angry') {
      bounce = -3;
      tilt = variant === 'bowlcut' ? 0.08 : -0.08;
    }

    // Grounded soft shadow on wooden deck
    ctx.fillStyle = 'rgba(28, 16, 6, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y + 27, 25, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y + bounce);
    ctx.rotate(tilt);

    // 1. Cute little yellow webbed feet sticking out bottom
    ctx.fillStyle = '#f9b81e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    for (const fx of [-11, 11]) {
      ctx.beginPath();
      ctx.ellipse(fx, 24, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 2. Plump blobby white duck body (classic tall-oval meme silhouette!)
    const bodyGrad = ctx.createLinearGradient(-20, -32, 20, 26);
    bodyGrad.addColorStop(0, '#fffdf9');
    bodyGrad.addColorStop(0.75, '#fbf7ee');
    bodyGrad.addColorStop(1, '#ebe2d1');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-24, 22);
    ctx.bezierCurveTo(-28, 4, -25, -24, -15, -31);
    ctx.bezierCurveTo(-6, -37, 6, -37, 15, -31);
    ctx.bezierCurveTo(25, -24, 28, 4, 24, 22);
    ctx.quadraticCurveTo(0, 28, -24, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Variant Head Accessories (Bowl-cut bangs OR sprouting pink flower!)
    if (variant === 'bowlcut') {
      ctx.fillStyle = '#534a43';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-23, -19);
      ctx.bezierCurveTo(-24, -36, -12, -40, 0, -40);
      ctx.bezierCurveTo(12, -40, 24, -36, 23, -19);
      // Cute choppy bangs
      ctx.lineTo(14, -22);
      ctx.lineTo(11, -26);
      ctx.lineTo(7, -22);
      ctx.lineTo(0, -25);
      ctx.lineTo(-6, -22);
      ctx.lineTo(-11, -26);
      ctx.lineTo(-15, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (variant === 'flower' || expr === 'celebrate') {
      // Sprouting pink flower stem on top of head!
      ctx.strokeStyle = '#58b347';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -35);
      ctx.quadraticCurveTo(2, -42, 0, -46);
      ctx.stroke();

      ctx.save();
      ctx.translate(0, -47);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.fillStyle = '#ff9ebb';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. HUGE Round Meme Eyes + Live Tracking Dot Pupils!
    const lookX = Math.cos(aimAngle) * 2.8;
    const lookY = Math.sin(aimAngle) * 2.2;
    const eyeY = -14;
    const eyeR = 9.2;

    for (const ex of [-10.5, 10.5]) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Clip inside eye for tears / half-lids
      ctx.save();
      ctx.clip();

      if (expr === 'panic') {
        // Huge watery blue tears filling the bottom half of eyes!
        ctx.fillStyle = '#99e2ff';
        ctx.beginPath();
        ctx.arc(ex, eyeY + 5, eyeR * 0.95, 0, Math.PI * 2);
        ctx.fill();

        // Big shiny crying pupils
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex, eyeY - 0.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1.5, eyeY - 2, 1.8, 0, Math.PI * 2);
        ctx.arc(ex + 1.5, eyeY + 1, 1.0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Iconic tiny derpy black dot pupil!
        let px = ex + lookX;
        let py = eyeY + lookY;
        if (expr === 'shy') { px = ex + 3.4; py = eyeY - 1; }
        else if (expr === 'celebrate') { px = ex; py = eyeY - 2.5; }
        else if (expr === 'bored') { px = ex; py = eyeY + 1.2; }

        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Half-lidded bored eyelids (image #8!)
        if (expr === 'bored') {
          ctx.fillStyle = '#fbf7ee';
          ctx.fillRect(ex - eyeR - 2, eyeY - eyeR - 2, eyeR * 2 + 4, eyeR * 0.95);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(ex - eyeR, eyeY - 0.5);
          ctx.lineTo(ex + eyeR, eyeY - 0.5);
          ctx.stroke();
        }
      }

      ctx.restore(); // end clip

      // Crisp eye outline
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Eyebrows (Angry V-brows OR Sad Worried Brows!)
    if (expr === 'angry') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -23);
      ctx.lineTo(-4, -18);
      ctx.moveTo(18, -23);
      ctx.lineTo(4, -18);
      ctx.stroke();
    } else if (expr === 'panic') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -21);
      ctx.quadraticCurveTo(-11, -24, -4, -26);
      ctx.moveTo(18, -21);
      ctx.quadraticCurveTo(11, -24, 4, -26);
      ctx.stroke();
      // Tiny teardrop spilling out
      ctx.fillStyle = '#8ce6ff';
      ctx.beginPath();
      ctx.ellipse(-18, -5, 3, 2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(18, -5, 3, 2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Iconic Puffy Yellow Duck Beak / Lips with 2 Nostril Dots!
    ctx.save();
    ctx.fillStyle = '#f9b81e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (expr === 'panic') {
      // Trembling wavy sad beak (image #5!)
      ctx.beginPath();
      ctx.moveTo(-13, 2);
      ctx.quadraticCurveTo(-6, -7, 0, -7);
      ctx.quadraticCurveTo(6, -7, 13, 2);
      ctx.quadraticCurveTo(14, 9, 6, 8);
      ctx.quadraticCurveTo(0, 4, -6, 8);
      ctx.quadraticCurveTo(-14, 9, -13, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wavy sad mouth crease
      ctx.beginPath();
      ctx.moveTo(-9, 3);
      ctx.quadraticCurveTo(-3, -1, 0, 2);
      ctx.quadraticCurveTo(4, -1, 9, 3);
      ctx.stroke();
    } else {
      // Classic wide puffy yellow duck lips!
      ctx.beginPath();
      ctx.moveTo(-16, -1);
      ctx.quadraticCurveTo(-8, -3, -5, -7);
      ctx.quadraticCurveTo(0, -10, 5, -7);
      ctx.quadraticCurveTo(8, -3, 16, -1);
      ctx.bezierCurveTo(19, 4, 14, 11, 0, 11);
      ctx.bezierCurveTo(-14, 11, -19, 4, -16, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mouth line (flat annoyed for angry/bored, gentle smile for idle/celebrate)
      ctx.beginPath();
      if (expr === 'angry' || expr === 'bored') {
        ctx.moveTo(-11, 4);
        ctx.lineTo(11, 4);
      } else {
        ctx.moveTo(-11, 2.5);
        ctx.quadraticCurveTo(0, 7.5, 11, 2.5);
      }
      ctx.stroke();
    }

    // Two iconic tiny nostril dots!
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-2.5, -4, 1.35, 0, Math.PI * 2);
    ctx.arc(2.5, -4, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 7. Expressive Little Flippers / Arms!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (expr === 'shy') {
      // Iconic 👉👈 poking flippers together (image #7!)
      ctx.beginPath();
      ctx.moveTo(-20, 14);
      ctx.quadraticCurveTo(-11, 20, -3, 14);
      ctx.moveTo(20, 14);
      ctx.quadraticCurveTo(11, 20, 3, 14);
      ctx.stroke();
    } else if (expr === 'celebrate') {
      // Happy raised wings + golden sparkles (image #6!)
      ctx.beginPath();
      ctx.moveTo(-24, 6);
      ctx.quadraticCurveTo(-34, -4, -26, -12);
      ctx.moveTo(24, 6);
      ctx.quadraticCurveTo(34, -4, 26, -12);
      ctx.stroke();

      // Floating comic sparkles!
      ctx.fillStyle = '#fff066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      for (const [sx, sy, sr] of [[-26, -34, 6], [26, -32, 5.5], [22, -16, 4]]) {
        const pulse = 0.8 + Math.sin(time * 12 + sx) * 0.25;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.moveTo(0, -sr);
        ctx.quadraticCurveTo(1, -1, sr, 0);
        ctx.quadraticCurveTo(1, 1, 0, sr);
        ctx.quadraticCurveTo(-1, 1, -sr, 0);
        ctx.quadraticCurveTo(-1, -1, 0, -sr);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Cute cupped hands under chin (image #2!)
      ctx.beginPath();
      ctx.moveTo(-18, 16);
      ctx.quadraticCurveTo(-9, 22, -4, 12);
      ctx.moveTo(18, 16);
      ctx.quadraticCurveTo(9, 22, 4, 12);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Flying Meme White Duck crossing the sky carrying a Golden Egg (+500!)
  drawPterodactyl(flyer, time) {
    if (!flyer || !flyer.active) return;
    const ctx = this.ctx;
    ctx.save();
    const bob = Math.sin(time * 9) * 4;
    ctx.translate(flyer.x, flyer.y + bob);

    // Golden bonus aura
    ctx.fillStyle = 'rgba(255, 232, 120, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mini flying meme duck with flapping wings!
    ctx.save();
    ctx.scale(0.68, 0.68);
    this._drawMemeDuck(0, -4, 'celebrate', time, 'flower', flyer.vx >= 0 ? 0 : Math.PI);
    ctx.restore();

    // Golden bonus egg underneath
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#453e37';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 22, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#3b1804';
    ctx.strokeText('+500!', 0, -32);
    ctx.fillStyle = '#fff3bf';
    ctx.fillText('+500!', 0, -32);

    ctx.restore();
  }

  // Cheeky Meme Duck peeking out from the left bamboo pillar (supports all 7 meme sprites!)
  drawTrollDuck(progress, text, time, kind = 'teeth') {
    const img = this.trollSprites[kind] || this.trollSprites.teeth;
    if (!img || !img.complete || img.naturalWidth === 0 || progress <= 0.01) return;
    const ctx = this.ctx;
    const ease = Math.min(1, progress);
    const slide = -92 + ease * 116;
    const wobble = Math.sin(time * 9) * 0.045;

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.bounds.left, 0, this.bounds.right - this.bounds.left, this.bounds.bottom + 30);
    ctx.clip();

    const maxDim = 126;
    const ratio = img.naturalWidth / img.naturalHeight;
    const drawH = ratio >= 1 ? maxDim / ratio : maxDim;
    const drawW = ratio >= 1 ? maxDim : maxDim * ratio;
    const px = this.bounds.left + slide;
    const py = 382;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(0.42 + wobble);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Comic speech bubble right beside its grinning face
    if (text && ease > 0.55) {
      const bx = this.bounds.left + 86;
      const by = py - 56;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ease - 0.55) / 0.35);
      ctx.font = '700 13.5px Fredoka, sans-serif';
      const tw = ctx.measureText(text).width;
      const bw = tw + 22;
      const bh = 28;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2b241c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(bx, by - bh / 2, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      // Speech tail pointing down-left to duck's mouth
      ctx.beginPath();
      ctx.moveTo(bx + 10, by + bh / 2 - 1);
      ctx.lineTo(bx - 4, by + bh / 2 + 10);
      ctx.lineTo(bx + 22, by + bh / 2 - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1f1a15';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + 11, by + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);

      if (p.type === 'ring') {
        const progress = 1 - p.life / p.maxLife;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 5 * (1 - progress));
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * (0.4 + progress * 1.4), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'shard') {
        // White & colored painted eggshell shard
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.dark || '#444';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size * 0.4);
        ctx.lineTo(p.size * 0.8, -p.size * 0.8);
        ctx.lineTo(p.size, p.size * 0.7);
        ctx.lineTo(-p.size * 0.5, p.size * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'baby') {
        // Cute tiny white chibi duckling with yellow beak floating up!
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#6b6458';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny yellow beak
        ctx.fillStyle = '#f59f00';
        ctx.beginPath();
        ctx.ellipse(0, 3, 4.2, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tiny glossy eyes
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(-3, -2, 1.6, 0, Math.PI * 2);
        ctx.arc(3, -2, 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawFloatingTexts(texts) {
    const ctx = this.ctx;
    for (const ft of texts) {
      const t = 1 - ft.life / ft.maxLife;
      const scale = t < 0.15 ? 0.6 + (t / 0.15) * 0.55 : 1.15 - t * 0.15;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
      ctx.translate(ft.x, ft.y);
      ctx.scale(scale, scale);
      ctx.font = `700 ${ft.size || 22}px "Luckiest Guy", "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#331400';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color || '#ffe066';
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }
}

window.EGG_PALETTE = EGG_PALETTE;
window.DinoRenderer = DinoRenderer;
