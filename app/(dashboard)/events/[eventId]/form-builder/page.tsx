"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

const fieldTypes = [
  { value: "SHORT_TEXT", label: "Short text" },
  { value: "LONG_TEXT", label: "Long text" },
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone" },
  { value: "NUMBER", label: "Number" },
  { value: "DROPDOWN", label: "Dropdown" },
  { value: "RADIO", label: "Radio buttons" },
  { value: "CHECKBOX", label: "Checkboxes" },
  { value: "DATE", label: "Date" },
] as const;

type FieldType = (typeof fieldTypes)[number]["value"];

type FormField = {
  id?: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
};

const optionTypes: FieldType[] = ["DROPDOWN", "RADIO", "CHECKBOX"];

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#111116] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500";

export default function RegistrationFormBuilder() {
  const { eventId } = useParams<{ eventId: string }>();
  const router = useRouter();

  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadFields() {
      try {
        const response = await fetch(
          `/api/events/${eventId}/registration-fields`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load form fields.");
        }

        setFields(
          data.fields.map((field: FormField) => ({
            ...field,
            options: Array.isArray(field.options) ? field.options : [],
          }))
        );
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadFields();
  }, [eventId]);

  function updateField(index: number, updates: Partial<FormField>) {
    setFields((current) =>
      current.map((field, i) =>
        i === index ? { ...field, ...updates } : field
      )
    );
  }

  function addField() {
    if (fields.length >= 40) {
      toast.error("You can add a maximum of 40 fields.");
      return;
    }

    setFields((current) => [
      ...current,
      {
        label: "",
        type: "SHORT_TEXT",
        required: false,
        options: [],
      },
    ]);
  }

  function removeField(index: number) {
    setFields((current) => current.filter((_, i) => i !== index));
  }

  function moveField(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= fields.length) return;

    setFields((current) => {
      const updated = [...current];
      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];
      return updated;
    });
  }

  async function saveFields() {
    if (fields.length === 0) {
      toast.error("Add at least one registration field.");
      return;
    }

    if (fields.some((field) => !field.label.trim())) {
      toast.error("Every field must have a label.");
      return;
    }

    const labels = fields.map((field) => field.label.trim().toLowerCase());

    if (new Set(labels).size !== labels.length) {
      toast.error("Field labels must be unique.");
      return;
    }

    for (const field of fields) {
      if (
        optionTypes.includes(field.type) &&
        field.options.filter((option) => option.trim()).length < 2
      ) {
        toast.error(`Add at least two options for "${field.label}".`);
        return;
      }
    }

    setSaving(true);

    try {
      const response = await fetch(
        `/api/events/${eventId}/registration-fields`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fields: fields.map((field) => ({
              label: field.label.trim(),
              type: field.type,
              required: field.required,
              options: optionTypes.includes(field.type)
                ? field.options.map((option) => option.trim()).filter(Boolean)
                : undefined,
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save registration form.");
      }

      setFields(
        data.fields.map((field: FormField) => ({
          ...field,
          options: Array.isArray(field.options) ? field.options : [],
        }))
      );

      toast.success("Registration form saved!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center bg-black justify-center text-gray-400">
        Loading registration form...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm text-violet-400">
              Event setup / Registration form
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Registration Form Builder
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Choose what information you want to collect from participants.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push(`/events/${eventId}/builder`)}
            className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5"
          >
            Back to page builder
          </button>
        </div>

        <div className="space-y-4">
          {fields.map((field, index) => {
            const hasOptions = optionTypes.includes(field.type);

            return (
              <div
                key={field.id || `new-${index}`}
                className="rounded-2xl border border-white/10 bg-[#111116] p-5"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-300">
                    Field {index + 1}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moveField(index, -1)}
                      disabled={index === 0}
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-30"
                      aria-label="Move field up"
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      onClick={() => moveField(index, 1)}
                      disabled={index === fields.length - 1}
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-30"
                      aria-label="Move field down"
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      onClick={() => removeField(index)}
                      className="rounded-lg border border-red-500/20 px-3 py-1.5 text-sm text-red-400 transition hover:bg-red-500/10"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-gray-400">
                      Field label
                    </label>
                    <input
                      value={field.label}
                      onChange={(e) =>
                        updateField(index, { label: e.target.value })
                      }
                      placeholder="e.g. College / University"
                      maxLength={80}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-400">
                      Field type
                    </label>
                    <select
                      value={field.type}
                      onChange={(e) =>
                        updateField(index, {
                          type: e.target.value as FieldType,
                          options: optionTypes.includes(
                            e.target.value as FieldType
                          )
                            ? field.options.length
                              ? field.options
                              : ["Option 1", "Option 2"]
                            : [],
                        })
                      }
                      className={inputClass}
                    >
                      {fieldTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {hasOptions && (
                  <div className="mt-4">
                    <label className="mb-2 block text-sm text-gray-400">
                      Options (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={field.options.join("\n")}
                      onChange={(e) =>
                        updateField(index, {
                          options: e.target.value.split("\n"),
                        })
                      }
                      placeholder={"First option\nSecond option\nThird option"}
                      className={inputClass}
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      Add at least two options. Participants will choose from
                      these options.
                    </p>
                  </div>
                )}

                <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) =>
                      updateField(index, { required: e.target.checked })
                    }
                    className="h-4 w-4 accent-violet-500"
                  />
                  Required field
                </label>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={addField}
            disabled={fields.length >= 40}
            className="rounded-xl border border-dashed border-violet-500/40 px-5 py-3 text-sm font-medium text-violet-300 transition hover:bg-violet-500/10 disabled:opacity-40"
          >
            + Add field
          </button>

          <button
            type="button"
            onClick={saveFields}
            disabled={saving}
            className="rounded-xl bg-violet-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"
          >
            {saving ? "Saving..." : "Save registration form"}
          </button>
        </div>

        <p className="mt-5 text-xs leading-6 text-gray-500">
          You can add up to 40 fields. Field labels must be unique. Required
          fields will need to be completed by participants before registration.
        </p>
      </div>
    </div>
  );
}