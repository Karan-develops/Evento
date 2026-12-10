"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type RegistrationField = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options: string[];
};

type TicketCategory = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  remaining: number;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-white/10 bg-[#111116] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500";

export default function RegistrationForm({
  slug,
  fields,
  categories,
}: {
  slug: string;
  fields: RegistrationField[];
  categories: TicketCategory[];
}) {
  const router = useRouter();

  const [ticketCategoryId, setTicketCategoryId] = useState("");
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [submitting, setSubmitting] = useState(false);

  const availableCategories = categories.filter(
    (category) => category.remaining > 0,
  );

  function updateAnswer(key: string, value: string | string[]) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  function renderField(field: RegistrationField) {
    const value = answers[field.key] ?? "";

    switch (field.type) {
      case "LONG_TEXT":
        return (
          <textarea
            rows={4}
            value={value as string}
            onChange={(e) => updateAnswer(field.key, e.target.value)}
            required={field.required}
            maxLength={5000}
            className={inputClass}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        );

      case "DROPDOWN":
        return (
          <select
            value={value as string}
            onChange={(e) => updateAnswer(field.key, e.target.value)}
            required={field.required}
            className={inputClass}
          >
            <option value="">Select an option</option>
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case "RADIO":
        return (
          <div className="mt-3 space-y-3">
            {field.options.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-3 text-sm text-gray-300"
              >
                <input
                  type="radio"
                  name={field.key}
                  value={option}
                  checked={value === option}
                  onChange={() => updateAnswer(field.key, option)}
                  required={field.required}
                  className="h-4 w-4 accent-violet-500"
                />
                {option}
              </label>
            ))}
          </div>
        );

      case "CHECKBOX": {
        const selected = Array.isArray(value) ? value : [];

        return (
          <div className="mt-3 space-y-3">
            {field.options.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-3 text-sm text-gray-300"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(option)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...selected, option]
                      : selected.filter((item) => item !== option);

                    updateAnswer(field.key, next);
                  }}
                  className="h-4 w-4 accent-violet-500"
                />
                {option}
              </label>
            ))}
          </div>
        );
      }

      default: {
        const inputType =
          field.type === "EMAIL"
            ? "email"
            : field.type === "PHONE"
              ? "tel"
              : field.type === "NUMBER"
                ? "number"
                : field.type === "DATE"
                  ? "date"
                  : "text";

        return (
          <input
            type={inputType}
            value={value as string}
            onChange={(e) => updateAnswer(field.key, e.target.value)}
            required={field.required}
            maxLength={
              field.type === "SHORT_TEXT" || field.type === "PHONE"
                ? 200
                : undefined
            }
            className={inputClass}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        );
      }
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!ticketCategoryId) {
      toast.error("Please select a ticket category.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/public/events/${slug}/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketCategoryId, answers }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      toast.success("Registration successful!");
      router.push(data.redirectUrl);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (availableCategories.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-6 text-center">
        <h2 className="font-semibold">No tickets available</h2>
        <p className="mt-2 text-sm text-gray-400">
          All ticket categories are currently sold out.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-7 rounded-2xl border border-white/10 bg-[#111116] p-5 sm:p-8"
    >
      <div>
        <h2 className="text-lg font-semibold">Choose your ticket</h2>

        <div className="mt-4 space-y-3">
          {availableCategories.map((category) => (
            <label
              key={category.id}
              className={`block cursor-pointer rounded-xl border p-4 transition ${
                ticketCategoryId === category.id
                  ? "border-violet-500 bg-violet-500/10"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="ticketCategory"
                  value={category.id}
                  checked={ticketCategoryId === category.id}
                  onChange={() => setTicketCategoryId(category.id)}
                  className="mt-1 h-4 w-4 accent-violet-500"
                />

                <div className="flex-1">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-medium">{category.name}</span>
                    <span className="text-xs text-emerald-400">
                      {category.remaining} remaining
                    </span>
                  </div>

                  {category.description && (
                    <p className="mt-1 text-sm text-gray-400">
                      {category.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-gray-500">Free ticket</p>
                </div>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10 pt-6">
        <h2 className="text-lg font-semibold">Your details</h2>

        <div className="mt-5 space-y-5">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-gray-300">
                {field.label}
                {field.required && <span className="ml-1 text-red-400">*</span>}
              </label>

              {renderField(field)}
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting || !ticketCategoryId}
        className="w-full rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Submitting registration..." : "Complete registration"}
      </button>

      <p className="text-center text-xs text-gray-500">
        By registering, you confirm that the information provided is accurate.
      </p>
    </form>
  );
}
