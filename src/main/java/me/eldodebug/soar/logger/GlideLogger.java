package me.eldodebug.soar.logger;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

public class GlideLogger {
	
    public static final Logger logger = LogManager.getLogger("ZyloshClient");
    
    public static void info(String message) {
    	logger.info("[ZC/INFO] " + message);
    }
    
    public static void warn(String message) {
    	logger.warn("[ZC/WARN] " + message);
    }

    public static void error(String message) {
    	logger.error("[ZC/ERROR] " + message);
    }
    
    public static void error(String message, Exception e) {
    	logger.error("[ZC/ERROR] " + message, e);
    }

	public static Logger getLogger() {
		return logger;
	}
}
