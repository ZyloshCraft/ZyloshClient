package me.eldodebug.soar.management.mods.impl;

import java.awt.Color;

import me.eldodebug.soar.Glide;
import me.eldodebug.soar.management.language.TranslateText;
import me.eldodebug.soar.management.mods.Mod;
import me.eldodebug.soar.management.mods.ModCategory;
import me.eldodebug.soar.management.mods.settings.impl.BooleanSetting;
import me.eldodebug.soar.management.mods.settings.impl.ColorSetting;
import me.eldodebug.soar.management.mods.settings.impl.NumberSetting;

public class HaloMod extends Mod {

	private static HaloMod instance;

	private BooleanSetting accentSyncSetting = new BooleanSetting(TranslateText.ACCENT_SYNC, this, false);
	private ColorSetting colorSetting = new ColorSetting(TranslateText.COLOR, this, new Color(249, 226, 175), false);
	private NumberSetting scaleSetting = new NumberSetting(TranslateText.SCALE, this, 1.0, 0.6, 1.5, false);

	public HaloMod() {
		super(TranslateText.HALO, TranslateText.HALO_DESCRIPTION, ModCategory.PLAYER);
		instance = this;
	}

	public static HaloMod getInstance() {
		return instance;
	}

	public Color getRenderColor() {
		return accentSyncSetting.isToggled()
				? Glide.getInstance().getColorManager().getCurrentColor().getInterpolateColor()
				: colorSetting.getColor();
	}

	public float getScale() {
		return scaleSetting.getValueFloat();
	}
}
