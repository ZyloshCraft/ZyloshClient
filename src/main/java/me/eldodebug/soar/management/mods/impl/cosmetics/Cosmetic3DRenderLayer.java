package me.eldodebug.soar.management.mods.impl.cosmetics;

import java.awt.Color;

import org.lwjgl.opengl.GL11;

import me.eldodebug.soar.management.mods.impl.BandanaMod;
import me.eldodebug.soar.management.mods.impl.HaloMod;
import me.eldodebug.soar.management.mods.impl.WingsMod;
import net.minecraft.client.Minecraft;
import net.minecraft.client.entity.AbstractClientPlayer;
import net.minecraft.client.renderer.GlStateManager;
import net.minecraft.client.renderer.Tessellator;
import net.minecraft.client.renderer.WorldRenderer;
import net.minecraft.client.renderer.entity.RenderPlayer;
import net.minecraft.client.renderer.entity.layers.LayerRenderer;
import net.minecraft.client.renderer.vertex.DefaultVertexFormats;

public class Cosmetic3DRenderLayer implements LayerRenderer<AbstractClientPlayer> {

	private final RenderPlayer playerRenderer;

	public Cosmetic3DRenderLayer(RenderPlayer playerRenderer) {
		this.playerRenderer = playerRenderer;
	}

	@Override
	public void doRenderLayer(AbstractClientPlayer player, float limbSwing, float limbSwingAmount, float partialTicks, float ageInTicks, float netHeadYaw, float headPitch, float scale) {
		if (player != Minecraft.getMinecraft().thePlayer || player.isInvisible()) {
			return;
		}

		WingsMod wings = WingsMod.getInstance();
		HaloMod halo = HaloMod.getInstance();
		BandanaMod bandana = BandanaMod.getInstance();

		if ((wings == null || !wings.isToggled()) && (halo == null || !halo.isToggled()) && (bandana == null || !bandana.isToggled())) {
			return;
		}

		GlStateManager.pushMatrix();
		GlStateManager.disableTexture2D();
		GlStateManager.disableLighting();
		GlStateManager.enableBlend();
		GlStateManager.tryBlendFuncSeparate(GL11.GL_SRC_ALPHA, GL11.GL_ONE_MINUS_SRC_ALPHA, 1, 0);
		GlStateManager.disableCull();

		if (wings != null && wings.isToggled()) {
			renderWings(player, partialTicks, scale, wings.getRenderColor(), wings.getScale());
		}
		if (halo != null && halo.isToggled()) {
			renderHalo(player, partialTicks, scale, halo.getRenderColor(), halo.getScale());
		}
		if (bandana != null && bandana.isToggled()) {
			renderBandana(player, scale, bandana.getRenderColor());
		}

		GlStateManager.color(1.0F, 1.0F, 1.0F, 1.0F);
		GlStateManager.enableCull();
		GlStateManager.disableBlend();
		GlStateManager.enableLighting();
		GlStateManager.enableTexture2D();
		GlStateManager.popMatrix();
	}

