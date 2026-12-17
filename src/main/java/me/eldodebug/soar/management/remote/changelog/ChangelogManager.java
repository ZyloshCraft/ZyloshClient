package me.eldodebug.soar.management.remote.changelog;

import java.net.UnknownHostException;
import java.util.Iterator;
import java.util.concurrent.CopyOnWriteArrayList;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import me.eldodebug.soar.Glide;
import me.eldodebug.soar.logger.GlideLogger;
import me.eldodebug.soar.utils.JsonUtils;
import me.eldodebug.soar.utils.Multithreading;
import me.eldodebug.soar.utils.network.HttpUtils;

public class ChangelogManager {

	private CopyOnWriteArrayList<Changelog> changelogs = new CopyOnWriteArrayList<Changelog>();

	public ChangelogManager() {
		loadChangelog();
	}
	
	private void loadChangelog() {
		changelogs.add(new Changelog("v1.0.8: Launch with javaw.exe & Minecraft 1.8.9 window title for Medal.tv / OBS detection", ChangelogType.FIXED));
		changelogs.add(new Changelog("v1.0.7: Fixed screenshot clipboard copy & Windows .exe installer launch on update", ChangelogType.FIXED));
		changelogs.add(new Changelog("v1.0.6: Redesigned launcher Settings page with clean Runtime, Display & Maintenance sections", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.5: Launcher Drag & Drop Packs, Screenshots gallery, Crash Diagnosis, Accent Theme & .zip Backup", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.4: Anchored Account Popover sliding out from the avatar head", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.3: Resource Packs § color parsing, pack.png icons, search & Enabled/All filter", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.3: Launcher total playtime tracker, sidebar hover tooltips & expandable rail", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.2: Automatic launcher .exe self-update & installer launch from GitHub Releases", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.2: Fixed version badge display when a newer launcher is installed", ChangelogType.FIXED));
		changelogs.add(new Changelog("v1.0.1: Added live progress bar on the startup splash screen", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.1: Launcher auto-update on startup, Settings update/cache controls & presets", ChangelogType.ADDED));
		changelogs.add(new Changelog("v1.0.1: Startup animations and enhanced tab transitions in Launcher", ChangelogType.ADDED));
		changelogs.add(new Changelog("Added 3D Cosmetics: Wings, Halo, and Bandana + Animated Zylosh Pulse cape", ChangelogType.ADDED));
		changelogs.add(new Changelog("Added Lesbian, Pansexual, and Progress Pride capes + Zylosh signature cape", ChangelogType.ADDED));
		changelogs.add(new Changelog("Added 1-Click Profile Export/Import (clipboard), HitBox fill, and 3 Mocha backgrounds", ChangelogType.ADDED));
		changelogs.add(new Changelog("Launcher: Multi-account switcher, Packs & Profiles manager, live download progress, and Windows .exe installer", ChangelogType.ADDED));
		changelogs.add(new Changelog("Fixed cosmetic cape persistence across restarts", ChangelogType.FIXED));
	}

	public CopyOnWriteArrayList<Changelog> getChangelogs() {
		return changelogs;
	}
}
