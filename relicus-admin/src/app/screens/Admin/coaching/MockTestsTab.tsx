import React from "react";
import {
  Calendar,
  Clock,
  Download,
  Edit2,
  FileSpreadsheet,
  Lock,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
} from "lucide-react";
import { ImageUpload } from "../../../components/ImageUpload";
import { TimePicker12Hour } from "../../../components/TimePicker12Hour";
import type { MockFormState, QuestionFormState } from "./types";

interface MockTestsTabProps {
  selectedExam: any;
  selectedMockTest: any | null;
  setSelectedMockTest: (test: any | null) => void;
  refreshSelectedMockTest: (mockId: string) => void;

  mockForm: MockFormState;
  setMockForm: React.Dispatch<React.SetStateAction<MockFormState>>;
  editingMockId: string | null;
  setEditingMockId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingMock: boolean;
  setIsAddingMock: React.Dispatch<React.SetStateAction<boolean>>;
  onAddMockTest: (e: React.FormEvent) => void;
  onDeleteMockTest: (mockId: string, mockName: string) => void;

  questionForm: QuestionFormState;
  setQuestionForm: React.Dispatch<React.SetStateAction<QuestionFormState>>;
  editingQuestionId: string | null;
  setEditingQuestionId: React.Dispatch<React.SetStateAction<string | null>>;
  isAddingQuestion: boolean;
  setIsAddingQuestion: React.Dispatch<React.SetStateAction<boolean>>;
  onAddQuestion: (e: React.FormEvent) => void;
  onDeleteQuestion: (qId: string) => void;

  onDownloadTemplate: () => void;
  onOpenBulkMock: () => void;
  onOpenExceptionsModal: (test: any) => void;
  onOpenEmailBlastModal: (test: any) => void;
}

const DEFAULT_MOCK_FORM: MockFormState = {
  id: "",
  name: "",
  subjectId: "",
  testType: "mock",
  durationHours: 1,
  durationMinutes: 30,
  duration: 5400,
  attemptType: "multiple",
  isProctored: false,
  testCategory: "mock",
  scheduledDate: "",
  scheduledStartTime: "10:00 AM",
  scheduledEndTime: "01:00 PM",
  sendInAppNotification: true,
  sendEmailNotification: true,
};

