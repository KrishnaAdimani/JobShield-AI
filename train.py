"""Reproduce both experiments and export portable model weights."""

from pathlib import Path
import os, json
import joblib
from sklearn.metrics import roc_curve, classification_report
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import (
    precision_recall_curve,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.linear_model import LogisticRegression
from scipy.sparse import hstack
from threadpoolctl import threadpool_limits

os.chdir(Path(__file__).parent)
threadpool_limits(1)
df = pd.read_csv("fake_job_postings.csv", keep_default_na=False)
y = df.fraudulent.to_numpy(dtype=int)
assert df.shape == (17880, 18) and y.sum() == 866
docs = (
    (df.title + " " + df.description + " " + df.requirements)
    .str.lower()
    .str.split()
    .str.join(" ")
)
groups = pd.factorize(docs, sort=True)[0]
folds = [
    i
    for _, i in StratifiedGroupKFold(5, shuffle=True, random_state=42).split(
        docs, y, groups
    )
]
test, val = folds[:2]
train = np.sort(np.concatenate(folds[2:]))
assert all(
    not set(groups[a]) & set(groups[b])
    for a, b in [(test, val), (test, train), (val, train)]
)
v = TfidfVectorizer(ngram_range=(1, 2), min_df=2)
v.fit(docs.iloc[train])
x = v.transform(docs)
meta = np.column_stack(
    [df.has_company_logo.astype(int), df.company_profile.str.strip().ne("").astype(int)]
)
report = {"sizes": list(map(len, [train, val, test])), "models": []}
weights = []
pred = []
for i, X in enumerate([x, hstack([x, meta], format="csr")]):
    clf = LogisticRegression(
        C=1, class_weight="balanced", max_iter=1000, random_state=42
    ).fit(X[train], y[train])
    joblib.dump(clf, f"classifier{i}.joblib", compress=3)
    scores = clf.predict_proba(X[val])[:, 1]
    p, r, t = precision_recall_curve(y[val], scores)
    candidates = np.flatnonzero(p[:-1] >= 0.8)
    if not len(candidates):
        raise ValueError("Validation precision target missed")
    k = max(candidates, key=lambda j: (r[j], t[j]))
    out = clf.predict_proba(X[test])[:, 1] >= t[k]
    pred.append(out.astype(int))
    a, b, c, _ = precision_recall_fscore_support(y[test], out, average="binary")
    m = dict(
        threshold=t[k],
        validation_precision=p[k],
        validation_recall=r[k],
        precision=a,
        recall=b,
        f1=c,
        matrix=confusion_matrix(y[test], out).tolist(),
        bias=clf.intercept_[0],
        extra=clf.coef_[0, x.shape[1] :].tolist(),
    )
    z = clf.predict_proba(X[test])[:, 1]

    def curve(a, b, *_):
        return [
            dict(x=a[j], y=b[j])
            for j in np.linspace(0, len(a) - 1, min(len(a), 180), dtype=int)
        ]

    pp, rr, _ = precision_recall_curve(y[test], z)
    m.update(
        roc=curve(*roc_curve(y[test], z)),
        pr=curve(rr, pp),
        classes=classification_report(y[test], out, output_dict=True),
    )
    report["models"].append(m)
    weights.append(clf.coef_[0])
    print(m, flush=True)
# Paired cluster bootstrap. Each sampled group contributes all its positive rows.
g = np.unique(groups[test], return_inverse=True)[1]
positive = np.bincount(g, weights=y[test])
delta = np.bincount(g, weights=y[test] * (pred[1] - pred[0]))
rng = np.random.default_rng(42)
diff = []
for _ in range(2000):
    ix = rng.integers(len(positive), size=len(positive))
    if positive[ix].sum():
        diff.append(delta[ix].sum() / positive[ix].sum())
report["recall_difference_ci"] = np.percentile(diff, [2.5, 97.5]).tolist()
joblib.dump(v, "vectorizer.joblib", compress=3)
report.update(
    rows=len(df), columns=len(df.columns), fake=int(y.sum()), version="group42-v1"
)
Path("evaluation.json").write_text(json.dumps(report, indent=2))
for m in report["models"]:
    for key in ("roc", "pr", "classes"):
        del m[key]
Path("metrics.json").write_text(json.dumps(report, indent=2))
terms = {
    s: [float(v.idf_[j]), float(weights[0][j]), float(weights[1][j])]
    for s, j in v.vocabulary_.items()
}
Path("model.js").write_text(
    "const report="
    + json.dumps(report)
    + ";\nconst terms=new Map(Object.entries(JSON.parse('"
    + json.dumps(terms, ensure_ascii=False, separators=(",", ":"))
    + "')));",
    encoding="utf8",
)
