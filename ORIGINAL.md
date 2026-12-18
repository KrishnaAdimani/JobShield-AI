# JobCheck | Detection of Fake Job Offers and Recruitment Scams

Krishna Natanil Adimani · 1323033

## Demo on Windows

1. Extract the entire ZIP. Open the JobCheck folder in VS Code using File → Open Folder.
2. In Windows Explorer, double-click index.html to open it in Chrome or Edge. Keep app.js and model.js beside it. The demo works offline and needs no Python installation.
3. Try the fee request and the standard ad. The first should trigger a model alert and three phrase warnings. The standard example falls below the cutoff.
4. Paste an English job description and requirements. Optional company profile and logo selections enable a second score when both are known. Clear resets all fields.

## Reproduce the experiment

The pre-trained classifiers are in model.js. To rebuild them, use Python 3.12 and run these commands from this folder in a Windows terminal. The first setup needs internet for dependencies.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe train.py
```

Refresh the browser after training. Training replaces metrics.json and model.js. With Node.js installed you can also run the following check against the test set.

```powershell
.\.venv\Scripts\python.exe verify.py
```

## Experiment and findings

Data source: [EMSCAD on Kaggle](https://www.kaggle.com/datasets/shivamb/real-or-fake-fake-jobposting-prediction). See also [Vidros et al. (2017)](https://doi.org/10.3390/fi9010006). The CSV contains 17,880 historical ads, 18 columns, 17,014 genuine labels and 866 fraudulent labels. Use the CSV as data in Python. Do not follow links or contact details in historical listings.

The target is fraudulent (1 = fake). Group normalized title, description and requirements after lowercasing and collapsing whitespace. StratifiedGroupKFold with shuffle and seed 42 assigns fold 0 to test, fold 1 to validation and the rest to training. Counts are 3,576 test, 3,576 validation and 10,728 training. Similar ads with different wording can still occur across splits.

TF-IDF learns unigrams and bigrams from training ads only, with minimum document frequency 2. Balanced L2 logistic regression uses C=1 and up to 1,000 iterations. Model 2 appends two binary indicators for logo and nonblank profile. Each threshold maximizes validation recall at precision ≥80%, breaking ties with the higher threshold. Validation precision reached 80.92% and 81.37% respectively.

| Test model | Precision | Recall | F1 | True positives | False positives | True negatives | False negatives |
|---|---:|---:|---:|---:|---:|---:|---:|
| Text | 76.97% | 67.63% | 72.00% | 117 | 35 | 3368 | 56 |
| Text and company | 75.86% | 63.58% | 69.18% | 110 | 35 | 3368 | 63 |

Adding company details changed recall by −4.05 percentage points. The paired 95% percentile interval from 2,000 bootstrap resamples of test groups spans −13.79 to +5.03 points. The comparison is inconclusive. The demo defaults to text for availability and shows the second model for comparison. Both missed the test precision target. Use a fresh holdout for future tuning.

## Scope

This implementation follows the two-model presentation. It uses a local browser interface with Python training. PDF extraction, employer verification, Flask hosting and transformer experiments are outside this version. English ads from 2012–2014 may differ substantially from current recruitment messages. Scores are uncalibrated. A low score cannot establish legitimacy.

The interface requires 15 tokens for scoring and shows separate phrase warnings even on short inputs. Phrase checks can misread negation, such as “no registration fee”. The evaluation covers the classifiers alone. The included verification script compares aggregate test confusion matrices without the interface length rule.
