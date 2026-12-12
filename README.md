<div align="center">

# ZyloshClient

**Minecraft 1.8.9 PvP Client** — Lightweight, minimalist, and 100% offline.

![Minecraft](https://img.shields.io/badge/Minecraft-1.8.9-4E9A06?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.0.0-89B4FA?style=flat-square)
![Java](https://img.shields.io/badge/Java-8-ED8B00?style=flat-square)
![License](https://img.shields.io/badge/License-GPL--3.0-CBA6F7?style=flat-square)

</div>

---

## Overview

**ZyloshClient (v1.0.0)** is a custom Minecraft **1.8.9** PvP client built on the **GlideClient / SoarClient** architecture (ForgeGradle, Mixins, LWJGL3 & NanoVG).

- **Minimalist Dark Theme**: Clean dark palette enabled by default (`#11111B` / `#1E1E2E`, text `#CDD6F4`, accent `#89B4FA` → `#CBA6F7`).
- **Offline-First & Zero Telemetry**: All external API calls (changelogs, news, blacklists, update checks, and Discord invite stats) are disabled for instant startup with zero network exceptions.
- **Unrestricted FPS Defaults**: VSync is disabled by default (`enableVsync = false`) and the framerate cap defaults to Unlimited (`260`).
- **Isolated Storage**: Profiles, screenshots, and cache are stored in `.minecraft/zyloshclient`.

---

## Key Features

- **NanoVG User Interface**: Smooth ClickGUI, animations, and an integrated HUD editor.
- **Customizable HUD**: Free positioning, multiple HUD themes, and local profile management.
- **PvP & QoL Mods**: Keystrokes, CPS, ToggleSprint, Freelook, 1.7 Animations, Waypoints, Crosshair, Motion Blur, Sound Subtitles, and more.
- **Configurable Discord RPC**: Isolated `DISCORD_APP_ID` constant in `me.eldodebug.soar.ZyloshConfig`.

---

## Building & Running

### Prerequisites
- **JDK 8** (required by ForgeGradle 2.1 / Minecraft 1.8.9)

### Build the `.jar`

```bash
# Windows
.\gradlew.bat build

# Linux / macOS
./gradlew build
```

The compiled artifact is output to `build/libs/ZyloshClient-1.0.0.jar`.

### Run in Development

```bash
.\gradlew.bat runClient
```

### Manual Launch (Tweaker Argument)

```text
--tweakClass me.eldodebug.soar.injection.mixin.GlideTweaker
```

---

## Credits & Acknowledgments

ZyloshClient is a fork and rebrand built upon the open-source work of:
- **[GlideClient](https://github.com/GlideClient/client)** — Base 1.8.9 client fork, LWJGL3 integration, and fixes.
- **SoarClient** (`eldodebug`) — Original client architecture, NanoVG UI framework, and mod suite.

---

## License

This project is licensed under the **[GNU General Public License v3.0 (GPL-3.0)](LICENSE)**.
