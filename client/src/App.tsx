import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  CloudSun,
  Compass,
  Footprints,
  Gem,
  Heart,
  Layers3,
  LoaderCircle,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  PanelsTopLeft,
  Search,
  ShoppingBag,
  Settings2,
  Shirt,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  WandSparkles,
  Watch,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  wardrobeCategories,
  wardrobeCategoryLabel,
  type WardrobeCategoryId,
} from "../../shared/wardrobe";
import { fitcheckOccasions, type FitcheckOccasion } from "../../shared/styling";
import type { RouterOutputs } from "../../server/routers";
import { trpc } from "@/lib/trpc";

const ITEM_IMAGE_PLACEHOLDER = "/images/product-placeholder.svg";
const image = {
  hero: "/manus-storage/async-images/aLSXf1M5exPv5TkIKRa40o/image-1.webp",
  flatlay: "/manus-storage/async-images/aLSXf1M5exPv5TkIKRa40o/image-2.webp",
  wedding: "/manus-storage/async-images/aLSXf1M5exPv5TkIKRa40o/image-3.webp",
  office: "/manus-storage/async-images/aLSXf1M5exPv5TkIKRa40o/image-4.webp",
  mourning: "/manus-storage/async-images/aLSXf1M5exPv5TkIKRa40o/image-5.webp",
};
const navItems = [
  { path: "/dashboard", title: "Overview", icon: Compass },
  { path: "/wardrobe", title: "My wardrobe", icon: Shirt },
  { path: "/generate", title: "Outfit studio", icon: Sparkles },
  { path: "/saved", title: "Saved looks", icon: Bookmark },
  { path: "/insights", title: "Style insights", icon: Layers3 },
];
const categoryIcons: Record<string, typeof Shirt> = {
  tops: Shirt,
  bottoms: PanelsTopLeft,
  "dresses-one-pieces": Sparkles,
  "ethnic-wear": Star,
  layers: Layers3,
  footwear: Footprints,
  accessories: Gem,
  bags: ShoppingBag,
};
const occasionGroups: Array<{
  title: string;
  items: Array<[FitcheckOccasion, string]>;
}> = [
  {
    title: "Everyday",
    items: [
      ["college", "College"],
      ["office", "Office"],
      ["interview", "Interview"],
      ["casual", "Casual"],
    ],
  },
  {
    title: "Celebrations",
    items: [
      ["wedding", "Wedding"],
      ["ceremony", "Ceremony"],
      ["party", "Party"],
      ["birthday", "Birthday"],
      ["date", "Date"],
      ["festival", "Festival"],
    ],
  },
  {
    title: "Travel & formal",
    items: [
      ["vacation", "Vacation"],
      ["formal", "Formal"],
      ["funeral", "Funeral"],
      ["other", "Other"],
    ],
  },
];
const listedOccasions = occasionGroups.flatMap(group => group.items.map(([id]) => id));
if (listedOccasions.length !== fitcheckOccasions.length ||
    fitcheckOccasions.some(occasion => !listedOccasions.includes(occasion))) {
  throw new Error("Fitcheck occasion selector is out of sync with the shared styling contract.");
}
type Item = RouterOutputs["wardrobe"]["list"][number];
type UpstreamFitcheckError = {
  status?: number;
  requestId?: string;
  error?: unknown;
  message?: unknown;
  details?: unknown;
};
type Outfit = {
  id: string;
  occasion: string;
  title: string;
  summary: string;
  stylingReason: string;
  occasionSuitability: string;
  colorStory: string;
  itemIds: string[];
  items: Array<{
    id: string;
    name: string;
    category: string;
    imageUrl: string | null;
    color?: string;
  }>;
  alternatives: Array<{ itemId: string; reason: string }>;
  alternativeItems: Array<{
    itemId: string;
    reason: string;
    item: Item | undefined;
  }>;
  missingItems: string[];
};

