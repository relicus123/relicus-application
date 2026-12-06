import React from "react";
import {
  Check,
  Clock,
  GraduationCap,
  HelpCircle,
  Lock,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Star,
  User,
} from "lucide-react";

interface FeedbacksTabProps {
  examFeedbacks: any[];
  avgRating: string;
}

export function FeedbacksTab({ examFeedbacks, avgRating }: FeedbacksTabProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-6">
      <div className="flex justify-between items-center border-b pb-3">
        <h4 className="font-bold text-base">User Reviews & Satisfaction Rating</h4>
        <div className="flex items-center gap-1 bg-yellow-50 px-3 py-1 rounded-xl text-yellow-600 text-sm font-bold dark:bg-yellow-950/20 dark:text-yellow-400">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span>Average: {avgRating}</span>
        </div>
      </div>

      {examFeedbacks.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-10">No reviews submitted by users for this exam yet.</p>
      ) : (
        <div className="space-y-4 max-h-[400px] overflow-y-auto">
          {examFeedbacks.map((f: any) => (
            <div key={f.id} className="p-4 border rounded-2xl bg-slate-50/20 dark:bg-slate-850/10 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300">{f.user_name || f.user_email || "Student"}</span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-3 w-3 ${i < f.rating ? "text-yellow-400 fill-yellow-400" : "text-slate-200"}`} />
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-500 italic">"{f.comment || f.review_text || "No review text provided."}"</p>
              <span className="block text-[9px] text-slate-400 font-mono text-right">{new Date(f.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface DoubtsTabProps {
  selectedExam: any;
  coachingDoubts: any[];
  loadingDoubts: boolean;
  doubtReplyText: Record<string, string>;
  setDoubtReplyText: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onRefreshDoubts: () => void;
  onReplyDoubt: (doubtId: string) => void;
}

export function DoubtsTab({
  selectedExam,
  coachingDoubts,
  loadingDoubts,
  doubtReplyText,
  setDoubtReplyText,
  onRefreshDoubts,
  onReplyDoubt,
}: DoubtsTabProps) {
  const filteredDoubts = coachingDoubts.filter(
    d => !d.exam_type || !selectedExam?.id || d.exam_type.toLowerCase() === selectedExam.id.toLowerCase()
  );

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-6">
      <div className="flex justify-between items-center border-b pb-3">
        <div>
          <h4 className="font-bold text-base flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-teal-600" /> Coaching Doubt Desk
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Review questions posted by students for {selectedExam?.fullName || selectedExam?.id} and respond with mentor guidance.
          </p>
        </div>
        <button
          onClick={onRefreshDoubts}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold rounded-xl text-slate-600 dark:text-slate-300 transition"
        >
          Refresh
        </button>
      </div>

      {loadingDoubts ? (
        <p className="text-xs text-slate-400 text-center py-10">Loading student doubts...</p>
      ) : filteredDoubts.length === 0 ? (
        <div className="text-center py-12 space-y-2">
          <Check className="h-10 w-10 text-emerald-500 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">All clear!</p>
          <p className="text-xs text-slate-400">No student doubts pending for {selectedExam?.fullName || selectedExam?.id}.</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
          {filteredDoubts.map((doubt: any) => (
            <div key={doubt.id} className="p-5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/40 dark:bg-slate-850/20 space-y-3">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        doubt.status?.toLowerCase() === "resolved"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
                      }`}
                    >
                      {doubt.status?.toUpperCase() || "OPEN"}
                    </span>
                    <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                      {doubt.title || "Coaching Doubt"}
                    </span>
                  </div>

                  {/* Doubt Raiser Profile */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 font-semibold pt-1">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span>Doubt Raiser:</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{doubt.user_name || doubt.user_email || "Student"}</span>
                    {doubt.user_email && doubt.user_email !== doubt.user_name && (
                      <span className="text-slate-400 text-[11px]">({doubt.user_email})</span>
                    )}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {new Date(doubt.created_at).toLocaleString()}
                </span>
              </div>

              {/* Question / Description */}
              <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 font-medium whitespace-pre-wrap">
                {doubt.description || doubt.question}
              </div>

              {/* Existing Faculty Responses */}
              {((Array.isArray(doubt.responses) && doubt.responses.length > 0) || doubt.response) && (
                <div className="pl-4 border-l-2 border-teal-400 space-y-2 pt-1">
                  <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider">Faculty Replies</span>
                  {Array.isArray(doubt.responses) &&
                    doubt.responses.map((resp: any, idx: number) => (
                      <div key={idx} className="bg-teal-50/50 dark:bg-teal-950/20 p-2.5 rounded-xl border border-teal-100 dark:border-teal-900/40">
                        <p className="text-[10px] font-bold text-teal-800 dark:text-teal-300">{resp.author || "Faculty Mentor"}:</p>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{resp.message || resp.response || String(resp)}</p>
                      </div>
                    ))}
                  {!Array.isArray(doubt.responses) && doubt.response && (
                    <div className="bg-teal-50/50 dark:bg-teal-950/20 p-2.5 rounded-xl border border-teal-100 dark:border-teal-900/40">
                      <p className="text-[10px] font-bold text-teal-800 dark:text-teal-300">Faculty Mentor:</p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{doubt.response}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Reply Input */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <input
                  type="text"
                  placeholder="Type answer/guidance for the student..."
                  value={doubtReplyText[doubt.id] || ""}
                  onChange={(e) => setDoubtReplyText({ ...doubtReplyText, [doubt.id]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onReplyDoubt(doubt.id);
                  }}
                  className="flex-1 rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                />
                <button
                  onClick={() => onReplyDoubt(doubt.id)}
                  className="flex items-center gap-1 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
                >
                  <Send className="h-3.5 w-3.5" /> Reply & Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface EnrollmentsTabProps {
  selectedExam: any;
  enrollments: any[];
  loadingEnrollments: boolean;
  onRefreshEnrollments: (examId: string) => void;
  onOpenDirectEnroll: () => void;
  onOpenCategoryModal: (userId: string, name?: string, email?: string) => void;
  onApproveEnrollment: (enrollmentId: string, studentUserId: string, studentName?: string) => void;
  onRejectEnrollment: (enrollmentId: string) => void;
}

export function EnrollmentsTab({
  selectedExam,
  enrollments,
  loadingEnrollments,
  onRefreshEnrollments,
  onOpenDirectEnroll,
  onOpenCategoryModal,
  onApproveEnrollment,
  onRejectEnrollment,
}: EnrollmentsTabProps) {
  const pending = enrollments.filter(e => e.status === "pending");
  const active = enrollments.filter(e => e.status === "active");
  const rejected = enrollments.filter(e => e.status === "rejected");

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h4 className="text-base font-extrabold flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-600" />
            Student Course Access & Approvals
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage course enrollment permissions for <span className="font-bold text-teal-600">{selectedExam.fullName || selectedExam.id}</span>. Students cannot access video lessons, materials, or tests until approved.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRefreshEnrollments(selectedExam.id)}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingEnrollments ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={onOpenDirectEnroll}
            className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" /> Directly Enroll Student
          </button>
        </div>
      </div>

      {/* Stats overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
          <span className="text-[10px] uppercase font-bold text-amber-900">Pending Approvals</span>
          <p className="text-2xl font-black text-amber-950 mt-1">{pending.length}</p>
          <span className="text-[10px] text-amber-800">Awaiting mentor/admin approval</span>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
          <span className="text-[10px] uppercase font-bold text-emerald-900">Enrolled Students</span>
          <p className="text-2xl font-black text-emerald-950 mt-1">{active.length}</p>
          <span className="text-[10px] text-emerald-800">Full course access granted</span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] uppercase font-bold text-slate-500">Rejected Requests</span>
          <p className="text-2xl font-black text-slate-800 mt-1">{rejected.length}</p>
          <span className="text-[10px] text-slate-400">Declined access</span>
        </div>
      </div>

      {/* Pending Requests Section */}
      <div className="space-y-3">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-amber-500" /> Pending Access Requests ({pending.length})
        </h5>

        {loadingEnrollments ? (
          <p className="text-xs text-slate-400 py-4">Checking enrollment requests...</p>
        ) : pending.length === 0 ? (
          <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-center">
            <p className="text-xs text-slate-400">No pending access requests. All student applications have been reviewed.</p>
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {pending.map(req => (
              <div key={req.id} className="p-3.5 bg-amber-50/20 hover:bg-amber-50/40 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
                      {req.student_name || "Student"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800">
                      Pending Approval
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{req.student_email || "No email provided"}</p>
                  <p className="text-[10px] text-slate-400">
                    Requested on: {new Date(req.requested_at || req.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCategoryModal(req.user_id, req.student_name, req.student_email)}
                    className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500 hover:text-white text-amber-700 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    title="Manage Entrance Coaching Categories for this student"
                  >
                    <GraduationCap className="h-3.5 w-3.5" /> Categories
                  </button>
                  <button
                    type="button"
                    onClick={() => onApproveEnrollment(req.id, req.user_id, req.student_name)}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" /> Approve Access
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectEnrollment(req.id)}
                    className="px-3 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Enrolled Students */}
      <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Shield className="h-4 w-4 text-emerald-600" /> Active Enrolled Students ({active.length})
        </h5>

        {active.length === 0 ? (
          <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-center">
            <p className="text-xs text-slate-400">No active students enrolled yet.</p>
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
            {active.map(st => (
              <div key={st.id} className="p-3 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
                      {st.student_name || "Enrolled Student"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800">
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{st.student_email || "No email"}</p>
                  {st.approved_at && (
                    <p className="text-[10px] text-slate-400">
                      Approved on: {new Date(st.approved_at).toLocaleDateString()}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCategoryModal(st.user_id, st.student_name, st.student_email)}
                    className="px-2.5 py-1 text-[11px] bg-amber-500/10 text-amber-700 hover:bg-amber-500 hover:text-white rounded-lg font-bold flex items-center gap-1 transition cursor-pointer"
                    title="Manage Entrance Coaching Categories for this student"
                  >
                    <GraduationCap className="h-3 w-3" /> Categories
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectEnrollment(st.id)}
                    className="px-2.5 py-1 text-[11px] text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg font-medium cursor-pointer"
                    title="Revoke student course access"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
