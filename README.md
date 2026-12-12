<div align="center">

# ZyloshClient

**Client PvP Minecraft 1.8.9** — Léger, minimaliste et 100 % hors-ligne.

![Minecraft](https://img.shields.io/badge/Minecraft-1.8.9-4E9A06?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.0.0-89B4FA?style=flat-square)
![Java](https://img.shields.io/badge/Java-8-ED8B00?style=flat-square)
![License](https://img.shields.io/badge/License-GPL--3.0-CBA6F7?style=flat-square)

</div>

---

## Présentation

**ZyloshClient (v1.0.0)** est un client PvP pour Minecraft **1.8.9** basé sur l'architecture de **GlideClient / SoarClient** (ForgeGradle, Mixins, LWJGL3 & NanoVG).

- **Thème sombre minimaliste** : palette sombre par défaut (`#11111B` / `#1E1E2E`, texte `#CDD6F4`, accent `#89B4FA` → `#CBA6F7`).
- **Mode hors-ligne natif** : aucune requête réseau vers des serveurs tiers de télémétrie, de news ou de mise à jour au démarrage.
- **Configuration isolée** : profils, captures d'écran et cache stockés dans `.minecraft/zyloshclient`.

---

## Fonctionnalités principales

- **Interface NanoVG fluide** : ClickGUI moderne, animations soignées et éditeur de HUD intégré.
- **HUD personnalisable** : positionnement libre, thèmes d'affichage et profils sauvegardés localement.
- **Mods PvP & QoL** : Keystrokes, CPS, ToggleSprint, Freelook, Animations 1.7, Waypoints, Crosshair, Motion Blur, Sound Subtitles, etc.
- **Discord Rich Presence configurable** : identifiant isolé dans `ZyloshConfig.DISCORD_APP_ID` (`me.eldodebug.soar.ZyloshConfig`).

---

## Compilation & Lancement

### Prérequis
- **JDK 8** (obligatoire pour ForgeGradle 2.1 / Minecraft 1.8.9)

### Compiler le `.jar`

```bash
# Windows
.\gradlew.bat build

# Linux / macOS
./gradlew build
```

Le fichier compilé est généré dans `build/libs/ZyloshClient-1.0.0.jar`.

### Lancer en développement

```bash
.\gradlew.bat runClient
```

### Lancement manuel (argument JVM / Tweaker)

```text
--tweakClass me.eldodebug.soar.injection.mixin.GlideTweaker
```

---

## Crédits & Licence

- Basé sur les travaux open-source de **GlideClient** et **SoarClient** (`eldodebug`).
- Distribué sous licence **[GPL-3.0](LICENSE)**.
