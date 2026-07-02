"use client";

import { useMemo, useState, type ReactNode } from "react";
import { tables } from "../data/tables";
import { formatCurrency } from "../lib/session";
import { useSessions } from "../hooks/useSessions";
import type { TableName } from "../types/home";
import type { SessionHistoryEntry } from "../types/session";

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M9 3.75h6m-8 3h10m-8 0v11.5a1.5 1.5 0 0 0 1.5 1.5h3a1.5 1.5 0 0 0 1.5-1.5V6.75m-5 4v6m4-6v6m-8-11.5h12l-.75 13.25a1.5 1.5 0 0 1-1.5 1.4H8.25a1.5 1.5 0 0 1-1.5-1.4L6 5.25Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function isSameDay(timestampA: number, timestampB: number) {
  const dateA = new Date(timestampA);
  const dateB = new Date(timestampB);

  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

function isSameMonth(timestampA: number, timestampB: number) {
  const dateA = new Date(timestampA);
  const dateB = new Date(timestampB);

  return dateA.getFullYear() === dateB.getFullYear() && dateA.getMonth() === dateB.getMonth();
}

function getRevenueTotal(entries: SessionHistoryEntry[], predicate: (entry: SessionHistoryEntry) => boolean) {
  return entries.reduce(
    (total, entry) =>
      predicate(entry) && (entry.paymentStatus ?? "Paid") === "Paid"
        ? total + (entry.payableTotal ?? entry.grandTotal)
        : total,
    0,
  );
}

function DashboardMetricCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-5 py-5 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-6 sm:py-6">
      <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-[#f8f4ea] sm:text-[2.25rem]">{value}</p>
    </div>
  );
}

function DashboardSectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.5rem] border border-white/8 bg-white/[0.05] shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm">
      <div className="border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
        <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">{title}</p>
      </div>
      <div className="px-5 py-4 sm:px-6 sm:py-5">{children}</div>
    </section>
  );
}

