<div dir="rtl">

# فارسی‌ساز Jira — Arass Tech Persian

افزونه‌ی **رایگان و متن‌باز** برای فارسی کردن کامل **Jira Software** و **Jira Service Management** نسخه‌ی **Data Center**:
ترجمه‌ی کامل، چیدمان راست‌به‌چپ، فونت وزیرمتن و تاریخ شمسی.

[📦 دانلود آخرین نسخه](../../releases/latest) · [📘 راهنمای نصب (PDF)](docs/install-guide-fa.pdf) · [تغییرات نسخه‌ها](CHANGELOG.md)

![صفحه‌ی تنظیمات افزونه](docs/images/settings.png)

## امکانات

- **ترجمه‌ی کامل فارسی** رابط Jira و Jira Service Management، به‌صورت یک زبان جدید: «Persian (Iran)»
- **چیدمان راست‌به‌چپ** با دو سوئیچ جدا: یکی برای کارشناسان و مدیران، یکی برای پورتال مشتریان
- **فونت وزیرمتن** داخل خود افزونه، بدون نیاز به اینترنت
- **تاریخ شمسی**: نمایش تاریخ‌ها به شمسی، به‌همراه تقویم انتخاب تاریخ شمسی
  - خود فیلد تاریخ شمسی را نشان می‌دهد، مثلاً «۴ مهر ۱۴۰۵».
  - داده‌ها در Jira همچنان میلادی ذخیره می‌شوند.
- **جهت هوشمند متن**: هر پاراگراف بر اساس اولین حرفش راست‌چین یا چپ‌چین می‌شود.
- **ویرایشگر راست‌به‌چپ** برای توضیحات و نظرها
- **ارقام فارسی یا لاتین** در تاریخ‌ها
- **صفحه‌ی تنظیمات** در بخش مدیریت:
  - روشن و خاموش کردن هر قابلیت
  - ویرایش هر متن ترجمه، با امکان خروجی و ورودی JSON
  - نام فارسی وضعیت‌ها، اولویت‌ها، نتیجه‌ها و انواع مسئله
- **بی‌اثر روی کاربران انگلیسی**: زبان، راست‌چین شدن و تاریخ شمسی فقط برای کاربرانی است که زبانشان فارسی است. تم ظاهری و فونت حروف فارسی برای همه اعمال می‌شود که از صفحه‌ی تنظیمات قابل خاموش کردن است.

## سازگاری

| | |
|---|---|
| Jira | Data Center ‏11.x |
| Jira Service Management | Data Center ‏11.x |
| جاوا | 21 یا بالاتر (همان جاوای Jira 11) |

## نصب سریع

راهنمای کامل، قدم‌به‌قدم و با تصویر در فایل [docs/install-guide-fa.pdf](docs/install-guide-fa.pdf) است. خلاصه‌ی نصب روی لینوکس:

</div>

```bash
# 0) the jar and its .sha256 file are in your home folder on the server
#    (e.g. scp arasstech-persian-jsm-2.0.2.jira11.jar arasstech-persian-jsm-2.0.2.jira11.jar.sha256 USER@SERVER:)
#    check the download first: it must print "OK", otherwise do not install it
(cd ~ && sha256sum -c arasstech-persian-jsm-2.0.2.jira11.jar.sha256)
P=/var/atlassian/application-data/jira/plugins/installed-plugins   # <jira-home>/plugins/installed-plugins

# 1) stop Jira
sudo systemctl stop jira

# 2) remove the previous version (if any) and install the new one
sudo sh -c "rm -f $P/arasstech-persian-jsm-*.jar"
sudo install -o jira -g jira -m 644 ~/arasstech-persian-jsm-2.0.2.jira11.jar "$P"/
sudo ls -l "$P" | grep arasstech

# 3) start Jira
sudo systemctl start jira
```

<div dir="rtl">

پیش از نصب، فایل `.sha256` همان نسخه را هم از صفحه‌ی انتشار بگیرید و با دستور قدم ۰ بررسی کنید؛ اگر «OK» چاپ نشد، فایل را نصب نکنید. در ویندوز: خروجی `Get-FileHash -Algorithm SHA256` را با متن فایل `.sha256` مقایسه کنید.

همه‌ی دستورها را با همان کاربری بزنید که فایل را در پوشه‌ی خانگی‌اش گذاشته‌اید. اگر Jira به‌صورت سرویس `jira` نصب نشده، به‌جای `systemctl` از `sudo /opt/atlassian/jira/bin/stop-jira.sh` و `sudo -u jira /opt/atlassian/jira/bin/start-jira.sh` استفاده کنید.

بعد از بالا آمدن Jira، هر کاربر از **پروفایل ← ترجیحات ← زبان** گزینه‌ی **Persian (Iran)** را انتخاب می‌کند.

## ساخت از کد منبع

پیش‌نیازها: JDK 21 یا بالاتر، python3، و فایل‌های API خود Jira. فایل‌های Atlassian در این مخزن نیستند و از نصب Jira خودتان کپی می‌شوند.

</div>

```bash
sudo bash tools/collect-jira-api.sh /opt/atlassian/jira   # copies Jira's API jars into ./lib
bash tools/build.sh 2.0.2.jira11                          # → dist/arasstech-persian-jsm-2.0.2.jira11.jar (+ .sha256)
```

<div dir="rtl">

## مجوز

این افزونه با مجوز [MIT](LICENSE) منتشر شده و استفاده، تغییر و انتشار آن آزاد است.
فونت وزیرمتن، اثر صابر راستی‌کردار، با مجوز SIL Open Font License 1.1 همراه افزونه است.
Jira و Atlassian نشان‌های تجاری Atlassian هستند و این پروژه وابسته به Atlassian نیست ([NOTICE](NOTICE.md)).

ساخته‌شده توسط [Arass Tech](https://arasstech.ir).

</div>

---

## English

**Arass Tech Persian** is a free, open-source (MIT) app that adds a complete Persian (Farsi) experience to
**Jira Software / Jira Service Management Data Center 11.x**: full translation (a new "Persian (Iran)" language),
right-to-left layout for agents and the customer portal, the bundled Vazirmatn typeface, and Jalali (Shamsi) dates
with a Jalali date picker. Data is still stored in Gregorian. English users are not affected.

- **Download:** [latest release](../../releases/latest)
- **Verify:** every release has a `.sha256` file next to the jar. Run `sha256sum -c <jar>.sha256` (it must print `OK`),
  or on Windows compare `Get-FileHash -Algorithm SHA256 <jar>` with it, before installing.
- **Install:** stop Jira, copy the jar into `<jira-home>/plugins/installed-plugins/`, start Jira
  (on a cluster, use the shared home).
  Each user then picks *Profile → Preferences → Language → Persian (Iran)*.
- **Build:** `bash tools/collect-jira-api.sh` then `bash tools/build.sh <version>` (JDK 21+).
- Jira and Atlassian are trademarks of Atlassian. This project is not affiliated with Atlassian.

This branch targets Jira 11 (Jakarta EE). For Jira 10, use release 1.2.0.
