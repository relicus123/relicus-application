import React from "react";
import {
  Award,
  Book,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Edit2,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  ListOrdered,
  Plus,
  Shield,
  Trash2,
  Video,
} from "lucide-react";
import { ImageUpload } from "../../../components/ImageUpload";
import { PDFUpload } from "../../../components/PDFUpload";
import type {
  ChapterFormState,
  ChapterTestFormState,
  NoteFormState,
  PracticeFormState,
  QuestionFormState,
  SubjectFormState,
  TopicFormState,
  VideoFormState,
} from "./types";

interface SyllabusTabProps {
  selectedExam: any;
  selectedSubject: any | null;
  setSelectedSubject: (sub: any | null) => void;
  selectedChapter: any | null;
  setSelectedChapter: (ch: any | null) => void;
  refreshSelectedChapter: (chapterId: string) => void;

  subjectForm: SubjectFormState;
  setSubjectForm: React.Dispatch<React.SetStateAction<SubjectFormState>>;
  editingSubjectId: string | null;
  setEditingSubjectId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingSubject: boolean;
  setIsAddingSubject: React.Dispatch<React.SetStateAction<boolean>>;
  onAddSubject: (e: React.FormEvent) => void;
  onDeleteSubject: (subId: string, subName: string) => void;
  onMoveSubject: (index: number, direction: "up" | "down") => void;

  chapterForm: ChapterFormState;
  setChapterForm: React.Dispatch<React.SetStateAction<ChapterFormState>>;
  editingChapterId: string | null;
  setEditingChapterId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingChapter: boolean;
  setIsAddingChapter: React.Dispatch<React.SetStateAction<boolean>>;
  onAddChapter: (e: React.FormEvent) => void;
  onDeleteChapter: (chId: string, chName: string) => void;
  onMoveChapter: (subjectId: string, index: number, direction: "up" | "down") => void;

  topicForm: TopicFormState;
  setTopicForm: React.Dispatch<React.SetStateAction<TopicFormState>>;
  editingTopicId: string | null;
  setEditingTopicId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingTopic: boolean;
  setIsAddingTopic: React.Dispatch<React.SetStateAction<boolean>>;
  onAddTopic: (e: React.FormEvent) => void;
  onDeleteTopic: (topicId: string, title: string) => void;
  onMoveTopic: (index: number, direction: "up" | "down") => void;

  videoForm: VideoFormState;
  setVideoForm: React.Dispatch<React.SetStateAction<VideoFormState>>;
  editingVideoId: string | null;
  setEditingVideoId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingVideo: boolean;
  setIsAddingVideo: React.Dispatch<React.SetStateAction<boolean>>;
  onAddVideo: (e: React.FormEvent) => void;
  onDeleteVideo: (vidId: string, vidTitle: string) => void;
  extractThumbnailFromUrl: (url: string) => string;

  noteForm: NoteFormState;
  setNoteForm: React.Dispatch<React.SetStateAction<NoteFormState>>;
  editingNoteId: string | null;
  setEditingNoteId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingNote: boolean;
  setIsAddingNote: React.Dispatch<React.SetStateAction<boolean>>;
  onAddNote: (e: React.FormEvent) => void;
  onDeleteNote: (noteId: string, noteTitle: string) => void;

  chapterTestForm: ChapterTestFormState;
  setChapterTestForm: React.Dispatch<React.SetStateAction<ChapterTestFormState>>;
  editingChapterTestId: string | null;
  setEditingChapterTestId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingChapterTest: boolean;
  setIsAddingChapterTest: React.Dispatch<React.SetStateAction<boolean>>;
  selectedChapterTest: any | null;
  setSelectedChapterTest: (test: any | null) => void;
  refreshSelectedChapterTest: (testId: string) => void;
  onAddChapterTest: (e: React.FormEvent) => void;
  onDeleteChapterTest: (testId: string, testName: string) => void;
  onMoveChapterTest: (index: number, direction: "up" | "down") => void;

  questionForm: QuestionFormState;
  setQuestionForm: React.Dispatch<React.SetStateAction<QuestionFormState>>;
  editingQuestionId: string | null;
  setEditingQuestionId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingQuestion: boolean;
  setIsAddingQuestion: React.Dispatch<React.SetStateAction<boolean>>;
  onAddChapterTestQuestion: (e: React.FormEvent) => void;
  onDeleteChapterTestQuestion: (qId: string) => void;
  onDownloadTemplate: () => void;
  onOpenBulkChapterTest: () => void;

  practiceForm: PracticeFormState;
  setPracticeForm: React.Dispatch<React.SetStateAction<PracticeFormState>>;
  editingPracticeId: string | null;
  setEditingPracticeId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingPractice: boolean;
  setIsAddingPractice: React.Dispatch<React.SetStateAction<boolean>>;
  onAddPractice: (e: React.FormEvent) => void;
  onDeletePractice: (pracId: string) => void;
  onOpenBulkPractice: () => void;
}

