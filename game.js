(function () {
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d");

    // Overlays & UI Elements
    const titleScreen = document.getElementById("titleScreen");
    const titleBestScore = document.getElementById("titleBestScore");
    const titleRupees = document.getElementById("titleRupees");
    const titleLeaderboard = document.getElementById("titleLeaderboard");
    const diffBtns = document.querySelectorAll(".diff-btn");
    const diffDesc = document.getElementById("diffDesc");
    const pauseScreen = document.getElementById("pauseScreen");
    const upgradesScreen = document.getElementById("upgradesScreen");
    const shopRupees = document.getElementById("shopRupees");
    const upgradesList = document.getElementById("upgradesList");
    const closeUpgradesBtn = document.getElementById("closeUpgradesBtn");
    const gameOverScreen = document.getElementById("gameOverScreen");
    const newRecordBadge = document.getElementById("newRecordBadge");
    const callsignEntry = document.getElementById("callsignEntry");
    const callsignInput = document.getElementById("callsignInput");
    const saveCallsignBtn = document.getElementById("saveCallsignBtn");
    const debriefLeaderboard = document.getElementById("debriefLeaderboard");
    const shareScoreBtn = document.getElementById("shareScoreBtn");
    const copyToast = document.getElementById("copyToast");
    const achievementToasts = document.getElementById("achievementToasts");
    const crtOverlay = document.getElementById("crtOverlay");
    const hudBar = document.getElementById("hudBar");
    const hudWave = document.getElementById("hudWave");
    const hudHullSegments = document.getElementById("hudHullSegments");
    const hudWaveFill = document.getElementById("hudWaveFill");
    const hudDashFill = document.getElementById("hudDashFill");
    const hudDashText = document.getElementById("hudDashText");
    const hudScore = document.getElementById("hudScore");
    const hudMeta = document.getElementById("hudMeta");
    const hudRupees = document.getElementById("hudRupees");
    const hudPowerups = document.getElementById("hudPowerups");
    const hudComboArc = document.getElementById("hudComboArc");
    const hudComboText = document.getElementById("hudComboText");
    const hudOdFill = document.getElementById("hudOdFill");
    const hudOdText = document.getElementById("hudOdText");

    const statFinalScore = document.getElementById("statFinalScore");
    const statHighScore = document.getElementById("statHighScore");
    const statAccuracy = document.getElementById("statAccuracy");
    const statDestroyed = document.getElementById("statDestroyed");
    const statMaxCombo = document.getElementById("statMaxCombo");
    const statWave = document.getElementById("statWave");

    const startBtn = document.getElementById("startBtn");
    const upgradesFromTitleBtn = document.getElementById("upgradesFromTitleBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const resumeBtn = document.getElementById("resumeBtn");
    const upgradesFromPauseBtn = document.getElementById("upgradesFromPauseBtn");
    const restartFromPauseBtn = document.getElementById("restartFromPauseBtn");
    const homeFromPauseBtn = document.getElementById("homeFromPauseBtn");
    const playAgainBtn = document.getElementById("playAgainBtn");
    const autoFireBtn = document.getElementById("autoFireBtn");
    const musicBtn = document.getElementById("musicBtn");
    const sfxBtn = document.getElementById("sfxBtn");
    const crtBtn = document.getElementById("crtBtn");
    const dashBtn = document.getElementById("dashBtn");
    const beamBtn = document.getElementById("beamBtn");
    const mobileFireBtn = document.getElementById("mobileFireBtn");

    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
    document.body.classList.toggle("is-mobile", isMobile);
    const W = 450;
    const H = 680;
    const PLAYER_MIN_Y = Math.round(H * 0.40); // Lower 60% evasive combat zone
    const PLAYER_MAX_Y = H - 54;

    function applyCanvasDPR() {
        const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(W * dpr);
        const targetH = Math.round(H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
    }

    const HIGH_SCORE_KEY = "spaceShooterHighScore";
    const LEADERBOARD_KEY = "spaceShooterLeaderboard";
    const CALLSIGN_KEY = "spaceShooterCallsign";
    const RUPEES_KEY = "spaceShooterRupees";
    const UPGRADES_KEY = "spaceShooterUpgrades";
    const SHIP_NAME = "Vanguard Stealth Mk-I";

    const UPGRADE_DEFS = [
        { id: "hull", name: "Hull Plating", maxLevel: 3, baseCost: 320, desc: "+1 Max Heart / Starting Armor per level" },
        { id: "blasters", name: "Twin / Rapid Blasters", maxLevel: 4, baseCost: 180, desc: "+Fire Rate & Damage (Twin Bolts at Lv3+)" },
        { id: "thrusters", name: "Thruster & Dash Tuning", maxLevel: 4, baseCost: 160, desc: "+8% Move Speed & -12% Dash Cooldown" },
        { id: "overdrive", name: "Overdrive Capacitor", maxLevel: 4, baseCost: 300, desc: "+15% Charge Gain & +0.4s Beam Duration" },
        { id: "magnet", name: "Magnet & Rupee Extractor", maxLevel: 4, baseCost: 150, desc: "+35px Pickup Pull & +15% Bonus Rupees" }
    ];

    const INVINCIBILITY_MS = 1500;
    const POWERUP_DURATION_MS = 7000;
    const COMBO_WINDOW_MS = 2000;
    const DASH_COOLDOWN_MS = 3000;
    const DASH_DISTANCE = 115;
    const DASH_INVINCIBLE_MS = 300;
    const DOUBLE_TAP_MS = 260;
    const BEAM_CHARGE_MS = 200;
    const BEAM_DURATION_MS = 2500;
    const SPECIAL_EVENT_MS = 12000;
    const TELEGRAPH_MS = 350;
    const GRAZE_RADIUS = 30;

    const DIFFICULTIES = {
        chill: {
            label: "CHILL",
            maxLives: 4,
            enemySpeedMult: 0.85,
            spawnMult: 1.15,
            bulletSpeedMult: 0.72,
            shooterCdMult: 1.25,
            scoreMult: 1,
            desc: "Slower enemy missiles • 4 Hull • 1x Score"
        },
        arcade: {
            label: "ARCADE",
            maxLives: 3,
            enemySpeedMult: 1.0,
            spawnMult: 1.0,
            bulletSpeedMult: 1.0,
            shooterCdMult: 1.0,
            scoreMult: 1,
            desc: "Balanced dogfight curve • 3 Hull • 1x Score"
        },
        nightmare: {
            label: "NIGHTMARE",
            maxLives: 3,
            enemySpeedMult: 1.22,
            spawnMult: 0.84,
            bulletSpeedMult: 1.18,
            shooterCdMult: 0.76,
            scoreMult: 2,
            desc: "Aggressive salvos • Fast ramp • 2x Score"
        }
    };

    const Audio = window.SpaceAudio;
    const Gfx = window.SpaceGraphics;

    function handleResize() {
        document.body.classList.toggle("is-mobile", /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768);
        applyCanvasDPR();
        if (mode === "paused" && player) {
            Gfx.updateAndDrawBackground(0, false);
            Gfx.drawHyperBeam(player, pausedAt, beamChargeUntil, beamActiveUntil);
            Gfx.drawPlayer(player, pausedAt, invincibleUntil, shieldUntil);
            Gfx.drawBullets(bullets);
            enemies.forEach(e => Gfx.drawEnemy(e, pausedAt));
            Gfx.drawBoss(boss, pausedAt);
            Gfx.drawEnemyBullets(enemyBullets, pausedAt);
            Gfx.drawPowerUps(powerUps);
            Gfx.updateAndDrawEffects(0);
        }
    }

    applyCanvasDPR();
    Gfx.init(ctx, W, H);
    window.addEventListener("resize", handleResize);

    let selectedDifficulty = "arcade";
    let diff = DIFFICULTIES[selectedDifficulty];

    let mode = "title"; // "title" | "playing" | "paused" | "gameover"
    let player = null;
    let bullets = [];
    let enemies = [];
    let enemyBullets = [];
    let powerUps = [];
    let boss = null;
    let bossState = "none"; // "none" | "warning" | "entering" | "active"
    let bossWarningUntil = 0;
    let pendingBossName = "VANGUARD INTERCEPTOR";
    let breatherUntil = 0;

    let specialEvent = null; // null | "asteroid" | "convoy"
    let specialEventUntil = 0;
    let specialEventBannerUntil = 0;
    let specialEventCount = 0;

    let score = 0;
    let displayScore = 0;
    let highScore = loadHighScore();
    let rupees = loadRupees();
    let upgrades = loadUpgrades();
    let upgradesReturnTo = "title";
    let leaderboard = loadLeaderboard();
    let activeRunEntryId = null;
    let savedCallsign = loadCallsign();
    let previousHighScore = highScore;
    let lives = 3;
    let maxLives = 3;
    let invincibleUntil = 0;
    let autoFire = true;
    let crtEnabled = !isMobile;

    let combo = 1;
    let highestCombo = 1;
    let lastKillTime = 0;
    let wave = 1;
    let waveKills = 0;
    let waveQuota = 12;
    let waveDamaged = false;
    let waveBannerUntil = 0;

    let shotsFired = 0;
    let shotsHit = 0;
    let enemiesDestroyed = 0;
    let achievementsEarned = new Set();

    let tripleUntil = 0;
    let rapidUntil = 0;
    let shieldUntil = 0;

    let dashCooldownUntil = 0;
    let lastTapDir = 0;
    let lastTapTime = 0;
    let overdrive = 0;
    let beamChargeUntil = 0;
    let beamActiveUntil = 0;
    let beamSoundPlaying = false;
    let beamKills = 0;
    let lastBeamDamageTick = 0;

    let pausedAt = 0;

    let keys = {};
    let lastShot = 0;
    let lastEnemy = 0;
    let lastFrameAt = performance.now();
    let fpsValue = 60;
    let fpsFrames = 0;
    let fpsLastSample = performance.now();
    let animationId = null;
    let dragging = false;
    let copyToastTimer = null;

    titleBestScore.innerText = highScore.toLocaleString();
    syncRupeesDisplays();
    callsignInput.value = savedCallsign;
    crtOverlay.classList.toggle("disabled", !crtEnabled);
    crtBtn.innerText = crtEnabled ? "CRT" : "CRT OFF";
    crtBtn.classList.toggle("active", crtEnabled);
    renderLeaderboard(titleLeaderboard, null);

    function getWaveQuota(w) {
        return 12 + (w - 1) * 5;
    }

    function setDifficulty(key) {
        if (!DIFFICULTIES[key]) return;
        selectedDifficulty = key;
        diff = DIFFICULTIES[key];
        diffDesc.innerText = diff.desc;
        diffBtns.forEach(btn => {
            btn.classList.toggle("active", btn.dataset.diff === key);
        });
    }

    // STORAGE & LEADERBOARD
    function loadHighScore() {
        try {
            return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
        } catch (e) {
            return 0;
        }
    }

    function saveHighScore(value) {
        try {
            localStorage.setItem(HIGH_SCORE_KEY, String(value));
        } catch (e) {}
    }

    function loadLeaderboard() {
        try {
            const raw = localStorage.getItem(LEADERBOARD_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
        } catch (e) {
            return [];
        }
    }

    function saveLeaderboard(entries) {
        try {
            localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 5)));
        } catch (e) {}
    }

    function loadCallsign() {
        try {
            const val = (localStorage.getItem(CALLSIGN_KEY) || "ACE").toUpperCase().replace(/[^A-Z0-9]/g, "");
            return (val || "ACE").slice(0, 3);
        } catch (e) {
            return "ACE";
        }
    }

    function saveCallsignPref(val) {
        try {
            localStorage.setItem(CALLSIGN_KEY, val);
        } catch (e) {}
    }

    function loadRupees() {
        try {
            return Math.max(0, Number(localStorage.getItem(RUPEES_KEY)) || 0);
        } catch (e) {
            return 0;
        }
    }

    function saveRupees(val) {
        try {
            localStorage.setItem(RUPEES_KEY, String(val));
        } catch (e) {}
    }

    function loadUpgrades() {
        const defaults = { hull: 0, blasters: 0, thrusters: 0, overdrive: 0, magnet: 0 };
        try {
            const raw = localStorage.getItem(UPGRADES_KEY);
            if (!raw) return defaults;
            const parsed = JSON.parse(raw);
            UPGRADE_DEFS.forEach(def => {
                const lv = Number(parsed[def.id]) || 0;
                defaults[def.id] = Math.max(0, Math.min(def.maxLevel, lv));
            });
            return defaults;
        } catch (e) {
            return defaults;
        }
    }

    function saveUpgrades() {
        try {
            localStorage.setItem(UPGRADES_KEY, JSON.stringify(upgrades));
        } catch (e) {}
    }

    function syncRupeesDisplays() {
        const formatted = "₹" + rupees.toLocaleString();
        titleRupees.innerText = formatted;
        shopRupees.innerText = formatted;
    }

    function getUpgradeCost(def, level) {
        return Math.round(def.baseCost * Math.pow(1.85, level));
    }

    function getDashCooldownMs() {
        return Math.round(DASH_COOLDOWN_MS * Math.pow(0.88, upgrades.thrusters));
    }

    function getBeamDurationMs() {
        return BEAM_DURATION_MS + upgrades.overdrive * 400;
    }

    function awardRupees(baseAmount, x, y) {
        const bonusMult = 1 + upgrades.magnet * 0.15;
        const earned = Math.max(1, Math.round(baseAmount * bonusMult));
        rupees += earned;
        saveRupees(rupees);
        syncRupeesDisplays();
        if (x !== undefined && y !== undefined) {
            Gfx.spawnPopup(x, y + 16, `+₹${earned}`, "#34d399");
        }
        return earned;
    }

    function renderUpgradesShop() {
        syncRupeesDisplays();
        upgradesList.innerHTML = "";

        UPGRADE_DEFS.forEach(def => {
            const lv = upgrades[def.id] || 0;
            const isMaxed = lv >= def.maxLevel;
            const cost = getUpgradeCost(def, lv);
            const canAfford = rupees >= cost;

            const item = document.createElement("div");
            item.className = "upgrade-item";

            const info = document.createElement("div");
            info.className = "upgrade-info";

            const nameEl = document.createElement("div");
            nameEl.className = "upgrade-name";
            nameEl.innerText = `${def.name} (Lv ${lv}/${def.maxLevel})`;

            const descEl = document.createElement("div");
            descEl.className = "upgrade-desc";
            descEl.innerText = def.desc;

            const pips = document.createElement("div");
            pips.className = "upgrade-pips";
            for (let i = 0; i < def.maxLevel; i++) {
                const pip = document.createElement("span");
                pip.className = "upgrade-pip" + (i < lv ? " filled" : "");
                pips.appendChild(pip);
            }

            info.appendChild(nameEl);
            info.appendChild(descEl);
            info.appendChild(pips);

            const buyBtn = document.createElement("button");
            buyBtn.type = "button";
            buyBtn.className = "buy-upgrade-btn" + (isMaxed ? " maxed" : "");
            buyBtn.innerText = isMaxed ? "MAXED" : `BUY ₹${cost}`;
            buyBtn.disabled = isMaxed || !canAfford;
            buyBtn.addEventListener("click", () => buyUpgrade(def.id));

            item.appendChild(info);
            item.appendChild(buyBtn);
            upgradesList.appendChild(item);
        });
    }

    function buyUpgrade(id) {
        const def = UPGRADE_DEFS.find(d => d.id === id);
        if (!def) return;
        const lv = upgrades[id] || 0;
        if (lv >= def.maxLevel) return;

        const cost = getUpgradeCost(def, lv);
        if (rupees < cost) return;

        Audio.init();
        rupees -= cost;
        upgrades[id] = lv + 1;
        saveRupees(rupees);
        saveUpgrades();
        Audio.playPowerUp();

        // Apply mid-run upgrades cleanly if opened from Pause
        if (mode === "paused" && player) {
            if (id === "hull") {
                maxLives = diff.maxLives + upgrades.hull;
                lives = Math.min(maxLives, lives + 1);
            } else if (id === "thrusters") {
                player.speed = 5.2 * (1 + upgrades.thrusters * 0.08);
            }
            updateHudDOM(pausedAt);
        }

        renderUpgradesShop();
    }

    function openUpgradesShop(from) {
        upgradesReturnTo = from;
        if (from === "title") {
            titleScreen.classList.add("hidden");
        } else if (from === "pause") {
            pauseScreen.classList.add("hidden");
        }
        renderUpgradesShop();
        upgradesScreen.classList.remove("hidden");
    }

    function closeUpgradesShop() {
        upgradesScreen.classList.add("hidden");
        if (upgradesReturnTo === "pause" && mode === "paused") {
            pauseScreen.classList.remove("hidden");
        } else {
            titleScreen.classList.remove("hidden");
        }
    }

    function qualifiesForTop5(runScore) {
        if (runScore <= 0) return false;
        if (leaderboard.length < 5) return true;
        return runScore > leaderboard[leaderboard.length - 1].score;
    }

    function insertLeaderboardEntry(callsign) {
        const entry = {
            id: Date.now() + Math.random(),
            callsign: (callsign || "ACE").toUpperCase().slice(0, 3).padEnd(3, "_"),
            score,
            wave,
            diff: diff.label
        };
        leaderboard.push(entry);
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard = leaderboard.slice(0, 5);
        saveLeaderboard(leaderboard);
        return entry.id;
    }

    function updateActiveCallsign(newCallsign) {
        const clean = (newCallsign || "ACE").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "ACE";
        callsignInput.value = clean;
        savedCallsign = clean;
        saveCallsignPref(clean);

        if (activeRunEntryId !== null) {
            const item = leaderboard.find(e => e.id === activeRunEntryId);
            if (item) {
                item.callsign = clean;
                saveLeaderboard(leaderboard);
                renderLeaderboard(debriefLeaderboard, activeRunEntryId);
                renderLeaderboard(titleLeaderboard, null);
            }
        }
    }

    function renderLeaderboard(listEl, highlightId) {
        listEl.innerHTML = "";
        if (!leaderboard.length) {
            const empty = document.createElement("li");
            empty.className = "leaderboard-empty";
            empty.innerText = "NO PILOT RECORDS YET";
            listEl.appendChild(empty);
            return;
        }

        leaderboard.forEach((entry, idx) => {
            const li = document.createElement("li");
            li.className = "leaderboard-row" + (entry.id === highlightId ? " highlight" : "");

            const left = document.createElement("div");
            left.className = "lb-left";

            const rank = document.createElement("span");
            rank.className = "lb-rank";
            rank.innerText = "#" + (idx + 1);

            const cs = document.createElement("span");
            cs.className = "lb-callsign";
            cs.innerText = entry.callsign;

            const meta = document.createElement("span");
            meta.className = "lb-meta";
            meta.innerText = `W${entry.wave} • ${entry.diff}`;

            left.appendChild(rank);
            left.appendChild(cs);
            left.appendChild(meta);

            const sc = document.createElement("span");
            sc.className = "lb-score";
            sc.innerText = Number(entry.score).toLocaleString();

            li.appendChild(left);
            li.appendChild(sc);
            listEl.appendChild(li);
        });
    }

    // LIVE MICRO-ACHIEVEMENTS
    function unlockAchievement(id, title, icon = "🏆") {
        if (achievementsEarned.has(id)) return;
        achievementsEarned.add(id);
        Audio.playAchievement();

        const toast = document.createElement("div");
        toast.className = "achievement-toast";
        toast.innerHTML = `
            <span class="ach-icon">${icon}</span>
            <div class="ach-text">
                <div class="ach-tag">ACHIEVEMENT UNLOCKED</div>
                <div class="ach-name">${title}</div>
            </div>
        `;
        achievementToasts.appendChild(toast);

        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 3100);
    }

    function clearAchievementToasts() {
        achievementToasts.innerHTML = "";
    }

    // SHARE SCORE
    function showCopyToast(text) {
        copyToast.innerText = text;
        copyToast.classList.remove("hidden");
        clearTimeout(copyToastTimer);
        copyToastTimer = setTimeout(() => {
            copyToast.classList.add("hidden");
        }, 1800);
    }

    function shareMissionScore() {
        const accuracy = shotsFired > 0
            ? Math.min(100, Math.round((shotsHit / shotsFired) * 100))
            : 0;
        const summary = [
            "🚀 NEON VANGUARD // MISSION REPORT",
            `🏆 Score: ${score.toLocaleString()} (${diff.label})`,
            `🌊 Wave Reached: ${wave}`,
            `🛸 Ship: ${SHIP_NAME}`,
            `⚡ Max Combo: x${highestCombo}`,
            `🎯 Accuracy: ${accuracy}%`
        ].join("\n");

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(summary)
                .then(() => showCopyToast("COPIED!"))
                .catch(() => fallbackCopy(summary));
        } else {
            fallbackCopy(summary);
        }
    }

    function fallbackCopy(text) {
        try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            showCopyToast("COPIED!");
        } catch (e) {
            showCopyToast("COPY FAILED");
        }
    }

    function addOverdrive(amount) {
        const now = Date.now();
        if (now < beamChargeUntil || now < beamActiveUntil) return;
        const gainMult = 1 + upgrades.overdrive * 0.15;
        overdrive = Math.min(100, overdrive + amount * gainMult);
        syncCombatButtons(now);
    }

    function updateScore(basePoints) {
        const pts = Math.round(basePoints * diff.scoreMult);
        score += pts;

        if (score > highScore) {
            highScore = score;
            saveHighScore(highScore);
        }
        return pts;
    }

    function startSpecialEvent(now) {
        specialEvent = specialEventCount % 2 === 0 ? "asteroid" : "convoy";
        specialEventCount += 1;
        specialEventUntil = now + SPECIAL_EVENT_MS;
        specialEventBannerUntil = now + 1800;
        lastEnemy = now + 700;
    }

    function advanceWaveIfReady(now) {
        if (bossState !== "none" || breatherUntil > 0 || specialEvent !== null) return;
        if (waveKills < waveQuota) return;

        if (!waveDamaged) {
            unlockAchievement("untouchable", "UNTOUCHABLE", "🛡️");
        }

        waveKills = waveQuota;
        enemies.forEach(e => {
            e.aiState = "retreat";
            e.salvosFired = e.maxSalvos || 2;
            e.pendingFire = false;
        });

        startBossWarning();
    }

    // PLAYER (FULL 2D MOVEMENT & TIGHT COCKPIT CORE HITBOX)
    function createPlayer() {
        return {
            x: W / 2 - 20,
            y: H - 78,
            width: 40,
            height: 44,
            speed: 5.2 * (1 + upgrades.thrusters * 0.08),
            tilt: 0,
            dragTilt: 0,
            lastDir: 1
        };
    }

    function getPlayerCoreHitbox() {
        // Tight lethal hitbox centered on the glowing cockpit core diamond
        return {
            x: player.x + player.width / 2 - 5,
            y: player.y + player.height / 2 - 8,
            width: 10,
            height: 10
        };
    }

    function getPlayerCoreCenter() {
        return {
            cx: player.x + player.width / 2,
            cy: player.y + player.height / 2 - 3
        };
    }

    function movePlayer(frameStep) {
        let dx = 0;
        let dy = 0;
        if (keys["ArrowLeft"] || keys["a"] || keys["A"] || keys["left"]) dx -= 1;
        if (keys["ArrowRight"] || keys["d"] || keys["D"] || keys["right"]) dx += 1;
        if (keys["ArrowUp"] || keys["w"] || keys["W"]) dy -= 1;
        if (keys["ArrowDown"] || keys["s"] || keys["S"]) dy += 1;

        if (dx !== 0 && dy !== 0) {
            dx *= 0.7071;
            dy *= 0.7071;
        }

        if (dx !== 0) player.lastDir = dx > 0 ? 1 : -1;

        player.x += dx * player.speed * frameStep;
        player.y += dy * player.speed * frameStep;

        player.x = Math.max(0, Math.min(W - player.width, player.x));
        player.y = Math.max(PLAYER_MIN_Y, Math.min(PLAYER_MAX_Y, player.y));

        const targetTilt = dx !== 0 ? Math.sign(dx) : player.dragTilt;
        player.tilt += (targetTilt - player.tilt) * Math.min(1, 0.24 * frameStep);
        player.dragTilt *= Math.pow(0.75, frameStep);

        if (autoFire || keys["Space"] || keys["fire"]) {
            shoot();
        }
    }

    // PHASE DASH
    function triggerPhaseDash(forcedDir = 0) {
        if (mode !== "playing" || !player) return;
        const now = Date.now();
        if (now < dashCooldownUntil) return;

        let dir = forcedDir;
        if (dir === 0) {
            if (keys["ArrowLeft"] || keys["a"] || keys["A"] || keys["left"]) dir = -1;
            else if (keys["ArrowRight"] || keys["d"] || keys["D"] || keys["right"]) dir = 1;
            else dir = player.lastDir || 1;
        }

        player.lastDir = dir;
        const oldCx = player.x + player.width / 2;
        const cy = player.y + player.height / 2;

        const targetX = Math.max(0, Math.min(W - player.width, player.x + dir * DASH_DISTANCE));
        const newCx = targetX + player.width / 2;

        player.x = targetX;
        player.tilt = dir * 0.9;
        invincibleUntil = Math.max(invincibleUntil, now + DASH_INVINCIBLE_MS);
        dashCooldownUntil = now + getDashCooldownMs();

        Gfx.spawnDashAfterimages(oldCx, newCx, cy, player.tilt);
        Gfx.spawnExplosion(newCx, cy, ["#00ffff", "#ffffff"], 8, { shards: 0, shockRadius: 34 });
        Audio.playDash();
        syncCombatButtons(now);
    }

    // OVERDRIVE HYPER-BEAM
    function triggerOverdriveBeam() {
        if (mode !== "playing" || !player) return;
        const now = Date.now();
        if (overdrive < 100 || now < beamChargeUntil || now < beamActiveUntil) return;

        overdrive = 0;
        beamKills = 0;
        beamChargeUntil = now + BEAM_CHARGE_MS;
        beamActiveUntil = 0;
        beamSoundPlaying = false;
        Audio.playBeamCharge();
        syncCombatButtons(now);
    }

    function updateHyperBeam(now) {
        if (beamChargeUntil > 0 && now >= beamChargeUntil) {
            beamChargeUntil = 0;
            beamActiveUntil = now + getBeamDurationMs();
            lastBeamDamageTick = 0;
            Gfx.triggerCustomFlash(0.65);
            Gfx.triggerShake(10, 220);
            if (!beamSoundPlaying) {
                Audio.startBeam();
                beamSoundPlaying = true;
            }
        }

        if (now < beamActiveUntil) {
            Gfx.triggerShake(4.2, 60);

            const beamBox = {
                x: player.x + player.width / 2 - 22,
                y: 0,
                width: 44,
                height: player.y
            };

            for (let i = enemyBullets.length - 1; i >= 0; i--) {
                const eb = enemyBullets[i];
                if (collision(beamBox, eb)) {
                    Gfx.spawnExplosion(eb.x + eb.width / 2, eb.y + eb.height / 2, ["#00ffff", "#ff2e4c", "#ffffff"], 5, {
                        shards: 0,
                        shockRadius: 16
                    });
                    enemyBullets.splice(i, 1);
                }
            }

            if (now - lastBeamDamageTick >= 85) {
                lastBeamDamageTick = now;

                for (let i = enemies.length - 1; i >= 0; i--) {
                    const enemy = enemies[i];
                    if (!collision(beamBox, enemy)) continue;

                    enemy.hp -= 1;
                    if (enemy.hp > 0) {
                        enemy.flashUntil = now + 70;
                        Gfx.spawnExplosion(
                            enemy.x + enemy.width / 2,
                            enemy.y + enemy.height / 2,
                            ["#00ffff", "#ffffff", enemy.color],
                            5,
                            { shards: 1, shockRadius: 20 }
                        );
                    } else {
                        beamKills += 1;
                        if (beamKills >= 3) {
                            unlockAchievement("beam_triple", "HYPER-BEAM TRIPLE KILL", "⚡");
                        }
                        destroyEnemy(i, now, false);
                    }
                }

                if (boss && bossState !== "warning" && collision(beamBox, boss)) {
                    boss.hp -= 1;
                    boss.flashUntil = now + 75;
                    Gfx.spawnExplosion(
                        boss.x + boss.width / 2 + (Math.random() - 0.5) * 20,
                        boss.y + boss.height / 2,
                        ["#00ffff", "#ff2e4c", "#ffffff"],
                        7,
                        { shards: 2, shockRadius: 28 }
                    );
                    checkBossEnrage(now);
                    if (boss.hp <= 0) {
                        defeatBoss(now);
                    }
                }
            }
        } else if (beamSoundPlaying) {
            Audio.stopBeam();
            beamSoundPlaying = false;
        }
    }

    function shoot() {
        const now = Date.now();
        if (now < beamChargeUntil || now < beamActiveUntil) return;
        const blasterRateMult = Math.pow(0.90, upgrades.blasters);
        const baseCd = now < rapidUntil ? 125 : 250;
        const cooldown = baseCd * blasterRateMult;

        if (now - lastShot < cooldown) return;
        lastShot = now;

        const dmg = 1 + (upgrades.blasters >= 2 ? 1 : 0) + (upgrades.blasters >= 4 ? 1 : 0);
        const spawnX = player.x + player.width / 2 - 2.5;
        const spawnY = player.y - 6;

        Gfx.spawnMuzzleFlash(player.x + player.width / 2, spawnY, "#00ffff");

        if (now < tripleUntil) {
            bullets.push(
                { x: spawnX, y: spawnY, width: 5, height: 15, vx: 0, vy: -8.8, damage: dmg },
                { x: spawnX - 7, y: spawnY + 4, width: 5, height: 15, vx: -1.8, vy: -8.5, damage: dmg },
                { x: spawnX + 7, y: spawnY + 4, width: 5, height: 15, vx: 1.8, vy: -8.5, damage: dmg }
            );
            shotsFired += 3;
        } else if (upgrades.blasters >= 3) {
            bullets.push(
                { x: spawnX - 6, y: spawnY + 1, width: 5, height: 15, vx: 0, vy: -8.8, damage: dmg },
                { x: spawnX + 6, y: spawnY + 1, width: 5, height: 15, vx: 0, vy: -8.8, damage: dmg }
            );
            shotsFired += 2;
        } else {
            bullets.push({
                x: spawnX,
                y: spawnY,
                width: 5,
                height: 15,
                vx: 0,
                vy: -8.8,
                damage: dmg
            });
            shotsFired += 1;
        }

        Audio.playLaser();
    }

    function updateBullets(frameStep) {
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.x += b.vx * frameStep;
            b.y += b.vy * frameStep;
            if (b.y < -20 || b.x < -20 || b.x > W + 20) {
                bullets.splice(i, 1);
            }
        }
    }

    // SPECIAL EVENT ENTITIES: ASTEROIDS & GOLDEN CONVOY
    function buildAsteroid(sizeTier, x, y, vx, vy) {
        const radius = sizeTier === 2 ? 21 : 12;
        const numVerts = sizeTier === 2 ? 8 : 6;
        const vertices = [];
        for (let i = 0; i < numVerts; i++) {
            const angle = (i / numVerts) * Math.PI * 2;
            const r = radius * (0.76 + Math.random() * 0.34);
            vertices.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
        }

        return {
            x,
            baseX: x,
            y,
            width: radius * 2,
            height: radius * 2,
            kind: "asteroid",
            sizeTier,
            vertices,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.08,
            vx,
            speed: vy,
            color: sizeTier === 2 ? "#38bdf8" : "#c084fc",
            hp: sizeTier === 2 ? 2 : 1,
            maxHp: sizeTier === 2 ? 2 : 1,
            points: sizeTier === 2 ? 20 : 15,
            rupees: 5,
            od: 8,
            isElite: false,
            aiState: "fly",
            phase: 0,
            ringAngle: 0,
            flashUntil: 0,
            telegraphUntil: 0,
            pendingFire: false,
            lastShot: 0
        };
    }

    function spawnSpecialEventEntity() {
        if (specialEvent === "asteroid") {
            const x = 20 + Math.random() * (W - 80);
            const vx = (Math.random() - 0.5) * 1.2;
            const vy = (2.1 + Math.random() * 1.1) * diff.enemySpeedMult;
            enemies.push(buildAsteroid(2, x, -46, vx, vy));
        } else if (specialEvent === "convoy") {
            const x = 24 + Math.random() * (W - 80);
            enemies.push({
                x,
                baseX: x,
                y: -34,
                width: 32,
                height: 30,
                kind: "golden",
                color: "#ffd700",
                hp: 1,
                maxHp: 1,
                points: 50,
                rupees: 25,
                od: 16,
                isElite: false,
                aiState: "fly",
                vx: (Math.random() - 0.5) * 1.4,
                speed: 3.7 + Math.random() * 0.9,
                phase: Math.random() * Math.PI * 2,
                ringAngle: 0,
                flashUntil: 0,
                telegraphUntil: 0,
                pendingFire: false,
                lastShot: 0
            });
        }
    }

    // STAGED ENEMY UNLOCKS, DOGFIGHT AI & WAVE CURVE
    const ENEMY_CATALOG = {
        scout: { kind: "scout", width: 28, height: 28, color: "#39ff14", hp: 1, points: 10, rupees: 5, od: 12, baseSpeed: 2.05 },
        zigzag: { kind: "zigzag", width: 32, height: 28, color: "#ff2a85", hp: 1, points: 20, rupees: 8, od: 15, baseSpeed: 2.55 },
        tank: { kind: "tank", width: 44, height: 38, color: "#ff7b00", hp: 3, points: 40, rupees: 20, od: 24, baseSpeed: 1.4 },
        shooter: { kind: "shooter", width: 34, height: 32, color: "#ff2e4c", hp: 2, points: 30, rupees: 12, od: 18, baseSpeed: 1.8 }
    };

    function pickWaveEnemyKind() {
        const r = Math.random();
        if (wave === 1) {
            if (waveKills >= Math.floor(waveQuota * 0.5)) {
                return r < 0.55 ? "scout" : "zigzag";
            }
            return "scout";
        }
        if (wave === 2) {
            if (r < 0.34) return "scout";
            if (r < 0.62) return "zigzag";
            if (r < 0.82) return "shooter";
            return "tank";
        }
        if (r < 0.22) return "scout";
        if (r < 0.50) return "zigzag";
        if (r < 0.76) return "shooter";
        return "tank";
    }

    function buildEnemy(kind, x, y, options = {}) {
        const t = ENEMY_CATALOG[kind];
        const w = Math.max(0, wave - 1);
        const curveSpeedMult = 1 + 0.90 * (1 - Math.exp(-0.18 * w));
        const isElite = Boolean(options.elite);

        const hp = t.hp * (isElite ? 2 : 1);
        const points = t.points * (isElite ? 2 : 1);
        const rupeeReward = t.rupees * (isElite ? 2 : 1);
        const od = t.od * (isElite ? 1.5 : 1);
        const speed = options.fixedSpeed !== undefined
            ? options.fixedSpeed
            : (t.baseSpeed + Math.random() * 0.5) * curveSpeedMult * diff.enemySpeedMult;

        // Dogfight combat altitude & salvo counts
        let targetY = 100 + Math.random() * 115;
        if (kind === "tank") targetY = 84 + Math.random() * 65;
        if (kind === "shooter") targetY = 90 + Math.random() * 85;
        if (kind === "zigzag") targetY = 92 + Math.random() * 105;

        const maxSalvos = wave === 1
            ? (kind === "zigzag" ? 2 : 1)
            : (wave === 2 ? 2 : (kind === "tank" || kind === "shooter" ? 3 : 2));
        const strafeDir = Math.random() < 0.5 ? -1 : 1;
        const strafeSpeed = kind === "tank" ? 0.85 : (kind === "zigzag" ? 1.75 : 1.4);

        return {
            x,
            baseX: x,
            y,
            width: t.width,
            height: t.height,
            kind: t.kind,
            color: t.color,
            hp,
            maxHp: hp,
            points,
            rupees: rupeeReward,
            od,
            isElite,
            inFormation: Boolean(options.inFormation),
            aiState: options.inFormation ? "formation" : "enter",
            targetY,
            strafeVx: strafeDir * strafeSpeed * Math.min(1.5, curveSpeedMult),
            salvosFired: 0,
            maxSalvos,
            retreatAt: 0,
            speed: Math.min(5.0, speed),
            phase: Math.random() * Math.PI * 2,
            ringAngle: Math.random() * Math.PI * 2,
            flashUntil: 0,
            telegraphUntil: 0,
            pendingFire: false,
            lastShot: Date.now() + (wave === 1 ? 550 : 350) + Math.random() * 400
        };
    }

    function spawnFormation(now) {
        const w = Math.max(0, wave - 1);
        const curveSpeedMult = 1 + 0.78 * (1 - Math.exp(-0.14 * w));
        const formationSpeed = Math.min(3.2, 1.8 * curveSpeedMult * diff.enemySpeedMult);

        if (Math.random() < 0.5) {
            const centerX = 85 + Math.random() * (W - 170);
            const offsets = [-64, -32, 0, 32, 64];
            const yOffsets = [-44, -22, 0, -22, -44];
            offsets.forEach((dx, idx) => {
                enemies.push(buildEnemy("scout", centerX + dx - 14, -34 + yOffsets[idx], {
                    fixedSpeed: formationSpeed,
                    inFormation: true
                }));
            });
        } else {
            const cols = 6;
            const slotW = (W - 40) / cols;
            const gapStart = Math.floor(Math.random() * (cols - 1));
            for (let c = 0; c < cols; c++) {
                if (c === gapStart || c === gapStart + 1) continue;
                const kind = Math.random() < 0.7 ? "scout" : "zigzag";
                const sx = 20 + c * slotW + slotW / 2 - 14;
                enemies.push(buildEnemy(kind, sx, -34, {
                    fixedSpeed: formationSpeed * 0.92,
                    inFormation: true
                }));
            }
        }

        lastEnemy = now + 550;
    }

    function createEnemy(now) {
        if (wave >= 3 && Math.random() < 0.28) {
            spawnFormation(now);
            return;
        }

        const kind = pickWaveEnemyKind();
        const t = ENEMY_CATALOG[kind];
        const x = 14 + Math.random() * (W - t.width - 28);
        const elite = wave >= 3 && Math.random() < 0.22;

        enemies.push(buildEnemy(kind, x, -t.height, { elite }));
    }

    function getSpawnInterval() {
        if (specialEvent === "asteroid") return 620;
        if (specialEvent === "convoy") return 460;
        if (wave === 1) return 820 * diff.spawnMult;
        const w = Math.max(0, wave - 2);
        return Math.max(380, 900 * Math.pow(0.88, w) * diff.spawnMult);
    }

    function getMaxEnemyMissiles() {
        if (wave === 1) return 7;
        const base = Math.min(22, Math.round(7 + (wave - 1) * 2.5));
        return boss ? Math.min(26, base + 5) : base;
    }

    function getMissileSpeed() {
        if (wave === 1) return 2.75 * diff.bulletSpeedMult;
        const w = Math.max(0, wave - 1);
        return Math.min(5.2, (2.85 + w * 0.22) * diff.bulletSpeedMult);
    }

    function getEnemyFireCooldown(kind) {
        if (wave === 1) return 1600 * diff.shooterCdMult;
        const w = Math.max(0, wave - 1);
        const base = kind === "shooter" ? 1450 : (kind === "tank" ? 1650 : 1350);
        return Math.max(760, base * Math.pow(0.90, w) * diff.shooterCdMult);
    }

    function fireEnemyMissileSalvo(enemy, now) {
        const mx = enemy.x + enemy.width / 2 - 4;
        const my = enemy.y + enemy.height - 2;
        const mSpeed = getMissileSpeed();

        if (enemy.kind === "scout") {
            // Single steady neon mini-missile straight down
            enemyBullets.push({
                x: mx,
                y: my,
                width: 8,
                height: 14,
                vx: 0,
                vy: mSpeed,
                kind: "mini",
                color: "#39ff14"
            });
        } else if (enemy.kind === "zigzag") {
            // Fast twin angled micro-darts
            const dartSpeed = mSpeed * 1.12;
            enemyBullets.push(
                { x: mx - 8, y: my - 4, width: 7, height: 12, vx: -0.95, vy: dartSpeed, kind: "dart", color: "#ff2a85" },
                { x: mx + 8, y: my - 4, width: 7, height: 12, vx: 0.95, vy: dartSpeed, kind: "dart", color: "#ff2a85" }
            );
        } else if (enemy.kind === "tank") {
            // Heavy destructible Homing Missile (tracks player gently for 2 seconds)
            const hSpeed = Math.min(3.9, mSpeed * 0.9);
            enemyBullets.push({
                x: mx - 2,
                y: my,
                width: 12,
                height: 16,
                vx: 0,
                vy: hSpeed,
                speed: hSpeed,
                kind: "homing",
                color: "#ff9500",
                destructible: true,
                hp: 1,
                points: 5,
                homingUntil: now + 2000
            });
        } else if (enemy.kind === "shooter") {
            // Sharp 3-missile spread fan
            enemyBullets.push(
                { x: mx, y: my, width: 8, height: 14, vx: 0, vy: mSpeed, kind: "spread", color: "#ff2e4c" },
                { x: mx - 6, y: my - 2, width: 8, height: 14, vx: -1.35, vy: mSpeed * 0.96, kind: "spread", color: "#ff2e4c" },
                { x: mx + 6, y: my - 2, width: 8, height: 14, vx: 1.35, vy: mSpeed * 0.96, kind: "spread", color: "#ff2e4c" }
            );
        }
    }

    function destroyEnemy(index, now, grantOverdrive = true) {
        const enemy = enemies[index];
        registerKillCombo(now);
        const baseAward = enemy.points * combo;
        const awarded = updateScore(baseAward);
        const ex = enemy.x + enemy.width / 2;
        const ey = enemy.y + enemy.height / 2;

        const isGold = enemy.kind === "golden";
        const isBigAst = enemy.kind === "asteroid" && enemy.sizeTier === 2;

        Gfx.spawnExplosion(
            ex,
            ey,
            isGold ? ["#ffd700", "#ffffff", "#facc15"] : [enemy.color, "#ffffff", "#ffd700"],
            (enemy.isElite || isGold) ? 20 : 15,
            {
                shards: isGold ? 14 : (enemy.isElite ? 9 : 6),
                shockRadius: (enemy.isElite || isGold) ? 68 : 52
            }
        );
        Gfx.spawnPopup(
            ex,
            ey,
            "+" + awarded + (combo > 1 ? " (x" + combo + ")" : ""),
            (enemy.isElite || isGold) ? "#fde047" : "#ffd700"
        );
        awardRupees(enemy.rupees || 5, ex, ey);
        Gfx.triggerShake(enemy.isElite ? 6 : 4, 110);
        Audio.playExplosion(false);

        if (isGold) {
            if (Math.random() < 0.30) spawnPowerUp(ex, ey);
        } else {
            maybeSpawnPowerUp(ex, ey);
        }

        enemies.splice(index, 1);
        enemiesDestroyed += 1;

        if (enemiesDestroyed === 1) {
            unlockAchievement("first_blood", "FIRST BLOOD", "🎯");
        }

        if (isBigAst) {
            enemies.push(buildAsteroid(1, ex - 16, ey - 8, -1.65, 2.35));
            enemies.push(buildAsteroid(1, ex + 4, ey - 8, 1.65, 2.35));
        }

        if (!specialEvent) {
            waveKills += 1;
        }
        if (grantOverdrive) addOverdrive(enemy.od || 12);
        advanceWaveIfReady(now);
    }

    function updateEnemies(frameStep, now) {
        const maxMissiles = getMaxEnemyMissiles();

        enemies.forEach(enemy => {
            enemy.ringAngle += 0.03 * frameStep;

            if (enemy.kind === "asteroid") {
                enemy.y += enemy.speed * frameStep;
                enemy.x += (enemy.vx || 0) * frameStep;
                enemy.rot += (enemy.vRot || 0.04) * frameStep;
                if (enemy.x < 0) {
                    enemy.x = 0;
                    enemy.vx = Math.abs(enemy.vx || 0.8);
                } else if (enemy.x + enemy.width > W) {
                    enemy.x = W - enemy.width;
                    enemy.vx = -Math.abs(enemy.vx || 0.8);
                }
                return;
            }

            if (enemy.kind === "golden") {
                enemy.y += enemy.speed * frameStep;
                enemy.x += (enemy.vx || 0) * frameStep + Math.sin(now * 0.008 + enemy.phase) * 1.4 * frameStep;
                enemy.x = Math.max(0, Math.min(W - enemy.width, enemy.x));
                return;
            }

            // Dogfight State Machine for Combat Ships
            if (enemy.aiState === "formation") {
                enemy.y += enemy.speed * frameStep;
                if (enemy.kind === "zigzag") {
                    enemy.phase += 0.07 * frameStep;
                    enemy.x = enemy.baseX + Math.sin(enemy.phase) * 32;
                    enemy.x = Math.max(0, Math.min(W - enemy.width, enemy.x));
                }
            } else if (enemy.aiState === "enter") {
                enemy.y += enemy.speed * 1.15 * frameStep;
                if (enemy.y >= enemy.targetY) {
                    enemy.y = enemy.targetY;
                    enemy.aiState = "engage";
                    enemy.baseX = enemy.x;
                    enemy.retreatAt = now + (wave === 1 ? 2600 : 3800);
                }
            } else if (enemy.aiState === "engage") {
                if (enemy.kind === "zigzag") {
                    enemy.phase += 0.08 * frameStep;
                    enemy.x = enemy.baseX + Math.sin(enemy.phase) * 44;
                    enemy.x = Math.max(10, Math.min(W - enemy.width - 10, enemy.x));
                    enemy.y += Math.sin(now * 0.004 + enemy.phase) * 0.35 * frameStep;
                } else {
                    enemy.x += enemy.strafeVx * frameStep;
                    if (enemy.x <= 14) {
                        enemy.x = 14;
                        enemy.strafeVx = Math.abs(enemy.strafeVx);
                    } else if (enemy.x + enemy.width >= W - 14) {
                        enemy.x = W - 14 - enemy.width;
                        enemy.strafeVx = -Math.abs(enemy.strafeVx);
                    }
                    enemy.y += Math.sin(now * 0.004 + enemy.phase) * 0.3 * frameStep;
                }

                if ((enemy.salvosFired >= enemy.maxSalvos && !enemy.pendingFire && now > enemy.lastShot + 550) || now > enemy.retreatAt + 1400) {
                    enemy.aiState = "retreat";
                }
            } else if (enemy.aiState === "retreat") {
                enemy.speed = Math.min(5.0, enemy.speed + 0.06 * frameStep);
                enemy.y += enemy.speed * frameStep;
            }

            // 0.35s Launch Telegraph & Firing Logic
            if (enemy.pendingFire && now >= enemy.telegraphUntil) {
                enemy.pendingFire = false;
                enemy.lastShot = now;
                enemy.salvosFired += 1;
                if (enemyBullets.length < maxMissiles) {
                    fireEnemyMissileSalvo(enemy, now);
                }
            } else if (
                !enemy.pendingFire &&
                enemy.aiState !== "retreat" &&
                enemy.y > 76 &&
                enemy.y < H - 180 &&
                enemy.salvosFired < enemy.maxSalvos
            ) {
                const cd = getEnemyFireCooldown(enemy.kind);
                if (now - enemy.lastShot >= cd && enemyBullets.length < maxMissiles) {
                    enemy.pendingFire = true;
                    enemy.telegraphUntil = now + TELEGRAPH_MS;
                    Audio.playMissileLaunch();
                }
            }
        });
    }

    // BOSS EVERY WAVE: PROGRESSIVE ENCOUNTERS, ESCALATING SPRITES & ENRAGED PHASE 2
    function getBossSpec(w) {
        if (w === 1) {
            return {
                name: "VANGUARD INTERCEPTOR",
                spriteKey: "boss1",
                spriteRotation: Math.PI,
                width: 112,
                height: 84,
                drawW: 122,
                drawH: 94,
                color: "#00e5ff",
                maxHp: 25,
                vx: 1.75,
                fireInterval: 1120,
                mode: "spread"
            };
        }
        if (w === 2) {
            return {
                name: "CRIMSON STRIKER",
                spriteKey: "boss2",
                spriteRotation: 0,
                width: 126,
                height: 98,
                drawW: 138,
                drawH: 110,
                color: "#e879f9",
                maxHp: 36,
                vx: 2.15,
                fireInterval: 980,
                mode: "striker"
            };
        }
        if (w === 3) {
            return {
                name: "HOMING DREADNOUGHT",
                spriteKey: "boss3",
                spriteRotation: 0,
                width: 118,
                height: 138,
                drawW: 128,
                drawH: 152,
                color: "#ff6b00",
                maxHp: 46,
                vx: 2.35,
                fireInterval: 940,
                mode: "homing"
            };
        }
        const tier = w - 3;
        const apexColors = ["#ffae00", "#ff1e56", "#a855f7", "#00ffff", "#ffd700"];
        return {
            name: w === 4 ? "APEX OVERLORD" : `APEX OVERLORD MK-${tier}`,
            spriteKey: "boss4",
            spriteRotation: 0,
            width: 160,
            height: 156,
            drawW: 174,
            drawH: 172,
            color: apexColors[(tier - 1) % apexColors.length],
            maxHp: 58 + tier * 14,
            vx: Math.min(3.4, 2.45 + tier * 0.16),
            fireInterval: Math.max(700, 920 - tier * 50),
            mode: "overlord"
        };
    }

    function checkBossEnrage(now) {
        if (!boss || boss.enraged || boss.hp <= 0) return;
        const enrageRatio = boss.waveTier <= 2 ? 0.55 : 0.5;
        if (boss.hp <= boss.maxHp * enrageRatio) {
            boss.enraged = true;
            boss.vx = Math.sign(boss.vx || 1) * Math.abs(boss.vx) * 1.3;
            Gfx.triggerShake(8, 220);
            Gfx.spawnExplosion(
                boss.x + boss.width / 2,
                boss.y + boss.height / 2,
                ["#ff1e56", "#ffd700", "#ffffff"],
                18,
                { speedMult: 1.25, shards: 10, shockRadius: 95, shockWidth: 4 }
            );
            Gfx.spawnPopup(boss.x + boss.width / 2, boss.y - 10, "PHASE 2: ENRAGED!", "#ff2e4c");
        }
    }

    function startBossWarning() {
        pendingBossName = getBossSpec(wave).name;
        bossState = "warning";
        bossWarningUntil = Date.now() + 2000;
        Audio.setMusicMode({ boss: true });
        Audio.playBossHorn();
    }

    function spawnBoss() {
        const spec = getBossSpec(wave);
        const bossW = spec.width;
        const bossH = spec.height;

        bossState = "entering";
        boss = {
            x: W / 2 - bossW / 2,
            y: -bossH - 24,
            targetY: 100,
            width: bossW,
            height: bossH,
            drawW: spec.drawW,
            drawH: spec.drawH,
            spriteKey: spec.spriteKey,
            spriteRotation: spec.spriteRotation,
            vx: spec.vx * Math.min(1.15, diff.enemySpeedMult),
            hp: spec.maxHp,
            maxHp: spec.maxHp,
            waveTier: wave,
            name: spec.name,
            mode: spec.mode,
            baseFireInterval: spec.fireInterval,
            enraged: false,
            color: spec.color,
            ringAngle: 0,
            spiralAngle: 0,
            attackStep: 0,
            flashUntil: 0,
            lastShot: Date.now() + 550,
            missileTelegraphUntil: 0,
            pendingMissileBarrage: false,
            lastMissileBarrage: Date.now() + 1100,
            laserState: "idle",
            laserAngle: 0,
            laserPhaseUntil: Date.now() + 3400
        };
    }

    function updateBoss(frameStep, now) {
        if (bossState === "warning") {
            if (now >= bossWarningUntil) {
                spawnBoss();
            }
            return;
        }

        if (!boss) return;

        boss.ringAngle += (boss.enraged ? 0.042 : 0.025) * frameStep;

        if (bossState === "entering") {
            boss.y += 2.4 * frameStep;
            if (boss.y >= boss.targetY) {
                boss.y = boss.targetY;
                bossState = "active";
                boss.lastShot = now;
                boss.lastMissileBarrage = now + 700;
                boss.laserPhaseUntil = now + 3200;
            }
            return;
        }

        const moveScale = boss.laserState === "firing" ? 0.15 : (boss.laserState === "telegraph" ? 0.35 : 1);
        boss.x += boss.vx * moveScale * frameStep;
        if (boss.x <= 14) {
            boss.x = 14;
            boss.vx = Math.abs(boss.vx);
        } else if (boss.x + boss.width >= W - 14) {
            boss.x = W - 14 - boss.width;
            boss.vx = -Math.abs(boss.vx);
        }

        const bx = boss.x + boss.width / 2 - 4;
        const by = boss.y + boss.height - 6;
        const bulletMult = diff.bulletSpeedMult * (boss.enraged ? 1.12 : 1);
        const maxMissiles = getMaxEnemyMissiles();

        // Wave 4+ Telegraphed Vertical Plasma Beam (1.2s warning line straight down before firing)
        if (boss.mode === "overlord") {
            if (boss.laserState === "idle" && now >= boss.laserPhaseUntil) {
                boss.laserState = "telegraph";
                boss.laserAngle = 0;
                boss.laserPhaseUntil = now + 1200;
                Audio.playBeamCharge();
            } else if (boss.laserState === "telegraph" && now >= boss.laserPhaseUntil) {
                boss.laserState = "firing";
                boss.laserPhaseUntil = now + (boss.enraged ? 1100 : 950);
                Gfx.triggerShake(6, 180);
            } else if (boss.laserState === "firing" && now >= boss.laserPhaseUntil) {
                boss.laserState = "idle";
                boss.laserPhaseUntil = now + (boss.enraged ? 3400 : 4400);
            }
        }

        // Synchronized Wing Missile Barrage with 0.35s Telegraph
        const wingCooldown = Math.max(1100, (boss.enraged ? 1550 : 2000) * diff.shooterCdMult);
        if (boss.pendingMissileBarrage && now >= boss.missileTelegraphUntil) {
            boss.pendingMissileBarrage = false;
            boss.lastMissileBarrage = now;
            const mSpeed = Math.min(4.1, 3.0 * bulletMult);

            if (enemyBullets.length < maxMissiles) {
                const wingSpan = Math.round(boss.width * 0.34);
                const wingOffsets = [-wingSpan, wingSpan - 8];
                wingOffsets.forEach((ox, idx) => {
                    const tx = boss.x + boss.width / 2 + ox;
                    const ty = boss.y + Math.round(boss.height * 0.72);
                    const sideVx = idx === 0 ? -0.6 : 0.6;

                    if (boss.mode === "homing" || boss.mode === "overlord") {
                        enemyBullets.push({
                            x: tx,
                            y: ty,
                            width: 11,
                            height: 18,
                            vx: sideVx,
                            vy: mSpeed * 0.85,
                            speed: mSpeed * 0.88,
                            kind: "homing",
                            destructible: true,
                            points: 10,
                            homingUntil: now + 2000,
                            color: "#ff9500"
                        });
                        if (boss.enraged && enemyBullets.length < maxMissiles) {
                            enemyBullets.push({
                                x: tx,
                                y: ty,
                                width: 9,
                                height: 15,
                                vx: sideVx * 1.15,
                                vy: mSpeed,
                                kind: "boss_missile",
                                color: "#ff2e4c"
                            });
                        }
                    } else {
                        enemyBullets.push({
                            x: tx,
                            y: ty,
                            width: 9,
                            height: 16,
                            vx: sideVx * 0.65,
                            vy: mSpeed,
                            kind: "boss_missile",
                            color: "#ff2e4c"
                        });
                        if (boss.enraged && enemyBullets.length < maxMissiles) {
                            enemyBullets.push({
                                x: tx,
                                y: ty,
                                width: 9,
                                height: 15,
                                vx: sideVx * 1.35,
                                vy: mSpeed * 0.96,
                                kind: "boss_missile",
                                color: "#ff9500"
                            });
                        }
                    }
                });
            }
        } else if (!boss.pendingMissileBarrage && now - boss.lastMissileBarrage > wingCooldown) {
            if (enemyBullets.length < maxMissiles) {
                boss.pendingMissileBarrage = true;
                boss.missileTelegraphUntil = now + TELEGRAPH_MS;
                Audio.playMissileLaunch();
            }
        }

        // Core Patterned Salvos per Boss Type
        const enrageCdMult = boss.enraged ? 0.72 : 1;
        const fireInterval = Math.max(620, boss.baseFireInterval * diff.shooterCdMult * enrageCdMult);
        if (now - boss.lastShot > fireInterval && enemyBullets.length < maxMissiles) {
            boss.lastShot = now;
            boss.attackStep += 1;

            if (boss.mode === "spread") {
                const count = boss.enraged ? 5 : 3;
                const spreadStep = boss.enraged ? 0.22 : 0.28;
                const spd = 3.25 * bulletMult;
                for (let i = 0; i < count; i++) {
                    if (enemyBullets.length >= maxMissiles) break;
                    const offset = i - Math.floor(count / 2);
                    const angle = Math.PI / 2 + offset * spreadStep;
                    enemyBullets.push({
                        x: bx,
                        y: by,
                        width: 8,
                        height: 14,
                        vx: Math.cos(angle) * spd,
                        vy: Math.sin(angle) * spd,
                        kind: "spread",
                        color: "#ff2e4c"
                    });
                }
            } else if (boss.mode === "striker") {
                if (boss.attackStep % 2 === 1 && player) {
                    const { cx, cy } = getPlayerCoreCenter();
                    const dx = cx - bx;
                    const dy = Math.max(40, cy - by);
                    const dist = Math.hypot(dx, dy) || 1;
                    const spd = 3.85 * bulletMult;
                    const ux = dx / dist;
                    const uy = dy / dist;
                    [-12, 12].forEach(ox => {
                        if (enemyBullets.length >= maxMissiles) return;
                        enemyBullets.push({
                            x: bx + ox,
                            y: by,
                            width: 8,
                            height: 15,
                            vx: ux * spd,
                            vy: uy * spd,
                            kind: "boss_missile",
                            color: "#ff9500"
                        });
                    });
                } else {
                    const count = boss.enraged ? 5 : 3;
                    const spd = 3.45 * bulletMult;
                    for (let i = 0; i < count; i++) {
                        if (enemyBullets.length >= maxMissiles) break;
                        const offset = i - Math.floor(count / 2);
                        const angle = Math.PI / 2 + offset * 0.24;
                        enemyBullets.push({
                            x: bx,
                            y: by,
                            width: 8,
                            height: 14,
                            vx: Math.cos(angle) * spd,
                            vy: Math.sin(angle) * spd,
                            kind: "spread",
                            color: "#ff2e4c"
                        });
                    }
                }
            } else if (boss.mode === "homing") {
                const fanCount = boss.enraged ? 7 : 5;
                const spd = 3.35 * bulletMult;
                const sweep = Math.sin(boss.attackStep * 0.7) * 0.18;
                for (let i = 0; i < fanCount; i++) {
                    if (enemyBullets.length >= maxMissiles) break;
                    const offset = i - Math.floor(fanCount / 2);
                    const angle = Math.PI / 2 + offset * 0.21 + sweep;
                    enemyBullets.push({
                        x: bx,
                        y: by,
                        width: 9,
                        height: 9,
                        vx: Math.cos(angle) * spd,
                        vy: Math.sin(angle) * spd,
                        kind: "plasma",
                        color: i % 2 === 0 ? "#ff2e4c" : "#ff9500"
                    });
                }
            } else {
                if (boss.attackStep % 2 === 0) {
                    const ringCount = boss.enraged ? 14 : 10;
                    const ringSpeed = 3.05 * bulletMult;
                    boss.spiralAngle += 0.36;
                    for (let i = 0; i < ringCount; i++) {
                        if (enemyBullets.length >= maxMissiles) break;
                        const a = boss.spiralAngle + (i * Math.PI * 2) / ringCount;
                        enemyBullets.push({
                            x: bx,
                            y: by - 14,
                            width: 9,
                            height: 9,
                            vx: Math.cos(a) * ringSpeed,
                            vy: Math.sin(a) * ringSpeed,
                            kind: "plasma",
                            color: "#ff2e4c"
                        });
                    }
                } else {
                    const fanCount = boss.enraged ? 7 : 5;
                    const spd = 3.55 * bulletMult;
                    for (let i = 0; i < fanCount; i++) {
                        if (enemyBullets.length >= maxMissiles) break;
                        const offset = i - Math.floor(fanCount / 2);
                        const angle = Math.PI / 2 + offset * 0.2;
                        enemyBullets.push({
                            x: bx,
                            y: by,
                            width: 8,
                            height: 14,
                            vx: Math.cos(angle) * spd,
                            vy: Math.sin(angle) * spd,
                            kind: "spread",
                            color: "#ff2e4c"
                        });
                    }
                }
            }
        }
    }

    function defeatBoss(now) {
        const bx = boss.x + boss.width / 2;
        const by = boss.y + boss.height / 2;
        const bossName = boss.name || "BOSS";

        Gfx.spawnExplosion(bx, by, ["#ff1e56", "#ffd700", "#ffffff", "#ff7b00"], 30, {
            speedMult: 1.4,
            shards: 16,
            shockRadius: 145,
            shockWidth: 5
        });
        Gfx.spawnExplosion(bx - 36, by + 12, ["#ff2e4c", "#ffae00", "#ffffff"], 18, {
            speedMult: 1.15,
            shards: 9,
            shockRadius: 86,
            shockWidth: 3.5
        });
        Gfx.spawnExplosion(bx + 36, by - 10, ["#ff2e4c", "#ffae00", "#ffffff"], 18, {
            speedMult: 1.15,
            shards: 9,
            shockRadius: 86,
            shockWidth: 3.5
        });

        Gfx.triggerShake(16, 480);
        Audio.playExplosion(true);
        Audio.setMusicMode({ boss: false });

        const pts = updateScore(200 * wave);
        Gfx.spawnPopup(bx, by, `+${pts} ${bossName} DESTROYED!`, "#ffd700");
        awardRupees(75 * wave, bx, by);
        spawnPowerUp(bx, by);
        unlockAchievement("boss_slayer", "BOSS SLAYER", "💀");

        if (wave % 2 === 0 && lives < maxLives) {
            lives += 1;
            Gfx.spawnPopup(W / 2, H / 2 + 28, "+1 HULL REPAIRED", "#34d399");
        }
        breatherUntil = now + 1800;

        boss = null;
        bossState = "none";
        enemiesDestroyed += 1;
        addOverdrive(50);
    }

    function updateEnemyBullets(frameStep, now) {
        const { cx, cy } = getPlayerCoreCenter();

        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const eb = enemyBullets[i];

            // Gentle Homing Curve for Tank Heavy Homing Missiles (first 2 seconds)
            if (eb.kind === "homing" && now < eb.homingUntil && player) {
                const mx = eb.x + eb.width / 2;
                const my = eb.y + eb.height / 2;
                const desiredAngle = Math.atan2(cy - my, cx - mx);
                let curAngle = Math.atan2(eb.vy, eb.vx || 0);
                let diffA = desiredAngle - curAngle;
                while (diffA > Math.PI) diffA -= Math.PI * 2;
                while (diffA < -Math.PI) diffA += Math.PI * 2;

                const maxTurn = 0.032 * frameStep;
                curAngle += Math.max(-maxTurn, Math.min(maxTurn, diffA));
                const spd = eb.speed || 2.8;
                eb.vx = Math.cos(curAngle) * spd;
                eb.vy = Math.sin(curAngle) * spd;
            }

            eb.x += (eb.vx || 0) * frameStep;
            eb.y += eb.vy * frameStep;

            if (eb.y > H + 25 || eb.y < -40 || eb.x < -30 || eb.x > W + 30) {
                enemyBullets.splice(i, 1);
            }
        }
    }

    // POWER-UPS & DYNAMIC MERCY
    const POWERUP_COLORS = {
        T: "#00ffff",
        R: "#ffd700",
        S: "#38bdf8",
        B: "#ff4d4d",
        "+": "#34d399"
    };

    function pickPowerUpType() {
        const pool = lives <= 1
            ? ["T", "R", "B", "S", "+"]
            : ["T", "T", "R", "R", "B", "S"];
        const type = pool[Math.floor(Math.random() * pool.length)];
        return { type, color: POWERUP_COLORS[type] };
    }

    function spawnPowerUp(x, y) {
        const p = pickPowerUpType();
        powerUps.push({
            x: Math.max(16, Math.min(W - 16, x)),
            y,
            radius: 13,
            type: p.type,
            color: p.color,
            vy: 2
        });
    }

    function maybeSpawnPowerUp(x, y) {
        let chance = wave === 1 ? 0.14 : 0.11;
        if (lives <= 1) chance += 0.08;
        if (Math.random() >= chance) return;
        spawnPowerUp(x, y);
    }

    function activatePowerUp(p, now) {
        Audio.playPowerUp();

        if (p.type === "T") {
            tripleUntil = now + POWERUP_DURATION_MS;
            Gfx.spawnPopup(p.x, p.y, "TRIPLE SHOT!", p.color);
        } else if (p.type === "R") {
            rapidUntil = now + POWERUP_DURATION_MS;
            Gfx.spawnPopup(p.x, p.y, "RAPID FIRE!", p.color);
        } else if (p.type === "S") {
            shieldUntil = now + POWERUP_DURATION_MS;
            Gfx.spawnPopup(p.x, p.y, "SHIELD!", p.color);
        } else if (p.type === "+") {
            if (lives < maxLives) {
                lives += 1;
                Gfx.spawnPopup(p.x, p.y, "+1 HULL REPAIRED!", p.color);
            } else {
                const pts = updateScore(50);
                Gfx.spawnPopup(p.x, p.y, `+${pts} HULL FULL!`, p.color);
            }
        } else if (p.type === "B") {
            Gfx.triggerBombFlash();
            Gfx.triggerShake(14, 380);
            Gfx.spawnShockwave(p.x, p.y, "#ffffff", 240, 6);
            Audio.playExplosion(true);

            for (let i = enemies.length - 1; i >= 0; i--) {
                const e = enemies[i];
                const ex = e.x + e.width / 2;
                const ey = e.y + e.height / 2;
                Gfx.spawnExplosion(ex, ey, [e.color, "#ffffff", "#ffd700"], 16, {
                    speedMult: 1.2,
                    shards: 7,
                    shockRadius: 65
                });
                const pts = updateScore(e.points);
                Gfx.spawnPopup(ex, ey, "+" + pts, "#ffd700");
                awardRupees(e.rupees || 5, ex, ey);
                enemiesDestroyed += 1;
                if (!specialEvent) waveKills += 1;
                addOverdrive(e.od || 12);
            }

            enemies = [];
            enemyBullets = [];

            if (boss) {
                boss.hp -= 8;
                boss.flashUntil = now + 120;
                checkBossEnrage(now);
                if (boss.hp <= 0) {
                    defeatBoss(now);
                }
            }

            advanceWaveIfReady(now);
            Gfx.spawnPopup(W / 2, H / 2, "MEGA BOMB!", "#ff4d4d");
        }
    }

    function updatePowerUps(frameStep, now) {
        const pickupBox = {
            x: player.x + 2,
            y: player.y + 2,
            width: player.width - 4,
            height: player.height - 4
        };
        const pcx = player.x + player.width / 2;
        const pcy = player.y + player.height / 2;
        const magnetRadius = upgrades.magnet > 0 ? 40 + upgrades.magnet * 35 : 0;

        for (let i = powerUps.length - 1; i >= 0; i--) {
            const p = powerUps[i];

            if (magnetRadius > 0) {
                const dx = pcx - p.x;
                const dy = pcy - p.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 1 && dist <= magnetRadius) {
                    const pullSpeed = (3.4 + upgrades.magnet * 0.9) * frameStep;
                    p.x += (dx / dist) * pullSpeed;
                    p.y += (dy / dist) * pullSpeed;
                } else {
                    p.y += p.vy * frameStep;
                }
            } else {
                p.y += p.vy * frameStep;
            }

            const orbBox = {
                x: p.x - p.radius,
                y: p.y - p.radius,
                width: p.radius * 2,
                height: p.radius * 2
            };

            if (collision(pickupBox, orbBox)) {
                powerUps.splice(i, 1);
                activatePowerUp(p, now);
                continue;
            }

            if (p.y > H + 20) {
                powerUps.splice(i, 1);
            }
        }
    }

    // COLLISIONS, DESTRUCTIBLE MISSILES, GRAZE & STRICT HEART RULES
    function collision(a, b) {
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
        );
    }

    function checkBossLaserHit(playerBox) {
        if (!boss || boss.laserState !== "firing") return false;
        const ox = boss.x + boss.width / 2;
        const oy = boss.y + boss.height - 6;
        const px = playerBox.x + playerBox.width / 2;
        const py = playerBox.y + playerBox.height / 2;
        return py >= oy && Math.abs(px - ox) < 18;
    }

    function handlePlayerHit(now) {
        combo = 1;

        if (now < shieldUntil) {
            shieldUntil = 0;
            invincibleUntil = now + 500;
            Gfx.spawnExplosion(
                player.x + player.width / 2,
                player.y + player.height / 2,
                ["#38bdf8", "#00ffff", "#ffffff"],
                14,
                { shockRadius: 65 }
            );
            Gfx.spawnPopup(player.x + player.width / 2, player.y, "SHIELD SAVED!", "#38bdf8");
            Gfx.triggerShake(6, 160);
            Audio.playPowerUp();
            return;
        }

        loseLife(now);
    }

    function loseLife(now) {
        combo = 1;

        if (now < invincibleUntil) return;

        waveDamaged = true;
        lives--;

        Gfx.spawnExplosion(
            player.x + player.width / 2,
            player.y + player.height / 2,
            ["#00ffff", "#ffae00", "#ff3366", "#ffffff"],
            18,
            { speedMult: 1.2, shards: 8, shockRadius: 72 }
        );
        Gfx.triggerShake(10, 260);
        Gfx.triggerDamageFX();

        if (lives <= 0) {
            endGame();
            return;
        }

        Audio.playHit();
        invincibleUntil = now + INVINCIBILITY_MS;
    }

    function registerKillCombo(now) {
        if (lastKillTime > 0 && now - lastKillTime <= COMBO_WINDOW_MS) {
            combo = Math.min(5, combo + 1);
        } else {
            combo = 1;
        }
        highestCombo = Math.max(highestCombo, combo);
        if (combo >= 5) {
            unlockAchievement("combo_master", "COMBO MASTER x5", "🔥");
        }
        lastKillTime = now;
    }

    function checkCollisions(now) {
        for (let j = bullets.length - 1; j >= 0; j--) {
            const bullet = bullets[j];
            let bulletRemoved = false;

            // Player bullets can shoot down Tank heavy Homing Missiles (+5 bonus points)
            for (let m = enemyBullets.length - 1; m >= 0; m--) {
                const eb = enemyBullets[m];
                if (!eb.destructible) continue;

                if (collision(bullet, eb)) {
                    bullets.splice(j, 1);
                    bulletRemoved = true;
                    shotsHit += 1;
                    const mx = eb.x + eb.width / 2;
                    const my = eb.y + eb.height / 2;
                    Gfx.spawnExplosion(mx, my, [eb.color, "#ffffff", "#ffd700"], 9, {
                        shards: 3,
                        shockRadius: 28
                    });
                    Audio.playExplosion(false);
                    const pts = updateScore(eb.points || 5);
                    Gfx.spawnPopup(mx, my, `+${pts}`, "#ffae00");
                    enemyBullets.splice(m, 1);
                    break;
                }
            }

            if (bulletRemoved) continue;

            if (boss && bossState !== "warning" && collision(bullet, boss)) {
                bullets.splice(j, 1);
                bulletRemoved = true;
                shotsHit += 1;
                boss.hp -= (bullet.damage || 1);
                boss.flashUntil = now + 80;
                Gfx.spawnExplosion(bullet.x, bullet.y, ["#ffffff", boss.color], 5, {
                    shards: 1,
                    shockRadius: 18
                });
                checkBossEnrage(now);

                if (boss.hp <= 0) {
                    defeatBoss(now);
                }
            }

            if (bulletRemoved) continue;

            for (let i = enemies.length - 1; i >= 0; i--) {
                const enemy = enemies[i];

                if (collision(bullet, enemy)) {
                    bullets.splice(j, 1);
                    shotsHit += 1;
                    enemy.hp -= (bullet.damage || 1);

                    if (enemy.hp > 0) {
                        enemy.flashUntil = now + 90;
                        Gfx.spawnExplosion(bullet.x, bullet.y, ["#ffffff", enemy.color], 5, {
                            shards: 1,
                            shockRadius: 18
                        });
                    } else {
                        destroyEnemy(i, now, true);
                    }

                    break;
                }
            }
        }

        const isInvincible = now < invincibleUntil;
        const playerCoreBox = getPlayerCoreHitbox();
        const { cx, cy } = getPlayerCoreCenter();

        // Enemy missiles vs Player Tight Core Hitbox + NEAR-MISS GRAZE SYSTEM
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const eb = enemyBullets[i];

            if (!isInvincible && collision(playerCoreBox, eb)) {
                enemyBullets.splice(i, 1);
                handlePlayerHit(now);
                if (mode !== "playing") return;
                continue;
            }

            // Near-Miss Graze Reward
            if (!eb.grazed) {
                const mx = eb.x + eb.width / 2;
                const my = eb.y + eb.height / 2;
                const dist = Math.hypot(mx - cx, my - cy);
                if (dist <= GRAZE_RADIUS) {
                    eb.grazed = true;
                    Gfx.spawnGrazeArc(cx, cy, mx, my);
                    Audio.playGraze();
                    const pts = updateScore(5);
                    Gfx.spawnPopup(cx, cy - 18, `+${pts} GRAZE`, "#67e8f9");
                    addOverdrive(4);
                }
            }
        }

        // Boss sweeping laser vs Player Core Hitbox (ship overlap does NOT drain hearts)
        if (boss && !isInvincible && checkBossLaserHit(playerCoreBox)) {
            handlePlayerHit(now);
            if (mode !== "playing") return;
        }

        // Enemies flying off-screen despawn cleanly WITHOUT draining hearts or triggering damage
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e.y > H + 30 || e.x < -120 || e.x > W + 120) {
                enemies.splice(i, 1);
            }
        }
    }

    // MAIN LOOP (1.0x real-time delta, clamped to 0.05s for tab-switch safety)
    function loop(frameTs) {
        const ts = typeof frameTs === "number" ? frameTs : performance.now();
        const dt = Math.min(Math.max((ts - lastFrameAt) / 1000, 0.001), 0.05);
        lastFrameAt = ts;
        const frameStep = dt * 60;
        fpsFrames += 1;
        if (ts - fpsLastSample >= 400) {
            fpsValue = Math.max(1, Math.round((fpsFrames * 1000) / (ts - fpsLastSample)));
            fpsFrames = 0;
            fpsLastSample = ts;
        }
        const now = Date.now();

        if (mode === "title") {
            Gfx.drawAttractMode(now, frameStep);
            animationId = requestAnimationFrame(loop);
            return;
        }

        if (mode !== "playing") return;

        if (displayScore < score) {
            const diffScore = score - displayScore;
            displayScore += Math.max(1, Math.ceil(diffScore * 0.22));
            if (displayScore > score) displayScore = score;
        }

        if (specialEvent && now >= specialEventUntil) {
            specialEvent = null;
            wave += 1;
            waveKills = 0;
            waveQuota = getWaveQuota(wave);
            waveDamaged = false;
            waveBannerUntil = now + 1500;
            lastEnemy = now;
        }

        if (breatherUntil > 0 && now >= breatherUntil) {
            breatherUntil = 0;
            if (wave >= 3 && (wave % 3 === 0 || Math.random() < 0.25)) {
                startSpecialEvent(now);
            } else {
                wave += 1;
                waveKills = 0;
                waveQuota = getWaveQuota(wave);
                waveDamaged = false;
                waveBannerUntil = now + 1500;
                lastEnemy = now;
            }
        }

        if (combo > 1 && now - lastKillTime > COMBO_WINDOW_MS) {
            combo = 1;
        }

        movePlayer(frameStep);
        updateBullets(frameStep);
        updateEnemies(frameStep, now);
        updateBoss(frameStep, now);
        updateEnemyBullets(frameStep, now);
        updatePowerUps(frameStep, now);
        updateHyperBeam(now);
        checkCollisions(now);

        if (mode !== "playing") return;

        const spawnInterval = getSpawnInterval();
        if (specialEvent && now < specialEventUntil - 1000 && now - lastEnemy > spawnInterval) {
            spawnSpecialEventEntity();
            lastEnemy = now;
        } else if (!specialEvent && bossState === "none" && breatherUntil === 0 && now - lastEnemy > spawnInterval) {
            createEnemy(now);
            if (lastEnemy <= now) {
                lastEnemy = now;
            }
        }

        syncCombatButtons(now);

        const isWarping = now < waveBannerUntil;
        const { dx, dy } = Gfx.getShakeOffset(now);

        ctx.save();
        ctx.translate(dx, dy);

        Gfx.updateAndDrawBackground(frameStep, isWarping);
        Gfx.drawHyperBeam(player, now, beamChargeUntil, beamActiveUntil);
        Gfx.drawPlayer(player, now, invincibleUntil, shieldUntil);
        Gfx.drawBullets(bullets);
        enemies.forEach(e => Gfx.drawEnemy(e, now));
        Gfx.drawBoss(boss, now);
        Gfx.drawEnemyBullets(enemyBullets, now);
        Gfx.drawPowerUps(powerUps);
        Gfx.updateAndDrawEffects(frameStep);

        ctx.restore();

        if (bossState === "warning") {
            Gfx.drawBossWarning(now, wave, pendingBossName);
        }

        Gfx.drawScreenOverlays(now, {
            lives,
            maxLives,
            displayScore,
            highScore,
            rupees,
            wave,
            waveKills,
            waveQuota,
            difficultyLabel: diff.scoreMult > 1 ? `${diff.label} ${diff.scoreMult}X` : diff.label,
            combo,
            lastKillTime,
            comboWindow: COMBO_WINDOW_MS,
            tripleUntil,
            rapidUntil,
            shieldUntil,
            powerUpDuration: POWERUP_DURATION_MS,
            dashCooldownUntil,
            dashCooldownDuration: getDashCooldownMs(),
            overdrive,
            beamActiveUntil,
            specialEvent,
            specialEventUntil,
            specialEventBannerUntil,
            waveBannerUntil,
            boss,
            bossState,
            fps: fpsValue
        });

        updateHudDOM(now);
        animationId = requestAnimationFrame(loop);
    }

    let lastHullSig = "";
    let lastPowSig = "";

    function updateHudDOM(now) {
        if (mode !== "playing" && mode !== "paused") return;

        // 1. Wave & Hull Segments
        hudWave.textContent = "WAVE " + String(wave).padStart(2, "0");

        const colorClass = lives === 1 ? "danger" : (lives === 2 ? "amber" : "cyan");
        const hullSig = `${lives}/${maxLives}/${colorClass}`;
        if (hullSig !== lastHullSig) {
            lastHullSig = hullSig;
            hudHullSegments.innerHTML = "";
            for (let i = 0; i < maxLives; i++) {
                const seg = document.createElement("div");
                seg.className = "hud-hull-seg" + (i < lives ? ` active ${colorClass}` : "");
                hudHullSegments.appendChild(seg);
            }
        }

        const isBossWave = bossState !== "none" || boss !== null;
        const wavePct = isBossWave ? 100 : Math.max(0, Math.min(100, (waveKills / Math.max(1, waveQuota)) * 100));
        hudWaveFill.style.width = wavePct.toFixed(1) + "%";
        hudWaveFill.classList.toggle("boss-wave", isBossWave);

        // 2. Phase Dash Bar
        const dashDuration = getDashCooldownMs();
        const dashRem = Math.max(0, dashCooldownUntil - now);
        const dashPct = (1 - Math.min(1, dashRem / dashDuration)) * 100;
        const dashReady = dashRem <= 0;
        hudDashFill.style.width = dashPct.toFixed(1) + "%";
        hudDashFill.classList.toggle("ready", dashReady);
        hudDashFill.parentElement.classList.toggle("ready-cyan", dashReady);
        hudDashText.classList.toggle("dark", dashReady);
        hudDashText.textContent = dashReady ? "PHASE DASH READY" : `DASH ${(dashRem / 1000).toFixed(1)}s`;

        // 3. Score, Best & Rupees
        hudScore.textContent = Math.floor(displayScore).toLocaleString();
        const diffTag = diff.scoreMult > 1 ? `${diff.label} ${diff.scoreMult}X` : diff.label;
        hudMeta.textContent = `BEST ${highScore.toLocaleString()} • ${diffTag}`;
        hudRupees.textContent = "₹" + rupees.toLocaleString();

        // 4. Combo Ring
        const circumference = 94.25;
        const comboRem = combo > 1 ? Math.max(0, 1 - (now - lastKillTime) / COMBO_WINDOW_MS) : 0;
        const comboColor = combo >= 5 ? "#ff2a85" : (combo > 1 ? "#ffd700" : "#475569");
        hudComboArc.style.stroke = comboColor;
        hudComboArc.style.strokeDashoffset = (circumference * (1 - comboRem)).toFixed(2);
        hudComboText.textContent = "x" + combo;
        hudComboText.classList.toggle("active", combo > 1);

        // 5. Active Power-up Circular Badges
        const activePows = [];
        if (now < tripleUntil) activePows.push({ icon: "T", color: "#00ffff", pct: (tripleUntil - now) / POWERUP_DURATION_MS });
        if (now < rapidUntil) activePows.push({ icon: "R", color: "#ffd700", pct: (rapidUntil - now) / POWERUP_DURATION_MS });
        if (now < shieldUntil) activePows.push({ icon: "S", color: "#38bdf8", pct: (shieldUntil - now) / POWERUP_DURATION_MS });

        const powSig = activePows.map(p => p.icon).join(",");
        if (powSig !== lastPowSig) {
            lastPowSig = powSig;
            hudPowerups.innerHTML = "";
            activePows.forEach(p => {
                const badge = document.createElement("div");
                badge.className = "hud-pow-badge";
                badge.dataset.icon = p.icon;
                badge.innerHTML = `
                    <svg viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15" class="ring-bg"></circle>
                        <circle cx="18" cy="18" r="15" class="ring-fg" style="stroke:${p.color}"></circle>
                    </svg>
                    <span class="hud-pow-icon">${p.icon}</span>
                `;
                hudPowerups.appendChild(badge);
            });
        }
        activePows.forEach((p, idx) => {
            const badge = hudPowerups.children[idx];
            if (!badge) return;
            const fg = badge.querySelector(".ring-fg");
            if (fg) {
                fg.style.strokeDashoffset = (circumference * (1 - Math.max(0, p.pct))).toFixed(2);
            }
        });

        // 6. Overdrive Bar
        const odReady = overdrive >= 100;
        const beamActive = now < beamActiveUntil;
        const beamTotal = getBeamDurationMs();
        const odPct = beamActive
            ? Math.max(0, (beamActiveUntil - now) / beamTotal) * 100
            : Math.max(0, Math.min(100, overdrive));
        hudOdFill.style.width = odPct.toFixed(1) + "%";
        hudOdFill.parentElement.classList.toggle("ready-od", odReady || beamActive);
        hudOdText.textContent = beamActive
            ? "HYPER-BEAM ACTIVE"
            : (odReady ? "OVERDRIVE READY [E]" : `OVERDRIVE ${Math.floor(overdrive)}%`);
    }

    function syncCombatButtons(now) {
        if (mode !== "playing") {
            dashBtn.classList.add("hidden");
            beamBtn.classList.add("hidden");
            mobileFireBtn.classList.add("hidden");
            return;
        }

        dashBtn.classList.remove("hidden");
        dashBtn.classList.toggle("cooldown", now < dashCooldownUntil);

        if (overdrive >= 100 && now >= beamChargeUntil && now >= beamActiveUntil) {
            beamBtn.classList.remove("hidden");
        } else {
            beamBtn.classList.add("hidden");
        }

        mobileFireBtn.classList.toggle("hidden", autoFire);
    }

    // GAME STATE TRANSITIONS
    function startGame() {
        Audio.init();
        Audio.setMusicMode({ boss: false, paused: false });
        Audio.startMusic();
        cancelAnimationFrame(animationId);

        diff = DIFFICULTIES[selectedDifficulty];
        maxLives = diff.maxLives + upgrades.hull;
        lives = maxLives;

        player = createPlayer();
        bullets = [];
        enemies = [];
        enemyBullets = [];
        powerUps = [];
        boss = null;
        bossState = "none";
        bossWarningUntil = 0;
        pendingBossName = getBossSpec(1).name;
        breatherUntil = 0;
        specialEvent = null;
        specialEventUntil = 0;
        specialEventBannerUntil = 0;
        specialEventCount = 0;
        activeRunEntryId = null;
        clearAchievementToasts();
        Gfx.resetVFX();

        score = 0;
        displayScore = 0;
        previousHighScore = highScore;
        invincibleUntil = 0;
        combo = 1;
        highestCombo = 1;
        lastKillTime = 0;
        wave = 1;
        waveKills = 0;
        waveQuota = getWaveQuota(1);
        waveDamaged = false;
        waveBannerUntil = Date.now() + 1500;

        shotsFired = 0;
        shotsHit = 0;
        enemiesDestroyed = 0;
        achievementsEarned = new Set();

        tripleUntil = 0;
        rapidUntil = 0;
        shieldUntil = 0;

        dashCooldownUntil = 0;
        lastTapDir = 0;
        lastTapTime = 0;
        overdrive = 0;
        beamChargeUntil = 0;
        beamActiveUntil = 0;
        beamSoundPlaying = false;
        beamKills = 0;
        lastBeamDamageTick = 0;

        lastShot = 0;
        lastEnemy = Date.now();
        lastFrameAt = performance.now();
        keys = {};

        mode = "playing";
        lastHullSig = "";
        lastPowSig = "";
        titleScreen.classList.add("hidden");
        pauseScreen.classList.add("hidden");
        upgradesScreen.classList.add("hidden");
        gameOverScreen.classList.add("hidden");
        hudBar.classList.remove("hidden");
        pauseBtn.classList.remove("hidden");
        pauseBtn.innerText = "⏸";
        pauseBtn.classList.add("active");
        syncCombatButtons(Date.now());
        updateHudDOM(Date.now());

        loop();
    }

    function endGame() {
        if (mode !== "playing") return;

        mode = "gameover";
        cancelAnimationFrame(animationId);
        Audio.stopBeam();
        beamSoundPlaying = false;
        Audio.stopMusic();
        Audio.playGameOver();

        pauseBtn.classList.add("hidden");
        hudBar.classList.add("hidden");
        syncCombatButtons(Date.now());

        const accuracy = shotsFired > 0
            ? Math.min(100, Math.round((shotsHit / shotsFired) * 100))
            : 0;

        statFinalScore.innerText = score.toLocaleString();
        statHighScore.innerText = highScore.toLocaleString();
        statAccuracy.innerText = accuracy + "%";
        statDestroyed.innerText = enemiesDestroyed.toLocaleString();
        statMaxCombo.innerText = "x" + highestCombo;
        statWave.innerText = wave;
        titleBestScore.innerText = highScore.toLocaleString();

        if (qualifiesForTop5(score)) {
            activeRunEntryId = insertLeaderboardEntry(savedCallsign);
            newRecordBadge.innerText = score > previousHighScore ? "★ NEW HIGH SCORE ★" : "★ NEW TOP 5 RECORD ★";
            newRecordBadge.classList.remove("hidden");
            callsignEntry.classList.remove("hidden");
            callsignInput.value = savedCallsign;
        } else {
            activeRunEntryId = null;
            newRecordBadge.classList.add("hidden");
            callsignEntry.classList.add("hidden");
        }

        renderLeaderboard(debriefLeaderboard, activeRunEntryId);
        renderLeaderboard(titleLeaderboard, null);
        gameOverScreen.classList.remove("hidden");
    }

    function returnToHomePage() {
        cancelAnimationFrame(animationId);
        Audio.stopBeam();
        beamSoundPlaying = false;
        Audio.stopMusic();
        Audio.setMusicMode({ boss: false, paused: false });

        mode = "title";
        player = null;
        bullets = [];
        enemies = [];
        enemyBullets = [];
        powerUps = [];
        boss = null;
        bossState = "none";
        bossWarningUntil = 0;
        pendingBossName = getBossSpec(1).name;
        breatherUntil = 0;
        specialEvent = null;
        specialEventUntil = 0;
        specialEventBannerUntil = 0;
        keys = {};

        clearAchievementToasts();
        Gfx.resetVFX();

        pauseScreen.classList.add("hidden");
        upgradesScreen.classList.add("hidden");
        gameOverScreen.classList.add("hidden");
        hudBar.classList.add("hidden");
        pauseBtn.classList.add("hidden");
        pauseBtn.innerText = "⏸";
        pauseBtn.classList.add("active");
        syncCombatButtons(Date.now());

        titleBestScore.innerText = highScore.toLocaleString();
        syncRupeesDisplays();
        renderLeaderboard(titleLeaderboard, null);
        titleScreen.classList.remove("hidden");

        lastFrameAt = performance.now();
        loop();
    }

    function togglePause() {
        if (mode === "playing") {
            mode = "paused";
            pausedAt = Date.now();
            cancelAnimationFrame(animationId);
            Audio.stopBeam();
            beamSoundPlaying = false;
            Audio.setMusicMode({ paused: true });

            pauseBtn.innerText = "▶";
            pauseBtn.classList.remove("active");
            pauseScreen.classList.remove("hidden");
            syncCombatButtons(pausedAt);
        } else if (mode === "paused") {
            const now = Date.now();
            const dt = now - pausedAt;
            if (invincibleUntil > 0) invincibleUntil += dt;
            if (tripleUntil > 0) tripleUntil += dt;
            if (rapidUntil > 0) rapidUntil += dt;
            if (shieldUntil > 0) shieldUntil += dt;
            if (waveBannerUntil > 0) waveBannerUntil += dt;
            if (lastKillTime > 0) lastKillTime += dt;
            if (bossWarningUntil > 0) bossWarningUntil += dt;
            if (breatherUntil > 0) breatherUntil += dt;
            if (specialEventUntil > 0) specialEventUntil += dt;
            if (specialEventBannerUntil > 0) specialEventBannerUntil += dt;
            if (dashCooldownUntil > 0) dashCooldownUntil += dt;
            if (beamChargeUntil > 0) beamChargeUntil += dt;
            if (beamActiveUntil > 0) beamActiveUntil += dt;
            lastShot += dt;
            lastEnemy += dt;
            lastBeamDamageTick += dt;
            enemies.forEach(e => {
                e.lastShot += dt;
                if (e.telegraphUntil > 0) e.telegraphUntil += dt;
                if (e.retreatAt > 0) e.retreatAt += dt;
            });
            enemyBullets.forEach(eb => {
                if (eb.homingUntil > 0) eb.homingUntil += dt;
            });
            if (boss) {
                boss.lastShot += dt;
                boss.lastMissileBarrage += dt;
                if (boss.missileTelegraphUntil > 0) boss.missileTelegraphUntil += dt;
                if (boss.laserPhaseUntil > 0) boss.laserPhaseUntil += dt;
            }
            Gfx.shiftTimers(dt);

            Audio.setMusicMode({ paused: false });
            if (now < beamActiveUntil && !beamSoundPlaying) {
                Audio.startBeam();
                beamSoundPlaying = true;
            }

            mode = "playing";
            pauseBtn.innerText = "⏸";
            pauseBtn.classList.add("active");
            pauseScreen.classList.add("hidden");
            syncCombatButtons(now);
            lastFrameAt = performance.now();
            loop();
        }
    }

    function toggleAutoFire() {
        autoFire = !autoFire;
        autoFireBtn.innerText = "AUTO: " + (autoFire ? "ON" : "OFF");
        autoFireBtn.classList.toggle("active", autoFire);
        syncCombatButtons(Date.now());
    }

    function toggleCRT() {
        crtEnabled = !crtEnabled;
        crtOverlay.classList.toggle("disabled", !crtEnabled);
        crtBtn.innerText = crtEnabled ? "CRT" : "CRT OFF";
        crtBtn.classList.toggle("active", crtEnabled);
    }

    function handleMusicToggle() {
        const isMuted = Audio.toggleMusic();
        musicBtn.innerText = isMuted ? "🔇 MUS" : "🎵 MUS";
        musicBtn.classList.toggle("active", !isMuted);
    }

    function handleSfxToggle() {
        const isMuted = Audio.toggleSfx();
        sfxBtn.innerText = isMuted ? "🔇 SFX" : "🔊 SFX";
        sfxBtn.classList.toggle("active", !isMuted);
    }

    // DIFFICULTY, CALLSIGN & BUTTON LISTENERS
    diffBtns.forEach(btn => {
        btn.addEventListener("click", () => setDifficulty(btn.dataset.diff));
    });

    saveCallsignBtn.addEventListener("click", () => {
        updateActiveCallsign(callsignInput.value);
        showCopyToast("SAVED!");
    });
    callsignInput.addEventListener("input", () => {
        callsignInput.value = callsignInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
    });
    callsignInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
            updateActiveCallsign(callsignInput.value);
            showCopyToast("SAVED!");
        }
    });

    shareScoreBtn.addEventListener("click", shareMissionScore);
    startBtn.addEventListener("click", startGame);
    upgradesFromTitleBtn.addEventListener("click", () => openUpgradesShop("title"));
    upgradesFromPauseBtn.addEventListener("click", () => openUpgradesShop("pause"));
    closeUpgradesBtn.addEventListener("click", closeUpgradesShop);
    homeFromPauseBtn.addEventListener("click", returnToHomePage);
    playAgainBtn.addEventListener("click", () => {
        if (activeRunEntryId !== null) {
            updateActiveCallsign(callsignInput.value);
        }
        startGame();
    });
    restartFromPauseBtn.addEventListener("click", startGame);
    resumeBtn.addEventListener("click", togglePause);
    pauseBtn.addEventListener("click", togglePause);
    autoFireBtn.addEventListener("click", toggleAutoFire);
    musicBtn.addEventListener("click", handleMusicToggle);
    sfxBtn.addEventListener("click", handleSfxToggle);
    crtBtn.addEventListener("click", toggleCRT);

    dashBtn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        Audio.init();
        triggerPhaseDash(0);
    });

    beamBtn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        Audio.init();
        triggerOverdriveBeam();
    });

    mobileFireBtn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        Audio.init();
        keys["fire"] = true;
    });
    function releaseMobileFire(e) {
        e.preventDefault();
        keys["fire"] = false;
    }
    mobileFireBtn.addEventListener("pointerup", releaseMobileFire);
    mobileFireBtn.addEventListener("pointercancel", releaseMobileFire);
    mobileFireBtn.addEventListener("lostpointercapture", releaseMobileFire);

    // FULL 2D CANVAS MOUSE & TOUCH DRAG CONTROLS (LOWER 60% OF CANVAS)
    function moveShipToClientPos(clientX, clientY) {
        if (mode !== "playing" || !player) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = W / rect.width;
        const scaleY = H / rect.height;
        const canvasX = (clientX - rect.left) * scaleX;
        const canvasY = (clientY - rect.top) * scaleY;

        const nextX = Math.max(0, Math.min(W - player.width, canvasX - player.width / 2));
        const nextY = Math.max(PLAYER_MIN_Y, Math.min(PLAYER_MAX_Y, canvasY - player.height / 2));

        const deltaX = nextX - player.x;
        if (Math.abs(deltaX) > 1.5) {
            player.lastDir = deltaX > 0 ? 1 : -1;
        }
        player.dragTilt = Math.max(-1, Math.min(1, deltaX * 0.14));
        player.x = nextX;
        player.y = nextY;
    }

    canvas.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        Audio.init();
        dragging = true;
        if (canvas.setPointerCapture) {
            canvas.setPointerCapture(e.pointerId);
        }
        moveShipToClientPos(e.clientX, e.clientY);
    });

    canvas.addEventListener("pointermove", function (e) {
        if (dragging || e.pointerType === "mouse") {
            moveShipToClientPos(e.clientX, e.clientY);
        }
    });

    function stopDrag(e) {
        dragging = false;
        if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
        }
    }

    canvas.addEventListener("pointerup", stopDrag);
    canvas.addEventListener("pointercancel", stopDrag);

    // KEYBOARD CONTROLS (2D WASD + ARROWS + ABILITIES)
    document.addEventListener("keydown", function (e) {
        if (document.activeElement === callsignInput) return;

        Audio.init();

        if (
            e.code === "ArrowLeft" ||
            e.code === "ArrowRight" ||
            e.code === "ArrowUp" ||
            e.code === "ArrowDown" ||
            e.code === "Space"
        ) {
            e.preventDefault();
        }

        if (e.key === "p" || e.key === "P" || e.key === "Escape") {
            if (!upgradesScreen.classList.contains("hidden")) {
                if (!e.repeat && e.key === "Escape") {
                    e.preventDefault();
                    closeUpgradesShop();
                }
                return;
            }
            if (!e.repeat && (mode === "playing" || mode === "paused")) {
                e.preventDefault();
                togglePause();
            }
            return;
        }

        if (e.repeat) return;

        if (e.key === "e" || e.key === "E") {
            triggerOverdriveBeam();
            return;
        }

        if (e.key === "Shift") {
            if (keys["Space"] && overdrive >= 100) {
                triggerOverdriveBeam();
            } else {
                triggerPhaseDash(0);
            }
            keys["Shift"] = true;
            return;
        }

        if (e.code === "Space") {
            if (keys["Shift"] && overdrive >= 100) {
                triggerOverdriveBeam();
                return;
            }
            keys["Space"] = true;
            return;
        }

        if (e.code === "ArrowLeft" || e.key === "a" || e.key === "A") {
            const now = Date.now();
            if (lastTapDir === -1 && now - lastTapTime <= DOUBLE_TAP_MS) {
                triggerPhaseDash(-1);
                lastTapDir = 0;
            } else {
                lastTapDir = -1;
                lastTapTime = now;
            }
        } else if (e.code === "ArrowRight" || e.key === "d" || e.key === "D") {
            const now = Date.now();
            if (lastTapDir === 1 && now - lastTapTime <= DOUBLE_TAP_MS) {
                triggerPhaseDash(1);
                lastTapDir = 0;
            } else {
                lastTapDir = 1;
                lastTapTime = now;
            }
        }

        keys[e.code === "Space" ? "Space" : e.key] = true;
    });

    document.addEventListener("keyup", function (e) {
        if (e.key === "Shift") {
            keys["Shift"] = false;
            return;
        }
        keys[e.code === "Space" ? "Space" : e.key] = false;
    });

    // START LIVE ATTRACT MODE ON LOAD
    loop();
})();
