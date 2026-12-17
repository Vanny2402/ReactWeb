
import { useEffect, useRef, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import saleApi from "../../api/saleApi";
import { getCustomerById } from "../../api/customerApi";
import { FiAlertCircle, FiLoader } from "react-icons/fi";
import { formatUsdKhrLine, USD_TO_KHR_RATE } from "../../utils/formatAmount";
import {
  getMessengerAppUrl,
  getMessengerUrl,
  isMobileDevice,
} from "../../utils/messenger";
import { FaFacebookMessenger } from "react-icons/fa";

// Convert canvas to PNG Blob
function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not encode the sale screenshot"));
      }
    }, "image/png");
  });
}

console.log (formatUsdKhrLine(13));
// Capture sale details for Messenger
async function captureSaleDetails(element) {
  await document.fonts?.ready;

  await new Promise((resolve) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(resolve)
    )
  );

  const { default: html2canvas } = await import("html2canvas");

  const canvas = await html2canvas(element, {
    backgroundColor: "#ffffff",
    scale: 2,
    useCORS: true,
    allowTaint: false,
    logging: false,
    scrollX: 0,
    scrollY: 0,
    width: element.scrollWidth,
    height: element.scrollHeight,
    windowWidth: Math.max(
      document.documentElement.clientWidth,
      element.scrollWidth
    ),
    windowHeight: Math.max(
      document.documentElement.clientHeight,
      element.scrollHeight
    ),
  });

  return canvasToBlob(canvas);
}

