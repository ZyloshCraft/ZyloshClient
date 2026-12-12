package me.eldodebug.soar.management.remote.blacklists;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import me.eldodebug.soar.utils.JsonUtils;
import me.eldodebug.soar.utils.Multithreading;
import me.eldodebug.soar.utils.network.HttpUtils;

import java.util.concurrent.CopyOnWriteArrayList;

public class BlacklistManager {

	private final CopyOnWriteArrayList<Server> blacklist = new CopyOnWriteArrayList<>();
	
	public BlacklistManager() {
		check();
	}

	public void check(){
		// Offline mode: external blacklist endpoint disabled.
	}

	private void loadBlacklists() {
		// Intentionally left empty to avoid external HTTP requests.
	}

	public CopyOnWriteArrayList<Server> getBlacklist() {
		return blacklist;
	}
}
