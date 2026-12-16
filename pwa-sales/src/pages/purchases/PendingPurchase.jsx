import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiDownload,
  FiLoader,
  FiSend,
  FiMinus,
  FiPlus,
  FiShoppingCart,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import notoSansKhmerFontUrl from "../../assets/fonts/NotoSansKhmer-Regular.ttf?url";
import NumericKeypadInput from "../../components/NumericKeypadInput";
import purchaseApi from "../../api/purchaseApi";
import saleDraftApi from "../../api/saleDraftApi";

const money = (value) => Number(value || 0).toFixed(2);
const isValidQuantity = (value) =>
  String(value ?? "").trim() !== "" &&
  Number.isFinite(Number(value)) &&
  Number(value) > 0;

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function buildPendingPurchaseReport(items, title) {
  const rows = items.map((item, index) => {
    const customerNames = [...new Set(
      (item.drafts ?? [])
        .map((draft) => String(draft.customerName || "").trim())
        .filter(Boolean)
    )].join(", ");
    const purchasePrice = item.purchasePrice == null
      ? "—"
      : `$${money(item.purchasePrice)}`;

    return `<tr>
    <td class="number">${index + 1}</td>
    <td>${escapeHtml(customerNames || "—")}</td>
    <td>${escapeHtml(item.productName || "—")}</td>
    <td class="number">${escapeHtml(Number(item.quantity).toLocaleString(undefined, { maximumFractionDigits: 4 }))}</td>
    <td class="number">${escapeHtml(purchasePrice)}</td>
  </tr>`;
  }).join("");

  return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(title)}</title>
        <style>
          @font-face {
            font-family: "Noto Sans Khmer";
            src: url("${notoSansKhmerFontUrl}") format("truetype");
            font-weight: 400;
          }
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; }
          body {
            color: #172033;
            font-family: "Noto Sans Khmer", "Khmer OS System", sans-serif;
            font-size: 10pt;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          h1 { margin: 0 0 3mm; font-size: 16pt; }
          .date { margin: 0 0 6mm; color: #64748b; font-size: 9pt; }
          table { width: 100%; border-collapse: collapse; table-layout: fixed; }
          thead { display: table-header-group; }
          th, td {
            border: 0.25mm solid #cbd5e1;
            padding: 2.5mm 2mm;
            text-align: left;
            vertical-align: top;
            overflow-wrap: anywhere;
          }
          th { background: #eef2ff; color: #334155; font-weight: 700; }
          td.number, th.number { text-align: right; white-space: nowrap; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          @media screen {
            body { max-width: 190mm; margin: 12mm auto; }
          }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <p class="date">ទំនិញត្រូវទិញ / Pending Purchase</p>
        <table>
          <colgroup>
            <col style="width:7%">
            <col style="width:25%">
            <col style="width:34%">
            <col style="width:14%">
            <col style="width:20%">
          </colgroup>
          <thead>
            <tr>
              <th class="number">#</th>
              <th>ឈ្មោះអតិថិជន </th>
              <th>ឈ្មោះផលិតផល </th>
              <th class="number">ចំនួន</th>
              <th class="number">តម្លៃទិញចាស់ </th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>`;
}

const quantityValue = (item, quantities) =>
  quantities[item.productId] ??
  (Number(item.quantityToPurchase) > 0 ? String(item.quantityToPurchase) : "");
const priceValue = (item, prices) =>
  prices[item.productId] ?? item.purchasePrice ?? "";

export default function PendingPurchase() {
  const queryClient = useQueryClient();
  const [selectedOverrides, setSelectedOverrides] = useState({});
  const [quantities, setQuantities] = useState({});
  const [prices, setPrices] = useState({});
  const [supplier, setSupplier] = useState("");
  const [remark, setRemark] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [pdfExportError, setPdfExportError] = useState("");
  const [pdfExportAttempted, setPdfExportAttempted] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const { data: items = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["sale-draft-pending-purchase"],
    queryFn: saleDraftApi.getPendingPurchaseItems,
  });

  const selected = useMemo(
    () => Object.fromEntries(items.map((item) => [
      item.productId,
      selectedOverrides[item.productId] ?? Number(item.quantityToPurchase) > 0,
    ])),
    [items, selectedOverrides]
  );

  const purchaseMutation = useMutation({
    mutationFn: purchaseApi.createPurchase,
    onSuccess: async () => {
      setIsCartOpen(false);
      setSelectedOverrides({});
      setQuantities({});
      setPrices({});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["sale-draft-pending-purchase"] }),
        queryClient.invalidateQueries({ queryKey: ["sale-drafts"] }),
        queryClient.invalidateQueries({ queryKey: ["purchases"] }),
        queryClient.invalidateQueries({
          queryKey: ["product-sales-history"],
          refetchType: "none",
        }),
        queryClient.invalidateQueries({
          queryKey: ["product-purchase-history"],
          refetchType: "none",
        }),
        queryClient.invalidateQueries({
          queryKey: ["product-history-summary"],
          refetchType: "none",
        }),
      ]);
      setSubmitError("");
      setRemark("");
      setSupplier("");
    },
    onError: (error) => {
      console.error("Could not save pending-draft purchase", error);
      setSubmitError(
        error.response?.data?.message ||
        error.response?.data?.error ||
        "មិនអាចរក្សាទុកការទិញបានទេ។ សូមព្យាយាមម្ដងទៀត។"
      );
    },
  });

  const selectedItems = useMemo(
    () => items.filter((item) => selected[item.productId]),
    [items, selected]
  );
  const itemsNeedingPurchase = items.filter(
    (item) => Number(item.quantityToPurchase) > 0
  );
  const invalidExportItems = selectedItems.filter(
    (item) => !isValidQuantity(quantityValue(item, quantities))
  );
  const pdfValidationError = !pdfExportAttempted
    ? ""
    : selectedItems.length === 0
      ? "សូមជ្រើសរើសទំនិញយ៉ាងហោចណាស់មួយដើម្បីបោះពុម្ព PDF។"
      : invalidExportItems.length > 0
        ? `សូមបញ្ចូល ចំនួន ធំជាង 0 សម្រាប់៖ ${invalidExportItems.map((item) => item.productName).join(", ")}`
        : "";

  const exportPdf = () => {
    setPdfExportAttempted(true);
    setPdfExportError("");
    if (selectedItems.length === 0 || invalidExportItems.length > 0) return;

    const date = new Date();
    const dateLabel = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    const title = `បញ្ជីទំនិញត្រូវទិញ ${dateLabel}`;
    let printWindow;

    try {
      printWindow = window.open("", "_blank");
      if (!printWindow) {
        throw new Error("The browser blocked the print window");
      }

      printWindow.document.open();
      printWindow.document.write(buildPendingPurchaseReport(
        selectedItems.map((item) => ({
          ...item,
          quantity: Number(quantityValue(item, quantities)),
        })),
        title
      ));
      printWindow.document.close();
      printWindow.document.title = title;
      printWindow.addEventListener("afterprint", () => printWindow.close(), {
        once: true,
      });

      let printStarted = false;
      const printWhenReady = () => {
        if (printStarted) return;
        printStarted = true;
        const fontsReady = printWindow.document.fonts?.ready ?? Promise.resolve();
        fontsReady.then(() => {
          if (printWindow.closed) return;
          printWindow.focus();
          printWindow.print();
        }).catch((error) => {
          console.error("Could not load Khmer font for pending purchase PDF", error);
          printWindow.close();
          setPdfExportError("មិនអាចរៀបចំ PDF បានទេ។ សូមព្យាយាមម្តងទៀត។");
        });
      };

      if (printWindow.document.readyState === "complete") {
        printWhenReady();
      } else {
        printWindow.addEventListener("load", printWhenReady, { once: true });
      }
    } catch (error) {
      console.error("Could not open pending purchase PDF print view", error);
      printWindow?.close();
      setPdfExportError("មិនអាចបើកផ្ទាំង PDF បានទេ។ សូមអនុញ្ញាត pop-up ហើយព្យាយាមម្ដងទៀត។");
    }
  };
  const total = selectedItems.reduce(
    (sum, item) => {
      const quantity = Number(quantityValue(item, quantities) || 0);
      const price = Number(priceValue(item, prices) || 0);
      return sum + quantity * price;
    },
    0
  );

  const toggleAll = (checked) => {
    setSelectedOverrides(Object.fromEntries(items.map((item) => [
      item.productId,
      checked && Number(item.quantityToPurchase) > 0,
    ])));
    setSubmitError("");
  };

  const setItemSelected = (productId, checked) => {
    setSelectedOverrides((current) => ({ ...current, [productId]: checked }));
    setSubmitError("");
  };

  const adjustQuantity = (item, adjustment) => {
    const currentQuantity = Number(quantityValue(item, quantities)) || 0;
    const nextQuantity = Math.max(0.000001, currentQuantity + adjustment);
    setQuantities((current) => ({
      ...current,
      [item.productId]: String(Number(nextQuantity.toFixed(6))),
    }));
    setSubmitError("");
  };

  const savePurchase = () => {
    if (selectedItems.length === 0) {
      setSubmitError("សូមជ្រើសរើសផលិតផលយ៉ាងហោចណាស់មួយ។");
      return;
    }

    const purchaseItems = selectedItems.map((item) => ({
      productId: item.productId,
      quantity: Number(quantityValue(item, quantities)),
      price: Number(priceValue(item, prices)),
    }));
    if (selectedItems.some((item) => {
      const price = priceValue(item, prices);
      return price == null || String(price).trim() === "";
    }) || purchaseItems.some((item) =>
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
    <>
      <section className="mx-auto max-w-3xl space-y-3 px-3 py-4 pb-36">
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h1 className="min-w-0 text-lg font-bold text-slate-900">
            ទំនិញត្រូវទិញ
          </h1>
          <button
            type="button"
            onClick={exportPdf}
            disabled={items.length === 0}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-sm shadow-emerald-200/20 transition hover:bg-emerald-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
          >
            <FiSend size={16} />
            <span>ផ្ញើរចេញ</span>
          </button>
        </header>

        {(pdfValidationError || pdfExportError) && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {pdfValidationError || pdfExportError}
          </p>
        )}
        {submitError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </p>
        )}
        {purchaseMutation.isSuccess && (
          <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            វិក្កយបត្រទិញត្រូវបានរក្សាទុកដោយជោគជ័យ!
          </p>
        )}

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            មិនមានទំនិញក្នុងការលក់ព្រាងដែលរង់ចាំទិញទេ។
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
              <label className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={itemsNeedingPurchase.length > 0 &&
                    itemsNeedingPurchase.every((item) => selected[item.productId])}
                  disabled={itemsNeedingPurchase.length === 0}
                  onChange={(event) => toggleAll(event.target.checked)}
                  className="h-5 w-5 shrink-0 accent-indigo-600"
                />
                <span className="truncate">ជ្រើសរើសទំនិញដែលត្រូវទិញ</span>
              </label>
              <span className="shrink-0 text-xs tabular-nums text-slate-500">
                {itemsNeedingPurchase.length} មុខត្រូវទិញ
              </span>
            </div>

            <div className="space-y-2.5">
              {items.map((item) => {
                const isSelected = Boolean(selected[item.productId]);
                const quantity = quantityValue(item, quantities);
                const price = priceValue(item, prices);
                const itemTotal = Number(quantity || 0) * Number(price || 0);
                const invalidPdfQuantity =
                  pdfExportAttempted &&
                  isSelected &&
                  !isValidQuantity(quantity);
                const customers = [...new Set(
                  (item.drafts ?? []).map((draft) => draft.customerName)
                )].join(", ");

                return (
                  <article
                    key={item.productId}
                    className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${isSelected ? "border-indigo-200" : "border-slate-200"
                      }`}
                  >
                    <div className="p-3">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(event) =>
                            setItemSelected(item.productId, event.target.checked)
                          }
                          aria-label={`បញ្ចូល ${item.productName} ក្នុងកន្ត្រក`}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-indigo-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h2 className="truncate text-sm font-bold text-slate-900">
                              {item.productName} : ត្រូវការ: {item.demandQuantity} ស្តុក: {Number(item.stock || 0).toLocaleString()}
                            </h2>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${isSelected
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-slate-100 text-slate-500"
                              }`}>
                              {isSelected ? "ក្នុងកន្ត្រក" : "មិនបានជ្រើស"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            អតិថិជន: {customers || "មិនមាន"} 
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <label className="min-w-0 text-[11px] font-medium text-slate-600">
                          ចំនួនទិញចូល
                          <div className="mt-1 flex h-10 items-center overflow-hidden rounded-xl border border-slate-300 bg-white">
                            <button
                              type="button"
                              disabled={!isSelected}
                              aria-label={`បន្ថយចំនួន ${item.productName}`}
                              onClick={() => adjustQuantity(item, -1)}
                              className="flex h-full w-9 shrink-0 items-center justify-center border-r border-slate-200 text-slate-600 disabled:opacity-40"
                            >
                              <FiMinus size={14} />
                            </button>
                            <NumericKeypadInput
                              id={`pending-purchase-qty-${item.productId}`}
                              type="number"
                              min="0.000001"
                              step="any"
                              inputMode="decimal"
                              aria-invalid={invalidPdfQuantity}
                              disabled={!isSelected}
                              value={quantity}
                              onChange={(event) => {
                                setQuantities((current) => ({
                                  ...current,
                                  [item.productId]: event.target.value,
                                }));
                                setSubmitError("");
                              }}
                              className={`h-full min-w-0 flex-1 px-1 text-center text-sm font-semibold tabular-nums text-slate-800 outline-none disabled:bg-slate-50 ${invalidPdfQuantity ? "bg-rose-50 text-rose-700" : ""
                                }`}
                            />
                            <button
                              type="button"
                              disabled={!isSelected}
                              aria-label={`បន្ថែមចំនួន ${item.productName}`}
                              onClick={() => adjustQuantity(item, 1)}
                              className="flex h-full w-9 shrink-0 items-center justify-center border-l border-slate-200 text-slate-600 disabled:opacity-40"
                            >
                              <FiPlus size={14} />
                            </button>
                          </div>
                        </label>
                        <label className="min-w-0 text-[11px] font-medium text-slate-600">
                          តម្លៃទិញចូល($)
                          <NumericKeypadInput
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            disabled={!isSelected}
                            value={price}
                            onChange={(event) => {
                              setPrices((current) => ({
                                ...current,
                                [item.productId]: event.target.value,
                              }));
                              setSubmitError("");
                            }}
                            className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-2.5 text-sm font-semibold tabular-nums text-slate-800 disabled:bg-slate-50"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-3 py-2 text-xs">
                      <span className="text-slate-500">សរុបមុខទំនិញ</span>
                      <span className="font-bold tabular-nums text-slate-800">
                        {isSelected ? `$${money(itemTotal)}` : "—"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-40 mx-auto max-w-md border-t border-slate-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                កន្ត្រក · {selectedItems.length} មុខទំនិញ
              </p>
              <p className="text-base font-extrabold tabular-nums text-slate-900">
                ${money(total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmitError("");
                setIsCartOpen(true);
              }}
              disabled={selectedItems.length === 0 || purchaseMutation.isPending}
              className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiShoppingCart size={17} />
              ពិនិត្យកន្ត្រក
            </button>
          </div>
        </div>
      )}

      {isCartOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4"
          onClick={() => setIsCartOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="pending-purchase-cart-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
          >
            <header className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 id="pending-purchase-cart-title" className="text-lg font-bold text-slate-900">
                  កន្ត្រកទិញទំនិញ
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedItems.length} មុខទំនិញ · នឹងបង្កើតវិក្កយបត្រទិញតែមួយ
                </p>
              </div>
              <button
                type="button"
                aria-label="បិទកន្ត្រក"
                onClick={() => setIsCartOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <FiX size={18} />
              </button>
            </header>

            <div className="max-h-52 space-y-2 overflow-y-auto">
              {selectedItems.map((item) => {
                const quantity = Number(quantityValue(item, quantities) || 0);
                const price = Number(priceValue(item, prices) || 0);

                return (
                  <div key={item.productId} className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {quantity} × ${money(price)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-slate-800">
                      ${money(quantity * price)}
                    </span>
                    <button
                      type="button"
                      aria-label={`ដក ${item.productName} ចេញពីកន្ត្រក`}
                      onClick={() => setItemSelected(item.productId, false)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-600">
                អ្នកលក់
                <input
                  value={supplier}
                  onChange={(event) => setSupplier(event.target.value)}
                  className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-slate-600">
                ចំណាំ
                <input
                  value={remark}
                  onChange={(event) => setRemark(event.target.value)}
                  className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            </div>

            {submitError && (
              <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="text-sm font-semibold text-slate-700">សរុបវិក្កយបត្រ</span>
              <span className="text-lg font-extrabold tabular-nums text-slate-900">
                ${money(total)}
              </span>
            </div>
            <button
              type="button"
              onClick={savePurchase}
              disabled={purchaseMutation.isPending || selectedItems.length === 0}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {purchaseMutation.isPending ? (
                <FiLoader className="animate-spin" />
              ) : (
                <FiShoppingCart />
              )}
              {purchaseMutation.isPending
                ? "កំពុងរក្សាទុក..."
                : "បង្កើតវិក្កយបត្រទិញ"}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
