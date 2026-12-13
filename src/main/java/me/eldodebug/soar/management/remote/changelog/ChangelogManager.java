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
		changelogs.add(new Changelog("Launcher: directional tab animations & graceful GitHub Releases fallback", ChangelogType.ADDED));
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
