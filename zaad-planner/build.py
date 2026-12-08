#!/usr/bin/env python3
"""Build "Zaad: Provision for the Day", a Muslim daily planner for 2027 (1448-1449 AH), as an A5 PDF.

  python3 build.py            # full planner
  SAMPLE=1 python3 build.py   # front matter, January and the first week only (quick check)

Needs: Python 3 with hijridate, Node with Playwright Chromium. Fonts are shared with ../arbaeen-nawawi-book.
"""
import calendar, datetime as dt, json, os, re, subprocess, sys, unicodedata

from hijridate import Gregorian

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "src"))
from content import (EVIDENCE, EV_NUM, SEASONAL, SEA, WEEKLY, SEASON_WEEK_TITLES, MONTHS,  # noqa: E402
                     HIJRI_MONTHS, WEEKDAYS_AR, ADHKAR, NAMES, ARABIC_MANUAL, NARRATOR, NAME_LIVE, SUNNAH_WEEK)
import art  # noqa: E402

YEAR = 2027
SAMPLE = bool(os.environ.get("SAMPLE"))
FREE_SAMPLE = bool(os.environ.get("FREE_SAMPLE"))      # a free preview: front matter, the names, and February (Ramadan)
RAMADAN_BOOK = os.environ.get("EDITION") == "ramadan"  # a small planner for the thirty days of Ramadan 1448 only
RAMADAN_COVER = os.environ.get("COVER") == "ramadan" or RAMADAN_BOOK   # the Ramadan 1448 gift edition cover
BUILD = os.path.join(ROOT, ".build")
# EDITION=weekly builds the slim edition: one week on two facing pages instead of one page per day.
WEEKLY_ED = os.environ.get("EDITION") == "weekly" or FREE_SAMPLE
OUT = os.path.join(ROOT, "Zaad-Planner-2027-sample.pdf" if SAMPLE else "Zaad-Free-Sample-2027.pdf" if FREE_SAMPLE else
                   "Zaad-Muslim-Weekly-Planner-2027.pdf" if WEEKLY_ED else "Zaad-Muslim-Daily-Planner-2027.pdf")
if RAMADAN_BOOK:
    OUT = os.path.join(ROOT, "Zaad-Ramadan-Planner-1448.pdf")
elif RAMADAN_COVER:
    OUT = OUT.replace(".pdf", "-Ramadan.pdf")
RAM_N = 30   # days in Ramadan 1448 (set when the Ramadan book is built)
# Pages left out of the weekly edition, by page title.
WEEKLY_SKIP = ("Goals in six areas", "Memorisation and revision", "Sadaqah and zakah", "Knowledge log", "Next year, in sha Allah")
os.makedirs(BUILD, exist_ok=True)

TITLE = "Zaad"
# The front list "The hadith behind every tick" and the small numbers that point to it. Off: the list is not printed.
TICK_LIST = False
# Arabic of every hadith, taken from the source collections by tools/fetch_arabic.py.
AR = {k: v["ar"] for k, v in json.load(open(os.path.join(ROOT, "src", "arabic.json"), encoding="utf-8")).items()}
AR.update(ARABIC_MANUAL)
AR["arafah_ashura"] = AR["arafah"].rstrip(".") + "، " + AR["ashura"]
AR["qadr_dua"] = AR["qadr"]
AR["The ten best days"] = AR["tendays"]
AR["Follow it with six"] = AR["shawwal"]
AR_KEY = {"arafah": "arafah_ashura"}


def nref(key, ref):
    """The reference with the narrator in front: Abu Hurayrah · al-Bukhari 1."""
    n = NARRATOR.get(key)
    return f"{n} · {ref}" if n else ref


JAN1 = dt.date(YEAR, 1, 1)


def week_of(d):
    """(week number, first day, number of days) for the week that contains d. Weeks run Monday to Sunday; week 1 starts on 1 January."""
    mon0 = JAN1 - dt.timedelta(days=JAN1.weekday())
    n = (d - mon0).days // 7 + 1
    start = max(JAN1, mon0 + dt.timedelta(days=7 * (n - 1)))
    end = min(dt.date(YEAR, 12, 31), mon0 + dt.timedelta(days=7 * n - 1))
    return n, start, (end - start).days + 1


