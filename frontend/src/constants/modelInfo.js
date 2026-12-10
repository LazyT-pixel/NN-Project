// Numbers copied from model/artifacts/metrics.json (Aidan's training run).
// Update here if the model is retrained.

export const MODEL_INFO = {
  architecture: [
    { layer: 'Input', detail: '14 student fields → cleaned, one-hot encoded, standardized' },
    { layer: 'Dense', detail: '64 units, ReLU' },
    { layer: 'Dropout', detail: 'rate 0.2' },
    { layer: 'Dense', detail: '32 units, ReLU' },
    { layer: 'Output', detail: '1 unit, sigmoid → probability of persisting' },
  ],
  training: [
    'Stratified split: 70% train / 15% validation / 15% test',
    'Adam optimizer (learning rate 0.003), binary cross-entropy',
    'Class weights (~2.4× for at-risk students) to handle imbalance',
    'Early stopping on validation loss',
    'Tuned 12 combinations of hidden units, dropout and learning rate',
  ],
  test: {
    accuracy: 0.8611,
    auc: 0.912,
    f1AtRisk: 0.7059,
    f1Persist: 0.9091,
    baseline: 0.7917,
    testSize: 216,
  },
  // rows = actual, cols = predicted, order [at risk, persist]
  confusionMatrix: [
    [36, 9],
    [21, 150],
  ],
  withoutSecondTerm: { accuracy: 0.7407, auc: 0.777 },
  tuning: [
    { units: 16, dropout: 0.2, lr: 0.001, accuracy: 0.8426, f1AtRisk: 0.6731 },
    { units: 16, dropout: 0.2, lr: 0.003, accuracy: 0.8472, f1AtRisk: 0.6796 },
    { units: 16, dropout: 0.4, lr: 0.001, accuracy: 0.8333, f1AtRisk: 0.6471 },
    { units: 16, dropout: 0.4, lr: 0.003, accuracy: 0.838, f1AtRisk: 0.6602 },
    { units: 32, dropout: 0.2, lr: 0.001, accuracy: 0.8657, f1AtRisk: 0.6882 },
    { units: 32, dropout: 0.2, lr: 0.003, accuracy: 0.8657, f1AtRisk: 0.6947 },
    { units: 32, dropout: 0.4, lr: 0.001, accuracy: 0.8611, f1AtRisk: 0.6875 },
    { units: 32, dropout: 0.4, lr: 0.003, accuracy: 0.8704, f1AtRisk: 0.7021 },
    { units: 64, dropout: 0.2, lr: 0.001, accuracy: 0.838, f1AtRisk: 0.6602 },
    { units: 64, dropout: 0.2, lr: 0.003, accuracy: 0.8657, f1AtRisk: 0.7071, best: true },
    { units: 64, dropout: 0.4, lr: 0.001, accuracy: 0.8657, f1AtRisk: 0.701 },
    { units: 64, dropout: 0.4, lr: 0.003, accuracy: 0.8657, f1AtRisk: 0.701 },
  ],
}
