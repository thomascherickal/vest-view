/** Deletes one offer at once, keeping a copy in memory for ten seconds of Undo. */
export async function removeOffer(ctx, id) {
  const offer = ctx.store.data.offers.find((o) => o.id === id);
  await ctx.store.update((d) => { d.offers = d.offers.filter((o) => o.id !== id); });
  ctx.go('');
  if (!offer) return;
  ctx.toast('Offer deleted.', async () => {
    await ctx.store.update((d) => { d.offers.push(offer); });
    ctx.rerender();
  });
}
