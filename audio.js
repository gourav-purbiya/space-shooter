window.SpaceAudio = (function () {
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
        (typeof window !== "undefined" && window.innerWidth < 768);

    let audioCtx = null;
    let sfxMuted = false;
    let musicMuted = false;
    let wavPreloaded = false;
    let lastLaserAt = 0;
    let lastGrazeAt = 0;
    let lastSmallExplosionAt = 0;

    // Music state & HTML5 Audio tracks (works cleanly on file:// and HTTP)
    let musicPlaying = false;
    let isBossTheme = false;
    let isPausedState = false;

    function makeAudio(src, volume, loop = false) {
        const audio = new Audio(src);
        audio.preload = "auto";
        audio.volume = volume;
        audio.loop = loop;
        return audio;
    }

    function createPool(src, size, volume) {
        const items = [];
        for (let i = 0; i < size; i++) {
            items.push(makeAudio(src, volume, false));
        }
        return { items, idx: 0 };
    }

    function playPool(pool) {
        if (sfxMuted || !pool || pool.items.length === 0) return;
        const a = pool.items[pool.idx];
        pool.idx = (pool.idx + 1) % pool.items.length;
        try {
            a.pause();
            a.currentTime = 0;
            const p = a.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
        } catch (e) {}
    }

    const bgmCombat = makeAudio("assets/audio/bgm_combat.wav", 0.45, true);
    const bgmBoss = makeAudio("assets/audio/bgm_boss.wav", 0.50, true);

    const explosionPool = createPool("assets/audio/sfx_explosion.wav", 5, 0.55);
    const bossExplosionPool = createPool("assets/audio/sfx_boss_explosion.wav", 2, 0.85);
    const bossHornPool = createPool("assets/audio/sfx_boss_horn.wav", 2, 0.75);
    const dashPool = createPool("assets/audio/sfx_dash.wav", 2, 0.60);
    const grazePool = createPool("assets/audio/sfx_graze.wav", 4, 0.50);

    // Web Audio context for auxiliary tactical UI / Hyper-Beam effects
    let noiseBuffer = null;
    let beamNodes = null;

    function ensureNoiseBuffer() {
        if (!audioCtx || noiseBuffer) return;
        const size = audioCtx.sampleRate;
        noiseBuffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < size; i++) {
            data[i] = Math.random() * 2 - 1;
        }
    }

    function preloadAll() {
        if (wavPreloaded) return;
        wavPreloaded = true;
        try {
            if (bgmCombat.readyState === 0) bgmCombat.load();
            if (bgmBoss.readyState === 0) bgmBoss.load();
        } catch (e) {}

        const pools = [explosionPool, bossExplosionPool, bossHornPool, dashPool, grazePool];
        pools.forEach(pool => {
            pool.items.forEach(item => {
                try {
                    if (item.readyState === 0) item.load();
                    const origVol = item.volume;
                    item.volume = 0;
                    const p = item.play();
                    if (p && typeof p.then === "function") {
                        p.then(() => {
                            try {
                                item.pause();
                                item.currentTime = 0;
                                item.volume = origVol;
                            } catch (e) {}
                        }).catch(() => {
                            item.volume = origVol;
                        });
                    } else {
                        item.volume = origVol;
                    }
                } catch (e) {}
            });
        });
    }

    function init() {
        try {
            if (!audioCtx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    audioCtx = new AudioCtx();
                }
            }
            if (audioCtx && audioCtx.state === "suspended") {
                audioCtx.resume().catch(() => {});
            }
            if (audioCtx) {
                ensureNoiseBuffer();
            }
            preloadAll();
        } catch (e) {
            // Ignore audio initialization errors
        }
    }

    function syncMusicPlayback() {
        bgmCombat.muted = musicMuted;
        bgmBoss.muted = musicMuted;

        if (!musicPlaying || musicMuted || isPausedState) {
            try { bgmCombat.pause(); } catch (e) {}
            try { bgmBoss.pause(); } catch (e) {}
            return;
        }

        const activeTrack = isBossTheme ? bgmBoss : bgmCombat;
        const inactiveTrack = isBossTheme ? bgmCombat : bgmBoss;

        try {
            inactiveTrack.pause();
            inactiveTrack.currentTime = 0;
        } catch (e) {}

        try {
            const p = activeTrack.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
        } catch (e) {}
    }

    function toggleMusic() {
        musicMuted = !musicMuted;
        if (!musicMuted) init();
        syncMusicPlayback();
        return musicMuted;
    }

    function toggleSfx() {
        sfxMuted = !sfxMuted;
        if (!sfxMuted) init();
        if (sfxMuted) stopBeam();
        return sfxMuted;
    }

    function isMusicMuted() { return musicMuted; }
    function isSfxMuted() { return sfxMuted; }

    function setMusicMode(opts) {
        if (!opts) return;
        if (opts.boss !== undefined) isBossTheme = Boolean(opts.boss);
        if (opts.paused !== undefined) isPausedState = Boolean(opts.paused);
        syncMusicPlayback();
    }

    function startMusic() {
        init();
        musicPlaying = true;
        isPausedState = false;
        syncMusicPlayback();
    }

    function stopMusic() {
        musicPlaying = false;
        isBossTheme = false;
        isPausedState = false;
        try {
            bgmCombat.pause();
            bgmCombat.currentTime = 0;
        } catch (e) {}
        try {
            bgmBoss.pause();
            bgmBoss.currentTime = 0;
        } catch (e) {}
        stopBeam();
    }

    // Player Laser (crisp synthesized arcade laser) & HTML5 .wav SFX Playback
    function playLaser() {
        if (sfxMuted || !audioCtx) return;
        const ts = Date.now();
        if (isMobile && ts - lastLaserAt < 130) return;
        lastLaserAt = ts;

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = "square";
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);

        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.115);
    }

    function playDash() {
        playPool(dashPool);
    }

    function playExplosion(big = false) {
        if (!big && isMobile) {
            const ts = Date.now();
            if (ts - lastSmallExplosionAt < 75) return;
            lastSmallExplosionAt = ts;
        }
        playPool(big ? bossExplosionPool : explosionPool);
    }

    function playBossExplosion() {
        playPool(bossExplosionPool);
    }

    function playBossHorn() {
        playPool(bossHornPool);
    }

    function playGraze() {
        if (isMobile) {
            const ts = Date.now();
            if (ts - lastGrazeAt < 140) return;
            lastGrazeAt = ts;
        }
        playPool(grazePool);
    }

    // Auxiliary Synth SFX (Beam, Damage Hit, Powerups, Achievements, UI)
    function playBeamCharge() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(1250, now + 0.2);

        gain.gain.setValueAtTime(0.02, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
    }

    function startBeam() {
        if (sfxMuted || !audioCtx || beamNodes) return;
        ensureNoiseBuffer();
        const now = audioCtx.currentTime;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(750, now);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.05);

        const osc1 = audioCtx.createOscillator();
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(58, now);

        const osc2 = audioCtx.createOscillator();
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(116.8, now);

        let noise = null;
        if (noiseBuffer) {
            noise = audioCtx.createBufferSource();
            noise.buffer = noiseBuffer;
            noise.loop = true;
            const nGain = audioCtx.createGain();
            nGain.gain.value = 0.28;
            noise.connect(nGain);
            nGain.connect(filter);
            noise.start(now);
        }

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        osc1.start(now);
        osc2.start(now);

        beamNodes = { osc1, osc2, noise, gain };
    }

    function stopBeam() {
        if (!beamNodes || !audioCtx) return;
        const nodes = beamNodes;
        beamNodes = null;
        const now = audioCtx.currentTime;
        try {
            nodes.gain.gain.setTargetAtTime(0.0001, now, 0.03);
            setTimeout(() => {
                try { nodes.osc1.stop(); } catch (e) {}
                try { nodes.osc2.stop(); } catch (e) {}
                if (nodes.noise) {
                    try { nodes.noise.stop(); } catch (e) {}
                }
            }, 80);
        } catch (e) {}
    }

    function playHit() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.linearRampToValueAtTime(85, now + 0.22);

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    function playDeflect() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(1250, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.06);

        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.065);
    }

    function playPowerUp() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];

        notes.forEach((freq, idx) => {
            const start = now + idx * 0.055;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.09, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(start);
            osc.stop(start + 0.115);
        });
    }

    function playGameOver() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const notes = [440, 370, 311, 220];

        notes.forEach((freq, idx) => {
            const start = now + idx * 0.14;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = "square";
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.08, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);

            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(start);
            osc.stop(start + 0.135);
        });
    }

    function playAchievement() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const notes = [659.25, 987.77, 1318.5];

        notes.forEach((freq, idx) => {
            const start = now + idx * 0.065;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.08, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(start);
            osc.stop(start + 0.145);
        });
    }

    function playMissileLaunch() {
        if (sfxMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);

        gain.gain.setValueAtTime(0.032, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    return {
        init,
        toggleMusic,
        toggleSfx,
        isMusicMuted,
        isSfxMuted,
        startMusic,
        stopMusic,
        setMusicMode,
        playLaser,
        playDash,
        playBeamCharge,
        startBeam,
        stopBeam,
        playExplosion,
        playBossExplosion,
        playBossHorn,
        playHit,
        playDeflect,
        playPowerUp,
        playAchievement,
        playMissileLaunch,
        playGraze,
        playGameOver
    };
})();