def name_for(d):
    """Index of the name of Allah for a day: the first name of the week for the first half of the week, the second for the rest."""
    n, start, ln = week_of(d)
    names = week_names(n)
    if not names:                                   # the last weeks revise all ninety-nine
        return (d.timetuple().tm_yday * 5) % 99
    return 2 * n - 2 + (0 if (d - start).days < (ln + 1) // 2 or len(names) == 1 else 1)


def week_names(n):
    """Two names of Allah a week covers all ninety-nine in the year; the last weeks are for revision."""
    return NAMES[2 * n - 2:2 * n]


def ar_len(t):
    return len([c for c in t if not unicodedata.combining(c)])


def arp(key, cls="ar"):
    """The Arabic paragraph for a hadith key, or nothing if there is none."""
    t = AR.get(AR_KEY.get(key, key))
    return f'<p class="{cls}" lang="ar" dir="rtl">{t}</p>' if t else ""
MONTH_NAMES = list(calendar.month_name)
DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
AR_DIG = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def hij(d):
    h = Gregorian(d.year, d.month, d.day).to_hijri()
    return h.year, h.month, h.day


def hname(m):
    return HIJRI_MONTHS[m - 1][0]


def all_days():
    d = dt.date(YEAR, 1, 1)
    while d.year == YEAR:
        yield d
        d += dt.timedelta(days=1)


# ---------------------------------------------------------------------------
# What is special about a day
# ---------------------------------------------------------------------------
def day_info(d):
    """Badges, extra ticks and the footer reminder for a date."""
    hy, hm, hd = hij(d)
    wd = d.weekday()
    badges, ticks, remind = [], [], None
    no_fast = (hm == 10 and hd == 1) or (hm == 12 and 10 <= hd <= 13)
    if hm == 9:
        badges.append(f"Ramadan · day {hd}")
        ticks += [("Suhoor", "suhoor"), ("Fasted today", "ramadan"), ("Iftar on time, with dua", "iftar"),
                  ("Tarawih / night prayer", "taraweeh")]
        remind = ("ramadan", "suhoor", "iftar", "taraweeh")[hd % 4]
        if hd >= 20 and (hd + 1) % 2 == 1 and hd + 1 <= 29:
            badges.append(f"Tonight: the {hd + 1}{'st' if hd + 1 == 21 else 'rd' if hd + 1 == 23 else 'th'} night")
            remind = "qadr"
        elif hd >= 20:
            remind = "qadr"
    elif hm == 10 and hd == 1:
        badges.append("Eid al-Fitr")
        ticks += [("Zakat al-Fitr given before the prayer", None), ("Takbir, ghusl and the Eid prayer", None)]
    elif hm == 10:
        ticks.append(("A fast of the six of Shawwal", "shawwal"))
        remind = "shawwal"
    elif hm == 12 and hd <= 9:
        badges.append(f"Dhul-Hijjah · day {hd} of the ten")
        ticks.append(("Takbir, tahlil and tahmid often", "tendays"))
        remind = "tendays"
        if hd == 9:
            badges.append("Day of 'Arafah")
            ticks.append(("Fast of 'Arafah", "arafah"))
            remind = "arafah"
        else:
            ticks.append(("Fasted (first nine days)", "tendays"))
    elif hm == 12 and hd == 10:
        badges.append("Eid al-Adha")
        ticks += [("Takbir, ghusl and the Eid prayer", None), ("Sacrifice (udhiyah)", None)]
        remind = "tendays"
    elif hm == 12 and hd <= 13:
        badges.append("Days of Tashriq")
        ticks.append(("Takbir after each prayer", "tashriq"))
        remind = "tashriq"
    elif hm == 1 and hd == 1:
        badges.append(f"1 Muharram · Hijri new year {hy}")
    elif hm == 1 and hd == 9:
        badges.append("Tasu'a · 9 Muharram")
        ticks.append(("Fast of the ninth (with 'Ashura)", "arafah"))
        remind = "arafah"
    elif hm == 1 and hd == 10:
        badges.append("'Ashura · 10 Muharram")
        ticks.append(("Fast of 'Ashura", "arafah"))
        remind = "arafah"

    sunnah_fast_ok = hm != 9 and not no_fast and not any("Fast of" in t[0] or "Fasted" in t[0] for t in ticks)
    if wd == 4:
        badges.insert(0, "Jumu'ah")
        ticks = [("Ghusl, best clothes, early to Jumu'ah", "jumuah"), ("Surat al-Kahf", "kahf"),
                 ("Dua in the last hour after 'Asr", "hour")] + ticks
        remind = remind or ("kahf", "hour")[d.timetuple().tm_yday // 7 % 2]
    if sunnah_fast_ok and 13 <= hd <= 15:
        badges.append("White day")
        ticks.append(("White-day fast (13 · 14 · 15)", "white"))
        remind = remind or "white"
    elif sunnah_fast_ok and wd in (0, 3):
        ticks.append(("Sunnah fast (Monday / Thursday)", "monthu"))
        remind = remind or "monthu"
    return badges, ticks, remind


# ---------------------------------------------------------------------------
# Small HTML helpers
# ---------------------------------------------------------------------------
PAGES = []  # (html, classes, accent, soft, tab_index, toc_label)


def add(html, cls="", month=None, toc=None, nofoot=False, band=""):
    """band: full-bleed HTML placed behind / above the page content (cover art, day and week headers)."""
    if WEEKLY_ED and any(f"<h1>{t}</h1>" in html for t in WEEKLY_SKIP):
        return
    PAGES.append(dict(html=html, cls=cls, month=month, toc=toc, nofoot=nofoot, band=band))


def interlude(key="Two blessings"):
    """A full page with one hadith. Used where a page is needed to keep facing pages together."""
    w = next(w for w in WEEKLY if w[0] == key)
    add(f'''<div class="center"><div class="cv-r dark"><i></i>{STAR}<i></i></div>{arp(key, "ayah")}
<p class="ayah-en">{w[1]}</p><p class="ref">{nref(key, w[2])}</p></div>''', nofoot=True)


CB = '<i class="cb"></i>'
O = '<i class="o"></i>'
STAR = ('<svg viewBox="0 0 24 24"><path d="M12 1l3.2 5.1 5.9-1.3-1.3 5.9L25 14l-5.2 3.2 1.3 5.9-5.9-1.3L12 27l-3.2-5.2-5.9 1.3'
        ' 1.3-5.9L-1 14l5.2-3.3-1.3-5.9 5.9 1.3z" transform="translate(1.6 -.4) scale(.86)"/></svg>')


def lines(n, cls=""):
    return "".join(f'<div class="ln {cls}"></div>' for _ in range(n))


def cblines(n):
    return "".join(f'<div class="ln cbl">{CB}</div>' for _ in range(n))


def head(title, sub="", ar=""):
    return (f'<div class="ph"><div><h1>{title}</h1>{f"<p>{sub}</p>" if sub else ""}</div>'
            f'{f"<span class=ar lang=ar dir=rtl>{ar}</span>" if ar else ""}</div>')


def box(title, body, cls="", n=None):
    sup = f"<sup>{n}</sup>" if n and TICK_LIST else ""
    return f'<section class="bx {cls}"><h4>{title}{sup}</h4>{body}</section>'


def hcall(key, lead=""):
    """A quote box with one of the tick hadith in Arabic and English."""
    _k, label, text, ref = next(e for e in EVIDENCE + SEASONAL if e[0] == key)
    return f'<div class="callout hx">{f"<em>{lead}</em>" if lead else ""}{arp(key)}<p>{text}</p><span>{nref(key, ref)}</span></div>'


def notes_html(title="Notes"):
    return head(title) + '<div class="dots"></div>'


def ev(key):
    if not TICK_LIST:
        return ""
    """Superscript number that points at the evidence list."""
    if key in EV_NUM:
        return f"<sup>{EV_NUM[key]}</sup>"
    if key in SEA:
        return f"<sup>{len(EVIDENCE) + 1 + [s[0] for s in SEASONAL].index(key)}</sup>"
    return ""


# ---------------------------------------------------------------------------
# Front matter
# ---------------------------------------------------------------------------
def pattern_svg(color, op=.16, sw=.7):
    """Eight-pointed star tiling used on the cover and the month openers."""
    return (f'<svg class="pat" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs>'
            f'<pattern id="p8" width="40" height="40" patternUnits="userSpaceOnUse">'
            f'<g fill="none" stroke="{color}" stroke-width="{sw}" opacity="{op}">'
            f'<rect x="8.3" y="8.3" width="23.4" height="23.4"/>'
            f'<rect x="8.3" y="8.3" width="23.4" height="23.4" transform="rotate(45 20 20)"/>'
            f'<path d="M0 20h3.4M36.6 20H40M20 0v3.4M20 36.6V40M0 0l8.3 8.3M40 0l-8.3 8.3M0 40l8.3-8.3M40 40l-8.3-8.3"/>'
            f'<circle cx="20" cy="20" r="5.2"/></g></pattern></defs>'
            f'<rect width="100%" height="100%" fill="url(#p8)"/></svg>')


def band_orn(cols, rows, size=9.0):
    """A strip of eight-pointed star tiles, drawn as plain vector paths."""
    t = ""
    for r in range(rows):
        for c in range(cols):
            t += f'<use href="#gt" x="{c * 40}" y="{r * 40}"/>'
    return (f'<svg class="orn" width="{cols * size}mm" height="{rows * size}mm" viewBox="0 0 {cols * 40} {rows * 40}">{t}</svg>')


GT_DEF = ('<svg width="0" height="0" style="position:absolute"><defs><g id="gt" fill="none" stroke="#e7c873" stroke-width=".9">'
          '<rect x="8.3" y="8.3" width="23.4" height="23.4"/><rect x="8.3" y="8.3" width="23.4" height="23.4" transform="rotate(45 20 20)"/>'
          '<path d="M0 20h3.4M36.6 20H40M20 0v3.4M20 36.6V40M0 0l8.3 8.3M40 0l-8.3 8.3M0 40l8.3-8.3M40 40l-8.3-8.3"/>'
          '<circle cx="20" cy="20" r="5.2"/></g></defs></svg>')
DAY_ORN = band_orn(6, 3, 8.8)
WEEK_ORN = band_orn(10, 6, 14.8)


def cover():
    if RAMADAN_BOOK:
        return f'''<div class="rcv">
  <div class="rc-top"><b>ZAAD</b><span lang="ar" dir="rtl">زَادُ اليَوْم</span></div>
  <div class="rc-ar" lang="ar" dir="rtl">رَمَضَان</div>
  <div class="rc-t">RAMADAN</div>
  <div class="cv-r"><i></i>{STAR}<i></i></div>
  <div class="rc-p">PLANNER</div>
  <div class="rc-y">1448 AH · 2027</div>
  <div class="rc-s">Thirty days with the Qur'an</div>
</div>'''
    return year_cover()


def year_cover():
    return f'''<div class="cv-arch"><div class="cv-in">
  <div class="cv-moon"><svg viewBox="0 0 60 60"><path d="M40 6a25 25 0 1 0 14 38A21 21 0 0 1 40 6z" fill="#e7c873"/>
    <path d="M46 20l1.9 4.4 4.8.4-3.7 3.1 1.2 4.7-4.2-2.6-4.2 2.6 1.2-4.7-3.7-3.1 4.8-.4z" fill="#e7c873"/></svg></div>
  <div class="cv-ar" lang="ar" dir="rtl">زَادُ اليَوْم</div>
  <div class="cv-t">ZAAD</div>
  <div class="cv-s">Provision for the Day</div>
  <div class="cv-r"><i></i>{STAR}<i></i></div>
  <div class="cv-d">{"A Muslim's Ramadan Planner<br>thirty days with the Qur'an" if RAMADAN_BOOK else "A Muslim's Planner<br>Ramadan 1448 Edition" if RAMADAN_COVER else "A Muslim's Daily Planner<br>lived by the Sunnah"}</div>
  <div class="cv-y">{"1448" if RAMADAN_BOOK else "2027"}</div>
  <div class="cv-h">{"February – March 2027" if RAMADAN_BOOK else "1448 – 1449 AH"}</div>
<div class="cv-q">“And take provision, for the best<br>provision is taqwa.”<span>al-Baqarah 2:197</span></div>
</div></div>'''


def front():
    add(cover(), cls="cover" + (" ramadan" if RAMADAN_COVER else ""), nofoot=True,
        band=art.scene(2, MONTHS[1][3]) if RAMADAN_COVER else art.cover_art())
    add('''<div class="center">
<div class="basm" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
<div class="ayah" lang="ar" dir="rtl">يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَلْتَنظُرْ نَفْسٌ مَّا قَدَّمَتْ لِغَدٍ ۖ وَاتَّقُوا اللَّهَ ۚ إِنَّ اللَّهَ خَبِيرٌ بِمَا تَعْمَلُونَ</div>
<p class="ayah-en">O you who believe, fear Allah, and let every soul look to what it has sent forth for tomorrow.
Fear Allah. Indeed, Allah is fully aware of what you do.</p>
<p class="ref">al-Hashr 59:18</p></div>''', nofoot=True)
    add(f'''<div class="center tp">
<div class="tp-ar" lang="ar" dir="rtl">زَادُ اليَوْم</div>
<div class="tp-t">ZAAD</div><div class="tp-s">Provision for the Day</div>
<div class="cv-r dark"><i></i>{STAR}<i></i></div>
<p class="tp-d">A Muslim's Daily Planner for 2027<br>1448 – 1449 AH</p>
<p class="tp-f">Every day from Fajr to sleep · A hadith in Arabic and English every day<br>Hijri dates · Ramadan and Dhul-Hijjah pages · 53 hadith to live by</p>
<div class="own"><span>This planner belongs to</span><div class="ln"></div><span>If found, please return it. Contact</span><div class="ln"></div></div>
<p class="tp-by">Compiled by Feysel Reshid · <span class="url">diinislaam.com/planner</span></p></div>''', nofoot=True)

    add(f'''<div class="center gift"><div class="cv-r dark"><i></i>{STAR}<i></i></div>
<p class="gt">A gift</p>
<div class="ayah" lang="ar" dir="rtl">{AR["jazak"]}</div>
<p class="ayah-en">“Whoever has a good done to him and says to the one who did it, <i>Jazakallahu khayran</i> (may Allah reward you with good),
has done his utmost in praise.”</p><p class="ref">{nref("jazak", "at-Tirmidhi 2035")}</p>
<div class="gf"><span>To</span><div class="ln"></div><span>From</span><div class="ln"></div><span>Date</span><div class="ln"></div>
<span>My dua for you</span><div class="ln"></div><div class="ln"></div><div class="ln"></div></div></div>''', nofoot=True)

    add(head("Before you begin", "Three notes on what is printed here") + '''
<div class="prose">
<h3>The hadith</h3>
<p>Every hadith in this planner is from the well-known collections and is cited by collection and number, or by
the scholar who graded it. The English is worded briefly for a planner page. Where a hadith is long, only the part
that is needed is given. Read the full text in its source before you teach or quote it.</p>
<h3>The Hijri dates</h3>
<p>The Hijri dates follow the Umm al-Qura calendar. The true start of each month depends on the sighting of the
moon where you live, so a date may fall a day earlier or later. This matters most for Ramadan, the two Eids, the
day of 'Arafah and 'Ashura. Follow your local announcement, and correct the page by hand if you need to.</p>
<h3>The ticks</h3>
<p>The tick boxes are a mirror, not a scoreboard. The five prayers are the obligation. The rest are sunnah acts,
and the Prophet ﷺ said that the most beloved deeds to Allah are the most consistent, even if they are few. Start
with a few, keep them, then add. Keep your ticks between you and Allah.</p>
<h3>Honorifics</h3>
<p>ﷺ stands for <i>sallallahu 'alayhi wa sallam</i>: may Allah send blessings and peace upon him. Say it whenever
you read his name.</p>
</div>
<div class="callout">“The most beloved of deeds to Allah are the most consistent of them, even if they are few.”
<span>al-Bukhari 6464, Muslim 783</span></div>''', toc="Before you begin")

    add("@@TOC@@", toc=None)

    add(head("How to use this planner", "One year, twelve months, fifty-three weeks, 365 days") + f'''
<div class="how">
<div><b>1</b><div><h3>Set the year</h3><p>Write your intention and your goals in six areas of life on the “My year”
pages. Mark the Islamic dates. Choose your Qur'an plan.</p></div></div>
<div><b>2</b><div><h3>Open each month</h3><p>Each month has a theme and an ayah, a calendar with Hijri dates and
a place for your prayer times, and one page for your goals, your habits and a Sunnah for each week. Shade one square in the grid for each day you keep a habit.</p></div></div>
<div><b>3</b><div><h3>Start each week with one hadith</h3><p>The week page gives a hadith to live by and one action
for it. Plan the seven days and review the week before.</p></div></div>
<div><b>4</b><div><h3>Live the day around the prayer</h3><p>The day page is built on the five prayers. Write your
intention in the morning, plan your tasks between the prayers, and tick each act as you do it.</p></div></div>
<div><b>5</b><div><h3>Close the day with muhasabah</h3><p>Before you sleep, write what you thank Allah for, your
best deed, and what you seek forgiveness for. Then sleep with wudu and the adhkar.</p></div></div>
</div>
<div class="keybox"><h4>Reading the day page</h4>
<p><span class="k">{CB}</span> A tick box. Tick it when the act is done.</p>
<p><span class="k">{O}</span> A prayer circle. Fill it for each prayer: the obligatory prayer, on time, in congregation, its sunnah.</p>
{'<p><span class="k"><sup>7</sup></span> A small number. It points to the hadith for that act on the pages “The hadith behind every tick”.</p>' if TICK_LIST else ""}
<p><span class="k badge">Jumu'ah</span> A badge. It marks a special day and adds the ticks that belong to it.</p>
</div>''', toc="How to use this planner")

    # --- evidence pages: Arabic and English, paginated by estimated height ---
    import math

    def ev_pages(items, start, title_sub, toc=None):
        pages, cur, used = [], "", 0.0
        for i, (k, label, text, ref) in enumerate(items):
            a = AR.get(AR_KEY.get(k, k), "")
            h = 11.5 + math.ceil(ar_len(a) / 58) * 7.3 + math.ceil(len(re.sub("<[^>]+>", "", text)) / 84) * 4.3
            if used + h > 172 and cur:
                pages.append(cur); cur, used = "", 0.0
            cur += (f'<div class="evi"><b class="n">{start + i}</b><div><h5>{label}</h5>{arp(k)}'
                    f'<p>{text}</p><span class="rf">{nref(k, ref)}</span></div></div>')
            used += h
        pages.append(cur)
        for j, pg in enumerate(pages):
            add(head("The hadith behind every tick", title_sub + (", continued" if j else ""), "السُّنَّة" if j == 0 and toc else "")
                + f'<div class="evl">{pg}</div>', toc=toc if j == 0 else None)

    if TICK_LIST:
        ev_pages(EVIDENCE, 1, "The daily acts", "The hadith behind every tick")
        ev_pages(SEASONAL[:5], len(EVIDENCE) + 1, "Friday, the week and the month")
        ev_pages(SEASONAL[5:], len(EVIDENCE) + 6, "Ramadan and the seasons of worship")

    # --- a day by the sunnah timeline ---
    tl = [
        ("Before Fajr", "Wake with the dua of waking. Siwak, wudu. Two rak'ahs or more of night prayer, Witr if not yet prayed, istighfar before dawn."),
        ("Fajr", "Two sunnah rak'ahs at home, then Fajr in congregation. Dhikr after the prayer. Morning adhkar. Qur'an."),
        ("Morning", "Set your intention and your three priorities. Seek halal provision with ihsan. Duha prayer once the sun has risen."),
        ("Dhuhr", "Four before, the prayer, two after. A short rest if you can. Lunch with Bismillah and the right hand."),
        ("'Asr", "Pray it on time, before the sun weakens. Evening adhkar from 'Asr to Maghrib. On Friday, dua in the last hour."),
        ("Maghrib", "Break the fast at once if you are fasting. The prayer, then two sunnah rak'ahs. Time for family."),
        ("'Isha", "The prayer, two sunnah rak'ahs, then Witr unless you will rise at night. Avoid idle talk after it."),
        ("Before sleep", "Take account of your day. Wudu. Ayat al-Kursi, the last two verses of al-Baqarah, the three Quls. Lie on your right side."),
    ]
    add(head("A day lived by the Sunnah", "From waking to sleep, built on the five prayers", "يَوْمُ المُسْلِم")
        + '<div class="tl tl2">' + "".join(f'<div><b>{a}</b><p>{b}</p></div>' for a, b in tl) + '</div>' + hcall("jumuah", "And on Friday"),
        toc="A day lived by the Sunnah")


def year_glance():
    out = head(f"{YEAR} at a glance", "Coloured days are marked in the list of Islamic dates") + '<div class="yg">'
    for m in range(1, 13):
        out += f'<div class="mini" style="--ac:{MONTHS[m-1][3]};--soft:{MONTHS[m-1][4]}"><h5>{MONTH_NAMES[m]}</h5><table><tr>'
        out += "".join(f"<th>{c}</th>" for c in "MTWTFSS") + "</tr>"
        for wk in calendar.Calendar(0).monthdayscalendar(YEAR, m):
            out += "<tr>"
            for i, dnum in enumerate(wk):
                if not dnum:
                    out += "<td></td>"
                    continue
                d = dt.date(YEAR, m, dnum)
                _, hm, hd = hij(d)
                cls = "sp" if (hm == 9 or (hm, hd) in ((10, 1), (12, 9), (12, 10), (1, 1), (1, 10))) else ""
                cls += " fr" if i == 4 else ""
                out += f'<td class="{cls}">{dnum}</td>'
            out += "</tr>"
        out += "</table></div>"
    add(out + "</div>", toc=f"{YEAR} at a glance")


def islamic_dates():
    rows = []
    seen = set()
    for d in all_days():
        hy, hm, hd = hij(d)
        ev_ = {(9, 1): "Ramadan begins", (9, 21): "The last ten days begin (first odd night is the night before)",
               (10, 1): "Eid al-Fitr", (12, 1): "Dhul-Hijjah begins: the ten best days",
               (12, 9): "Day of 'Arafah", (12, 10): "Eid al-Adha", (12, 11): "Days of Tashriq (11 to 13)",
               (1, 1): f"Hijri new year {hy}", (1, 10): "'Ashura", (7, 1): "Rajab begins, a sacred month",
               (8, 1): "Sha'ban begins: prepare for Ramadan", (11, 1): "Dhul-Qa'dah begins, a sacred month"}.get((hm, hd))
        if ev_ and (hy, hm, hd) not in seen:
            seen.add((hy, hm, hd))
            rows.append((d, f"{hd} {hname(hm)} {hy}", ev_))
    tr = "".join(f'<tr><td class="g">{d.strftime("%a")} {d.day} {MONTH_NAMES[d.month][:3]}</td><td class="h">{h}</td>'
                 f'<td>{e}</td><td class="c">{CB}</td></tr>' for d, h, e in rows)
    months = []
    for d in all_days():
        hy, hm, hd = hij(d)
        if hd == 1 or d == dt.date(YEAR, 1, 1):
            months.append((d, hy, hm, hd))
    mrow = "".join(f'<span><b>{hname(hm)} {hy}</b> {"from" if hd == 1 else "until late"} '
                   f'{d.day if hd == 1 else ""} {MONTH_NAMES[d.month][:3] if hd == 1 else "January"}</span>'
                   for d, hy, hm, hd in months)
    add(head("Islamic dates 1448 – 1449", "Umm al-Qura calendar. Confirm each with your local moon sighting.", "التَّقْوِيم")
        + f'<table class="idt"><tr><th>{YEAR}</th><th>Hijri</th><th>Occasion</th><th>Local</th></tr>{tr}</table>'
        + f'<div class="hm"><h4>The Hijri months in {YEAR}</h4>{mrow}</div>'
        + '<p class="fine">Tick “Local” once your community has confirmed the date. The white days are the 13th, 14th and '
          '15th of each Hijri month and are marked on every calendar page.</p>',
        toc="Islamic dates 1448 – 1449")


def year_pages():
    add(head("My year with Allah", "Write it once. Return to it every month.", "نِيَّتِي")
        + box("My intention for this year", lines(4))
        + box("The person I want to be when this planner is full", lines(4))
        + box("Three things I will leave for the sake of Allah", cblines(3))
        + box("Three habits I will build, small and constant", cblines(3), n=EV_NUM["constant"])
        + box("My dua for this year", lines(4)), toc="My year")
    areas = [("My Lord", "Prayer, dhikr, dua, tawbah"), ("The Qur'an", "Recitation, memorising, understanding"),
             ("Knowledge", "What I will study, and with whom"), ("Family", "Parents, spouse, children, kin"),
             ("Body and mind", "Sleep, food, strength, calm"), ("Wealth and work", "Halal income, zakah, sadaqah, skill")]
    add(head("Goals in six areas", "One clear goal in each is enough")
        + '<div class="g2">' + "".join(box(f"{a} <em>{b}</em>", lines(5)) for a, b in areas) + "</div>")


def trackers():
    juz = "".join(f"<i>{n}</i>" for n in range(1, 31))
    add(head("Qur'an tracker", "Shade a square for each juz you complete", "القُرْآن")
        + "".join(f'<div class="kh"><h4>Khatmah {k} <span>Started ______ Finished ______</span></h4><div class="juz">{juz}</div></div>'
                  for k in range(1, 6))
        + '<div class="callout">“Recite the Qur\'an, for it will come on the Day of Resurrection as an intercessor for its '
          'companions.”<span>Muslim 804</span></div>'
        + '<p class="fine">One juz a day completes the Qur\'an every month. Four pages after each prayer is one juz a day.</p>',
        toc="Trackers: Qur'an, fasting, sadaqah, dua, knowledge")
    row = "<tr>" + "<td></td>" * 5 + "</tr>"
    add(head("Memorisation and revision", "What is new, and what is kept")
        + '<table class="log"><tr><th style="width:30%">Surah / ayat</th><th>Started</th><th>Memorised</th><th>Revised 1 · 2 · 3</th><th>Heard by</th></tr>'
        + row * 22 + "</table>")
    # fasting year grid
    grid = '<table class="fy"><tr><th></th>' + "".join(f"<th>{n}</th>" for n in range(1, 32)) + "</tr>"
    for m in range(1, 13):
        grid += f"<tr><th>{MONTH_NAMES[m][:3]}</th>"
        nd = calendar.monthrange(YEAR, m)[1]
        for dn in range(1, 32):
            if dn > nd:
                grid += '<td class="x"></td>'
                continue
            d = dt.date(YEAR, m, dn)
            _, hm, hd = hij(d)
            badges, ticks, _r = day_info(d)
            c = "r" if hm == 9 else "n" if ((hm, hd) == (10, 1) or (hm == 12 and 10 <= hd <= 13)) else \
                "s" if any("ast" in t[0] for t in ticks) else ""
            grid += f'<td class="{c}"></td>'
        grid += "</tr>"
    grid += "</table>"
    add(head("Fasting through the year", "Put a tick in each day you fast", "الصِّيَام") + grid
        + '<div class="lg"><span><i class="r"></i>Ramadan</span><span><i class="s"></i>Recommended fast: Monday, Thursday, white days, '
          'Shawwal, the nine days, \'Arafah, \'Ashura</span><span><i class="n"></i>No fasting: Eid and Tashriq</span></div>'
        + box("Fasts I owe from Ramadan", '<div class="mk">' + "".join(f"{CB}" for _ in range(30)) + "</div>"
              '<p class="fine">Make them up before the next Ramadan.</p>')
        + box("Six days of Shawwal", '<div class="mk">' + CB * 6 + "</div>", n=ev_n("shawwal")))
    blank = '<table class="fy px"><tr><th></th>' + "".join(f"<th>{n}</th>" for n in range(1, 32)) + "</tr>"
    for m in range(1, 13):
        nd = calendar.monthrange(YEAR, m)[1]
        blank += f"<tr><th>{MONTH_NAMES[m][:3]}</th>" + "".join(f'<td class="{"x" if n > nd else ""}"></td>' for n in range(1, 32)) + "</tr>"
    add(head("My year of prayer", "Colour one square each night", "الصَّلَاة") + blank + "</table>"
        + '<div class="lg px"><span><i style="background:#0f5a4f"></i>All five on time</span><span><i style="background:#7fb5a6"></i>All five, some late</span>'
          '<span><i style="background:#e7c873"></i>Missed one, made it up</span><span><i></i>A day to repent for</span></div>'
        + '<div class="callout">“The first thing a servant will be called to account for on the Day of Resurrection is his prayer.”'
          '<span>at-Tirmidhi 413, an-Nasa\'i 465</span></div>'
        + '<div class="g2">' + box("What helps me pray on time", lines(2)) + box("What gets in the way", lines(2)) + "</div>")
    row = "<tr>" + "<td></td>" * 4 + "</tr>"
    add(head("Sadaqah and zakah", "What the right hand gives", "الصَّدَقَة")
        + '<div class="zk"><div><span>Zakah due date</span><div class="ln"></div></div><div><span>Wealth above nisab</span><div class="ln"></div></div>'
          '<div><span>Zakah (2.5%)</span><div class="ln"></div></div><div><span>Paid on</span><div class="ln"></div></div></div>'
        + '<table class="log"><tr><th>Date</th><th style="width:44%">Given to / for</th><th>Amount</th><th>Ongoing?</th></tr>'
        + row * 17 + "</table>"
        + '<div class="callout">“Charity does not decrease wealth.”<span>Muslim 2588</span></div>')
    add(head("My dua list", "Ask, and be certain of the answer", "الدُّعَاء")
        + '<table class="log dua"><tr><th style="width:62%">What I am asking Allah for</th><th>Since</th><th>Answered, alhamdulillah</th></tr>'
        + ("<tr>" + "<td></td>" * 3 + "</tr>") * 19 + "</table>"
        + '<p class="fine">Times when dua is answered: the last third of the night, between adhan and iqamah, in sujud, the last hour '
          'of Friday, while fasting and at iftar, when travelling, and when it rains.</p>')
    add(head("Knowledge log", "Books, courses and lectures", "العِلْم")
        + '<table class="log"><tr><th style="width:44%">Title / teacher</th><th>Started</th><th>Finished</th><th>One lesson I will act on</th></tr>'
        + row * 16 + "</table>"
        + '<div class="callout">“Whoever treads a path seeking knowledge, Allah will make easy for him a path to Paradise.”'
          '<span>Muslim 2699</span></div>')


def ev_n(key):
    if key in EV_NUM:
        return EV_NUM[key]
    return len(EVIDENCE) + 1 + [s[0] for s in SEASONAL].index(key)


def seasons():
    ram = [d for d in all_days() if hij(d)[1] == 9]
    eid = next(d for d in all_days() if hij(d)[1:] == (10, 1))
    add(head("Ramadan 1448", f"Expected {ram[0].day} {MONTH_NAMES[ram[0].month]} to {ram[-1].day} {MONTH_NAMES[ram[-1].month]} {YEAR}", "رَمَضَان")
        + '<div class="callout">“Whoever fasts Ramadan with faith and hoping for reward, his previous sins are forgiven.”'
          '<span>al-Bukhari 38, Muslim 760</span></div>'
        + box("My intention for this Ramadan", lines(3))
        + '<div class="g2">' + box("Qur'an goal", lines(3)) + box("Sadaqah goal", lines(3))
        + box("A sin to leave for good", lines(3)) + box("People to feed and to forgive", lines(3)) + "</div>"
        + box("Before it begins", '<div class="ck2">' + "".join(f"<p>{CB}{t}</p>" for t in [
            "Make up fasts I still owe", "Learn the rulings of fasting", "Plan Qur'an: pages per prayer",
            "Calculate and set aside zakah", "Clear my schedule for the last ten", "Seek forgiveness from people I wronged"]) + "</div>"),
        toc="Ramadan 1448: my intention" if RAMADAN_BOOK else "Ramadan and Dhul-Hijjah pages")
    hdr = "<tr><th>Day</th><th>Date</th><th>Fast</th><th>5 prayers</th><th>Tarawih</th><th>Qur'an (juz / pages)</th><th>Sadaqah</th><th>Dua at iftar</th></tr>"
    rows = ""
    for i, d in enumerate(ram):
        rows += (f'<tr class="{"l10" if i >= 20 else ""}"><td>{i + 1}</td><td>{d.strftime("%a")} {d.day} {MONTH_NAMES[d.month][:3]}</td>'
                 + f"<td>{CB}</td>" * 3 + "<td></td>" + f"<td>{CB}</td>" * 2 + "</tr>")
    if len(ram) == 29:
        rows += ('<tr class="l10"><td>30</td><td class="na">if the month is thirty</td>' + f"<td>{CB}</td>" * 3 + "<td></td>"
                 + f"<td>{CB}</td>" * 2 + "</tr>")
    three = "".join(f'<div>{arp(k)}<p>{SEA[k][2]}</p><span class="rf">{nref(k, SEA[k][3])}</span></div>' for k in ("suhoor", "iftar", "taraweeh"))
    add(head("Ramadan day by day", "The last ten days are shaded") + f'<table class="log ram r30">{hdr}{rows}</table>'
        + f'<div class="three">{three}</div>')
    nights = ""
    for i, d in enumerate(ram):
        n = i + 2  # the night after day i+1 is night i+2
        if 21 <= n <= 30 and i + 1 < len(ram) + 1:
            odd = n % 2 == 1
            nights += (f'<tr class="{"odd" if odd else ""}"><td><b>{n}</b>{" · odd" if odd else " · if thirty" if n > len(ram) else ""}</td>'
                       f'<td>{d.strftime("%a")} {d.day} {MONTH_NAMES[d.month][:3]}</td>' + f"<td>{CB}</td>" * 5 + "</tr>")
    add(head("The last ten nights", "Seek Laylat al-Qadr in the odd nights", "لَيْلَةُ القَدْر")
        + '<div class="callout dua"><em>Say often on these nights</em>'
          '<p class="ar" lang="ar" dir="rtl">اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ، فَاعْفُ عَنِّي.</p>'
          '<p class="tr">Allahumma innaka \'afuwwun tuhibbul-\'afwa fa\'fu \'anni</p>'
          '<p>O Allah, You are Pardoning and love to pardon, so pardon me.</p><span>\'A\'ishah · at-Tirmidhi 3513</span></div>'
        + '<table class="log ram"><tr><th>Night</th><th>Evening of</th><th>\'Isha and Fajr in congregation</th><th>Qiyam</th><th>Qur\'an</th>'
          f'<th>Long dua</th><th>Sadaqah</th></tr>{nights}</table>'
        + box("My dua list for these nights", lines(5))
        + '<p class="fine">The night comes before its day: the 21st night is the evening of the 20th fast. I\'tikaf in the last ten is a '
          'sunnah of the Prophet ﷺ (al-Bukhari 2026, Muslim 1172).</p>')
    add(head("Eid al-Fitr and after", f"Expected {eid.strftime('%A')} {eid.day} {MONTH_NAMES[eid.month]} {YEAR}", "عِيدُ الفِطْر")
        + box("Zakat al-Fitr", '<p class="txt">One sa\' of staple food for every member of the household, given to the poor before the '
              'Eid prayer (al-Bukhari 1503, Muslim 984).</p><div class="zk"><div><span>People in my care</span><div class="ln"></div></div>'
              '<div><span>Given to</span><div class="ln"></div></div><div><span>Given on</span><div class="ln"></div></div></div>')
        + box("The sunnah of Eid day", '<div class="ck2">' + "".join(f"<p>{CB}{t}</p>" for t in [
            "Ghusl and best clothes", "Eat dates, an odd number, before leaving", "Takbir on the way to the prayer",
            "Eid prayer with the Muslims", "Return by a different road", "Greet, visit and gladden family"]) + "</div>")
        + box("What I will carry on after Ramadan", cblines(4))
        + box("Six days of Shawwal", '<div class="mk big">' + "".join(f"<span>{CB}<em>date ____</em></span>" for _ in range(6)) + "</div>", n=ev_n("shawwal")))
    if RAMADAN_BOOK:
        return
    dh = [d for d in all_days() if hij(d)[1] == 12 and hij(d)[2] <= 13]
    rows = ""
    for d in dh:
        hd = hij(d)[2]
        label = {9: "'Arafah", 10: "Eid al-Adha", 11: "Tashriq", 12: "Tashriq", 13: "Tashriq"}.get(hd, "")
        fast = "<td class='na'>no fast</td>" if hd >= 10 else f"<td>{CB}</td>"
        rows += (f'<tr class="{"l10" if hd in (9, 10) else ""}"><td><b>{hd}</b> {label}</td><td>{d.strftime("%a")} {d.day} {MONTH_NAMES[d.month][:3]}</td>'
                 f'{fast}<td>{CB}</td><td>{CB}</td><td>{CB}</td><td></td></tr>')
    add(head("The ten days of Dhul-Hijjah", "The best days of the year", "ذُو الحِجَّة")
        + '<div class="callout">“There are no days in which righteous deeds are more beloved to Allah than these days.”'
          '<span>Abu Dawud 2438; al-Bukhari 969</span></div>'
        + f'<table class="log ram"><tr><th>Day</th><th>Date</th><th>Fast</th><th>Takbir</th><th>Qur\'an</th><th>Sadaqah</th><th>A deed I added</th></tr>{rows}</table>'
        + box("Udhiyah (sacrifice)", '<div class="zk"><div><span>Arranged with</span><div class="ln"></div></div><div><span>Shares</span>'
              '<div class="ln"></div></div><div><span>Meat given to</span><div class="ln"></div></div></div>'
              '<p class="fine">Whoever intends to sacrifice does not cut his hair or nails from the start of Dhul-Hijjah until he has '
              'sacrificed (Muslim 1977).</p>'))


def adhkar_pages():
    src = open(os.path.join(ROOT, "..", "hisnul-muslim", "data.js"), encoding="utf-8").read()
    arabic = re.findall(r'"arabic":"((?:[^"\\]|\\.)*)"', src)
    arabic = [json.loads('"' + a + '"') for a in arabic]

    def strip(s):
        s = unicodedata.normalize("NFD", s)
        s = "".join(c for c in s if not unicodedata.combining(c) and c != "ـ")
        s = re.sub("[أإآٱ]", "ا", s).replace("ى", "ي").replace("ٰ", "")
        return re.sub(r"[^ء-ي ]", "", re.sub(r"\s+", " ", s))

    items = ""
    for i, (title, key, en, ref, note) in enumerate(ADHKAR):
        k = strip(key)
        hit = next((a for a in arabic if k in strip(a)), None)
        if not hit:
            sys.exit(f"adhkar not found in hisnul data: {title}")
        ar = re.sub(r"\s+", " ", hit)
        ar = " ".join(re.findall(r"\(\((.*?)\)\)", ar)) or ar  # keep the supplication, drop editorial notes
        ar = re.sub(r"\[[^\]]*\]|\([^)]*\)", "", ar).strip(" .")
        print("adhkar:", title, "|", ar)
        items += (f'<div class="dh"><h5>{title}</h5><p class="ar" lang="ar" dir="rtl">{ar}</p><p>{en}</p>'
                  f'{f"<p class=nt>{note}</p>" if note else ""}<span class="rf">{ref}</span></div>')
        if i == 2:
            add(head("Adhkar to know by heart", "Six short supplications for every day", "الأَذْكَار") + f'<div class="dhl">{items}</div>',
                toc="Adhkar to know by heart")
            items = ""
    t = next(e for e in EVIDENCE if e[0] == "tasbih")
    items += (f'<div class="dh"><h5>After every prayer: thirty-three, thirty-three, thirty-three</h5>{arp("tasbih")}'
              f'<p>{t[2]}</p><span class="rf">{nref("tasbih", t[3])}</span></div>')
    add(head("Adhkar to know by heart", "Continued") + f'<div class="dhl">{items}</div>'
        + '<p class="fine">The Arabic of the six supplications is from Hisn al-Muslim by Sa\'id ibn \'Ali al-Qahtani. For the full morning and evening adhkar, '
          'see that book or diinislaam.com/hisnul-muslim.</p>')


# ---------------------------------------------------------------------------
# Month pages
# ---------------------------------------------------------------------------
HABITS = ["Fajr on time", "Five prayers", "In congregation", "12 sunnah rak'ahs", "Morning adhkar", "Evening adhkar",
          "Qur'an", "Witr", "Duha", "Istighfar ×100", "Sadaqah", "Sleep adhkar"]


def names_pages():
    def cell(i):
        t, a, m = NAMES[i]
        return (f'<div class="nc{" long" if len(t) > 13 else ""}"><b>{i + 1}</b><div class="ar" lang="ar" dir="rtl">{a}</div><i class="o"></i>'
                f'<div class="tx"><h5>{t}</h5><em>{m}</em></div></div>')

    steps = [("Memorise", "Two names every week, on your week page. Say them after each prayer until they are firm, then fill the circle."),
             ("Understand", "Learn what each name means and where it comes in the Qur'an. A name you understand stays with you."),
             ("Call upon Him", "Begin your dua with the name that fits your need: <i>Ya Ghafur</i> for forgiveness, <i>Ya Razzaq</i> for provision, "
                               "<i>Ya Latif</i> in hardship, <i>Ya Hafiz</i> in fear, <i>Ya Fattah</i> when a door is closed."),
             ("Live by them", "He is the Most Merciful, so show mercy. He sees and hears, so guard what you do and say.")]
    add(head("The ninety-nine names of Allah", "Memorise them, understand them, call upon Him by them", "الأَسْمَاءُ الحُسْنَى")
        + '<div class="callout hx"><p class="ar" lang="ar" dir="rtl">وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَىٰ فَادْعُوهُ بِهَا</p>'
          '<p>“To Allah belong the most beautiful names, so call upon Him by them.”</p><span>al-A\'raf 7:180</span></div>'
        + f'<div class="callout hx" style="margin-top:2.4mm">{arp("names99")}<p>“Allah has ninety-nine names, one hundred less one. Whoever preserves them '
          f'will enter Paradise.”</p><span>{nref("names99", "al-Bukhari 2736, Muslim 2677")}</span></div>'
        + '<div class="how nh">' + "".join(f"<div><b>{i}</b><div><h3>{a}</h3><p>{b}</p></div></div>" for i, (a, b) in enumerate(steps, 1)) + "</div>"
        + box("My duas by His names", "".join('<div class="ln lab"><span>Ya</span></div>' for _ in range(4)))
        + '<p class="fine">The list that follows is the well-known one, reported in at-Tirmidhi 3507. Scholars differ on whether the list '
          'itself is the words of the Prophet ﷺ or of a narrator, and Allah has names beyond these. The hadith above is agreed upon.</p>',
        toc="The ninety-nine names of Allah")
    add(head("The ninety-nine names", "1 to 51 · fill the circle when a name is memorised")
        + '<div class="ng">' + "".join(cell(i) for i in range(0, 51)) + "</div>")
    add(head("The ninety-nine names", "52 to 99 · fill the circle when a name is memorised")
        + '<div class="ng">' + "".join(cell(i) for i in range(51, 99)) + "</div>")


def extras_pages():
    marks = [("رَبِّ زِدْنِي عِلْمًا", "My Lord, increase me in knowledge.", "Ta-Ha 20:114", MONTHS[0][3]),
             ("إِنَّ مَعَ الْعُسْرِ يُسْرًا", "Indeed, with hardship comes ease.", "ash-Sharh 94:6", MONTHS[1][3]),
             ("فَاذْكُرُونِي أَذْكُرْكُمْ", "Remember Me, and I will remember you.", "al-Baqarah 2:152", MONTHS[4][3])]
    bm = "".join(f'<div class="bmk" style="--bc:{c}"><i class="hole"></i>{STAR}<div class="bar" lang="ar" dir="rtl">{a}</div>'
                 f'<div class="ben">{e}</div><div class="bref">{r}</div><div class="bz">ZAAD · {YEAR}</div></div>' for a, e, r, c in marks)
    add(head("Bookmarks", "Cut along the dotted line, and punch a hole for a tassel", "فَاصِلُ الكِتَاب") + f'<div class="bms">{bm}</div>'
        + '<p class="fine" style="text-align:center">Print on thick paper or card. Keep one in this planner and give the others away.</p>', toc="Bookmarks and stickers")
    items = [("Fajr", "fajr", 0), ("Dhuhr", "dhuhr", 0), ("'Asr", "asr", 0), ("Maghrib", "maghrib", 0), ("'Isha", "isha", 0),
             ("Qur'an", "", 1), ("Dhikr", "", 1), ("Dua", "", 1), ("Sadaqah", "", 1), ("Duha", "", 1), ("Witr", "", 1), ("Tahajjud", "", 1),
             ("Fasting", "", 2), ("White day", "", 2), ("Ramadan", "", 2), ("Jumu\'ah", "", 2), ("Eid", "", 2), ("'Arafah", "", 2),
             ("Family", "", 3), ("Study", "", 3), ("Work", "", 3), ("Goal", "", 3), ("Done", "", 3), ("Make up", "", 3)]
    cols = ["#0f5a4f", "#5b3a8c", "#8a5a1d", "#1d4e7a"]
    st = "".join(f'<div class="stk" style="--sc:{cols[k]}">{art.ICON[i] if i else ""}{t}</div>' for t, i, k in items * 2)
    add(head("Stickers", "Print on sticker paper, cut and use anywhere in the planner", "مُلْصَقَات") + f'<div class="stks">{st}</div>')


def hijri_span(m):
    first, last = dt.date(YEAR, m, 1), dt.date(YEAR, m, calendar.monthrange(YEAR, m)[1])
    a, b = hij(first), hij(last)
    seq, cur = [], (a[0], a[1])
    while True:
        seq.append(cur)
        if cur == (b[0], b[1]):
            break
        cur = (cur[0], cur[1] + 1) if cur[1] < 12 else (cur[0] + 1, 1)
    en = " · ".join(hname(mm) for _y, mm in seq) + f" {a[0]}" + (f" – {b[0]}" if b[0] != a[0] else "")
    ar = " · ".join(HIJRI_MONTHS[mm - 1][1] for _y, mm in seq)
    return en, ar


def prayer_strip(m):
    """A blank table for the prayer times of your city: four days of the month."""
    nd = calendar.monthrange(YEAR, m)[1]
    days = ("1st", "10th", "20th", f"{nd}th")
    head_ = "".join(f"<th>{p}</th>" for p in ("Fajr", "Sunrise", "Dhuhr", "'Asr", "Maghrib", "'Isha"))
    rows = "".join(f"<tr><th>{lbl}</th>" + "<td></td>" * 6 + "</tr>" for lbl in days)
    return box('Prayer times <em>My city ____________</em>', f'<table class="pt"><tr><th></th>{head_}</tr>{rows}</table>')


def month_pages(m):
    theme, ayah, ref, ac, soft = MONTHS[m - 1]
    en, ar = hijri_span(m)
    add(f'''<div class="mo">
<div class="mo-n">{m:02d}</div><div class="mo-t">{MONTH_NAMES[m]}</div><div class="mo-y">{YEAR}</div>
<div class="mo-ar" lang="ar" dir="rtl">{ar}</div><div class="mo-h">{en}</div>
<div class="mo-th">{theme}</div>
<p class="mo-a">“{ayah}”</p><p class="mo-r">{ref}</p></div>''', cls="opener", month=m, toc=MONTH_NAMES[m], nofoot=True,
        band=art.scene(m, ac))

    # calendar
    cal = '<table class="cal"><tr>' + "".join(f'<th class="{"fr" if i == 4 else ""}">{n[:3]}</th>' for i, n in enumerate(DAY_NAMES)) + "</tr>"
    notes = []
    for wk in calendar.Calendar(0).monthdayscalendar(YEAR, m):
        cal += "<tr>"
        for i, dn in enumerate(wk):
            if not dn:
                cal += '<td class="e"></td>'
                continue
            d = dt.date(YEAR, m, dn)
            hy, hm, hd = hij(d)
            badges, _t, _r = day_info(d)
            sp = [b for b in badges if b not in ("Jumu'ah", "White day") and not b.startswith(("Ramadan · day", "Dhul-Hijjah · day", "Tonight"))]
            if hm == 9 and hd == 1:
                sp.append("Ramadan begins")
            if hm == 12 and hd == 1:
                sp.append("Dhul-Hijjah begins")
            if sp and not (sp == ["Days of Tashriq"] and hd != 11):
                notes.append(f"<b>{dn}</b> {sp[0]}")
            cls = ("fr " if i == 4 else "") + ("ram " if hm == 9 else "") + ("big " if sp else "")
            hl = f"{hd} {hname(hm)[:3]}" if hd == 1 or dn == 1 else str(hd)
            wh = '<i class="wd"></i>' if "White day" in badges else ""
            cal += f'<td class="{cls}"><b>{dn}</b><span>{hl}</span>{wh}</td>'
        cal += "</tr>"
    cal += "</table>"
    add(head(f"{MONTH_NAMES[m]} {YEAR}", en, ar) + cal
        + '<div class="lg"><span><i class="wd"></i>White day (13 · 14 · 15)</span><span><i class="fr"></i>Jumu\'ah</span>'
          '<span><i class="ram"></i>Ramadan</span><span><i class="big"></i>Special day</span></div>'
        + (f'<p class="spd">{" &nbsp;·&nbsp; ".join(notes)}</p>' if notes else "")
        + prayer_strip(m) + box("Dates to remember", lines(2)), month=m)

    add(head(f"{MONTH_NAMES[m]}: my plan", f"Theme of the month: {theme.lower()}")
        + box("My intention this month", lines(2))
        + '<div class="g2">' + box("With my Lord", cblines(3)) + box("With the Qur'an", cblines(3))
        + box("With my family", cblines(3)) + box("Work, study and health", cblines(3)) + "</div>"
        + '<div class="g2">' + box("One habit to build", lines(2)) + box("One habit to leave", lines(2)) + "</div>"
        + box("Sadaqah I plan to give", lines(2)) + box("My dua this month", lines(3)), month=m)

    nd = calendar.monthrange(YEAR, m)[1]
    hg = '<table class="hb"><tr><th></th>' + "".join(
        f'<th class="{"fr" if dt.date(YEAR, m, n).weekday() == 4 else ""}">{n}</th>' for n in range(1, nd + 1)) + "</tr>"
    hg += '<tr class="wdr"><th></th>' + "".join(f'<th>{"MTWTFSS"[dt.date(YEAR, m, n).weekday()]}</th>' for n in range(1, nd + 1)) + "</tr>"
    for h in HABITS + [""]:
        hg += f"<tr><th>{h}</th>" + "".join(
            f'<td class="{"fr" if dt.date(YEAR, m, n).weekday() == 4 else ""}"></td>' for n in range(1, nd + 1)) + "</tr>"
    hg += "</table>"
    add(head(f"{MONTH_NAMES[m]}: habit grid", "Shade one square for each day you keep the habit") + hg
        + '<p class="fine">The empty rows are yours: a page of tafsir, a walk, no phone after \'Isha, a call to your mother.</p>'
        + '<div class="callout">“The most beloved of deeds to Allah are the most consistent of them, even if they are few.”'
          '<span>al-Bukhari 6464, Muslim 783</span></div>', month=m)


def month_review(m):
    add(head(f"{MONTH_NAMES[m]}: looking back", "Take account of yourself before you are taken to account", "مُحَاسَبَة")
        + '<div class="sc">' + "".join(f"<div><span>{t}</span><b>____</b></div>" for t in [
            "Prayers on time", "Prayers in congregation", "Qur'an pages", "Days fasted", "Days I gave sadaqah", "Nights with Witr"]) + "</div>"
        + box("What Allah made easy for me this month", lines(4))
        + box("Where I fell short, and why", lines(4))
        + box("What I will do differently next month", lines(4))
        + box("Someone I need to thank, visit or ask forgiveness from", lines(2)), month=m)


# ---------------------------------------------------------------------------
# Week and day pages
# ---------------------------------------------------------------------------
def assign_weeks():
    """Give each week (keyed by its first day) a hadith, placing the seasonal ones in season."""
    starts = [dt.date(YEAR, 1, 1)] + [d for d in all_days() if d.weekday() == 0 and d != dt.date(YEAR, 1, 1)]
    by_title = {w[0]: w for w in WEEKLY}
    slot = {}
    ram = [d for d in all_days() if hij(d)[1] == 9]
    eid = next(d for d in all_days() if hij(d)[1:] == (10, 1))
    dh1 = next(d for d in all_days() if hij(d)[1:] == (12, 1))

    def week_of(d):
        return max(s for s in starts if s <= d)

    r0 = starts.index(week_of(ram[0]))
    slot[starts[r0 - 1]] = "pre_ramadan"
    for i, k in enumerate(("ramadan1", "ramadan2", "ramadan3", "ramadan4")):
        slot[starts[r0 + i]] = k
    e = starts.index(week_of(eid))
    slot[starts[e] if starts[e] not in slot else starts[e + 1]] = "shawwal"
    slot[week_of(dh1 + dt.timedelta(days=3))] = "dhulhijjah"
    slot[starts[-1]] = "last"
    seasonal_titles = set(SEASON_WEEK_TITLES.values())
    generic = iter([w for w in WEEKLY if w[0] not in seasonal_titles])
    out = {}
    for s in starts:
        out[s] = by_title[SEASON_WEEK_TITLES[slot[s]]] if s in slot else next(generic)
    left = list(generic)
    if left:
        print(f"note: {len(left)} weekly hadith not used: {[w[0] for w in left]}")
    return starts, out


def week_page(n, start, hadith):
    days = [start]
    while (nx := days[-1] + dt.timedelta(days=1)).weekday() != 0 and nx.year == YEAR:
        days.append(nx)
    a, b = days[0], days[-1]
    ha, hb = hij(a), hij(b)
    rng = (f"{a.day} – {b.day} {MONTH_NAMES[b.month]}" if a.month == b.month
           else f"{a.day} {MONTH_NAMES[a.month][:3]} – {b.day} {MONTH_NAMES[b.month][:3]}")
    hr = (f"{ha[2]} – {hb[2]} {hname(hb[1])} {hb[0]}" if ha[1] == hb[1]
          else f"{ha[2]} {hname(ha[1])} – {hb[2]} {hname(hb[1])} {hb[0]}")
    title, text, ref, action = hadith
    rows = ""
    for d in days:
        badges, _t, _r = day_info(d)
        bd = " · ".join(b for b in badges if not b.startswith("Tonight"))
        rows += (f'<tr class="{"fr" if d.weekday() == 4 else ""}"><th>{DAY_NAMES[d.weekday()][:3]}<b>{d.day}</b></th>'
                 f'<td><span>{bd}</span></td></tr>')
    dots = "".join(f"<span>{DAY_NAMES[d.weekday()][0]}{O}</span>" for d in days)
    name = (week_names(n) or NAMES[:1])[0]
    band = (f'<div class="wkb">{WEEK_ORN}<div class="wkb-h"><span class="wn">Week {n}</span><h1>{rng}</h1><p>{hr}</p></div>'
            f'<div class="wkb-q"><span class="lb">Hadith of the week</span><h3>{title}</h3>'
            f'{arp(title)}<p class="q">{text}</p><span class="rf">{nref(title, ref)}</span></div></div>')
    size = ar_len(AR.get(title, "")) * 1.3 + len(text)
    band = band.replace('class="wkb-q"', f'class="wkb-q{" l2" if size > 330 else ""}{" l3" if size > 560 else ""}"')
    body = (f'<div class="act"><div><b>Live it</b>{action}</div><div class="dots7">{dots}</div></div>'
            f'<div class="wkc"><table class="wkt">{rows}</table><div class="wkr">'
            f'<section class="nm"><span class="lb">A name of Allah this week</span><div class="ar" lang="ar" dir="rtl">{name[1]}</div>'
            f'<h3>{name[0]}</h3><p>{name[2]}</p><em>Call upon Him by it in your dua (al-A\'raf 7:180)</em></section>'
            + box("Three goals for this week", cblines(3))
            + box("Last week, honestly", '<div class="sc s2">' + "".join(f"<div><span>{t}</span><b>__</b></div>" for t in [
                "Prayers on time /35", "Qur'an pages", "Days fasted", "Days of sadaqah"]) + "</div>") + "</div></div>")
    return body, band


BASE_TICKS = [("Morning and evening adhkar", "adhkar"), ("Qur'an: from ______ to ______", "quran"), ("Dhikr after every prayer", "tasbih"),
              ("Istighfar ×100", "istighfar"), ("Salawat on the Prophet", "salawat"), ("Sadaqah or a kind act", "sadaqah"),
              ("Parents and kin: call, serve, dua", "kin"), ("Guarded my tongue", "tongue"),
              ("Ayat al-Kursi, end of al-Baqarah", "kursi"), ("Slept with wudu, on my right", "sleep")]
PRAYERS = [("Fajr", "2"), ("Dhuhr", "4+2"), ("'Asr", ""), ("Maghrib", "2"), ("'Isha", "2")]
PICON = {"Fajr": "fajr", "Dhuhr": "dhuhr", "'Asr": "asr", "Maghrib": "maghrib", "'Isha": "isha"}
BLOCKS = ["After Fajr", "Morning", "After Dhuhr", "After 'Asr", "After Maghrib", "After 'Isha"]
SEASON_TITLES = set(SEASON_WEEK_TITLES.values())
# Hadith for the foot of ordinary days: the tick hadith and the shorter weekly ones. (label, text, reference)
FOOT = [f for f in [(e[1], e[2], e[3], e[0]) for e in EVIDENCE] + [(w[0], w[1], w[2], w[0]) for w in WEEKLY if w[0] not in SEASON_TITLES]
        if len(re.sub("<[^>]+>", "", f[1])) < 215 and ar_len(AR[f[3]]) * 1.3 + len(re.sub("<[^>]+>", "", f[1])) < 290]


def names_card(n, cls):
    """The names of Allah to memorise this week, each with a circle to fill once it is firm."""
    names = week_names(n)
    if not names:
        return (f'<section class="{cls} rev"><span class="lb">The names of Allah</span><h5>Revise all ninety-nine</h5>'
                f'<em>Recite them from memory, and call upon Him by them.</em></section>')
    items = "".join(f'<div class="n1{" long" if len(t) > 13 else ""}"><div class="ar" lang="ar" dir="rtl">{a}</div><h5>{O}{t}</h5><em>{m}</em></div>' for t, a, m in names)
    return (f'<section class="{cls}"><span class="lb">Memorise this week · names {2 * n - 1}{f" and {2 * n}" if len(names) > 1 else ""} of 99</span>'
            f'<div class="nrow">{items}</div><span class="lb sub">Call upon Him by them in your dua</span></section>')


def day_page(d, week=None):
    """One day. week = (number, hadith) on the first day of a week: its hadith takes the place of the day's hadith."""
    hy, hm, hd = hij(d)
    wd = d.weekday()
    badges, extra, remind = day_info(d)
    yday = d.timetuple().tm_yday
    bh = "".join(f'<span class="badge">{b}</span>' for b in badges)
    sub = f'{MONTH_NAMES[d.month]} {YEAR} · Ramadan day {hd} of {RAM_N}' if RAMADAN_BOOK else f'{MONTH_NAMES[d.month]} {YEAR} · day {yday} of 365'
    band = (f'<div class="db">{DAY_ORN}<div class="dn">{d.day:02d}</div><div class="dw"><h1>{DAY_NAMES[wd]}</h1>'
            f'<p>{sub}</p></div>'
            f'<div class="dj"><span class="ar" lang="ar" dir="rtl">{WEEKDAYS_AR[wd]} · {str(hd).translate(AR_DIG)} {HIJRI_MONTHS[hm-1][1]}</span>'
            f'<p>{hd} {hname(hm)} {hy}</p></div></div>')
    ni = name_for(d)
    nt, na, nm = NAMES[ni]
    band = band[:-6] + (f'<div class="dnm"><span class="ar" lang="ar" dir="rtl">{na}</span>'
                        f'<div class="nt"><small>Name {ni + 1} of 99</small><b>{nt}</b><em>{nm}</em></div><i>{NAME_LIVE[ni]}</i></div></div>')
    hdr = f'<div class="niy"><span>My intention today</span><i></i>{bh}</div>'
    # salah table
    st = ('<table class="sal"><tr><th></th><th>Fard</th><th>On time' + ev("ontime") + '</th><th>Jama\'ah' + ev("jamaah")
          + '</th><th>Sunnah' + ev("rawatib") + '</th></tr>')
    for p, s in PRAYERS:
        st += (f"<tr><th>{art.ICON[PICON[p]]}{p}</th><td>{O}</td><td>{O}</td><td>{O}</td>"
               + (f"<td>{O}<em>{s}</em></td>" if s else '<td class="na">–</td>') + "</tr>")
    st += "</table>"
    st += (f'<div class="xtra"><span>{O}Duha{ev("duha")}</span><span>{O}Witr{ev("witr")}</span>'
           f'<span>{O}Night prayer{ev("qiyam")}</span></div>')
    ticks = "".join(f'<p class="sp">{CB}{t}{ev(k) if k else ""}</p>' for t, k in extra)
    ticks += "".join(f"<p>{CB}{t}{ev(k)}</p>" for t, k in BASE_TICKS)
    left = box("Salah", st, "salah") + box("Sunnah of the day", f'<div class="tk{" dense" if len(extra) >= 4 or week else ""}{" xd" if week and len(extra) >= 2 else ""}">{ticks}</div>', "ticks")
    plan = "".join(f'<div class="blk"><span>{b}</span><div class="ln cbl">{CB}</div>{"" if week else f'<div class="ln cbl">{CB}</div>'}</div>' for b in BLOCKS)
    right = (box("Three that matter most", "".join(f'<div class="ln num"><b>{i}</b></div>' for i in (1, 2, 3)), "top3")
             + box("My day between the prayers", plan, "plan"))
    # reminder
    if remind == "qadr":
        label, text, ref, akey = ("The dua of Laylat al-Qadr", "O Allah, You are Pardoning and love to pardon, so pardon me.",
                                  "at-Tirmidhi 3513", "afuww")
    elif remind == "arafah":
        label, text, ref, akey = (("The day of 'Arafah", "“Fasting the day of 'Arafah, I hope from Allah that it expiates the year before it and "
                                   "the year after it.”", "Muslim 1162", "arafah") if hm == 12 else
                                  ("The day of 'Ashura", "“Fasting the day of 'Ashura, I hope from Allah that it expiates the year before it.”",
                                   "Muslim 1162", "ashura"))
    elif remind:
        akey, label, text, ref = SEA[remind]
    else:
        label, text, ref, akey = FOOT[(yday * 29) % len(FOOT)]
    text = re.sub(r"\s+", " ", text)
    strip = (f'<div class="strip"><span>Water</span><b>{art.ICON["drop"] * 8}</b><span>My heart today</span>'
             f'<b>{art.ICON["heart"] * 5}</b><span>Sleep</span><u></u><span>h</span></div>')
    bottom = (strip + '<div class="g2 eve">'
              + box("Alhamdulillah for", "".join(f'<div class="ln num"><b>{i}</b></div>' for i in (1, 2, 3)), n=EV_NUM["shukr"])
              + box("Before I sleep", '<div class="ln lab"><span>Best deed</span></div><div class="ln lab"><span>I seek forgiveness for</span></div>'
                    '<div class="ln lab"><span>Tomorrow, in sha Allah</span></div>') + "</div>"
              + f'<div class="rem{" lg" if ar_len(AR.get(AR_KEY.get(akey, akey), "")) * 1.3 + len(text) > 300 else ""}">{STAR}<div><b>{label}</b>{arp(akey)}<p>{text} <span>{nref(akey, ref)}</span></p></div></div>')
    if week:
        n, (title, text, ref, action) = week
        size = ar_len(AR.get(title, "")) * 1.3 + len(re.sub("<[^>]+>", "", text)) + len(re.sub("<[^>]+>", "", action)) * .6
        bottom = bottom[:bottom.index('<div class="rem')] + (
            f'<div class="rem wkrem{" l2" if size > 250 else ""}{" l3" if size > 350 else ""}"><div><b>Week {n} · Hadith of the week · {title}</b>{arp(title)}'
            f'<p>{text} <span>{nref(title, ref)}</span></p><p class="live"><i>Live it</i>{action}</p></div>'
            + names_card(n, "nmm") + "</div>")
    return hdr + f'<div class="cols"><div class="c1">{left}</div><div class="c2">{right}</div></div>' + bottom, band


# ---------------------------------------------------------------------------
# Weekly edition: one week on two facing pages
# ---------------------------------------------------------------------------
SHORT = {"Ghusl, best clothes, early to Jumu'ah": "Ghusl, go early", "Dua in the last hour after 'Asr": "Last-hour dua",
         "Iftar on time, with dua": "Iftar on time", "Tarawih / night prayer": "Tarawih", "A fast of the six of Shawwal": "Shawwal fast",
         "Takbir, tahlil and tahmid often": "Takbir often", "Fasted (first nine days)": "Fasted", "Zakat al-Fitr given before the prayer": "Zakat al-Fitr",
         "Takbir, ghusl and the Eid prayer": "Eid prayer", "Sacrifice (udhiyah)": "Udhiyah", "Fast of the ninth (with 'Ashura)": "Fast of the 9th",
         "White-day fast (13 · 14 · 15)": "White-day fast", "Sunnah fast (Monday / Thursday)": "Sunnah fast", "Takbir after each prayer": "Takbir after prayers"}
MINI_TICKS = [("Morning adhkar", "adhkar"), ("Evening adhkar", "adhkar"), ("Qur'an", "quran"), ("Dhikr after prayers", "tasbih"),
              ("Istighfar ×100", "istighfar"), ("Salawat", "salawat"), ("Sadaqah", "sadaqah"), ("Sleep adhkar", "kursi")]


def day_block(d):
    hy, hm, hd = hij(d)
    badges, extra, _r = day_info(d)
    bh = "".join(f'<span class="badge">{b}</span>' for b in badges)
    pr = "".join(f"<span>{art.ICON[PICON[p]]}{O}<em>{p}</em></span>" for p, _s in PRAYERS)
    pr += '<i class="sep"></i>' + "".join(f"<span>{O}<em>{t}</em></span>" for t in ("Duha", "Witr", "Night"))
    ticks = "".join(f'<p class="sp">{CB}{SHORT.get(t, t)}{ev(k) if k else ""}</p>' for t, k in extra)
    ticks += "".join(f"<p>{CB}{t}{ev(k)}</p>" for t, k in MINI_TICKS)
    return (f'<div class="dbk{" fri" if d.weekday() == 4 else ""}"><div class="dbh"><b>{d.day:02d}</b><span class="wd">{DAY_NAMES[d.weekday()]}</span>'
            f'<span class="hj">{hd} {hname(hm)}</span><span class="ar" lang="ar" dir="rtl">{WEEKDAYS_AR[d.weekday()]}</span>{bh}</div>'
            f'<div class="dbb"><div class="dl"><div class="pr">{pr}</div><div class="tk3">{ticks}</div></div>'
            f'<div class="dr">{cblines(4)}<div class="ln lab"><span>Alhamdulillah for</span></div></div></div></div>')


def week_spread(n, start, hadith, month):
    days = [start]
    while (nx := days[-1] + dt.timedelta(days=1)).weekday() != 0 and nx.year == YEAR:
        days.append(nx)
    _body, band = week_page(n, start, hadith)
    title, text, ref, action = hadith
    left = [d for d in days if d.weekday() < 3]
    right = [d for d in days if d.weekday() >= 3]
    fill = '<div class="gap"></div>'
    assert len(PAGES) % 2 == 1, "a week must open on a left-hand page"
    add(f'<div class="act"><div><b>Live it</b>{action}</div></div>' + "".join(day_block(d) for d in left) + (fill if len(left) < 3 else ""),
        cls="week wk2", month=month, band=band.replace('class="wkb"', 'class="wkb sm"'))
    add('<div class="wfoot">' + names_card(n, "nm n2")
        + '<div class="sc s3">' + "".join(f"<div><span>{t}</span><b>__</b></div>" for t in [
            "Prayers on time /35", "Qur'an pages", "Days fasted", "Days of sadaqah"]) + "</div></div>"
        + "".join(day_block(d) for d in right) + (fill if len(right) < 4 else ""),
        cls="wk2", month=month)


def week_starts():
    return [JAN1] + [d for d in all_days() if d.weekday() == 0 and d != JAN1]


def sunnah_box(m):
    """A Sunnah to practise in each week that starts in this month."""
    rows = ""
    for n, st in enumerate(week_starts(), 1):
        if st.month == m:
            text, ref = SUNNAH_WEEK[(n - 1) % len(SUNNAH_WEEK)][:2]
            rows += (f'<div class="sw"><b>Week {n}<em>{st.day} {MONTH_NAMES[m][:3]}</em></b>{CB}'
                     f'<span>{text}<i>{ref}</i></span></div>')
    return box("A Sunnah to practise each week", rows, "sunw")


def month_pages_weekly(m):
    """Opener, calendar and one combined page: intention, goals and the habit grid."""
    theme = MONTHS[m - 1][0]
    month_pages(m)
    plan, grid = PAGES.pop(-2), PAGES.pop()
    table = re.search(r'<table class="hb">.*?</table>', grid["html"], re.S).group(0)
    add(head(f"{MONTH_NAMES[m]}: my month", f"Theme of the month: {theme.lower()}")
        + box("My intention this month", lines(2))
        + '<div class="g2">' + box("Goals", cblines(2)) + box("One habit to build, one to leave", lines(2)) + "</div>"
        + f'<div class="hbs">{table}</div>'
        + sunnah_box(m)
        + box("A day I changed", '<p class="fine" style="margin:0">At the end of the month: one thing I did this month that I did not do last month.</p>' + lines(1)),
        month=m)


def sample_end():
    add(f'''<div class="center"><div class="cv-r dark"><i></i>{STAR}<i></i></div>
<p class="gt">Continue the year</p>
<p class="ayah-en" style="max-width:100mm">This free sample is February 1448, the month of Ramadan. The full planner has all twelve months,
each with its own picture and theme, every day of 2027 with its Hijri date, the Ramadan and Dhul-Hijjah pages, the trackers,
the ninety-nine names with two to memorise each week, and a hadith in Arabic and English for every week.</p>
<p class="ayah-en" style="max-width:100mm;margin-top:4mm">It comes as a weekly edition, one week on two pages, to carry in your bag,
and a daily edition with a page for every day.</p>
<p class="ref" style="margin-top:8mm"><span class="url" style="font-size:11pt">diinislaam.com/planner</span></p></div>''', nofoot=True)


def build_weekly():
    front()
    if FREE_SAMPLE:
        adhkar_pages()
        names_pages()
    else:
        year_glance()
        islamic_dates()
        year_pages()
        trackers()
        seasons()
        adhkar_pages()
        names_pages()
        extras_pages()
    starts, hw = assign_weeks()
    cur = 0
    for n, s in enumerate(starts, 1):
        if SAMPLE and n > 3:
            break
        if FREE_SAMPLE and s.month != 2:
            continue
        if s.month != cur:
            if len(PAGES) % 2 == 1:
                month_review(cur) if cur else interlude()
            cur = s.month
            month_pages_weekly(cur)
        week_spread(n, s, hw[s], cur)
    month_review(cur)
    if FREE_SAMPLE:
        sample_end()
    else:
        back()


def back():
    add(head(f"{YEAR}: my year in review", "Deeds are only judged by their endings", "خِتَام")
        + '<div class="sc">' + "".join(f"<div><span>{t}</span><b>____</b></div>" for t in [
            "Khatmahs of the Qur'an", "Ayat memorised", "Days fasted", "Books finished", "Habits built", "Habits left"]) + "</div>"
        + box("The greatest gifts Allah gave me this year", lines(4))
        + box("My hardest test, and what it taught me", lines(4))
        + box("The deed I most hope Allah accepts", lines(2))
        + box("What I must repair before next year", lines(2)) + hcall("shukr"), toc="Year in review")
    add(head("Next year, in sha Allah", "Carry forward what is constant")
        + box("Habits I will keep", cblines(4)) + box("Goals I carry forward", cblines(4))
        + box("A new intention", lines(5))
        + '<div class="callout">“Take account of yourselves before you are taken to account.”'
          '<span>A saying of \'Umar ibn al-Khattab, may Allah be pleased with him</span></div>')
    if len(PAGES) % 2 == 0:
        interlude("Deeds are by their endings")
    add(f'''<div class="center">
<div class="cv-r dark"><i></i>{STAR}<i></i></div>
<div class="ayah" lang="ar" dir="rtl">سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ</div>
<p class="ayah-en">Glory be to You, O Allah, and praise. I bear witness that none has the right to be worshipped but
You. I seek Your forgiveness and I turn to You in repentance.</p>
<p class="ref">The supplication at the end of a gathering · at-Tirmidhi 3433</p>
<p class="tp-by" style="margin-top:22mm">{TITLE}: Provision for the Day · {YEAR}<br><span class="url">diinislaam.com/planner</span></p></div>''', nofoot=True)


# ---------------------------------------------------------------------------
# The Ramadan planner: thirty days, one page each, with the Qur'an plan, the last ten nights and Eid
# ---------------------------------------------------------------------------
def juz_pages(n):
    """First and last page of juz n in the standard 604-page Madani mushaf (juz 1 is pages 1 to 21)."""
    return (1, 21) if n == 1 else (20 * (n - 1) + 2, 604 if n == 30 else 20 * n + 1)


def ramadan_front(ram):
    add(cover(), cls="cover ramadan rbook", nofoot=True, band=art.ramadan_book_art())
    add('''<div class="center">
<div class="basm" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
<div class="ayah" lang="ar" dir="rtl">شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ وَبَيِّنَاتٍ مِّنَ الْهُدَىٰ وَالْفُرْقَانِ ۚ فَمَن شَهِدَ مِنكُمُ الشَّهْرَ فَلْيَصُمْهُ</div>
<p class="ayah-en">The month of Ramadan, in which the Qur'an was revealed as guidance for the people, with clear proofs of guidance and
the criterion. So whoever sees the month, let him fast it.</p>
<p class="ref">al-Baqarah 2:185</p></div>''', nofoot=True)
    a, b = ram[0], ram[-1]
    add(f'''<div class="center tp">
<div class="tp-ar" lang="ar" dir="rtl">زَادُ اليَوْم</div>
<div class="tp-t">ZAAD</div><div class="tp-s">Ramadan Planner</div>
<div class="cv-r dark"><i></i>{STAR}<i></i></div>
<p class="tp-d">A Muslim's Ramadan Planner<br>Ramadan 1448 AH · {a.day} {MONTH_NAMES[a.month]} to {b.day} {MONTH_NAMES[b.month]} {YEAR} (expected)</p>
<p class="tp-f">A page for every day · The Qur'an in thirty days · The last ten nights · Eid al-Fitr<br>A hadith in Arabic and English for every day</p>
<div class="own"><span>This planner belongs to</span><div class="ln"></div><span>If found, please return it. Contact</span><div class="ln"></div></div>
<p class="tp-by">Compiled by Feysel Reshid · <span class="url">diinislaam.com/planner</span></p></div>''', nofoot=True)
    add(f'''<div class="center gift"><div class="cv-r dark"><i></i>{STAR}<i></i></div>
<p class="gt">A gift for Ramadan</p>
<div class="ayah" lang="ar" dir="rtl">{AR["jazak"]}</div>
<p class="ayah-en">“Whoever has a good done to him and says to the one who did it, <i>Jazakallahu khayran</i> (may Allah reward you with good),
has done his utmost in praise.”</p><p class="ref">{nref("jazak", "at-Tirmidhi 2035")}</p>
<div class="gf"><span>To</span><div class="ln"></div><span>From</span><div class="ln"></div><span>Date</span><div class="ln"></div>
<span>My dua for you</span><div class="ln"></div><div class="ln"></div><div class="ln"></div></div></div>''', nofoot=True)
    add(head("Your Ramadan in five steps", "How the pages are meant to be used")
        + '<div class="how">' + "".join(f"<div><b>{i}</b><div><h3>{t}</h3><p>{x}</p></div></div>" for i, (t, x) in enumerate([
            ("Before it begins", "Write your intention and your goals. Tick the things you want ready: the fasts you owe, your Qur'an plan, your zakah."),
            ("Every day", "Each day page is built on the five prayers. Tick suhoor, the fast, iftar with its dua and tarawih as you do them."),
            ("The Qur'an", "The plan page divides the Qur'an into thirty parts, one juz a day. Tick each day when you have read it."),
            ("The last ten nights", "Seek Laylat al-Qadr in the odd nights. The night-by-night table helps you stand, read and ask."),
            ("Eid and after", "Zakat al-Fitr, the sunnah of Eid day, and the six days of Shawwal, so that the habits of Ramadan carry on.")], 1)) + "</div>"
        + '<div class="callout">“The most beloved of deeds to Allah are the most consistent of them, even if they are few.”'
          '<span>al-Bukhari 6464, Muslim 783</span></div>'
        + '<div class="prose"><h3>The dates</h3><p>The Hijri dates follow the Umm al-Qura calendar. Ramadan begins with the sighting of the moon where you live, so '
          'your first day may be a day earlier or later than printed. Follow your local announcement, and correct the pages by hand.</p></div>',
        toc="Your Ramadan in five steps")
    add("@@TOC@@", toc=None)


def juz_plan_page():
    def half(rng):
        rows = "".join(f'<tr><td><b>{n}</b></td><td>{juz_pages(n)[0]} to {juz_pages(n)[1]}</td><td>{CB}</td><td></td></tr>' for n in rng)
        return f'<table class="log qz"><tr><th>Day · Juz</th><th>Pages</th><th>Read</th><th>On</th></tr>{rows}</table>'
    add(head("The Qur'an in Ramadan", "One juz a day: day 1 is juz 1, day 30 is juz 30", "القُرْآن")
        + '<div class="callout">“Recite the Qur\'an, for it will come on the Day of Resurrection as an intercessor for its companions.”<span>Muslim 804</span></div>'
        + f'<div class="g2">{half(range(1, 16))}{half(range(16, 31))}</div>'
        + '<p class="fine">Pages are for the standard 604-page mushaf. A juz is twenty pages, so four pages after each of the five prayers is one juz a day. '
          'If the month has twenty-nine days, read two juz on one day. If you read more slowly, write your own pages in the table and finish what is left in the last ten nights.</p>',
        toc="The Qur'an in Ramadan: a juz a day")


def meal_pages(ram):
    half = (len(ram) + 1) // 2
    for k, chunk in enumerate((ram[:half], ram[half:])):
        rows = "".join(f'<tr><td>{ram.index(d) + 1}</td><td>{d.strftime("%a")} {d.day} {MONTH_NAMES[d.month][:3]}</td><td></td><td></td><td></td></tr>' for d in chunk)
        add(head("Suhoor and iftar", f"Days {ram.index(chunk[0]) + 1} to {ram.index(chunk[-1]) + 1} · plan, shop, share")
            + f'<table class="log mp"><tr><th>Day</th><th>Date</th><th>Suhoor</th><th>Iftar</th><th>Fed or invited</th></tr>{rows}</table>'
            + ('<div class="callout">“Whoever feeds a fasting person will have a reward like his, without any reduction in the fasting person\'s reward.”<span>at-Tirmidhi 807</span></div>' if k == 0 else
               '<p class="fine">Break the fast on fresh dates if you have them, or water, and say the dua before you eat (see “Ramadan day by day”).</p>'),
            toc="Suhoor and iftar planner" if k == 0 else None)


def checkin_page():
    items = "".join(f'<div class="bx"><h4>{t}</h4><div class="ln lab"><span>Qur\'an I read</span></div><div class="ln lab"><span>A habit I built</span></div>'
                    f'<div class="ln lab"><span>What I will do better</span></div></div>' for t in (
                        "Week 1 · days 1 to 7", "Week 2 · days 8 to 14", "Week 3 · days 15 to 21", "Week 4 · days 22 to 28", "Days 29 and 30"))
    add(head("Weekly check-in", "Pause, count, and ask Allah for help", "مُحَاسَبَة") + items, toc="Weekly check-in")


def review_page():
    add(head("Ramadan in review", "Deeds are only judged by their endings", "خِتَام")
        + '<div class="sc">' + "".join(f"<div><span>{t}</span><b>____</b></div>" for t in [
            "Days fasted", "Juz of the Qur'an read", "Nights stood in prayer", "Sadaqah given", "Fasts to make up", "Habits to keep"]) + "</div>"
        + box("What Ramadan taught me", lines(4))
        + box("A habit I will carry on after Ramadan", cblines(4))
        + box("People I forgave, and people I asked to forgive me", lines(3)) + hcall("shukr"), toc="Ramadan in review")



CHILD_AR = "فَكُنَّا نَصُومُهُ بَعْدُ، وَنُصَوِّمُ صِبْيَانَنَا، وَنَجْعَلُ لَهُمُ اللُّعْبَةَ مِنَ الْعِهْنِ، فَإِذَا بَكَى أَحَدُهُمْ عَلَى الطَّعَامِ أَعْطَيْنَاهُ ذَاكَ، حَتَّى يَكُونَ عِنْدَ الْإِفْطَارِ"   # al-Bukhari 1960


def children_intro():
    rows = "".join(f'<tr><td><b>Child {n}</b></td><td></td><td></td><td></td></tr>' for n in range(1, 6))
    add(head("Children in Ramadan", "A page for each child, from one to five", "الأَطْفَال")
        + f'<div class="callout hx"><p class="ar" lang="ar" dir="rtl">{CHILD_AR}</p>'
          '<p>“We used to fast it afterwards, and we made our boys fast. We made toys of wool for them, and when one of them cried for food '
          'we gave him a toy, until it was time to break the fast.”</p>'
          '<span>Ar-Rubayyi\' bint Mu\'awwidh, about the fast of \'Ashura · al-Bukhari 1960</span></div>'
        + '<div class="prose"><p>Fasting becomes obligatory at puberty. Before that, children are encouraged and trained gently, as the Companions did: '
          'a half day first, then a full day as they grow. Praise every try, and let them break the fast with the family at iftar.</p></div>'
        + f'<table class="log kids"><tr><th></th><th>Name</th><th>Age</th><th>This Ramadan I will try</th></tr>{rows}</table>'
        + box("A small reward we agreed on", lines(2))
        + box("What I want my children to love about Ramadan", lines(3)),
        toc="Children in Ramadan")


def family_fast_page():
    def block(a, b):
        hd = "<tr><th>Child</th>" + "".join(f"<th>{d}</th>" for d in range(a, b + 1)) + "</tr>"
        rows = "".join(f"<tr><td class=\"nm\"><small>Child {n} · name</small></td>" + f"<td>{O}</td>" * (b - a + 1) + "</tr>" for n in range(1, 6))
        return f'<table class="log fam">{hd}{rows}</table>'
    add(head("Children's fasting tracker", "Fill a circle for each day a child fasts, half a day or a whole day", "صِيَامُ الأَطْفَال")
        + block(1, 15) + block(16, 30)
        + '<p class="fine">Half a day (until Dhuhr) is a good start. You can shade the circle half for a half day, and fill it for a full day.</p>'
        + box("A word of praise for each of them", lines(3)), toc="Children's fasting tracker")


def child_page(n):
    cells = "".join(f'<span><b>{d}</b><em>½</em>{O}<em>full</em>{O}</span>' for d in range(1, 31))
    sm7 = '<i class="o sm"></i>' * 7
    wk = "".join(f"<tr><td><b>Week {w}</b></td>" + f"<td>{sm7}</td>" * 4 + "</tr>" for w in range(1, 6))
    add(head(f"Child {n}", "My Ramadan", "رَمَضَان")
        + '<div class="zk"><div><span>My name</span><div class="ln"></div></div><div style="flex:.4"><span>My age</span><div class="ln"></div></div></div>'
        + box("My fasts · ½ a half day · full a whole day", f'<div class="cfg">{cells}</div>')
        + box("My week", f'<table class="cwk"><tr><th></th><th>I prayed</th><th>I read Qur\'an</th><th>A kind deed</th><th>I gave sadaqah</th></tr>{wk}</table>')
        + '<div class="g2">' + box("A good deed I did", lines(3)) + box("My dua", lines(3)) + "</div>",
        toc=f"Child {n}: my Ramadan")


def children_pages():
    children_intro()
    family_fast_page()
    for n in range(1, 6):
        child_page(n)


def build_ramadan():
    global RAM_N
    ram = [d for d in all_days() if hij(d)[1] == 9]
    RAM_N = len(ram)
    ramadan_front(ram)
    start = len(PAGES)
    seasons()                       # intention, day by day, last ten nights, Eid al-Fitr
    four = PAGES[start:]
    del PAGES[start:]
    PAGES.append(four[0]); PAGES.append(four[1])
    juz_plan_page()
    meal_pages(ram)
    for i, d in enumerate(ram):
        db, dband = day_page(d, None)
        toc = ("Ramadan, days 1 to 10" if i == 0 else "Days 11 to 20" if i == 10 else f"Days 21 to {RAM_N}" if i == 20 else None)
        add(db, cls="day" + (" fri" if d.weekday() == 4 else ""), month=d.month, band=dband, toc=toc)
    checkin_page()
    children_pages()
    PAGES.append(four[2]); PAGES.append(four[3])
    review_page()
    if len(PAGES) % 2 == 0:
        interlude("Deeds are by their endings")
    add(f'''<div class="center">
<div class="cv-r dark"><i></i>{STAR}<i></i></div>
<div class="ayah" lang="ar" dir="rtl">سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ</div>
<p class="ayah-en">Glory be to You, O Allah, and praise. I bear witness that none has the right to be worshipped but
You. I seek Your forgiveness and I turn to You in repentance.</p>
<p class="ref">The supplication at the end of a gathering · at-Tirmidhi 3433</p>
<p class="tp-by" style="margin-top:22mm">{TITLE}: Ramadan Planner · 1448 AH<br><span class="url">diinislaam.com/planner</span></p></div>''', nofoot=True)


# ---------------------------------------------------------------------------
# Assemble
# ---------------------------------------------------------------------------
def build():
    assert len(WEEKLY) >= 53 + 0, len(WEEKLY)
    if RAMADAN_BOOK:
        build_ramadan()
    elif WEEKLY_ED:
        build_weekly()
    else:
        build_daily()
    render()


def build_daily():
    front()
    year_glance()
    islamic_dates()
    year_pages()
    trackers()
    seasons()
    adhkar_pages()
    names_pages()
    extras_pages()
    starts, hw = assign_weeks()
    wn = 0
    last_month = 12 if not SAMPLE else 1
    for d in all_days():
        if d.month > last_month or (SAMPLE and d.day > 10):
            break
        if d.day == 1:
            month_pages_weekly(d.month)
        wk = None
        if d in hw:
            wn += 1
            wk = (wn, hw[d])
        db, dband = day_page(d, wk)
        add(db, cls="day" + (" fri" if d.weekday() == 4 else "") + (" wkday" if wk else ""), month=d.month, band=dband)
    back()


CALLOUT_AR = [("The most beloved of deeds", "constant"), ("Recite the Qur", "quran"), ("Charity does not decrease", "charity_short"),
              ("Whoever treads a path", "The path of knowledge"), ("Whoever fasts Ramadan with faith", "ramadan"),
              ("There are no days", "tendays"), ("The first thing a servant", "firstaccount"), ("Take account of yourselves", "umar")]


def render():
    # table of contents
    toc = "".join(f'<tr class="{"m" if p["cls"] == "opener" else ""}"><td>{p["toc"]}</td><td class="pg">{i + 1}</td></tr>'
                  for i, p in enumerate(PAGES) if p["toc"])
    body = []
    for i, p in enumerate(PAGES):
        h = p["html"].replace("@@TOC@@", head("Contents") + f'<table class="toc">{toc}</table>')
        for snippet, key in CALLOUT_AR:
            if '<div class="callout">“' + snippet in h:
                ci = h.index('<div class="callout">“' + snippet)      # not i: that is the page number below
                cj = h.index("<span>", ci) + 6
                if NARRATOR.get(key):
                    h = h[:cj] + NARRATOR[key] + " · " + h[cj:]
                h = h[:ci] + '<div class="callout">' + arp(key) + h[ci + len('<div class="callout">'):]
        h = h.replace("ﷺ", '<span class="saw">ﷺ</span>')
        if WEEKLY_ED:
            for a, b in (("A Muslim's Daily Planner", "A Muslim's Weekly Planner"), ("Reading the day page", "Reading the week pages"),
                         ("fifty-three weeks, 365 days", "fifty-three weeks, each on two pages"),
                         ("Live the day around the prayer", "Live each day around the prayer"),
                         ("The day page is built on the five prayers. Write your\nintention in the morning, plan your tasks between the prayers, and tick each act as you do it.",
                          "Each week opens flat on two pages, with a block for every day built on the five prayers. Fill a circle for each prayer, tick each sunnah act as you do it, and write your tasks beside it."),
                         ("Before you sleep, write what you thank Allah for, your\nbest deed, and what you seek forgiveness for. Then sleep with wudu and the adhkar.",
                          "Before you sleep, write one thing you thank Allah for and seek His forgiveness. At the end of the week, count your prayers, Qur'an, fasts and sadaqah."),
                         ("The week page gives a hadith to live by and one action\nfor it. Plan the seven days and review the week before.",
                          "The week opens with a hadith to live by, one action for it, and a name of Allah to call upon."),
                         ("Every day from Fajr to sleep", "A week on two pages"),
                         ("A hadith in Arabic and English every day", "A hadith in Arabic and English every week")):
                h = h.replace(a, b)
        else:
            for a, b in (("The week page gives a hadith to live by and one action\nfor it. Plan the seven days and review the week before.",
                          "The first day of each week carries the hadith of the week, one action to live it, and a name of Allah to call upon."),
                         ("a calendar with Hijri dates, a\ngoals page and a habit grid.", "a calendar with Hijri dates, and one page for your intention, goals and habit grid.")):
                h = h.replace(a, b)
        m = p["month"]
        style = f' style="--ac:{MONTHS[m-1][3]};--soft:{MONTHS[m-1][4]}"' if m else ""
        side = "r" if i % 2 == 0 else "l"
        tab = f'<div class="tab" style="top:{29 + (m - 1) * 14.4:.1f}mm">{MONTH_NAMES[m][:3]}</div>' if m and p["cls"] != "opener" else ""
        foot = "" if p["nofoot"] else f'<div class="pf"><span>{TITLE} · {"Ramadan 1448" if RAMADAN_BOOK else YEAR}</span><b>{i + 1}</b></div>'
        body.append(f'<div class="page {side} {p["cls"]}"{style}>{p["band"]}<div class="in">{h}</div>{tab}{foot}</div>')
    css = open(os.path.join(ROOT, "src", "planner.css"), encoding="utf-8").read()
    html = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{TITLE}: {"Ramadan Planner 1448" if RAMADAN_BOOK else f"Provision for the Day {YEAR}"}</title>'
            f'<link rel="stylesheet" href="../../arbaeen-nawawi-book/fonts/fonts.css"><style>{css}</style></head><body>' + GT_DEF
            + "".join(body) + "</body></html>")
    hp = os.path.join(BUILD, "planner.html")
    open(hp, "w", encoding="utf-8").write(html)
    subprocess.run(["node", os.path.join(ROOT, "render.js"), hp, OUT], check=True)
    print(f"{len(PAGES)} pages -> {OUT}")


if __name__ == "__main__":
    build()
