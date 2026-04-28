import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const defaultDbPath = path.join(__dirname, '..', 'data', 'app.db')
const dbPath = process.env.DB_PATH ?? defaultDbPath

fs.mkdirSync(path.dirname(dbPath), { recursive: true })

export const db = new Database(dbPath)

export function initDb(): void {
  db.pragma('journal_mode = WAL')
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      language TEXT NOT NULL,
      level_code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      transcript TEXT NOT NULL,
      audio_url TEXT,
      key_points_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY(course_id) REFERENCES courses(id)
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      last_active_at TEXT NOT NULL,
      completion_rate REAL NOT NULL DEFAULT 0,
      UNIQUE(user_id, course_id),
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(course_id) REFERENCES courses(id)
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      status TEXT NOT NULL,
      spent_ms INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, lesson_id),
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS practice_items (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      prompt TEXT NOT NULL,
      answer TEXT NOT NULL,
      choices_json TEXT,
      explanation TEXT NOT NULL,
      difficulty INTEGER NOT NULL DEFAULT 1,
      tags_json TEXT,
      FOREIGN KEY(lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS practice_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      practice_item_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      score REAL NOT NULL DEFAULT 0,
      spent_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(practice_item_id) REFERENCES practice_items(id)
    );

    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      like_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(topic_id) REFERENCES topics(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(post_id) REFERENCES posts(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      points INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      achievement_id TEXT NOT NULL,
      unlocked_at TEXT NOT NULL,
      UNIQUE(user_id, achievement_id),
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(achievement_id) REFERENCES achievements(id)
    );
  `)
}

type SeedCourse = {
  id: string
  language: 'en' | 'ja' | 'ko'
  levelCode: string
  title: string
  description: string
}

type SeedLesson = {
  id: string
  courseId: string
  orderIndex: number
  title: string
  transcript: string
  keyPoints: string[]
  audioUrl?: string
}

type SeedPracticeItem = {
  id: string
  lessonId: string
  mode: 'word' | 'grammar' | 'speaking' | 'listening'
  prompt: string
  answer: string
  choices?: string[]
  explanation: string
  difficulty?: number
  tags?: string[]
}

function nowIso(): string {
  return new Date().toISOString()
}

function count(table: string): number {
  const row = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as { c: number }
  return row.c
}

export function seedDb(): void {
  if (count('courses') > 0) return

  const courses: SeedCourse[] = [
    {
      id: 'course_en_a1',
      language: 'en',
      levelCode: 'A1',
      title: '英语 A1：日常开口与高频句型',
      description: '从自我介绍到日常场景对话，建立最小可用的开口能力。',
    },
    {
      id: 'course_ja_n5',
      language: 'ja',
      levelCode: 'N5',
      title: '日语 N5：假名与基础表达',
      description: '假名、基础语法与常用表达，配合听说练习形成语感。',
    },
    {
      id: 'course_ko_1',
      language: 'ko',
      levelCode: '1',
      title: '韩语 1级：基础会话与发音节奏',
      description: '从基础发音到生活会话，强调跟读与听辨训练。',
    },
  ]

  const lessons: SeedLesson[] = [
    {
      id: 'lesson_en_001',
      courseId: 'course_en_a1',
      orderIndex: 1,
      title: 'Hello! 自我介绍',
      transcript:
        'A: Hi, I am Alex. Nice to meet you.\nB: Nice to meet you too. Where are you from?\nA: I am from Shanghai.',
      keyPoints: ['Nice to meet you', 'Where are you from?', 'I am from ...'],
    },
    {
      id: 'lesson_ja_001',
      courseId: 'course_ja_n5',
      orderIndex: 1,
      title: 'はじめまして：打招呼',
      transcript:
        'A: はじめまして。わたしはリンです。\nB: はじめまして。どうぞよろしく。\nA: こちらこそ、よろしくおねがいします。',
      keyPoints: ['はじめまして', 'どうぞよろしく', 'こちらこそ'],
    },
    {
      id: 'lesson_ko_001',
      courseId: 'course_ko_1',
      orderIndex: 1,
      title: '안녕하세요：问候与自我介绍',
      transcript:
        'A: 안녕하세요. 저는 민수예요.\nB: 안녕하세요. 만나서 반가워요.\nA: 저도 반가워요.',
      keyPoints: ['안녕하세요', '만나서 반가워요', '저도 ...'],
    },
  ]

  const practiceItems: SeedPracticeItem[] = [
    {
      id: 'pi_en_word_1',
      lessonId: 'lesson_en_001',
      mode: 'word',
      prompt: '“from” 的中文含义是？',
      answer: '来自',
      choices: ['来自', '为了', '之前', '因为'],
      explanation: 'from 常用于表示来源，例如：I am from Shanghai。',
      tags: ['vocab'],
    },
    {
      id: 'pi_en_grammar_1',
      lessonId: 'lesson_en_001',
      mode: 'grammar',
      prompt: '补全句子：I ___ from Shanghai.',
      answer: 'am',
      choices: ['am', 'is', 'are', 'be'],
      explanation: 'I 搭配 be 动词 am。',
      tags: ['be-verb'],
    },
    {
      id: 'pi_en_listening_1',
      lessonId: 'lesson_en_001',
      mode: 'listening',
      prompt: '听力要点：对话中 A 来自哪里？（根据文本）',
      answer: 'Shanghai',
      choices: ['Beijing', 'Shanghai', 'Tokyo', 'Seoul'],
      explanation: 'A: I am from Shanghai.',
      tags: ['listening'],
    },
    {
      id: 'pi_en_speaking_1',
      lessonId: 'lesson_en_001',
      mode: 'speaking',
      prompt: '跟读句子：Nice to meet you.',
      answer: 'Nice to meet you.',
      explanation: '注意 meet 的尾音与 you 的连读。',
      tags: ['shadowing'],
    },
    {
      id: 'pi_ja_word_1',
      lessonId: 'lesson_ja_001',
      mode: 'word',
      prompt: '“はじめまして” 常用于什么场景？',
      answer: '初次见面',
      choices: ['早上问候', '初次见面', '告别', '道歉'],
      explanation: 'はじめまして = 初次见面/第一次见到对方时使用。',
      tags: ['vocab'],
    },
    {
      id: 'pi_ko_word_1',
      lessonId: 'lesson_ko_001',
      mode: 'word',
      prompt: '“만나서 반가워요” 的意思是？',
      answer: '见到你很高兴',
      choices: ['谢谢', '对不起', '见到你很高兴', '再见'],
      explanation: '만나서(见面) + 반가워요(高兴)。',
      tags: ['vocab'],
    },
  ]

  const insertCourse = db.prepare(
    'INSERT INTO courses (id, language, level_code, title, description, created_at) VALUES (@id, @language, @levelCode, @title, @description, @createdAt)',
  )
  const insertLesson = db.prepare(
    'INSERT INTO lessons (id, course_id, order_index, title, transcript, audio_url, key_points_json) VALUES (@id, @courseId, @orderIndex, @title, @transcript, @audioUrl, @keyPointsJson)',
  )
  const insertPracticeItem = db.prepare(
    'INSERT INTO practice_items (id, lesson_id, mode, prompt, answer, choices_json, explanation, difficulty, tags_json) VALUES (@id, @lessonId, @mode, @prompt, @answer, @choicesJson, @explanation, @difficulty, @tagsJson)',
  )
  const insertTopic = db.prepare('INSERT INTO topics (id, name) VALUES (?, ?)')
  const insertAchievement = db.prepare(
    'INSERT INTO achievements (id, code, name, description, points) VALUES (@id, @code, @name, @description, @points)',
  )

  const createdAt = nowIso()

  const tx = db.transaction(() => {
    for (const c of courses) {
      insertCourse.run({ ...c, createdAt })
    }
    for (const l of lessons) {
      insertLesson.run({
        id: l.id,
        courseId: l.courseId,
        orderIndex: l.orderIndex,
        title: l.title,
        transcript: l.transcript,
        audioUrl: l.audioUrl ?? null,
        keyPointsJson: JSON.stringify(l.keyPoints),
      })
    }
    for (const p of practiceItems) {
      insertPracticeItem.run({
        id: p.id,
        lessonId: p.lessonId,
        mode: p.mode,
        prompt: p.prompt,
        answer: p.answer,
        choicesJson: p.choices ? JSON.stringify(p.choices) : null,
        explanation: p.explanation,
        difficulty: p.difficulty ?? 1,
        tagsJson: p.tags ? JSON.stringify(p.tags) : null,
      })
    }

    const topics = [
      ['topic_1', '今日打卡'],
      ['topic_2', '语法求助'],
      ['topic_3', '口语挑战'],
    ] as const
    for (const [id, name] of topics) {
      insertTopic.run(id, name)
    }

    const achievements = [
      {
        id: 'ach_1',
        code: 'FIRST_LOGIN',
        name: '第一次见面',
        description: '完成首次登录。',
        points: 10,
      },
      {
        id: 'ach_2',
        code: 'FIRST_LESSON',
        name: '开课啦',
        description: '完成第一节课的学习。',
        points: 20,
      },
      {
        id: 'ach_3',
        code: 'STREAK_3',
        name: '三连打卡',
        description: '连续学习 3 天。',
        points: 30,
      },
    ] as const
    for (const a of achievements) {
      insertAchievement.run(a)
    }
  })

  tx()
}

initDb()
seedDb()

