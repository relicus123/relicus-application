export interface CategoryFormState {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface ExamFormState {
  id: string;
  fullName: string;
  tagline: string;
  overview: string;
  nextExamDate: string;
  difficultyLevel: number;
  categoryId: string;
  eligibility: string;
  careerOpportunities: string;
  syllabusTopics: string;
}

export interface SubjectFormState {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface ChapterFormState {
  id: string;
  name: string;
}

export interface TopicFormState {
  id: string;
  title: string;
  description: string;
}

export interface VideoFormState {
  id: string;
  title: string;
  description: string;
  duration: string;
  url: string;
  thumbnailUrl: string;
  isFreePreview: boolean;
}

export interface NoteFormState {
  id: string;
  title: string;
  description: string;
  size: string;
  pdfUrl: string;
}

export interface ChapterTestFormState {
  id: string;
  name: string;
  description: string;
  durationHours: number;
  durationMinutes: number;
  isProctored: boolean;
}

export interface PracticeFormState {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: number;
  explanation: string;
  imageUrl: string;
}

export interface MockFormState {
  id: string;
  name: string;
  subjectId: string;
  testType: "mock" | "mega";
  durationHours: number;
  durationMinutes: number;
  duration: number;
  attemptType: "multiple" | "once";
  isProctored: boolean;
  testCategory: "mock" | "final";
  scheduledDate: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  sendInAppNotification: boolean;
  sendEmailNotification: boolean;
}

export interface QuestionFormState {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: number;
  explanation: string;
  topic: string;
  imageUrl: string;
}

export interface LiveFormState {
  topic: string;
  scheduledTime: string;
  duration: number;
  url: string;
  status: string;
}

export interface AnnouncementFormState {
  title: string;
  content: string;
}

export interface EmailBlastData {
  testName: string;
  date: string;
  startTime: string;
  endTime: string;
  duration: string;
  recipients: string[];
}