export function MockTestsTab({
  selectedExam,
  selectedMockTest,
  setSelectedMockTest,
  refreshSelectedMockTest,
  mockForm,
  setMockForm,
  editingMockId,
  setEditingMockId,
  isAddingMock,
  setIsAddingMock,
  onAddMockTest,
  onDeleteMockTest,
  questionForm,
  setQuestionForm,
  editingQuestionId,
  setEditingQuestionId,
  isAddingQuestion,
  setIsAddingQuestion,
  onAddQuestion,
  onDeleteQuestion,
  onDownloadTemplate,
  onOpenBulkMock,
  onOpenExceptionsModal,
  onOpenEmailBlastModal,
}: MockTestsTabProps) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Mock sets list */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-xs uppercase text-slate-400">
            {editingMockId ? "Edit Test Set" : "Test Sets"}
          </h4>
          <button
            onClick={() => {
              setMockForm(DEFAULT_MOCK_FORM);
              setEditingMockId(null);
              setIsAddingMock(prev => !prev);
            }}
            className="text-teal-600 hover:text-teal-700"
            title="Add Test Set"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {isAddingMock && (
          <form onSubmit={onAddMockTest} className="p-3 border rounded-xl bg-slate-50/50 space-y-3 dark:bg-slate-800/40">
            <div className="flex justify-between items-center text-[11px] font-bold text-slate-500">
              <span>{editingMockId ? "Update Test Set" : "New Test Set"}</span>
              {editingMockId && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingMock(false);
                    setEditingMockId(null);
                    setMockForm(DEFAULT_MOCK_FORM);
                  }}
                  className="text-slate-400 hover:text-slate-600 text-[10px]"
                >
                  Cancel
                </button>
              )}
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Test Title</label>
              <input
                type="text"
                required
                placeholder="e.g. CUET PG Full Mock Exam 1"
                value={mockForm.name}
                onChange={e => setMockForm({ ...mockForm, name: e.target.value })}
                className="w-full rounded-lg border p-2 text-[11px] bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                Time Limit (Duration)
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center border rounded-lg bg-white dark:bg-slate-900 px-2">
                  <input
                    type="number"
                    min="0"
                    max="12"
                    value={mockForm.durationHours}
                    onChange={e => setMockForm({ ...mockForm, durationHours: Math.max(0, parseInt(e.target.value) || 0) })}
                    className="w-12 p-1.5 text-xs text-center font-bold bg-transparent outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-semibold">hrs</span>
                </div>
                <div className="flex-1 flex items-center border rounded-lg bg-white dark:bg-slate-900 px-2">
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={mockForm.durationMinutes}
                    onChange={e => setMockForm({ ...mockForm, durationMinutes: Math.max(0, Math.min(59, parseInt(e.target.value) || 0)) })}
                    className="w-12 p-1.5 text-xs text-center font-bold bg-transparent outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-semibold">mins</span>
                </div>
              </div>
              <span className="text-[10px] text-teal-600 font-medium mt-0.5 block">
                Total: {mockForm.durationHours} hr {mockForm.durationMinutes} min ({mockForm.durationHours * 60 + mockForm.durationMinutes} mins)
              </span>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Test Classification</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMockForm({ ...mockForm, testType: "mock", attemptType: "multiple", isProctored: false, testCategory: "mock" })}
                  className={`p-2 rounded-xl border text-left flex flex-col gap-0.5 ${
                    mockForm.testType === "mock"
                      ? "border-teal-500 bg-teal-50/50 dark:bg-teal-950/20 text-teal-800 dark:text-teal-300 font-bold"
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-xs flex items-center gap-1">🔄 Mock Test</span>
                  <span className="text-[10px] text-slate-400 font-normal">Multiple attempts allowed</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMockForm({ ...mockForm, testType: "mega", attemptType: "once", isProctored: true, testCategory: "final" })}
                  className={`p-2 rounded-xl border text-left flex flex-col gap-0.5 ${
                    mockForm.testType === "mega"
                      ? "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 font-bold"
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-xs flex items-center gap-1">🏆 Mega Test</span>
                  <span className="text-[10px] text-slate-400 font-normal">1 attempt only • Scheduled</span>
                </button>
              </div>
            </div>

            {mockForm.testType === "mock" && (
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                  Subject / Syllabus Scope
                </label>
                <select
                  value={mockForm.subjectId || ""}
                  onChange={e => setMockForm({ ...mockForm, subjectId: e.target.value })}
                  className="w-full rounded-lg border p-2 text-[11px] bg-white dark:bg-slate-900 font-medium"
                >
                  <option value="">🌐 All Subjects (Default - Visible across all subjects)</option>
                  {(selectedExam.subjects || []).map((sub: any) => (
                    <option key={sub.id} value={sub.id}>
                      📘 {sub.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {mockForm.subjectId
                    ? "This mock test will only be shown when students select this specific subject."
                    : "Default: Visible to students in all subjects."}
                </span>
              </div>
            )}

            {mockForm.testType === "mega" && (
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-600" /> Mega Test Schedule & Windows
                  </span>
                  <span className="text-[10px] bg-amber-200/70 text-amber-950 px-2 py-0.5 rounded-full font-bold">1 Attempt Only</span>
                </div>

                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="block text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400">
                      Exam Date
                    </label>
                    <input
                      type="date"
                      required
                      value={mockForm.scheduledDate}
                      onChange={e => setMockForm({ ...mockForm, scheduledDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-1.5 text-xs bg-white dark:bg-slate-900 font-medium text-slate-800 dark:text-slate-200 shadow-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <TimePicker12Hour
                      label="Start Time"
                      value={mockForm.scheduledStartTime}
                      onChange={(val) => setMockForm({ ...mockForm, scheduledStartTime: val })}
                    />
                    <TimePicker12Hour
                      label="End Time"
                      value={mockForm.scheduledEndTime}
                      onChange={(val) => setMockForm({ ...mockForm, scheduledEndTime: val })}
                    />
                  </div>
                </div>

                <div className="pt-1 space-y-1.5 border-t border-amber-200/60 dark:border-amber-800/40">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mockForm.sendInAppNotification}
                      onChange={e => setMockForm({ ...mockForm, sendInAppNotification: e.target.checked })}
                      className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <span>🔔 Send In-App Notification to enrolled course students</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mockForm.sendEmailNotification}
                      onChange={e => setMockForm({ ...mockForm, sendEmailNotification: e.target.checked })}
                      className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <span>✉️ Send Gmail / Email announcement to students</span>
                  </label>
                </div>
              </div>
            )}

            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={mockForm.isProctored}
                  onChange={e => setMockForm({ ...mockForm, isProctored: e.target.checked })}
                  className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                />
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-indigo-600" /> Proctored Test Mode
                  </span>
                  <p className="text-[10px] text-slate-400">Strict mode: monitors app switches & disables screenshots.</p>
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-1 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsAddingMock(false);
                  setEditingMockId(null);
                  setMockForm(DEFAULT_MOCK_FORM);
                }}
                className="px-2 py-1 text-[10px] border rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-3 py-1 text-[10px] bg-teal-600 text-white rounded font-bold">
                {editingMockId ? "Update Test" : "Save Test"}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {(selectedExam.mockTests || []).filter((t: any) => !t.chapter_id && t.test_type !== "chapter").length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No tests yet. Click + to create one.</p>
          ) : (
            (selectedExam.mockTests || [])
              .filter((t: any) => !t.chapter_id && t.test_type !== "chapter")
              .map((t: any) => {
              const totSec = t.duration || 5400;
              const h = Math.floor(totSec / 3600);
              const m = Math.floor((totSec % 3600) / 60);
              const isOnce = (t.attempt_type || t.attemptType) === "once";
              const isProc = Boolean(t.is_proctored || t.isProctored);
              const isMega = t.test_type === "mega" || (isOnce && (t.scheduled_date || t.scheduled_start_time));

              return (
                <div
                  key={t.id}
                  className={`group relative w-full p-2.5 rounded-xl text-xs font-bold flex flex-col gap-1.5 transition-colors border ${
                    selectedMockTest?.id === t.id
                      ? "bg-slate-100 dark:bg-slate-800 border-indigo-400 text-indigo-600 dark:text-indigo-400"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMockTest(t);
                        refreshSelectedMockTest(t.id);
                      }}
                      className="flex-1 text-left truncate font-bold text-slate-800 dark:text-slate-100"
                    >
                      <span className="truncate">{t.name}</span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMockForm({
                            id: t.id,
                            name: t.name,
                            subjectId: t.subject_id || t.subjectId || "",
                            testType: isMega ? "mega" : "mock",
                            durationHours: h,
                            durationMinutes: m,
                            duration: totSec,
                            attemptType: isOnce ? "once" : "multiple",
                            isProctored: isProc,
                            testCategory: t.test_category || (isOnce ? "final" : "mock"),
                            scheduledDate: t.scheduled_date || "",
                            scheduledStartTime: t.scheduled_start_time || "10:00 AM",
                            scheduledEndTime: t.scheduled_end_time || "01:00 PM",
                            sendInAppNotification: true,
                            sendEmailNotification: true,
                          });
                          setEditingMockId(t.id);
                          setIsAddingMock(true);
                        }}
                        className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                        title="Edit Test Set"
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMockTest(t.id, t.name);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="Delete Test Set"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-normal">
                      {t.questions_count ?? t.questions?.length ?? 0} Qs
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 font-normal flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" /> {h > 0 ? `${h}h ` : ""}{m}m
                    </span>
                    {isProc && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 font-medium flex items-center gap-0.5">
                        <Shield className="w-2.5 h-2.5" /> Proctored
                      </span>
                    )}
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5 ${
                        isMega || isOnce
                          ? "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-300"
                      }`}
                    >
                      {isMega || isOnce ? <Lock className="w-2.5 h-2.5" /> : <RotateCcw className="w-2.5 h-2.5" />}
                      {isMega ? "🏆 Mega Test" : isOnce ? "1 Attempt" : "Multi-attempt"}
                    </span>
                    {t.scheduled_date && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100/70 text-amber-900 font-bold flex items-center gap-0.5">
                        <Calendar className="w-2.5 h-2.5" /> {t.scheduled_date} {t.scheduled_start_time ? `• ${t.scheduled_start_time}` : ""}
                      </span>
                    )}
                    {!isMega && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 font-medium">
                        {t.subject_id
                          ? `📘 ${(selectedExam.subjects || []).find((s: any) => s.id === t.subject_id)?.name || "Subject Mock"}`
                          : "🌐 All Subjects"}
                      </span>
                    )}
                  </div>

                  {(isMega || isOnce) && (
                    <div className="flex items-center gap-1.5 pt-1.5 mt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => onOpenExceptionsModal(t)}
                        className="flex-1 py-1 px-2 text-[10px] font-bold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 flex items-center justify-center gap-1"
                      >
                        🎟️ Permissions & Missed
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenEmailBlastModal(t)}
                        className="py-1 px-2.5 text-[10px] font-bold rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center gap-1"
                      >
                        ✉️ Gmail Blast
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Questions Builder */}
      <div className="md:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        {selectedMockTest ? (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-extrabold text-sm text-slate-800 dark:text-white">Questions in: {selectedMockTest.name}</h4>
              <div className="flex items-center gap-2">
                <button
                  onClick={onDownloadTemplate}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-slate-600 dark:text-slate-300"
                  title="Download ready-to-fill Excel template"
                >
                  <Download className="h-3.5 w-3.5" /> Template
                </button>
                <button
                  onClick={onOpenBulkMock}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-xs"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Import Excel
                </button>
                <button
                  onClick={() => {
                    setQuestionForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", topic: "", imageUrl: "" });
                    setEditingQuestionId(null);
                    setIsAddingQuestion(prev => !prev);
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-teal-600"
                >
                  <Plus className="h-4 w-4" /> {isAddingQuestion && !editingQuestionId ? "Close Form" : "Add Question"}
                </button>
              </div>
            </div>

            {isAddingQuestion && (
              <form onSubmit={onAddQuestion} className="p-4 border rounded-2xl bg-slate-50/50 space-y-3 dark:bg-slate-800/40">
                <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-300">
                  <span>{editingQuestionId ? "Edit Question" : "New Question"}</span>
                  {editingQuestionId && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingQuestion(false);
                        setEditingQuestionId(null);
                        setQuestionForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", topic: "", imageUrl: "" });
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
                  placeholder="Question description text"
                  value={questionForm.question}
                  onChange={e => setQuestionForm({ ...questionForm, question: e.target.value })}
                  className="w-full rounded-xl border p-2 text-xs bg-white dark:bg-slate-900"
                />
                <div className="grid gap-2 md:grid-cols-2">
                  <input type="text" required placeholder="Option A" value={questionForm.optionA} onChange={e => setQuestionForm({ ...questionForm, optionA: e.target.value })} className="rounded-xl border p-2 text-xs bg-white dark:bg-slate-900" />
                  <input type="text" required placeholder="Option B" value={questionForm.optionB} onChange={e => setQuestionForm({ ...questionForm, optionB: e.target.value })} className="rounded-xl border p-2 text-xs bg-white dark:bg-slate-900" />
                  <input type="text" required placeholder="Option C" value={questionForm.optionC} onChange={e => setQuestionForm({ ...questionForm, optionC: e.target.value })} className="rounded-xl border p-2 text-xs bg-white dark:bg-slate-900" />
                  <input type="text" required placeholder="Option D" value={questionForm.optionD} onChange={e => setQuestionForm({ ...questionForm, optionD: e.target.value })} className="rounded-xl border p-2 text-xs bg-white dark:bg-slate-900" />
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  <select
                    value={questionForm.correctAnswer}
                    onChange={e => setQuestionForm({ ...questionForm, correctAnswer: Number(e.target.value) })}
                    className="rounded-xl border p-2 text-xs bg-white dark:bg-slate-900"
                  >
                    <option value={0}>Correct: A</option>
                    <option value={1}>Correct: B</option>
                    <option value={2}>Correct: C</option>
                    <option value={3}>Correct: D</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Topic Tag (e.g. Optics)"
                    value={questionForm.topic}
                    onChange={e => setQuestionForm({ ...questionForm, topic: e.target.value })}
                    className="rounded-xl border p-2 text-xs bg-white dark:bg-slate-900"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Answer Explanation description"
                  value={questionForm.explanation}
                  onChange={e => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                  className="w-full rounded-xl border p-2 text-xs bg-white dark:bg-slate-900"
                />
                <div className="pt-1">
                  <ImageUpload
                    value={questionForm.imageUrl}
                    onChange={(url) => setQuestionForm(prev => ({ ...prev, imageUrl: url }))}
                    label="Question Image / Diagram (File Upload Only)"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingQuestion(false);
                      setEditingQuestionId(null);
                      setQuestionForm({ question: "", optionA: "", optionB: "", optionC: "", optionD: "", correctAnswer: 0, explanation: "", topic: "", imageUrl: "" });
                    }}
                    className="px-3 py-1 text-xs border rounded-lg"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-3 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold">
                    {editingQuestionId ? "Update Question" : "Save Question"}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {(selectedMockTest.questions || []).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 italic">No questions in this test set yet. Add via form or import Excel.</p>
              ) : (
                (selectedMockTest.questions || []).map((q: any, idx: number) => (
                  <div key={q.id || idx} className="p-4 border rounded-2xl space-y-2 bg-white dark:bg-slate-800 relative group">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold text-teal-600">
                        Question {idx + 1} {q.topic ? `• ${q.topic}` : ""}
                      </span>
                      <div className="flex items-center gap-1">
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
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                          title="Edit Question"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteQuestion(q.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Delete Question"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{q.question}</p>
                    {(q.image_url || q.imageUrl) && (
                      <div className="my-2 p-1 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 inline-block">
                        <img src={q.image_url || q.imageUrl} alt="Question Figure" className="max-h-36 rounded object-contain" />
                      </div>
                    )}
                    <div className="grid gap-1 md:grid-cols-2 text-[10px] text-slate-500">
                      {q.options?.map((opt: string, optIdx: number) => (
                        <span
                          key={optIdx}
                          className={
                            optIdx === q.correctAnswer || optIdx === q.correct_answer
                              ? "text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded"
                              : "px-1.5 py-0.5"
                          }
                        >
                          {String.fromCharCode(65 + optIdx)}. {opt}
                        </span>
                      ))}
                    </div>
                    {q.explanation && (
                      <p className="text-[10px] text-slate-400 italic pt-1 border-t">Exp: {q.explanation}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-10">Select a mock test on the left list to load question cards.</p>
        )}
      </div>
    </div>
  );
}
