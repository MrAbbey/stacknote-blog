package com.stacknote.blog.seed;

import lombok.extern.slf4j.Slf4j;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Rectangle2D;
import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * 使用 Java2D 生成种子图片（头像与正文示意图），写入 uploads/seed/
 */
@Slf4j
public final class SeedImageGenerator {

    private SeedImageGenerator() {
    }

    public static void generateAll(Path seedDir) {
        try {
            Files.createDirectories(seedDir);
        } catch (Exception e) {
            log.error("创建种子图片目录失败: {}", seedDir, e);
            return;
        }
        // 逐张生成并各自兜底：容器内缺少字体/fontconfig 时单张失败不影响其余图片，也不影响服务启动
        generateQuietly(seedDir.resolve("avatar-chenmo.png"),
                () -> writeAvatar(seedDir.resolve("avatar-chenmo.png"), "陈", new Color(0xFF5A36)));
        generateQuietly(seedDir.resolve("avatar-linzhixia.png"),
                () -> writeAvatar(seedDir.resolve("avatar-linzhixia.png"), "林", new Color(0x4CC9F0)));
        generateQuietly(seedDir.resolve("avatar-zhouye.png"),
                () -> writeAvatar(seedDir.resolve("avatar-zhouye.png"), "周", new Color(0x9BE15D)));
        generateQuietly(seedDir.resolve("diagram-jsch.png"),
                () -> writeDiagram(seedDir.resolve("diagram-jsch.png"), new Color(0xFF5A36), new Color(0x4CC9F0), 0));
        generateQuietly(seedDir.resolve("diagram-contrast.png"),
                () -> writeDiagram(seedDir.resolve("diagram-contrast.png"), new Color(0x4CC9F0), new Color(0xFF5A36), 1));
        generateQuietly(seedDir.resolve("diagram-pipeline.png"),
                () -> writeDiagram(seedDir.resolve("diagram-pipeline.png"), new Color(0xFF5A36), new Color(0x9BE15D), 2));
        log.info("种子图片已生成到 {}", seedDir);
    }

    @FunctionalInterface
    private interface ImageTask {
        void run() throws Exception;
    }

    private static void generateQuietly(Path file, ImageTask task) {
        try {
            task.run();
        } catch (Throwable t) {
            // 捕获 Throwable：无字体环境下的 Java2D 字体初始化可能抛出 Error 而非 Exception
            log.warn("生成种子图片失败（不影响服务运行）: {} - {}", file.getFileName(), t.toString());
        }
    }

    private static void writeAvatar(Path file, String initial, Color bg) throws Exception {
        int size = 240;
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setColor(bg);
        g.fill(new Ellipse2D.Double(0, 0, size, size));
        g.setColor(Color.WHITE);
        Font font = new Font("Microsoft YaHei", Font.BOLD, 110);
        if (!font.canDisplay(initial.charAt(0))) {
            font = new Font(Font.SANS_SERIF, Font.BOLD, 110);
        }
        g.setFont(font);
        FontMetrics fm = g.getFontMetrics();
        int tw = fm.stringWidth(initial);
        int th = fm.getAscent();
        g.drawString(initial, (size - tw) / 2, (int) ((size + th) / 2.0) - 8);
        g.dispose();
        ImageIO.write(img, "png", file.toFile());
    }

    private static void writeDiagram(Path file, Color c1, Color c2, int variant) throws Exception {
        int w = 800, h = 450;
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setColor(new Color(0x161A20));
        g.fill(new Rectangle2D.Double(0, 0, w, h));
        // 细网格
        g.setColor(new Color(0x2A323C));
        g.setStroke(new BasicStroke(1f));
        for (int x = 0; x <= w; x += 40) {
            g.drawLine(x, 0, x, h);
        }
        for (int y = 0; y <= h; y += 40) {
            g.drawLine(0, y, w, y);
        }
        if (variant == 0) {
            g.setColor(new Color(c1.getRed(), c1.getGreen(), c1.getBlue(), 220));
            g.fill(new Ellipse2D.Double(470, -120, 420, 420));
            g.setColor(new Color(c2.getRed(), c2.getGreen(), c2.getBlue(), 220));
            g.fill(new java.awt.geom.RoundRectangle2D.Double(60, 260, 320, 260, 80, 80));
        } else if (variant == 1) {
            g.setColor(new Color(c1.getRed(), c1.getGreen(), c1.getBlue(), 220));
            g.fill(new Ellipse2D.Double(540, -60, 320, 320));
            g.setColor(new Color(c2.getRed(), c2.getGreen(), c2.getBlue(), 200));
            g.fill(new java.awt.geom.Arc2D.Double(-180, 170, 360, 360, 0, 180, java.awt.geom.Arc2D.PIE));
            g.setColor(new Color(0xF2F5F8));
            g.setFont(new Font("Microsoft YaHei", Font.BOLD, 30));
            g.drawString("4.5 : 1", 420, 120);
        } else {
            g.setColor(new Color(c1.getRed(), c1.getGreen(), c1.getBlue(), 220));
            g.fill(new Ellipse2D.Double(-90, 210, 330, 330));
            g.setColor(new Color(c2.getRed(), c2.getGreen(), c2.getBlue(), 200));
            g.fill(new java.awt.geom.RoundRectangle2D.Double(520, 40, 230, 230, 48, 48));
            g.setColor(new Color(0xF2F5F8));
            g.setStroke(new BasicStroke(4f));
            g.drawLine(120, 100, 420, 100);
            g.drawLine(420, 100, 420, 300);
            g.drawLine(420, 300, 640, 300);
        }
        g.dispose();
        ImageIO.write(img, "png", file.toFile());
    }
}
