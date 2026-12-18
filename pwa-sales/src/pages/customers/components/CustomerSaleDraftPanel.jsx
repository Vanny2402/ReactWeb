import { FiLoader, FiTrash2 } from "react-icons/fi";
import { useRef } from "react";
import NumericKeypadInput from "../../../components/NumericKeypadInput";

const money = (value) => Number(value || 0).toFixed(2);

export default function CustomerSaleDraftPanel({
  productsQuery,
  filteredDraftProducts,
  draftProductSearch,
  setDraftProductSearch,
  draftForm,
  setDraftForm,
  draftItems,
  setDraftItems,
  draftTotal,
  draftFormError,
  addDraftItem,
  saveSaleDraft,
  draftsQuery,
  createDraftMutation,
  deleteDraftMutation,
  convertDraftMutation,
  // Optional: pass exact heights if using a fixed/sticky stack in parent
  stickyTopClass = "top-16",
}) {
  const entryGridClass =
    "grid grid-cols-[minmax(0,1fr)_3rem_4rem_2.5rem] gap-1";

  const qtyInputWrapperRef = useRef(null);

  const focusQtyInput = () => {
    requestAnimationFrame(() => {
      const input = qtyInputWrapperRef.current?.querySelector("input");
      if (input) {
        input.focus();
        input.select();
      }
    });
  };

  return (
    <section className="flex min-h-0 flex-col gap-1.5">
      {/* FROZEN / STICKY: Whole Create Sale Draft Box */}
      <div
        className={`
          sticky ${stickyTopClass} z-30
          space-y-1 rounded-xl border border-indigo-100
          bg-indigo-50/95 p-2 sm:p-3
          shadow-md backdrop-blur-md
        `}
      >
        <h4 className="text-xs font-bold text-indigo-900">
          បង្កើតការលក់ព្រាង
        </h4>

        {productsQuery.isError && (
          <p role="alert" className="text-[10px] text-red-700">
            មិនអាចផ្ទុកផលិតផលបានទេ។ សូមប្តូរផ្ទាំង ហើយព្យាយាមម្ដងទៀត។
          </p>
        )}

        {/* Sale Draft Entry Form (no longer needs its own sticky) */}
        <div className={entryGridClass}>
          {/* Product search */}
          <div className="relative min-w-0">
            <input
              value={draftProductSearch}
              onChange={(event) => {
                setDraftProductSearch(event.target.value);
                setDraftForm((current) => ({
                  ...current,
                  productId: "",
                  price: "",
                }));
              }}
              disabled={productsQuery.isLoading}
              placeholder="ស្វែងរកទំនិញ"
              aria-label="ស្វែងរកផលិតផល"
              autoComplete="off"
              className="h-10 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 text-base sm:text-xs"
            />

            {!draftForm.productId && draftProductSearch.trim() && (
              <ul className="absolute left-0 z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                {filteredDraftProducts.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-slate-500">
                    រកមិនឃើញផលិតផល
                  </li>
                ) : (
                  filteredDraftProducts.map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()} // prevents blur before click on desktop/mobile
                        onClick={() => {
                          setDraftForm((current) => ({
                            ...current,
                            productId: String(product.id),
                            price:
                              product.price == null
                                ? ""
                                : String(product.price),
                          }));
                          setDraftProductSearch(product.name);
                          focusQtyInput();
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-indigo-50"
                      >
                        <span className="font-semibold">{product.name}</span>
                        {product.alternativeNames && (
                          <span className="ml-1 text-slate-500">
                            ({product.alternativeNames})
                          </span>
                        )}
                        <span className="ml-1 text-slate-500">
                          · ស្តុក {product.stock}
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>

          {/* Qty input */}
          <div ref={qtyInputWrapperRef} className="min-w-0">
            <NumericKeypadInput
              type="number"
              min="0.000001"
              step="any"
              inputMode="decimal"
              value={draftForm.qty}
              onChange={(event) =>
                setDraftForm((current) => ({
                  ...current,
                  qty: event.target.value,
                }))
              }
              placeholder="ចំនួន"
              aria-label="ចំនួន"
              className="h-10 w-full min-w-0 rounded-md border border-slate-300 bg-white px-1 text-center text-base sm:text-xs"
            />
          </div>

          {/* Price input */}
          <NumericKeypadInput
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={draftForm.price}
            onChange={(event) =>
              setDraftForm((current) => ({
                ...current,
                price: event.target.value,
              }))
            }
            placeholder="តម្លៃ"
            aria-label="តម្លៃលក់ក្នុងមួយឯកតា"
            className="h-10 w-full min-w-0 rounded-md border border-slate-300 bg-white px-1 text-center text-base sm:text-xs"
          />

          {/* Add item */}
          <button
            type="button"
            onClick={() => {
              const added = addDraftItem();
              if (added !== false) {
                setDraftProductSearch("");
                setDraftForm({
                  productId: "",
                  qty: "",
                  price: "",
                });
              }
            }}
            aria-label="បន្ថែមទំនិញ"
            title="បន្ថែមទំនិញ"
            className="flex h-10 w-10 items-center justify-center rounded-md bg-indigo-600 text-base font-semibold text-white hover:bg-indigo-700"
          >
            +
          </button>
        </div>

        {/* Selected draft items */}
        {draftItems.length > 0 && (
          <div className="max-h-36 overflow-y-auto rounded-lg bg-white">
            <table className="w-full table-fixed text-[11px]">
              <thead className="sticky top-0 z-10 bg-slate-100 text-[10px] text-slate-600">
                <tr>
                  <th
                    scope="col"
                    className="w-[42%] px-2 py-1 text-left font-semibold"
                  >
                    ទំនិញ
                  </th>
                  <th
                    scope="col"
                    className="w-[14%] px-1 py-1 text-center font-semibold"
                  >
                    ចំនួន
                  </th>
                  <th
                    scope="col"
                    className="px-1 py-1 text-right font-semibold"
                  >
                    តម្លៃ
                  </th>
                  <th scope="col" className="w-9 px-1 py-1">
                    <span className="sr-only">សកម្មភាព</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-indigo-100">
                {draftItems.map((item, index) => (
                  <tr key={`${item.product.id}-${index}`}>
                    <td className="truncate px-2 py-1.5 font-semibold text-slate-800">
                      {item.product.name}
                    </td>

                    <td className="px-1 py-1.5 text-center tabular-nums text-slate-600">
                      {item.qty}
                    </td>

                    <td className="px-1 py-1.5 text-right tabular-nums">
                      <span className="font-medium text-slate-700">
                        ${money(item.price)}
                      </span>
                      <span className="block text-[9px] text-slate-500">
                        = ${money(item.lineTotal)}
                      </span>
                    </td>

                    <td className="px-1 py-1 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftItems((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index)
                          )
                        }
                        aria-label={`លុប ${item.product.name}`}
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {draftFormError && (
          <p role="alert" className="text-[11px] font-medium text-red-700">
            {draftFormError}
          </p>
        )}

        {/* Total and save */}
        <div className="flex items-center justify-between">
          <span className="shrink-0 text-[11px] font-semibold text-slate-700">
            សរុប: ${money(draftTotal)}
          </span>

          <button
            type="button"
            onClick={saveSaleDraft}
            disabled={createDraftMutation.isPending || draftItems.length === 0}
            className="min-h-5 rounded-lg bg-indigo-600 px-2 text-xs font-semibold text-white hover:bg-indigo-100 disabled:opacity-60"
          >
            {createDraftMutation.isPending
              ? "កំពុងរក្សាទុក..."
              : "រក្សាទុកការលក់ព្រាង"}
          </button>
        </div>
      </div>

      {/* SCROLLABLE: Existing Sale Draft List */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">
          បញ្ជីការលក់ព្រាង ({draftsQuery.data?.length ?? 0})
        </h3>

        {draftsQuery.isLoading && (
          <div className="flex items-center justify-center py-8 text-sm text-gray-500">
            <FiLoader
              className="mr-2 animate-spin text-indigo-600"
              size={18}
            />
            កំពុងផ្ទុក...
          </div>
        )}

        {draftsQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <p>មិនអាចផ្ទុកការលក់ព្រាងបានទេ.</p>
            <button
              type="button"
              onClick={() => draftsQuery.refetch()}
              className="mt-1 font-semibold underline"
            >
              ព្យាយាមម្តងទៀត
            </button>
          </div>
        )}

        {!draftsQuery.isLoading &&
          !draftsQuery.isError &&
          (draftsQuery.data?.length ?? 0) === 0 && (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-8 text-center text-sm text-gray-500">
              មិនទាន់មានការលក់ព្រាងទេ
            </div>
          )}

        {!draftsQuery.isLoading &&
          !draftsQuery.isError &&
          (draftsQuery.data?.length ?? 0) > 0 && (
            <ul className="space-y-2.5">
              {draftsQuery.data.map((draft) => (
                <li
                  key={draft.id}
                  className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        ព្រាង #{draft.id}
                      </p>
                    </div>

                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      ${money(draft.totalPrice)}
                    </p>
                  </div>

                  <ul className="space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                    {(draft.items || []).map((item, index) => (
                      <li
                        key={item.id ?? index}
                        className="flex justify-between gap-2"
                      >
                        <span>
                          {item.productName || item.product?.name} x {item.qty}
                        </span>

                        <span className="shrink-0 tabular-nums">
                          $
                          {money(
                            item.lineTotal ??
                              Number(item.qty) * Number(item.price)
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => deleteDraftMutation.mutate(draft.id)}
                      disabled={deleteDraftMutation.isPending}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      លុប
                    </button>

                    <button
                      type="button"
                      onClick={() => convertDraftMutation.mutate(draft.id)}
                      disabled={convertDraftMutation.isPending}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {convertDraftMutation.isPending
                        ? "កំពុងបម្លែង..."
                        : "បម្លែងជាការលក់"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>
    </section>
  );
}