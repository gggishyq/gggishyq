import { db } from './db.js'

export function getAchievementIdByCode(code: string): string | null {
  const row = db
    .prepare('SELECT id FROM achievements WHERE code = ?')
    .get(code) as { id: string } | undefined
  return row?.id ?? null
}

export function ensureUserAchievement(userId: string, achievementId: string, unlockedAtIso: string): void {
  db.prepare(
    'INSERT OR IGNORE INTO user_achievements (id, user_id, achievement_id, unlocked_at) VALUES (?, ?, ?, ?)',
  ).run(`${userId}:${achievementId}`, userId, achievementId, unlockedAtIso)
}

export function nowIso(): string {
  return new Date().toISOString()
}

