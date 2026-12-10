"use client";

import { useCallback, useEffect, useState } from "react";

type Registration = {
  id: string;
  registrationCode: string;
  fullName: string;
  email: string;
  phone: string;
  answers: Record<string, unknown>;
  status: "CONFIRMED" | "CANCELLED";
  createdAt: string;
  ticketCategory: {
    id: string;
    name: string;
  };
};

type Category = {
  id: string;
  name: string;
  quantity: number;
  registered: number;
  remaining: number;
};

type Stats = {
  totalRegistrations: number;
  confirmedRegistrations: number;
  cancelledRegistrations: number;
  maxRegistrations: number | null;
  remainingEventSeats: number | null;
};

type ApiResponse = {
  registrations: Registration[];
  categories: Category[];
  stats: Stats;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatAnswer(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
type PageProps = {
  params: Promise<{ eventId: string }>;
};

export default function ParticipantsPage({ params }: PageProps) {
  const [eventId, setEventId] = useState("");

  useEffect(() => {
    let active = true;

    params.then(({ eventId }) => {
      if (active) setEventId(eventId);
    });

    return () => {
      active = false;
    };
  }, [params]);

  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [ticketCategoryId, setTicketCategoryId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [selectedRegistration, setSelectedRegistration] =
    useState<Registration | null>(null);

  const loadParticipants = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const query = new URLSearchParams({
          page: String(page),
          pageSize: "10",
        });

        if (search.trim()) query.set("search", search.trim());
        if (status) query.set("status", status);
        if (ticketCategoryId) {
          query.set("ticketCategoryId", ticketCategoryId);
        }
        if (dateFrom) query.set("dateFrom", dateFrom);
        if (dateTo) query.set("dateTo", dateTo);

        const response = await fetch(
          `/api/events/${eventId}/registrations?${query.toString()}`,
          { signal, cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load participants");
        }

        setData(result);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading participants",
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [eventId, page, search, status, ticketCategoryId, dateFrom, dateTo],
  );

  useEffect(() => {
    if (!eventId) return;

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      loadParticipants(controller.signal);
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [eventId, loadParticipants]);

  useEffect(() => {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      loadParticipants(controller.signal);
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [loadParticipants]);

  function resetFilters() {
    setSearch("");
    setStatus("");
    setTicketCategoryId("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  const stats = data?.stats;

  return (
    <main className="bg-black mx-auto w-full space-y-8 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Participants
          </h1>
          <p className="mt-1 text-zinc-400">
            Manage registrations and view participant details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const query = new URLSearchParams();

            if (search.trim()) query.set("search", search.trim());
            if (status) query.set("status", status);
            if (ticketCategoryId) {
              query.set("ticketCategoryId", ticketCategoryId);
            }
            if (dateFrom) query.set("dateFrom", dateFrom);
            if (dateTo) query.set("dateTo", dateTo);

            window.location.href = `/api/events/${eventId}/registrations/export?${query.toString()}`;
          }}
          className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          Export CSV
        </button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total registrations",
            value: stats?.totalRegistrations,
          },
          {
            label: "Confirmed",
            value: stats?.confirmedRegistrations,
          },
          {
            label: "Cancelled",
            value: stats?.cancelledRegistrations,
          },
          {
            label: "Seats remaining",
            value:
              stats?.remainingEventSeats === null
                ? "Unlimited"
                : stats?.remainingEventSeats,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
          >
            <p className="text-zinc-400">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {loading && !data ? "—" : (item.value ?? 0)}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h2 className="text-lg font-semibold text-white">
          Ticket category overview
        </h2>

        {data?.categories.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.categories.map((category) => (
              <div
                key={category.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
              >
                <p className="font-medium text-white">{category.name}</p>
                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-zinc-400">Registered</span>
                  <span className="text-white">
                    {category.registered} / {category.quantity}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{
                      width: `${
                        category.quantity > 0
                          ? Math.min(
                              100,
                              (category.registered / category.quantity) * 100,
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  {category.remaining} seats remaining
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-500">
            No ticket categories found.
          </p>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email or phone..."
            className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-blue-500"
          />

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="">All statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={ticketCategoryId}
            onChange={(e) => {
              setTicketCategoryId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="">All ticket categories</option>
            {data?.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 space-y-1.5">
            <span className="text-xs text-zinc-400">Registered from</span>
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </label>

          <label className="flex-1 space-y-1.5">
            <span className="text-xs text-zinc-400">Registered until</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800"
          >
            Clear filters
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <h2 className="font-semibold text-white">All participants</h2>
          <span className="text-sm text-zinc-400">
            {data?.pagination.total ?? 0} results
          </span>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button
              onClick={() => loadParticipants()}
              className="mt-3 text-sm text-blue-400 hover:text-blue-300"
            >
              Try again
            </button>
          </div>
        ) : loading && !data ? (
          <div className="p-10 text-center text-sm text-zinc-400">
            Loading participants...
          </div>
        ) : data?.registrations.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-212.5 text-left text-sm">
                <thead className="bg-zinc-950/70 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Participant</th>
                    <th className="px-5 py-3 font-medium">Phone</th>
                    <th className="px-5 py-3 font-medium">Ticket</th>
                    <th className="px-5 py-3 font-medium">Registered</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800">
                  {data.registrations.map((registration) => (
                    <tr
                      key={registration.id}
                      className="transition hover:bg-zinc-800/30"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {registration.fullName}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {registration.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-zinc-300">
                        {registration.phone}
                      </td>
                      <td className="px-5 py-4 text-zinc-300">
                        {registration.ticketCategory.name}
                      </td>
                      <td className="px-5 py-4 text-zinc-400">
                        {formatDate(registration.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            registration.status === "CONFIRMED"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {registration.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedRegistration(registration)}
                          className="text-sm text-blue-400 hover:text-blue-300"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-zinc-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-500">
                Page {data.pagination.page} of{" "}
                {Math.max(1, data.pagination.totalPages)}
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={page >= data.pagination.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="p-10 text-center">
            <p className="font-medium text-white">No participants found</p>
            <p className="mt-1 text-sm text-zinc-500">
              Try changing your search or filters.
            </p>
          </div>
        )}
      </section>

      {selectedRegistration && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedRegistration(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="participant-details-title"
            className="my-auto max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="participant-details-title"
                  className="text-xl font-semibold text-white"
                >
                  Participant details
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  {selectedRegistration.registrationCode}
                </p>
              </div>

              <button
                onClick={() => setSelectedRegistration(null)}
                aria-label="Close details"
                className="rounded-lg px-3 py-1 text-xl text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["Full name", selectedRegistration.fullName],
                ["Email", selectedRegistration.email],
                ["Phone", selectedRegistration.phone],
                ["Ticket category", selectedRegistration.ticketCategory.name],
                ["Status", selectedRegistration.status],
                ["Registered at", formatDate(selectedRegistration.createdAt)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 p-3"
                >
                  <p className="text-xs text-zinc-500">{label}</p>
                  <p className="mt-1 wrap-break-word text-sm text-white">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <h3 className="font-semibold text-white">Form responses</h3>

              {Object.keys(selectedRegistration.answers ?? {}).length ? (
                <div className="mt-3 space-y-2">
                  {Object.entries(selectedRegistration.answers).map(
                    ([key, value]) => (
                      <div
                        key={key}
                        className="rounded-lg border border-zinc-800 bg-zinc-900 p-3"
                      >
                        <p className="text-xs text-zinc-500">
                          {key.replaceAll("_", " ")}
                        </p>
                        <p className="mt-1 wrap-break-word text-sm text-white">
                          {formatAnswer(value)}
                        </p>
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-zinc-500">
                  No additional form responses.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
