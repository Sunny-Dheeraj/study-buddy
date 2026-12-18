// Older ledger entries already contributed to the balance. Only explicit false is pending.
export const pendingRewards = state => state.rewards.filter(row => row.claimed === false && Number.isSafeInteger(row.stars) && row.stars > 0);

export function queueReward(state, id, title, stars, date) {
  if (!Number.isSafeInteger(stars) || stars <= 0 || state.rewards.some(row => row.id === id)) return 0;
  state.rewards.unshift({id,title,stars,date,claimed:false});
  return stars;
}

export function claimRewards(state, id = '', date = new Date().toISOString()) {
  const rows = pendingRewards(state).filter(row => !id || row.id === id);
  const amount = rows.reduce((sum,row) => sum + row.stars,0);
  if (!Number.isSafeInteger(state.stars + amount)) throw new Error('The star balance is too large.');
  for (const row of rows) { row.claimed = true; row.claimedAt = date; }
  state.stars += amount;
  return amount;
}

export function spendStars(state, id, title, cost, date) {
  if (!Number.isSafeInteger(cost) || cost<=0) throw new Error('Invalid star price.');
  if (state.rewards.some(row=>row.id===id)) return 0;
  if (state.stars<cost) throw new Error(`You need ${cost-state.stars} more stars. Claim any waiting rewards first.`);
  state.rewards.unshift({id,title,stars:-cost,date,claimed:true});
  state.stars-=cost;
  return cost;
}
