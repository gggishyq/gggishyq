export type Language = "en" | "ja" | "ko";
export type PracticeMode = "word" | "grammar" | "speaking" | "listening";

export type Course = {
  id: string;
  language: Language;
  levelCode: string;
  title: string;
  description: string;
  lessonCount: number;
};

export type CourseDetail = Omit<Course, "lessonCount"> & {
  lessons: Array<{ id: string; order: number; title: string }>;
};

export type Lesson = {
  id: string;
  courseId: string;
  order: number;
  title: string;
  content: {
    transcript: string;
    keyPoints: string[];
    audioUrl?: string;
  };
};

export type PracticeItem = {
  id: string;
  lessonId: string;
  mode: PracticeMode;
  prompt: string;
  choices?: string[];
  difficulty: number;
  tags?: string[];
};

export type AttemptResult = {
  attemptId: string;
  mode: PracticeMode;
  score: number;
  correctCount: number;
  totalCount: number;
  spentMs: number;
};

export type AttemptFeedback = {
  isCorrect: boolean;
  explanation: string;
};

export type Achievement = {
  id: string;
  code: string;
  name: string;
  description: string;
  points: number;
  unlocked: boolean;
  unlockedAt?: string;
};