function DashboardEditorModal({
  open,
  title,
  confirmLabel,
  name,
  price,
  showNameField,
  showDeleteAction,
  onClose,
  onNameChange,
  onPriceChange,
  onSubmit,
  onDelete,
}: {
  open: boolean;
  title: string;
  confirmLabel: string;
  name: string;
  price: string;
  showNameField: boolean;
  showDeleteAction: boolean;
  onClose: () => void;
  onNameChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onSubmit: (values: { name: string; price: number }) => void;
  onDelete: () => void;
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 px-4 pb-4 pt-4 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="relative w-full max-w-md rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">{title}</p>

            {showDeleteAction ? (
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d4af37]/20 bg-[#d4af37]/10 text-[#d4af37] transition-all duration-200 hover:bg-[#d4af37]/15 active:scale-[0.96]"
                onClick={() => setShowDeleteConfirm(true)}
                aria-label="Delete item"
              >
                <TrashIcon />
              </button>
            ) : null}
          </div>
        </div>

        <form
          className="space-y-4 px-5 py-5 sm:px-6 sm:py-6"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit({ name: name.trim(), price: Number(price) });
          }}
        >
          {showNameField ? (
            <label className="block space-y-2">
              <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                Item name
              </span>
              <input
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
                value={name}
                onChange={(event) => onNameChange(event.target.value)}
                placeholder="Enter item name"
              />
            </label>
          ) : null}

          <label className="block space-y-2">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              {showNameField ? "Item price" : "Rate per minute"}
            </span>
            <input
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
              inputMode="decimal"
              value={price}
              onChange={(event) => onPriceChange(event.target.value)}
              placeholder={showNameField ? "Enter item price" : "Enter rate"}
            />
          </label>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
            >
              {confirmLabel}
            </button>
          </div>
        </form>

        {showDeleteConfirm ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
            <div className="w-full rounded-[1.5rem] border border-white/10 bg-[#09120f] px-5 py-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-md sm:py-5">
              <h3 className="text-lg font-semibold text-[#f5f1e8]">Delete Item?</h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                Are you sure you want to delete this item? This action cannot be undone.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d84b43] px-4 text-sm font-semibold text-white transition-all duration-200 active:scale-[0.985]"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    onDelete();
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DashboardPinModal({
  open,
  title,
  confirmLabel,
  currentPin,
  newPin,
  confirmPin,
  errorMessage,
  onClose,
  onCurrentPinChange,
  onNewPinChange,
  onConfirmPinChange,
  onSubmit,
}: {
  open: boolean;
  title: string;
  confirmLabel: string;
  currentPin: string;
  newPin: string;
  confirmPin: string;
  errorMessage: string;
  onClose: () => void;
  onCurrentPinChange: (value: string) => void;
  onNewPinChange: (value: string) => void;
  onConfirmPinChange: (value: string) => void;
  onSubmit: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 px-4 pb-4 pt-4 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="w-full max-w-md rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">{title}</p>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6 sm:py-6">
          <label className="block space-y-2">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              Current PIN
            </span>
            <input
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
              inputMode="numeric"
              maxLength={4}
              value={currentPin}
              onChange={(event) => onCurrentPinChange(event.target.value)}
              placeholder="Enter current PIN"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              New PIN
            </span>
            <input
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(event) => onNewPinChange(event.target.value)}
              placeholder="Enter new PIN"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              Confirm New PIN
            </span>
            <input
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
              inputMode="numeric"
              maxLength={4}
              value={confirmPin}
              onChange={(event) => onConfirmPinChange(event.target.value)}
              placeholder="Confirm new PIN"
            />
          </label>

          {errorMessage ? (
            <p className="text-sm font-medium text-[#d84b43]">{errorMessage}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
              onClick={onSubmit}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardView() {
  const {
    sessionHistory,
    tableRates,
    extraMenuItems,
    updateDashboardPin,
    updateTableRate,
    addExtraMenuItem,
    updateExtraMenuItem,
    deleteExtraMenuItem,
  } = useSessions();
  const [editor, setEditor] = useState<
    | {
        type: "rate";
        tableName: TableName;
        rate: number;
      }
    | {
        type: "extra";
        mode: "add" | "edit";
        itemId?: string;
        name: string;
        price: number;
      }
    | null
  >(null);
  const [todayTimestamp] = useState(() => Date.now());
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [securityCurrentPin, setSecurityCurrentPin] = useState("");
  const [securityNewPin, setSecurityNewPin] = useState("");
  const [securityConfirmPin, setSecurityConfirmPin] = useState("");
  const [securityError, setSecurityError] = useState("");
  const todayRevenue = useMemo(
    () => getRevenueTotal(sessionHistory, (entry) => isSameDay(entry.date, todayTimestamp)),
    [sessionHistory, todayTimestamp],
  );
  const monthlyRevenue = useMemo(
    () => getRevenueTotal(sessionHistory, (entry) => isSameMonth(entry.date, todayTimestamp)),
    [sessionHistory, todayTimestamp],
  );

  const closeEditor = () => setEditor(null);
  const editorTitle =
    editor?.type === "rate"
      ? `Edit ${editor.tableName}`
      : editor?.mode === "add"
        ? "Add Item"
        : "Edit Item";
  const editorConfirmLabel =
    editor?.type === "rate" ? "Save Rate" : editor?.mode === "add" ? "Add Item" : "Save Item";

  const openSecurityModal = () => {
    setSecurityCurrentPin("");
    setSecurityNewPin("");
    setSecurityConfirmPin("");
    setSecurityError("");
    setShowSecurityModal(true);
  };

  const closeSecurityModal = () => {
    setShowSecurityModal(false);
    setSecurityCurrentPin("");
    setSecurityNewPin("");
    setSecurityConfirmPin("");
    setSecurityError("");
  };

  return (
    <div className="mt-4 space-y-4 sm:mt-5 sm:space-y-5">
      <section className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <DashboardMetricCard
          label="Today's Revenue"
          value={formatCurrency(todayRevenue)}
        />
        <DashboardMetricCard
          label="Monthly Revenue"
          value={formatCurrency(monthlyRevenue)}
        />
      </section>

      <DashboardSectionCard title="Table Rates">
        <div className="space-y-3">
          {tables.map((tableName) => (
            <div
              key={tableName}
              className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-black/18 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#f5f1e8] sm:text-base">{tableName}</p>
                <p className="mt-1 text-xs font-medium tracking-[0.16em] text-[#e8d9a6] uppercase sm:text-[0.78rem]">
                  {formatCurrency(tableRates[tableName])}/min
                </p>
              </div>

              <button
                type="button"
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#d4af37]/70 bg-[#d4af37]/10 px-4 text-sm font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.985]"
                onClick={() => setEditor({ type: "rate", tableName, rate: tableRates[tableName] })}
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      </DashboardSectionCard>

      <DashboardSectionCard title="Extras Menu">
        <div className="space-y-3">
          {extraMenuItems
            .filter((item) => !item.isDeleted)
            .map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-black/18 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#f5f1e8] sm:text-base">{item.name}</p>
                <p className="mt-1 text-xs font-medium tracking-[0.16em] text-[#e8d9a6] uppercase sm:text-[0.78rem]">
                  {formatCurrency(item.price)}
                </p>
              </div>

              <button
                type="button"
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#d4af37]/70 bg-[#d4af37]/10 px-4 text-sm font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.985]"
                onClick={() =>
                  setEditor({
                    type: "extra",
                    mode: "edit",
                    itemId: item.id,
                    name: item.name,
                    price: item.price,
                  })
                }
              >
                Edit
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#d4af37] px-5 text-sm font-semibold tracking-wide text-[#10110d] shadow-[0_18px_34px_rgba(212,175,55,0.22)] transition-all duration-200 active:scale-[0.985]"
          onClick={() => setEditor({ type: "extra", mode: "add", name: "", price: 0 })}
        >
          + Add Item
        </button>
      </DashboardSectionCard>

      <DashboardSectionCard title="Security">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-black/18 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-[#f5f1e8] sm:text-base">Change Dashboard PIN</p>
          </div>

          <button
            type="button"
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#d4af37]/70 bg-[#d4af37]/10 px-4 text-sm font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.985]"
            onClick={openSecurityModal}
          >
            Change
          </button>
        </div>
      </DashboardSectionCard>

      <DashboardEditorModal
        open={Boolean(editor)}
        title={editorTitle}
        confirmLabel={editorConfirmLabel}
        name={editor?.type === "extra" ? editor.name : ""}
        price={editor ? String(editor.type === "rate" ? editor.rate : editor.price) : ""}
        showNameField={editor?.type === "extra"}
        showDeleteAction={editor?.type === "extra" && editor.mode === "edit"}
        onClose={closeEditor}
        onNameChange={(value) => {
          setEditor((currentEditor) => {
            if (!currentEditor || currentEditor.type !== "extra") {
              return currentEditor;
            }

            return {
              ...currentEditor,
              name: value,
            };
          });
        }}
        onPriceChange={(value) => {
          setEditor((currentEditor) => {
            if (!currentEditor) {
              return currentEditor;
            }

            const nextPrice = Number(value);

            if (currentEditor.type === "rate") {
              return {
                ...currentEditor,
                rate: nextPrice,
              };
            }

            return {
              ...currentEditor,
              price: nextPrice,
            };
          });
        }}
        onSubmit={({ name, price }) => {
          if (!editor) {
            return;
          }

          if (editor.type === "rate") {
            if (!Number.isFinite(price) || price <= 0) {
              return;
            }

            updateTableRate(editor.tableName, price);
            closeEditor();
            return;
          }

          if (!name || !Number.isFinite(price) || price <= 0) {
            return;
          }

          if (editor.mode === "add") {
            addExtraMenuItem(name, price);
          } else if (editor.itemId) {
            updateExtraMenuItem(editor.itemId, { name, price });
          }

          closeEditor();
        }}
        onDelete={() => {
          if (editor?.type !== "extra" || !editor.itemId) {
            return;
          }

          deleteExtraMenuItem(editor.itemId);
          closeEditor();
        }}
      />

      <DashboardPinModal
        open={showSecurityModal}
        title="Change Dashboard PIN"
        confirmLabel="Update PIN"
        currentPin={securityCurrentPin}
        newPin={securityNewPin}
        confirmPin={securityConfirmPin}
        errorMessage={securityError}
        onClose={closeSecurityModal}
        onCurrentPinChange={(value) => setSecurityCurrentPin(value)}
        onNewPinChange={(value) => setSecurityNewPin(value)}
        onConfirmPinChange={(value) => setSecurityConfirmPin(value)}
        onSubmit={() => {
          const pinPattern = /^\d{4}$/;

          if (!pinPattern.test(securityCurrentPin) || !pinPattern.test(securityNewPin) || !pinPattern.test(securityConfirmPin)) {
            setSecurityError("PIN must be exactly 4 digits.");
            return;
          }

          if (securityNewPin !== securityConfirmPin) {
            setSecurityError("New PINs do not match.");
            return;
          }

          const updated = updateDashboardPin(securityCurrentPin, securityNewPin);

          if (!updated) {
            setSecurityError("Incorrect current PIN.");
            return;
          }

          closeSecurityModal();
        }}
      />
    </div>
  );
}
