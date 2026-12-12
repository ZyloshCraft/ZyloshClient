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
		changelogs.add(new Changelog("ZyloshClient v1.0.0 : rebranding complet de l'interface et des métadonnées", ChangelogType.ADDED));
		changelogs.add(new Changelog("Nouveau thème sombre minimaliste par défaut (#11111B / #1E1E2E)", ChangelogType.ADDED));
		changelogs.add(new Changelog("Mode hors-ligne : suppression des requêtes réseau externes au démarrage", ChangelogType.FIXED));
	}

	public CopyOnWriteArrayList<Changelog> getChangelogs() {
		return changelogs;
	}
}