export default function SaleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const routeSale = location.state?.sale;
  const initialSale =
    routeSale && String(routeSale.id) === String(id) ? routeSale : null;
  const routeCustomer = location.state?.customer;
  const initialSaleCustomer = initialSale?.customer;
  const initialCustomer =
    routeCustomer &&
    String(routeCustomer.id) === String(initialSaleCustomer?.id)
      ? { ...initialSaleCustomer, ...routeCustomer }
      : initialSaleCustomer || routeCustomer || null;

  const screenshotRef = useRef(null);

  const [sale, setSale] = useState(initialSale);
  const [customerDebt, setCustomerDebt] = useState(
    Number(initialCustomer?.totalDebt ?? 0)
  );
  const [customerProfile, setCustomerProfile] = useState(initialCustomer);
  const [loading, setLoading] = useState(!initialSale);
  const [customerDebtLoading, setCustomerDebtLoading] = useState(false);
  const [customerProfileError, setCustomerProfileError] = useState("");

  const [sharing, setSharing] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [shareError, setShareError] = useState("");
  const [messengerFallbackUrl, setMessengerFallbackUrl] = useState("");

  // =========================================================
  useEffect(() => {
    let active = true;

    const loadCustomerProfile = async (saleData) => {
      const saleCustomer = saleData?.customer || {};
      const matchingRouteCustomer =
        String(routeCustomer?.id) === String(saleCustomer.id)
          ? routeCustomer
          : null;
      const fallbackCustomer = { ...saleCustomer, ...matchingRouteCustomer };
      setCustomerProfile(fallbackCustomer);
      setCustomerProfileError("");

      if (fallbackCustomer.totalDebt != null) {
        setCustomerDebt(Number(fallbackCustomer.totalDebt));
        setCustomerDebtLoading(false);
      }

      if (!saleCustomer.id) {
        setCustomerDebtLoading(false);
        return;
      }

      const needsCustomerLookup =
        fallbackCustomer.totalDebt == null || !fallbackCustomer.address;
      if (!needsCustomerLookup) return;

      setCustomerDebtLoading(true);
      try {
        const response = await getCustomerById(saleCustomer.id);
        if (!active) return;
        const customer = response?.data || response;
        const fullCustomer = { ...fallbackCustomer, ...customer };
        setCustomerProfile(fullCustomer);
        setCustomerDebt(Number(fullCustomer.totalDebt ?? 0));
      } catch (error) {
        if (active) {
          console.error("Error fetching sale customer:", error);
          setCustomerProfileError(
            "Could not refresh customer details. Some balance information may be outdated."
          );
        }
      } finally {
        if (active) setCustomerDebtLoading(false);
      }
    };

    const fetchSale = async () => {
      if (initialSale) {
        setSale(initialSale);
        setLoading(false);
        void loadCustomerProfile(initialSale);
        return;
      }

      setLoading(true);
      setSale(null);
      setCustomerDebt(Number(routeCustomer?.totalDebt ?? 0));
      setCustomerProfile(routeCustomer || null);
      setCustomerDebtLoading(false);
      setCustomerProfileError("");
      setShareStatus("");
      setShareError("");
      setMessengerFallbackUrl("");

      try {
        const res = await saleApi.getSaleById(id);
        const saleData = res.data || res;
        if (!active) return;
        setSale(saleData);
        setLoading(false);
        void loadCustomerProfile(saleData);
      } catch (error) {
        if (active) {
          console.error("Error fetching sale:", error);
          setSale(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    if (id) void fetchSale();
    else setLoading(false);

    return () => {
      active = false;
    };
  }, [id, initialSale, routeCustomer]);

  // =========================================================
  // COPY SCREENSHOT AND OPEN MESSENGER
  // =========================================================

const handleCopyScreenshot = async () => {
  if (!sale || !screenshotRef.current || sharing) return;

  const clipboard = navigator.clipboard;
  const ClipboardItemConstructor = window.ClipboardItem;

  if (
    !clipboard?.write ||
    !ClipboardItemConstructor ||
    !window.isSecureContext
  ) {
    setShareError(
      "Clipboard unavailable. Please use HTTPS or localhost and allow clipboard access."
    );
    setShareStatus("");
    return;
  }

  setSharing(true);
  setShareError("");
  setShareStatus("");
  setMessengerFallbackUrl("");

  const mobileDevice = isMobileDevice();
  let messengerWindow = null;

  try {
    if (!mobileDevice) {
      messengerWindow = window.open("about:blank", "_blank");
      if (messengerWindow) {
        messengerWindow.opener = null;
      }
    }

    // Start screenshot capture
    const screenshotPromise = captureSaleDetails(
      screenshotRef.current
    );

    // IMPORTANT:
    // Pass the Promise<Blob> directly to ClipboardItem.
    // This starts clipboard writing during the user's click,
    // preserving browser user activation.
    const clipboardPromise = clipboard.write([
      new ClipboardItemConstructor({
        "image/png": screenshotPromise,
      }),
    ]);

    await clipboardPromise;

    const messengerUrl = mobileDevice
      ? getMessengerAppUrl(customerProfile || sale.customer)
      : getMessengerUrl(customerProfile || sale.customer);

    if (mobileDevice && !messengerUrl) {
      setShareStatus("វិក្កយបត្រត្រូវបានចម្លងដោយជោគជ័យ!");
      setShareError("សូមបញ្ចូលតំណ Messenger ឬ Facebook profile នៅក្នុងព័ត៌មានអតិថិជន។");
      return;
    }

    if (mobileDevice) {
      setMessengerFallbackUrl(messengerUrl);
      setShareStatus("វិក្កយបត្រត្រូវបានចម្លងដោយជោគជ័យ!");
      window.location.assign(messengerUrl);
    } else if (messengerWindow && !messengerWindow.closed) {
      messengerWindow.location.replace(messengerUrl);
      messengerWindow.focus();

      setShareStatus(
        "វិក្កយបត្រត្រូវបានចម្លងដោយជោគជ័យ!"
      );
    } else {
      setMessengerFallbackUrl(messengerUrl);

      setShareStatus(
        "ទាញយកវិក្កយបត្រជោគជ័យ!"
      );
    }
  } catch (error) {
    console.error("Screenshot / clipboard error:", error);

    if (messengerWindow && !messengerWindow.closed) {
      messengerWindow.close();
    }

    setShareError(
      `Could not copy screenshot: ${error.message || error.name || "Unknown error"}. Check clipboard permission and try again.`
    );
  } finally {
    setSharing(false);
  }
};


  // =========================================================
  // LOADING UI
  // =========================================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-sm text-slate-600">
        <FiLoader
          className="animate-spin text-blue-600"
          size={30}
        />

        <span className="font-medium">
          កំពុងផ្ទុកព័ត៌មានការលក់...
        </span>
      </div>
    );
  }

  // =========================================================
  // SALE NOT FOUND
  // =========================================================

  if (!sale) {
    return (
      <div className="mx-auto w-full max-w-2xl px-3 py-6 sm:px-5">
        <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
          <p className="text-sm font-semibold text-rose-600">
            Sale not found
          </p>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 active:scale-[0.98]"
          >
            <span aria-hidden="true">←</span>
            ថយក្រោយ
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // SALE CALCULATIONS
  // =========================================================

  const total = Number(sale.totalPrice ?? 0);
  const paid = Number(sale.paidAmount ?? 0);
  const debt = Number(sale.debt ?? 0);
  const mobileDevice = isMobileDevice();
  const mobileMessengerUrl = mobileDevice
    ? getMessengerAppUrl(customerProfile || sale.customer)
    : null;

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3 px-3 py-3 sm:px-5 sm:py-4">

      {/* SHARE SUCCESS MESSAGE */}

      {shareStatus && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {shareStatus}

          {messengerFallbackUrl && (
            <a
              href={messengerFallbackUrl}
              target={isMobileDevice() ? undefined : "_blank"}
              rel={isMobileDevice() ? undefined : "noreferrer"}
              className="ml-1 inline-block font-bold underline"
            >
              {isMobileDevice() ? "បើកកម្មវិធី Messenger" : "បើកឆាត"}
            </a>
          )}
        </div>
      )}

      {/* SHARE ERROR MESSAGE */}

      {shareError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <FiAlertCircle className="mt-0.5 shrink-0" />

          <span>{shareError}</span>
        </div>
      )}

      {customerProfileError && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {customerProfileError}
        </div>
      )}

      {/* ===================================================
          SALE DETAILS - SCREENSHOT AREA
      =================================================== */}

      <div
        ref={screenshotRef}
        data-sale-screenshot
        className="space-y-3 rounded-2xl bg-white"
      >

        {/* CUSTOMER INFORMATION */}

        <section className="space-y-2 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm sm:p-4">
          
          <h4 className="break-words text-base font-bold text-blue-600 md:text-xl">
            អ្នកទិញ {customerProfile?.name || sale.customer?.name || ""}
          </h4>

        
          <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-600 tabular-nums sm:text-xs"> 
             លេខវិក្ដយបត្រ INV0000{sale.id}
          </p>


          <p className="text-xs font-bold text-slate-500 tabular-nums sm:text-sm">
            កាលវិច្ឆេទទិញ {new Date(sale.createdAt).toLocaleDateString("en-GB").replaceAll("/", "-")}
          </p>

        </section>

        {/* PRODUCT LIST */}

        <section className="space-y-2 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm sm:p-4">

          <h3 className="text-xs font-bold tracking-wide text-slate-800 sm:text-sm">
            រាយមុខទំនិញលើកនេះ (ចំនួន {sale.items?.length ?? 0})
          </h3>

          <ul className="divide-y divide-slate-200">

            {sale.items?.map((item, idx) => (
              <li
                key={item.id ?? idx}
                className="flex items-center justify-between gap-2 py-2 text-xs text-slate-800 first:pt-1 last:pb-1 sm:text-sm"
              >
                <span className="min-w-0 break-words font-medium text-slate-800">
                  {item.product?.name}
                </span>

                <span className="shrink-0 text-right text-slate-700 tabular-nums">
                  {item.qty} × $
                  {Number(item.price ?? 0).toFixed(2)} = $
                  {Number(item.lineTotal ?? 0).toFixed(2)}
                </span>
              </li>
            ))}

          </ul>
        </section>

        {/* PAYMENT SUMMARY */}

        <section className="space-y-2 rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3 text-xs text-slate-800 shadow-sm sm:p-4 sm:text-sm">

          <p className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-semibold text-slate-700">
              ចំនួនទឹកប្រាក់សរុបទិញលើកនេះ :
            </span>

            <span className="font-semibold text-blue-700 tabular-nums">
              {formatUsdKhrLine(total)}
            </span>
          </p>

          <p className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-semibold text-slate-700">
              បានបង់ការទិញលើកនេះ :
            </span>

            <span className="font-medium text-slate-900 tabular-nums">
              {formatUsdKhrLine(paid)}
            </span>
          </p>

          <p className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-semibold text-slate-700">
              ជំពាក់ការទិញលើកនេះ:
            </span>

            <span className="font-semibold text-gray-700 tabular-nums">
              {formatUsdKhrLine(debt)}
            </span>
          </p>

          <p className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-semibold text-slate-700">
              ជំពាក់ចាស់ៗមិនទាន់សងរួច:
            </span>

            <span className="font-semibold text-gray-700 tabular-nums">
              {formatUsdKhrLine(customerDebt - debt + paid)}
            </span>
          </p>

          <p className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-semibold text-rose-700">
              សរុបទាំងចាស់ថ្មីគិតត្រឹម: {new Date().toLocaleDateString("en-GB").replaceAll("/", "-")}
            </span>

            <span className="font-semibold text-red-700 tabular-nums">
              {formatUsdKhrLine(customerDebt)}
            </span>
          </p>

          {customerDebtLoading && (
            <p className="flex items-center gap-2 border-t border-slate-200 pt-2 text-[11px] text-blue-600">
              <FiLoader className="animate-spin" />
              កំពុងផ្ទុកព័ត៌មានបំណុលចាស់...
            </p>
          )}

          <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-600 tabular-nums sm:text-xs">
            អត្រាប្ដូរប្រាក់មធ្យម : {USD_TO_KHR_RATE} (1$ ≈{" "} 
            {USD_TO_KHR_RATE.toLocaleString()} ៛)
          </p>

          <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-600 tabular-nums sm:text-xs">
            រាល់ការបង់ប្រាក់យឺយ៉ាវ នឹងត្រូវបានពិន័យ 0.5$ ឬ 5% នៃចំនួនប្រាក់ជំពាក់សរុប!
          </p>


        </section>
      </div>

      {/* ===================================================
          ACTION BUTTONS
      =================================================== */}

      <div className="sticky bottom-0 z-10 flex w-full items-stretch gap-2 border-t border-slate-200 bg-white/95 py-3 backdrop-blur-sm">

        {/* BACK BUTTON */}

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-3 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-200 active:scale-[0.98]"
        >
          <span className="text-lg leading-none" aria-hidden="true">
            ←
          </span>

          <span>
            ថយក្រោយ
          </span>
        </button>

        {/* MESSENGER BUTTON */}

        {mobileDevice && mobileMessengerUrl ? (
          <button
            type="button"
            onClick={handleCopyScreenshot}
            disabled={sharing || customerDebtLoading}
            aria-label="បើក Messenger និងផ្ញើវិក្កយបត្រ"
            className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-3 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
          >
            <FaFacebookMessenger className="shrink-0 text-lg" />
            <span className="truncate text-center">ផ្ញើរវិក្កយបត្រ</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCopyScreenshot}
            disabled={sharing || customerDebtLoading}
            className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-3 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
          >
            {sharing || customerDebtLoading ? (
              <FiLoader className="shrink-0 animate-spin text-lg" />
            ) : (
              <FaFacebookMessenger className="shrink-0 text-lg" />
            )}

            <span className="truncate text-center">
              {sharing
                ? "កំពុងដំណើរការ.."
                : customerDebtLoading
                  ? "Loading..."
                  : "ផ្ញើរវិក្កយបត្រ"}
            </span>
          </button>
        )}

      </div>
    </div>
  );
}
