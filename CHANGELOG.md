# Changelog

## 2.0.0.jira11 — Jira 11
- Targets Jira Software / Jira Service Management Data Center 11 (Jakarta EE, Java 21).
- The settings servlet uses `jakarta.servlet` instead of `javax.servlet`.
- Build: compiles to Java 21 (`JAVA_RELEASE` overrides it), works in Git Bash on Windows (`python` fallback, line endings kept).
- Spring context uses the version-free `spring-beans.xsd`; `.gitattributes` keeps shell scripts LF so they run on Linux servers.
- `tools/build.sh` refuses versions Jira cannot install (use `2.0.0` or `2.0.0.dev`, not `2.0.0-dev`),
  and stamps versions with a qualifier (`2.0.0.jira11`) whole, so the next build can replace them.
- Fixed for Jira 11: date fields got a second, empty Jalali box (and the time-zone value «Asia/Tehran»), because Jira 11
  adds a hidden `:offset` input to every date field.
- New Jalali date and date-time picker, laid out like Jira's own: year and month arrows around «امروز», no week numbers,
  a time row for date-time fields, a guide line with the Gregorian date as Jira stores it, and تأیید / پاک کردن / لغو.
  A click on a day only selects it; تأیید writes it. The picker now uses the page font, so it follows the font setting.
- New settings: «تاریخ شمسی برای همه‌ی کاربران» and «تقویم شمسی برای همه‌ی کاربران» show Jalali dates and the Jalali picker
  to every user, whatever their language (off by default). Users who are not Persian get the dates only; relative times
  and other texts stay in their language.
- Jalali dates are shown in the right order on left-to-right pages.
- The Persian date-format hint keeps the spaces around its example: «از قالب تاریخ (مثلاً ۲۵ مهر ۱۴۰۵) استفاده کنید».
  Date-time fields show a time in the example too: «۲۵ مهر ۱۴۰۵، ساعت ۰۹:۳۰».
- Customer portal: the hint above date fields, which Jira's Persian language pack leaves in English, is shown in Persian:
  «تاریخ و ساعت را به این شکل وارد کنید: ۲۵ مهر ۱۴۰۵، ساعت ۰۹:۳۰.»
- Right-to-left layout, fixed for Jira 11:
  - dropdown arrows sit on the left, no longer on top of the text;
  - Epic Link, Sprint and other search dropdowns keep their left and right borders;
  - rules written with CSS nesting (e.g. the attachment drop zone's icon) are mirrored too;
  - English field names on the issue view keep their colon at the end («t-date:», not «:t-date»).

## 1.2.0 — free & open source
- The app is now free and open source under the MIT license.
- Removed the 30-day trial, license keys and the license tab; nothing is ever locked.

## 1.1.4
- Fixed: a date chosen in the Jalali picker was rejected by Jira ("invalid date format, use d/MMM/yy").
  The picker now sends the Gregorian value with English month abbreviations, which Jira 10 accepts.

## 1.1.3
- Date fields show the Jalali date **inside the field** (e.g. «۴ مهر ۱۴۰۵»). Jira still stores the Gregorian value.
- Dates can be typed in Jalali: «۱۵ مهر ۱۴۰۵», «1405/7/15» or «۱۵/۷/۱۴۰۵».

## 1.1.2
- Customer portal: the Jalali picker now opens on the first click (button, field or keyboard focus).
- Status / priority / resolution / issue-type names are saved through Jira's own Translations screen,
  so they are kept reliably for Persian users.