	private void renderWings(AbstractClientPlayer player, float partialTicks, float scale, Color color, float wingScale) {
		GlStateManager.pushMatrix();
		this.playerRenderer.getMainModel().bipedBody.postRender(scale);
		GlStateManager.translate(0.0F, 0.14F, 0.14F);
		GlStateManager.scale(wingScale, wingScale, wingScale);

		float flap = (float) Math.sin((player.ticksExisted + partialTicks) * 0.14F) * 10.0F;
		int r = color.getRed();
		int g = color.getGreen();
		int b = color.getBlue();
		int dr = Math.max(0, (int) (r * 0.72F));
		int dg = Math.max(0, (int) (g * 0.72F));
		int db = Math.max(0, (int) (b * 0.72F));

		for (int side = -1; side <= 1; side += 2) {
			GlStateManager.pushMatrix();
			GlStateManager.rotate(side * (24.0F + flap), 0.0F, 1.0F, 0.0F);
			GlStateManager.rotate(side * -8.0F, 0.0F, 0.0F, 1.0F);

			Tessellator tess = Tessellator.getInstance();
			WorldRenderer wr = tess.getWorldRenderer();
			wr.begin(GL11.GL_QUADS, DefaultVertexFormats.POSITION_COLOR);
			// Inner primary wing blade
			wr.pos(side * 0.04F, -0.05F, 0.0F).color(r, g, b, 235).endVertex();
			wr.pos(side * 0.42F, -0.26F, 0.05F).color(r, g, b, 225).endVertex();
			wr.pos(side * 0.38F, 0.28F, 0.06F).color(dr, dg, db, 220).endVertex();
			wr.pos(side * 0.04F, 0.22F, 0.0F).color(dr, dg, db, 235).endVertex();
			// Outer wing tip
			wr.pos(side * 0.42F, -0.26F, 0.05F).color(r, g, b, 225).endVertex();
			wr.pos(side * 0.74F, -0.34F, 0.12F).color(r, g, b, 200).endVertex();
			wr.pos(side * 0.62F, 0.18F, 0.12F).color(dr, dg, db, 195).endVertex();
			wr.pos(side * 0.38F, 0.28F, 0.06F).color(dr, dg, db, 220).endVertex();
			// Lower feather fin
			wr.pos(side * 0.10F, 0.20F, 0.01F).color(dr, dg, db, 220).endVertex();
			wr.pos(side * 0.38F, 0.28F, 0.06F).color(dr, dg, db, 210).endVertex();
			wr.pos(side * 0.28F, 0.50F, 0.05F).color(dr, dg, db, 185).endVertex();
			wr.pos(side * 0.06F, 0.40F, 0.01F).color(dr, dg, db, 205).endVertex();
			tess.draw();

			GlStateManager.popMatrix();
		}

		GlStateManager.popMatrix();
	}

	private void renderHalo(AbstractClientPlayer player, float partialTicks, float scale, Color color, float haloScale) {
		GlStateManager.pushMatrix();
		this.playerRenderer.getMainModel().bipedHead.postRender(scale);
		float bob = (float) Math.sin((player.ticksExisted + partialTicks) * 0.1F) * 0.02F;
		GlStateManager.translate(0.0F, -0.66F + bob, 0.0F);
		GlStateManager.rotate((player.ticksExisted + partialTicks) * 1.6F, 0.0F, 1.0F, 0.0F);
		GlStateManager.scale(haloScale, haloScale, haloScale);

		int segments = 16;
		float innerR = 0.22F;
		float outerR = 0.28F;
		float halfH = 0.018F;
		int r = color.getRed();
		int g = color.getGreen();
		int b = color.getBlue();

		Tessellator tess = Tessellator.getInstance();
		WorldRenderer wr = tess.getWorldRenderer();
		wr.begin(GL11.GL_QUADS, DefaultVertexFormats.POSITION_COLOR);
		for (int i = 0; i < segments; i++) {
			double a0 = (2.0 * Math.PI * i) / segments;
			double a1 = (2.0 * Math.PI * (i + 1)) / segments;
			float x0i = (float) Math.cos(a0) * innerR;
			float z0i = (float) Math.sin(a0) * innerR;
			float x1i = (float) Math.cos(a1) * innerR;
			float z1i = (float) Math.sin(a1) * innerR;
			float x0o = (float) Math.cos(a0) * outerR;
			float z0o = (float) Math.sin(a0) * outerR;
			float x1o = (float) Math.cos(a1) * outerR;
			float z1o = (float) Math.sin(a1) * outerR;

			// Top face
			wr.pos(x0i, -halfH, z0i).color(r, g, b, 235).endVertex();
			wr.pos(x0o, -halfH, z0o).color(r, g, b, 235).endVertex();
			wr.pos(x1o, -halfH, z1o).color(r, g, b, 235).endVertex();
			wr.pos(x1i, -halfH, z1i).color(r, g, b, 235).endVertex();
			// Bottom face
			wr.pos(x0i, halfH, z0i).color(r, g, b, 210).endVertex();
			wr.pos(x1i, halfH, z1i).color(r, g, b, 210).endVertex();
			wr.pos(x1o, halfH, z1o).color(r, g, b, 210).endVertex();
			wr.pos(x0o, halfH, z0o).color(r, g, b, 210).endVertex();
			// Outer rim
			wr.pos(x0o, -halfH, z0o).color(r, g, b, 240).endVertex();
			wr.pos(x0o, halfH, z0o).color(r, g, b, 240).endVertex();
			wr.pos(x1o, halfH, z1o).color(r, g, b, 240).endVertex();
			wr.pos(x1o, -halfH, z1o).color(r, g, b, 240).endVertex();
		}
		tess.draw();

		GlStateManager.popMatrix();
	}

