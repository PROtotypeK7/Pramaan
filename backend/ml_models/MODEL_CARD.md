# PRAMAAN Forensic ML Model Card

## Model
`PRAMAAN-ForensicRF-Synthetic-v1`

## Purpose
Hackathon/demo baseline for combining image-forensic features into a tampering
probability. It is designed to make the PRAMAAN backend runnable without a
large research checkpoint.

## Training data
Synthetic passport-like documents generated locally by
`scripts/train_forensic_model.py`, with synthetic local noise, blur, text
insertion and JPEG re-encoding manipulations. No real identity documents are
used.

## Holdout result
The bundled training run achieved 1.00 accuracy on its synthetic 20% holdout
(72 samples) in the generation run used for this package. **This is not a
real-world forensic benchmark and must not be quoted as field accuracy.**

## Intended use
Prototype/hackathon decision support. Combine with OCR/MRZ consistency,
optional face comparison, identity-graph signals and officer review.

## Not intended for
Autonomous rejection, legal conclusions, identity adjudication, or production
security decisions without proper validation on authorized representative
data.
