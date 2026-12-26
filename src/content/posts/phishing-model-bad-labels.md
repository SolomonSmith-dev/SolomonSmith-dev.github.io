---
title: "Backwards labels and a data leak made my phishing model look great"
date: 2027-01-05T09:00:00-08:00
categories: [projects, ai, security]
description: "My phishing URL model scored 1.0, then 0.999 with its labels still backwards. Obvious phishing URLs scored 0.0. What the scores hid, what I changed, and what the model I ship still gets wrong."
---

An early version of my phishing URL model scored a perfect 1.0. I fixed the leak behind it, and the next one scored 0.999. Its labels were still backwards. Obvious phishing URLs, made by hand, gave that away. They scored 0.0. That means safe.

The score is AUC: the chance the model ranks a phishing URL above a safe one. It says nothing about whether the labels are right.

## The 1.0 came from a shortcut

My [first loader](https://github.com/SolomonSmith-dev/phishguard/blob/4e06d7590834b210566d42bbbce7e1f294fe7822/src/phishguard/data/load.py) took the rows it read as phishing from one dataset, PhiUSIIL. Its safe examples came from another, Tranco's list of popular sites. My [model card](https://github.com/SolomonSmith-dev/phishguard/blob/main/MODEL_CARD.md) names the risk in that mix: a trivial "is-this-from-Tranco" shortcut. Tranco's entries are bare domains, so the shape of the hostname could give the list away. A model can learn that and never learn phishing.

The 1.0 itself survives as one line at the bottom of [`url_baseline_LEAKY.txt`](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/url_baseline_LEAKY.txt): "AUC=1.0 due to subdomain_depth shortcut". The table above that line belongs to the 0.999 run.

## The 0.999 had its labels backwards

I [changed the loader](https://github.com/SolomonSmith-dev/phishguard/blob/7887ff354f6ece309f420e9e43896360e697ec19/src/phishguard/data/load.py) so both kinds of URL came from PhiUSIIL. That run scored [0.999](https://github.com/SolomonSmith-dev/phishguard/blob/7887ff354f6ece309f420e9e43896360e697ec19/LIMITATIONS.md).

In PhiUSIIL, `label = 1` means legitimate. The first loader and the changed one both read it as phishing. The test set was split from the same rows, with the same backwards labels, so it agreed with the model.

The hand-made URLs did not ([`LIMITATIONS.md`](https://github.com/SolomonSmith-dev/phishguard/blob/main/LIMITATIONS.md)).

I ran kitchens before I wrote software. If the salt bin says sugar, every cook can follow the recipe exactly and every dessert comes out wrong. Checking the recipe won't find it. Tasting will. Those hand-made URLs were the taste.

## What I changed

- **Labels:** flipped, and locked by [a test](https://github.com/SolomonSmith-dev/phishguard/blob/main/tests/test_label_polarity.py).
- **The `www.`:** every legitimate URL in PhiUSIIL starts with `https://www.`, so I strip the `www.` from every URL, in training and in the live service.
- **`has_https`:** dropped, along with `has_http` and three length features. In the 0.999 run it carried [47.6%](https://github.com/SolomonSmith-dev/phishguard/blob/7887ff354f6ece309f420e9e43896360e697ec19/LIMITATIONS.md) of the model's gain, LightGBM's measure of how much each feature contributes. After the label and URL fixes it still carried [34.91%](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/url_baseline_v0_1.txt). A phishing site can use https too.

Two versions came out of this. v0.1 has the label and URL fixes. v0.2 also drops `has_https`, and it's the one I ship. I check both on 5,000 popular sites held out of training. Any site a version flags is a false alarm, and a lower threshold flags more.

| Version | AUC | Flagged at 0.7 | Flagged at 0.5 |
|---|---|---|---|
| v0.1 | [0.9956](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/url_baseline_v0_1.txt) | [11 (0.22%)](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/evaluation_v0_1.md) | 41 (0.82%) |
| v0.2 | [0.9943](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/url_baseline_v0_2.txt) | [77 (1.54%)](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/evaluation_v0_2.md) | 126 (2.52%) |

## What still fails

**False alarms.** The live service [cuts at 0.5](https://github.com/SolomonSmith-dev/phishguard/blob/main/src/phishguard/serving/api.py), so the model I ship flags 126 of those 5,000 sites. v0.1 would flag 41. I ship v0.2 anyway, because v0.1 leans on https and an attacker can have that too.

**Phishing on a clean domain.** My [model card](https://github.com/SolomonSmith-dev/phishguard/blob/main/MODEL_CARD.md) gives `paypal-secure.com` as an example that "slips through both v0.1 and v0.2".

**The open web.** 0.9943 is a score on the same dataset. [My limitations file](https://github.com/SolomonSmith-dev/phishguard/blob/main/LIMITATIONS.md) says a URL-only model trained on it will "generalize poorly". `subdomain_depth`, the feature named in that 1.0 note, is now the top feature, at [27.16%](https://github.com/SolomonSmith-dev/phishguard/blob/main/reports/url_baseline_v0_2.txt) of gain.

This model is a first filter, not a final verdict.

The code, the reports and the leakage tests are [on GitHub](https://github.com/SolomonSmith-dev/phishguard). Two sets of numbers there look like mismatches. The evaluation reports list AUC as 0.9954 and 0.9942, because they score the model after its calibration step. `url_probe_tranco.txt` says 2.78%, because it was saved before the label and URL fixes.

Solomon Smith. Open to full-time Forward Deployed Engineer and AI/ML roles, remote or relocating from Montclair, CA.
