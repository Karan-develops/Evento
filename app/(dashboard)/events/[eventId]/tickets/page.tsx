"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

type Category = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  registered: number;
  remaining: number;
};

type CategoryForm = {
  name: string;
  description: string;
  quantity: string;
};

const emptyForm: CategoryForm = {
  name: "",
  description: "",
  quantity: "50",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#111116] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500";

export default function TicketCategoriesPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const baseUrl = `/api/events/${eventId}/ticket-categories`;

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch(baseUrl);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load categories.");
      }

      setCategories(data.categories);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEditing(category: Category) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description || "",
      quantity: String(category.quantity),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const quantity = Number(form.quantity);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
      toast.error("Enter a valid quantity between 1 and 100,000.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editingId ? `${baseUrl}/${editingId}` : baseUrl,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            description: form.description,
            quantity,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save category.");
      }

      toast.success(data.message);
      resetForm();
      await loadCategories();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (
      !window.confirm(
        `Delete "${category.name}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`${baseUrl}/${category.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete category.");
      }

      toast.success(data.message);

      if (editingId === category.id) resetForm();

      await loadCategories();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#09090b] text-gray-400">
        Loading ticket categories...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm text-violet-400">
              Event setup / Tickets
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Ticket Categories
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Create free ticket types and set how many participants can
              register for each.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push(`/events/${eventId}/form-builder`)}
            className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5"
          >
            Back to form builder
          </button>
        </div>

        <form
          onSubmit={saveCategory}
          className="mb-8 rounded-2xl border border-white/10 bg-[#111116] p-5 sm:p-6"
        >
          <h2 className="mb-5 text-lg font-semibold">
            {editingId ? "Edit category" : "Add a ticket category"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-gray-400">
                Category name *
              </label>
              <input
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    name: e.target.value,
                  }))
                }
                placeholder="e.g. General Admission"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-400">
                Available quantity *
              </label>
              <input
                required
                type="number"
                min={1}
                max={100000}
                step={1}
                value={form.quantity}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    quantity: e.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-gray-400">
                Description
              </label>
              <textarea
                rows={3}
                maxLength={300}
                value={form.description}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    description: e.target.value,
                  }))
                }
                placeholder="Tell participants what this ticket includes..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 hover:bg-white/5"
              >
                Cancel edit
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update category"
                  : "Add category"}
            </button>
          </div>
        </form>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your categories</h2>
          <span className="text-sm text-gray-500">
            {categories.length} categories
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
            <h3 className="font-semibold">No ticket categories yet</h3>
            <p className="mt-2 text-sm text-gray-500">
              Add a category above, such as General Admission or Student Pass.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {categories.map((category) => {
              const percentage =
                category.quantity > 0
                  ? Math.min(
                      100,
                      (category.registered / category.quantity) * 100,
                    )
                  : 0;

              return (
                <div
                  key={category.id}
                  className="rounded-2xl border border-white/10 bg-[#111116] p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{category.name}</h3>
                      {category.description && (
                        <p className="mt-1 text-sm text-gray-400">
                          {category.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(category)}
                        className="rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/5"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(category)}
                        className="rounded-lg border border-red-500/20 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                    <p>
                      <span className="text-gray-500">Capacity: </span>
                      {category.quantity}
                    </p>
                    <p>
                      <span className="text-gray-500">Registered: </span>
                      {category.registered}
                    </p>
                    <p>
                      <span className="text-gray-500">Remaining: </span>
                      <span className="font-semibold text-emerald-400">
                        {category.remaining}
                      </span>
                    </p>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <p className="mt-2 text-right text-xs text-gray-500">
                    {Math.round(percentage)}% capacity used
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-6 text-xs leading-6 text-gray-500">
          Ticket categories are free. A category cannot be deleted once it has
          registrations, and its quantity cannot be reduced below the number
          already registered.
        </p>
      </div>
    </main>
  );
}
