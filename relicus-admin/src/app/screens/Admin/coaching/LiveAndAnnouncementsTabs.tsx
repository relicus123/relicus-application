import React from "react";
import { Edit2, Megaphone, Trash2, Video } from "lucide-react";
import type { AnnouncementFormState, LiveFormState } from "./types";

interface LiveClassesTabProps {
  selectedExamId: string;
  liveClasses: any[];
  liveForm: LiveFormState;
  setLiveForm: React.Dispatch<React.SetStateAction<LiveFormState>>;
  editingLiveId: string | null;
  setEditingLiveId: React.Dispatch<React.SetStateAction<string | null>>;
  onScheduleLive: (e: React.FormEvent) => void;
  onDeleteLive: (liveId: string, topic: string) => void;
}

export function LiveClassesTab({
  selectedExamId,
  liveClasses,
  liveForm,
  setLiveForm,
  editingLiveId,
  setEditingLiveId,
  onScheduleLive,
  onDeleteLive,
}: LiveClassesTabProps) {
  const examClasses = liveClasses.filter((l: any) => l.exam_id === selectedExamId);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={onScheduleLive} className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="font-extrabold text-sm flex items-center gap-1.5">
            <Video className="h-4 w-4 text-red-500" />
            {editingLiveId ? "Edit Live Session Schedule" : "Schedule Live Session"}
          </h4>
          {editingLiveId && (
            <button
              type="button"
              onClick={() => {
                setEditingLiveId(null);
                setLiveForm({ topic: "", scheduledTime: "", duration: 60, url: "", status: "scheduled" });
              }}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          )}
        </div>
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Topic Title</label>
          <input
            type="text"
            required
            placeholder="e.g. Calculus Limits Mastery class"
            value={liveForm.topic}
            onChange={e => setLiveForm({ ...liveForm, topic: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          />
        </div>
        <div className="grid gap-3 grid-cols-2">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400">Schedule Date-Time</label>
            <input
              type="datetime-local"
              required
              value={liveForm.scheduledTime}
              onChange={e => setLiveForm({ ...liveForm, scheduledTime: e.target.value })}
              className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400">Duration (mins)</label>
            <input
              type="number"
              required
              value={liveForm.duration}
              onChange={e => setLiveForm({ ...liveForm, duration: Number(e.target.value) })}
              className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Broadcast URL</label>
          <input
            type="text"
            placeholder="YouTube Live or Video Stream URL"
            value={liveForm.url}
            onChange={e => setLiveForm({ ...liveForm, url: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Status</label>
          <select
            value={liveForm.status}
            onChange={e => setLiveForm({ ...liveForm, status: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          >
            <option value="scheduled">Scheduled</option>
            <option value="ongoing">Live Now</option>
            <option value="recorded">Recorded playback</option>
          </select>
        </div>
        <button type="submit" className="w-full py-2 bg-red-500 text-white rounded-xl text-xs font-bold hover:bg-red-600 transition-colors">
          {editingLiveId ? "Update Live Stream Schedule" : "Publish Live Stream Schedule"}
        </button>
      </form>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <h4 className="font-extrabold text-sm">Active Scheduled Classes</h4>
        <div className="space-y-2">
          {examClasses.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center italic">No live classes scheduled for this exam yet.</p>
          ) : (
            examClasses.map((l: any) => (
              <div key={l.id} className="p-3 border rounded-xl flex items-center justify-between text-xs bg-slate-50/30 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                <div>
                  <span className="font-bold block">{l.topic}</span>
                  <span className="text-slate-400 font-mono text-[10px]">
                    {new Date(l.scheduled_time || l.scheduledTime).toLocaleString()} ({l.duration} mins)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      l.status === "ongoing" ? "bg-red-100 text-red-700 animate-pulse" : "bg-blue-150 text-blue-700"
                    }`}
                  >
                    {l.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLiveForm({
                        topic: l.topic,
                        scheduledTime: l.scheduled_time ? new Date(l.scheduled_time).toISOString().slice(0, 16) : "",
                        duration: l.duration || 60,
                        url: l.url || "",
                        status: l.status || "scheduled",
                      });
                      setEditingLiveId(l.id);
                    }}
                    className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                    title="Edit Live Class"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLive(l.id, l.topic)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    title="Delete Live Class"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface AnnouncementsTabProps {
  selectedExamId: string;
  announcements: any[];
  announcementForm: AnnouncementFormState;
  setAnnouncementForm: React.Dispatch<React.SetStateAction<AnnouncementFormState>>;
  editingAnnouncementId: string | null;
  setEditingAnnouncementId: React.Dispatch<React.SetStateAction<string | null>>;
  onPublishAnnouncement: (e: React.FormEvent) => void;
  onDeleteAnnouncement: (annId: string, title: string) => void;
}

export function AnnouncementsTab({
  selectedExamId,
  announcements,
  announcementForm,
  setAnnouncementForm,
  editingAnnouncementId,
  setEditingAnnouncementId,
  onPublishAnnouncement,
  onDeleteAnnouncement,
}: AnnouncementsTabProps) {
  const examAnnouncements = announcements.filter((a: any) => a.exam_id === selectedExamId);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={onPublishAnnouncement} className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="font-extrabold text-sm flex items-center gap-1.5">
            <Megaphone className="h-4 w-4 text-indigo-500" />
            {editingAnnouncementId ? "Edit Announcement" : "Post New Announcement"}
          </h4>
          {editingAnnouncementId && (
            <button
              type="button"
              onClick={() => {
                setEditingAnnouncementId(null);
                setAnnouncementForm({ title: "", content: "" });
              }}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          )}
        </div>
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Announcement Title</label>
          <input
            type="text"
            required
            placeholder="e.g. Physics Practice Mock Sheet Live"
            value={announcementForm.title}
            onChange={e => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400">Announcement Details</label>
          <textarea
            required
            placeholder="Detailed announcement content..."
            rows={5}
            value={announcementForm.content}
            onChange={e => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
            className="w-full rounded-xl border p-2.5 text-xs bg-white dark:bg-slate-800"
          />
        </div>
        <button type="submit" className="w-full py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-colors">
          {editingAnnouncementId ? "Update Announcement" : "Publish Announcement"}
        </button>
      </form>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <h4 className="font-extrabold text-sm">Published Announcements</h4>
        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
          {examAnnouncements.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center italic">No announcements published for this exam yet.</p>
          ) : (
            examAnnouncements.map((a: any) => (
              <div key={a.id} className="p-4 border rounded-2xl bg-slate-50/20 dark:bg-slate-800/20 space-y-1 relative group">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-400 font-mono">{new Date(a.created_at || a.createdAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAnnouncementForm({ title: a.title, content: a.content });
                        setEditingAnnouncementId(a.id);
                      }}
                      className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                      title="Edit Announcement"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(a.id, a.title)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                      title="Delete Announcement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <span className="font-bold block text-xs">{a.title}</span>
                <p className="text-[11px] text-slate-500 leading-relaxed">{a.content}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
