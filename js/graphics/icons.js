// Vector iconography library: crisp, readable Canvas2D icons for every weapon, system, resource, and alert.
(() => {
  window.OCC = window.OCC || {};

  // Normalized coordinates inside [-1, 1] scaled by radius = size * 0.48.
  const ICON_DRAWERS = {
    energy(ctx, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0.18, -0.95);
      ctx.lineTo(-0.52, 0.06);
      ctx.lineTo(-0.02, 0.06);
      ctx.lineTo(-0.22, 0.95);
      ctx.lineTo(0.54, -0.08);
      ctx.lineTo(0.04, -0.08);
      ctx.closePath();
      ctx.fill();
    },

    deploy(ctx, color) {
      // Triple launch chevrons / ordnance rack
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.19;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      [-0.45, 0.02, 0.48].forEach((offsetY) => {
        ctx.beginPath();
        ctx.moveTo(-0.55, offsetY + 0.26);
        ctx.lineTo(0, offsetY - 0.24);
        ctx.lineTo(0.55, offsetY + 0.26);
        ctx.stroke();
      });
    },

    salvage(ctx, color) {
      // Magnetic claw / tractor grapple
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.17;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.arc(0, -0.1, 0.62, Math.PI * 0.18, Math.PI * 0.82, true);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.52, 0.24);
      ctx.lineTo(-0.26, 0.54);
      ctx.moveTo(0.52, 0.24);
      ctx.lineTo(0.26, 0.54);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0.28);
      ctx.lineTo(0.24, 0.58);
      ctx.lineTo(0, 0.88);
      ctx.lineTo(-0.24, 0.58);
      ctx.closePath();
      ctx.fill();
    },

    laser(ctx, color) {
      // Focusing emitter + blazing triple beam burst
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-0.58, 0, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-0.42, 0);
      ctx.lineTo(0.82, 0);
      ctx.stroke();
      ctx.lineWidth = 0.11;
      ctx.beginPath();
      ctx.moveTo(0.32, -0.48);
      ctx.lineTo(0.75, -0.68);
      ctx.moveTo(0.32, 0.48);
      ctx.lineTo(0.75, 0.68);
      ctx.moveTo(0.55, -0.32);
      ctx.lineTo(0.55, 0.32);
      ctx.stroke();
    },

    railgun(ctx, color) {
      // Twin magnetic rails + piercing kinetic slug
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-0.78, -0.36);
      ctx.lineTo(0.35, -0.36);
      ctx.moveTo(-0.78, 0.36);
      ctx.lineTo(0.35, 0.36);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-0.62, -0.14);
      ctx.lineTo(0.45, -0.14);
      ctx.lineTo(0.92, 0);
      ctx.lineTo(0.45, 0.14);
      ctx.lineTo(-0.62, 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 0.1;
      ctx.beginPath();
      ctx.arc(0.42, 0, 0.52, -0.85, 0.85);
      ctx.stroke();
    },

    shield(ctx, color) {
      // Escutcheon energy barrier with inner chevron
      ctx.strokeStyle = color;
      ctx.fillStyle = OCC.hexToRgba(color, 0.24);
      ctx.lineWidth = 0.16;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -0.86);
      ctx.lineTo(0.72, -0.56);
      ctx.lineTo(0.64, 0.15);
      ctx.quadraticCurveTo(0.46, 0.68, 0, 0.92);
      ctx.quadraticCurveTo(-0.46, 0.68, -0.64, 0.15);
      ctx.lineTo(-0.72, -0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.32, 0.02);
      ctx.lineTo(0, -0.32);
      ctx.lineTo(0.32, 0.02);
      ctx.stroke();
    },

    missile(ctx, color) {
      // Angled tactical warhead + swept fins + exhaust flame
      ctx.save();
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -0.92);
      ctx.lineTo(0.24, -0.38);
      ctx.lineTo(0.24, 0.42);
      ctx.lineTo(0.52, 0.72);
      ctx.lineTo(0.16, 0.58);
      ctx.lineTo(-0.16, 0.58);
      ctx.lineTo(-0.52, 0.72);
      ctx.lineTo(-0.24, 0.42);
      ctx.lineTo(-0.24, -0.38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },

    interceptors(ctx, color) {
      // Pair of delta-wing interceptor fighters
      [
        { dx: -0.22, dy: -0.14, scale: 0.62 },
        { dx: 0.28, dy: 0.24, scale: 0.56 },
      ].forEach(({ dx, dy, scale }) => {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.scale(scale, scale);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -0.88);
        ctx.lineTo(0.78, 0.62);
        ctx.lineTo(0.18, 0.36);
        ctx.lineTo(0, 0.78);
        ctx.lineTo(-0.18, 0.36);
        ctx.lineTo(-0.78, 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    },

    drone(ctx, color) {
      // Single sharp delta interceptor
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -0.88);
      ctx.lineTo(0.76, 0.68);
      ctx.lineTo(0.18, 0.38);
      ctx.lineTo(0, 0.78);
      ctx.lineTo(-0.18, 0.38);
      ctx.lineTo(-0.76, 0.68);
      ctx.closePath();
      ctx.fill();
    },

    disruptor(ctx, color) {
      // ECM electromagnetic ring + crackling arc nodes
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.12;
      ctx.beginPath();
      ctx.moveTo(-0.38, -0.14);
      ctx.lineTo(-0.08, -0.14);
      ctx.lineTo(0.08, 0.16);
      ctx.lineTo(0.38, 0.16);
      ctx.stroke();
      ctx.fillStyle = color;
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((angle) => {
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * 0.78, Math.sin(angle) * 0.78, 0.15, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    collect(ctx, color) {
      // Tractor beam cone pulling a crystal
      ctx.fillStyle = OCC.hexToRgba(color, 0.24);
      ctx.beginPath();
      ctx.moveTo(-0.62, -0.68);
      ctx.lineTo(0.62, -0.68);
      ctx.lineTo(0.22, 0.76);
      ctx.lineTo(-0.22, 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -0.58);
      ctx.lineTo(0.42, -0.14);
      ctx.lineTo(0, 0.32);
      ctx.lineTo(-0.42, -0.14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      ctx.moveTo(-0.34, 0.54);
      ctx.lineTo(0, 0.84);
      ctx.lineTo(0.34, 0.54);
      ctx.stroke();
    },

    buildAmmo(ctx, color) {
      // Triple ordnance shells
      ctx.fillStyle = color;
      [-0.46, 0, 0.46].forEach((cx) => {
        ctx.beginPath();
        ctx.moveTo(cx, -0.78);
        ctx.lineTo(cx + 0.16, -0.34);
        ctx.lineTo(cx + 0.16, 0.74);
        ctx.lineTo(cx - 0.16, 0.74);
        ctx.lineTo(cx - 0.16, -0.34);
        ctx.closePath();
        ctx.fill();
      });
    },

    repair(ctx, color) {
      // Heavy armored engineering cross
      ctx.fillStyle = color;
      const arm = 0.28;
      const span = 0.78;
      ctx.fillRect(-arm, -span, arm * 2, span * 2);
      ctx.fillRect(-span, -arm, span * 2, arm * 2);
    },

    upgrade(ctx, color) {
      // Double ascending star-chevron
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4 - Math.PI / 2;
        const r = i % 2 === 0 ? 0.88 : 0.34;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    },

    hull(ctx, color) {
      // Armored hull plates / hexagon core
      ctx.fillStyle = OCC.hexToRgba(color, 0.28);
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.15;
      OCC.drawHexagon(ctx, 0, 0, 0.8, Math.PI / 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      OCC.drawHexagon(ctx, 0, 0, 0.36, Math.PI / 6);
      ctx.fill();
    },

    materials(ctx, color) {
      // Faceted alloy mineral crystal
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -0.88);
      ctx.lineTo(0.68, -0.22);
      ctx.lineTo(0.44, 0.78);
      ctx.lineTo(-0.44, 0.78);
      ctx.lineTo(-0.68, -0.22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 0.1;
      ctx.beginPath();
      ctx.moveTo(0, -0.88);
      ctx.lineTo(0, 0.78);
      ctx.moveTo(-0.68, -0.22);
      ctx.lineTo(0.68, -0.22);
      ctx.stroke();
    },

    ammo(ctx, color) {
      ICON_DRAWERS.buildAmmo(ctx, color);
    },

    exposed(ctx, color) {
      // Precision target crosshair
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.9, 0);
      ctx.lineTo(-0.35, 0);
      ctx.moveTo(0.35, 0);
      ctx.lineTo(0.9, 0);
      ctx.moveTo(0, -0.9);
      ctx.lineTo(0, -0.35);
      ctx.moveTo(0, 0.35);
      ctx.lineTo(0, 0.9);
      ctx.stroke();
    },

    jammed(ctx, color) {
      ICON_DRAWERS.disruptor(ctx, color);
    },

    offline(ctx, color) {
      // Power-off / broken circuit circle
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0.08, 0.62, -Math.PI * 0.25, Math.PI * 1.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -0.78);
      ctx.lineTo(0, -0.05);
      ctx.stroke();
    },

    sweetSpot(ctx, color) {
      // Precision diamond
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -0.86);
      ctx.lineTo(0.64, 0);
      ctx.lineTo(0, 0.86);
      ctx.lineTo(-0.64, 0);
      ctx.closePath();
      ctx.fill();
    },

    warning(ctx, color) {
      ctx.strokeStyle = color;
      ctx.fillStyle = OCC.hexToRgba(color, 0.22);
      ctx.lineWidth = 0.14;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -0.82);
      ctx.lineTo(0.84, 0.72);
      ctx.lineTo(-0.84, 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(-0.09, -0.32, 0.18, 0.54);
      ctx.fillRect(-0.09, 0.34, 0.18, 0.18);
    },
  };

  OCC.SLOT_ICONS = {
    main: { energy: 'energy', deploy: 'deploy', salvage: 'salvage' },
    energy: { laser: 'laser', railgun: 'railgun', shield: 'shield', upgrade: 'upgrade' },
    deploy: { missile: 'missile', interceptors: 'interceptors', disruptor: 'disruptor', upgrade: 'upgrade' },
    salvage: { collect: 'collect', buildAmmo: 'buildAmmo', repair: 'repair', upgrade: 'upgrade' },
  };

  OCC.SYSTEM_ICONS = {
    laser: 'laser',
    missile: 'missile',
    interceptor: 'interceptors',
  };

  OCC.drawIcon = function drawIcon(ctx, id, x, y, size, color, opts = {}) {
    const drawer = ICON_DRAWERS[id];
    if (!drawer) return;
    const radius = size * 0.48;
    ctx.save();
    ctx.translate(x, y);
    if (opts.rotation) ctx.rotate(opts.rotation);
    if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
    if (opts.glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = opts.glowBlur || size * 0.45;
    }
    ctx.scale(radius, radius);
    drawer(ctx, color);
    ctx.restore();
  };
})();
