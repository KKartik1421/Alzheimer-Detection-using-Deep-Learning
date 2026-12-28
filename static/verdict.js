// One rule for every page: how the AI's Alzheimer's probability (0 to 1) is worded.
// Between 45% and 55% the model is close to guessing. Over the 23 people of the
// APAVA dataset, 5 land in this band and 3 of the model's 4 mistakes are among them.
const UNCERTAIN_FROM = 0.45;
const UNCERTAIN_TO = 0.55;
const verdictOf = (p) => (p >= UNCERTAIN_FROM && p <= UNCERTAIN_TO ? 'uncertain' : p > 0.5 ? 'ad' : 'hc');
const VERDICT_TEXT_COLOR = { ad: '#fda4af', hc: '#6ee7b7', uncertain: '#fcd34d' };
