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
		changelogs.add(new Changelog("Fixed cosmetic cape persistence across restarts", ChangelogType.FIXED));
		changelogs.add(new Changelog("Added 6 Pride Flag capes (Non-Binary, Genderfluid, Aroace, Aromantic, Asexual, Bisexual)", ChangelogType.ADDED));
		changelogs.add(new Changelog("Redesigned Launcher with Catppuccin Mocha UI, persistent Microsoft auth, and extra launch options", ChangelogType.ADDED));
		changelogs.add(new Changelog("Catppuccin Mocha dark theme enabled by default (#11111B / #1E1E2E)", ChangelogType.ADDED));
		changelogs.add(new Changelog("Disabled VSync and unlocked default framerate cap (260 / Unlimited)", ChangelogType.FIXED));
		changelogs.add(new Changelog("Offline-first startup with zero external telemetry", ChangelogType.FIXED));
	}

	public CopyOnWriteArrayList<Changelog> getChangelogs() {
		return changelogs;
	}
}
