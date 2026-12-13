package me.eldodebug.soar.management.cape.impl;

import me.eldodebug.soar.management.cape.CapeCategory;
import net.minecraft.util.ResourceLocation;

public class AnimatedCape extends NormalCape {

	private final ResourceLocation[] frames;
	private final long frameDelayMs;

	public AnimatedCape(String name, ResourceLocation sample, ResourceLocation[] frames, long frameDelayMs, CapeCategory category) {
		super(name, sample, frames[0], category);
		this.frames = frames;
		this.frameDelayMs = Math.max(40L, frameDelayMs);
	}

	@Override
	public ResourceLocation getCape() {
		int index = (int) ((System.currentTimeMillis() / frameDelayMs) % frames.length);
		return frames[index];
	}
}