export function SyllabusTab({
  selectedExam,
  selectedSubject,
  setSelectedSubject,
  selectedChapter,
  setSelectedChapter,
  refreshSelectedChapter,
  subjectForm,
  setSubjectForm,
  editingSubjectId,
  setEditingSubjectId,
  isAddingSubject,
  setIsAddingSubject,
  onAddSubject,
  onDeleteSubject,
  onMoveSubject,
  chapterForm,
  setChapterForm,
  editingChapterId,
  setEditingChapterId,
  isAddingChapter,
  setIsAddingChapter,
  onAddChapter,
  onDeleteChapter,
  onMoveChapter,
  topicForm,
  setTopicForm,
  editingTopicId,
  setEditingTopicId,
  isAddingTopic,
  setIsAddingTopic,
  onAddTopic,
  onDeleteTopic,
  onMoveTopic,
  videoForm,
  setVideoForm,
  editingVideoId,
  setEditingVideoId,
  isAddingVideo,
  setIsAddingVideo,
  onAddVideo,
  onDeleteVideo,
  extractThumbnailFromUrl,
  noteForm,
  setNoteForm,
  editingNoteId,
  setEditingNoteId,
  isAddingNote,
  setIsAddingNote,
  onAddNote,
  onDeleteNote,
  chapterTestForm,
  setChapterTestForm,
  editingChapterTestId,
  setEditingChapterTestId,
  isAddingChapterTest,
  setIsAddingChapterTest,
  selectedChapterTest,
  setSelectedChapterTest,
  refreshSelectedChapterTest,
  onAddChapterTest,
  onDeleteChapterTest,
  onMoveChapterTest,
  questionForm,
  setQuestionForm,
  editingQuestionId,
  setEditingQuestionId,
  isAddingQuestion,
  setIsAddingQuestion,
  onAddChapterTestQuestion,
  onDeleteChapterTestQuestion,
  onDownloadTemplate,
  onOpenBulkChapterTest,
  practiceForm,
  setPracticeForm,
  editingPracticeId,
  setEditingPracticeId,
  isAddingPractice,
  setIsAddingPractice,
  onAddPractice,
  onDeletePractice,
  onOpenBulkPractice,
}: SyllabusTabProps) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Subjects Column */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-xs uppercase text-slate-400">
            {editingSubjectId ? "Edit Subject" : "Subjects"}
          </h4>
          <button
            onClick={() => {
              setSubjectForm({ id: "", name: "", icon: "📐", color: "bg-blue-500" });
              setEditingSubjectId(null);
              setIsAddingSubject(prev => !prev);
            }}
            className="text-teal-600 hover:text-teal-700"
            title="Add Subject"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {isAddingSubject && (
          <form onSubmit={onAddSubject} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
            <div className="flex justify-between items-center text-[11px] font-bold text-slate-500">
              <span>{editingSubjectId ? "Update Subject" : "New Subject"}</span>
              {editingSubjectId && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingSubject(false);
                    setEditingSubjectId(null);
                    setSubjectForm({ id: "", name: "", icon: "📐", color: "bg-blue-500" });
                  }}
                  className="text-slate-400 hover:text-slate-600 text-[10px]"
                >
                  Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="Subject Name"
              value={subjectForm.name}
              onChange={e => setSubjectForm({ ...subjectForm, name: e.target.value })}
              className="w-full rounded-lg border p-2 text-[11px] bg-white dark:bg-slate-900"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Icon (e.g. 📐)"
                value={subjectForm.icon}
                onChange={e => setSubjectForm({ ...subjectForm, icon: e.target.value })}
                className="w-1/2 rounded-lg border p-2 text-[11px] bg-white dark:bg-slate-900"
              />
              <select
                value={subjectForm.color}
                onChange={e => setSubjectForm({ ...subjectForm, color: e.target.value })}
                className="w-1/2 rounded-lg border p-2 text-[11px] bg-white dark:bg-slate-900 font-mono"
              >
                <option value="bg-blue-500">Blue</option>
                <option value="bg-emerald-500">Emerald</option>
                <option value="bg-orange-500">Orange</option>
                <option value="bg-purple-500">Purple</option>
                <option value="bg-rose-500">Rose</option>
              </select>
            </div>
            <div className="flex justify-end gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsAddingSubject(false);
                  setEditingSubjectId(null);
                  setSubjectForm({ id: "", name: "", icon: "📐", color: "bg-blue-500" });
                }}
                className="px-2 py-1 text-[10px] border rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-2.5 py-1 text-[10px] bg-teal-600 text-white rounded font-bold">
                {editingSubjectId ? "Update" : "Save"}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-1">
          {(selectedExam.subjects || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No subjects yet. Click + to add.</p>
          ) : (
            [...(selectedExam.subjects || [])]
              .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
              .map((sub: any, index: number, arr: any[]) => (
                <div
                  key={sub.id}
                  className={`group relative w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                    selectedSubject?.id === sub.id ? "bg-slate-100 dark:bg-slate-800 text-teal-600" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center gap-0.5 mr-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveSubject(index, "up");
                      }}
                      className="p-0.5 text-slate-300 hover:text-teal-600 disabled:opacity-20 disabled:hover:text-slate-300"
                      title="Move Up"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === arr.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveSubject(index, "down");
                      }}
                      className="p-0.5 text-slate-300 hover:text-teal-600 disabled:opacity-20 disabled:hover:text-slate-300"
                      title="Move Down"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubject(sub);
                      setSelectedChapter(null);
                    }}
                    className="flex-1 text-left flex items-center gap-1.5 truncate"
                  >
                    <span>{sub.icon || "📐"}</span>
                    <span className="truncate">{sub.name}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <span className="text-[10px] text-slate-400 font-normal group-hover:hidden">
                      {(selectedExam.chapters || []).filter((ch: any) => ch.subject_id === sub.id).length} ch
                    </span>
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSubjectForm({ id: sub.id, name: sub.name, icon: sub.icon || "📐", color: sub.color || "bg-blue-500" });
                          setEditingSubjectId(sub.id);
                          setIsAddingSubject(true);
                        }}
                        className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                        title="Edit Subject"
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSubject(sub.id, sub.name);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="Delete Subject"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Chapters Column */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-xs uppercase text-slate-400">
            {editingChapterId ? "Edit Chapter" : "Chapters"}
          </h4>
          {selectedSubject && (
            <button
              onClick={() => {
                setChapterForm({ id: "", name: "" });
                setEditingChapterId(null);
                setIsAddingChapter(prev => !prev);
              }}
              className="text-teal-600 hover:text-teal-700"
              title="Add Chapter"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>

        {isAddingChapter && (
          <form onSubmit={onAddChapter} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
            <div className="flex justify-between items-center text-[11px] font-bold text-slate-500">
              <span>{editingChapterId ? "Update Chapter" : "New Chapter"}</span>
              {editingChapterId && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingChapter(false);
                    setEditingChapterId(null);
                    setChapterForm({ id: "", name: "" });
                  }}
                  className="text-slate-400 hover:text-slate-600 text-[10px]"
                >
                  Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="Chapter Title"
              value={chapterForm.name}
              onChange={e => setChapterForm({ ...chapterForm, name: e.target.value })}
              className="w-full rounded-lg border p-2 text-[11px] bg-white dark:bg-slate-900"
            />
            <div className="flex justify-end gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsAddingChapter(false);
                  setEditingChapterId(null);
                  setChapterForm({ id: "", name: "" });
                }}
                className="px-2 py-1 text-[10px] border rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-2.5 py-1 text-[10px] bg-teal-600 text-white rounded font-bold">
                {editingChapterId ? "Update" : "Save"}
              </button>
            </div>
          </form>
        )}

        {selectedSubject ? (
          <div className="space-y-1">
            {(selectedExam.chapters || []).filter((ch: any) => ch.subject_id === selectedSubject.id).length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No chapters in {selectedSubject.name} yet. Click + to add.</p>
            ) : (
              [...(selectedExam.chapters || [])]
                .filter((ch: any) => ch.subject_id === selectedSubject.id)
                .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
                .map((ch: any, index: number, arr: any[]) => (
                  <div
                    key={ch.id}
                    className={`group relative w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                      selectedChapter?.id === ch.id ? "bg-slate-100 dark:bg-slate-800 text-indigo-500" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-0.5 mr-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveChapter(selectedSubject.id, index, "up");
                        }}
                        className="p-0.5 text-slate-300 hover:text-indigo-600 disabled:opacity-20 disabled:hover:text-slate-300"
                        title="Move Up"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === arr.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveChapter(selectedSubject.id, index, "down");
                        }}
                        className="p-0.5 text-slate-300 hover:text-indigo-600 disabled:opacity-20 disabled:hover:text-slate-300"
                        title="Move Down"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChapter(ch);
                        refreshSelectedChapter(ch.id);
                      }}
                      className="flex-1 text-left truncate"
                    >
                      <span className="truncate">{ch.name}</span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <span className="text-[9px] text-slate-400 font-mono group-hover:hidden">
                        {(ch.videos || []).length} v | {(ch.notes || []).length} n
                      </span>
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChapterForm({ id: ch.id, name: ch.name });
                            setEditingChapterId(ch.id);
                            setIsAddingChapter(true);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                          title="Edit Chapter"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChapter(ch.id, ch.name);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Delete Chapter"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Select a subject on the left to configure chapters.</p>
        )}
      </div>

      {/* Chapter Media & Questions Builder */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h4 className="font-extrabold text-xs uppercase text-slate-400">Chapter Resources</h4>

        {selectedChapter ? (
          <div className="space-y-6">
            {/* Topics Section */}
            <div className="space-y-2">
              <div className="flex justify-between items-center border-b pb-1">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <ListOrdered className="h-3.5 w-3.5" /> Topics List
                </span>
                <button
                  onClick={() => {
                    setTopicForm({ id: "", title: "", description: "" });
                    setEditingTopicId(null);
                    setIsAddingTopic(prev => !prev);
                  }}
                  className="text-[10px] font-bold text-teal-600 hover:underline"
                >
                  {isAddingTopic && !editingTopicId ? "Close" : "+ Add Topic"}
                </button>
              </div>

              {isAddingTopic && (
                <form onSubmit={onAddTopic} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                    <span>{editingTopicId ? "Edit Topic" : "New Topic"}</span>
                    {editingTopicId && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingTopic(false);
                          setEditingTopicId(null);
                          setTopicForm({ id: "", title: "", description: "" });
                        }}
                        className="text-slate-400 hover:text-slate-600 text-[9px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Topic Title (e.g. Schools of Thoughts)"
                    value={topicForm.title}
                    onChange={e => setTopicForm({ ...topicForm, title: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <textarea
                    rows={2}
                    placeholder="Optional short description..."
                    value={topicForm.description}
                    onChange={e => setTopicForm({ ...topicForm, description: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingTopic(false);
                        setEditingTopicId(null);
                        setTopicForm({ id: "", title: "", description: "" });
                      }}
                      className="px-2 py-0.5 text-[9px] border rounded"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-2.5 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold">
                      {editingTopicId ? "Update" : "Add"}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {(selectedChapter.topics || []).length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-1 italic">No topics added yet. Click + Add Topic.</p>
                ) : (
                  [...(selectedChapter.topics || [])]
                    .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
                    .map((tp: any, idx: number, arr: any[]) => (
                      <div key={tp.id} className="group text-[11px] flex justify-between items-center py-1.5 border-b last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-1 rounded">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-2">
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMoveTopic(idx, "up")}
                              className="p-0.5 text-slate-300 hover:text-teal-600 disabled:opacity-20"
                            >
                              <ChevronUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => onMoveTopic(idx, "down")}
                              className="p-0.5 text-slate-300 hover:text-teal-600 disabled:opacity-20"
                            >
                              <ChevronDown className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-bold text-teal-700 shrink-0">{idx + 1}.</span>
                          <div className="min-w-0">
                            <span className="font-medium block truncate">{tp.title}</span>
                            {tp.description && <span className="text-[9px] text-slate-400 block truncate">{tp.description}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setTopicForm({ id: tp.id, title: tp.title, description: tp.description || "" });
                              setEditingTopicId(tp.id);
                              setIsAddingTopic(true);
                            }}
                            className="p-1 text-slate-400 hover:text-indigo-600"
                            title="Edit Topic"
                          >
                            <Edit2 className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTopic(tp.id, tp.title)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Delete Topic"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Videos Section */}
            <div className="space-y-2">
              <div className="flex justify-between items-center border-b pb-1">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <Video className="h-3.5 w-3.5" /> Videos
                </span>
                <button
                  onClick={() => {
                    setVideoForm({ id: "", title: "", description: "", duration: "15:00", url: "", thumbnailUrl: "", isFreePreview: false });
                    setEditingVideoId(null);
                    setIsAddingVideo(prev => !prev);
                  }}
                  className="text-[10px] font-bold text-teal-600 hover:underline"
                >
                  {isAddingVideo && !editingVideoId ? "Close" : "+ Add Video"}
                </button>
              </div>

              {isAddingVideo && (
                <form onSubmit={onAddVideo} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                    <span>{editingVideoId ? "Edit Video" : "New Video"}</span>
                    {editingVideoId && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingVideo(false);
                          setEditingVideoId(null);
                          setVideoForm({ id: "", title: "", description: "", duration: "15:00", url: "", thumbnailUrl: "", isFreePreview: false });
                        }}
                        className="text-slate-400 hover:text-slate-600 text-[9px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Video Title"
                    value={videoForm.title}
                    onChange={e => setVideoForm({ ...videoForm, title: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <textarea
                    rows={2}
                    placeholder="Video Description (optional)"
                    value={videoForm.description}
                    onChange={e => setVideoForm({ ...videoForm, description: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Duration (e.g., 20:15)"
                    value={videoForm.duration}
                    onChange={e => setVideoForm({ ...videoForm, duration: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    required
                    placeholder="YouTube URL or Video Stream Link"
                    value={videoForm.url}
                    onChange={e => {
                      const val = e.target.value;
                      const autoThumb = extractThumbnailFromUrl(val);
                      setVideoForm(prev => ({
                        ...prev,
                        url: val,
                        thumbnailUrl: prev.thumbnailUrl || autoThumb || "",
                      }));
                    }}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <div className="pt-1">
                    <ImageUpload
                      value={videoForm.thumbnailUrl}
                      onChange={(url) => setVideoForm(prev => ({ ...prev, thumbnailUrl: url }))}
                      label="Video Thumbnail Image (File Upload Only)"
                    />
                  </div>
                  <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(videoForm.isFreePreview)}
                      onChange={e => setVideoForm({ ...videoForm, isFreePreview: e.target.checked })}
                      className="rounded text-teal-600 focus:ring-teal-500 h-3.5 w-3.5"
                    />
                    <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400">
                      🎁 Set as Free Preview Lecture (Free demo for unenrolled students)
                    </span>
                  </label>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingVideo(false);
                        setEditingVideoId(null);
                        setVideoForm({ id: "", title: "", description: "", duration: "15:00", url: "", thumbnailUrl: "", isFreePreview: false });
                      }}
                      className="px-2 py-0.5 text-[9px] border rounded"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-2.5 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold">
                      {editingVideoId ? "Update" : "Add"}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {(selectedChapter.videos || []).length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-1 italic">No videos added yet.</p>
                ) : (
                  (selectedChapter.videos || []).map((v: any) => (
                    <div key={v.id} className="group text-[11px] flex justify-between items-center py-1.5 border-b last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-1 rounded">
                      <div className="flex items-center gap-2 truncate pr-2">
                        {(v.thumbnail_url || v.thumbnailUrl || extractThumbnailFromUrl(v.url)) ? (
                          <img src={v.thumbnail_url || v.thumbnailUrl || extractThumbnailFromUrl(v.url)} alt="Thumb" className="w-8 h-6 object-cover rounded border border-slate-200 shrink-0" />
                        ) : (
                          <div className="w-8 h-6 rounded bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                            <Video className="w-3 h-3 text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="truncate font-medium block">{v.title}</span>
                          {v.description && <span className="text-[9px] text-slate-400 truncate block">{v.description}</span>}
                        </div>
                        {Boolean(v.is_free_preview) && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                            Free Demo 🎁
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-slate-400 font-mono text-[10px]">{v.duration}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setVideoForm({
                              id: v.id,
                              title: v.title,
                              description: v.description || "",
                              duration: v.duration,
                              url: v.url,
                              thumbnailUrl: v.thumbnail_url || v.thumbnailUrl || "",
                              isFreePreview: Boolean(v.is_free_preview),
                            });
                            setEditingVideoId(v.id);
                            setIsAddingVideo(true);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600"
                          title="Edit Video"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVideo(v.id, v.title)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          title="Delete Video"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Study Materials Section */}
            <div className="space-y-2">
              <div className="flex justify-between items-center border-b pb-1">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" /> Study Materials
                </span>
                <button
                  onClick={() => {
                    setNoteForm({ id: "", title: "", description: "", size: "1.5 MB", pdfUrl: "" });
                    setEditingNoteId(null);
                    setIsAddingNote(prev => !prev);
                  }}
                  className="text-[10px] font-bold text-teal-600 hover:underline"
                >
                  {isAddingNote && !editingNoteId ? "Close" : "+ Add Material"}
                </button>
              </div>

              {isAddingNote && (
                <form onSubmit={onAddNote} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                    <span>{editingNoteId ? "Edit Study Material" : "New Study Material"}</span>
                    {editingNoteId && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingNote(false);
                          setEditingNoteId(null);
                          setNoteForm({ id: "", title: "", description: "", size: "1.5 MB", pdfUrl: "" });
                        }}
                        className="text-slate-400 hover:text-slate-600 text-[9px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Material Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Title (e.g. Cognitive Psychology Notes)"
                      value={noteForm.title}
                      onChange={e => setNoteForm({ ...noteForm, title: e.target.value })}
                      className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Short description (optional)"
                    value={noteForm.description}
                    onChange={e => setNoteForm({ ...noteForm, description: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <PDFUpload
                    label="Upload Study PDF"
                    value={noteForm.pdfUrl}
                    maxSizeMB={2}
                    currentSizeDisplay={noteForm.size}
                    onChange={(url, fileInfo) => {
                      if (url && fileInfo) {
                        setNoteForm(prev => ({
                          ...prev,
                          pdfUrl: url,
                          size: fileInfo.size,
                          title: prev.title.trim() ? prev.title : fileInfo.name,
                        }));
                      } else {
                        setNoteForm(prev => ({
                          ...prev,
                          pdfUrl: url,
                        }));
                      }
                    }}
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500 px-0.5">
                    <span>Document Size:</span>
                    <input
                      type="text"
                      placeholder="e.g. 1.2 MB"
                      value={noteForm.size}
                      onChange={e => setNoteForm({ ...noteForm, size: e.target.value })}
                      className="w-24 rounded border px-1.5 py-0.5 text-[10px] text-right font-mono bg-white dark:bg-slate-900"
                      title="Auto-calculated from uploaded PDF, or edit manually"
                    />
                  </div>
                  <div className="flex justify-end gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNote(false);
                        setEditingNoteId(null);
                        setNoteForm({ id: "", title: "", description: "", size: "1.5 MB", pdfUrl: "" });
                      }}
                      className="px-2 py-0.5 text-[9px] border rounded"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-2.5 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold">
                      {editingNoteId ? "Update" : "Add"}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {(selectedChapter.notes || []).length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-1 italic">No study materials added yet.</p>
                ) : (
                  (selectedChapter.notes || []).map((n: any) => (
                    <div key={n.id} className="group text-[11px] flex justify-between items-center py-1 border-b last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-1 rounded">
                      <div className="min-w-0 pr-2">
                        <span className="truncate block font-medium">{n.title}</span>
                        {n.description && <span className="text-[9px] text-slate-400 truncate block">{n.description}</span>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-slate-400 font-mono text-[10px]">{n.size}</span>
                        {(n.pdf_url || n.pdfUrl) && (
                          <a
                            href={n.pdf_url || n.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-400 hover:text-teal-600 transition-colors"
                            title="Open / Preview PDF in new tab"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setNoteForm({ id: n.id, title: n.title, description: n.description || "", size: n.size, pdfUrl: n.pdf_url || n.pdfUrl || "" });
                            setEditingNoteId(n.id);
                            setIsAddingNote(true);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600"
                          title="Edit Material"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(n.id, n.title)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          title="Delete Material"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Chapter Tests Section (Unified Timed Post-Submission Tests) */}
            <div className="space-y-2">
              <div className="flex justify-between items-center border-b pb-1">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-teal-600" /> Chapter Tests
                </span>
                <button
                  onClick={() => {
                    setChapterTestForm({
                      id: "",
                      name: "",
                      description: "",
                      durationHours: 0,
                      durationMinutes: 15,
                      isProctored: false,
                    });
                    setEditingChapterTestId(null);
                    setIsAddingChapterTest(prev => !prev);
                  }}
                  className="text-[10px] font-bold text-teal-600 hover:underline"
                >
                  {isAddingChapterTest && !editingChapterTestId ? "Close" : "+ Add Test"}
                </button>
              </div>

              {isAddingChapterTest && (
                <form onSubmit={onAddChapterTest} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                    <span>{editingChapterTestId ? "Edit Chapter Test" : "New Chapter Test"}</span>
                    {editingChapterTestId && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingChapterTest(false);
                          setEditingChapterTestId(null);
                          setChapterTestForm({ id: "", name: "", description: "", durationHours: 0, durationMinutes: 15, isProctored: false });
                        }}
                        className="text-slate-400 hover:text-slate-600 text-[9px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Test Title (e.g. Topic 1: Schools of Thoughts Quiz)"
                    value={chapterTestForm.name}
                    onChange={e => setChapterTestForm({ ...chapterTestForm, name: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Scope / Description (e.g. Covers Topics 1–2)"
                    value={chapterTestForm.description}
                    onChange={e => setChapterTestForm({ ...chapterTestForm, description: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold text-slate-500">Timer:</span>
                    <div className="flex items-center border rounded-lg bg-white dark:bg-slate-900 px-1.5">
                      <input
                        type="number"
                        min="0"
                        max="12"
                        value={chapterTestForm.durationHours}
                        onChange={e => setChapterTestForm({ ...chapterTestForm, durationHours: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-10 p-1 text-[10px] text-center font-bold bg-transparent outline-none"
                      />
                      <span className="text-[9px] text-slate-400">hr</span>
                    </div>
                    <div className="flex items-center border rounded-lg bg-white dark:bg-slate-900 px-1.5">
                      <input
                        type="number"
                        min="1"
                        max="59"
                        value={chapterTestForm.durationMinutes}
                        onChange={e => setChapterTestForm({ ...chapterTestForm, durationMinutes: Math.max(1, Math.min(59, parseInt(e.target.value) || 1)) })}
                        className="w-10 p-1 text-[10px] text-center font-bold bg-transparent outline-none"
                      />
                      <span className="text-[9px] text-slate-400">min</span>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={chapterTestForm.isProctored}
                      onChange={e => setChapterTestForm({ ...chapterTestForm, isProctored: e.target.checked })}
                      className="rounded text-teal-600 h-3.5 w-3.5"
                    />
                    <span className="text-[10px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-indigo-600" /> Proctored Mode (optional)
                    </span>
                  </label>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingChapterTest(false);
                        setEditingChapterTestId(null);
                      }}
                      className="px-2 py-0.5 text-[9px] border rounded"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-2.5 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold">
                      {editingChapterTestId ? "Update" : "Save Test"}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1.5">
                {(selectedChapter.chapterTests || []).length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-1 italic">No chapter tests added yet. Click + Add Test.</p>
                ) : (
                  [...(selectedChapter.chapterTests || [])]
                    .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
                    .map((ct: any, idx: number, arr: any[]) => {
                      const mins = Math.max(1, Math.round((ct.duration || 600) / 60));
                      const isSel = selectedChapterTest?.id === ct.id;

                      return (
                        <div
                          key={ct.id}
                          className={`p-2 rounded-xl border text-[11px] transition-colors ${
                            isSel
                              ? "border-teal-500 bg-teal-50/40 dark:bg-teal-950/20"
                              : "border-slate-200 dark:border-slate-800 hover:bg-slate-50/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMoveChapterTest(idx, "up")}
                                className="p-0.5 text-slate-300 hover:text-teal-600 disabled:opacity-20"
                              >
                                <ChevronUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === arr.length - 1}
                                onClick={() => onMoveChapterTest(idx, "down")}
                                className="p-0.5 text-slate-300 hover:text-teal-600 disabled:opacity-20"
                              >
                                <ChevronDown className="h-3 w-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedChapterTest(ct);
                                refreshSelectedChapterTest(ct.id);
                              }}
                              className="flex-1 text-left font-bold text-slate-800 dark:text-slate-100 truncate"
                            >
                              {ct.name}
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[9px] text-slate-400 font-mono flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" /> {mins}m • {ct.questions_count ?? ct.questions?.length ?? 0}Q
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const totSec = ct.duration || 900;
                                  setChapterTestForm({
                                    id: ct.id,
                                    name: ct.name,
                                    description: ct.description || "",
                                    durationHours: Math.floor(totSec / 3600),
                                    durationMinutes: Math.max(1, Math.floor((totSec % 3600) / 60)),
                                    isProctored: Boolean(ct.is_proctored),
                                  });
                                  setEditingChapterTestId(ct.id);
                                  setIsAddingChapterTest(true);
                                }}
                                className="p-1 text-slate-400 hover:text-indigo-600"
                                title="Edit Test"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteChapterTest(ct.id, ct.name)}
                                className="p-1 text-slate-400 hover:text-rose-600"
                                title="Delete Test"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>

              {/* Selected Chapter Test Questions Sub-Builder */}
              {selectedChapterTest && (
                <div className="mt-3 p-3 rounded-2xl border border-teal-200 bg-teal-50/20 dark:border-teal-900/50 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 truncate">
                      Questions: {selectedChapterTest.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={onDownloadTemplate}
                        className="px-1.5 py-0.5 text-[9px] border rounded bg-white text-slate-600 hover:bg-slate-50 flex items-center gap-0.5"
                      >
                        <Download className="w-2.5 h-2.5" /> Template
                      </button>
                      <button
                        type="button"
                        onClick={onOpenBulkChapterTest}
                        className="px-1.5 py-0.5 text-[9px] bg-indigo-600 text-white rounded font-bold flex items-center gap-0.5"
                      >
                        <FileSpreadsheet className="w-2.5 h-2.5" /> Excel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuestionForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", topic: "", imageUrl: "" });
                          setEditingQuestionId(null);
                          setIsAddingQuestion(prev => !prev);
                        }}
                        className="px-2 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold"
                      >
                        {isAddingQuestion && !editingQuestionId ? "Close" : "+ Add Q"}
                      </button>
                    </div>
                  </div>

                  {isAddingQuestion && (
                    <form onSubmit={onAddChapterTestQuestion} className="p-2.5 border rounded-xl bg-white dark:bg-slate-900 space-y-2">
                      <input
                        type="text"
                        required
                        placeholder="Question text"
                        value={questionForm.question}
                        onChange={e => setQuestionForm({ ...questionForm, question: e.target.value })}
                        className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-800"
                      />
                      <div className="grid grid-cols-2 gap-1">
                        <input type="text" required placeholder="Option A" value={questionForm.optionA} onChange={e => setQuestionForm({ ...questionForm, optionA: e.target.value })} className="border p-1 text-[9px] rounded" />
                        <input type="text" required placeholder="Option B" value={questionForm.optionB} onChange={e => setQuestionForm({ ...questionForm, optionB: e.target.value })} className="border p-1 text-[9px] rounded" />
                        <input type="text" required placeholder="Option C" value={questionForm.optionC} onChange={e => setQuestionForm({ ...questionForm, optionC: e.target.value })} className="border p-1 text-[9px] rounded" />
                        <input type="text" required placeholder="Option D" value={questionForm.optionD} onChange={e => setQuestionForm({ ...questionForm, optionD: e.target.value })} className="border p-1 text-[9px] rounded" />
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <select
                          value={questionForm.correctAnswer}
                          onChange={e => setQuestionForm({ ...questionForm, correctAnswer: Number(e.target.value) })}
                          className="border p-1 text-[10px] rounded bg-white dark:bg-slate-800"
                        >
                          <option value={0}>Correct: A</option>
                          <option value={1}>Correct: B</option>
                          <option value={2}>Correct: C</option>
                          <option value={3}>Correct: D</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Topic Tag (optional)"
                          value={questionForm.topic}
                          onChange={e => setQuestionForm({ ...questionForm, topic: e.target.value })}
                          className="border p-1 text-[10px] rounded bg-white dark:bg-slate-800"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Explanation (shown after submit)"
                        value={questionForm.explanation}
                        onChange={e => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                        className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-800"
                      />
                      <ImageUpload
                        value={questionForm.imageUrl}
                        onChange={(url) => setQuestionForm(prev => ({ ...prev, imageUrl: url }))}
                        label="Question Diagram (Optional)"
                      />
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingQuestion(false);
                            setEditingQuestionId(null);
                          }}
                          className="px-2 py-0.5 text-[9px] border rounded"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="px-2.5 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold">
                          {editingQuestionId ? "Update Q" : "Save Q"}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-1 max-h-52 overflow-y-auto">
                    {(selectedChapterTest.questions || []).length === 0 ? (
                      <p className="text-[10px] text-slate-400 italic text-center py-2">No questions in this test yet.</p>
                    ) : (
                      (selectedChapterTest.questions || []).map((q: any, i: number) => (
                        <div key={q.id || i} className="flex items-center justify-between text-[10px] p-1.5 rounded bg-white dark:bg-slate-900 border">
                          <span className="truncate flex-1 pr-2">
                            <strong className="text-teal-700">Q{i + 1}:</strong> {q.question}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setQuestionForm({
                                  question: q.question,
                                  optionA: q.options?.[0] || "",
                                  optionB: q.options?.[1] || "",
                                  optionC: q.options?.[2] || "",
                                  optionD: q.options?.[3] || "",
                                  correctAnswer: q.correct_answer ?? q.correctAnswer ?? 0,
                                  explanation: q.explanation || "",
                                  topic: q.topic || "",
                                  imageUrl: q.image_url || q.imageUrl || "",
                                });
                                setEditingQuestionId(q.id);
                                setIsAddingQuestion(true);
                              }}
                              className="p-0.5 text-slate-400 hover:text-indigo-600"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteChapterTestQuestion(q.id)}
                              className="p-0.5 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Legacy Practice Questions (Only shown if unmigrated legacy questions exist) */}
            {(selectedChapter.practiceQuestions || []).length > 0 && (
              <div className="space-y-2 pt-2 border-t border-dashed">
                <div className="flex justify-between items-center border-b pb-1">
                  <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                    <Book className="h-3.5 w-3.5" /> Legacy Practice Bank ({selectedChapter.practiceQuestions.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={onOpenBulkPractice}
                      className="flex items-center gap-1 px-2 py-0.5 text-[9px] bg-indigo-50 text-indigo-600 rounded-md font-bold hover:bg-indigo-100"
                    >
                      <FileSpreadsheet className="h-3 w-3" /> Import Excel
                    </button>
                    <button
                      onClick={() => {
                        setPracticeForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", imageUrl: "" });
                        setEditingPracticeId(null);
                        setIsAddingPractice(prev => !prev);
                      }}
                      className="text-[10px] font-bold text-teal-600 hover:underline"
                    >
                      {isAddingPractice && !editingPracticeId ? "Close" : "+ Add Q"}
                    </button>
                  </div>
                </div>

              {isAddingPractice && (
                <form onSubmit={onAddPractice} className="p-3 border rounded-xl bg-slate-50/50 space-y-2 dark:bg-slate-800/40">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                    <span>{editingPracticeId ? "Edit Practice Question" : "New Practice Question"}</span>
                    {editingPracticeId && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingPractice(false);
                          setEditingPracticeId(null);
                          setPracticeForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", imageUrl: "" });
                        }}
                        className="text-slate-400 hover:text-slate-600 text-[9px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Question content"
                    value={practiceForm.question}
                    onChange={e => setPracticeForm({ ...practiceForm, question: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <div className="grid grid-cols-2 gap-1">
                    <input type="text" required placeholder="A" value={practiceForm.optionA} onChange={e => setPracticeForm({ ...practiceForm, optionA: e.target.value })} className="border p-1 text-[9px] bg-white dark:bg-slate-900 rounded" />
                    <input type="text" required placeholder="B" value={practiceForm.optionB} onChange={e => setPracticeForm({ ...practiceForm, optionB: e.target.value })} className="border p-1 text-[9px] bg-white dark:bg-slate-900 rounded" />
                    <input type="text" required placeholder="C" value={practiceForm.optionC} onChange={e => setPracticeForm({ ...practiceForm, optionC: e.target.value })} className="border p-1 text-[9px] bg-white dark:bg-slate-900 rounded" />
                    <input type="text" required placeholder="D" value={practiceForm.optionD} onChange={e => setPracticeForm({ ...practiceForm, optionD: e.target.value })} className="border p-1 text-[9px] bg-white dark:bg-slate-900 rounded" />
                  </div>
                  <select
                    value={practiceForm.correctAnswer}
                    onChange={e => setPracticeForm({ ...practiceForm, correctAnswer: Number(e.target.value) })}
                    className="w-full rounded border p-1 text-[10px] bg-white dark:bg-slate-900"
                  >
                    <option value={0}>Correct: A</option>
                    <option value={1}>Correct: B</option>
                    <option value={2}>Correct: C</option>
                    <option value={3}>Correct: D</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Explanation description"
                    value={practiceForm.explanation}
                    onChange={e => setPracticeForm({ ...practiceForm, explanation: e.target.value })}
                    className="w-full rounded-lg border p-1.5 text-[10px] bg-white dark:bg-slate-900"
                  />
                  <div className="pt-1">
                    <ImageUpload
                      value={practiceForm.imageUrl}
                      onChange={(url) => setPracticeForm(prev => ({ ...prev, imageUrl: url }))}
                      label="Question Image / Diagram (Optional)"
                    />
                  </div>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingPractice(false);
                        setEditingPracticeId(null);
                        setPracticeForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", imageUrl: "" });
                      }}
                      className="px-2 py-0.5 text-[9px] border rounded"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="px-2.5 py-0.5 text-[9px] bg-teal-600 text-white rounded font-bold">
                      {editingPracticeId ? "Update" : "Add"}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {(selectedChapter.practiceQuestions || []).length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-1 italic">No questions added yet.</p>
                ) : (
                  (selectedChapter.practiceQuestions || []).map((q: any, i: number) => (
                    <div key={q.id || i} className="group text-[11px] flex justify-between items-center py-1.5 border-b last:border-0 text-slate-600 dark:text-slate-300 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-1 rounded">
                      <div className="truncate pr-2 flex-1 flex items-center gap-1.5">
                        <span className="font-bold text-teal-600">Q{i + 1}:</span>
                        {(q.image_url || q.imageUrl) && (
                          <ImageIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        )}
                        <span className="truncate">{q.question}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setPracticeForm({
                              question: q.question,
                              optionA: q.options?.[0] || "",
                              optionB: q.options?.[1] || "",
                              optionC: q.options?.[2] || "",
                              optionD: q.options?.[3] || "",
                              correctAnswer: q.correct_answer ?? q.correctAnswer ?? 0,
                              explanation: q.explanation || "",
                              imageUrl: q.image_url || q.imageUrl || "",
                            });
                            setEditingPracticeId(q.id);
                            setIsAddingPractice(true);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600"
                          title="Edit Question"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePractice(q.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          title="Delete Question"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Select a chapter to configure videos, notes, and assignments.</p>
        )}
      </div>
    </div>
  );
}
