package me.eldodebug.soar.gui;

import java.awt.Color;

import org.lwjgl.opengl.GL11;

import me.eldodebug.soar.Glide;
import me.eldodebug.soar.management.nanovg.NanoVGManager;
import me.eldodebug.soar.management.nanovg.font.Fonts;
import me.eldodebug.soar.utils.GlUtils;
import me.eldodebug.soar.utils.animation.normal.Animation;
import me.eldodebug.soar.utils.animation.normal.Direction;
import me.eldodebug.soar.utils.animation.normal.other.DecelerateAnimation;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.ScaledResolution;
import net.minecraft.client.renderer.GlStateManager;
import net.minecraft.client.shader.Framebuffer;

public class GuiSplashScreen {

	private static GuiSplashScreen activeSplash;
	private static final Color BG_COLOR = new Color(17, 17, 27);
	private static final Color TRACK_COLOR = new Color(30, 30, 46);
	private static final Color ACCENT_COLOR = new Color(180, 190, 254);
	private static final Color SUBTEXT_COLOR = new Color(166, 173, 200);

	private final Minecraft mc = Minecraft.getMinecraft();
	private Framebuffer framebuffer;
	private NanoVGManager nvg;
	private Animation fadeAnimation;
	private float currentProgress = 0.02F;
	private String statusText = "Initializing ZyloshClient...";

	public void draw() {
		activeSplash = this;
		nvg = new NanoVGManager();

		if (fadeAnimation == null) {
			fadeAnimation = new DecelerateAnimation(750, 1);
			fadeAnimation.setDirection(Direction.FORWARDS);
			fadeAnimation.reset();
		}

		mc.updateDisplay();

		while (!fadeAnimation.isDone(Direction.FORWARDS)) {
			renderFrame(fadeAnimation.getValueFloat(), currentProgress, statusText);
		}

		Glide.getInstance().setNanoVGManager(nvg);
	}

	public static void updateProgress(float progress, String label) {
		if (activeSplash != null && activeSplash.nvg != null) {
			activeSplash.currentProgress = Math.max(0.0F, Math.min(1.0F, progress));
			if (label != null) {
				activeSplash.statusText = label;
			}
			activeSplash.renderFrame(1.0F, activeSplash.currentProgress, activeSplash.statusText);
		}
	}

	public static void clear() {
		activeSplash = null;
	}

	private void renderFrame(float alphaFactor, float progress, String label) {
		framebuffer = GlUtils.createFrameBuffer(framebuffer);
		ScaledResolution sr = new ScaledResolution(mc);
		int scaleFactor = sr.getScaleFactor();

		framebuffer.framebufferClear();
		framebuffer.bindFramebuffer(true);

		GlStateManager.matrixMode(GL11.GL_PROJECTION);
		GlStateManager.loadIdentity();
		GlStateManager.ortho(0.0D, sr.getScaledWidth(), sr.getScaledHeight(), 0.0D, 1000.0D, 3000.0D);
		GlStateManager.matrixMode(GL11.GL_MODELVIEW);
		GlStateManager.loadIdentity();
		GlStateManager.translate(0.0F, 0.0F, -2000.0F);
		GlStateManager.disableLighting();
		GlStateManager.disableFog();
		GlStateManager.disableDepth();
		GlStateManager.enableTexture2D();

		GlStateManager.color(0, 0, 0, 0);
		GlStateManager.enableBlend();
		GlStateManager.enableAlpha();
		GlStateManager.blendFunc(GL11.GL_SRC_ALPHA, GL11.GL_ONE_MINUS_SRC_ALPHA);

		int alpha = Math.max(0, Math.min(255, (int) (alphaFactor * 255)));
		float centerX = sr.getScaledWidth() / 2.0F;
		float centerY = sr.getScaledHeight() / 2.0F;
		float barWidth = 180.0F;
		float barHeight = 4.0F;
		float barX = centerX - (barWidth / 2.0F);
		float barY = centerY + 38.0F;

		nvg.setupAndDraw(() -> {
			nvg.drawRect(0, 0, sr.getScaledWidth(), sr.getScaledHeight(), BG_COLOR);
			nvg.drawCenteredText("Z", centerX, centerY - (nvg.getTextHeight("Z", 96, Fonts.SEMIBOLD) / 2.0F) - 18.0F, new Color(255, 255, 255, alpha), 96, Fonts.SEMIBOLD);
			nvg.drawRoundedRect(barX, barY, barWidth, barHeight, 2.0F, new Color(TRACK_COLOR.getRed(), TRACK_COLOR.getGreen(), TRACK_COLOR.getBlue(), alpha));
			float fillW = Math.max(4.0F, barWidth * progress);
			nvg.drawRoundedRect(barX, barY, fillW, barHeight, 2.0F, new Color(ACCENT_COLOR.getRed(), ACCENT_COLOR.getGreen(), ACCENT_COLOR.getBlue(), alpha));
			nvg.drawCenteredText(label, centerX, barY + 12.0F, new Color(SUBTEXT_COLOR.getRed(), SUBTEXT_COLOR.getGreen(), SUBTEXT_COLOR.getBlue(), alpha), 8.5F, Fonts.REGULAR);
		});

		framebuffer.unbindFramebuffer();
		framebuffer.framebufferRender(sr.getScaledWidth() * scaleFactor, sr.getScaledHeight() * scaleFactor);

		GlUtils.setAlphaLimit(1);
		mc.updateDisplay();
	}
}
