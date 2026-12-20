package ir.arasstech.persian;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Decides whether an administrator's wording is safe to use where Jira uses its own translated text.
 *
 * Jira shows many translated texts as HTML, and puts others inside HTML attributes or script strings, sometimes
 * without formatting them first. So a custom text may only use markup that its original text (the bundled Persian
 * text or Jira's English text) already uses:
 * <ul>
 *   <li>every tag, comment or other markup that a browser would open at a {@code <} must appear, character for
 *       character, in an original text (it can be moved, never changed or added);</li>
 *   <li>every character reference ({@code &#39;}, {@code &quot;}, …) must appear in an original text;</li>
 *   <li>outside tags, {@code > " ' ` \} may not appear more often than in the original that has the most of them.</li>
 * </ul>
 * A {@code <} that cannot open markup (followed by a space, a digit, a brace or a Persian letter, as in a choice
 * format's {@code 1<{0,number}}) is plain text to a browser and is allowed.
 *
 * No Jira classes here, so the rules can be tested without Jira (tools/test.sh).
 */
final class MarkupGuard {
    /** Characters that end an attribute or a script string, or escape one, when they appear outside tags. */
    private static final String COUNTED = ">\"'`\\";

    private MarkupGuard() { }

    /** What is wrong with {@code value}, or an empty list when it is safe. {@code defaults} may hold nulls. */
    static List<String> problems(String value, Collection<String> defaults) {
        List<String> out = new ArrayList<>();
        if (value == null || value.isEmpty()) { return out; }
        Set<String> tags = new HashSet<>();
        Set<String> refs = new HashSet<>();
        Map<Character, Integer> allowed = new HashMap<>();
        if (defaults != null) {
            for (String d : defaults) {
                if (d == null) { continue; }
                Parts p = parts(d);
                tags.addAll(p.tags);
                refs.addAll(p.refs);
                for (Map.Entry<Character, Integer> e : p.counts.entrySet()) { allowed.merge(e.getKey(), e.getValue(), Math::max); }
            }
        }
        Parts v = parts(value);
        for (String t : v.tags) { if (!tags.contains(t)) { out.add("markup not in the original: " + t); } }
        for (String r : v.refs) { if (!refs.contains(r)) { out.add("character reference not in the original: " + r); } }
        for (Map.Entry<Character, Integer> e : v.counts.entrySet()) {
            int max = allowed.getOrDefault(e.getKey(), 0);
            if (e.getValue() > max) { out.add("'" + e.getKey() + "' " + e.getValue() + "x, the original has " + max); }
        }
        return out;
    }

    static boolean isSafe(String value, Collection<String> defaults) { return problems(value, defaults).isEmpty(); }

    private static final class Parts {
        final Set<String> tags = new LinkedHashSet<>();
        final Set<String> refs = new LinkedHashSet<>();
        final Map<Character, Integer> counts = new HashMap<>();
    }

    /** A browser opens markup at "<" followed by an ASCII letter (tag), "/" (end tag), "!" (comment, doctype) or "?". */
    private static boolean opensMarkup(String s, int i) {
        if (s.charAt(i) != '<' || i + 1 >= s.length()) { return false; }
        char n = s.charAt(i + 1);
        return n >= 'a' && n <= 'z' || n >= 'A' && n <= 'Z' || n == '/' || n == '!' || n == '?';
    }

    /** "&" followed by "#" or an ASCII letter may be read as a character reference, with or without its ";". */
    private static int refEnd(String s, int i) {
        if (s.charAt(i) != '&' || i + 1 >= s.length()) { return -1; }
        int j = i + 1;
        char n = s.charAt(j);
        if (n == '#') { j++; } else if (!(n >= 'a' && n <= 'z' || n >= 'A' && n <= 'Z')) { return -1; }
        while (j < s.length() && Character.isLetterOrDigit(s.charAt(j)) && s.charAt(j) < 128) { j++; }
        if (j < s.length() && s.charAt(j) == ';') { j++; }
        return j;
    }

    private static Parts parts(String s) {
        Parts p = new Parts();
        int i = 0;
        while (i < s.length()) {
            char c = s.charAt(i);
            if (opensMarkup(s, i)) {
                int end = s.indexOf('>', i);
                end = end < 0 ? s.length() : end + 1;       /* an unclosed tag runs on into the page: take the rest */
                p.tags.add(s.substring(i, end));
                i = end;
                continue;
            }
            int r = refEnd(s, i);
            if (r > 0) {
                p.refs.add(s.substring(i, r));
                i = r;
                continue;
            }
            if (COUNTED.indexOf(c) >= 0) { p.counts.merge(c, 1, Integer::sum); }
            i++;
        }
        return p;
    }
}
