package me.eldodebug.soar.management.remote.update;

import com.google.gson.JsonObject;
import me.eldodebug.soar.Glide;
import me.eldodebug.soar.utils.JsonUtils;
import me.eldodebug.soar.utils.Multithreading;
import me.eldodebug.soar.utils.network.HttpUtils;

public class Update {

    String updateLink = "";
    String updateVersionString = "1.0.0";
    int updateBuildID = 0;
    boolean discontinued = false;
    boolean soar8Released = false;

    public void setUpdateLink(String in){
        this.updateLink = in;
    }
    public String getUpdateLink(){
        return updateLink;
    }

    public void setVersionString(String in){
        this.updateVersionString = in;
    }
    public String getVersionString(){
        return updateVersionString;
    }

    public void setBuildID(int in){this.updateBuildID = in;}
    public int getBuildID(){
        return updateBuildID;
    }

    public void setDiscontinued(boolean in){
        this.discontinued = in;
    }
    public boolean getDiscontinued(){
        return discontinued;
    }

    public void setSoar8Released(boolean in){
        this.soar8Released = in;
    }
    public boolean getSoar8Released() {return soar8Released;}


    public void check(){
        // Offline mode: external update check disabled.
    }

    public void checkForUpdates(){
        Glide g = Glide.getInstance();
        g.setUpdateNeeded(false);
        g.setSoar8Released(false);
    }

    private void checkUpdates() {
        // Intentionally left empty to avoid external HTTP requests.
    }

}