function Logo({
  light = false,
  onClick,
}: {
  light?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      className={`brand-lockup ${light ? "brand-light" : ""}`}
      onClick={onClick}
      aria-label="Fitcheck home"
    >
      <span className="brand-star">✳</span>
      <span>FITCHECK</span>
      <small>WARDROBE INTELLIGENCE</small>
    </button>
  );
}
function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      className="page-transition"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="eyebrow">
      <span />
      {children}
    </div>
  );
}
function PrimaryButton({
  children,
  onClick,
  variant = "dark",
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "dark" | "rose" | "line";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`button button-${variant}`}
    >
      {children}
    </button>
  );
}
function ImageFrame({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const imageSource = failed || !src ? ITEM_IMAGE_PLACEHOLDER : src;
  return (
    <div className={`image-frame ${className}`}>
      <img
        src={imageSource}
        alt={alt}
        loading="lazy"
        onError={e => {
          if (!failed) setFailed(true);
        }}
      />
    </div>
  );
}
function Landing({
  go,
  loggedIn,
}: {
  go: (path: string) => void;
  loggedIn: boolean;
}) {
  const { scrollY } = useScroll();
  const reducedMotion = useReducedMotion();
  const heroShift = useTransform(
    scrollY,
    [0, 700],
    [0, reducedMotion ? 0 : 18]
  );
  return (
    <PageTransition>
      <div className="landing">
        <header className="landing-nav">
          <Logo
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          />
          <nav>
            <a href="#how">How it works</a>
            <a href="#features">The wardrobe edit</a>
          </nav>
          <div className="nav-actions">
            <button
              className="nav-text"
              onClick={() => go(loggedIn ? "/dashboard" : "/login")}
            >
              {loggedIn ? "My studio" : "Sign in"}
            </button>
            <PrimaryButton
              variant="dark"
              onClick={() => go(loggedIn ? "/dashboard" : "/signup")}
            >
              {loggedIn ? "Open studio" : "Discover your style"}
              <ArrowUpRight size={15} />
            </PrimaryButton>
          </div>
        </header>
        <main>
          <section className="hero-editorial">
            <div className="hero-copy">
              <SectionEyebrow>STYLE, WITH INTENTION</SectionEyebrow>
              <h1>
                Your wardrobe.
                <br />
                <em>Reimagined.</em>
              </h1>
              <p className="hero-lede">
                An AI personal stylist that finds fresh ways to wear the pieces
                you already own.
              </p>
              <div className="hero-ctas">
                <PrimaryButton
                  onClick={() => go(loggedIn ? "/generate" : "/signup")}
                >
                  Discover your style
                  <ArrowRight size={16} />
                </PrimaryButton>
                <button
                  className="text-link"
                  onClick={() => go(loggedIn ? "/dashboard" : "/login")}
                >
                  Try the demo <span>→</span>
                </button>
              </div>
              <div className="hero-social">
                <div className="avatar-stack">
                  <i>A</i>
                  <i>M</i>
                  <i>J</i>
                </div>
                <div>
                  <b>A little more you, every day.</b>
                  <span>Good style starts with what you have.</span>
                </div>
              </div>
            </div>
            <motion.div className="hero-visual" style={{ y: heroShift }}>
              <ImageFrame
                src={image.hero}
                alt="Editorial fashion portrait in a softly lit atelier"
                className="hero-main-photo"
              />
              <div className="hero-note note-top">
                <span className="note-spark">✳</span>
                <small>
                  YOUR PERSONAL
                  <br />
                  WARDROBE EDIT
                </small>
              </div>
              <div className="hero-note note-bottom">
                <span className="note-number">01</span>
                <span>
                  Styled around
                  <br />
                  what you own.
                </span>
                <ArrowUpRight size={16} />
              </div>
              <div className="hero-stamp">
                WEAR
                <br />
                <i>MORE</i>
                <br />
                OF YOU
              </div>
              <div className="hero-float">
                <img
                  src={image.flatlay}
                  alt="Curated neutral wardrobe pieces"
                />
                <span>THE EVERYDAY EDIT</span>
              </div>
            </motion.div>
            <div className="hero-side-label">
              A MORE CONSIDERED WAY TO GET DRESSED · EST. 2025
            </div>
          </section>
          <section className="ticker">
            <span>LESS GUESSING</span>
            <i>✳</i>
            <span>MORE RE-WEARING</span>
            <i>✳</i>
            <span>ALL YOU, ALREADY</span>
            <i>✳</i>
            <span>LESS GUESSING</span>
            <i>✳</i>
            <span>MORE RE-WEARING</span>
          </section>
          <section className="manifesto" id="features">
            <div className="manifesto-heading">
              <SectionEyebrow>THE WARDROBE YOU ALREADY LOVE</SectionEyebrow>
              <h2>
                A new point of view.
                <br />
                <em>Not a new closet.</em>
              </h2>
            </div>
            <div className="manifesto-aside">
              <p>
                Fitcheck gets to know your pieces, then helps them find their
                next great combination. Thoughtful styling, grounded in your
                real life—and your real wardrobe.
              </p>
              <button
                className="underlined"
                onClick={() => go(loggedIn ? "/wardrobe" : "/signup")}
              >
                Meet your digital wardrobe <ArrowRight size={14} />
              </button>
            </div>
            <div className="feature-rail">
              <motion.article
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-45px" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.52,
                  delay: reducedMotion ? 0 : 0,
                }}
                className="feature-card feature-card-tall"
              >
                <ImageFrame
                  src={image.flatlay}
                  alt="A thoughtfully arranged capsule wardrobe"
                />
                <div className="feature-overlay">
                  <span>01 / DIGITAL WARDROBE</span>
                  <h3>
                    Everything you own,
                    <br />
                    <em>in one lovely place.</em>
                  </h3>
                  <p>
                    Build your closet piece by piece. Search, sort, and see it
                    differently.
                  </p>
                </div>
              </motion.article>
              <motion.article
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-45px" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.52,
                  delay: reducedMotion ? 0 : 0.07,
                }}
                className="feature-card"
              >
                <ImageFrame
                  src={image.office}
                  alt="Polished tailoring for an office day"
                />
                <div className="feature-caption">
                  <span>02 / AI OUTFIT GENERATOR</span>
                  <h3>
                    Outfits for the
                    <br />
                    life you're living.
                  </h3>
                  <p>
                    From office hours to the last dance, styled from your
                    closet.
                  </p>
                </div>
              </motion.article>
              <motion.article
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-45px" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.52,
                  delay: reducedMotion ? 0 : 0.14,
                }}
                className="feature-card feature-card-wedding"
              >
                <ImageFrame
                  src={image.wedding}
                  alt="Festive formalwear in a heritage courtyard"
                />
                <div className="feature-caption">
                  <span>03 / STYLE INTELLIGENCE</span>
                  <h3>
                    More feeling.
                    <br />
                    Less second-guessing.
                  </h3>
                  <p>
                    Occasion, weather and your own preferences—considered
                    together.
                  </p>
                </div>
              </motion.article>
              <motion.article
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-45px" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.52,
                  delay: reducedMotion ? 0 : 0.21,
                }}
                className="feature-card feature-card-saved"
              >
                <ImageFrame
                  src={image.mourning}
                  alt="A considered, complete outfit ready to keep"
                />
                <div className="feature-caption">
                  <span>04 / SAVED LOOKS</span>
                  <h3>
                    The ones that
                    <br />
                    feel like you.
                  </h3>
                  <p>Keep your favourite wardrobe combinations close.</p>
                </div>
              </motion.article>
            </div>
          </section>
          <motion.section
            initial={reducedMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-55px" }}
            transition={{ duration: reducedMotion ? 0 : 0.6 }}
            className="how-section"
            id="how"
          >
            <div className="how-image">
              <ImageFrame
                src={image.mourning}
                alt="Understated formal attire"
              />
              <div className="how-photo-caption">
                THOUGHTFUL, FOR EVERY OCCASION.
              </div>
            </div>
            <div className="how-copy">
              <SectionEyebrow>THOUGHTFULLY, IN THREE STEPS</SectionEyebrow>
              <h2>
                Good style
                <br />
                <em>is already yours.</em>
              </h2>
              <div className="how-steps">
                <div>
                  <span>01</span>
                  <div>
                    <b>Bring your wardrobe in.</b>
                    <p>
                      Add photos of the pieces you own, one at a time or all at
                      once.
                    </p>
                  </div>
                </div>
                <div>
                  <span>02</span>
                  <div>
                    <b>Tell us where you're going.</b>
                    <p>
                      Share the occasion, the forecast, and whatever matters to
                      you.
                    </p>
                  </div>
                </div>
                <div>
                  <span>03</span>
                  <div>
                    <b>Find a look that feels like you.</b>
                    <p>
                      Get considered combinations with real pieces from your
                      closet.
                    </p>
                  </div>
                </div>
              </div>
              <PrimaryButton
                onClick={() => go(loggedIn ? "/generate" : "/signup")}
              >
                Make your first look
                <ArrowRight size={16} />
              </PrimaryButton>
            </div>
          </motion.section>
          <motion.section
            initial={reducedMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-55px" }}
            transition={{ duration: reducedMotion ? 0 : 0.6 }}
            className="closing-cta"
          >
            <div className="closing-flower">✳</div>
            <SectionEyebrow>A SMALL SHIFT, A WHOLE NEW FEELING</SectionEyebrow>
            <h2>
              Get dressed like
              <br />
              <em>you mean it.</em>
            </h2>
            <p>Your best outfit might already be hanging right there.</p>
            <PrimaryButton
              onClick={() => go(loggedIn ? "/dashboard" : "/signup")}
            >
              Find your next favourite
              <ArrowUpRight size={15} />
            </PrimaryButton>
            <div className="closing-circle"></div>
          </motion.section>
        </main>
        <footer className="site-footer">
          <Logo />
          <span>Thoughtful style, from the clothes you own.</span>
          <div>
            <button onClick={() => go("/login")}>Sign in</button>
            <a href="#how">Our approach</a>
          </div>
          <small>© 2025 FITCHECK STUDIO</small>
        </footer>
      </div>
    </PageTransition>
  );
}

