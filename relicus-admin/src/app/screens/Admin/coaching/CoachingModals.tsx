import React from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Send,
  Upload,
  X,
} from "lucide-react";
import type { EmailBlastData } from "./types";

interface BulkExcelModalProps {
  open: boolean;
  onClose: () => void;
  bulkTarget: "mock" | "practice" | "chapter-test";
  targetName: string;
  bulkFileName: string;
  parsedQuestions: any[];
  isImporting: boolean;
  onDownloadTemplate: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onConfirmImport: () => void;
}

export function BulkExcelModal({
  open,
  onClose,
  bulkTarget,
  targetName,
  bulkFileName,
  parsedQuestions,
  isImporting,
  onDownloadTemplate,
  onFileUpload,
  onConfirmImport,
}: BulkExcelModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center border-b pb-3 shrink-0">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
              Bulk Import Questions via Excel / CSV
            </h3>
            <p className="text-xs text-slate-400">
              Target ({bulkTarget === "mock" ? "Mock Test" : bulkTarget === "chapter-test" ? "Chapter Test" : "Chapter Practice"}): <span className="font-bold text-teal-600">{targetName}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Template Download / Instructions */}
        <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-slate-800/40 border border-indigo-100 dark:border-slate-700/50 flex items-center justify-between shrink-0">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300">Need the standard spreadsheet format?</p>
            <p className="text-[11px] text-slate-500">Includes columns: Question, Option A, Option B, Option C, Option D, Correct Answer, Explanation, Topic.</p>
          </div>
          <button
            onClick={onDownloadTemplate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-600 rounded-xl text-xs font-bold text-indigo-600 hover:bg-indigo-50"
          >
            <Download className="h-4 w-4" /> Download Template
          </button>
        </div>

        {/* File Picker */}
        <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center space-y-2 bg-slate-50/30 dark:bg-slate-850/30 shrink-0">
          <Upload className="h-8 w-8 text-slate-400 mx-auto" />
          <div>
            <label className="cursor-pointer px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 inline-block shadow-xs">
              Choose Excel (.xlsx) or CSV File
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={onFileUpload}
                className="hidden"
              />
            </label>
          </div>
          {bulkFileName ? (
            <p className="text-xs font-bold text-teal-600 mt-1">Selected: {bulkFileName}</p>
          ) : (
            <p className="text-[11px] text-slate-400">Supports .xlsx, .xls, and .csv files</p>
          )}
        </div>

        {/* Parsed Preview Table */}
        {parsedQuestions.length > 0 && (
          <div className="flex-1 overflow-hidden flex flex-col space-y-2 min-h-[160px]">
            <div className="flex justify-between items-center shrink-0">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Parsed Questions Preview ({parsedQuestions.length} Found)
              </span>
              <span className="text-[10px] text-slate-400">Ready to save into database</span>
            </div>
            <div className="flex-1 overflow-y-auto border rounded-xl divide-y text-xs">
              {parsedQuestions.map((q, idx) => (
                <div key={q.id || idx} className="p-3 bg-white dark:bg-slate-800/50 space-y-1">
                  <div className="flex items-start justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Q{idx + 1}: {q.question}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 shrink-0 ml-2">
                      Key: {String.fromCharCode(65 + q.correctAnswer)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-500">
                    <span>A: {q.options[0]}</span>
                    <span>B: {q.options[1]}</span>
                    <span>C: {q.options[2]}</span>
                    <span>D: {q.options[3]}</span>
                  </div>
                  {q.explanation && (
                    <p className="text-[10px] text-slate-400 italic">Exp: {q.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-3 border-t shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border rounded-xl text-xs font-bold hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmImport}
            disabled={parsedQuestions.length === 0 || isImporting}
            className="px-5 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700 disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
          >
            {isImporting ? "Saving to Database..." : `Confirm & Import ${parsedQuestions.length} Questions`}
          </button>
        </div>
      </div>
    </div>
  );
}

interface DirectEnrollModalProps {
  open: boolean;
  onClose: () => void;
  selectedExam: any;
  allRegisteredUsers: any[];
  enrollments: any[];
  searchEnrollUser: string;
  setSearchEnrollUser: (val: string) => void;
  onDirectEnroll: (userId: string) => void;
}

export function DirectEnrollModal({
  open,
  onClose,
  selectedExam,
  allRegisteredUsers,
  enrollments,
  searchEnrollUser,
  setSearchEnrollUser,
  onDirectEnroll,
}: DirectEnrollModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex justify-between items-center border-b pb-3 shrink-0">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Plus className="h-5 w-5 text-teal-600" />
              Directly Enroll Student
            </h3>
            <p className="text-xs text-slate-400">
              Grant immediate active course access to a registered user for <span className="font-bold text-teal-600">{selectedExam?.fullName || selectedExam?.id}</span>.
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0">
          <input
            type="text"
            placeholder="Search registered users by name or email..."
            value={searchEnrollUser}
            onChange={e => setSearchEnrollUser(e.target.value)}
            className="w-full rounded-xl border p-2.5 text-xs bg-slate-50 dark:bg-slate-800"
          />
        </div>

        <div className="flex-1 overflow-y-auto border rounded-xl divide-y text-xs min-h-[200px]">
          {allRegisteredUsers
            .filter(u => {
              if (!searchEnrollUser.trim()) return true;
              const q = searchEnrollUser.toLowerCase();
              return (
                (u.email && u.email.toLowerCase().includes(q)) ||
                (u.full_name && u.full_name.toLowerCase().includes(q)) ||
                (u.username && u.username.toLowerCase().includes(q))
              );
            })
            .slice(0, 30)
            .map(user => {
              const already = enrollments.some(e => e.user_id === user.id && e.status === "active");
              return (
                <div key={user.id} className="p-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{user.full_name || user.username || "Student"}</p>
                    <p className="text-slate-400 text-[11px]">{user.email}</p>
                  </div>
                  {already ? (
                    <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 rounded-lg">Enrolled</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDirectEnroll(user.id)}
                      className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold"
                    >
                      Enroll Now
                    </button>
                  )}
                </div>
              );
            })}
        </div>

        <div className="flex justify-end pt-2 border-t shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border rounded-xl text-xs font-bold hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface MegaTestExceptionsModalProps {
  open: boolean;
  onClose: () => void;
  selectedTest: any | null;
  enrollments: any[];
  testExceptions: any[];
  testAttempts: any[];
  loadingExceptions: boolean;
  selectedStudent: any | null;
  setSelectedStudent: (st: any | null) => void;
  exceptionHours: number;
  setExceptionHours: (hours: number) => void;
  exceptionReason: string;
  setExceptionReason: (reason: string) => void;
  onGrantException: () => void;
}

export function MegaTestExceptionsModal({
  open,
  onClose,
  selectedTest,
  enrollments,
  testExceptions,
  testAttempts,
  loadingExceptions,
  selectedStudent,
  setSelectedStudent,
  exceptionHours,
  setExceptionHours,
  exceptionReason,
  setExceptionReason,
  onGrantException,
}: MegaTestExceptionsModalProps) {
  if (!open || !selectedTest) return null;

  const activeEnrollments = enrollments.filter(e => e.status === "active");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center border-b pb-3 shrink-0">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-amber-600" />
              Missed Test Permissions & Exceptions
            </h3>
            <p className="text-xs text-slate-400">
              Test: <span className="font-bold text-amber-600">{selectedTest.name}</span> • Explicit single-student retake/attempt grant.
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Grant Form if a student is selected */}
        {selectedStudent && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-3 shrink-0">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                Grant Permission for: {selectedStudent.student_name} ({selectedStudent.student_email})
              </span>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="text-xs text-amber-800 underline"
              >
                Cancel Selection
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Access Window Duration</label>
                <select
                  value={exceptionHours}
                  onChange={e => setExceptionHours(Number(e.target.value))}
                  className="w-full rounded-xl border p-2 text-xs bg-white dark:bg-slate-800 font-medium"
                >
                  <option value={12}>12 Hours from now</option>
                  <option value={24}>24 Hours (1 Day)</option>
                  <option value={48}>48 Hours (2 Days)</option>
                  <option value={72}>72 Hours (3 Days)</option>
                  <option value={168}>7 Days</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Reason / Note</label>
                <input
                  type="text"
                  value={exceptionReason}
                  onChange={e => setExceptionReason(e.target.value)}
                  placeholder="e.g. Medical emergency, network outage"
                  className="w-full rounded-xl border p-2 text-xs bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onGrantException}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Check className="h-4 w-4" /> Confirm & Grant Permission (Dispatches In-App Alert)
              </button>
            </div>
          </div>
        )}

        {/* Enrolled Students & Test Status */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
            Course Enrolled Students ({activeEnrollments.length})
          </span>

          {loadingExceptions ? (
            <div className="flex items-center justify-center py-10 gap-2 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
              <span className="text-xs">Loading test attempts & permissions...</span>
            </div>
          ) : activeEnrollments.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No enrolled students in this course yet.</p>
          ) : (
            <div className="border rounded-2xl divide-y text-xs">
              {activeEnrollments.map(st => {
                const att = testAttempts.find(a => a.user_id === st.user_id);
                const exc = testExceptions.find(x => x.user_id === st.user_id && new Date(x.valid_until).getTime() > Date.now());

                return (
                  <div key={st.id} className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-850/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-100">{st.student_name || "Student"}</span>
                        {att ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800">
                            Attempted • Score: {att.score}/{att.max_score || 100}
                          </span>
                        ) : exc ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 text-purple-800">
                            ⭐ Exception Active (Valid until {new Date(exc.valid_until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-100 text-rose-800">
                            Missed / Not Attempted
                          </span>
                        )}
                      </div>
                      <p className="text-slate-400 text-[11px]">{st.student_email}</p>
                    </div>

                    <div className="shrink-0">
                      {exc ? (
                        <span className="text-[11px] text-purple-600 font-bold">Permission Granted</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(st)}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs"
                        >
                          🎟️ Grant Retake / Permission
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border rounded-xl text-xs font-bold hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface EmailBlastModalProps {
  open: boolean;
  onClose: () => void;
  selectedExam: any;
  emailBlastData: EmailBlastData;
  isSendingEmail: boolean;
  emailSendStatus: "idle" | "sending" | "success" | "error";
  emailFeedbackMessage: string;
  onSendAutomatedEmail: () => void;
}

export function EmailBlastModal({
  open,
  onClose,
  selectedExam,
  emailBlastData,
  isSendingEmail,
  emailSendStatus,
  emailFeedbackMessage,
  onSendAutomatedEmail,
}: EmailBlastModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex justify-between items-center border-b pb-3 shrink-0">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Send className="h-5 w-5 text-indigo-600" />
              Gmail & Email Announcement
            </h3>
            <p className="text-xs text-slate-400">
              Notify all enrolled students about this scheduled Mega Test.
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Automated Email Sending Status Banner */}
        {emailSendStatus === "sending" && (
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center gap-2 text-xs text-blue-800 dark:text-blue-300 animate-pulse">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" />
            <span>{emailFeedbackMessage || "Sending automated email via Relicus Mailer (info@relicus.in)..."}</span>
          </div>
        )}
        {emailSendStatus === "success" && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Email Delivered Successfully!</p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">{emailFeedbackMessage}</p>
            </div>
          </div>
        )}
        {emailSendStatus === "error" && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Delivery Issue</p>
              <p className="text-[11px] text-rose-700 dark:text-rose-400">{emailFeedbackMessage}</p>
            </div>
            <button
              type="button"
              onClick={onSendAutomatedEmail}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold"
            >
              Retry
            </button>
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/40 rounded-xl space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-indigo-950 dark:text-indigo-200">
                Recipients ({emailBlastData.recipients.length} Enrolled Students):
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100 px-2 py-0.5 rounded-md">
                Relicus Edge Mailer
              </span>
            </div>
            <p className="text-[11px] text-slate-500 max-h-16 overflow-y-auto break-all">
              {emailBlastData.recipients.length > 0
                ? emailBlastData.recipients.join(", ")
                : "No student emails found in active enrollments."}
            </p>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-700 dark:text-slate-300">Subject</label>
            <div className="p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 font-mono text-[11px]">
              [Relicus] Scheduled Mega Test: {emailBlastData.testName}
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-700 dark:text-slate-300">Message Body</label>
            <div className="p-3 border rounded-xl bg-slate-50 dark:bg-slate-800 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
{`Dear Student,

Your scheduled Mega Test "${emailBlastData.testName}" for ${selectedExam?.fullName || selectedExam?.id} is coming up!

📅 Date: ${emailBlastData.date}
⏰ Time: ${emailBlastData.startTime} - ${emailBlastData.endTime}
⏱️ Duration: ${emailBlastData.duration}
🛡️ Mode: Proctored Exam (Strict anti-cheat monitoring)

IMPORTANT:
This is a Mega Test and can ONLY be attempted ONCE. Please ensure a stable internet connection and attend during the scheduled window.

Good luck with your preparation!
Relicus Entrance Coaching Team`}
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-3 border-t shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border rounded-xl text-xs font-bold hover:bg-slate-100"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const subject = `[Relicus] Scheduled Mega Test: ${emailBlastData.testName}`;
                const body = `Dear Student,\n\nYour scheduled Mega Test "${emailBlastData.testName}" for ${selectedExam?.fullName || selectedExam?.id} is coming up!\n\n📅 Date: ${emailBlastData.date}\n⏰ Time: ${emailBlastData.startTime} - ${emailBlastData.endTime}\n⏱️ Duration: ${emailBlastData.duration}\n🛡️ Mode: Proctored Exam (Strict anti-cheat monitoring)\n\nIMPORTANT:\nThis is a Mega Test and can ONLY be attempted ONCE. Please ensure a stable internet connection and attend during the scheduled window.\n\nGood luck with your preparation!\nRelicus Entrance Coaching Team`;
                const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&bcc=${encodeURIComponent(emailBlastData.recipients.join(","))}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                window.open(gmailUrl, "_blank");
              }}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-xl text-xs font-medium flex items-center gap-1.5"
              title="Open in Gmail Web in new tab"
            >
              <Send className="h-3.5 w-3.5" /> Gmail Web
            </button>

            <button
              type="button"
              onClick={onSendAutomatedEmail}
              disabled={isSendingEmail || emailBlastData.recipients.length === 0}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              {isSendingEmail ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending Email...
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5" />
                  Send Automated Email 🚀
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CategoryAccessModalProps {
  open: boolean;
  onClose: () => void;
  selectedStudent: { id: string; name: string; email: string } | null;
  categories: any[];
  exams: any[];
  catAccessMap: Record<string, boolean>;
  loadingCatAccess: boolean;
  savingCatAccess: boolean;
  onToggleCategory: (catId: string) => void;
  onToggleAll: (grantAll: boolean) => void;
  onSave: () => void;
}

export function CategoryAccessModal({
  open,
  onClose,
  selectedStudent,
  categories,
  exams,
  catAccessMap,
  loadingCatAccess,
  savingCatAccess,
  onToggleCategory,
  onToggleAll,
  onSave,
}: CategoryAccessModalProps) {
  if (!open || !selectedStudent) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Entrance Coaching Category Access
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Student: <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedStudent.name}</span> ({selectedStudent.email})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
            <p className="font-bold text-amber-900 dark:text-amber-200">Selective Category Entitlement</p>
            <p className="text-amber-800/90 dark:text-amber-300/90 mt-1 leading-relaxed">
              Toggle which categories this student can access. Non-granted categories only allow watching the <strong>1 Free Preview Demo Lecture</strong> per course.
            </p>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Categories ({categories.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleAll(true)}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                Grant All
              </button>
              <button
                type="button"
                onClick={() => onToggleAll(false)}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                Revoke All
              </button>
            </div>
          </div>

          {loadingCatAccess ? (
            <div className="py-12 text-center text-slate-400">
              <RefreshCw className="mx-auto h-6 w-6 animate-spin mb-2" />
              <p className="text-xs">Loading categories and permissions...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
              <p className="text-xs font-semibold">No coaching categories configured yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {categories.map((cat) => {
                const isGranted = Boolean(catAccessMap[cat.id]);
                const categoryExams = exams.filter((e) => e.category_id === cat.id);

                return (
                  <div
                    key={cat.id}
                    onClick={() => onToggleCategory(cat.id)}
                    className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 transition cursor-pointer select-none ${
                      isGranted
                        ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-700 dark:bg-emerald-950/20"
                        : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 shadow-2xs text-2xl dark:border-slate-700 dark:bg-slate-800">
                        {cat.icon || "📚"}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {cat.title}
                          </h4>
                          {isGranted ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                              <Check className="h-3 w-3" /> Full Access Granted
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                              🎬 1 Free Demo Only
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {cat.description || "Coaching category"}
                        </p>

                        {categoryExams.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span className="text-[10px] uppercase font-bold text-slate-400">Courses:</span>
                            {categoryExams.map((e) => (
                              <span
                                key={e.id}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                              >
                                {e.fullName || e.full_name || e.id}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCategory(cat.id);
                        }}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer focus:outline-none ${
                          isGranted ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isGranted ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 p-5 bg-slate-50 dark:bg-slate-900">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {Object.values(catAccessMap).filter(Boolean).length} of {categories.length} categories enabled
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={savingCatAccess}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={savingCatAccess}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-teal-700 transition cursor-pointer disabled:opacity-50"
            >
              {savingCatAccess ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>Save Permissions</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
