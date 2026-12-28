import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LayoutGrid,
  Heart,
  Download,
  WifiOff,
  ArrowLeft,
  ArrowRight,
  Search,
  Star,
  Users,
  Monitor,
  ShieldCheck,
  Volume2,
  VolumeX,
  Check,
  ChevronLeft,
  Sparkles,
  House,
  Info,
  Trophy,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { GameArt, gameArtUrls } from "../components/game-art";
import type { WordLength } from "../games/word/rules";
import type { Mode } from "../games/types";
import { WordGame } from "../games/word/word-game";
import { PropertyGame } from "../games/property/property-game";
import { LudoGame } from "../games/ludo/ludo-game";
import { BilliardsGame } from "../games/billiards/billiards-game";
import { TankGame } from "../games/tank/tank-game";
import ReflexGame from "../games/reflex/reflex-game";
import { RacingGame } from "../games/racing/racing-game";
import { DominoGame } from "../games/domino/domino-game";
import { setupOffline } from "../lib/offline";
import { gameAudio, playSound } from "../lib/game-audio";
import { useGameSound } from "../hooks/use-game-sound";
import { useGameProgress } from "../hooks/use-game-progress";
import { progressSummary, isGameId } from "../lib/game-progress";
import hero from "../assets/lamma-hero.asset.json";
export const Route = createFileRoute("/")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string | undefined; category?: string | undefined; view?: string | undefined } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["category"] === "string" && s["category"] ? { category: s["category"] } : {}),
    ...(typeof s["view"] === "string" && s["view"] ? { view: s["view"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "لمّة | ألعاب حلوة، بدون نت" },
      {
        name: "description",
        content:
          "ثماني ألعاب عربية خفيفة وممتعة. تحدّ الكمبيوتر أو العب مع أصحابك على نفس الجهاز، حتى بدون إنترنت.",
      },
      { property: "og:title", content: "لمّة | وقت اللعب يجمعنا" },
      {
        property: "og:description",
        content: "ألعاب عربية للكمبيوتر والهاتف، مع أصحابك أو ضد الكمبيوتر.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});
const games = [
  {
    id: "word",
    name: "خمن الكلمة",
    desc: "٥ أو ٦ أحرف، ٦ محاولات… هل تفك الشفرة؟",
    category: "ذكاء",
    tag: "تحدٍّ لعقلك",
    time: "٥ دقائق",
    color: "mint",
  },
  {
    id: "property",
    name: "مدينة الأحلام",
    desc: "اشترِ، ابنِ، وكن أغنى لاعب في المدينة!",
    category: "لوحية",
    tag: "خطط واربح",
    time: "٢٠ دقيقة",
    color: "peach",
  },
  {
    id: "pool",
    name: "بلياردو",
    desc: "ركّز، صوّب، وخلي الضربة لك.",
    category: "مهارة",
    tag: "دقة وتركيز",
    time: "١٠ دقائق",
    color: "lilac",
  },
  {
    id: "ludo",
    name: "لودو",
    desc: "ارمِ النرد، وسابق أصحابك إلى النهاية.",
    category: "لوحية",
    tag: "تحدّي الأصحاب",
    time: "١٥ دقيقة",
    color: "rose",
  },
  {
    id: "tanks",
    name: "معركة الدبابات",
    desc: "جهّز دبابتك… الهدف في انتظارك!",
    category: "حماس",
    tag: "جاهز للمعركة؟",
    time: "٥ دقائق",
    color: "sand",
  },
    {
    id: "reflex",
    name: "ردود الفعل السريعة",
    desc: "انتظر الإشارة واضغط في اللحظة المناسبة!",
    category: "حماس",
    tag: "سرعة وتركيز",
    time: "دقيقتان",
    color: "mint",
  },
  {
    id: "racing",
    name: "سباق السيارات",
    desc: "راوغ السيارات واهرب من الازدحام بأسرع وقت!",
    category: "حماس",
    tag: "سرعة ومراوغة",
    time: "٣ دقائق",
    color: "sand",
  },
    {
    id: "domino",
    name: "الدومينو",
    desc: "طابق الأرقام وأنهِ أحجارك قبل منافسك!",
    category: "ذكاء",
    tag: "كلاسيكية وجماعية",
    time: "٥ دقائق",
    color: "lavender",
  },
];
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
function Home() {
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  const category = ["ذكاء", "لوحية", "مهارة", "حماس"].includes(search.category ?? "")
    ? search.category!
    : "الكل";
  const query = search.q ?? "",
    view = search.view === "favorites" ? "favorites" : "all";
  const setCategory = (v: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => ({ ...prev, category: v === "الكل" ? undefined : v }),
    });
  const setQuery = (v: string) =>
    void navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, q: v || undefined }) });
  const setView = (v: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => ({ ...prev, view: v === "all" ? undefined : v }),
    });

  const [hydrated, setHydrated] = useState(false),
    [selected, setSelected] = useState<string | null>(null),
    [mode, setMode] = useState<Mode>("computer"),
    [wordLength, setWordLength] = useState<WordLength>(6),
    [playing, setPlaying] = useState(false),
    [session, setSession] = useState(0),
    [info, setInfo] = useState(false),
    [install, setInstall] = useState(false),
    [prompt, setPrompt] = useState<InstallEvent | null>(null),
    [offline, setOffline] = useState(false),
    [connected, setConnected] = useState(true);
  const { sound, toggleSound } = useGameSound();
  const { progress, ready, saved, startRound, favorite } = useGameProgress();
  const favorites = progress.favorites;
  const summary = progressSummary(progress);
  const arabic = (n: number) => n.toLocaleString("ar-u-nu-arab");
  useEffect(() => {
    setHydrated(true);
    const update = () => setConnected(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const capture = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", capture);
    void setupOffline(() => setOffline(true), hero.url, gameArtUrls);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("beforeinstallprompt", capture);
    };
  }, []);
  const chosen = games.find((g) => g.id === selected),
    filtered = games.filter(
      (g) =>
        (category === "الكل" || g.category === category) &&
        g.name.includes(query) &&
        (view !== "favorites" || (isGameId(g.id) && favorites.includes(g.id))),
    );
  const open = (id: string) => {
    setSelected(id);
    setPlaying(false);
  };
  function start() {
    if (!selected || !ready || playing) return;
    startRound(selected);
    setPlaying(true);
    setSession((s) => s + 1);
    playSound("start");
  }
  return (
    <div className="app-shell" dir="rtl">
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label="لمّة الرئيسية">
          <span className="brand-mark">
            <img src="/favicon.svg" alt="" width={52} height={52} />
          </span>
          <b>
            لمّة<span className="brand-dot">.</span>
          </b>
        </Link>
        <span className="sidebar-caption">وقت اللعب يجمعنا</span>
        <nav>
          <small>مساحتك للمرح</small>
          <button
            className={view === "all" ? "nav-item selected" : "nav-item"}
            onClick={() => {
              void navigate({
                to: ".",
                search: (prev) => ({ ...prev, view: undefined, category: undefined }),
              });
            }}
          >
            <LayoutGrid size={20} />
            كل الألعاب<span>{arabic(games.length)}</span>
          </button>
          <button
            className={view === "favorites" ? "nav-item selected" : "nav-item"}
            onClick={() => setView("favorites")}
          >
            <Heart size={20} />
            المفضلة{favorites.length > 0 && <span>{favorites.length}</span>}
          </button>
          <button className="nav-item" onClick={() => setInstall(true)}>
            <Download size={20} />
            ثبّت لمّة
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="offline-note">
            <span className="offline-icon">
              <WifiOff size={22} />
            </span>
            <b>المتعة ما تحتاج نت!</b>
            <p>
              كل ألعابك معك،
              <br />
              وين ما كنت.
            </p>
            <span className="little-stars">✦ ✧</span>
          </div>
          <button className="nav-item" onClick={() => setInfo(true)}>
            <Info size={19} />
            عن لمّة
          </button>
          <p className="sidebar-foot">
            صُنعت للّحظات الحلوة <Heart size={12} />
          </p>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <House size={17} />
            <ChevronLeft size={14} />
            <span>{view === "favorites" ? "المفضلة" : "كل الألعاب"}</span>
          </div>
          <div className="top-controls">
            <span className="connection-badge">
              <i />
              {!connected ? "تلعب بدون نت" : offline ? "جاهز بدون نت" : "بدون نت بعد التثبيت"}
            </span>
            <button
              className="icon-button"
              aria-label={sound ? "كتم أصوات الألعاب" : "تشغيل أصوات الألعاب"}
              aria-pressed={sound}
              title={sound ? "كتم أصوات الألعاب" : "تشغيل أصوات الألعاب"}
              onClick={toggleSound}
            >
              {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
            <div className="avatar">☺</div>
          </div>
        </header>
        <div className="page-content">
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">
                <Sparkles size={15} />
                ألعاب بسيطة، متعة كبيرة
              </span>
              <h1>
                الوناسة تبدأ هنا<span>ومعك في كل مكان.</span>
              </h1>
              <p>
                خذ لك بريك، اختر لعبتك، وتحدّ نفسك أو أصحابك.
                <br />
                ثماني ألعاب حلوة… بدون نت، وبدون تعقيد!
              </p>
              <button
                className="dark-button"
                onClick={() =>
                  document.getElementById("games")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                يلا نلعب <ArrowLeft size={18} />
              </button>
              <div className="hero-small">
                <span>
                  <Check size={14} />
                  بدون تسجيل
                </span>
                <span>
                  <Check size={14} />
                  مجانية بالكامل
                </span>
              </div>
            </div>
            <div className="hero-visual">
              <img
                src={hero.url}
                width={1536}
                height={1024}
                alt="يد ألعاب وكرات بلياردو ونرد وقطع ألعاب ملونة"
                fetchPriority="high"
              />
              <span className="hero-sticker">
                <Star size={15} fill="currentColor" /> خلّها لمّة!
              </span>
            </div>
          </section>
          <section className="benefits">
            <div>
              <span className="benefit-icon mint-icon">
                <WifiOff size={21} />
              </span>
              <p>
                <b>العب بدون إنترنت</b>
                <small>حمّلها مرة، والعب في أي وقت</small>
              </p>
            </div>
            <div>
              <span className="benefit-icon peach-icon">
                <Users size={22} />
              </span>
              <p>
                <b>لحالك أو مع أصحابك</b>
                <small>كمبيوتر أو منافس على نفس الجهاز</small>
              </p>
            </div>
            <div>
              <span className="benefit-icon lilac-icon">
                <Monitor size={21} />
              </span>
              <p>
                <b>على أي شاشة</b>
                <small>على الكمبيوتر والجوال بكل سهولة</small>
              </p>
            </div>
          </section>
          <section className="progress-panel" aria-labelledby="progress-title">
            <div className="progress-heading">
              <div>
                <span className="progress-kicker"><Trophy size={15} /> كل جولة تضيف للّمة</span>
                <h2 id="progress-title">إنجازاتك وتقدّمك</h2>
                <p>{saved ? "تقدّمك ومفضّلتك محفوظان على هذا الجهاز، بدون حساب." : "الحفظ غير متاح في متصفحك؛ التقدم يبقى خلال هذه الزيارة فقط."}</p>
              </div>
              <div className="progress-total" aria-live="polite">
                <strong data-testid="round-total">{arabic(summary.total)}</strong><span>جولة بدأت</span>
              </div>
            </div>
            <div className="achievement-grid">
              {summary.achievements.map((achievement) => {
                const unlocked = achievement.current >= achievement.goal;
                return <div key={achievement.id} className={`achievement${unlocked ? " unlocked" : ""}`} data-testid={`achievement-${achievement.id}`}>
                  <span className="achievement-icon" aria-hidden="true">{achievement.icon}</span>
                  <div><b>{achievement.title}</b><small>{achievement.description}</small>
                    <progress max={achievement.goal} value={achievement.current} aria-label={`تقدم ${achievement.title}`} />
                  </div>
                  <span className="achievement-state">{unlocked ? "تحقّق ✓" : `${arabic(achievement.current)} / ${arabic(achievement.goal)}`}</span>
                </div>;
              })}
            </div>
            <p className="progress-footnote">جرّبت {arabic(summary.explored)} من {arabic(games.length)} ألعاب · العدّ للجولات التي تبدأها، وليس للفوز أو النتائج.</p>
          </section>
          <section id="games" className="games-section">
            <div className="section-heading">
              <div>
                <h2>
                  {view === "favorites" ? "ألعابك المفضلة" : "اختر جوّك"} <span>✦</span>
                </h2>
                <p>
                  {view === "favorites"
                    ? "كل الألعاب اللي تحبها في مكان واحد."
                    : "لعبة لكل مزاج. بأي وحدة نبدأ؟"}
                </p>
              </div>
              <div className="search-field">
                <Search size={18} />
                <input
                  aria-label="ابحث عن لعبة"
                  placeholder="ابحث عن لعبة…"
                  suppressHydrationWarning
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="filter-row">
              <div className="filters">
                {["الكل", "ذكاء", "لوحية", "مهارة", "حماس"].map((c, i) => (
                  <button
                    key={c}
                    className={category === c ? "filter active" : "filter"}
                    onClick={() => setCategory(c)}
                  >
                    {["▦", "✧", "⚄", "◎", "ϟ"][i]} {c}
                    {c === "الكل" && <small>{arabic(games.length)}</small>}
                  </button>
                ))}
              </div>
              <span className="game-count">{filtered.length} ألعاب بانتظارك</span>
            </div>
            <div className="game-grid">
              {filtered.map((g) => (
                <article className={`game-card card-${g.color}`} key={g.id}>
                  <div className="card-visual">
                    <span className="game-tag">{g.tag}</span>
                    <button
                      className={`favorite ${isGameId(g.id) && favorites.includes(g.id) ? "is-favorite" : ""}`}
                      aria-label={`${isGameId(g.id) && favorites.includes(g.id) ? "إزالة" : "إضافة"} ${g.name} ${isGameId(g.id) && favorites.includes(g.id) ? "من" : "إلى"} المفضلة`}
                      disabled={!ready}
                      onClick={() => favorite(g.id)}
                    >
                      <Heart size={17} fill={isGameId(g.id) && favorites.includes(g.id) ? "currentColor" : "none"} />
                    </button>
                    <GameArt game={g.id} />
                  </div>
                  <div className="card-copy">
                    <div className="card-title">
                      <h3>{g.name}</h3>
                      <span>{g.category}</span>
                    </div>
                    <p>{g.desc}</p>
                    <div className="card-meta">
                      <span>
                        <Users size={13} />
                        ١–٢ لاعبين
                      </span>
                      <span>◷ {g.time}</span>
                      <span className="played-count">🎮 {arabic(progress.starts[g.id as keyof typeof progress.starts] ?? 0)} جولة</span>
                      <span>
                        <WifiOff size={13} />
                        بدون نت
                      </span>
                    </div>
                    <button className="play-button" onClick={() => open(g.id)}>
                      العب الآن <ArrowLeft size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {filtered.length === 0 && (
              <div className="empty-state">
                <Heart size={35} />
                <h3>{view === "favorites" ? "لم تختر مفضلة بعد" : "لا توجد لعبة بهذا الاسم"}</h3>
                <p>اختر رمز القلب على ألعابك المفضلة، أو جرّب بحثاً آخر.</p>
                <button
                  onClick={() => {
                    setView("all");
                    setQuery("");
                    setCategory("الكل");
                  }}
                  className="primary-button"
                >
                  عرض كل الألعاب
                </button>
              </div>
            )}
          </section>
          <section className="install-banner">
            <span className="install-banner-icon">
              <Download size={28} />
            </span>
            <div>
              <h3>لمّة أقرب لك، على شاشتك الرئيسية</h3>
              <p>ثبّت لمّة وخلّ ألعابك المفضلة معك، حتى بدون إنترنت.</p>
            </div>
            <button onClick={() => setInstall(true)}>
              ثبّت التطبيق <ArrowLeft size={16} />
            </button>
            <span className="banner-spark">✧</span>
          </section>
          <footer>
            <span>
              <b>لمّة.</b> شوي لعب، كثير وناسة.
            </span>
            <span>
              <ShieldCheck size={14} />
              بدون إعلانات. بدون تسجيل. بس متعة.
            </span>
            <span>خلك قريب من المرح ✦</span>
          </footer>
        </div>
      </main>
            {chosen && (
        <section className={`game-screen${chosen.id === "pool" ? " game-screen--billiards" : ""}`} dir="rtl" aria-label={chosen.name}>
          <header className="game-screen-bar">
            <button
              className="game-back-btn"
              onClick={() => {
                gameAudio.stop();
                setSelected(null);
                setPlaying(false);
              }}
            >
              <ArrowRight size={18} />
              <span>الرئيسية</span>
            </button>

            <div className="game-screen-title">
              <h1>{chosen.name}</h1>
              <small>
                {playing
                  ? chosen.id === "word"
                    ? mode === "computer"
                      ? "كلمة عشوائية · لعب فردي"
                      : "كلمة من صديق"
                    : mode === "computer"
                      ? "ضد الكمبيوتر"
                      : "مع صديق على نفس الجهاز"
                  : chosen.id === "word"
                    ? "اختر عدد الحروف ومصدر الكلمة"
                    : "اختر منافسك واستعد للمرح"}
              </small>
            </div>

            {playing && (
              <div className="game-screen-actions">
                <button onClick={toggleSound} aria-pressed={sound}>
                  {sound ? <Volume2 size={15} /> : <VolumeX size={15} />}
                  <span>{sound ? "كتم" : "الصوت"}</span>
                </button>
                <button
                  onClick={() => {
                    startRound(chosen.id);
                    gameAudio.stop();
                    playSound("start");
                    setSession((s) => s + 1);
                  }}
                >
                  ↻ جولة جديدة
                </button>
                <button onClick={() => setPlaying(false)}>
                  {chosen.id === "word" ? "الإعدادات" : "المنافس"}
                </button>
              </div>
            )}
          </header>

          <main className="game-screen-body">
            {!playing ? (
              <div className="game-setup game-setup-full">
                <GameArt game={chosen.id} />
                <p>{chosen.desc}</p>
                {chosen.id === "word" && (
                  <fieldset className="word-length-options">
                    <legend>عدد حروف الكلمة</legend>
                    {([5, 6] as const).map((n) => (
                      <button
                        key={n}
                        aria-pressed={wordLength === n}
                        className={wordLength === n ? "mode-option chosen" : "mode-option"}
                        onClick={() => setWordLength(n)}
                      >
                        {n === 5 ? "٥ أحرف" : "٦ أحرف"}
                      </button>
                    ))}
                  </fieldset>
                )}
                <div className="mode-options">
                  <button
                    className={mode === "computer" ? "mode-option chosen" : "mode-option"}
                    onClick={() => setMode("computer")}
                  >
                    <Monitor size={26} />
                    <b>{chosen.id === "word" ? "كلمة عشوائية" : "ضد الكمبيوتر"}</b>
                    <small>
                      {chosen.id === "word" ? "أنت تخمّن وحدك، بدون منافس" : "تحدّ ذكي، في أي وقت"}
                    </small>
                  </button>
                  <button
                    className={mode === "local" ? "mode-option chosen" : "mode-option"}
                    onClick={() => setMode("local")}
                  >
                    <Users size={26} />
                    <b>{chosen.id === "word" ? "كلمة من صديق" : "مع صديق"}</b>
                    <small>
                      {chosen.id === "word"
                        ? "صديقك يختار الكلمة وأنت تخمّنها"
                        : "العبوا على نفس الجهاز"}
                    </small>
                  </button>
                </div>
                <button
                  className="primary-button start-button"
                  disabled={!hydrated || !ready}
                  onClick={start}
                >
                  ابدأ اللعب <ArrowLeft size={18} />
                </button>
                <span className="setup-note">
                  <WifiOff size={14} />
                  لا يحتاج اتصالاً أثناء اللعب
                </span>
              </div>
            ) : (
              <div className="game-stage" key={session}>
                {chosen.id === "word" ? (
                  <WordGame mode={mode} length={wordLength} />
                ) : chosen.id === "property" ? (
                  <PropertyGame mode={mode} />
                ) : chosen.id === "ludo" ? (
                  <LudoGame mode={mode} />
                ) : chosen.id === "pool" ? (
                  <BilliardsGame mode={mode} />
                ) : chosen.id === "reflex" ? (
                  <ReflexGame />
                ) : chosen.id === "racing" ? (
                  <RacingGame />
                ) : chosen.id === "domino" ? (
                  <DominoGame mode={mode} />
                ) : (
                  <TankGame mode={mode} />
                )}
              </div>
            )}
          </main>
        </section>
      )}
      <Dialog open={install} onOpenChange={setInstall}>
        <DialogContent dir="rtl" className="info-dialog">
          <DialogTitle>خذ لمّة معك 📲</DialogTitle>
          <DialogDescription>ألعابك على الشاشة الرئيسية، وبدون إنترنت.</DialogDescription>
          <div className="install-steps">
            <p>
              <b>١. افتح الموقع المنشور بالإنترنت</b>
              <span>انتظر اكتمال التحميل. التشغيل دون الإنترنت لا يُفعّل داخل معاينة المحرر.</span>
            </p>
            <p>
              <b>٢. أضف لمّة إلى جهازك</b>
              <span>
                في Chrome أو Edge اختر «تثبيت التطبيق» من قائمة المتصفح. في iPhone افتح Safari ثم
                مشاركة ← إضافة إلى الشاشة الرئيسية.
              </span>
            </p>
            <p>
              <b>٣. العب في أي مكان</b>
              <span>
                افتح التطبيق مرة بعد التثبيت وانتظر ظهور «جاهز بدون نت». الاحتفاظ بالتحميل يعتمد على
                مساحة الجهاز وإعدادات المتصفح.
              </span>
            </p>
          </div>
          {prompt && (
            <button
              className="primary-button"
              onClick={async () => {
                await prompt.prompt();
                await prompt.userChoice;
                setPrompt(null);
              }}
            >
              تثبيت لمّة الآن <Download size={18} />
            </button>
          )}
          <p className="rules-note">لا يوجد لعب عبر الشبكة؛ اللعب الجماعي على الجهاز نفسه.</p>
        </DialogContent>
      </Dialog>
      <Dialog open={info} onOpenChange={setInfo}>
        <DialogContent dir="rtl" className="info-dialog">
          <DialogTitle>أهلاً بك في لمّة ✦</DialogTitle>
          <DialogDescription>ألعاب خفيفة تجمعنا، أينما كنا.</DialogDescription>
          <p>
            ٨ ألعاب عربية مجانية، ضد الكمبيوتر أو مع شخص على نفس الجهاز. لا تحتاج حساباً ولا ترسل
            بيانات اللاعبين إلى أي خدمة.
          </p>
          <p>
            في تخمين الكلمة، يختار أحدكما كلمة سرية للآخر. بقية الألعاب تتناوب فيها الأدوار. الجولات
            والمفضلة والإنجازات محفوظة على هذا الجهاز إذا سمح المتصفح بالحفظ؛ أما اللعب الجاري فيبدأ
            من جديد عند إغلاق الصفحة. مسح بيانات الموقع يمسح التقدم المحفوظ.
          </p>
          <p>
            مدينة الأحلام لعبة عقارات أصلية مستوحاة من ألعاب البيع والشراء، وليست نسخة رسمية من
            منوبولي.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
