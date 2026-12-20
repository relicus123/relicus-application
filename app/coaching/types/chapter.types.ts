export interface ChapterTopic {
  id: string;
  chapter_id?: string;
  title: string;
  description?: string;
  order_index?: number;
}

export interface RecordedVideo {
  id: string;
  title: string;
  description?: string;
  duration: string;
  url: string;
  progress: number; // percentage 0 - 100
  isWatched: boolean;
  thumbnail_url?: string;
  is_free_preview?: boolean;
  order_index?: number;
}

export interface Note {
  id: string;
  title: string;
  description?: string;
  size: string;
  pdfUrl: string;
  isBookmarked: boolean;
  order_index?: number;
}

export interface Assignment {
  id: string;
  title: string;
  dueDate: string;
  status: "pending" | "submitted" | "evaluated";
  score?: string; // e.g. "9/10"
}

export interface PracticeQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number; // 0-3 index
  explanation: string;
}

export interface ChapterTest {
  id: string;
  exam_id?: string;
  subject_id?: string;
  chapter_id?: string;
  name: string;
  description?: string;
  duration: number;
  questions_count?: number;
  test_type?: "chapter" | "mock" | "mega";
  attempt_type?: "multiple" | "once";
  is_proctored?: boolean;
  order_index?: number;
}

export interface Chapter {
  id: string;
  name: string;
  subjectId: string;
  progress: number; // completion progress
  topics?: ChapterTopic[];
  videos: RecordedVideo[];
  notes: Note[];
  assignments: Assignment[];
  practiceQuestions: PracticeQuestion[];
  chapterTests?: ChapterTest[];
  chapterTestId?: string;
}
