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
		changelogs.add(new Changelog("ZyloshClient v1.0.0: full UI, logo, and metadata rebrand", ChangelogType.ADDED));
		changelogs.add(new Changelog("New minimalist dark theme enabled by default (#11111B / #1E1E2E)", ChangelogType.ADDED));
		changelogs.add(new Changelog("Offline mode: removed external network requests on startup", ChangelogType.FIXED));
		changelogs.add(new Changelog("Disabled VSync and unlocked default framerate cap (260 / Unlimited)", ChangelogType.FIXED));
	}

	public CopyOnWriteArrayList<Changelog> getChangelogs() {
		return changelogs;
	}
}
