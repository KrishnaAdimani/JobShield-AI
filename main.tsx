import { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import policy from "./policy.json";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  Menu,
  Sun,
  Moon,
  ArrowRight,
  ScanLine,
  FileText,
  Link2,
  ShieldCheck,
  Activity,
  ChevronRight,
  Fingerprint,
  ChartColumn,
  Lock,
  Upload,
  Download,
} from "lucide-react";
import { motion, MotionConfig } from "framer-motion";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
const api = axios.create({
  baseURL: "/api",
  headers: { "X-JobShield": "1" },
  timeout: 30000,
});
const pct = (n: number) => (100 * n).toFixed(2) + "%";
const levels = [
  "Lower detected risk",
  "Requires further verification",
  "High detected risk",
];
const colors = ["#10b981", "#f59e0b", "#ef4444"];
const sample = {
  title: "Remote data entry assistant",
  company: "Example Recruitment",
  description:
    "Guaranteed selection. No interview required. Earn ₹5000 daily working from home. Pay a registration fee today. WhatsApp only.",
  email: "hiring@example.com",
  logo: "No",
  profile: "No",
};
const regular = {
  title: "Software Engineer",
  company: "Example Systems",
  description:
    "Join our product engineering team to build and maintain web applications. Work closely with designers and product managers to develop new features, write tests and review code. We offer health insurance and paid vacation.",
  requirements:
    "Three years of experience with Python, JavaScript and SQL. Strong communication skills.",
  profile: "Yes",
  logo: "Yes",
};
function Logo() {
  return (
    <Link className="brand" to="/">
      <img width="34" src="/shield.svg" />
      JobShield <em>AI</em>
    </Link>
  );
}
function Stats({ items }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(items).map(([k, v]) => (
        <article key={k}>
          <strong>{String(v)}</strong>
          {k}
        </article>
      ))}
    </div>
  );
}
function Home({ m }) {
  return (
    <>
      <section className="hero">
        <div>
          <small>
            <i /> Verify Before You Apply.
          </small>
          <h1>
            Detect Fake Jobs <span>Before They</span> <em>Cost You.</em>
          </h1>
          <p>
            AI-powered recruitment scam detection that helps you identify
            suspicious job postings and make informed career decisions.
          </p>
          <div className="row">
            <Link className="btn" to="/scan">
              <ScanLine />
              Scan a Job Offer
              <ArrowRight />
            </Link>
            <Link className="alt" to="/scan?demo">
              Try Live Demo <ChevronRight />
            </Link>
          </div>
          <div className="row fine">
            <Lock size={15} /> No account required · Private by default
          </div>
        </div>
        <div
          className="visual"
          onPointerMove={(e) => {
            let b = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty(
              "--tilt",
              ((e.clientX - b.left) / b.width - 0.5) * 40 + "deg",
            );
          }}
        >
          <div className="orbit" />
          <img src="/shield.svg" alt="" />
          <div className="beam" />
          <b>
            <Fingerprint />
            Text features
          </b>
          <b>
            <Activity />
            Risk signals
          </b>
          <b>
            <ShieldCheck />
            AI screening
          </b>
        </div>
      </section>
      <section id="how">
        <small>How it works</small>
        <h2>From job offer to risk report</h2>
        <div className="three">
          {[
            [
              "01",
              "Share the listing",
              "Paste an ad, upload a document or enter a public URL.",
            ],
            [
              "02",
              "Review the signals",
              "Compare model scores with explicit recruitment warnings.",
            ],
            [
              "03",
              "Decide what to check",
              "Explore influential phrases and download your next steps.",
            ],
          ].map(([n, t, p]) => (
            <article key={n}>
              <em>{n}</em>
              <h3>{t}</h3>
              {p}
            </article>
          ))}
        </div>
      </section>
      <section id="about">
        <small>Features & technology</small>
        <h2>What the models learned from</h2>
        <p>
          Two logistic regression models compare language patterns using TF-IDF.
          Explore individual feature contributions, company signals and optional
          saved reports.
        </p>
        <Dataset m={m} />
        <Link className="alt" to="/research">
          <ChartColumn />
          Explore model performance
        </Link>
      </section>
      <section>
        <h2>Common recruitment scams</h2>
        <div className="three">
          {[
            "Upfront fees|A recruiter asks you to pay to secure an interview.",
            "Identity theft|An offer depends on sharing your OTP or account credentials.",
            "Impersonation|Someone claims to represent a known company using a personal inbox.",
          ].map((t) => (
            <article key={t}>
              <h3>{t.split("|")[0]}</h3>
              {t.split("|")[1]}
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2>Frequently asked questions</h2>
        {[
          [
            "Can a low score prove a job is genuine?",
            "No. Verify the recruiter independently. Historical data misses newer tactics.",
          ],
          [
            "Do you store my document?",
            "Uploads are processed temporarily. Saving a summary is optional.",
          ],
          [
            "Which language is supported?",
            "The models were developed for English job postings.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            {a}
          </details>
        ))}
      </section>
      <section id="contact">
        <h2>Contact the project team</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            let f = e.currentTarget;
            await api.post("/feedback", {
              message: new FormData(f).get("message"),
            });
            f.reset();
            alert("Feedback received.");
          }}
        >
          <textarea
            name="message"
            maxLength={512}
            required
            aria-label="Feedback"
            placeholder="Share feedback without personal information"
          />
          <button>Send feedback</button>
        </form>
      </section>
    </>
  );
}
function Dataset({ m }) {
  return (
    m && (
      <Stats
        items={{
          "Job postings": m.rows.toLocaleString("en-US"),
          Genuine: (m.rows - m.fake).toLocaleString("en-US"),
          Fraudulent: m.fake,
          Columns: m.columns,
        }}
      />
    )
  );
}
function Scanner({ me, show }) {
  const [tab, T] = state(0),
    [d, D] = state<any>(location.search ? sample : {}),
    [busy, B] = state(""),
    [save, S] = state(false),
    [err, E] = state("");
  function field(k, label, options: any = null) {
    let props = {
      value: d[k] || "",
      onChange: (e) => D({ ...d, [k]: e.target.value }),
    };
    return (
      <label key={k}>
        {label}
        {options ? (
          <select {...props}>
            <option value="">Unknown</option>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : ["requirements", "description"].includes(k) ? (
          <textarea
            {...props}
            required={k == "description"}
            maxLength={50000}
            rows={k == "description" ? 7 : 2}
          />
        ) : (
          <input
            {...props}
            maxLength={512}
            type={k == "email" ? "email" : k == "url" ? "url" : "text"}
          />
        )}
      </label>
    );
  }
  async function run(kind, file?: File) {
    E("");
    B(kind);
    try {
      if (file && file.size > 10485760) throw Error("Maximum size is 10 MB.");
      let data: any = file
        ? new FormData()
        : kind == "url"
          ? { url: d.url }
          : { ...d, save: save ? "yes" : "no" };
      if (file) data.append("file", file);
      const start = performance.now();
      const r = await api.post(
        kind == "url" ? "/analyze-url" : "/" + kind,
        data,
      );
      if (kind == "analyze") {
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          await new Promise((resolve) =>
            setTimeout(resolve, Math.max(0, 1250 - performance.now() + start)),
          );
        show(r.data, d.description);
      } else D({ ...d, description: r.data.description });
    } catch (e: any) {
      E(e.response?.data.error || e.message);
    } finally {
      B("");
    }
  }
  return (
    <section>
      <small>Job scanner</small>
      <h2>Check a job offer</h2>
      <div className="tabs">
        {[ScanLine, FileText, Link2].map((Icon, i) => (
          <button
            key={i}
            className={tab == i ? "" : "alt"}
            disabled={!!busy}
            onClick={() => {
              T(i);
              D({});
              E("");
            }}
          >
            <Icon />
            {["Text", "Document", "Job URL"][i]}
          </button>
        ))}
      </div>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          run("analyze");
        }}
      >
        {tab == 0 ? (
          <div className="row">
            <button type="button" className="alt" onClick={() => D(regular)}>
              Sample genuine job
            </button>
            <button className="alt" type="button" onClick={() => D(sample)}>
              Sample suspicious job
            </button>
          </div>
        ) : tab == 1 ? (
          <label
            className="drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0])
                run("upload", e.dataTransfer.files[0]);
            }}
          >
            <Upload /> Drop PDF, DOCX or TXT · up to 10 MB
            <input
              disabled={!!busy}
              type="file"
              accept=".txt,.pdf,.docx"
              onChange={(e) =>
                e.target.files?.[0] && run("upload", e.target.files[0])
              }
            />
          </label>
        ) : (
          <>
            {field("url", "Public HTTPS job page")}
            <button type="button" disabled={!!busy} onClick={() => run("url")}>
              Extract text
            </button>
          </>
        )}
        <div className="two">
          {field("title", "Job title")}
          {field("company", "Company name")}
        </div>
        {field(
          "description",
          tab ? "Review extracted text or paste manually" : "Job description",
        )}
        <div className="row">
          {d.description?.length || 0} / 50,000
          <button
            type="button"
            className="alt"
            onClick={async () => {
              try {
                D({ ...d, description: await navigator.clipboard.readText() });
              } catch {
                E("Use Ctrl+V to paste.");
              }
            }}
          >
            Paste
          </button>
          <button
            className="alt"
            type="button"
            onClick={() => {
              D({});
              E("");
              S(false);
            }}
          >
            Clear
          </button>
        </div>
        {field("requirements", "Job requirements")}
        <div className="two">
          {field("salary", "Salary range")}
          {field("location", "Job location")}
          {field("email", "Recruiter email")}
          {field("employment", "Employment type", [
            "Full-time",
            "Part-time",
            "Contract",
            "Internship",
          ])}
          {field("profile", "Company profile available", ["Yes", "No"])}
          {field("logo", "Company logo available", ["Yes", "No"])}
          {field("remote", "Work from home", ["Yes", "No"])}
        </div>
        <p>
          Models use title, description and requirements. Both company
          indicators enable model 2. Salary and email support rule checks.
          Location, employment and remote status are context only.
        </p>
        {me.email && (
          <label>
            <input
              type="checkbox"
              checked={save}
              onChange={(e) => S(e.target.checked)}
            />{" "}
            Save this report, including title, company and contributing terms,
            in my history
          </label>
        )}
        {err && <p role="alert">{err}</p>}
        <button disabled={!!busy}>
          <ScanLine />
          {busy ? "Working…" : tab == 1 ? "Analyze document" : "Analyze Job"}
        </button>
      </form>
      {busy && (
        <div className="overlay" role="status">
          <article className="loading">
            {(busy == "analyze"
              ? [
                  "Processing job description",
                  "Extracting text features",
                  "Running machine learning models",
                  "Checking suspicious patterns",
                  "Generating analysis report",
                ]
              : ["Extracting accessible text"]
            ).map((s, i) => (
              <motion.p
                key={s}
                initial={{ opacity: 0.35 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.16 }}
              >
                {s}
              </motion.p>
            ))}
          </article>
        </div>
      )}
    </section>
  );
}
async function download(r) {
  const res = await api.request({
    url: "/report/" + r.id,
    method: r.ticket ? "POST" : "GET",
    data: r.ticket ? { ticket: r.ticket } : undefined,
    responseType: "blob",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(res.data);
  a.download = "JobShield-" + r.id + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function Result({ r, text }) {
  if (!r)
    return (
      <Link className="btn" to="/scan">
        Start a new scan
      </Link>
    );
  let s = r.scores.at(-1),
    color = colors[levels.indexOf(r.risk)];
  const hits = Object.values(r.flags)
    .map(String)
    .filter((h) => text.includes(h));
  return (
    <section>
      <small>Analysis report · {new Date(r.date).toLocaleString()}</small>
      <h2>
        {r.title || "Job listing"} {r.company && " / " + r.company}
      </h2>
      <article className="two">
        <div className="gauge" style={{ color }}>
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" stroke="var(--line)" />
            <motion.circle
              cx="60"
              cy="60"
              r="52"
              stroke="currentColor"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: s.score }}
            />
          </svg>
          <strong>{pct(s.score)}</strong>Model score
        </div>
        <div>
          <h2 style={{ color }}>{r.risk}</h2>Alert threshold {pct(s.threshold)}{" "}
          · Model {r.scores.length}
          <p>
            Scores are uncalibrated. They cannot establish authenticity or give
            a verified probability of fraud.
          </p>
          {r.sparse && (
            <p>Very little recognized vocabulary. Add more detail.</p>
          )}
        </div>
      </article>
      <div className="two">
        <article>
          <h3>Rule-based warnings</h3>
          {Object.keys(r.flags).length
            ? Object.entries(r.flags).map(([k, v]) => (
                <p key={k}>
                  {k} · <mark>{String(v)}</mark>
                </p>
              ))
            : "None detected"}
        </article>
        <article>
          <h3>Recommended actions</h3>
          {r.actions.map((a) => (
            <p key={a}>{a}</p>
          ))}
        </article>
      </div>
      {hits.length > 0 && (
        <details>
          <summary>Highlighted description</summary>
          {text
            .split(
              new RegExp(
                "(" +
                  hits
                    .map((h) => h.replace(/[.*+?^$()|[\]\\]/g, "\\$&"))
                    .join("|") +
                  ")",
                "g",
              ),
            )
            .map((t, i) => (hits.includes(t) ? <mark key={i}>{t}</mark> : t))}
        </details>
      )}
      <h2>Model comparison</h2>
      <p>
        Each bar shows a term’s TF-IDF weight multiplied by its coefficient.
        Positive values increase the log odds. Negative values reduce them.{" "}
        {r.scores.length === 1 && "Model 2 needs both company indicators."}
      </p>
      <div className="two">
        {r.scores.map((a, i) => (
          <article key={i}>
            <h3>{i ? "Text + company" : "Text only"}</h3>
            {pct(a.score)} / threshold {pct(a.threshold)}
            {[...a.terms, ...Object.entries(a.impact)].map(([k, n]) => (
              <div key={k} className="contribution">
                {k}{" "}
                <span
                  style={{
                    width: Math.min(100, Math.abs(n) * 100) + "%",
                    background: n > 0 ? colors[2] : colors[0],
                  }}
                />
                {n.toFixed(3)}
              </div>
            ))}
          </article>
        ))}
      </div>
      <div className="row">
        <button onClick={() => download(r)}>
          <Download />
          Download PDF Report
        </button>
        <Link className="alt" to="/scan">
          Analyze Another Job
        </Link>
      </div>
    </section>
  );
}
function Chart({ data, type = "bar" }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      {type == "pie" ? (
        <PieChart>
          <Pie data={data} dataKey="y" innerRadius={54} outerRadius={85} />
          <Tooltip />
        </PieChart>
      ) : type == "line" ? (
        <LineChart data={data}>
          <CartesianGrid stroke="#64748b44" />
          <XAxis
            dataKey="x"
            type="number"
            domain={[0, 1]}
            tickFormatter={(n) => n.toFixed(1)}
          />
          <YAxis domain={[0, 1]} width={38} />
          <Tooltip />
          <Line dataKey="y" stroke="#06b6d4" dot={false} strokeWidth={3} />
        </LineChart>
      ) : (
        <BarChart data={data}>
          <XAxis dataKey="name" />
          <YAxis width={42} />
          <Tooltip />
          <Bar dataKey="y" fill="#3782ff" radius={6} />
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}
function Research({ m }) {
  if (!m) return <div className="loading">Loading evaluation…</div>;
  return (
    <section>
      <small>Research · {m.version}</small>
      <h2>Machine learning analytics</h2>
      <Dataset m={m} />
      <p>
        Training / validation / testing · {m.sizes.join(" / ")}. Stratified
        grouped folds keep identical normalized advertisements together. TF-IDF
        is fitted on training rows only.
      </p>
      <div className="two">
        <article>
          <h3>Fraud class · test performance</h3>
          <Chart
            data={m.models.flatMap((a, i) =>
              ["precision", "recall", "f1"].map((k) => ({
                name: i + 1 + " " + k,
                y: +a[k].toFixed(3),
              })),
            )}
          />
        </article>
        <article>
          <h3>How to read the scores</h3>Natural language processing (NLP) turns
          text into words and pairs. TF-IDF weights terms by frequency and
          rarity. Logistic regression combines these weights into a score. Class
          balancing gives scarce fraudulent ads greater influence. High accuracy
          can hide missed scams.
          <p>
            Thresholds maximize recall at ≥80% validation precision. Paired
            cluster bootstrap 95% interval for the recall difference (2,000
            samples) · {m.recall_difference_ci.map(pct).join(" to ")}.
          </p>
        </article>
      </div>
      {m.models.map((a, i) => (
        <article key={i}>
          <h2>
            {i + 1} · {i ? "Text + logo and profile" : "Text only"}
          </h2>
          <p>
            Threshold {pct(a.threshold)} · Validation precision{" "}
            {pct(a.validation_precision)} · Validation recall{" "}
            {pct(a.validation_recall)}
          </p>
          <Stats
            items={{
              Accuracy: pct(a.classes.accuracy),
              Precision: pct(a.precision),
              Recall: pct(a.recall),
              F1: pct(a.f1),
            }}
          />
          <h3>Confusion matrix · predicted genuine / fraudulent</h3>
          {a.matrix.map((row, j) => (
            <p key={j}>
              {j ? "Actual fraud" : "Actual genuine"} · {row.join(" / ")}
            </p>
          ))}
          False positives flag genuine ads. False negatives miss fraud.
          <h3>Classification report · precision / recall / F1 / support</h3>
          {["0", "1", "macro avg", "weighted avg"].map((k) => (
            <p key={k}>
              {k} ·{" "}
              {Object.values(a.classes[k])
                .map(Number)
                .map((n) => n.toFixed(3))
                .join(" / ")}
            </p>
          ))}
          <div className="two">
            <div>
              ROC · false positive rate / recall
              <Chart type="line" data={a.roc} />
            </div>
            <div>
              Precision-recall · recall / precision
              <Chart type="line" data={a.pr} />
            </div>
          </div>
        </article>
      ))}
      <p>
        Historical English listings may miss modern recruitment scams. A score
        at or above the selected threshold means high detected risk. Below it,
        warnings or fewer than five recognized features prompt verification.
        Otherwise risk is lower. This review rule is a heuristic, separate from
        the tested binary classifier.
      </p>
      <article>
        <h3>Test outcomes with both company indicators</h3>
        {Object.entries(policy).map(([name, [genuine, fraud]]) => (
          <p key={name}>
            {name} · {genuine} genuine, {fraud} fraudulent
          </p>
        ))}
        Recruiter email was unavailable in the dataset.
      </article>
    </section>
  );
}
function Dashboard({ show }) {
  const [rows, R] = state<any[]>([]),
    [q, Q] = state({ search: "", risk: "", from: "", to: "" }),
    [page, P] = state(0),
    [loading, L] = state(true);
  function refresh() {
    api
      .get("/dashboard")
      .then((r) => R(r.data))
      .finally(() => L(false));
  }
  effect(() => {
    refresh();
  }, []);
  if (loading)
    return <article className="loading">Loading saved reports…</article>;
  if (!rows.length)
    return (
      <section>
        <article>
          <ShieldCheck size={48} />
          <h2>Your saved reports will appear here</h2>
          <p>Choose Save when you scan to track risk patterns over time.</p>
          <Link className="btn" to="/scan">
            Scan a job
          </Link>
        </article>
      </section>
    );
  const data = levels.map((name, i) => ({
    name,
    y: rows.filter((r) => r.risk == name).length,
    fill: colors[i],
  }));
  function counts(items) {
    let map = new Map<string, number>();
    items.forEach((k) => map.set(k, (map.get(k) || 0) + 1));
    return Array.from(map, ([name, y]) => ({ name, y }));
  }
  let list = rows.filter(
    (r) =>
      (r.company + " " + r.title)
        .toLowerCase()
        .includes(q.search.toLowerCase()) &&
      (!q.risk || r.risk == q.risk) &&
      r.date >= q.from &&
      (!q.to || r.date.slice(0, 10) <= q.to),
  );
  return (
    <section>
      <small>Dashboard · saved scans only</small>
      <h2>Analysis history</h2>
      <Stats
        items={{
          "Total jobs scanned": rows.length,
          Flagged: data[2].y,
          "Lower risk": data[0].y,
          "Requires review": data[1].y,
        }}
      />
      <div className="two">
        <article>
          Monthly scans
          <Chart data={counts(rows.map((r) => r.date.slice(0, 7))).reverse()} />
        </article>
        <article>
          Risk distribution
          <Chart data={data} type="pie" />
        </article>
      </div>
      <h3>Frequent warnings</h3>
      {counts(rows.flatMap((r) => Object.keys(r.flags)))
        .sort((a, b) => b.y - a.y)
        .map((x) => x.name + " × " + x.y)
        .join(" · ") || "None"}
      <h2>Saved reports</h2>
      <div className="row">
        {Object.keys(q).map((k) => {
          let props = {
            value: q[k],
            onChange: (e) => {
              Q({ ...q, [k]: e.target.value });
              P(0);
            },
          };
          return (
            <label key={k}>
              {k}
              {k == "risk" ? (
                <select {...props}>
                  <option value="">All</option>
                  {levels.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              ) : (
                <input type={k == "search" ? "search" : "date"} {...props} />
              )}
            </label>
          );
        })}
      </div>
      {list.slice(page * 6, page * 6 + 6).map((r) => (
        <article key={r.id}>
          <h3>
            {r.title || "Untitled"} · {r.company}
          </h3>
          {r.risk} · {r.date.slice(0, 10)}
          <div className="row">
            <button onClick={() => show(r, "")}>View details</button>
            <button className="alt" onClick={() => download(r)}>
              PDF
            </button>
            <button
              className="alt"
              onClick={async () => {
                if (confirm("Delete this saved report?")) {
                  await api.delete("/history/" + r.id);
                  P(0);
                  refresh();
                }
              }}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
      <div className="row">
        <button disabled={!page} onClick={() => P(page - 1)}>
          Previous
        </button>
        {list.length} results
        <button
          disabled={(page + 1) * 6 >= list.length}
          onClick={() => P(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
function Admin({ m }) {
  const [a, A] = state<any>();
  function update(d?: any) {
    (d ? api.post("/admin", d) : api.get("/admin")).then((r) => A(r.data));
  }
  effect(() => {
    update();
  }, []);
  if (!a) return <p>Loading administration…</p>;
  return (
    <section>
      <h2>Administration · {a.health.status}</h2>
      <Stats
        items={{
          Users: a.users.length,
          Scans: Object.values(a.counts)
            .map(Number)
            .reduce((a, b) => a + b, 0),
          ...a.counts,
        }}
      />
      <h3>Accounts</h3>
      {a.users.map((u) => (
        <article key={u.id}>
          User {u.id}{" "}
          {u.admin ? (
            "Admin"
          ) : (
            <button onClick={() => update({ user: String(u.id) })}>
              {u.disabled ? "Enable" : "Suspend"}
            </button>
          )}
        </article>
      ))}
      <h3>Report management</h3>
      {a.reports.map((id) => (
        <article key={id}>
          {id}{" "}
          <button
            onClick={() => confirm("Remove report?") && update({ report: id })}
          >
            Delete
          </button>
        </article>
      ))}
      <h3>Feedback</h3>
      {a.feedback.map((f, i) => (
        <p key={i}>{f}</p>
      ))}
      <Research m={m} />
    </section>
  );
}
function Account({ action, me, M }) {
  let navigate = useNavigate();
  const [msg, F] = state("");
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const mode = e.nativeEvent.submitter.value || action;
    if (
      mode == "delete" &&
      !confirm("Delete your account and saved reports permanently?")
    )
      return;
    try {
      let r = await api.post("/auth/" + mode, {
        ...data,
        token: location.hash.slice(1),
      });
      if (r.data.message) return F(r.data.message);
      M(r.data);
      navigate(r.data.email ? "/dashboard" : "/", { replace: true });
    } catch (e: any) {
      F(e.response?.data.error || e.message);
    }
  }
  let profile = action == "change";
  return (
    <section className="account">
      <form className="card" onSubmit={submit}>
        <h2>
          {
            {
              login: "Login",
              register: "Sign up",
              forgot: "Forgot password",
              reset: "Reset password",
              change: "User profile",
            }[action]
          }
        </h2>
        {profile ? (
          <>
            <p>{me.email}</p>
            <label>
              Current password
              <input type="password" name="current" required />
            </label>
          </>
        ) : (
          action != "reset" && (
            <label>
              Email
              <input type="email" name="email" required />
            </label>
          )
        )}
        {action != "forgot" && (
          <label>
            {profile || action == "reset" ? "New password" : "Password"}
            <input
              type="password"
              name="password"
              minLength={12}
              required
              placeholder="12 characters or more"
            />
          </label>
        )}
        <p role="status">{msg}</p>
        <button>
          {profile
            ? "Change password"
            : action == "forgot"
              ? "Request reset link"
              : "Continue"}
        </button>
        {profile ? (
          <button className="alt" formNoValidate value="delete">
            Delete account
          </button>
        ) : (
          <div className="row">
            <Link to="/login">Login</Link>
            <Link to="/register">Sign up</Link>
            <Link to="/forgot">Forgot password?</Link>
          </div>
        )}
      </form>
    </section>
  );
}
function App() {
  const [me, M] = state<any>({}),
    [m, U] = state<any>(),
    [menu, N] = state(false),
    [light, H] = state(localStorage.theme == "light"),
    [report, R] = state<any>({}),
    [error, E] = state("");
  const nav = useNavigate(),
    loc = useLocation();
  effect(() => {
    api.get("/me").then((r) => M(r.data));
    api.get("/model-metrics").then((r) => U(r.data));
    window.onunhandledrejection = (e) =>
      E(
        e.reason?.response?.data?.error ||
          "Request failed. Check the connection or sign in again.",
      );
  }, []);
  effect(() => {
    N(false);
    E("");
    if (loc.hash && loc.pathname == "/")
      setTimeout(
        () => document.getElementById(loc.hash.slice(1))?.scrollIntoView(),
        80,
      );
    else window.scrollTo(0, 0);
  }, [loc]);
  effect(() => {
    document.body.classList.toggle("light", light);
    localStorage.theme = light ? "light" : "dark";
  }, [light]);
  function show(r, text) {
    R({ r, text });
    nav("/result");
  }
  const account = (action) => (
    <Account
      key={action}
      action={action}
      me={me}
      M={(value) => {
        R({});
        M(value);
      }}
    />
  );
  return (
    <>
      <header>
        <nav>
          <Logo />
          <div className={menu ? "links open" : "links"}>
            {[
              ["/", "Home"],
              ["/scan", "Scan Job"],
              ["/dashboard", "Dashboard"],
              ["/#how", "How It Works"],
              ["/#about", "About"],
            ].map(([url, t]) => (
              <Link
                key={t}
                to={url}
                className={loc.pathname + loc.hash == url ? "active" : ""}
              >
                {t}
              </Link>
            ))}
            {me.admin && <Link to="/admin">Admin</Link>}
            {me.email ? (
              <>
                <Link to="/profile">Profile</Link>
                <button
                  className="alt"
                  onClick={async () => {
                    await api.post("/auth/logout");
                    M({});
                    R({});
                    nav("/");
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Login</Link>
                <Link className="btn" to="/register">
                  Get Started <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
          <button
            className="icon"
            aria-label="Toggle theme"
            onClick={() => H(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <button
            className="icon hamburger"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => N(!menu)}
          >
            <Menu />
          </button>
        </nav>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        <Routes>
          <Route path="/" element={<Home m={m} />} />
          <Route path="/scan" element={<Scanner me={me} show={show} />} />
          <Route
            path="/result"
            element={<Result r={report.r} text={report.text} />}
          />
          <Route
            path="/dashboard"
            element={me.email ? <Dashboard show={show} /> : account("login")}
          />
          <Route path="/research" element={<Research m={m} />} />
          <Route
            path="/admin"
            element={
              me.admin ? <Admin m={m} /> : <p>Administrator access required.</p>
            }
          />
          {["register", "login", "forgot", "reset", "profile"].map((a) => (
            <Route
              key={a}
              path={"/" + a}
              element={account(
                a == "profile" ? (me.email ? "change" : "login") : a,
              )}
            />
          ))}
          <Route
            path="/privacy"
            element={
              <section>
                <h2>Privacy policy</h2>Scans are processed on the server.
                Temporary uploads are discarded after extraction. Anonymous risk
                totals persist. We save account email, password hash and reports
                you opt into, including selected terms. Delete reports or your
                account in the dashboard and profile. Session cookies enable
                login. Theme preference stays on your device. Feedback is
                retained separately. Avoid personal data in submissions. Public
                URL requests reach the target website. Hosting providers may log
                technical request data.
              </section>
            }
          />
          <Route
            path="/terms"
            element={
              <section>
                <h2>Terms and conditions</h2>Submit only information you may
                share and publicly accessible job pages. Do not misuse the
                service or submit secrets. Screening is informational. Verify
                employers independently before taking action. Results may be
                wrong.
              </section>
            }
          />
          <Route path="*" element={<Link to="/">Return home</Link>} />
        </Routes>
      </main>
      <footer>
        <Logo />
        <div className="row">
          <Link to="/research">Research</Link>
          <Link to="/#contact">Contact</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
        Detection of Fake Job Offers and Recruitment Scams
        <br />
        Krishna Natanil Adimani · MSc IT – Artificial Intelligence · Seat Number
        1323033
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </MotionConfig>,
);
