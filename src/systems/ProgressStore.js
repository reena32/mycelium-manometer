const KEY = 'mycelium-manometer:progress:v1';
const empty = () => ({version:1, levels:{}, campaign:null});

function valid(record, maxStars) {
  return record?.completed === true && Number.isInteger(record.stars) &&
    record.stars >= 1 && record.stars <= maxStars && Number.isSafeInteger(record.ticks) && record.ticks > 0;
}
function best(previous, stars, ticks) {
  return {completed:true, stars:Math.max(previous?.stars ?? 0, stars), ticks:Math.min(previous?.ticks ?? Infinity, ticks)};
}
export class ProgressStore {
  constructor(storage) {
    this.records=empty();
    try {
      this.storage=storage === undefined ? globalThis.localStorage : storage;
      const raw=JSON.parse(this.storage?.getItem(KEY) ?? 'null');
      if (raw?.version !== 1) return;
      for (const id of [1,2]) {
        const r=raw.levels?.[id];
        if (valid(r,3)) this.records.levels[id]=best(null,r.stars,r.ticks);
      }
      if (valid(raw.campaign,6)) this.records.campaign=best(null,raw.campaign.stars,raw.campaign.ticks);
    } catch { /* Storage is optional. */ }
  }
  record(level, campaign) {
    const levels=this.records.levels;
    levels[level.id]=best(levels[level.id],level.stars,level.ticks);
    if (campaign[1] && campaign[2]) this.records.campaign=best(this.records.campaign,
      campaign[1].stars+campaign[2].stars,campaign[1].ticks+campaign[2].ticks);
    try { this.storage?.setItem(KEY,JSON.stringify(this.records)); } catch { /* Keep session records. */ }
  }
}

export function starRating(completed, interceptions, moves, threeStarMoves=3) {
  if (!completed) return 0;
  if (interceptions) return 1;
  return moves>=threeStarMoves ? 3 : 2;
}
