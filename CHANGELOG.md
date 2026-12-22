# Changelog

## Unreleased
- Assets: date and date-time attributes on the object create and edit forms open the Jalali picker instead of Jira's
  Gregorian calendar (a click on the date box or its calendar button, or Enter / ↓ / Space in it). The chosen date is
  written through the form's own date picker, so Assets stores it exactly as before; the time box beside it stays Jira's.

## 2.0.2.jira11 — date tooltips
- Date tooltips show two lines: the full Jalali date (with the time, for date-time values) and, below it, the Gregorian
  date in English the way Jira writes it (`20/Dec/26 10:59 AM`, from the instance's own date format). Before, every
  date tooltip ended up Jalali only, including the ones that were meant to show the Gregorian date. Jira's own tooltips
  (the issue list) show the two lines too.

## 2.0.1.jira11 — security
- Custom wording on the Translations tab can no longer carry HTML or script. Jira shows many translated texts as HTML,
  so a saved text may only use the tags its original text uses (the bundled Persian text or Jira's English text), exactly
  as written there, and no more `"` `'` `>` `` ` `` `\` or character references (`&#39;`…) than the original has.
  Texts that break this are refused when saving (their rows turn red), and texts like that saved with an earlier version
  are no longer applied: they stay in the list so they can be fixed or cleared, and `atlassian-jira.log` names them.
- Only Jira **system** administrators can save custom wording. Jira administrators still see it and can export it.
- Every change made on the settings page needs Jira's XSRF token for the session; a page left open across a new login
  asks to be refreshed.
- The settings servlet is marked `@AdminOnly`, so Jira itself lets only administrators in, and every path goes through
  one access check (signed in, administrator, secure administrator session).
- Removed two endpoints the settings page no longer used (`PUT …/atp/api/constants` and `…/atp/api/status`); status,
  priority, resolution and issue type names are saved through Jira's own Translations screen, as before.
- The JSON reader refuses text nested more than 64 levels deep or cut short (answered with 400 instead of a server error).
- Build: `tools/test.sh` checks the wording rules and the JSON reader, and `tools/build.sh` runs it first; the dictionary
  pasted into the settings page is read as JSON and written back, so it can only be data; every jar gets a
  `.sha256` file to publish with the release (see the README for checking it before installing).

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
