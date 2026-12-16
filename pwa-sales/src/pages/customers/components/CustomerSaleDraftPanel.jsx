import { FiLoader, FiTrash2 } from "react-icons/fi";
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
  draftRemark,
  setDraftRemark,
  draftFormError,
  addDraftItem,
  saveSaleDraft,
  draftsQuery,
  createDraftMutation,
  deleteDraftMutation,
  convertDraftMutation,
}) {
  const products = productsQuery.data ?? [];

  return (
    <section className="space-y-4">
      <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
        <h2 className="text-sm font-bold text-indigo-900">បង្កើតការលក់ព្រាង</h2>
        {productsQuery.isError && (
          <p role="alert" className="text-xs text-red-700">
            មិនអាចផ្ទុកផលិតផលបានទេ។ សូមប្តូរផ្ទាំង ហើយព្យាយាមម្ដងទៀត។
          </p>
        )}
        <div className="relative col-span-2">
          <input
            value={draftProductSearch}
            onChange={(event) => {
              setDraftProductSearch(event.target.value);
              setDraftForm((current) => ({ ...current, productId: "", price: "" }));
            }}
            disabled={productsQuery.isLoading}
            placeholder="ស្វែងរកតាមឈ្មោះ ឬឈ្មោះហៅផ្សេងៗ"
            aria-label="ស្វែងរកផលិតផល"
            autoComplete="off"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          {!draftForm.productId && draftProductSearch.trim() && (
            <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {filteredDraftProducts.length === 0 ? (
                <li className="px-3 py-2 text-xs text-slate-500">រកមិនឃើញផលិតផល</li>
              ) : filteredDraftProducts.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftForm((current) => ({
                        ...current,
                        productId: String(product.id),
                        price: product.price == null ? "" : String(product.price),
                      }));
                      setDraftProductSearch(product.name);
                    }}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-indigo-50"
                  >
                    <span className="font-semibold">{product.name}</span>
                    {product.alternativeNames && (
                      <span className="ml-1 text-slate-500">({product.alternativeNames})</span>
                    )}
                    <span className="ml-1 text-slate-500">· ស្តុក {product.stock}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {draftForm.productId && (
            <p className="mt-1 text-[11px] text-slate-500">
              ជ្រើសរើសផលិតផលត្រឹមត្រូវ:{" "}
              {products.find((item) => item.id === Number(draftForm.productId))?.name}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <NumericKeypadInput
            type="number"
            min="0.000001"
            step="any"
            inputMode="decimal"
            value={draftForm.qty}
            onChange={(event) =>
              setDraftForm((current) => ({ ...current, qty: event.target.value }))
            }
            placeholder="ចំនួន"
            aria-label="ចំនួន"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <NumericKeypadInput
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={draftForm.price}
            onChange={(event) =>
              setDraftForm((current) => ({ ...current, price: event.target.value }))
            }
            placeholder="តម្លៃលក់ / ឯកតា"
            aria-label="តម្លៃលក់ក្នុងមួយឯកតា"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={addDraftItem}
          className="w-full rounded-lg bg-white px-3 py-2 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-200"
        >
          បន្ថែមទំនិញ
        </button>
        {draftItems.length > 0 && (
          <ul className="divide-y divide-indigo-100 rounded-lg bg-white px-3">
            {draftItems.map((item, index) => (
              <li
                key={`${item.product.id}-${index}`}
                className="flex items-center justify-between py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-800">{item.product.name}</p>
                  <p className="text-slate-500">
                    {item.qty} x ${money(item.price)} = ${money(item.lineTotal)}
                  </p>
                </div>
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
                  <FiTrash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <input
          value={draftRemark}
          onChange={(event) => setDraftRemark(event.target.value)}
          placeholder="កំណត់ចំណាំ (ស្រេចចិត្ត)"
          aria-label="កំណត់ចំណាំការលក់ព្រាង"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        {draftFormError && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {draftFormError}
          </p>
        )}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-semibold text-slate-700">
            សរុប: ${money(draftTotal)}
          </span>
          <button
            type="button"
            onClick={saveSaleDraft}
            disabled={createDraftMutation.isPending || draftItems.length === 0}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {createDraftMutation.isPending ? "កំពុងរក្សាទុក..." : "រក្សាទុកការលក់ព្រាង"}
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">
          បញ្ជីការលក់ព្រាង ({draftsQuery.data?.length ?? 0})
        </h3>
        {draftsQuery.isLoading && (
          <div className="flex items-center justify-center py-8 text-sm text-gray-500">
            <FiLoader className="mr-2 animate-spin text-indigo-600" size={18} />
            កំពុងផ្ទុក...
          </div>
        )}
        {draftsQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <p>មិនអាចផ្ទុកការលក់ព្រាងបានទេ។</p>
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
                      <p className="text-xs font-bold text-slate-800">ព្រាង #{draft.id}</p>
                      {draft.remark && (
                        <p className="mt-0.5 text-xs text-slate-500">{draft.remark}</p>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      ${money(draft.totalPrice)}
                    </p>
                  </div>
                  <ul className="space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                    {(draft.items || []).map((item, index) => (
                      <li key={item.id ?? index} className="flex justify-between gap-2">
                        <span>{item.productName || item.product?.name} x {item.qty}</span>
                        <span className="shrink-0 tabular-nums">
                          ${money(item.lineTotal ?? Number(item.qty) * Number(item.price))}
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
                      {convertDraftMutation.isPending ? "កំពុងបម្លែង..." : "បម្លែងជាការលក់"}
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
