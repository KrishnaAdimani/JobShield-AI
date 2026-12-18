"""Check browser scoring logic against the Python test confusion matrices. Requires Node.js."""

from pathlib import Path
import json, subprocess, os
import pandas as pd
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import confusion_matrix

os.chdir(Path(__file__).parent)
d = pd.read_csv("fake_job_postings.csv", keep_default_na=False)
text = (
    (d.title + " " + d.description + " " + d.requirements)
    .str.lower()
    .str.split()
    .str.join(" ")
)
_, ix = next(
    StratifiedGroupKFold(5, shuffle=True, random_state=42).split(
        text, d.fraudulent, pd.factorize(text, sort=True)[0]
    )
)
data = [
    [text[i], [int(d.has_company_logo[i]), int(bool(d.company_profile[i].strip()))]]
    for i in ix
]
js = Path("app.js").read_text(encoding="utf8").split("function list")[0]
js += """
const fs=require('fs');
require('vm').runInThisContext(fs.readFileSync('model.js','utf8'));eval(`
const rows=JSON.parse(fs.readFileSync(0,'utf8'));
console.log(JSON.stringify(rows.map(([s,m])=>[[],m].map((e,i)=>Number(predict(tokens(s),e)>=report.models[i].threshold)))));
`);
"""
results = json.loads(
    subprocess.check_output(["node", "-e", js], input=json.dumps(data).encode())
)
for i, m in enumerate(json.loads(Path("metrics.json").read_text())["models"]):
    matrix = confusion_matrix(d.fraudulent.iloc[ix], [r[i] for r in results]).tolist()
    print(matrix)
    assert matrix == m["matrix"]
