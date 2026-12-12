package me.eldodebug.soar.management.remote.news;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import me.eldodebug.soar.utils.JsonUtils;
import me.eldodebug.soar.utils.Multithreading;
import me.eldodebug.soar.utils.network.HttpUtils;

import java.util.Iterator;
import java.util.concurrent.CopyOnWriteArrayList;

public class NewsManager {

	private final CopyOnWriteArrayList<News> news = new CopyOnWriteArrayList<News>();
	
	public NewsManager() {
		// Offline mode: external news endpoint disabled.
	}
	
	private void loadNews() {
		// Intentionally left empty to avoid external HTTP requests.
	}

	public CopyOnWriteArrayList<News> getNews() {
		return news;
	}
}
