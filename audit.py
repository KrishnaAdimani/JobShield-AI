"""Replay the deployed policy on the original untouched test fold."""

from pathlib import Path
from hashlib import sha256
import pandas as pd
import json
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import confusion_matrix
from engine import analyze, metrics

path = Path("fake_job_postings.csv")
assert (
    sha256(path.read_bytes()).hexdigest()
    == "59253295129d8b6a27607f9904f7d4ddf4dbb0ee35e079c7eb51b58b5e62bf60"
)
df = pd.read_csv(path, keep_default_na=False)
text = (
    (df.title + " " + df.description + " " + df.requirements)
    .str.lower()
    .str.split()
    .str.join(" ")
)
groups = pd.factorize(text, sort=True)[0]
_, ix = next(
    StratifiedGroupKFold(5, shuffle=True, random_state=42).split(
        text, df.fraudulent, groups
    )
)
results = []
buckets = {}
for r in df.iloc[ix].itertuples():
    a = analyze(
        dict(
            title=r.title,
            description=r.description,
            requirements=r.requirements,
            salary=r.salary_range,
            profile="Yes" if r.company_profile.strip() else "No",
            logo="Yes" if r.has_company_logo else "No",
        )
    )
    results.append([int(s["score"] >= s["threshold"]) for s in a["scores"]])
    bucket = buckets.setdefault(a["risk"], [0, 0])
    bucket[r.fraudulent] += 1
for i, m in enumerate(metrics["models"]):
    assert (
        confusion_matrix(df.fraudulent.iloc[ix], [r[i] for r in results]).tolist()
        == m["matrix"]
    )
print(buckets)
Path("policy.json").write_text(json.dumps(buckets, indent=2))
