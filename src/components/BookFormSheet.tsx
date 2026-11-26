"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { createBook, softDeleteBook, updateBook } from "@/lib/db";
import { REVIEW_MODE_LIST, REVIEW_MODES } from "@/lib/scheduler";
import type { Book, ReviewMode } from "@/types/models";

interface BookFormSheetProps {
  open: boolean;
  book?: Book | null;
  onClose: () => void;
  onSaved?: (savedId: string) => void;
  onDeleted?: () => void;
}

const RANGE_PRESETS = [300, 500, 1000, 1049] as const;
const DAILY_LIMIT_PRESETS = [
  { label: "15問", value: 15 },
  { label: "30問", value: 30 },
  { label: "50問", value: 50 },
  { label: "無制限", value: 0 },
] as const;

export function BookFormSheet({
  open,
  book,
  onClose,
  onSaved,
  onDeleted,
}: BookFormSheetProps) {
  if (!open) return null;

  return (
    <BookFormSheetBody
      key={book ? `${book.id}-${book.updatedAt}` : "new"}
      book={book}
      onClose={onClose}
      onSaved={onSaved}
      onDeleted={onDeleted}
    />
  );
}

function BookFormSheetBody({
  book,
  onClose,
  onSaved,
  onDeleted,
}: Omit<BookFormSheetProps, "open">) {
  const isEditing = Boolean(book);

  const [title, setTitle] = useState(book?.title ?? "");
  const [startNumber, setStartNumber] = useState(
    book ? String(book.startNumber) : "1"
  );
  const [endNumber, setEndNumber] = useState(
    book ? String(book.endNumber) : "1000"
  );
  const [mode, setMode] = useState<ReviewMode>(book?.mode ?? "forgetting_curve");
  const [graduationStreak, setGraduationStreak] = useState(
    book?.graduationStreak ?? REVIEW_MODES.forgetting_curve.defaultGraduationStreak
  );
  const [dailyLimit, setDailyLimit] = useState(
    book ? String(book.dailyLimit) : "30"
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleSelectMode = (nextMode: ReviewMode) => {
    setMode(nextMode);
    setGraduationStreak(REVIEW_MODES[nextMode].defaultGraduationStreak);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("教材名を入力してください");
      return;
    }

    const start = Number.parseInt(startNumber, 10);
    const end = Number.parseInt(endNumber, 10);
    const limit = Number.parseInt(dailyLimit, 10);

    if (!Number.isFinite(start) || start < 1) {
      setError("開始番号は 1 以上の整数で入力してください");
      return;
    }
    if (!Number.isFinite(end) || end < start) {
      setError("終了番号は開始番号以上の整数で入力してください");
      return;
    }
    if (end - start + 1 > 10000) {
      setError("問題数の上限は1冊あたり10,000問までです");
      return;
    }
    if (!Number.isFinite(limit) || limit < 0) {
      setError("1日の復習上限は 0 以上の整数で入力してください（0=無制限）");
      return;
    }

    setSubmitting(true);
    try {
      if (book) {
        await updateBook(book.id, {
          title: trimmedTitle,
          startNumber: start,
          endNumber: end,
          mode,
          graduationStreak,
          dailyLimit: limit,
        });
        onSaved?.(book.id);
      } else {
        const created = await createBook({
          title: trimmedTitle,
          startNumber: start,
          endNumber: end,
          mode,
          graduationStreak,
          dailyLimit: limit,
        });
        onSaved?.(created.id);
      }
      onClose();
    } catch {
      setError("保存中にエラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!book) return;
    setSubmitting(true);
    try {
      await softDeleteBook(book.id);
      onClose();
      onDeleted?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[1px] sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-safe shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? "教材の設定" : "新しい教材を追加"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              教材名
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例：英文法問題集 / 単語帳"
              maxLength={60}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                問題番号の範囲
              </label>
              <span className="text-xs text-slate-400">番号のみ登録</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={startNumber}
                onChange={(e) => setStartNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-base font-semibold tabular-nums text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
              <span className="text-slate-400">〜</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={endNumber}
                onChange={(e) => setEndNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-base font-semibold tabular-nums text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {RANGE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setStartNumber("1");
                    setEndNumber(String(preset));
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  1〜{preset}問
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              復習モード
            </label>
            <div className="space-y-2">
              {REVIEW_MODE_LIST.map((cfg) => {
                const selected = mode === cfg.id;
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => handleSelectMode(cfg.id)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {cfg.icon} {cfg.label}
                      </span>
                      {cfg.recommended && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                          おすすめ
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{cfg.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                卒業に必要な連続 ○ 回数
              </label>
              <span className="text-xs font-semibold text-blue-600">
                {graduationStreak}回連続○で卒業
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setGraduationStreak(count)}
                  className={`rounded-xl border py-2 text-sm font-bold transition ${
                    graduationStreak === count
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {count}回
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                1日の復習上限
              </label>
              <span className="text-xs text-slate-500">超過分は翌日へスライド</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {DAILY_LIMIT_PRESETS.map((preset) => {
                const active = Number.parseInt(dailyLimit, 10) === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setDailyLimit(String(preset.value))}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      active
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-slate-500">カスタム問数:</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={500}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
              <span className="text-xs text-slate-400">（0 = 無制限）</span>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-blue-600 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60"
          >
            {submitting
              ? "保存中..."
              : isEditing
                ? "設定を保存する"
                : "教材を追加する"}
          </button>

          {isEditing && (
            <div className="border-t border-slate-100 pt-4">
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  この教材を削除する
                </button>
              ) : (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5">
                  <p className="text-xs font-semibold text-rose-800">
                    この教材と登録済みの問題データを一覧から削除しますか？
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="flex-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700"
                    >
                      キャンセル
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleDelete}
                      className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white"
                    >
                      削除する
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
