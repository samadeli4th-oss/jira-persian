package ir.arasstech.persian;

import com.atlassian.jira.component.ComponentAccessor;
import com.atlassian.jira.config.ConstantsManager;
import com.atlassian.jira.issue.IssueConstant;
import com.atlassian.jira.util.I18nHelper;
import com.atlassian.jira.web.action.admin.translation.TranslationManager;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Reads the Persian names of statuses, priorities, resolutions and issue types from Jira's own translation store
 * (Administration → Issues → Translations) for the settings page. The page saves them through that same Jira screen,
 * so this app never writes to the store itself.
 */
class ConstantsService {
    static final Locale FA = Locale.of("fa", "IR");
    static final String FA_STR = "fa_IR";

    /** Our type id → Jira's constant type, as ConstantsManager names it. */
    static final Map<String, String> TYPES = new LinkedHashMap<>();
    static {
        TYPES.put("status", ConstantsManager.CONSTANT_TYPE.STATUS.getType());
        TYPES.put("priority", ConstantsManager.CONSTANT_TYPE.PRIORITY.getType());
        TYPES.put("resolution", ConstantsManager.CONSTANT_TYPE.RESOLUTION.getType());
        TYPES.put("issuetype", ConstantsManager.CONSTANT_TYPE.ISSUE_TYPE.getType());
    }

    private static ConstantsManager cm() { return ComponentAccessor.getConstantsManager(); }

    private static TranslationManager tm() { return ComponentAccessor.getComponent(TranslationManager.class); }

    private static Collection<? extends IssueConstant> list(String type) {
        ConstantsManager cm = cm();
        switch (type) {
            case "status": return cm.getStatuses();
            case "priority": return cm.getPriorities();
            case "resolution": return cm.getResolutions();
            default: return cm.getAllIssueTypeObjects();
        }
    }

    /** Key of the name-based default translation shipped in our language pack (Jira's own convention). */
    static String packKey(String type, String name, boolean isName) {
        return "jira.translation." + type + "." + name.toLowerCase(Locale.ROOT).replace(" ", "") + (isName ? ".name" : ".desc");
    }

    private static String packText(I18nHelper i18n, String key) {
        if (i18n == null) { return null; }
        try {
            String t = i18n.getText(key);
            return t == null || t.equals(key) || t.trim().isEmpty() ? null : t;
        } catch (RuntimeException e) {
            return null;
        }
    }

    /** Everything the settings page shows: one list per type. */
    Map<String, Object> read() {
        TranslationManager tm = tm();
        I18nHelper i18n = faI18n();
        Map<String, Object> out = new LinkedHashMap<>();
        for (String type : TYPES.keySet()) {
            List<Object> rows = new ArrayList<>();
            for (IssueConstant c : list(type)) {
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("id", c.getId());
                r.put("name", c.getName());
                r.put("description", c.getDescription() == null ? "" : c.getDescription());
                String fa = "", faDesc = "";
                if (tm != null && tm.hasLocaleTranslation(c, FA_STR)) {
                    fa = nz(tm.getIssueConstantTranslation(c, true, FA_STR));
                    faDesc = nz(tm.getIssueConstantTranslation(c, false, FA_STR));
                    if (faDesc.equals(nz(c.getDescription()))) { faDesc = ""; }
                }
                r.put("fa", fa);
                r.put("faDesc", faDesc);
                String suggested = packText(i18n, packKey(type, c.getName(), true));
                r.put("suggested", suggested == null ? "" : suggested);
                rows.add(r);
            }
            out.put(type, rows);
        }
        return out;
    }

    private static String nz(String s) { return s == null ? "" : s; }

    private static I18nHelper faI18n() {
        try {
            return ComponentAccessor.getI18nHelperFactory().getInstance(FA);
        } catch (RuntimeException e) {
            return null;
        }
    }
}
