import json
import re
import joblib
from pathlib import Path
from scipy.sparse import hstack

metrics = json.loads(Path("evaluation.json").read_text())
vector = joblib.load("vectorizer.joblib")
names = vector.get_feature_names_out()
models = [joblib.load(f"classifier{i}.joblib") for i in range(2)]
rules = {
    "Upfront fee": r"\b(?:registration|interview|training|application|processing)\s+(?:fees?|charges?|payment)\b|security deposit",
    "Guaranteed selection": r"guaranteed? (?:selection|employment|job)|selection guaranteed",
    "Interview bypass": r"no interview(?: required)?|without (?:an? )?interview",
    "Income promise": r"(?:guaranteed income|earn up to|earn|make)\s*(?:rs\.?|inr|[$₹])\s*[\d,]{4,}\s*(?:daily|per day|a day|/day)|unlimited earnings",
    "Financial credentials": r"\b(?:otp|bank (?:details|credentials|password)|card number|cvv|one.time password)\b",
    "Urgent payment": r"(?:pay|transfer|send money).{0,30}(?:now|urgent|immediately|today)|urgent payment",
    "WhatsApp only": r"whatsapp\s+only|only (?:on |via )?whatsapp",
}


def warnings(text, email):
    out = {}
    for label, pattern in rules.items():
        for m in re.finditer(pattern, text, re.I):
            before = re.split(
                r"[.!?;\n]|\bbut\b", text[max(0, m.start() - 60) : m.start()].lower()
            )[-1]
            if re.search(
                r"\b(no|never|without|avoid|not|don['’]t|won['’]t|against|beware)\b.{0,45}$",
                before,
            ) or re.match(
                r"\s*(?:is |are )?(?:waived|not (?:needed|required|charged))",
                text[m.end() : m.end() + 60],
                re.I,
            ):
                continue
            out[label] = m.group()
            break
    if email and re.search(
        r"@(gmail|yahoo|hotmail|outlook|protonmail)\.|@(?:xn--|\d{4})", email, re.I
    ):
        out["Verify recruiter domain"] = email.split("@")[-1]
    return out


def analyze(d):
    text = " ".join(d.get(k, "") for k in ("title", "description", "requirements"))
    x = vector.transform([" ".join(text.lower().split())])
    extra = [d.get(k) for k in ("logo", "profile")]
    rows = [x]
    if all(v in ("Yes", "No") for v in extra):
        rows.append(hstack([x, [[int(v == "Yes") for v in extra]]], format="csr"))
    scores = []
    for i, row in enumerate(rows):
        model = models[i]
        score = float(model.predict_proba(row)[0, 1])
        terms = [
            (str(names[j]), float(a * model.coef_[0, j]))
            for j, a in zip(x.indices, x.data)
        ]
        terms.sort(key=lambda pair: pair[1])
        impact = (
            {
                k: float(model.coef_[0, len(names) + j]) * (v == "Yes")
                for j, (k, v) in enumerate(zip(("Logo", "Profile"), extra))
            }
            if i
            else {}
        )
        scores.append(
            dict(
                score=score,
                threshold=metrics["models"][i]["threshold"],
                terms=[t for t in terms[::-1] if t[1] > 0][:6]
                + [t for t in terms if t[1] < 0][:6],
                impact=impact,
            )
        )
    flags = warnings(text + " " + d.get("salary", ""), d.get("email", ""))
    s = scores[-1]
    risk = (
        "High detected risk"
        if s["score"] >= s["threshold"]
        else "Requires further verification"
        if flags or x.nnz < 5
        else "Lower detected risk"
    )
    return dict(
        scores=scores,
        flags=flags,
        risk=risk,
        title=d.get("title", ""),
        company=d.get("company", ""),
        sparse=x.nnz < 5,
        version=metrics["version"],
        actions=[
            "Verify the listing through the employer’s official careers page.",
            "Never pay for an interview or share banking credentials.",
        ]
        + (
            ["Pause contact until independently verified."]
            if not risk.startswith("Lower")
            else []
        ),
    )
