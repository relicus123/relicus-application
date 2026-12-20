import React from "react";
import type { ExamFormState } from "./types";

interface ExamFormViewProps {
  mode: "create" | "edit";
  examId?: string;
  examForm: ExamFormState;
  setExamForm: React.Dispatch<React.SetStateAction<ExamFormState>>;
  categories: any[];
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
}

export function ExamFormView({
  mode,
  examId,
  examForm,
  setExamForm,
  categories,
  onSubmit,
  onCancel,
}: ExamFormViewProps) {
  const isCreate = mode === "create";

  return (
    <form onSubmit={onSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
      {isCreate ? (
        <div className="flex justify-between items-center border-b pb-3">
          <h3 className="text-lg font-bold">Register New Exam Intake</h3>
          {onCancel && (
            <button type="button" onClick={onCancel} className="text-xs text-slate-500 font-bold">
              Cancel
            </button>
          )}
        </div>
      ) : (
        <h4 className="text-base font-extrabold">Edit Exam Overview - {examId}</h4>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {isCreate && (
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400">Exam Code ID (Uppercase)</label>
            <input
              type="text"
              required
              placeholder="e.g. CUET-PG-PSY, UGC-NET-PSY"
              value={examForm.id}
              onChange={e => setExamForm({ ...examForm, id: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        )}

        {isCreate && (
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400">Exam Category Alignment</label>
            <select
              value={examForm.categoryId}
              onChange={e => setExamForm({ ...examForm, categoryId: e.target.value })}
              className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
            >
              {categories.map((c: any) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Full Exam Name</label>
          <input
            type="text"
            required
            placeholder="e.g. Joint Entrance Examination"
            value={examForm.fullName}
            onChange={e => setExamForm({ ...examForm, fullName: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          />
        </div>

        {!isCreate && (
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400">Expected Exam Date</label>
            <input
              type="date"
              value={examForm.nextExamDate}
              onChange={e => setExamForm({ ...examForm, nextExamDate: e.target.value })}
              className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        )}

        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Tagline Description</label>
          <input
            type="text"
            placeholder="e.g. Your gateway to IITs and NITs"
            value={examForm.tagline}
            onChange={e => setExamForm({ ...examForm, tagline: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          />
        </div>

        {isCreate && (
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400">Expected Exam Date</label>
            <input
              type="date"
              value={examForm.nextExamDate}
              onChange={e => setExamForm({ ...examForm, nextExamDate: e.target.value })}
              className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        )}

        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">
            {isCreate ? "Difficulty Index (1 = Easy, 5 = Extreme)" : "Difficulty Index"}
          </label>
          <select
            value={examForm.difficultyLevel}
            onChange={e => setExamForm({ ...examForm, difficultyLevel: Number(e.target.value) })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          >
            <option value={1}>1 (Easy)</option>
            <option value={2}>2 (Medium-Easy)</option>
            <option value={3}>3 (Moderate)</option>
            <option value={4}>4 (Hard)</option>
            <option value={5}>{isCreate ? "5 (Very Hard / Competitive)" : "5 (Very Hard)"}</option>
          </select>
        </div>
      </div>

      {!isCreate && (
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Exam Category Alignment</label>
          <select
            value={examForm.categoryId}
            onChange={e => setExamForm({ ...examForm, categoryId: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          >
            {categories.map((c: any) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-[10px] uppercase font-bold text-slate-400">Overview Description</label>
        <textarea
          placeholder={isCreate ? "Provide a general summary of the exam, sections, structure..." : undefined}
          rows={isCreate ? 3 : 4}
          value={examForm.overview}
          onChange={e => setExamForm({ ...examForm, overview: e.target.value })}
          className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
        />
      </div>

      <div>
        <label className="block text-[10px] uppercase font-bold text-slate-400">Eligibility Criteria (Comma separated)</label>
        <input
          type="text"
          placeholder={isCreate ? "e.g. Class 12 (PCM) with 75%+, Max 3 consecutive attempts" : undefined}
          value={examForm.eligibility}
          onChange={e => setExamForm({ ...examForm, eligibility: e.target.value })}
          className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
        />
      </div>

      <div>
        <label className="block text-[10px] uppercase font-bold text-slate-400">
          {isCreate ? "Career Paths & Opportunities (Comma separated)" : "Career Opportunities (Comma separated)"}
        </label>
        <input
          type="text"
          placeholder={isCreate ? "e.g. Graduate Engineer, Research Scientist, Entrepreneurship" : undefined}
          value={examForm.careerOpportunities}
          onChange={e => setExamForm({ ...examForm, careerOpportunities: e.target.value })}
          className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
        />
      </div>

      <div>
        <label className="block text-[10px] uppercase font-bold text-slate-400">Syllabus Highlights (Comma separated)</label>
        <input
          type="text"
          placeholder={isCreate ? "e.g. Calculus, Mechanics, Electrodynamics, Organic Chemistry" : undefined}
          value={examForm.syllabusTopics}
          onChange={e => setExamForm({ ...examForm, syllabusTopics: e.target.value })}
          className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
        />
      </div>

      {isCreate ? (
        <button type="submit" className="w-full py-3 bg-teal-600 text-white rounded-2xl text-xs font-bold">
          Create Exam Profile
        </button>
      ) : (
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2.5 bg-teal-600 text-white rounded-2xl text-xs font-bold">
            Save Changes
          </button>
        </div>
      )}
    </form>
  );
}
