package ir.arasstech.persian;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * Checks that need no Jira: the rules for administrators' wording (MarkupGuard) and the JSON reader.
 * Run with tools/test.sh (tools/build.sh runs it first). Exits with status 1 when a check fails.
 */
public final class SelfTest {
    private static int failures;
    private static int checks;

    private SelfTest() { }

    public static void main(String[] args) {
        markup();
        json();
        System.out.println(checks + " checks, " + failures + " failed");
        if (failures > 0) { System.exit(1); }
    }

    private static void check(String name, boolean ok) {
        checks++;
        if (!ok) {
            failures++;
            System.out.println("FAIL  " + name);
        }
    }

    private static void allowed(String value, String... originals) {
        List<String> p = MarkupGuard.problems(value, Arrays.asList(originals));
        check("allowed: " + value + (p.isEmpty() ? "" : "  " + p), p.isEmpty());
    }

    private static void refused(String value, String... originals) {
        check("refused: " + value, !MarkupGuard.isSafe(value, Arrays.asList(originals)));
    }

    private static void markup() {
        allowed("در حال انجام", "In Progress");
        allowed("در حال انجام", "In Progress", null);
        allowed("", "In Progress");
        allowed("برای {0} مورد", "for {0} items");
        refused("<img src=x onerror=alert(1)>", "In Progress");
        refused("<img src=x onerror=alert(1)", "In Progress");                 /* no closing ">": runs on into the page */
        refused("<svg/onload=alert(1)>", "In Progress");
        refused("</script><script>alert(1)</script>", "In Progress");
        refused("<!-- x -->", "In Progress");
        /* tags of the original may be moved, never changed or added */
        String logout = "Didn''t mean to log out? <a href=\"{0}\">Log in again</a>.";
        allowed("قصد خروج نداشتید؟ <a href=\"{0}\">دوباره وارد شوید</a>.", logout);
        refused("قصد خروج نداشتید؟ <a href=\"{0}\" onclick=\"alert(1)\">دوباره وارد شوید</a>.", logout);
        refused("قصد خروج نداشتید؟ <a href=\"javascript:alert(1)\">دوباره وارد شوید</a>.", logout);
        refused("<b>مهم</b> <a href=\"{0}\">ورود</a>", logout);
        allowed("<strong>مهم</strong>", "<strong>Important</strong>", null);   /* tag from either original */
        /* quotes, backticks, backslashes and ">" no more often than in the original */
        refused("سلام \"دنیا\"", "Hello world");
        allowed("سلام \"دنیا\"", "Hello \"world\"");
        refused("سلام \"دنیا\" \"", "Hello \"world\"");
        refused("\" onmouseover=\"alert(1)", "Hello");
        refused("'); alert(1); //", "Hello");
        allowed("نمی‌شود: Don''t", "Don''t");
        refused("a ` b", "Hello");
        refused("a \\ b", "Hello");
        refused("۲ > ۱", "Hello");
        /* character references must come from the original */
        refused("&#39;);alert(1);//", "Hello");
        refused("&quot; onmouseover=&quot;alert(1)", "Hello");
        refused("&#x27", "Hello");
        allowed("R &amp; D", "R &amp; D");
        /* a "<" that cannot open markup is plain text */
        allowed("{0,choice,0#هیچ|1#یک مورد|1<{0,number} مورد}", "{0,choice,0#none|1#one item|1<{0,number} items}");
        allowed("a < b", "Hello");
        allowed("<۱۰", "Hello");
        refused("{0,choice,1<1<img src=x onerror=alert(1)>}", "{0,choice,1#one|1<{0,number} items}");
        refused("{0,choice,1<x onfocus=alert(1) autofocus}", "{0,choice,1#one|1<{0,number} items}");
        /* no original known (a key no installed app defines): no markup at all */
        refused("<b>مهم</b>");
        refused("\"x\"");
        allowed("متن ساده");
    }

    private static void refusedJson(String name, String text) {
        boolean ok;
        try {
            Json.parse(text);
            ok = false;
        } catch (IllegalArgumentException e) {
            ok = true;
        } catch (RuntimeException | StackOverflowError e) {
            ok = false;
        }
        check("JSON refused: " + name, ok);
    }

    private static void json() {
        Map<String, Object> m = Json.parseObject("{\"a\": [1, 2.5, {\"b\": \"c\\u00e9\"}], \"t\": true, \"n\": null}");
        check("JSON object read", m.size() == 3 && m.get("t") == Boolean.TRUE && m.containsKey("n"));
        check("JSON nested value", String.valueOf(m.get("a")).contains("cé"));
        check("JSON writes <, >, & escaped", Json.write(Collections.singletonMap("k", "</script>&")).equals("{\"k\":\"\\u003c/script\\u003e\\u0026\"}"));
        check("JSON 64 levels read", Json.parse(nested(Json.MAX_DEPTH)) instanceof List);
        refusedJson("65 levels", nested(Json.MAX_DEPTH + 1));
        refusedJson("10000 levels", "[".repeat(10_000));
        refusedJson("truncated object", "{\"a\":");
        refusedJson("truncated string", "{\"a\":\"b");
        refusedJson("truncated escape", "\"\\u00");
        refusedJson("bad escape", "\"\\uZZZZ\"");
        refusedJson("trailing text", "{} x");
        refusedJson("bad number", "{\"a\": 1.2.3}");
    }

    private static String nested(int depth) { return "[".repeat(depth) + "]".repeat(depth); }
}
