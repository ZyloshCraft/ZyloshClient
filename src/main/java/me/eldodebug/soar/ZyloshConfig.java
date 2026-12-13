package me.eldodebug.soar;

/**
 * Central configuration constants for ZyloshClient.
 */
public final class ZyloshConfig {

	public static final String CLIENT_NAME = "ZyloshClient";
	public static final String CLIENT_VERSION = "1.0.3";
	public static final String GITHUB_REPO = "ZyloshCraft/ZyloshClient";
	public static final boolean CHECK_FOR_UPDATES = true;

	/**
	 * Replace with your Discord Application ID to enable Discord Rich Presence.
	 * Set to 0L to disable IPC connection attempts.
	 */
	public static final long DISCORD_APP_ID = 0L;

	/**
	 * Optional Discord invite URL opened from the Home menu button.
	 * Leave empty to disable opening an external browser link.
	 */
	public static final String DISCORD_INVITE_URL = "";

	private ZyloshConfig() {}
}
