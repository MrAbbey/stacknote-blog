package com.stacknote.blog.common.util;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.Locale;
import java.util.function.Predicate;
import java.util.regex.Pattern;

public final class SlugUtils {

    private static final Pattern VALID = Pattern.compile("^[a-z0-9]+(?:-[a-z0-9]+)*$");
    private static final String ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private SlugUtils() {
    }

    public static boolean isValid(String slug) {
        return slug != null && slug.length() >= 3 && slug.length() <= 120 && VALID.matcher(slug).matches();
    }

    /**
     * 从标题提取 ASCII 字母数字生成 slug；纯中文等无法提取时返回 null
     */
    public static String slugify(String title) {
        if (title == null) {
            return null;
        }
        String lower = title.toLowerCase(Locale.ROOT);
        StringBuilder sb = new StringBuilder();
        boolean lastDash = false;
        for (int i = 0; i < lower.length(); i++) {
            char c = lower.charAt(i);
            if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) {
                sb.append(c);
                lastDash = false;
            } else if (!lastDash && sb.length() > 0) {
                sb.append('-');
                lastDash = true;
            }
        }
        String s = sb.toString();
        while (s.endsWith("-")) {
            s = s.substring(0, s.length() - 1);
        }
        if (s.isEmpty()) {
            return null;
        }
        if (s.length() > 100) {
            s = s.substring(0, 100);
            while (s.endsWith("-")) {
                s = s.substring(0, s.length() - 1);
            }
        }
        return s.length() >= 3 ? s : s + "-post";
    }

    public static String randomSlug(LocalDate date) {
        StringBuilder sb = new StringBuilder("post-").append(TimeUtils.basicDate(date)).append('-');
        for (int i = 0; i < 4; i++) {
            sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    /**
     * 自动生成 slug（自动冲突追加 -2、-3…）
     */
    public static String generateAutoSlug(String title, Predicate<String> exists) {
        String base = slugify(title);
        if (base == null) {
            base = randomSlug(TimeUtils.today());
        }
        if (!exists.test(base)) {
            return base;
        }
        for (int i = 2; i < 1000; i++) {
            String candidate = base + "-" + i;
            if (candidate.length() > 200) {
                candidate = base.substring(0, 190) + "-" + i;
            }
            if (!exists.test(candidate)) {
                return candidate;
            }
        }
        // 极端情况：随机后缀
        return base + "-" + Long.toString(System.nanoTime(), 36);
    }
}
