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
		loadNews();
	}
	
	private void loadNews() {
		news.add(new News(
			"Bienvenue sur ZyloshClient",
			"Client PvP 1.8.9 personnalisé",
			"Profitez d'une interface sombre minimaliste, de mods PvP optimisés et d'un démarrage hors-ligne instantané sans télémétrie."
		));
	}

	public CopyOnWriteArrayList<News> getNews() {
		return news;
	}
}
