package me.eldodebug.soar.management.mods.impl;

import java.awt.Color;

import me.eldodebug.soar.Glide;
import me.eldodebug.soar.management.language.TranslateText;
import me.eldodebug.soar.management.mods.Mod;
import me.eldodebug.soar.management.mods.ModCategory;
import me.eldodebug.soar.management.mods.settings.impl.BooleanSetting;
import me.eldodebug.soar.management.mods.settings.impl.ColorSetting;

public class BandanaMod extends Mod {

	private static BandanaMod instance;

	private BooleanSetting accentSyncSetting = new BooleanSetting(TranslateText.ACCENT_SYNC, this, true);
	private ColorSetting colorSetting = new ColorSetting(TranslateText.COLOR, this, new Color(137, 180, 250), false);

	public BandanaMod() {
		super(TranslateText.BANDANA, TranslateText.BANDANA_DESCRIPTION, ModCategory.PLAYER);
		instance = this;
	}

	public static BandanaMod getInstance() {
		return instance;
	}

	public Color getRenderColor() {
		return accentSyncSetting.isToggled()
				? Glide.getInstance().getColorManager().getCurrentColor().getInterpolateColor()
				: colorSetting.getColor();
	}
}
