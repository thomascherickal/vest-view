/** The questions RECRUITED says to ask about any offer. */
export const QUESTIONS = [
  ['kind', 'What kind of equity is it?'],
  ['share', 'How many units, and what share of the company is that?'],
  ['vesting', 'What are the vesting schedule and the cliff?'],
  ['leave', 'What happens if I leave, or the company is sold?'],
  ['sell', 'How and when can I sell?'],
  ['targets', 'Who sets the bonus targets?'],
];

/** A question is answered once you write the answer. Entering a grant answers the first one. */
export const unanswered = (offer) =>
  QUESTIONS.filter(([key]) => !offer.answers[key].trim() && !(key === 'kind' && offer.grants.length));
