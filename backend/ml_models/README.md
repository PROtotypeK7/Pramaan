# PRAMAAN ML Models

`forensic_rf.joblib` is a small RandomForest baseline trained by
`scripts/train_forensic_model.py` using synthetic document images and synthetic
tampering operations. It exists to make the hackathon demo runnable without a
1+ GB research checkpoint.

For production/research validation, replace or fine-tune the forensic model on
authorized document-forensics data and report measured metrics on a held-out,
template-disjoint test set.

Optional heavy detector:
- SEED: https://huggingface.co/Jason37437/SEED
- Official code: https://github.com/KahimWong/SEED
