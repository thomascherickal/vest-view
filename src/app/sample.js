import { dateStamp } from '../core/files.js';
import { USD_INR } from './sample-offers-usd-inr.js';
import { ABROAD } from './sample-offers-abroad.js';

const grant = (id, over) => ({ id, type: 'rsu', units: '', price: '', strike: '', months: '48', cliff: '12', freq: 'quarterly', split: '', discount: '50', ...over });
const answers = (over = {}) => ({ kind: '', share: '', vesting: '', leave: '', sell: '', targets: '', ...over });
const DAY = 86400000;

export function sample(now) {
  const common = { currency: 'USD', start: dateStamp(now + 45 * DAY), raise: '3', benefits: '', bonusKind: 'percent', guaranteed: false, signOn: '', signOnYear: 1, clawback: '', createdAt: now, updatedAt: now, sample: true };
  const more = [...USD_INR, ...ABROAD].map(([id, days, fields, grants, said]) => ({
    ...common, id, start: dateStamp(now + days * DAY), ...fields, grants: grants.map(([gid, over]) => grant(gid, over)), answers: answers(said),
  }));
  return {
    offers: [
      { ...common, id: 'sample-a', name: 'Offer A', base: '100000', bonus: '10', signOn: '20000', signOnYear: 1,
        clawback: 'Repay the sign-on bonus if you leave within 12 months.',
        grants: [grant('sample-g1', { units: '4800', price: '10.00' })], answers: answers() },
      { ...common, id: 'sample-b', name: 'Offer B', base: '112000', bonus: '8', signOn: '', signOnYear: 1,
        grants: [grant('sample-g2', { type: 'options', units: '12000', price: '12.00', strike: '5.00', freq: 'monthly' })],
        answers: answers({ kind: 'Stock options', sell: 'Only after an IPO or a sale' }) },
      ...more,
    ],
    rates: [],
  };
}
