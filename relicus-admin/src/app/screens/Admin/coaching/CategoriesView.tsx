import React from "react";
import { Edit2, Trash2 } from "lucide-react";
import type { CategoryFormState } from "./types";

interface CategoriesViewProps {
  categories: any[];
  exams: any[];
  categoryForm: CategoryFormState;
  setCategoryForm: React.Dispatch<React.SetStateAction<CategoryFormState>>;
  editingCategoryId: string | null;
  setEditingCategoryId: React.Dispatch<React.SetStateAction<string | null>>;
  onSaveCategory: (e: React.FormEvent) => void;
  onDeleteCategory: (categoryId: string, categoryTitle: string) => void;
  onBack: () => void;
}

export function CategoriesView({
  categories,
  exams,
  categoryForm,
  setCategoryForm,
  editingCategoryId,
  setEditingCategoryId,
  onSaveCategory,
  onDeleteCategory,
  onBack,
}: CategoriesViewProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-6 w-full max-w-full overflow-hidden">
      <div className="flex justify-between items-center border-b pb-4 dark:border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Category Management</h3>
          <p className="text-xs text-slate-400 mt-0.5">Organize entrance coaching exams into structured student categories.</p>
        </div>
        <button
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          ← Back to Exams
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 w-full max-w-full">
        {/* Left Column: Form */}
        <div className="lg:col-span-1 p-5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/70 dark:bg-slate-850/40 w-full space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">
              {editingCategoryId ? "Edit Category" : "Add New Category"}
            </h4>
            {editingCategoryId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCategoryId(null);
                  setCategoryForm({ id: "", title: "", description: "", icon: "🎓" });
                }}
                className="text-xs font-semibold text-slate-400 hover:text-slate-600"
              >
                Cancel
              </button>
            )}
          </div>
          <form onSubmit={onSaveCategory} className="space-y-3.5">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Unique Code ID</label>
              <input
                type="text"
                required
                placeholder="e.g. undergraduate, medical"
                value={categoryForm.id}
                disabled={!!editingCategoryId}
                onChange={e => setCategoryForm({ ...categoryForm, id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs bg-white dark:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Undergrad Exams"
                value={categoryForm.title}
                onChange={e => setCategoryForm({ ...categoryForm, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Description</label>
              <textarea
                placeholder="Short category description..."
                rows={3}
                value={categoryForm.description}
                onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs bg-white dark:bg-slate-800 leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Icon Emoji</label>
              <input
                type="text"
                placeholder="e.g. 🎓"
                value={categoryForm.icon}
                onChange={e => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs bg-white dark:bg-slate-800"
              />
            </div>
            <button type="submit" className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700 transition shadow-xs">
              {editingCategoryId ? "Update Category" : "Create Category"}
            </button>
          </form>
        </div>

        {/* Right Column: Active Categories */}
        <div className="lg:col-span-2 space-y-3 w-full min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">
              Active Categories ({categories.length})
            </h4>
          </div>
          {categories.length === 0 ? (
            <div className="p-8 border border-dashed rounded-2xl text-center text-slate-400 text-xs bg-slate-50/50 dark:bg-slate-850/30">
              No categories found. Create one using the form on the left.
            </div>
          ) : (
            <div className="space-y-3 w-full min-w-0">
              {categories.map((cat: any) => {
                const linkedCount = exams.filter(
                  (ex: any) => ex.categoryId === cat.id || ex.category_id === cat.id
                ).length;

                return (
                  <div
                    key={cat.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-xs gap-3 w-full min-w-0 overflow-hidden"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <span className="text-2xl shrink-0 p-2.5 bg-slate-100 dark:bg-slate-750 rounded-2xl">
                        {cat.icon || "🎓"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                            {cat.title}
                          </span>
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md font-mono font-medium">
                            {cat.id}
                          </span>
                        </div>
                        {cat.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                            {cat.description}
                          </p>
                        )}
                        {linkedCount > 0 ? (
                          <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold block mt-1">
                            ● {linkedCount} {linkedCount === 1 ? "exam" : "exams"} linked
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-normal block mt-1">
                            ○ 0 exams linked
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryForm({
                            id: cat.id,
                            title: cat.title,
                            description: cat.description || "",
                            icon: cat.icon || "🎓",
                          });
                          setEditingCategoryId(cat.id);
                        }}
                        title={`Edit ${cat.title}`}
                        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-xl transition-colors"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id, cat.title)}
                        title={`Delete ${cat.title}`}
                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
