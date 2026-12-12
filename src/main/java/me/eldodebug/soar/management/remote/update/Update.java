package me.eldodebug.soar.management.remote.update;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import com.google.gson.Gson;
import com.google.gson.JsonObject;

import me.eldodebug.soar.Glide;
import me.eldodebug.soar.ZyloshConfig;
import me.eldodebug.soar.utils.JsonUtils;
import me.eldodebug.soar.utils.Multithreading;

public class Update {

	private String updateLink = "https://github.com/" + ZyloshConfig.GITHUB_REPO + "/releases";
	private String updateVersionString = ZyloshConfig.CLIENT_VERSION;
	private int updateBuildID = 1000;
	private boolean discontinued = false;
	private boolean soar8Released = false;

	public void setUpdateLink(String in) {
		this.updateLink = in;
	}

	public String getUpdateLink() {
		return updateLink;
	}

	public void setVersionString(String in) {
		this.updateVersionString = in;
	}

	public String getVersionString() {
		return updateVersionString;
	}

	public void setBuildID(int in) {
		this.updateBuildID = in;
	}

	public int getBuildID() {
		return updateBuildID;
	}

	public void setDiscontinued(boolean in) {
		this.discontinued = in;
	}

	public boolean getDiscontinued() {
		return discontinued;
	}

	public void setSoar8Released(boolean in) {
		this.soar8Released = in;
	}

	public boolean getSoar8Released() {
		return soar8Released;
	}

	public void check() {
		if (!ZyloshConfig.CHECK_FOR_UPDATES) {
			return;
		}
		try {
			Multithreading.runAsync(this::checkUpdates);
		} catch (Exception ignored) {}
	}

	public void checkForUpdates() {
		Glide g = Glide.getInstance();
		g.setUpdateNeeded(isNewerVersion(this.updateVersionString, g.getVersion()));
		g.setSoar8Released(false);
	}

	private void checkUpdates() {
		HttpURLConnection conn = null;
		try {
			URL url = new URL("https://api.github.com/repos/" + ZyloshConfig.GITHUB_REPO + "/releases/latest");
			conn = (HttpURLConnection) url.openConnection();
			conn.setRequestMethod("GET");
			conn.setConnectTimeout(4000);
			conn.setReadTimeout(4000);
			conn.setRequestProperty("Accept", "application/vnd.github+json");
			conn.setRequestProperty("User-Agent", "ZyloshClient/" + ZyloshConfig.CLIENT_VERSION);

			if (conn.getResponseCode() != 200) {
				return;
			}

			StringBuilder sb = new StringBuilder();
			try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
				String line;
				while ((line = reader.readLine()) != null) {
					sb.append(line);
				}
			}

			JsonObject json = new Gson().fromJson(sb.toString(), JsonObject.class);
			if (json == null) {
				return;
			}

			String tag = JsonUtils.getStringProperty(json, "tag_name", "");
			String htmlUrl = JsonUtils.getStringProperty(json, "html_url", "");
			if (tag == null || tag.isEmpty()) {
				return;
			}

			String cleanTag = tag.startsWith("v") || tag.startsWith("V") ? tag.substring(1) : tag;
			setVersionString(cleanTag);
			if (htmlUrl != null && !htmlUrl.isEmpty()) {
				setUpdateLink(htmlUrl);
			}
			checkForUpdates();
		} catch (Exception ignored) {
			// Offline or rate-limited: fail silently without blocking startup.
		} finally {
			if (conn != null) {
				conn.disconnect();
			}
		}
	}

	private static boolean isNewerVersion(String remote, String current) {
		if (remote == null || current == null) {
			return false;
		}
		String[] rParts = remote.split("\\.");
		String[] cParts = current.split("\\.");
		int len = Math.max(rParts.length, cParts.length);
		for (int i = 0; i < len; i++) {
			int r = i < rParts.length ? parseIntSafe(rParts[i]) : 0;
			int c = i < cParts.length ? parseIntSafe(cParts[i]) : 0;
			if (r > c) {
				return true;
			}
			if (r < c) {
				return false;
			}
		}
		return false;
	}

	private static int parseIntSafe(String s) {
		try {
			return Integer.parseInt(s.replaceAll("[^0-9]", ""));
		} catch (Exception e) {
			return 0;
		}
	}
}
