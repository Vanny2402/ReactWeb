import { useState } from "react";
import { Link } from "react-router-dom";
import { readTransactionDraft } from "../utils/transactionDraft";

export default function TransactionDraftCard({ storageKey, title, to }) {
  const [result] = useState(() => {
    try {
      return { draft: readTransactionDraft(storageKey), error: "" };
    } catch (error) {
      console.error("Could not read transaction draft", error);
      return { draft: null, error: "មិនអាចអានសេចក្តីព្រាងបានទេ" };
    }
  });

  if (result.error) {
    return (
      <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
        {result.error}
      </p>
    );
  }

  if (!result.draft) return null;

  const { draft } = result;
  const savedAt = draft.savedAt && new Date(draft.savedAt);
  const itemCount = draft.cartItems.length;

  return (
    <section className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <div>
        <h2 className="font-semibold text-amber-900">{title}</h2>
        <p className="text-sm text-amber-800">
          {itemCount} មុខទំនិញ
          {draft.form?.supplier ? ` · ${draft.form.supplier}` : ""}
        </p>
        {savedAt && !Number.isNaN(savedAt.getTime()) && (
          <p className="text-xs text-amber-700">
            រក្សាទុកចុងក្រោយ៖ {savedAt.toLocaleString()}
          </p>
        )}
      </div>
      <Link
        to={to}
        className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
      >
        បន្តកែសម្រួល
      </Link>
    </section>
  );
}
