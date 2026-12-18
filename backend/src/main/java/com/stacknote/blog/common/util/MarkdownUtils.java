package com.stacknote.blog.common.util;

import com.stacknote.blog.dto.response.TocItemDto;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MarkdownUtils {

    private static final Pattern HEADING = Pattern.compile("^(#{2,3})\\s+(.+?)\\s*#*\\s*$");
    private static final Pattern FENCE = Pattern.compile("^\\s*(```|~~~).*$");
    private static final Pattern MD_IMAGE = Pattern.compile("!\\[([^\\]]*)]\\([^)]*\\)");
    private static final Pattern MD_LINK = Pattern.compile("\\[([^\\]]*)]\\([^)]*\\)");
    private static final Pattern INLINE_SYNTAX = Pattern.compile("[`*_~#>|\\[\\]()!-]");

    private MarkdownUtils() {
    }

    /**
     * 抽取 ## / ### 标题生成目录，按出现顺序编号 h-1、h-2…；跳过代码块内的 #。
     */
    public static List<TocItemDto> extractToc(String markdown) {
        List<TocItemDto> toc = new ArrayList<>();
        if (markdown == null || markdown.isEmpty()) {
            return toc;
        }
        boolean inCode = false;
        int counter = 0;
        for (String line : markdown.split("\\r?\\n")) {
            if (FENCE.matcher(line).matches()) {
                inCode = !inCode;
                continue;
            }
            if (inCode) {
                continue;
            }
            Matcher m = HEADING.matcher(line);
            if (m.matches()) {
                counter++;
                int level = m.group(1).length();
                String text = stripInline(m.group(2)).trim();
                if (!text.isEmpty()) {
                    toc.add(new TocItemDto("h-" + counter, text, level));
                } else {
                    counter--;
                }
            }
        }
        return toc;
    }

    private static String stripInline(String text) {
        String s = MD_IMAGE.matcher(text).replaceAll("$1");
        s = MD_LINK.matcher(s).replaceAll("$1");
        s = s.replaceAll("[`*_~]", "");
        s = s.replaceAll("<[^>]+>", "");
        return s.trim();
    }

    /**
     * 字数统计：中文按字计，英文/数字按连续串 = 1 词，代码块内容计入，Markdown 标记与空白不计。
     */
    public static int countWords(String markdown) {
        if (markdown == null || markdown.isBlank()) {
            return 0;
        }
        String cleaned = FENCE.matcher(markdown).replaceAll(" ");
        cleaned = MD_IMAGE.matcher(cleaned).replaceAll("$1");
        cleaned = MD_LINK.matcher(cleaned).replaceAll("$1");
        cleaned = INLINE_SYNTAX.matcher(cleaned).replaceAll(" ");
        int count = 0;
        boolean inWord = false;
        for (int i = 0; i < cleaned.length(); i++) {
            char c = cleaned.charAt(i);
            if (isCjk(c)) {
                count++;
                inWord = false;
            } else if (Character.isLetterOrDigit(c)) {
                if (!inWord) {
                    count++;
                    inWord = true;
                }
            } else {
                inWord = false;
            }
        }
        return count;
    }

    private static boolean isCjk(char c) {
        return (c >= 0x4E00 && c <= 0x9FFF) || (c >= 0x3400 && c <= 0x4DBF) || (c >= 0xF900 && c <= 0xFAFF);
    }

    public static int readingTimeMinutes(int wordCount) {
        if (wordCount <= 0) {
            return 1;
        }
        return Math.max(1, (int) Math.ceil(wordCount / 300.0));
    }

    /**
     * 发布时摘要为空：截取正文纯文本前 maxLen 字
     */
    public static String autoSummary(String markdown, int maxLen) {
        if (markdown == null || markdown.isBlank()) {
            return null;
        }
        StringBuilder plain = new StringBuilder();
        boolean inCode = false;
        for (String line : markdown.split("\\r?\\n")) {
            if (FENCE.matcher(line).matches()) {
                inCode = !inCode;
                continue;
            }
            if (inCode) {
                continue;
            }
            String s = line.trim();
            if (s.isEmpty()) {
                continue;
            }
            s = s.replaceAll("^>\\s*\\[![A-Z]+]\\s*", "");
            s = MD_IMAGE.matcher(s).replaceAll("$1");
            s = MD_LINK.matcher(s).replaceAll("$1");
            s = s.replaceAll("^#{1,6}\\s+", "");
            s = s.replaceAll("^[>\\-*+]\\s+", "");
            s = s.replaceAll("\\d+\\.\\s+", "");
            s = s.replaceAll("[`*_~]", "");
            s = s.replaceAll("\\s+", " ").trim();
            if (!s.isEmpty()) {
                if (plain.length() > 0) {
                    plain.append(' ');
                }
                plain.append(s);
            }
            if (plain.length() >= maxLen) {
                break;
            }
        }
        if (plain.isEmpty()) {
            return null;
        }
        if (plain.length() > maxLen) {
            return plain.substring(0, maxLen) + "…";
        }
        return plain.toString();
    }
}
