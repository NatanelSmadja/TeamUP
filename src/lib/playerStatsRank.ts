export type PlayerStats = {id: string; ratingCount: number; games: number; goals: number; mvp: number};

// The same weights are used by get_player_of_month in the database.
export function playerStatsScore(player: PlayerStats) {
  return player.ratingCount + player.games * 2 + player.goals * 3 + player.mvp * 5;
}

export function comparePlayerStats(a: PlayerStats, b: PlayerStats) {
  return playerStatsScore(b) - playerStatsScore(a) || b.mvp - a.mvp || b.goals - a.goals ||
    b.games - a.games || b.ratingCount - a.ratingCount || a.id.localeCompare(b.id);
}

export function hasPlayerStats(player: PlayerStats) {
  return player.ratingCount + player.games + player.goals + player.mvp > 0;
}
