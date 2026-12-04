window.SpaceGraphics = (function () {
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
        (typeof window !== "undefined" && window.innerWidth < 768);
    const MAX_PARTICLES = isMobile ? 45 : 180;

    let ctx = null;
    let W = 450;
    let H = 680;

    function setGlow(color, blur) {
        if (isMobile || blur <= 0) {
            ctx.shadowBlur = 0;
            return;
        }
        ctx.shadowColor = color;
        ctx.shadowBlur = blur;
    }

    function pushParticle(p) {
        if (particles.length >= MAX_PARTICLES) return;
        particles.push(p);
    }

    function removeAtSwap(arr, idx) {
        const last = arr.length - 1;
        if (idx !== last) {
            arr[idx] = arr[last];
        }
        arr.pop();
    }

    // Background & parallax state
    const nebulas = [];
    const stars = [];
    const attractShips = [];
    let bgScrollY = 0;

    // VFX state
    let playerTrail = [];
    let dashAfterimages = [];
    let grazeArcs = [];
    let particles = [];
    let shards = [];
    let shockwaves = [];
    let muzzleFlashes = [];
    let popups = [];

    let shakeTime = 0;
    let shakeMagnitude = 0;
    let flashAlpha = 0;
    let damageVignetteAlpha = 0;
    let glitchUntil = 0;

    // Sprite Loader & Offscreen Black-Transparency Processor
    const SPRITE_FILES = {
        bg: "assets/bg.png",
        player: "assets/player.png",
        scout: "assets/scout.png",
        zigzagger: "assets/zigzagger.png",
        shooter: "assets/shooter.png",
        tank: "assets/tank.png",
        boss: "assets/boss.png",
        boss1: "assets/boss_1.png",
        boss2: "assets/boss_2.png",
        boss3: "assets/boss_3.png",
        boss4: "assets/boss_4.png"
    };
    const sprites = {};

    function createTintedCanvas(srcCanvas, color) {
        const c = document.createElement("canvas");
        c.width = srcCanvas.width;
        c.height = srcCanvas.height;
        const tctx = c.getContext("2d");
        tctx.drawImage(srcCanvas, 0, 0);
        tctx.globalCompositeOperation = "source-in";
        tctx.fillStyle = color;
        tctx.fillRect(0, 0, c.width, c.height);
        return c;
    }

    function processLoadedSprite(key, img) {
        const natW = img.naturalWidth || img.width || 256;
        const natH = img.naturalHeight || img.height || 256;
        let cropW;
        let cropH;
        if (key === "bg") {
            const coverScale = Math.max(W / natW, H / natH);
            cropW = Math.max(1, Math.round(natW * coverScale));
            cropH = Math.max(1, Math.round(natH * coverScale));
        } else {
            const maxDim = key.startsWith("boss") ? 180 : 96;
            const scale = Math.min(1, maxDim / Math.max(natW, natH));
            cropW = Math.max(1, Math.round(natW * scale));
            cropH = Math.max(1, Math.round(natH * scale));
        }

        try {
            const finalCanvas = document.createElement("canvas");
            finalCanvas.width = cropW;
            finalCanvas.height = cropH;
            const fctx = finalCanvas.getContext("2d");
            fctx.drawImage(img, 0, 0, cropW, cropH);

            sprites[key] = {
                ready: true,
                tainted: false,
                img,
                canvas: finalCanvas,
                flashCanvas: key === "bg" ? null : createTintedCanvas(finalCanvas, "#ffffff"),
                ghostCanvas: key === "player" ? createTintedCanvas(finalCanvas, "#00ffff") : null,
                width: cropW,
                height: cropH
            };
        } catch (err) {
            sprites[key] = {
                ready: true,
                tainted: true,
                img,
                canvas: img,
                flashCanvas: null,
                ghostCanvas: null,
                width: natW,
                height: natH
            };
        }
    }

    function preloadSprites() {
        Object.keys(SPRITE_FILES).forEach(key => {
            if (sprites[key]) return;
            sprites[key] = { ready: false };
            const img = new Image();
            img.onload = () => processLoadedSprite(key, img);
            img.onerror = () => {
                sprites[key] = { ready: false };
            };
            img.src = SPRITE_FILES[key];
        });
    }

    const glowSprites = {};
    let bgFallbackCanvas = null;
    let damageVigCanvas = null;

    function getGlowSprite(color) {
        const key = color || "#ffffff";
        if (glowSprites[key]) return glowSprites[key];

        const size = 96;
        const half = size / 2;
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const gctx = c.getContext("2d");
        const grad = gctx.createRadialGradient(half, half, 4, half, half, half);
        grad.addColorStop(0, key);
        grad.addColorStop(0.5, key + "66");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, size, size);
        glowSprites[key] = c;
        return c;
    }

    function buildStaticOverlays() {
        const bgC = document.createElement("canvas");
        bgC.width = W;
        bgC.height = H;
        const bctx = bgC.getContext("2d");
        const bgGrad = bctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, "#050714");
        bgGrad.addColorStop(0.55, "#090d24");
        bgGrad.addColorStop(1, "#04050e");
        bctx.fillStyle = bgGrad;
        bctx.fillRect(0, 0, W, H);
        bgFallbackCanvas = bgC;

        const vigC = document.createElement("canvas");
        vigC.width = W;
        vigC.height = H;
        const vctx = vigC.getContext("2d");
        const vig = vctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.65);
        vig.addColorStop(0, "rgba(255, 0, 50, 0)");
        vig.addColorStop(1, "rgba(255, 16, 64, 1)");
        vctx.fillStyle = vig;
        vctx.fillRect(0, 0, W, H);
        damageVigCanvas = vigC;

        [
            "#ffffff", "#39ff14", "#ff2a85", "#ff7b00", "#ff2e4c",
            "#00e5ff", "#e879f9", "#ff6b00", "#ffae00", "#ff1e56",
            "#a855f7", "#00ffff", "#ffd700"
        ].forEach(getGlowSprite);
    }

    function drawSoftAura(radius, color, alpha = 0.28) {
        const glow = getGlowSprite(color);
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "transparent";
        if (!isMobile) ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = isMobile ? alpha * 0.85 : alpha;
        ctx.drawImage(glow, -radius, -radius, radius * 2, radius * 2);
        ctx.restore();
    }

    function drawSpriteCentered(key, maxW, maxH, rotation = 0, flash = false) {
        const sp = sprites[key];
        if (!sp || !sp.ready) return false;

        const scale = Math.min(maxW / sp.width, maxH / sp.height);
        const dw = sp.width * scale;
        const dh = sp.height * scale;

        ctx.save();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "transparent";
        ctx.globalCompositeOperation = "source-over";

        if (rotation !== 0) {
            ctx.rotate(rotation);
        }
        ctx.drawImage(sp.canvas, -dw / 2, -dh / 2, dw, dh);

        if (flash) {
            if (sp.flashCanvas) {
                ctx.globalAlpha = 0.85;
                ctx.drawImage(sp.flashCanvas, -dw / 2, -dh / 2, dw, dh);
            } else {
                // Pre-rendered radial flash fallback when file:// blocks source-in
                if (!isMobile) ctx.globalCompositeOperation = "lighter";
                const r = Math.max(dw, dh) * 0.45;
                ctx.globalAlpha = 0.9;
                ctx.drawImage(getGlowSprite("#ffffff"), -r, -r, r * 2, r * 2);
            }
        }
        ctx.restore();
        return true;
    }

    function init(canvasCtx, width, height) {
        ctx = canvasCtx;
        W = width;
        H = height;
        buildStaticOverlays();
        preloadSprites();

        nebulas.length = 0;
        const palette = [
            { r: 124, g: 58, b: 237, a: 0.17 },
            { r: 6, g: 182, b: 212, a: 0.14 },
            { r: 55, g: 48, b: 163, a: 0.19 },
            { r: 168, g: 85, b: 247, a: 0.13 }
        ];
        for (let i = 0; i < 4; i++) {
            const c = palette[i % palette.length];
            nebulas.push({
                x: Math.random() * W,
                y: Math.random() * H,
                radius: 150 + Math.random() * 120,
                vx: (Math.random() - 0.5) * 0.18,
                vy: 0.14 + Math.random() * 0.15,
                color: c
            });
        }

        stars.length = 0;
        const layerConfigs = [
            { count: 48, speed: 0.45, size: 1.2, alpha: 0.45, color: "#94a3b8" },
            { count: 32, speed: 1.2, size: 1.7, alpha: 0.75, color: "#cbd5e1" },
            { count: 18, speed: 2.45, size: 2.2, alpha: 0.95, color: "#a5f3fc" }
        ];
        layerConfigs.forEach((cfg, layerIdx) => {
            const count = Math.max(4, Math.round(cfg.count * (isMobile ? 0.6 : 1)));
            for (let i = 0; i < count; i++) {
                stars.push({
                    x: Math.random() * W,
                    y: Math.random() * H,
                    speed: cfg.speed + Math.random() * 0.35,
                    size: cfg.size,
                    alpha: cfg.alpha,
                    color: cfg.color,
                    layer: layerIdx
                });
            }
        });

        attractShips.length = 0;
        for (let i = 0; i < 5; i++) {
            attractShips.push({
                x: Math.random() * W,
                y: Math.random() * H,
                vy: -(1.2 + Math.random() * 1.4),
                vx: (Math.random() - 0.5) * 0.5,
                scale: 0.42 + Math.random() * 0.38,
                color: i % 2 === 0 ? "#00ffff" : "#a855f7",
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    function resetVFX() {
        playerTrail = [];
        dashAfterimages = [];
        grazeArcs = [];
        particles = [];
        shards = [];
        shockwaves = [];
        muzzleFlashes = [];
        popups = [];
        shakeTime = 0;
        shakeMagnitude = 0;
        flashAlpha = 0;
        damageVignetteAlpha = 0;
        glitchUntil = 0;
    }

    function shiftTimers(dt) {
        if (shakeTime > 0) shakeTime += dt;
        if (glitchUntil > 0) glitchUntil += dt;
    }

    function triggerShake(magnitude, durationMs) {
        shakeMagnitude = Math.max(shakeMagnitude, magnitude);
        shakeTime = Math.max(shakeTime, Date.now() + durationMs);
    }

    function triggerBombFlash() {
        flashAlpha = 0.9;
    }

    function triggerCustomFlash(alpha) {
        flashAlpha = Math.max(flashAlpha, alpha);
    }

    function spawnDashAfterimages(startX, endX, cy, tilt) {
        const count = isMobile ? 2 : 4;
        for (let i = 0; i < count; i++) {
            const t = i / count;
            const x = startX + (endX - startX) * t;
            dashAfterimages.push({
                x,
                y: cy,
                tilt,
                life: 0.9 - i * 0.1
            });
        }
        spawnShockwave(startX, cy, "#00ffff", 38, 2.5);
    }

    function spawnGrazeArc(x1, y1, x2, y2) {
        grazeArcs.push({
            x1,
            y1,
            x2,
            y2,
            life: 1
        });
    }

    function triggerDamageFX() {
        damageVignetteAlpha = 0.85;
        glitchUntil = Date.now() + 260;
    }

    function spawnMuzzleFlash(x, y, color = "#00ffff") {
        muzzleFlashes.push({ x, y, color, radius: 11, life: 1 });
    }

    function spawnEngineFlame(x, y) {
        if (isMobile && particles.length >= 28) return;
        pushParticle({
            x: x + (Math.random() - 0.5) * 3,
            y,
            vx: (Math.random() - 0.5) * 0.45,
            vy: 2.2 + Math.random() * 1.8,
            radius: 1.5 + Math.random() * 1.6,
            color: Math.random() > 0.35 ? "#00ffff" : "#ffae00",
            life: 0.75,
            decay: 0.065 + Math.random() * 0.03,
            isSpark: false
        });
    }

    function spawnShockwave(x, y, color, maxRadius = 48, lineWidth = 3) {
        shockwaves.push({
            x,
            y,
            radius: 4,
            maxRadius,
            color,
            lineWidth,
            life: 1
        });
    }

    function spawnExplosion(x, y, colors, count = 14, options = {}) {
        const speedMult = options.speedMult || 1;
        const shardCount = options.shards !== undefined ? options.shards : 5;
        const shockRadius = options.shockRadius || 46;
        const pCount = isMobile ? Math.min(count, 10) : count;
        const sCount = isMobile ? Math.min(shardCount, 4) : shardCount;

        spawnShockwave(x, y, colors[0] || "#ffffff", shockRadius, options.shockWidth || 3);

        for (let i = 0; i < pCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (1.8 + Math.random() * 4.5) * speedMult;
            pushParticle({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 1.5 + Math.random() * 2.2,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 1,
                decay: 0.022 + Math.random() * 0.024,
                isSpark: true
            });
        }

        for (let i = 0; i < sCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (1.2 + Math.random() * 3.2) * speedMult;
            shards.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 4 + Math.random() * 5,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.28,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 1,
                decay: 0.018 + Math.random() * 0.018
            });
        }
    }

    function spawnDamageSpark(x, y, color) {
        if (Math.random() > (isMobile ? 0.14 : 0.26)) return;
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 1.8;
        pushParticle({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed + 0.6,
            radius: 1.3,
            color: Math.random() > 0.5 ? "#ffffff" : color,
            life: 0.7,
            decay: 0.055,
            isSpark: true
        });
    }

    function spawnPopup(x, y, text, color = "#ffd700") {
        popups.push({ x, y, text, color, life: 1, vy: -1.3 });
    }

    function updateAndDrawBackground(frameStep = 1, isWarping = false) {
        const bgSprite = sprites.bg;
        if (bgSprite && bgSprite.ready) {
            const drawW = bgSprite.width;
            const drawH = bgSprite.height;
            const drawX = Math.round((W - drawW) / 2);

            bgScrollY = (bgScrollY + (isWarping ? 3.4 : 0.45) * frameStep) % drawH;
            const y1 = Math.round(bgScrollY);
            const y0 = Math.round(bgScrollY - drawH);

            ctx.save();
            ctx.globalCompositeOperation = "source-over";
            ctx.shadowBlur = 0;
            ctx.drawImage(bgSprite.canvas, drawX, y0);
            ctx.drawImage(bgSprite.canvas, drawX, y1);
            ctx.restore();
        } else {
            if (bgFallbackCanvas) {
                ctx.drawImage(bgFallbackCanvas, 0, 0);
            } else {
                ctx.fillStyle = "#050714";
                ctx.fillRect(0, 0, W, H);
            }

            // Drifting nebula fallback using cached glow sprites (zero per-frame gradients)
            if (!isMobile) {
                ctx.save();
                nebulas.forEach(n => {
                    n.x += n.vx * frameStep;
                    n.y += n.vy * frameStep;
                    if (n.y - n.radius > H) {
                        n.y = -n.radius;
                        n.x = Math.random() * W;
                    }
                    if (n.x < -n.radius) n.x = W + n.radius;
                    if (n.x > W + n.radius) n.x = -n.radius;

                    ctx.globalAlpha = n.color.a;
                    ctx.drawImage(getGlowSprite("#7c3aed"), n.x - n.radius, n.y - n.radius, n.radius * 2, n.radius * 2);
                });
                ctx.restore();
            }
        }

        // 3 depth layers of crisp parallax stars + hyperspace warp streaks
        ctx.save();
        const warpFactor = isWarping ? 5.5 : 1;
        stars.forEach(star => {
            star.y += star.speed * warpFactor * frameStep;
            if (star.y > H + 20) {
                star.y = -10;
                star.x = Math.random() * W;
            }

            ctx.globalAlpha = star.alpha;
            if (isWarping) {
                const streakLen = 10 + star.speed * 11;
                ctx.strokeStyle = star.layer === 2 ? "#00ffff" : "#e2e8f0";
                ctx.lineWidth = star.size * 0.85;
                ctx.beginPath();
                ctx.moveTo(star.x, star.y);
                ctx.lineTo(star.x, star.y - streakLen);
                ctx.stroke();
            } else {
                ctx.fillStyle = star.color;
                ctx.fillRect(star.x, star.y, star.size, star.size);
            }
        });
        ctx.restore();
    }

    // LIVE ATTRACT MODE BACKGROUND SHIPS
    function drawAttractMode(now, frameStep = 1) {
        updateAndDrawBackground(frameStep, false);

        ctx.save();
        if (!isMobile) ctx.globalCompositeOperation = "lighter";

        attractShips.forEach(ship => {
            ship.y += ship.vy * frameStep;
            ship.x += (ship.vx + Math.sin(now * 0.002 + ship.phase) * 0.45) * frameStep;

            if (ship.y < -50) {
                ship.y = H + 50;
                ship.x = 40 + Math.random() * (W - 80);
            }

            ctx.save();
            ctx.translate(ship.x, ship.y);
            ctx.scale(ship.scale, ship.scale);

            // Distant thruster streak
            ctx.strokeStyle = ship.color;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 12);
            ctx.lineTo(0, 44);
            ctx.stroke();

            // Sleek silhouette
            ctx.globalAlpha = 0.65;
            ctx.strokeStyle = ship.color;
            ctx.fillStyle = ship.color + "22";
            setGlow(ship.color, 12);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -18);
            ctx.lineTo(15, 10);
            ctx.lineTo(0, 4);
            ctx.lineTo(-15, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        });

        ctx.restore();
    }

    function recordPlayerTrail(player) {
        const cx = player.x + player.width / 2;
        const cy = player.y + player.height - 6;
        playerTrail.push({ x: cx, y: cy, tilt: player.tilt || 0 });
        if (playerTrail.length > 16) {
            playerTrail.shift();
        }
    }

    function drawPlayerTrail() {
        if (playerTrail.length < 2) return;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        for (let i = 1; i < playerTrail.length; i++) {
            const prev = playerTrail[i - 1];
            const curr = playerTrail[i];
            const t = i / playerTrail.length;

            ctx.strokeStyle = `rgba(0, 255, 255, ${t * 0.38})`;
            ctx.lineWidth = t * 9;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y + (playerTrail.length - i) * 1.4);
            ctx.lineTo(curr.x, curr.y + (playerTrail.length - i - 1) * 1.4);
            ctx.stroke();

            ctx.strokeStyle = `rgba(224, 255, 255, ${t * 0.28})`;
            ctx.lineWidth = t * 2.5;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y + (playerTrail.length - i) * 1.4);
            ctx.lineTo(curr.x, curr.y + (playerTrail.length - i - 1) * 1.4);
            ctx.stroke();
        }

        ctx.restore();
    }

    function drawPlayer(player, now, invincibleUntil, shieldUntil) {
        const isInvincible = now < invincibleUntil;
        const hasShield = now < shieldUntil;
        const cx = player.x + player.width / 2;
        const cy = player.y + player.height / 2;
        const tilt = player.tilt || 0;

        if (!isMobile) {
            recordPlayerTrail(player);
            if (Math.random() < 0.85) {
                spawnEngineFlame(cx - 9 * (1 - Math.abs(tilt) * 0.25), cy + 16);
                spawnEngineFlame(cx + 9 * (1 - Math.abs(tilt) * 0.25), cy + 16);
            }
            drawPlayerTrail();
        } else if (Math.random() < 0.45) {
            spawnEngineFlame(cx, cy + 16);
        }

        ctx.save();

        if (isInvincible) {
            ctx.globalAlpha = Math.floor(now / 100) % 2 === 0 ? 0.25 : 1;
        }

        ctx.translate(cx, cy);
        ctx.rotate(tilt * 0.32);
        ctx.scale(1 - Math.abs(tilt) * 0.24, 1);

        // Try custom player.png sprite (facing UP), fallback to vector starfighter
        if (!drawSpriteCentered("player", 56, 58, 0, false)) {
            // Twin wing thrusters (additive glow on desktop)
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            const flameLen = 9 + Math.random() * 10;
            const thrusterOffsets = [-9, 9];
            thrusterOffsets.forEach(ox => {
                setGlow("#ff9900", 12);
                ctx.fillStyle = Math.random() > 0.35 ? "#ffae00" : "#ff4500";
                ctx.beginPath();
                ctx.moveTo(ox - 3.5, 14);
                ctx.lineTo(ox, 14 + flameLen);
                ctx.lineTo(ox + 3.5, 14);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#e0ffff";
                ctx.beginPath();
                ctx.moveTo(ox - 1.6, 14);
                ctx.lineTo(ox, 14 + flameLen * 0.55);
                ctx.lineTo(ox + 1.6, 14);
                ctx.closePath();
                ctx.fill();
            });
            ctx.restore();

            // Outer stealth wings
            setGlow("#00ffff", 14);
            ctx.strokeStyle = "#00ffff";
            ctx.fillStyle = "#081c3a";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(0, -22);
            ctx.lineTo(6, -8);
            ctx.lineTo(20, 10);
            ctx.lineTo(17, 16);
            ctx.lineTo(9, 13);
            ctx.lineTo(5, 17);
            ctx.lineTo(0, 13);
            ctx.lineTo(-5, 17);
            ctx.lineTo(-9, 13);
            ctx.lineTo(-17, 16);
            ctx.lineTo(-20, 10);
            ctx.lineTo(-6, -8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Inner stealth wing plates
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-12, 2);
            ctx.lineTo(-12, -5);
            ctx.moveTo(12, 2);
            ctx.lineTo(12, -5);
            ctx.moveTo(-5, -4);
            ctx.lineTo(-11, 12);
            ctx.moveTo(5, -4);
            ctx.lineTo(11, 12);
            ctx.stroke();

            // Glowing cockpit canopy
            ctx.fillStyle = "#082f49";
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -13);
            ctx.lineTo(4, -2);
            ctx.lineTo(0, 5);
            ctx.lineTo(-4, -2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        // Subtle glowing core hitbox diamond (always visible for precision weaving)
        const corePulse = 0.8 + 0.2 * Math.sin(now * 0.015);
        ctx.fillStyle = "#ffffff";
        setGlow("#00ffff", 12);
        ctx.beginPath();
        ctx.moveTo(0, -7.5 * corePulse);
        ctx.lineTo(4.2 * corePulse, -3);
        ctx.lineTo(0, 1.5 * corePulse);
        ctx.lineTo(-4.2 * corePulse, -3);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        // Glowing Shield Ring
        if (hasShield) {
            const shieldR = 30 + Math.sin(now / 120) * 1.5;
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = 0.35;
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(cx, cy, shieldR, 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = 0.9;
            setGlow("#38bdf8", 16);
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, cy, shieldR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawBullets(bullets) {
        if (bullets.length === 0) return;
        ctx.save();
        if (!isMobile) ctx.globalCompositeOperation = "lighter";
        setGlow("#00ffff", 14);

        bullets.forEach(b => {
            ctx.fillStyle = isMobile ? "rgba(0, 255, 255, 0.38)" : "rgba(0, 255, 255, 0.55)";
            ctx.fillRect(b.x - 2, b.y - 2, b.width + 4, b.height + 4);

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(b.x + 1, b.y + 1, b.width - 2, b.height - 2);
        });

        ctx.restore();
    }

    function drawEnemyBullets(enemyBullets, now) {
        if (enemyBullets.length === 0) return;
        ctx.save();
        if (!isMobile) ctx.globalCompositeOperation = "lighter";

        enemyBullets.forEach(eb => {
            const cx = eb.x + eb.width / 2;
            const cy = eb.y + eb.height / 2;
            const angle = Math.atan2(eb.vy, eb.vx || 0) - Math.PI / 2;
            const color = eb.color || "#ff2e4c";
            const kind = eb.kind || "plasma";

            // Spawn flickering plasma/smoke exhaust trail
            const trailChance = isMobile ? (particles.length < 28 ? 0.18 : 0) : (kind === "homing" ? 0.85 : 0.45);
            if (Math.random() < trailChance) {
                pushParticle({
                    x: cx - Math.sin(-angle) * 5 + (Math.random() - 0.5) * 2.5,
                    y: cy - Math.cos(angle) * 5,
                    vx: -(eb.vx || 0) * 0.2 + (Math.random() - 0.5) * 0.5,
                    vy: -eb.vy * 0.2 - 0.4,
                    radius: kind === "homing" ? 2.4 : 1.5,
                    color: kind === "homing" ? (Math.random() > 0.4 ? "#ff9500" : "#fca5a5") : color,
                    life: 0.55,
                    decay: 0.08,
                    isSpark: false
                });
            }

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            setGlow(color, 14);

            if (kind === "homing") {
                // Heavy destructible glowing orange homing torpedo
                const pulse = 0.85 + 0.15 * Math.sin(now * 0.025);
                ctx.fillStyle = "#ffae00";
                ctx.beginPath();
                ctx.moveTo(-2.5, -7);
                ctx.lineTo(0, -14 - Math.random() * 5);
                ctx.lineTo(2.5, -7);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = "#ff7b00";
                ctx.fillStyle = "rgba(255, 123, 0, 0.55)";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(0, 10);
                ctx.lineTo(5, 1);
                ctx.lineTo(5.5, -7);
                ctx.lineTo(0, -4.5);
                ctx.lineTo(-5.5, -7);
                ctx.lineTo(-5, 1);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(0, 3, 2.6 * pulse, 0, Math.PI * 2);
                ctx.fill();
            } else if (kind === "dart") {
                // Fast twin magenta angled micro-dart
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.moveTo(-1.5, -5);
                ctx.lineTo(0, -10 - Math.random() * 3);
                ctx.lineTo(1.5, -5);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = color;
                ctx.fillStyle = "#fbcfe8";
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(0, 8);
                ctx.lineTo(3.5, -4);
                ctx.lineTo(0, -2);
                ctx.lineTo(-3.5, -4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else if (kind === "mini" || kind === "spread" || kind === "boss_missile") {
                // Angled neon rocket with exhaust flame & white core
                const len = kind === "boss_missile" ? 10 : 8;
                const wid = kind === "boss_missile" ? 4.5 : 3.5;

                ctx.fillStyle = "#ffae00";
                ctx.beginPath();
                ctx.moveTo(-2, -len + 2);
                ctx.lineTo(0, -len - 4 - Math.random() * 4);
                ctx.lineTo(2, -len + 2);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = color;
                ctx.fillStyle = color + "88";
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(0, len);
                ctx.lineTo(wid, -1);
                ctx.lineTo(wid + 1.5, -len + 1);
                ctx.lineTo(0, -len + 3.5);
                ctx.lineTo(-wid - 1.5, -len + 1);
                ctx.lineTo(-wid, -1);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.moveTo(0, len - 2);
                ctx.lineTo(1.6, -2);
                ctx.lineTo(-1.6, -2);
                ctx.closePath();
                ctx.fill();
            } else {
                // Spinning plasma star-bolt (Boss spiral salvos)
                ctx.rotate(now * 0.01);
                ctx.strokeStyle = color;
                ctx.fillStyle = "#ffffff";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -6.5);
                ctx.lineTo(2.2, -2.2);
                ctx.lineTo(6.5, 0);
                ctx.lineTo(2.2, 2.2);
                ctx.lineTo(0, 6.5);
                ctx.lineTo(-2.2, 2.2);
                ctx.lineTo(-6.5, 0);
                ctx.lineTo(-2.2, -2.2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            ctx.restore();
        });

        ctx.restore();
    }

    function drawEnemy(enemy, now) {
        const isFlashing = now < enemy.flashUntil;
        const strokeColor = isFlashing ? "#ffffff" : enemy.color;
        const fillColor = isFlashing ? "rgba(255, 255, 255, 0.85)" : enemy.color + "28";
        const pulse = 0.75 + 0.25 * Math.sin(now * 0.012 + enemy.phase);

        const cx = enemy.x + enemy.width / 2;
        const cy = enemy.y + enemy.height / 2;
        const hw = enemy.width / 2;
        const hh = enemy.height / 2;

        if (enemy.hp < enemy.maxHp) {
            spawnDamageSpark(cx + (Math.random() - 0.5) * enemy.width * 0.6, cy, enemy.color);
        }

        ctx.save();
        ctx.translate(cx, cy);

        // Elite Enemy Radiant Aura
        if (enemy.isElite) {
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            ctx.rotate(now * 0.004);
            ctx.strokeStyle = "#fde047";
            setGlow("#ffd700", 14);
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(hw, hh) + 7 + Math.sin(now * 0.01) * 1.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (enemy.kind === "scout") {
            drawSoftAura(26, enemy.color, 0.22);
            if (!drawSpriteCentered("scout", 44, 44, 0, isFlashing)) {
                ctx.strokeStyle = strokeColor;
                setGlow(strokeColor, 13);
                ctx.lineWidth = 2;
                ctx.fillStyle = fillColor;
                ctx.beginPath();
                ctx.moveTo(0, -hh);
                ctx.lineTo(hw, -2);
                ctx.lineTo(0, hh);
                ctx.lineTo(-hw, -2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-hw + 4, -2);
                ctx.lineTo(hw - 4, -2);
                ctx.moveTo(0, -hh + 4);
                ctx.lineTo(0, hh - 4);
                ctx.stroke();

                ctx.fillStyle = "#d9f99d";
                ctx.beginPath();
                ctx.arc(0, 0, 3.2 * pulse, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (enemy.kind === "zigzag") {
            drawSoftAura(28, enemy.color, 0.24);
            if (!drawSpriteCentered("zigzagger", 48, 48, 0, isFlashing)) {
                ctx.strokeStyle = strokeColor;
                setGlow(strokeColor, 13);
                ctx.lineWidth = 2;
                ctx.fillStyle = fillColor;
                ctx.beginPath();
                ctx.moveTo(-hw, -hh + 3);
                ctx.lineTo(0, -hh + 9);
                ctx.lineTo(hw, -hh + 3);
                ctx.lineTo(hw - 4, 3);
                ctx.lineTo(0, hh);
                ctx.lineTo(-hw + 4, 3);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(0, -4);
                ctx.lineTo(7, 2);
                ctx.lineTo(0, 8);
                ctx.lineTo(-7, 2);
                ctx.closePath();
                ctx.stroke();

                ctx.fillStyle = "#fbcfe8";
                ctx.beginPath();
                ctx.arc(0, 2, 3 * pulse, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (enemy.kind === "tank") {
            drawSoftAura(34, enemy.color, 0.26);
            if (!drawSpriteCentered("tank", 56, 56, 0, isFlashing)) {
                ctx.strokeStyle = strokeColor;
                setGlow(strokeColor, 13);
                ctx.lineWidth = 2;
                ctx.fillStyle = fillColor;
                ctx.save();
                ctx.rotate(enemy.ringAngle || 0);
                ctx.strokeStyle = isFlashing ? "#ffffff" : "#ffae00";
                ctx.lineWidth = 2;
                for (let s = 0; s < 4; s++) {
                    const startA = s * (Math.PI / 2) + 0.18;
                    const endA = startA + Math.PI / 2 - 0.36;
                    ctx.beginPath();
                    ctx.arc(0, 0, hw + 2, startA, endA);
                    ctx.stroke();
                }
                ctx.restore();

                ctx.beginPath();
                ctx.moveTo(-hw + 8, -hh);
                ctx.lineTo(hw - 8, -hh);
                ctx.lineTo(hw, 0);
                ctx.lineTo(hw - 8, hh);
                ctx.lineTo(-hw + 8, hh);
                ctx.lineTo(-hw, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.arc(0, 0, 5.5 * pulse, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.shadowBlur = 0;
            for (let h = 0; h < enemy.hp; h++) {
                ctx.fillStyle = "#ffd700";
                ctx.fillRect(-10 + h * 8, -hh - 6, 5, 3);
            }
        } else if (enemy.kind === "asteroid") {
            ctx.rotate(enemy.rot || 0);
            ctx.strokeStyle = isFlashing ? "#ffffff" : enemy.color;
            ctx.fillStyle = isFlashing ? "rgba(255,255,255,0.75)" : "rgba(56, 189, 248, 0.14)";
            setGlow(enemy.color, 12);
            ctx.lineWidth = 2;

            const verts = enemy.vertices || [];
            if (verts.length > 0) {
                ctx.beginPath();
                verts.forEach((v, idx) => {
                    if (idx === 0) ctx.moveTo(v.x, v.y);
                    else ctx.lineTo(v.x, v.y);
                });
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Inner wireframe facets
                ctx.lineWidth = 1;
                ctx.globalAlpha = 0.55;
                ctx.beginPath();
                ctx.moveTo(verts[0].x * 0.45, verts[0].y * 0.45);
                ctx.lineTo(verts[2].x * 0.55, verts[2].y * 0.55);
                ctx.lineTo(verts[4 % verts.length].x * 0.5, verts[4 % verts.length].y * 0.5);
                ctx.closePath();
                ctx.stroke();
            }
        } else if (enemy.kind === "golden") {
            // Fast Golden Convoy Drone (radiant gold wings + core)
            ctx.strokeStyle = isFlashing ? "#ffffff" : "#ffd700";
            ctx.fillStyle = isFlashing ? "rgba(255,255,255,0.9)" : "rgba(250, 204, 21, 0.3)";
            setGlow("#ffd700", 16);
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(0, -hh);
            ctx.lineTo(hw, 0);
            ctx.lineTo(hw - 6, hh);
            ctx.lineTo(0, hh - 6);
            ctx.lineTo(-hw + 6, hh);
            ctx.lineTo(-hw, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(0, -1, 4 * pulse, 0, Math.PI * 2);
            ctx.fill();
        } else {
            drawSoftAura(30, enemy.color, 0.25);
            if (!drawSpriteCentered("shooter", 48, 50, Math.PI, isFlashing)) {
                ctx.strokeStyle = strokeColor;
                setGlow(strokeColor, 13);
                ctx.lineWidth = 2;
                ctx.fillStyle = fillColor;
                ctx.save();
                ctx.rotate(-(enemy.ringAngle || 0) * 1.3);
                ctx.strokeStyle = isFlashing ? "#ffffff" : "#fb7185";
                ctx.lineWidth = 1.6;
                for (let s = 0; s < 3; s++) {
                    const startA = s * ((Math.PI * 2) / 3) + 0.25;
                    const endA = startA + (Math.PI * 2) / 3 - 0.5;
                    ctx.beginPath();
                    ctx.arc(0, 0, hw + 1, startA, endA);
                    ctx.stroke();
                }
                ctx.restore();

                ctx.beginPath();
                ctx.moveTo(-hw + 5, -hh);
                ctx.lineTo(hw - 5, -hh);
                ctx.lineTo(hw, 0);
                ctx.lineTo(hw - 7, hh - 4);
                ctx.lineTo(4, hh - 4);
                ctx.lineTo(0, hh);
                ctx.lineTo(-4, hh - 4);
                ctx.lineTo(-hw + 7, hh - 4);
                ctx.lineTo(-hw, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#fecdd3";
                ctx.fillRect(-10, hh - 6, 3, 5);
                ctx.fillRect(7, hh - 6, 3, 5);

                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(0, -1, 3.8 * pulse, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 0.35s Launch Telegraph Glow on Enemy Weapon Bays
        if (now < enemy.telegraphUntil) {
            const tPulse = 0.6 + 0.4 * Math.sin(now * 0.05);
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = "#ffffff";
            setGlow(enemy.color, 16);

            if (enemy.kind === "zigzag") {
                ctx.beginPath();
                ctx.arc(-hw + 4, 4, 4.5 * tPulse, 0, Math.PI * 2);
                ctx.arc(hw - 4, 4, 4.5 * tPulse, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(0, hh - 2, 5.5 * tPulse, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        ctx.restore();
    }

    // CINEMATIC BOSS WARNING BANNER
    function drawBossWarning(now, wave = 1, bossName = "DREADNOUGHT") {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.02);

        // Dim arena with red alert wash
        ctx.save();
        ctx.fillStyle = `rgba(30, 0, 12, ${0.28 + pulse * 0.2})`;
        ctx.fillRect(0, 0, W, H);

        // Animated hazard banner across center
        const bandY = Math.round(H * 0.40);
        const bandH = 72;
        ctx.fillStyle = `rgba(127, 29, 29, ${0.58 + pulse * 0.25})`;
        ctx.fillRect(0, bandY, W, bandH);

        // Top & bottom hazard bars
        ctx.strokeStyle = "#ff2e4c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, bandY);
        ctx.lineTo(W, bandY);
        ctx.moveTo(0, bandY + bandH);
        ctx.lineTo(W, bandY + bandH);
        ctx.stroke();

        // Hazard diagonal ticks
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, bandY, W, bandH);
        ctx.clip();
        ctx.strokeStyle = "rgba(255, 46, 76, 0.28)";
        ctx.lineWidth = 8;
        const shift = (now * 0.08) % 32;
        for (let x = -40; x < W + 40; x += 32) {
            ctx.beginPath();
            ctx.moveTo(x + shift, bandY + bandH);
            ctx.lineTo(x + 18 + shift, bandY);
            ctx.stroke();
        }
        ctx.restore();

        // Warning text
        ctx.textAlign = "center";
        ctx.fillStyle = pulse > 0.3 ? "#ffffff" : "#fecdd3";
        ctx.font = "900 17px 'Segoe UI', Arial, sans-serif";
        ctx.fillText(`⚠️ WARNING: WAVE ${wave} BOSS DETECTED ⚠️`, Math.round(W / 2), bandY + 30);

        ctx.font = "800 12px 'Segoe UI', Arial, sans-serif";
        ctx.fillStyle = "#fde047";
        ctx.fillText(bossName, Math.round(W / 2), bandY + 52);

        ctx.restore();
    }

    // BOSS RENDERING (CUSTOM SPRITE + ENRAGED AURA + VERTICAL LASER TELEGRAPH)
    function drawBoss(boss, now) {
        if (!boss) return;

        const isFlashing = now < boss.flashUntil;
        const strokeColor = isFlashing ? "#ffffff" : boss.color;
        const fillColor = isFlashing ? "rgba(255, 255, 255, 0.85)" : "rgba(255, 30, 86, 0.24)";
        const pulse = 0.82 + 0.18 * Math.sin(now * (boss.enraged ? 0.025 : 0.01));

        const cx = boss.x + boss.width / 2;
        const cy = boss.y + boss.height / 2;

        if (boss.enraged || boss.hp < boss.maxHp * 0.5) {
            spawnDamageSpark(cx + (Math.random() - 0.5) * boss.width * 0.7, cy + (Math.random() - 0.5) * 20, "#ff2e4c");
        }

        // Boss Wave 4+ Telegraphed Vertical Plasma Beam (drawn behind Boss nose)
        if (boss.laserState === "telegraph" || boss.laserState === "firing") {
            const originX = Math.round(cx);
            const originY = Math.round(boss.y + boss.height - 6);

            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";

            if (boss.laserState === "telegraph") {
                const blink = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.028));
                ctx.globalAlpha = blink;
                ctx.strokeStyle = "#ff2e4c";
                ctx.lineWidth = 2.5;
                ctx.setLineDash([10, 6]);
                ctx.beginPath();
                ctx.moveTo(originX, originY);
                ctx.lineTo(originX, H);
                ctx.stroke();

                // Aiming reticle flare at core
                ctx.fillStyle = "#ffae00";
                ctx.beginPath();
                ctx.arc(originX, originY, 7 + blink * 5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                const beamW = 38 + Math.sin(now * 0.07) * 5;
                ctx.fillStyle = "rgba(255, 30, 86, 0.32)";
                ctx.fillRect(originX - beamW / 2, originY, beamW, H - originY);

                ctx.fillStyle = "rgba(255, 30, 86, 0.72)";
                ctx.fillRect(originX - beamW * 0.28, originY, beamW * 0.56, H - originY);

                ctx.fillStyle = "#ffffff";
                ctx.fillRect(originX - 6, originY, 12, H - originY);
            }

            ctx.restore();
        }

        ctx.save();
        ctx.translate(cx, cy);

        const baseDim = Math.max(boss.drawW || boss.width || 128, boss.drawH || boss.height || 100);
        const tierBoost = boss.waveTier > 4 ? Math.min(28, (boss.waveTier - 4) * 5) : 0;
        const auraRadius = Math.round(baseDim * 0.72) + tierBoost;

        // Soft circular radial glow behind Boss sprite (intense pulsing crimson when Enraged)
        if (boss.enraged) {
            drawSoftAura(auraRadius + 22 + Math.sin(now * 0.022) * 12, "#ff1e56", 0.65);
        } else {
            drawSoftAura(auraRadius + Math.sin(now * 0.008) * 5, boss.color || "#ff1e56", boss.waveTier >= 5 ? 0.42 : 0.30);
        }

        // Counter-rotating outer energy ring
        const ringR = Math.round(Math.min(baseDim * 0.36, 62)) + (boss.enraged ? 8 : 0);
        ctx.save();
        ctx.rotate(boss.ringAngle || 0);
        ctx.strokeStyle = isFlashing ? "#ffffff" : (boss.enraged ? "#ff2e4c" : (boss.color || "#ff7b00"));
        ctx.lineWidth = boss.enraged ? 2.5 : 1.8;
        for (let s = 0; s < 6; s++) {
            const a = s * (Math.PI / 3);
            ctx.beginPath();
            ctx.arc(0, 0, ringR, a + 0.14, a + Math.PI / 3 - 0.14);
            ctx.stroke();
        }
        ctx.restore();

        // Custom escalating Boss sprite (boss_1..boss_4) with source-over & zero shadowBlur box
        const spriteKey = boss.spriteKey || "boss";
        const spriteRot = boss.spriteRotation !== undefined ? boss.spriteRotation : Math.PI;
        const drawW = boss.drawW || 148;
        const drawH = boss.drawH || 128;
        const drewCustom = drawSpriteCentered(spriteKey, drawW, drawH, spriteRot, isFlashing)
            || drawSpriteCentered("boss", drawW, drawH, Math.PI, isFlashing);

        if (!drewCustom) {
            ctx.strokeStyle = strokeColor;
            setGlow(strokeColor, 18);
            ctx.lineWidth = 2.5;
            ctx.fillStyle = fillColor;

            const hw = boss.width / 2;
            const hh = boss.height / 2;
            ctx.beginPath();
            ctx.moveTo(-hw + 22, -hh);
            ctx.lineTo(hw - 22, -hh);
            ctx.lineTo(hw, -4);
            ctx.lineTo(hw - 16, hh - 8);
            ctx.lineTo(18, hh - 8);
            ctx.lineTo(0, hh);
            ctx.lineTo(-18, hh - 8);
            ctx.lineTo(-hw + 16, hh - 8);
            ctx.lineTo(-hw, -4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = boss.enraged ? "#ff2e4c" : "#ffae00";
            ctx.beginPath();
            ctx.arc(0, -2, 10 * pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(0, -2, 4.5 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Boss wing missile launch telegraph flares
        if (now < boss.missileTelegraphUntil) {
            const tPulse = 0.7 + 0.3 * Math.sin(now * 0.05);
            const flareX = Math.round(boss.width * 0.34);
            const flareY = Math.round(boss.height * 0.24);
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = "#ffffff";
            setGlow("#ff2e4c", 14);
            ctx.beginPath();
            ctx.arc(-flareX, flareY, 7 * tPulse, 0, Math.PI * 2);
            ctx.arc(flareX, flareY, 7 * tPulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    function drawPowerUps(powerUps) {
        if (powerUps.length === 0) return;
        ctx.save();
        ctx.font = "bold 14px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        powerUps.forEach(p => {
            if (isMobile) {
                ctx.fillStyle = p.color + "26";
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius + 4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.strokeStyle = p.color;
            ctx.fillStyle = p.color + "33";
            setGlow(p.color, 14);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.fillText(p.type, p.x, p.y + 1);
        });

        ctx.restore();
    }

    function drawHyperBeam(player, now, beamChargeUntil, beamActiveUntil) {
        if (!player) return;
        const cx = player.x + player.width / 2;
        const noseY = player.y - 8;

        // 0.2s Charge-Up Flare
        if (now < beamChargeUntil) {
            const pct = 1 - (beamChargeUntil - now) / 200;
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";

            const r = 34 * (1 - pct * 0.65);
            ctx.strokeStyle = "#00ffff";
            setGlow("#00ffff", 20);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, noseY, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(cx, noseY, 5 + pct * 12, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
            return;
        }

        // 2.5s Massive Vertical Plasma Laser Beam
        if (now < beamActiveUntil) {
            const pulse = 0.85 + 0.15 * Math.sin(now * 0.06);
            const outerW = 48 * pulse;
            const midW = 28 * pulse;
            const coreW = 12 * pulse;

            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";

            // Outer magenta/cyan plasma sheath (layered solid rects — zero per-frame gradient allocs)
            ctx.fillStyle = "rgba(236, 72, 153, 0.36)";
            ctx.fillRect(cx - outerW / 2, 0, outerW, noseY);

            // Mid cyan bloom
            ctx.fillStyle = "rgba(34, 211, 238, 0.68)";
            setGlow("#00ffff", 22);
            ctx.fillRect(cx - midW / 2, 0, midW, noseY);

            // Blinding white-hot core
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(cx - coreW / 2, 0, coreW, noseY);

            // Muzzle plasma flare
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(cx, noseY, 22 * pulse, 0, Math.PI * 2);
            ctx.fill();

            // Rising energy pulses along the beam
            ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
            ctx.lineWidth = 2;
            for (let i = 0; i < 4; i++) {
                const ry = ((noseY - ((now * 1.1 + i * 160) % noseY)) + noseY) % noseY;
                ctx.beginPath();
                ctx.ellipse(cx, ry, outerW * 0.42, 6, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.restore();

            if (Math.random() < (isMobile ? 0.35 : 0.7)) {
                pushParticle({
                    x: cx + (Math.random() - 0.5) * 26,
                    y: noseY - 6,
                    vx: (Math.random() - 0.5) * 4,
                    vy: -6 - Math.random() * 6,
                    radius: 1.8,
                    color: Math.random() > 0.4 ? "#00ffff" : "#f472b6",
                    life: 0.7,
                    decay: 0.06,
                    isSpark: true
                });
            }
        }
    }

    function updateAndDrawEffects(frameStep = 1) {
        // Phase Dash Holographic Cyan Afterimages (keep max 2 on mobile)
        if (dashAfterimages.length > 0) {
            ctx.save();
            for (let i = dashAfterimages.length - 1; i >= 0; i--) {
                const ghost = dashAfterimages[i];
                ghost.life -= (isMobile ? 0.09 : 0.055) * frameStep;
                if (ghost.life <= 0) {
                    removeAtSwap(dashAfterimages, i);
                    continue;
                }

                ctx.save();
                ctx.globalAlpha = ghost.life * 0.65;
                ctx.translate(ghost.x, ghost.y);
                ctx.rotate((ghost.tilt || 0) * 0.32);
                ctx.scale(1 - Math.abs(ghost.tilt || 0) * 0.24, 1);

                const pSp = sprites.player;
                if (pSp && pSp.ready && pSp.ghostCanvas) {
                    const sc = Math.min(56 / pSp.width, 58 / pSp.height);
                    const dw = pSp.width * sc;
                    const dh = pSp.height * sc;
                    ctx.drawImage(pSp.ghostCanvas, -dw / 2, -dh / 2, dw, dh);
                } else {
                    ctx.strokeStyle = "#00ffff";
                    ctx.fillStyle = "rgba(0, 255, 255, 0.18)";
                    setGlow("#00ffff", 14);
                    ctx.lineWidth = 1.8;

                    ctx.beginPath();
                    ctx.moveTo(0, -22);
                    ctx.lineTo(6, -8);
                    ctx.lineTo(20, 10);
                    ctx.lineTo(17, 16);
                    ctx.lineTo(9, 13);
                    ctx.lineTo(5, 17);
                    ctx.lineTo(0, 13);
                    ctx.lineTo(-5, 17);
                    ctx.lineTo(-9, 13);
                    ctx.lineTo(-17, 16);
                    ctx.lineTo(-20, 10);
                    ctx.lineTo(-6, -8);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
                ctx.restore();
            }
            ctx.restore();
        }

        // Single batched additive pass for graze arcs, muzzle flashes, shockwaves, particles, and shards
        if (grazeArcs.length > 0 || muzzleFlashes.length > 0 || shockwaves.length > 0 || particles.length > 0 || shards.length > 0) {
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";

            for (let i = grazeArcs.length - 1; i >= 0; i--) {
                const arc = grazeArcs[i];
                arc.life -= 0.09 * frameStep;
                if (arc.life <= 0) {
                    removeAtSwap(grazeArcs, i);
                    continue;
                }
                ctx.globalAlpha = arc.life;
                ctx.strokeStyle = "#67e8f9";
                setGlow("#00ffff", 14);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(arc.x1, arc.y1);
                const midX = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 12;
                const midY = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 12;
                ctx.lineTo(midX, midY);
                ctx.lineTo(arc.x2, arc.y2);
                ctx.stroke();

                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 0.9;
                ctx.stroke();
            }

            for (let i = muzzleFlashes.length - 1; i >= 0; i--) {
                const mf = muzzleFlashes[i];
                mf.life -= 0.18 * frameStep;
                if (mf.life <= 0) {
                    removeAtSwap(muzzleFlashes, i);
                    continue;
                }
                ctx.globalAlpha = mf.life;
                ctx.fillStyle = "#ffffff";
                setGlow(mf.color, 16);
                ctx.beginPath();
                ctx.arc(mf.x, mf.y, mf.radius * mf.life, 0, Math.PI * 2);
                ctx.fill();
            }

            for (let i = shockwaves.length - 1; i >= 0; i--) {
                const sw = shockwaves[i];
                sw.radius += (sw.maxRadius - sw.radius) * 0.18 * frameStep + 1.1 * frameStep;
                sw.life -= 0.045 * frameStep;
                if (sw.life <= 0) {
                    removeAtSwap(shockwaves, i);
                    continue;
                }
                ctx.globalAlpha = sw.life;
                ctx.strokeStyle = sw.color;
                setGlow(sw.color, 16);
                ctx.lineWidth = Math.max(1, sw.lineWidth * sw.life);
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
                ctx.stroke();
            }

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.vx * frameStep;
                p.y += p.vy * frameStep;
                p.vx *= Math.pow(0.95, frameStep);
                p.vy *= Math.pow(0.95, frameStep);
                p.life -= p.decay * frameStep;
                if (p.life <= 0 || p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) {
                    removeAtSwap(particles, i);
                    continue;
                }

                ctx.globalAlpha = p.life;
                setGlow(p.color, 10);

                if (p.isSpark) {
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = p.radius;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            for (let i = shards.length - 1; i >= 0; i--) {
                const s = shards[i];
                s.x += s.vx * frameStep;
                s.y += s.vy * frameStep;
                s.vx *= Math.pow(0.96, frameStep);
                s.vy *= Math.pow(0.96, frameStep);
                s.rot += s.vRot * frameStep;
                s.life -= s.decay * frameStep;
                if (s.life <= 0 || s.x < -30 || s.x > W + 30 || s.y < -30 || s.y > H + 30) {
                    removeAtSwap(shards, i);
                    continue;
                }

                ctx.save();
                ctx.globalAlpha = s.life;
                ctx.translate(s.x, s.y);
                ctx.rotate(s.rot);
                ctx.strokeStyle = s.color;
                ctx.fillStyle = s.color + "44";
                setGlow(s.color, 10);
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -s.size);
                ctx.lineTo(s.size * 0.8, s.size * 0.7);
                ctx.lineTo(-s.size * 0.8, s.size * 0.4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }

            ctx.restore();
        }

        if (popups.length > 0) {
            ctx.save();
            ctx.font = "800 14px 'Segoe UI', Arial, sans-serif";
            ctx.textAlign = "center";
            for (let i = popups.length - 1; i >= 0; i--) {
                const p = popups[i];
                p.y += p.vy * frameStep;
                p.life -= 0.024 * frameStep;
                if (p.life <= 0 || p.y < -30 || p.y > H + 30) {
                    removeAtSwap(popups, i);
                    continue;
                }
                const px = Math.round(p.x);
                const py = Math.round(p.y);
                ctx.globalAlpha = p.life;
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = "rgba(2, 6, 23, 0.85)";
                ctx.strokeText(p.text, px, py);
                ctx.fillStyle = p.color;
                ctx.fillText(p.text, px, py);
            }
            ctx.restore();
        }
    }

    // BOSS TOP BAR, SPECIAL EVENT PILL & WAVE BANNERS (TOP HUD IS CRISP HTML/CSS)
    function drawBossBarAndBanners(now, state) {
        const {
            wave,
            specialEvent, specialEventUntil, specialEventBannerUntil,
            waveBannerUntil, boss, bossState
        } = state;

        ctx.save();

        // Sleek Full-Width Segmented Boss HP Bar at the Top
        if (boss && bossState !== "warning") {
            const pct = Math.max(0, boss.hp / Math.max(1, boss.maxHp));

            const barX = 16;
            const barY = 86;
            const barW = W - 32;
            const barH = 10;
            const segments = 20;
            const segGap = 2;
            const segW = Math.floor((barW - segGap * (segments - 1)) / segments);
            const filledSegs = Math.ceil(pct * segments);

            ctx.fillStyle = boss.enraged ? "#ff2e4c" : "#fda4af";
            ctx.font = "800 9px 'Segoe UI', Arial, sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`WAVE ${wave} BOSS // ${boss.name || "DREADNOUGHT"}`, barX, barY - 3);

            ctx.textAlign = "right";
            ctx.fillStyle = boss.enraged ? "#fde047" : "#e2e8f0";
            ctx.fillText(
                boss.enraged ? `⚡ ENRAGED (${Math.max(0, boss.hp)}/${boss.maxHp})` : `${Math.max(0, boss.hp)}/${boss.maxHp}`,
                barX + barW,
                barY - 3
            );

            for (let s = 0; s < segments; s++) {
                const sx = Math.round(barX + s * (segW + segGap));
                const isFilled = s < filledSegs;
                ctx.fillStyle = isFilled ? (boss.enraged ? "#ef4444" : "#ff2e4c") : "rgba(30, 41, 59, 0.78)";
                ctx.fillRect(sx, barY, segW, barH);
            }
        }

        // Special Event Countdown Pill
        if (specialEvent && now < specialEventUntil) {
            const remSec = ((specialEventUntil - now) / 1000).toFixed(1);
            const isGold = specialEvent === "convoy";
            const evColor = isGold ? "#ffd700" : "#38bdf8";
            const evLabel = isGold ? `★ GOLDEN CONVOY ${remSec}s` : `☄️ ASTEROID FIELD ${remSec}s`;

            const pillW = 184;
            const pillH = 20;
            const pillX = Math.round(W / 2 - pillW / 2);
            const pillY = 76;

            ctx.save();
            ctx.fillStyle = "rgba(8, 15, 36, 0.85)";
            ctx.strokeStyle = evColor;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(pillX, pillY, pillW, pillH, 10) : ctx.rect(pillX, pillY, pillW, pillH);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = evColor;
            ctx.font = "800 10px 'Segoe UI', Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(evLabel, Math.round(W / 2), pillY + 10);
            ctx.restore();
        }

        ctx.restore();

        // Special Event Intro Banner
        if (specialEvent && now < specialEventBannerUntil) {
            const isGold = specialEvent === "convoy";
            const evColor = isGold ? "#ffd700" : "#38bdf8";
            ctx.save();
            ctx.textAlign = "center";
            ctx.fillStyle = evColor;
            setGlow(evColor, 16);
            ctx.font = "900 28px 'Segoe UI', Arial, sans-serif";
            ctx.fillText(isGold ? "GOLDEN CONVOY!" : "ASTEROID FIELD!", Math.round(W / 2), Math.round(H / 2 - 20));
            ctx.shadowBlur = 0;
            ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
            ctx.fillStyle = "#f8fafc";
            ctx.fillText(
                isGold ? "BONUS DRONES — NO ENEMY FIRE!" : "SHATTER & DODGE SPINNING ROCKS!",
                Math.round(W / 2),
                Math.round(H / 2 + 6)
            );
            ctx.restore();
        }

        // Wave transition banner (without pausing gameplay)
        if (now < waveBannerUntil) {
            ctx.save();
            ctx.font = "900 38px 'Segoe UI', Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "#00ffff";
            setGlow("#00ffff", 18);
            ctx.fillText("WAVE " + wave, Math.round(W / 2), Math.round(H / 2 - 20));
            ctx.shadowBlur = 0;
            ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
            ctx.fillStyle = "#a5f3fc";
            ctx.fillText("HYPERSPACE ENGAGED", Math.round(W / 2), Math.round(H / 2 + 8));
            ctx.restore();
        }
    }

    function drawScreenOverlays(now, state) {
        drawBossBarAndBanners(now, state);

        // Bomb white flash
        if (flashAlpha > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
            flashAlpha = Math.max(0, flashAlpha - 0.06);
        }

        // Red holographic damage vignette (uses cached offscreen canvas)
        if (damageVignetteAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = damageVignetteAlpha;
            if (damageVigCanvas) {
                ctx.drawImage(damageVigCanvas, 0, 0);
            } else {
                ctx.fillStyle = "rgba(255, 16, 64, 0.45)";
                ctx.fillRect(0, 0, W, H);
            }
            ctx.restore();
            damageVignetteAlpha = Math.max(0, damageVignetteAlpha - 0.045);
        }

        // Brief RGB chromatic-aberration edge glitch
        if (now < glitchUntil) {
            ctx.save();
            if (!isMobile) ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < 6; i++) {
                const gy = Math.random() * H;
                const gh = 3 + Math.random() * 10;
                const gw = 18 + Math.random() * 44;
                const onLeft = Math.random() > 0.5;
                const gx = onLeft ? 0 : W - gw;

                ctx.fillStyle = "rgba(255, 0, 70, 0.45)";
                ctx.fillRect(gx - 4, gy, gw, gh);
                ctx.fillStyle = "rgba(0, 255, 255, 0.45)";
                ctx.fillRect(gx + 4, gy + 1, gw, gh);
            }
            ctx.restore();
        }

        // Subtle live FPS readout above bottom-left quick dock
        if (state && state.fps) {
            ctx.save();
            ctx.shadowBlur = 0;
            ctx.font = "700 10px monospace";
            ctx.textAlign = "left";
            ctx.textBaseline = "bottom";
            ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
            ctx.fillText("FPS: " + state.fps, 10, H - 46);
            ctx.restore();
        }
    }

    function getShakeOffset(now) {
        if (now < shakeTime) {
            return {
                dx: (Math.random() - 0.5) * 2 * shakeMagnitude,
                dy: (Math.random() - 0.5) * 2 * shakeMagnitude
            };
        }
        shakeMagnitude = 0;
        return { dx: 0, dy: 0 };
    }

    return {
        init,
        resetVFX,
        shiftTimers,
        triggerShake,
        triggerBombFlash,
        triggerCustomFlash,
        triggerDamageFX,
        spawnDashAfterimages,
        spawnGrazeArc,
        spawnMuzzleFlash,
        spawnShockwave,
        spawnExplosion,
        spawnPopup,
        updateAndDrawBackground,
        drawAttractMode,
        drawPlayer,
        drawHyperBeam,
        drawBullets,
        drawEnemyBullets,
        drawEnemy,
        drawBossWarning,
        drawBoss,
        drawPowerUps,
        updateAndDrawEffects,
        drawScreenOverlays,
        getShakeOffset
    };
})();
