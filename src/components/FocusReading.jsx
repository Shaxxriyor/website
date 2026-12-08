import { focusReading } from "../data/focusReading.js";
import { askForAccess, askToSignIn, isTrialPractice } from "../lib/access.js";
import { navigate } from "../lib/router.js";
import { useReveal } from "../lib/motion.jsx";
import { ArrowRight, BookIcon, LockIcon, Tick } from "./Icons.jsx";

const href = (file) =>
  `${import.meta.env.BASE_URL}practice/reading/${file}.html`;

/** How one Focus passage opens for this visitor. Everything is locked except for students
 *  the teacher has opened Reading Practice for: they get "Open test" for a ready CDI test,
 *  or "Read" for a passage that so far exists only as text. (The server enforces the same.) */
function useOpen({ signedIn, unlocked }) {
  return (p) => {
    const file = p.id || (p.read && `focus-${p.read}`);
    if (!file) return { state: "soon" };
    const open = unlocked || (signedIn && p.id && isTrialPractice(p.id));
    const kind = p.id ? "test" : "read";
    if (open) return { state: "open", kind, href: href(file) };
    return {
      state: "locked",
      kind,
      onClick: () =>
        signedIn
          ? askForAccess(p.title, "reading-practice")
          : askToSignIn(p.title, "practice"),
    };
  };
}

function Card({ p, how, best, style }) {
  const Tag =
    how.state === "open" ? "a" : how.state === "locked" ? "button" : "div";
  const props =
    how.state === "open"
      ? { href: how.href }
      : how.state === "locked"
        ? { type: "button", onClick: how.onClick }
        : {};
  return (
    <Tag className={`focus-card is-${how.state}`} style={style} {...props}>
      <span className="focus-card__img">
        <img src={p.image} alt="" loading="lazy" draggable="false" />
        <span className="focus-card__badge">Passage {p.passage}</span>
      </span>
      <span className="focus-card__body">
        <strong className="focus-card__title">{p.title}</strong>
        <span className="focus-card__sub">{p.sub}</span>
        <span className="focus-card__foot">
          {how.state === "soon" ? (
            <span className="focus-card__soon">Coming soon</span>
          ) : best ? (
            <span className="focus-card__done">
              <Tick size={12} /> {best.correct}/{best.total}
            </span>
          ) : how.state === "locked" ? (
            <span className="focus-card__lock">
              <LockIcon size={13} /> Locked
            </span>
          ) : how.kind === "read" ? (
            <span className="focus-card__go focus-card__go--read">
              <BookIcon size={14} /> Read
            </span>
          ) : (
            <span className="focus-card__go">
              Open test <ArrowRight size={14} />
            </span>
          )}
        </span>
      </span>
    </Tag>
  );
}

/** Home page: the Focus passages on a slowly turning ring. Hover or focus pauses it. */
export function FocusCarousel({
  signedIn = false,
  unlocked = false,
  results = [],
  bare = false,
}) {
  const ref = useReveal();
  const how = useOpen({ signedIn, unlocked });
  const best = new Map(results.map((r) => [r.item, r]));
  const n = focusReading.length;
  return (
    <section
      className={`focus reveal ${bare ? "focus--bare" : ""}`}
      ref={ref}
      aria-labelledby="focus-title"
    >
      {/* bare: the home page shows only the moving row; the title stays for screen readers. */}
      {bare ? (
        <h2 id="focus-title" className="sr-only">
          Focus Reading: passages that may come up this month
        </h2>
      ) : (
        <div className="focus__head">
          <span className="focus__kicker">December · Focus Reading</span>
          <h2 id="focus-title" className="focus__title">
            Passages that may come up <span>this month</span>
          </h2>
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => navigate("/focus-reading")}
          >
            See all {n} <ArrowRight size={16} />
          </button>
        </div>
      )}
      {/* One row that slides left forever: the list twice, so the end meets the start.
          The second copy is only for the loop, so screen readers and Tab skip it. */}
      <div className="focus__stage">
        <div className="focus__track" style={{ "--n": n }}>
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="focus__set"
              aria-hidden={copy === 1 || undefined}
              inert={copy === 1 || undefined}
            >
              {focusReading.map((p) => (
                <Card
                  key={p.title}
                  p={p}
                  how={how(p)}
                  best={p.id && best.get(p.id)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The Focus Reading tab: every passage as a card. */
export function FocusView({
  signedIn = false,
  unlocked = false,
  results = [],
}) {
  const how = useOpen({ signedIn, unlocked });
  const best = new Map(results.map((r) => [r.item, r]));
  const ready = focusReading.filter((p) => p.id).length;
  return (
    <section className="marathon" aria-labelledby="focus-view-title">
      <header className="marathon__head card-white focus-view__head">
        <div className="marathon__intro">
          <h2 id="focus-view-title" className="marathon__title">
            Focus Reading
          </h2>
          <p className="muted-sm">
            Passages that may appear in the December exams. {ready} are full CDI
            tests and {focusReading.length - ready} can be read as text for now.
            They open once your teacher opens Reading Practice for you.
          </p>
        </div>
      </header>
      <div className="focus-grid">
        {focusReading.map((p, i) => (
          <Card
            key={p.title}
            p={p}
            how={how(p)}
            best={p.id && best.get(p.id)}
            style={{ "--i": i }}
          />
        ))}
      </div>
    </section>
  );
}
