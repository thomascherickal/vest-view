/** The spec's Offer A, as a person would type it. */
export const grant = (over = {}) => ({ id: 'g', type: 'rsu', units: '4800', price: '10.00', strike: '', months: '48', cliff: '12', freq: 'quarterly', split: '', discount: '50', ...over });
export const answers = () => ({ kind: '', share: '', vesting: '', leave: '', sell: '', targets: '' });
export const offer = (over = {}) => ({
  id: 'a', name: 'Offer A', currency: 'USD', start: '2027-03-01', base: '100,000', raise: '3', benefits: '',
  bonusKind: 'percent', bonus: '10', guaranteed: false, signOn: '20000', signOnYear: 1, clawback: '',
  grants: [grant()], answers: answers(), ...over,
});
