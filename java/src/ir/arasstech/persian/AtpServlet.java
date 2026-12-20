package ir.arasstech.persian;

import com.atlassian.annotations.security.AdminOnly;
import com.atlassian.jira.component.ComponentAccessor;
import com.atlassian.jira.security.xsrf.XsrfTokenGenerator;
import com.atlassian.sal.api.auth.LoginUriProvider;
import com.atlassian.sal.api.user.UserKey;
import com.atlassian.sal.api.user.UserManager;
import com.atlassian.sal.api.websudo.WebSudoManager;
import com.atlassian.sal.api.websudo.WebSudoSessionException;
import com.atlassian.webresource.api.assembler.PageBuilderService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * /plugins/servlet/atp/admin      the settings page (Jira administrators, behind Jira's secure administrator session)
 * /plugins/servlet/atp/api/...    JSON used by that page: settings, overrides, constants
 *
 * The platform lets only Jira administrators in ({@link AdminOnly}); {@link #authorize} checks again for every path,
 * so the page can answer with a login redirect or a JSON message the page understands.
 */
@AdminOnly
public class AtpServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private static final Logger LOG = Logger.getLogger(AtpServlet.class.getName());
    private static final int MAX_BODY = 8 * 1024 * 1024;
    static final String ADMIN_RESOURCES = "ir.arasstech.persian.jsm:atp-admin";
    /** Header that carries Jira's XSRF token on every change; the settings page reads the token from data-token. */
    static final String TOKEN_HEADER = "X-ATP-Token";

    private final transient SettingsStore store;
    private final transient UserManager userManager;
    private final transient WebSudoManager webSudoManager;
    private final transient LoginUriProvider loginUriProvider;
    private final transient PageBuilderService pageBuilderService;
    private final transient ConstantsService constants;

    public AtpServlet(SettingsStore store, UserManager userManager, WebSudoManager webSudoManager,
                      LoginUriProvider loginUriProvider, PageBuilderService pageBuilderService) {
        this.store = store;
        this.userManager = userManager;
        this.webSudoManager = webSudoManager;
        this.loginUriProvider = loginUriProvider;
        this.pageBuilderService = pageBuilderService;
        this.constants = new ConstantsService();
    }

    private static String sub(HttpServletRequest req) {
        String p = req.getPathInfo();
        if (p == null) { return ""; }
        while (p.startsWith("/")) { p = p.substring(1); }
        while (p.endsWith("/")) { p = p.substring(0, p.length() - 1); }
        return p;
    }

    private static boolean isRead(HttpServletRequest req) {
        return "GET".equals(req.getMethod()) || "HEAD".equals(req.getMethod());
    }

    private boolean isSystemAdmin(HttpServletRequest req) {
        UserKey k = userManager.getRemoteUserKey(req);
        return k != null && userManager.isSystemAdmin(k);
    }

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = sub(req);
        boolean page = path.equals("admin") || path.isEmpty();
        if (!page && !path.startsWith("api/")) {
            resp.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        if (page && !isRead(req)) {
            resp.sendError(HttpServletResponse.SC_METHOD_NOT_ALLOWED);
            return;
        }
        resp.setHeader("Cache-Control", "no-store");
        resp.setHeader("X-Content-Type-Options", "nosniff");
        if (!authorize(page, req, resp)) { return; }
        if (page) { page(req, resp); } else { api(path.substring(4), req, resp); }
    }

    /* ------------------------------------------------------------------ access */

    /**
     * Every path passes here before anything else: a signed-in Jira administrator with a secure administrator session.
     * A change (anything but GET/HEAD) must also come from the settings page itself: our own header, a JSON body and
     * Jira's XSRF token for this session. Answers the request and returns false when access is refused.
     */
    private boolean authorize(boolean page, HttpServletRequest req, HttpServletResponse resp) throws IOException {
        UserKey user = userManager.getRemoteUserKey(req);
        if (user == null) {
            if (page) { resp.sendRedirect(loginUriProvider.getLoginUri(currentUri(req)).toASCIIString()); }
            else { json(resp, 401, error("ابتدا وارد Jira شوید.")); }
            return false;
        }
        if (!userManager.isAdmin(user) && !userManager.isSystemAdmin(user)) {
            if (page) { resp.sendError(HttpServletResponse.SC_FORBIDDEN, "Jira administrators only"); }
            else { json(resp, 403, error("فقط مدیران Jira به این بخش دسترسی دارند.")); }
            return false;
        }
        if (page) {
            if (!webSudoManager.canExecuteRequest(req)) {
                webSudoManager.enforceWebSudoProtection(req, resp);
                return false;
            }
            return true;
        }
        if (!isRead(req)) {
            /* cross-site requests cannot set custom headers without CORS, which Jira does not grant to plugin servlets */
            if (!"1".equals(req.getHeader("X-ATP-Request"))) { json(resp, 403, error("درخواست نامعتبر است.")); return false; }
            String ct = req.getContentType();
            if (ct == null || !ct.toLowerCase(java.util.Locale.ROOT).startsWith("application/json")) {
                json(resp, 415, error("نوع محتوا باید JSON باشد."));
                return false;
            }
            if (!validToken(req)) {
                Map<String, Object> e = error("نشست این صفحه منقضی شده است. صفحه را تازه کنید و دوباره ذخیره کنید.");
                e.put("xsrf", Boolean.TRUE);
                json(resp, 403, e);
                return false;
            }
        }
        if (!webSudoManager.canExecuteRequest(req)) { json(resp, 401, websudoExpired()); return false; }
        try {
            webSudoManager.willExecuteWebSudoRequest(req);
        } catch (WebSudoSessionException ex) {
            json(resp, 401, websudoExpired());
            return false;
        }
        return true;
    }

    private static Map<String, Object> websudoExpired() {
        Map<String, Object> e = error("نشست امن مدیر منقضی شده است.");
        e.put("websudo", Boolean.TRUE);
        return e;
    }

    private static XsrfTokenGenerator xsrf() {
        try {
            return ComponentAccessor.getComponent(XsrfTokenGenerator.class);
        } catch (RuntimeException | LinkageError e) {          /* changes are then refused, the page still opens */
            return null;
        }
    }

    /** Jira's XSRF token for this session, created if needed; "" when Jira cannot give one (changes are then refused). */
    private static String token(HttpServletRequest req) {
        XsrfTokenGenerator x = xsrf();
        if (x == null) { return ""; }
        try {
            String t = x.generateToken(req);
            return t == null ? "" : t;
        } catch (RuntimeException e) {
            LOG.log(Level.WARNING, "Arass Tech Persian: could not create an XSRF token", e);
            return "";
        }
    }

    private static boolean validToken(HttpServletRequest req) {
        String sent = req.getHeader(TOKEN_HEADER);
        XsrfTokenGenerator x = xsrf();
        if (sent == null || sent.isEmpty() || x == null) { return false; }
        try {
            return x.validateToken(req, sent);
        } catch (RuntimeException e) {
            LOG.log(Level.WARNING, "Arass Tech Persian: could not check an XSRF token", e);
            return false;
        }
    }

    /* ------------------------------------------------------------------ the page */

    private void page(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            pageBuilderService.assembler().resources().requireWebResource(ADMIN_RESOURCES);
        } catch (RuntimeException e) {
            LOG.log(Level.WARNING, "Arass Tech Persian: could not require " + ADMIN_RESOURCES, e);
        }
        resp.setContentType("text/html;charset=UTF-8");
        String ctx = attr(req.getContextPath());
        String res = ctx + "/download/resources/" + ADMIN_RESOURCES + "/";
        PrintWriter w = resp.getWriter();
        w.write("<!DOCTYPE html><html><head><meta charset=\"utf-8\">");
        w.write("<title>Arass Tech Persian</title>");
        w.write("<meta name=\"decorator\" content=\"atl.admin\">");
        w.write("<meta name=\"admin.active.section\" content=\"admin_plugins_menu/upm_section\">");
        w.write("<meta name=\"admin.active.tab\" content=\"atp-admin-link\">");
        w.write("</head><body>");
        w.write("<div id=\"atp-admin\" data-ctx=\"" + ctx + "\" data-version=\"" + attr(Version.VALUE)
                + "\" data-token=\"" + attr(token(req)) + "\" data-sysadmin=\"" + isSystemAdmin(req) + "\">");
        w.write("<noscript>برای استفاده از این صفحه، جاوااسکریپت مرورگر را روشن کنید.</noscript></div>");
        /* fallback when the web resource manager could not add the page's resources (e.g. a custom decorator) */
        w.write("<script>(function(){setTimeout(function(){var r=document.getElementById('atp-admin');"
                + "if(!r||r.getAttribute('data-ready')||window.ATP_ADMIN_LOADED){return;}"
                + "var l=document.createElement('link');l.rel='stylesheet';l.href='" + res + "atp-admin.css';document.head.appendChild(l);"
                + "var s=document.createElement('script');s.src='" + res + "atp-admin.js';document.head.appendChild(s);},2500);})();</script>");
        w.write("</body></html>");
    }

    private static URI currentUri(HttpServletRequest req) {
        StringBuffer b = req.getRequestURL();
        if (req.getQueryString() != null) { b.append('?').append(req.getQueryString()); }
        return URI.create(b.toString());
    }

    private static String attr(String s) {
        if (s == null) { return ""; }
        StringBuilder b = new StringBuilder(s.length() + 8);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '&': b.append("&amp;"); break;
                case '<': b.append("&lt;"); break;
                case '>': b.append("&gt;"); break;
                case '"': b.append("&quot;"); break;
                case '\'': b.append("&#39;"); break;
                default: b.append(c);
            }
        }
        return b.toString();
    }

    /* ------------------------------------------------------------------ JSON api (after authorize) */

    private void api(String what, HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String method = req.getMethod();
        boolean change = "PUT".equals(method) || "POST".equals(method);
        try {
            switch (what) {
                case "settings":
                    if (isRead(req)) { json(resp, 200, store.getSettings()); return; }
                    if (change) { json(resp, 200, store.saveSettings(Json.parseObject(body(req)))); return; }
                    break;
                case "overrides":
                    if (isRead(req)) { json(resp, 200, store.getOverrides()); return; }
                    if (change) {
                        /* custom wording reaches every page and e-mail Persian users see: system administrators only */
                        if (!isSystemAdmin(req)) { json(resp, 403, error("فقط مدیران سیستم Jira می‌توانند متن‌ها را تغییر دهند.")); return; }
                        json(resp, 200, store.saveOverrides(Json.parseObject(body(req))));
                        return;
                    }
                    break;
                case "constants":
                    if (isRead(req)) { json(resp, 200, constants.read()); return; }
                    break;
                default:
                    json(resp, 404, error("یافت نشد."));
                    return;
            }
            json(resp, 405, error("این عملیات پشتیبانی نمی‌شود."));
        } catch (SettingsStore.InvalidOverridesException ex) {
            Map<String, Object> e = error("این متن‌ها برچسب HTML یا نویسه‌هایی دارند که در متن اصلی نیست.");
            e.put("invalid", ex.keys);
            json(resp, 400, e);
        } catch (IllegalArgumentException ex) {
            json(resp, 400, error("داده‌ی ارسالی معتبر نیست."));
        } catch (RuntimeException ex) {
            LOG.log(Level.WARNING, "Arass Tech Persian: request " + what + " failed", ex);
            json(resp, 500, error("خطای داخلی: " + ex.getClass().getSimpleName()));
        }
    }

    private static Map<String, Object> error(String msg) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("error", msg);
        return m;
    }

    private static String body(HttpServletRequest req) throws IOException {
        req.setCharacterEncoding("UTF-8");
        StringBuilder b = new StringBuilder();
        char[] buf = new char[8192];
        try (BufferedReader r = req.getReader()) {
            int n;
            while ((n = r.read(buf)) > 0) {
                b.append(buf, 0, n);
                if (b.length() > MAX_BODY) { throw new IllegalArgumentException("Body too large"); }
            }
        }
        return b.toString();
    }

    private static void json(HttpServletResponse resp, int status, Object o) throws IOException {
        resp.setStatus(status);
        resp.setContentType("application/json;charset=UTF-8");
        resp.getWriter().write(Json.write(o));
    }
}
