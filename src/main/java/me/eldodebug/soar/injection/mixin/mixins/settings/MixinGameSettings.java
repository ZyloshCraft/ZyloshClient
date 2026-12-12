package me.eldodebug.soar.injection.mixin.mixins.settings;

import java.io.File;

import org.lwjgl.input.Keyboard;
import org.lwjgl.input.Mouse;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Overwrite;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

import net.minecraft.client.Minecraft;
import net.minecraft.client.settings.GameSettings;
import net.minecraft.client.settings.KeyBinding;

@Mixin(GameSettings.class)
public class MixinGameSettings {

    @Shadow
    public int limitFramerate;

    @Shadow
    public boolean enableVsync;

    @Shadow
    private File optionsFile;

    @Inject(method = "<init>(Lnet/minecraft/client/Minecraft;Ljava/io/File;)V", at = @At("RETURN"))
    private void setDefaultFrameSettings(Minecraft mcIn, File optionsFile, CallbackInfo ci) {
        if (this.optionsFile == null || !this.optionsFile.exists()) {
            this.enableVsync = false;
            this.limitFramerate = 260;
        }
    }

    @Inject(method = "<init>()V", at = @At("RETURN"))
    private void setDefaultFrameSettingsNoArg(CallbackInfo ci) {
        this.enableVsync = false;
        this.limitFramerate = 260;
    }

    @Overwrite
    public static boolean isKeyDown(KeyBinding key) {
    	
        int keyCode = key.getKeyCode();
        
        if (keyCode != 0 && keyCode < 256) {
            return keyCode < 0 ? Mouse.isButtonDown(keyCode + 100) : Keyboard.isKeyDown(keyCode);
        } else {
            return false;
        }
    }
}
