# 🚀 Space Shooter — Neon Arcade Edition

A fast-paced neon cyberpunk 2D arcade space shooter built with HTML5 Canvas, JavaScript, and CSS. Battle waves of enemy ships, dodge incoming missile salvos, take down escalating bosses at the end of every wave, earn **Rupees (`₹`)**, and upgrade your ship for deeper runs.

## ✨ Features

* **Dogfight & Missile Combat:** Enemy ships fire distinct projectiles and missiles—your hull only takes damage when hit by enemy missiles/projectiles (enemies flying past the bottom do not cost lives).
* **Near-Miss "Graze" & Phase Dash:** Weave close to incoming missiles to trigger **Graze** sparks and charge Overdrive, or use **Phase Dash** with invincibility frames and holographic afterimages.
* **Boss Fight Every Wave:** Every wave culminates in a boss encounter with escalating difficulty, attack patterns, and an enraged phase.
* **Rupees (`₹`) Economy & Upgrades:** Earn `₹` from destroyed ships and bosses (saved locally in `localStorage`) to buy ship upgrades and unlockables.
* **Arcade Polish:** High-DPI canvas rendering, optional **CRT** scanline filter, **Auto-Fire** toggle, keyboard + touch/mouse controls, pause menu with **Home Page** return, and a save-reset option.
* **Dark Synthwave & Sci-Fi Audio:** Supports custom `.wav` music and sound effects in `assets/audio/` with separate **Music (`MUS`)** and **SFX** toggles.

## 🎮 Controls

* **Move:** `Arrow Keys` / `WASD`, or drag on the canvas with mouse/touch (plus on-screen left/right buttons)
* **Shoot:** `Space` or **Auto-Fire** (`AUTO: ON/OFF`)
* **Phase Dash:** `Shift` or on-screen `DASH` button
* **Overdrive Beam:** `E` or on-screen `BEAM` button (when charged)
* **Pause:** `P` or `Esc`

## 📁 Project Structure

```text
├── index.html
├── style.css
├── *.js                  # Game loop, rendering, audio, and progression scripts
└── assets/
    ├── bg.png            # Deep-space background
    ├── player.png
    ├── scout.png
    ├── zigzagger.png
    ├── shooter.png
    ├── tank.png
    ├── boss_1.png
    ├── boss_2.png
    ├── boss_3.png
    ├── boss_4.png
    └── audio/
        ├── bgm_combat.wav
        ├── bgm_boss.wav
        ├── sfx_boss_horn.wav
        ├── sfx_boss_explosion.wav
        ├── sfx_explosion.wav
        ├── sfx_dash.wav
        ├── sfx_graze.wav
        └── sfx_laser.wav