function AuthPage({
  mode,
  go,
  onAuth,
}: {
  mode: "login" | "signup";
  go: (p: string) => void;
  onAuth: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation();
  const register = trpc.auth.register.useMutation();
  const demo = trpc.auth.demoLogin.useMutation();
  const pending = login.isPending || register.isPending || demo.isPending;
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (mode === "signup")
        await register.mutateAsync({ name, email, password });
      else await login.mutateAsync({ email, password });
      await utils.auth.me.invalidate();
      toast.success(
        mode === "signup" ? "Your wardrobe studio is ready." : "Welcome back."
      );
      onAuth();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    }
  }
  async function handleDemo() {
    try {
      await demo.mutateAsync();
      await utils.auth.me.invalidate();
      toast.success("You're in. Take a look around.");
      onAuth();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The demo account is not ready."
      );
    }
  }
  return (
    <PageTransition>
      <div className="auth-page">
        <div className="auth-image">
          <ImageFrame
            src={mode === "login" ? image.hero : image.wedding}
            alt="Fitcheck editorial"
          />
          <div className="auth-overlay">
            <Logo light onClick={() => go("/")} />
            <div>
              <SectionEyebrow>
                YOUR WARDROBE, WITH A NEW POINT OF VIEW
              </SectionEyebrow>
              <h2>
                Make getting
                <br />
                dressed feel
                <br />
                <em>like you again.</em>
              </h2>
            </div>
            <small>FITCHECK · WARDROBE INTELLIGENCE</small>
          </div>
        </div>
        <div className="auth-form-side">
          <button className="back-home" onClick={() => go("/")}>
            <ArrowLeft size={15} /> Back to Fitcheck
          </button>
          <div className="auth-form-wrap">
            <SectionEyebrow>
              {mode === "login"
                ? "YOUR PERSONAL STYLE STUDIO"
                : "A MORE CONSIDERED CLOSET"}
            </SectionEyebrow>
            <h1>{mode === "login" ? "Welcome back." : "Let's make room."}</h1>
            <p>
              {mode === "login"
                ? "Your wardrobe edit is right where you left it."
                : "Start with the pieces you already love."}
            </p>
            <form onSubmit={handleSubmit} className="form-stack">
              {mode === "signup" && (
                <label>
                  Your name
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={120}
                  />
                </label>
              )}
              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Password
                <div className="password-input">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={
                      mode === "signup"
                        ? "At least 10 characters"
                        : "Your password"
                    }
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    required
                    minLength={mode === "signup" ? 10 : 1}
                    maxLength={128}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {mode === "signup" && <small>Use 10 or more characters.</small>}
              </label>
              <PrimaryButton type="submit" disabled={pending}>
                {pending ? (
                  <LoaderCircle className="spin" size={16} />
                ) : mode === "login" ? (
                  "Sign in to your studio"
                ) : (
                  "Create my account"
                )}
                <ArrowRight size={16} />
              </PrimaryButton>
            </form>
            {mode === "login" && (
              <div className="demo-divider">
                <span>OR GET A FEEL FOR IT</span>
              </div>
            )}
            {mode === "login" && (
              <button
                className="demo-button"
                onClick={handleDemo}
                disabled={pending}
              >
                <Sparkles size={16} /> Try demo account{" "}
                <span>30 curated pieces</span>
              </button>
            )}
            <div className="auth-switch">
              {mode === "login" ? (
                <>
                  New to Fitcheck?{" "}
                  <button onClick={() => go("/signup")}>
                    Create your account
                  </button>
                </>
              ) : (
                <>
                  Already have a space?{" "}
                  <button onClick={() => go("/login")}>Sign in</button>
                </>
              )}
            </div>
            <div className="auth-privacy">
              <span>✳</span> Your style is personal. Your account stays yours.
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

function AppShell({
  path,
  go,
  user,
  logout,
  children,
}: {
  path: string;
  go: (p: string) => void;
  user: { name?: string | null; email?: string | null };
  logout: () => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const current =
    navItems.find(item => item.path === path)?.title ?? "My studio";
  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Logo onClick={() => go("/dashboard")} />
          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <div className="sidebar-label">YOUR STYLE SPACE</div>
        <nav className="side-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                className={path === item.path ? "active" : ""}
                onClick={() => {
                  go(item.path);
                  setMobileOpen(false);
                }}
              >
                <Icon size={17} />
                <span>{item.title}</span>
                {path === item.path && <span className="nav-dot" />}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-stylist">
          <div className="stylist-icon">
            <Sparkles size={17} />
          </div>
          <span>YOUR STYLIST</span>
          <p>
            Start with a piece
            <br />
            you already love.
          </p>
          <button onClick={() => go("/generate")}>
            Create a look <ArrowRight size={13} />
          </button>
        </div>
        <div className="sidebar-bottom">
          <button
            className={path === "/profile" ? "active" : ""}
            onClick={() => go("/profile")}
          >
            <Settings2 size={17} /> Profile & preferences
          </button>
          <button className="logout-link" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
          <div className="sidebar-user">
            <span className="user-avatar">
              {(user.name || user.email || "F").slice(0, 1).toUpperCase()}
            </span>
            <div>
              <b>{user.name || "My wardrobe"}</b>
              <small>{user.email}</small>
            </div>
            <ChevronDown size={14} />
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <main className="app-main">
        <header className="app-topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <div className="topbar-crumb">
            <span>STUDIO</span>
            <span>/</span>
            <b>{current.toUpperCase()}</b>
          </div>
          <div className="topbar-right">
            <span className="today-date">YOUR STYLE, YOUR WAY</span>
            <button
              className="topbar-help"
              onClick={() =>
                toast(
                  "Your wardrobe is private to your account. Add only the pieces you own."
                )
              }
              aria-label="Help"
            >
              <CircleHelp size={17} />
            </button>
            <span className="user-avatar top-avatar">
              {(user.name || user.email || "F").slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>
        <div className="app-content">
          <AnimatePresence mode="wait">
            <div key={path} className="app-route-content">
              {children}
            </div>
          </AnimatePresence>
        </div>
        <footer className="app-foot">
          <span>FITCHECK STUDIO</span>
          <span>Less guessing. More re-wearing.</span>
          <span>MADE FOR YOUR REAL WARDROBE</span>
        </footer>
      </main>
    </div>
  );
}

function Dashboard({ user, go }: { user: any; go: (p: string) => void }) {
  const wardrobe = trpc.wardrobe.list.useQuery();
  const insights = trpc.wardrobe.insights.useQuery();
  const looks = trpc.looks.list.useQuery();
  const items = wardrobe.data ?? [];
  const saved = looks.data ?? [];
  const heroItem =
    items.find(item => item.category === "dresses-one-pieces") ?? items[0];
  return (
    <PageTransition>
      <div className="dashboard-page">
        <div className="welcome-row">
          <div>
            <SectionEyebrow>YOUR STYLE, RIGHT ON TIME</SectionEyebrow>
            <h1>
              A little inspiration,
              <br />
              <em>{user.name?.split(" ")[0] || "just for you"}.</em>
            </h1>
            <p>Your wardrobe's full of possibilities. Let's find a new one.</p>
          </div>
          <div className="welcome-weather">
            <Sun size={18} />
            <span>YOUR DAY, YOUR WAY</span>
            <small>Tell us the forecast when you create a look</small>
          </div>
        </div>
        <div className="dash-feature">
          <div className="dash-feature-copy">
            <SectionEyebrow>
              THE DAILY EDIT ·{" "}
              {new Intl.DateTimeFormat("en", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })
                .format(new Date())
                .toUpperCase()}
            </SectionEyebrow>
            <h2>
              Style starts
              <br />
              with what
              <br />
              <em>you have.</em>
            </h2>
            <p>
              Get a considered outfit for wherever the day is taking you. Real
              pieces, fresh perspective.
            </p>
            <PrimaryButton onClick={() => go("/generate")}>
              Find a look for today
              <Sparkles size={15} />
            </PrimaryButton>
            <div className="dash-feature-meta">
              <span>01</span>
              <span>MADE FOR YOUR WARDROBE</span>
            </div>
          </div>
          <div className="dash-feature-image">
            <ImageFrame
              src={heroItem?.imageUrl || image.hero}
              alt={heroItem?.name || "Your wardrobe edit"}
            />
            <div className="dash-image-caption">
              <span>THE PIECES YOU LOVE, A LITTLE DIFFERENTLY</span>
              <ArrowUpRight size={15} />
            </div>
            <div className="floating-heart">
              <Heart size={15} />
            </div>
          </div>
        </div>
        <div className="stats-row">
          <div className="stat-card">
            <span>IN YOUR WARDROBE</span>
            <b>
              {insights.data?.totalItems ?? (wardrobe.isLoading ? "—" : 0)}
              <i>pieces</i>
            </b>
            <button onClick={() => go("/wardrobe")}>
              View your edit <ArrowRight size={13} />
            </button>
          </div>
          <div className="stat-card">
            <span>OUTFIT POSSIBILITIES</span>
            <b>
              {insights.data?.outfitPossibilities ?? "—"}
              <i>ways to wear</i>
            </b>
            <small>A little remix goes a long way.</small>
          </div>
          <div className="stat-card">
            <span>LOOKS YOU'VE SAVED</span>
            <b>
              {saved.length}
              <i>favourites</i>
            </b>
            <button onClick={() => go("/saved")}>
              See your saved looks <ArrowRight size={13} />
            </button>
          </div>
          <div className="stat-accent">
            <span>✳</span>
            <p>
              Wear what you have.
              <br />
              <em>Love it all over again.</em>
            </p>
          </div>
        </div>
        <div className="dash-section-head">
          <div>
            <SectionEyebrow>KEEP YOUR FAVOURITES CLOSE</SectionEyebrow>
            <h2>
              Saved <em>for later.</em>
            </h2>
          </div>
          <button className="underlined" onClick={() => go("/saved")}>
            All saved looks <ArrowRight size={13} />
          </button>
        </div>
        {saved.length ? (
          <div className="saved-preview-grid">
            {saved.slice(0, 2).map((look: any) => (
              <div
                className="saved-preview"
                key={look.id}
                onClick={() => go("/saved")}
              >
                <div className="saved-preview-image">
                  <ImageFrame
                    src={look.items?.[0]?.imageUrl || ITEM_IMAGE_PLACEHOLDER}
                    alt={look.items?.[0]?.name || "Saved look item photo"}
                  />
                  <span>
                    <Heart size={14} fill="currentColor" />
                  </span>
                </div>
                <div>
                  <span>{look.isSeededDemo ? "DEMO EXAMPLE · " : ""}{look.occasion.toUpperCase()}</span>
                  <b>{look.title}</b>
                  <small>
                    {look.items?.length || 0} pieces · Your personal edit
                  </small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-saved">
            <span>✳</span>
            <div>
              <b>Your next favourite is waiting.</b>
              <p>Build your first look from pieces already in your closet.</p>
            </div>
            <button className="underlined" onClick={() => go("/generate")}>
              Start with your wardrobe <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

function ItemCard({
  item,
  onEdit,
  onDelete,
  index,
}: {
  item: Item;
  onEdit: (i: Item) => void;
  onDelete: (i: Item) => void;
  index: number;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.article
      className="item-card"
      layout
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.25,
        delay: reducedMotion ? 0 : Math.min(index, 8) * 0.035,
      }}
    >
      <div className="item-photo">
        <ImageFrame src={item.imageUrl} alt={item.name} />
        <button
          className="item-heart"
          onClick={() =>
            toast("Save a complete outfit in Outfit Studio to keep it here.")
          }
          aria-label="Save item"
        >
          <Heart size={15} />
        </button>
        <div className="item-tools">
          <button onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}>
            <Settings2 size={14} />
          </button>
          <button
            onClick={() => onDelete(item)}
            aria-label={`Delete ${item.name}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <div className="item-details">
        <span>
          {wardrobeCategoryLabel(item.category).toUpperCase()}
          <i>·</i>
          {item.color.toUpperCase()}
        </span>
        <h3>{item.name}</h3>
        <small>
          {item.style} <i>·</i> {item.season}
        </small>
        <p className="item-description">{item.notes || "No description added yet."}</p>
      </div>
    </motion.article>
  );
}
function WardrobePage() {
  const query = trpc.wardrobe.list.useQuery();
  const utils = trpc.useUtils();
  const add = trpc.wardrobe.add.useMutation();
  const update = trpc.wardrobe.update.useMutation();
  const remove = trpc.wardrobe.remove.useMutation();
  const upload = trpc.wardrobe.uploadImage.useMutation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<{
    name: string;
    category: WardrobeCategoryId;
    color: string;
    style: string;
    season: string;
    occasionTags: string;
    imageUrl: string;
    imageKey: string;
    notes: string;
  }>({
    name: "",
    category: "tops",
    color: "",
    style: "Everyday",
    season: "All year",
    occasionTags: "casual, college, office",
    imageUrl: ITEM_IMAGE_PLACEHOLDER,
    imageKey: "",
    notes: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const items = query.data ?? [];
  const categories = [
    { id: "all", label: "All pieces" },
    ...wardrobeCategories,
  ];
  const filtered = useMemo(
    () =>
      items.filter(
        item =>
          (filter === "all" || item.category === filter) &&
          `${item.name} ${wardrobeCategoryLabel(item.category)} ${item.color} ${item.style} ${item.notes ?? ""}`
            .toLowerCase()
            .includes(search.toLowerCase())
      ),
    [items, filter, search]
  );
  function openAdd(item?: Item) {
    setEditing(item ?? null);
    setForm(
        item
        ? {
            name: item.name,
            category: item.category as WardrobeCategoryId,
            color: item.color,
            style: item.style,
            season: item.season,
            occasionTags: item.occasionTags.join(", "),
            imageUrl: item.imageUrl,
            imageKey: item.imageKey || "",
            notes: item.notes ?? "",
          }
        : {
            name: "",
            category: "tops",
            color: "",
            style: "Everyday",
            season: "All year",
            occasionTags: "casual, college, office",
            imageUrl: ITEM_IMAGE_PLACEHOLDER,
            imageKey: "",
            notes: "",
          }
    );
    setFile(null);
    setModal(true);
  }
  async function saveItem(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = form.imageUrl;
      let imageKey: string | null = form.imageKey || null;
      if (file) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const uploaded = await upload.mutateAsync({
          fileName: file.name,
          mime: file.type,
          base64,
        });
        imageUrl = uploaded.url;
        imageKey = uploaded.key;
      }
      const data = {
        name: form.name,
        category: form.category,
        color: form.color,
        style: form.style,
        season: form.season,
        occasionTags: form.occasionTags
          .split(",")
          .map(s => s.trim())
          .filter(Boolean),
        imageUrl,
        imageKey,
        notes: form.notes,
      };
      if (editing) await update.mutateAsync({ id: editing.id, patch: data });
      else await add.mutateAsync(data);
      await utils.wardrobe.list.invalidate();
      await utils.wardrobe.insights.invalidate();
      setModal(false);
      toast.success(
        editing ? "Your wardrobe item is updated." : "Added to your wardrobe."
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save that item."
      );
    } finally {
      setSaving(false);
    }
  }
  async function deleteItem(item: Item) {
    if (!window.confirm(`Remove “${item.name}” from your wardrobe?`)) return;
    try {
      await remove.mutateAsync({ id: item.id });
      await utils.wardrobe.list.invalidate();
      await utils.wardrobe.insights.invalidate();
      toast.success("Removed from your wardrobe.");
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Couldn't remove that item."
      );
    }
  }
  return (
    <PageTransition>
      <div className="content-page">
        <div className="page-heading">
          <div>
            <SectionEyebrow>THE PIECES THAT MAKE YOU, YOU</SectionEyebrow>
            <h1>
              Your <em>wardrobe.</em>
            </h1>
            <p>
              A home for the things you love to wear—and the ones you might see
              differently.
            </p>
          </div>
          <PrimaryButton onClick={() => openAdd()}>
            <Plus size={16} /> Add a piece
          </PrimaryButton>
        </div>
        <div className="wardrobe-insight">
          <span className="insight-symbol">✳</span>
          <div>
            <b>
              {items.length
                ? `${items.length} pieces, a hundred different possibilities.`
                : "Your next favourite might already be yours."}
            </b>
            <p>
              {items.length
                ? "Every item here is ready for a fresh pairing in Outfit Studio."
                : "Start by adding one thing you always reach for."}
            </p>
          </div>
          <button
            className="underlined"
            onClick={() => {
              window.location.href = "/generate";
            }}
          >
            Style an outfit <ArrowRight size={14} />
          </button>
        </div>
        <div className="wardrobe-controls">
          <div className="search-field">
            <Search size={16} />
            <input
              placeholder="Search pieces, colour, style…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
          <div className="category-tabs">
            {categories.map(category => {
              const Icon = category.id === "all" ? null : categoryIcons[category.id];
              return (
                <button
                  key={category.id}
                  className={filter === category.id ? "selected" : ""}
                  onClick={() => setFilter(category.id)}
                >
                  {Icon && <Icon size={13} aria-hidden="true" />}
                  {category.label}
                  {filter === category.id && (
                    <span>
                      {category.id === "all"
                        ? items.length
                        : items.filter(item => item.category === category.id).length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {query.isLoading ? (
          <div className="loading-state">
            <LoaderCircle className="spin" />
            <span>Opening your wardrobe…</span>
          </div>
        ) : filtered.length ? (
          <motion.div layout className="wardrobe-grid">
            {filtered.map((item, index) => (
              <ItemCard
                key={item.id}
                item={item}
                index={index}
                onEdit={openAdd}
                onDelete={deleteItem}
              />
            ))}
          </motion.div>
        ) : (
          <div className="empty-state">
            <span className="empty-star">✳</span>
            <h2>
              {search
                ? "Nothing in this edit just yet."
                : "Let's start with a piece you love."}
            </h2>
            <p>
              {search
                ? "Try another colour, category or keyword."
                : "Upload a photo of your favourite shirt, shoes or something you haven't worn in a while."}
            </p>
            {search ? (
              <button
                className="underlined"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters <ArrowRight size={14} />
              </button>
            ) : (
              <PrimaryButton onClick={() => openAdd()}>
                <Plus size={15} /> Add your first piece
              </PrimaryButton>
            )}
          </div>
        )}
        <AnimatePresence>
          {modal && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={e => {
                if (e.target === e.currentTarget) setModal(false);
              }}
            >
              <motion.div
                className="item-modal"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
              >
                <div className="modal-head">
                  <div>
                    <SectionEyebrow>YOUR CLOSET, GROWING</SectionEyebrow>
                    <h2>{editing ? "Edit a piece." : "Add a piece."}</h2>
                  </div>
                  <button
                    className="icon-button"
                    onClick={() => setModal(false)}
                    aria-label="Close"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={saveItem}>
                  <div className="upload-drop">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={e => setFile(e.target.files?.[0] ?? null)}
                    />
                    {file ? (
                      <>
                        <Check size={18} />
                        <span>{file.name}</span>
                        <small>Ready to add · max 8 MB</small>
                      </>
                    ) : (
                      <>
                        <Upload size={20} />
                        <span>Add a photo of your piece</span>
                        <small>JPEG, PNG or WebP · up to 8 MB</small>
                      </>
                    )}
                  </div>
                  <div className="form-grid">
                    <label>
                      Piece name
                      <input
                        value={form.name}
                        onChange={e =>
                          setForm({ ...form, name: e.target.value })
                        }
                        placeholder="A favourite knit"
                        required
                        maxLength={180}
                      />
                    </label>
                    <label>
                      Category
                      <select
                        value={form.category}
                        onChange={e =>
                          setForm({
                            ...form,
                            category: e.target.value as WardrobeCategoryId,
                          })
                        }
                      >
                        {wardrobeCategories.map(category => (
                          <option value={category.id} key={category.id}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Colour
                      <input
                        value={form.color}
                        onChange={e =>
                          setForm({ ...form, color: e.target.value })
                        }
                        placeholder="Warm ivory"
                        required
                        maxLength={80}
                      />
                    </label>
                    <label>
                      Style
                      <input
                        value={form.style}
                        onChange={e =>
                          setForm({ ...form, style: e.target.value })
                        }
                        placeholder="Soft minimal"
                        required
                        maxLength={120}
                      />
                    </label>
                    <label>
                      Season
                      <input
                        value={form.season}
                        onChange={e =>
                          setForm({ ...form, season: e.target.value })
                        }
                        placeholder="All year"
                        required
                        maxLength={100}
                      />
                    </label>
                    <label>
                      Occasions
                      <input
                        value={form.occasionTags}
                        onChange={e =>
                          setForm({ ...form, occasionTags: e.target.value })
                        }
                        placeholder="office, date, casual"
                      />
                    </label>
                    <label className="form-wide">
                      Product description
                      <textarea
                        value={form.notes}
                        onChange={e =>
                          setForm({ ...form, notes: e.target.value })
                        }
                        placeholder="Describe this piece accurately—include whether it is a complete outfit or a separate garment."
                        minLength={8}
                        maxLength={1000}
                        required
                        rows={3}
                      />
                      <small>
                        Used by the stylist to avoid assumptions about your clothes.
                      </small>
                    </label>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="button button-line"
                      onClick={() => setModal(false)}
                    >
                      Not now
                    </button>
                    <PrimaryButton type="submit" disabled={saving}>
                      {saving ? (
                        <LoaderCircle size={15} className="spin" />
                      ) : (
                        <Check size={15} />
                      )}{" "}
                      {editing ? "Save changes" : "Add to wardrobe"}
                    </PrimaryButton>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

function OccasionSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="select-occasion">
      Where are you headed?
      <select value={value} onChange={e => onChange(e.target.value)}>
        {occasionGroups.map(group => (
          <optgroup key={group.title} label={group.title}>
            {group.items.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
function OutfitCard({
  outfit,
  occasion,
  onSave,
  saving,
}: {
  outfit: Outfit;
  occasion: string;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <motion.article
      className="outfit-card"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32 }}
    >
      <div className="outfit-card-head">
        <div>
          <span>YOUR LOOK · {occasion.toUpperCase()}</span>
          <h3>{outfit.title}</h3>
        </div>
        <button className="save-look" onClick={onSave} disabled={saving}>
          {saving ? (
            <LoaderCircle size={15} className="spin" />
          ) : (
            <Bookmark size={15} />
          )}{" "}
          Save look
        </button>
      </div>
      <p className="outfit-summary">{outfit.summary}</p>
      <div className="outfit-items">
        {outfit.items.map(
          item =>
            item && (
              <div key={item.id} className="outfit-piece">
                <ImageFrame src={item.imageUrl ?? ITEM_IMAGE_PLACEHOLDER} alt={item.name} />
                <span>{wardrobeCategoryLabel(item.category).toUpperCase()}</span>
                <b>{item.name}</b>
                <small>{item.color}</small>
              </div>
            )
        )}
      </div>
      <div className="outfit-explanation">
        <div className="explain-icon">
          <Sparkles size={15} />
        </div>
        <div>
          <b>Why it works</b>
          <p>{outfit.stylingReason}</p>
          {outfit.occasionSuitability && (
            <small>{outfit.occasionSuitability}</small>
          )}
        </div>
      </div>
      {outfit.colorStory && (
        <div className="color-story">
          <span className="color-dots">
            <i></i>
            <i></i>
            <i></i>
          </span>{" "}
          {outfit.colorStory}
        </div>
      )}
      {outfit.alternativeItems.length > 0 && (
        <div className="alternative-row">
          <b>Try instead</b>
          {outfit.alternativeItems.map((alt: any) => (
            <span key={alt.itemId}>
              {alt.item?.name} <small>— {alt.reason}</small>
            </span>
          ))}
        </div>
      )}
      {outfit.missingItems.length > 0 && (
        <div className="missing-row">
          <CircleHelp size={15} />
          <span>
            Could complete this look: {outfit.missingItems.join(", ")}. These are
            styling ideas, not pieces we think you own.
          </span>
        </div>
      )}
    </motion.article>
  );
}
function GeneratePage() {
  const itemsQuery = trpc.wardrobe.list.useQuery();
  const utils = trpc.useUtils();
  const generate = trpc.wardrobe.generate.useMutation();
  const save = trpc.looks.save.useMutation();
  const integrationStatus = trpc.wardrobe.integrationStatus.useQuery();
  const [occasion, setOccasion] = useState<FitcheckOccasion>("office");
  const [style, setStyle] = useState("Quiet luxury");
  const [weather, setWeather] = useState("");
  const [notes, setNotes] = useState("");
  const [location, setLocation] = useState("");
  const [culturalContext, setCulturalContext] = useState("");
  const [dressCode, setDressCode] = useState("");
  const [colours, setColours] = useState("");
  const [modesty, setModesty] = useState("");
  const [customs, setCustoms] = useState("");
  const [confirmedNoCustoms, setConfirmedNoCustoms] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [followUpQuestion, setFollowUpQuestion] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const items = itemsQuery.data ?? [];
  async function run(
    e?: React.FormEvent,
    override?: { customs: string; confirmedNoCustoms: boolean }
  ) {
    e?.preventDefault();
    if (!items.length) {
      toast.error("Add a few pieces to your wardrobe before asking for a look.");
      return;
    }
    setRequestError(null);
    setCanRetry(false);
    try {
      const funeralCustoms = override?.customs ?? customs;
      const confirmed = override?.confirmedNoCustoms ?? confirmedNoCustoms;
      const result = await generate.mutateAsync({
        occasion,
        preferences: {
          style,
          weather,
          location,
          culturalContext,
          dressCode,
          notes,
          preferredColors: colours
            .split(",")
            .map(s => s.trim())
            .filter(Boolean),
          modesty,
          funeralCustoms,
          confirmedNoCustoms: confirmed,
        },
      });
      setRequestError(null);
      if (result.followUpQuestion) {
        setOutfits([]);
        setFollowUpQuestion(result.followUpQuestion);
        toast.message("Before we style this, we need one detail about the customs to respect.");
        return;
      }
      setFollowUpQuestion(null);
      setOutfits(result.outfits as Outfit[]);
      setSavedIds([]);
      toast.success("Your wardrobe edit is ready.");
    } catch (error) {
      const details = error as {
        message?: string;
        data?: { httpStatus?: number; upstream?: UpstreamFitcheckError };
        shape?: { data?: { httpStatus?: number; upstream?: UpstreamFitcheckError } };
      };
      const upstream = details.data?.upstream ?? details.shape?.data?.upstream;
      const status = upstream?.status ?? details.data?.httpStatus ?? details.shape?.data?.httpStatus;
      const displayValue = (value: unknown) =>
        typeof value === "string" ? value : JSON.stringify(value);
      const upstreamLines = upstream
        ? [
            `n8n returned HTTP ${upstream.status}.`,
            upstream.error === undefined ? "" : `Error: ${displayValue(upstream.error)}`,
            upstream.message === undefined ? "" : `Message: ${displayValue(upstream.message)}`,
            upstream.details === undefined ? "" : `Details: ${displayValue(upstream.details)}`,
            upstream.requestId ? `Request ID: ${upstream.requestId}` : "",
            upstream.status === 403
              ? "Check the active n8n Header Auth name/value against the server-only FITCHECK_WEBHOOK_SECRET."
              : "",
          ].filter(Boolean)
        : [];
      const message = upstreamLines.length
        ? upstreamLines.join("\n")
        : details.message?.startsWith("n8n returned HTTP ")
          ? details.message
        : status === 502 || status === 504
          ? "Couldn't create outfits right now, please try again."
          : status === 400
            ? `Please review your request details:\n${details.message ?? "The request is invalid."}`
            : details.message ?? "Couldn't reach the outfit service. Please try again.";
      const retryable = (upstream?.status ?? status ?? 0) >= 500 || status === undefined;
      setRequestError(message);
      setCanRetry(retryable);
      toast.error(message);
    }
  }
  async function saveOutfit(outfit: Outfit) {
    try {
      await save.mutateAsync({
        title: outfit.title,
        occasion,
        explanation: outfit.stylingReason,
        itemIds: outfit.itemIds,
        alternatives: outfit.alternatives,
      });
      await utils.looks.list.invalidate();
      await utils.wardrobe.list.invalidate();
      await utils.wardrobe.insights.invalidate();
      setSavedIds([...savedIds, outfit.id]);
      toast.success("Saved for another day.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save this look."
      );
    }
  }
  const demoItems = items.slice(0, 4);
  return (
    <PageTransition>
      <div className="generate-page">
        <div className="page-heading generate-heading">
          <div>
            <SectionEyebrow>A REAL-WARDROBE OUTFIT EDIT</SectionEyebrow>
            <h1>
              The outfit <em>studio.</em>
            </h1>
            <p>
              A considered look, built only from the pieces you actually own.
            </p>
          </div>
          <div className="pieces-count">
            <span className="count-dot" />
            {itemsQuery.isLoading
              ? "Loading pieces"
              : `${items.length} PIECES IN YOUR EDIT`}
          </div>
        </div>
        <div className="studio-layout">
          <section className="styling-brief">
            <div className="brief-head">
              <span>01</span>
              <div>
                <b>Set the scene.</b>
                <small>A little context goes a long way.</small>
              </div>
              <CloudSun size={18} />
            </div>
            <form onSubmit={run}>
              <OccasionSelect
                value={occasion}
                onChange={v => {
                  setOccasion(v as FitcheckOccasion);
                  setOutfits([]);
                  setFollowUpQuestion(null);
                  setRequestError(null);
                }}
              />
              <label>
                Your style
                <select value={style} onChange={e => setStyle(e.target.value)}>
                  {[
                    "Quiet luxury",
                    "Minimal",
                    "Classic",
                    "Romantic",
                    "Streetwear",
                    "Bohemian",
                    "Preppy",
                    "Festive",
                    "Modest",
                    "Eclectic",
                  ].map(v => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </label>
              <label>
                Weather, if it matters
                <input
                  value={weather}
                  onChange={e => setWeather(e.target.value)}
                  placeholder="e.g. 18°C, breezy, light rain"
                />
              </label>
              <button
                type="button"
                className="preferences-toggle"
                onClick={() => setShowPreferences(!showPreferences)}
              >
                <span>
                  <Settings2 size={15} /> Personal preferences
                </span>
                <ChevronDown
                  size={15}
                  className={showPreferences ? "rotate" : ""}
                />
              </button>
              <AnimatePresence>
                {showPreferences && (
                  <motion.div
                    className="extra-preferences"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <label>
                      Location / cultural context
                      <input
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                        placeholder="City, region or cultural context"
                        onBlur={() => {
                          if (location && !culturalContext)
                            setCulturalContext(location);
                        }}
                      />
                    </label>
                    <label>
                      Dress code
                      <input
                        value={dressCode}
                        onChange={e => setDressCode(e.target.value)}
                        placeholder="e.g. black tie, smart casual"
                      />
                    </label>
                    <label>
                      Colours you like
                      <input
                        value={colours}
                        onChange={e => setColours(e.target.value)}
                        placeholder="e.g. navy, warm neutrals"
                      />
                    </label>
                    <label>
                      Modesty or comfort notes
                      <input
                        value={modesty}
                        onChange={e => setModesty(e.target.value)}
                        placeholder="Anything you'd like us to keep in mind"
                      />
                    </label>
                    <label>
                      Event context
                      <input
                        value={culturalContext}
                        onChange={e => setCulturalContext(e.target.value)}
                        placeholder="Traditions, venue or local customs"
                      />
                    </label>
                    <label>
                      Anything else for your stylist
                      <textarea
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        maxLength={1000}
                        placeholder="Optional notes about the event or what you have in mind"
                      />
                    </label>
                  </motion.div>
                )}
              </AnimatePresence>
              {occasion === "funeral" && (
                <div className="funeral-note">
                  <SectionEyebrow>A NOTE ON CUSTOMS</SectionEyebrow>
                  <p>
                    Mourning traditions differ. We won't assume—tell us what's
                    appropriate for this gathering.
                  </p>
                  <label>
                    Cultural or religious customs
                    <input
                      value={customs}
                      onChange={e => {
                        setCustoms(e.target.value);
                        setConfirmedNoCustoms(false);
                      }}
                      placeholder="Share any customs to respect"
                    />
                  </label>
                  {followUpQuestion && (
                    <button
                      type="button"
                      className="customs-none"
                      disabled={generate.isPending}
                      onClick={() => {
                        setConfirmedNoCustoms(true);
                        setCustoms("");
                        void run(undefined, { customs: "", confirmedNoCustoms: true });
                      }}
                    >
                      No specific customs
                    </button>
                  )}
                </div>
              )}
              <PrimaryButton
                type="submit"
                disabled={generate.isPending || itemsQuery.isLoading || !items.length}
              >
                {generate.isPending ? (
                  <>
                    <LoaderCircle size={16} className="spin" /> Styling your
                    outfits…
                  </>
                ) : (
                  <>
                    <WandSparkles size={16} /> Style my wardrobe
                  </>
                )}
              </PrimaryButton>
              <small className="brief-privacy">
                Owned wardrobe details and available item photos travel server-to-server to your n8n workflow. Its secret never reaches the browser.
              </small>
            </form>
          </section>
          <section className="results-area">
            <div className="results-top">
              <SectionEyebrow>02 / YOUR WARDROBE, RE-MIXED</SectionEyebrow>
              {outfits.length > 0 && (
                <button className="underlined" onClick={() => run()}>
                  Try another edit <ArrowRight size={13} />
                </button>
              )}
            </div>
            {generate.isPending ? (
              <div className="styling-loading">
                <div className="loading-orbit">
                  <i />
                  <i />
                  <Sparkles size={19} />
                </div>
                <h2>
                  Looking at your wardrobe
                  <br />
                  <em>a little differently.</em>
                </h2>
                <p>
                  Checking colour, occasion and the details that make it feel
                  like you.
                </p>
                <div className="loading-pills">
                  <span>Your actual pieces</span>
                  <i>✳</i>
                  <span>Your occasion</span>
                  <i>✳</i>
                  <span>Your style</span>
                </div>
              </div>
            ) : outfits.length ? (
              <div className="result-cards">
                {outfits.map(outfit => (
                  <OutfitCard
                    key={outfit.id}
                    outfit={outfit}
                    occasion={occasion}
                    onSave={() => saveOutfit(outfit)}
                    saving={save.isPending || savedIds.includes(outfit.id)}
                  />
                ))}
              </div>
            ) : followUpQuestion ? (
              <div className="results-empty follow-up-result" role="status" aria-live="polite">
                <div className="results-empty-top">
                  <span><MessageCircle size={18} /></span>
                  <small>A QUICK QUESTION BEFORE WE STYLE</small>
                </div>
                <h2>Tell us what to respect.</h2>
                <p>{followUpQuestion}</p>
                <p className="follow-up-hint">Enter the customs above and style again, or choose “No specific customs.”</p>
              </div>
            ) : requestError ? (
              <div className="results-empty request-error" role="alert" aria-live="assertive">
                <div className="results-empty-top">
                  <span><CircleHelp size={18} /></span>
                  <small>THE STYLIST COULD NOT COMPLETE THIS REQUEST</small>
                </div>
                <h2>Let's get this right.</h2>
                <pre>{requestError}</pre>
                {canRetry && (
                  <button className="try-again" onClick={() => void run()} disabled={generate.isPending}>
                    Try again <ArrowRight size={14} />
                  </button>
                )}
              </div>
            ) : (
              <div className="results-empty">
                <div className="results-empty-top">
                  <span>✳</span>
                  <small>MADE FROM WHAT YOU OWN</small>
                </div>
                <h2>
                  One good outfit
                  <br />
                  starts with <em>a real piece.</em>
                </h2>
                <p>
                  {integrationStatus.data?.configured
                    ? "Choose an occasion and send your wardrobe to the configured n8n stylist. A request verifies live availability."
                    : "Your wardrobe is ready. Configure the server-side n8n secret to enable actual AI recommendations—no sample results will be shown."}
                </p>
                <div className="wardrobe-peek">
                  {items.length ? (
                    demoItems.map(item => (
                      <div key={item.id}>
                        <ImageFrame src={item.imageUrl} alt={item.name} />
                        <span>{item.name}</span>
                      </div>
                    ))
                  ) : (
                    <div className="no-pieces">
                      <Shirt />
                      <span>Your wardrobe is ready for its first pieces.</span>
                    </div>
                  )}
                </div>
                <div className="n8n-status">
                  <span className={`status-light ${integrationStatus.data?.configured ? "status-configured" : "status-unconfigured"}`} />
                  {integrationStatus.isLoading
                    ? "Checking n8n setup…"
                    : integrationStatus.data?.configured
                      ? "Webhook details configured · live availability not verified"
                      : "Server-side webhook secret missing · real recommendations unavailable"}
                </div>
              </div>
            )}
          </section>
        </div>
        <div className="studio-note">
          <span>✳</span>
          <p>
            <b>Every look has a reason.</b> Fitcheck shows what belongs to you,
            what might work better, and what's just a styling idea.
          </p>
          <button
            onClick={() =>
              toast(
                "Only the signed-in user's wardrobe and available photos are sent server-to-server to n8n. The server secret and any temporary upload links never go to browser code; returned item IDs and photo records are verified against your wardrobe."
              )
            }
          >
            How it works <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
function SavedPage() {
  const utils = trpc.useUtils();
  const looks = trpc.looks.list.useQuery();
  const remove = trpc.looks.remove.useMutation();
  async function deleteLook(id: string) {
    try {
      await remove.mutateAsync({ id });
      await utils.looks.list.invalidate();
      toast.success("Removed from saved looks.");
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Couldn't remove this look."
      );
    }
  }
  return (
    <PageTransition>
      <div className="content-page">
        <div className="page-heading">
          <div>
            <SectionEyebrow>THE LOOKS THAT FEEL LIKE YOU</SectionEyebrow>
            <h1>
              Saved <em>for later.</em>
            </h1>
            <p>A little style inspiration for the days you want it.</p>
          </div>
          <span className="pieces-count">
            {looks.data?.length ?? 0} SAVED LOOKS
          </span>
        </div>
        {looks.isLoading ? (
          <div className="loading-state">
            <LoaderCircle className="spin" />
            Opening your saved looks…
          </div>
        ) : looks.data?.length ? (
          <div className="saved-grid">
            {looks.data.map((look: any, index: number) => (
              <motion.article
                className="saved-look-card"
                key={look.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
              >
                <div className="saved-look-image">
                  <ImageFrame
                    src={look.items?.[0]?.imageUrl || ITEM_IMAGE_PLACEHOLDER}
                    alt={look.title}
                  />
                  <span>{look.isSeededDemo ? "DEMO EXAMPLE · " : ""}{look.occasion.toUpperCase()}</span>
                  <button
                    onClick={() => deleteLook(look.id)}
                    aria-label="Remove saved look"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="saved-look-info">
                  <small>
                    {look.items?.length ?? 0} PIECES · FITCHECK EDIT
                  </small>
                  <h3>{look.title}</h3>
                  <p>{look.explanation}</p>
                  <div className="saved-look-items">
                    {(look.items ?? []).slice(0, 3).map((item: Item) => (
                      <ImageFrame
                        key={item.id}
                        src={item.imageUrl}
                        alt={item.name}
                      />
                    ))}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-star">✳</span>
            <h2>Some looks are too good to forget.</h2>
            <p>
              Find a considered outfit in the Outfit Studio, then save the one
              that feels like you.
            </p>
            <button
              className="underlined"
              onClick={() => {
                window.location.href = "/generate";
              }}
            >
              Open Outfit Studio <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
function InsightsPage() {
  const query = trpc.wardrobe.insights.useQuery();
  const data = query.data;
  return (
    <PageTransition>
      <div className="content-page">
        <div className="page-heading">
          <div>
            <SectionEyebrow>A DIFFERENT VIEW OF YOUR CLOSET</SectionEyebrow>
            <h1>
              Style <em>insights.</em>
            </h1>
            <p>
              A few gentle observations about the clothes you love and how they
              work together.
            </p>
          </div>
          <span className="pieces-count">A REAL-TIME EDIT</span>
        </div>
        {query.isLoading ? (
          <div className="loading-state">
            <LoaderCircle className="spin" />
            Gathering your style notes…
          </div>
        ) : (
          <>
            <div className="insights-hero">
              <div>
                <span>THE WARDROBE YOU'VE BUILT</span>
                <b>
                  {data?.totalItems ?? 0}
                  <i> pieces</i>
                </b>
                <small>Every one is a possible place to start.</small>
              </div>
              <div className="insights-potential">
                <span>ESTIMATED OUTFIT COMBINATIONS</span>
                <b>
                  {data?.outfitPossibilities ?? 0}
                  <i>+ ways</i>
                </b>
                <small>
                  A mix-and-match estimate from your categories, not a list of
                  promised outfits.
                </small>
              </div>
              <div className="insights-sparkle">✳</div>
            </div>
            <div className="insight-panels">
              <div className="insight-panel">
                <SectionEyebrow>IN THE ROTATION</SectionEyebrow>
                <h2>
                  Most <em>worn.</em>
                </h2>
                {data?.mostUsed?.length ? (
                  data.mostUsed.map(item => (
                    <div className="insight-item" key={item.id}>
                      <ImageFrame src={item.imageUrl} alt={item.name} />
                      <div>
                        <b>{item.name}</b>
                        <small>
                          {item.usageCount} saved-look pairing
                          {item.usageCount === 1 ? "" : "s"}
                        </small>
                      </div>
                      <span>{item.usageCount}</span>
                    </div>
                  ))
                ) : (
                  <p className="insight-empty">
                    Save a look to start a little rotation history.
                  </p>
                )}
              </div>
              <div className="insight-panel">
                <SectionEyebrow>READY FOR A RE-INTRODUCTION</SectionEyebrow>
                <h2>
                  Less <em>seen.</em>
                </h2>
                {data?.underused?.length ? (
                  data.underused.map(item => (
                    <div className="insight-item" key={item.id}>
                      <ImageFrame src={item.imageUrl} alt={item.name} />
                      <div>
                        <b>{item.name}</b>
                        <small>
                          {item.occasionTags?.slice(0, 2).join(" · ") ||
                            item.style}
                        </small>
                      </div>
                      <span>↗</span>
                    </div>
                  ))
                ) : (
                  <p className="insight-empty">
                    Your wardrobe pieces will show up here as your saved looks
                    grow.
                  </p>
                )}
              </div>
              <div className="category-panel">
                <SectionEyebrow>THE MIX</SectionEyebrow>
                <h2>
                  What's in your <em>wardrobe.</em>
                </h2>
                <div className="category-list">
                  {Object.entries(data?.categories ?? {}).map(
                    ([category, amount], index) => (
                      <div key={category}>
                        <span>{category}</span>
                        <div className="category-bar">
                          <i
                            style={{
                              width: `${Math.min(100, (Number(amount) / Math.max(1, data?.totalItems ?? 1)) * 100)}%`,
                              transitionDelay: `${index * 80}ms`,
                            }}
                          />
                        </div>
                        <b>{amount}</b>
                      </div>
                    )
                  )}
                </div>
                <p className="category-foot">
                  The more of your wardrobe you add, the better the edit gets.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
}
function ProfilePage({ user }: { user: any }) {
  const utils = trpc.useUtils();
  const update = trpc.profile.update.useMutation();
  const [name, setName] = useState(user.name ?? "");
  const [style, setStyle] = useState(
    user.preferences?.preferredStyle ?? "Quiet luxury"
  );
  const [colors, setColors] = useState(
    (user.preferences?.preferredColors ?? []).join(", ")
  );
  const [modesty, setModesty] = useState(user.preferences?.modesty ?? "");
  const [location, setLocation] = useState(user.preferences?.location ?? "");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await update.mutateAsync({
        name,
        preferences: {
          preferredStyle: style,
          preferredColors: colors
            .split(",")
            .map((v: string) => v.trim())
            .filter(Boolean),
          modesty,
          location,
        },
      });
      await utils.auth.me.invalidate();
      toast.success("Your style notes are saved.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save your profile."
      );
    }
  }
  return (
    <PageTransition>
      <div className="content-page">
        <div className="page-heading">
          <div>
            <SectionEyebrow>THE DETAILS THAT MAKE IT YOU</SectionEyebrow>
            <h1>
              Your <em>profile.</em>
            </h1>
            <p>
              Tell your stylist the little things you'd like it to remember.
            </p>
          </div>
        </div>
        <div className="profile-layout">
          <div className="profile-card">
            <div className="profile-monogram">
              {(name || "F").slice(0, 1).toUpperCase()}
            </div>
            <h2>{name || "Your name"}</h2>
            <p>{user.email}</p>
            <span>FITCHECK MEMBER</span>
          </div>
          <form className="profile-form" onSubmit={submit}>
            <SectionEyebrow>YOUR STYLE NOTES</SectionEyebrow>
            <h2>A little context.</h2>
            <label>
              Your name
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                required
                minLength={2}
                maxLength={120}
              />
            </label>
            <label>
              Preferred style
              <select value={style} onChange={e => setStyle(e.target.value)}>
                {[
                  "Quiet luxury",
                  "Minimal",
                  "Classic",
                  "Romantic",
                  "Streetwear",
                  "Bohemian",
                  "Preppy",
                  "Festive",
                  "Modest",
                  "Eclectic",
                ].map(v => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Colours you love
              <input
                value={colors}
                onChange={e => setColors(e.target.value)}
                placeholder="Navy, warm neutrals"
              />
            </label>
            <label>
              Location or cultural context
              <input
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="Optional—only what you'd like us to know"
              />
            </label>
            <label>
              Modesty or comfort notes
              <input
                value={modesty}
                onChange={e => setModesty(e.target.value)}
                placeholder="Optional preferences"
              />
            </label>
            <PrimaryButton type="submit" disabled={update.isPending}>
              {update.isPending ? (
                <LoaderCircle size={15} className="spin" />
              ) : (
                <Check size={15} />
              )}{" "}
              Save style notes
            </PrimaryButton>
            <small className="profile-footnote">
              These notes help guide outfit requests. Add customs for a specific
              occasion in Outfit Studio.
            </small>
          </form>
        </div>
      </div>
    </PageTransition>
  );
}

function Application() {
  const [path, setPath] = useLocation();
  const auth = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  const utils = trpc.useUtils();
  const logoutMutation = trpc.auth.logout.useMutation();
  const publicPath = path === "/" || path === "/login" || path === "/signup";
  useEffect(() => {
    if (!auth.isLoading && !auth.data && !publicPath) setPath("/login");
  }, [auth.isLoading, auth.data, publicPath, setPath]);
  const logout = async () => {
    try {
      await logoutMutation.mutateAsync();
      await utils.auth.me.invalidate();
      setPath("/");
      toast.success("You're signed out. See you soon.");
    } catch {
      toast.error("Couldn't sign out. Please try again.");
    }
  };
  const go = (destination: string) => {
    setPath(destination);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  if (auth.isLoading && !publicPath)
    return (
      <div className="auth-loading">
        <div className="loading-orbit">
          <Sparkles />
        </div>
        <span>Opening your personal style studio…</span>
      </div>
    );
  if (publicPath && path === "/")
    return <Landing go={go} loggedIn={Boolean(auth.data)} />;
  if (publicPath && (path === "/login" || path === "/signup"))
    return (
      <AuthPage
        mode={path === "/signup" ? "signup" : "login"}
        go={go}
        onAuth={() => go("/dashboard")}
      />
    );
  if (!auth.data)
    return <AuthPage mode="login" go={go} onAuth={() => go("/dashboard")} />;
  const content =
    path === "/wardrobe" ? (
      <WardrobePage />
    ) : path === "/generate" ? (
      <GeneratePage />
    ) : path === "/saved" ? (
      <SavedPage />
    ) : path === "/insights" ? (
      <InsightsPage />
    ) : path === "/profile" ? (
      <ProfilePage user={auth.data} />
    ) : (
      <Dashboard user={auth.data} go={go} />
    );
  return (
    <AppShell path={path} go={go} user={auth.data} logout={logout}>
      {content}
    </AppShell>
  );
}
export default function App() {
  return <Application />;
}