	private void renderBandana(AbstractClientPlayer player, float scale, Color color) {
		GlStateManager.pushMatrix();
		this.playerRenderer.getMainModel().bipedHead.postRender(scale);

		float s = 0.268F;
		float yTop = -0.37F;
		float yBot = -0.26F;
		int r = color.getRed();
		int g = color.getGreen();
		int b = color.getBlue();
		int dr = Math.max(0, (int) (r * 0.78F));
		int dg = Math.max(0, (int) (g * 0.78F));
		int db = Math.max(0, (int) (b * 0.78F));

		Tessellator tess = Tessellator.getInstance();
		WorldRenderer wr = tess.getWorldRenderer();
		wr.begin(GL11.GL_QUADS, DefaultVertexFormats.POSITION_COLOR);
		// Front band
		wr.pos(-s, yTop, -s).color(r, g, b, 250).endVertex();
		wr.pos(s, yTop, -s).color(r, g, b, 250).endVertex();
		wr.pos(s, yBot, -s).color(dr, dg, db, 250).endVertex();
		wr.pos(-s, yBot, -s).color(dr, dg, db, 250).endVertex();
		// Back band
		wr.pos(-s, yTop, s).color(r, g, b, 250).endVertex();
		wr.pos(-s, yBot, s).color(dr, dg, db, 250).endVertex();
		wr.pos(s, yBot, s).color(dr, dg, db, 250).endVertex();
		wr.pos(s, yTop, s).color(r, g, b, 250).endVertex();
		// Left side
		wr.pos(-s, yTop, -s).color(r, g, b, 250).endVertex();
		wr.pos(-s, yBot, -s).color(dr, dg, db, 250).endVertex();
		wr.pos(-s, yBot, s).color(dr, dg, db, 250).endVertex();
		wr.pos(-s, yTop, s).color(r, g, b, 250).endVertex();
		// Right side
		wr.pos(s, yTop, -s).color(r, g, b, 250).endVertex();
		wr.pos(s, yTop, s).color(r, g, b, 250).endVertex();
		wr.pos(s, yBot, s).color(dr, dg, db, 250).endVertex();
		wr.pos(s, yBot, -s).color(dr, dg, db, 250).endVertex();
		// Knot & trailing tails at back of head
		wr.pos(-0.04F, -0.34F, s + 0.02F).color(r, g, b, 255).endVertex();
		wr.pos(0.04F, -0.34F, s + 0.02F).color(r, g, b, 255).endVertex();
		wr.pos(0.04F, -0.27F, s + 0.02F).color(dr, dg, db, 255).endVertex();
		wr.pos(-0.04F, -0.27F, s + 0.02F).color(dr, dg, db, 255).endVertex();
		// Left tail
		wr.pos(-0.02F, -0.28F, s + 0.02F).color(r, g, b, 240).endVertex();
		wr.pos(-0.06F, -0.28F, s + 0.02F).color(r, g, b, 240).endVertex();
		wr.pos(-0.14F, -0.10F, s + 0.14F).color(dr, dg, db, 230).endVertex();
		wr.pos(-0.09F, -0.10F, s + 0.14F).color(dr, dg, db, 230).endVertex();
		// Right tail
		wr.pos(0.02F, -0.28F, s + 0.02F).color(r, g, b, 240).endVertex();
		wr.pos(0.06F, -0.28F, s + 0.02F).color(r, g, b, 240).endVertex();
		wr.pos(0.14F, -0.10F, s + 0.14F).color(dr, dg, db, 230).endVertex();
		wr.pos(0.09F, -0.10F, s + 0.14F).color(dr, dg, db, 230).endVertex();
		tess.draw();

		GlStateManager.popMatrix();
	}

	@Override
	public boolean shouldCombineTextures() {
		return false;
	}
}
