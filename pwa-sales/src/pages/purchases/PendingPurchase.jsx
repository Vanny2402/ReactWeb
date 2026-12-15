import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiLoader, FiShoppingCart } from "react-icons/fi";
import purchaseApi from "../../api/purchaseApi";
import saleDraftApi from "../../api/saleDraftApi";

const money = (value) => Number(value || 0).toFixed(2);

export default function PendingPurchase() {
  const queryClient = useQueryClient();
  const [selectedOverrides, setSelectedOverrides] = useState({});
  const [quantities, setQuantities] = useState({});
  const [prices, setPrices] = useState({});
  const [supplier, setSupplier] = useState("");
  const [remark, setRemark] = useState("");
  const [submitError, setSubmitError] = useState("");

  const { data: items = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["sale-draft-pending-purchase"],
    queryFn: saleDraftApi.getPendingPurchaseItems,
  });

  const selected = useMemo(
    () => Object.fromEntries(items.map((item) => [
      item.productId,
      selectedOverrides[item.productId] ?? true,
    ])),
    [items, selectedOverrides]
  );

  const purchaseMutation = useMutation({
    mutationFn: purchaseApi.createPurchase,
    onSuccess: async () => {
      setSelectedOverrides({});
      setQuantities({});
      setPrices({});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["sale-draft-pending-purchase"] }),
        queryClient.invalidateQueries({ queryKey: ["sale-drafts"] }),
        queryClient.invalidateQueries({ queryKey: ["purchases"] }),
      ]);
      setSubmitError("");
      setRemark("");
      setSupplier("");
    },
    onError: (error) => {
      console.error("Could not save pending-draft purchase", error);
      setSubmitError(
        error.response?.data?.message || "មិនអាចរក្សាទុកការទិញបានទេ។ សូមព្យាយាមម្ដងទៀត។"
      );
    },
  });

  const selectedItems = useMemo(
    () => items.filter((item) => selected[item.productId]),
    [items, selected]
  );
  const total = selectedItems.reduce(
    (sum, item) =>
      sum +
      Number(quantities[item.productId] ?? item.quantityToPurchase) *
        Number(prices[item.productId] ?? item.purchasePrice),
    0
  );

  const toggleAll = (checked) => {
    setSelectedOverrides(Object.fromEntries(items.map((item) => [item.productId, checked])));
  };

  const savePurchase = () => {
    if (selectedItems.length === 0) {
      setSubmitError("សូមជ្រើសរើសផលិតផលយ៉ាងហោចណាស់មួយ។");
      return;
    }

    const purchaseItems = selectedItems.map((item) => ({
      product: { id: item.productId },
      quantity: Number(quantities[item.productId] ?? item.quantityToPurchase),
      price: Number(prices[item.productId] ?? item.purchasePrice),
    }));
    if (selectedItems.some((item) =>
      String(prices[item.productId] ?? item.purchasePrice).trim() === ""
    ) || purchaseItems.some((item) =>
      !Number.isFinite(item.quantity) || item.quantity <= 0 ||
      !Number.isFinite(item.price) || item.price < 0
    )) {
      setSubmitError("ចំនួនត្រូវតែធំជាងសូន្យ និងតម្លៃត្រូវតែត្រឹមត្រូវ។");
      return;
    }

    setSubmitError("");
    purchaseMutation.mutate({
      supplier: supplier.trim(),
      remark: remark.trim(),
      fromSaleDrafts: true,
      items: purchaseItems,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-600">
        <FiLoader className="mr-2 animate-spin text-indigo-600" size={24} />
        កំពុងផ្ទុក...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p>មិនអាចផ្ទុកបញ្ជីទំនិញត្រូវទិញបានទេ។</p>
        <button type="button" onClick={() => refetch()} className="mt-2 font-semibold underline">
          ព្យាយាមម្តងទៀត
        </button>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-3 py-4 pb-24">
      <header>
        <h1 className="text-xl font-bold text-slate-900">ទិញទំនិញសម្រាប់ការលក់ព្រាង</h1>
        <p className="mt-1 text-sm text-slate-500">
          បញ្ជីនេះគណនាតាមបរិមាណក្នុងការលក់ព្រាង ដកស្តុកដែលមានស្រាប់។
        </p>
      </header>

      {submitError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {submitError}
        </p>
      )}
      {purchaseMutation.isSuccess && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          ការទិញត្រូវបានរក្សាទុក និងស្តុកត្រូវបានបន្ថែម។ ឥឡូវអាចបម្លែងការលក់ព្រាងដែលស្តុកគ្រប់បាន។
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          មិនមានទំនិញខ្វះស្តុកពីការលក់ព្រាងទេ។
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={items.length > 0 && items.every((item) => selected[item.productId])}
                onChange={(event) => toggleAll(event.target.checked)}
              />
              ជ្រើសរើសទាំងអស់
            </label>

            {items.map((item) => (
              <article key={item.productId} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(selected[item.productId])}
                    onChange={(event) =>
                      setSelectedOverrides((current) => ({
                        ...current,
                        [item.productId]: event.target.checked,
                      }))
                    }
                    aria-label={`ជ្រើសរើស ${item.productName}`}
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-slate-800">{item.productName}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      តម្រូវការ {item.demandQuantity} · ស្តុក {item.stock} · ខ្វះ {item.quantityToPurchase}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      អតិថិជន: {[...new Set(item.drafts.map((draft) => draft.customerName))].join(", ")}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-500">
                        ចំនួនទិញ
                        <input
                          type="number"
                          min="0.000001"
                          step="any"
                          value={quantities[item.productId] ?? item.quantityToPurchase}
                          onChange={(event) =>
                            setQuantities((current) => ({
                              ...current,
                              [item.productId]: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
                        />
                      </label>
                      <label className="text-xs text-slate-500">
                        តម្លៃទិញ / ឯកតា ($)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={prices[item.productId] ?? item.purchasePrice}
                          onChange={(event) =>
                            setPrices((current) => ({
                              ...current,
                              [item.productId]: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">
              អ្នកលក់ / កន្លែងទិញ
              <input
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              ចំណាំ
              <input
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          </section>

          <div className="flex items-center justify-between rounded-xl bg-slate-100 p-3 font-semibold text-slate-800">
            <span>សរុប</span>
            <span>${money(total)}</span>
          </div>
          <button
            type="button"
            onClick={savePurchase}
            disabled={purchaseMutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {purchaseMutation.isPending ? (
              <FiLoader className="animate-spin" />
            ) : (
              <FiShoppingCart />
            )}
            {purchaseMutation.isPending ? "កំពុងរក្សាទុក..." : "បញ្ចប់ការទិញ និងបន្ថែមស្តុក"}
          </button>
        </>
      )}
    </section>
  );
}
