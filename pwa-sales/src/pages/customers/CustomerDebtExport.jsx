import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FiDownload, FiFileText, FiLoader } from "react-icons/fi";
import notoSansKhmerFontUrl from "../../assets/fonts/NotoSansKhmer-Regular.ttf?url";
import { getAllCustomers } from "../../api/customerApi";
import { createCustomerDebtWorkbook } from "../../utils/customerDebtWorkbook";
import { formatKHR, khrFromUsd } from "../../utils/formatAmount";

const columns = ["រោងចក្រ", "ឈ្មោះ", "សរុប(USD)", "សរុប (KHR)", "ចំណាំ"];
const preferredCompanyOrder = ["អ៊ិនជា", "ស៊ីបុង", "បាយ័ន", "វីនខេម"];
const preferredCompanyRanks = new Map(
  preferredCompanyOrder.map((company, index) => [company, index])
);
const khmerMonths = [
  "មករា",
  "កុម្ភៈ",
  "មីនា",
  "មេសា",
  "ឧសភា",
  "មិថុនា",
  "កក្កដា",
  "សីហា",
  "កញ្ញា",
  "តុលា",
  "វិច្ឆិកា",
  "ធ្នូ",
];

function getPrintExportBaseName(date = new Date()) {
  const monthName = khmerMonths[date.getMonth()];
  const year = date.getFullYear();
  return `បោះពុម្ព ${monthName} ${year}`;
}

function getMobileShareContext() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const isWebView =
    typeof window !== "undefined" &&
    (/\bwv\b|WebView/i.test(ua) ||
      (/iPhone|iPad|iPod/i.test(ua) && !/Safari/i.test(ua)) ||
      window.ReactNativeWebView !== undefined);

  return { isMobile, isWebView };
}

function normalized(value) {
  return String(value || "").trim();
}

function compareText(left, right) {
  return left.localeCompare(right, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPrintableReport(companyGroups, reportTitle = getPrintExportBaseName()) {
  const sections = companyGroups.map(({ name, customers }, index) => {
    const rows = customers.map((customer) => {
      const debt = Number(customer.totalDebt);
      return `<tr>
        <td>${escapeHtml(normalized(customer.company) || "មិនមាន")}</td>
        <td class="customer-name">${escapeHtml(customer.name)}</td>
        <td class="amount">${debt.toFixed(2)}</td>
        <td class="amount">${formatKHR(khrFromUsd(debt))}</td>
        <td></td>
      </tr>`;
    }).join("");

    return `<section class="company-page${index > 0 ? " next-company" : ""}">
      <table>
        <colgroup>
          <col style="width:18%">
          <col style="width:26%">
          <col style="width:15%">
          <col style="width:18%">
          <col style="width:23%">
        </colgroup>
        <thead style="display: table-header-group !important">
          <tr class="company-heading"><th colspan="5">រោងចក្រ: ${escapeHtml(name)}</th></tr>
          <tr class="column-heading">${columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("")}</tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
  }).join("");

  return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(reportTitle)}</title>
        <style>
          @font-face {
            font-family: "Noto Sans Khmer";
            src: url("${notoSansKhmerFontUrl}") format("truetype");
            font-weight: 400;
          }
          @page { size: A4 portrait; margin: 0; }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            color: #222;
            font-family: "Noto Sans Khmer", "Khmer OS System", sans-serif;
            font-size: 9pt;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .company-page.next-company {
            break-before: page;
            page-break-before: always;
          }
          .company-page { padding: 8mm; }
          h1 {
            margin: 0 0 2mm;
            font-size: 12pt;
            font-weight: 400;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            break-inside: auto;
            page-break-inside: auto;
          }
          thead { display: table-header-group !important; }
          tbody { display: table-row-group; }
          th, td {
            border: 0.2mm solid #aeb8bf;
            padding: 1mm;
            line-height: 1.1;
            text-align: left;
            vertical-align: middle;
            overflow-wrap: anywhere;
          }
          thead th {
            background: #14b8a6;
            color: #fff;
            font-size: 12pt;
            font-weight: 400;
          }
          thead .company-heading th {
            background: #e6f4f1;
            color: #222;
            font-size: 12pt;
          }
          tbody tr { break-inside: avoid; page-break-inside: avoid; }
          tbody td { height: 6mm; font-size: 13pt; }
          tbody td.customer-name {
            font-size: 13pt;
            line-height: 1.05;
          }
          tbody td.amount { text-align: right; white-space: nowrap; }
        </style>
      </head>
      <body>
        ${sections}
      </body>
    </html>`;
}

function downloadFile(contents, filename, contentType) {
  const url = URL.createObjectURL(new Blob([contents], { type: contentType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CustomerDebtExport() {
  const [selectedCompanies, setSelectedCompanies] = useState(null);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState(null);
  const [pdfExportError, setPdfExportError] = useState("");
  const {
    data: customers = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["customers"],
    queryFn: getAllCustomers,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const indebtedCustomers = useMemo(
    () => customers.filter((customer) => Number(customer.totalDebt) > 0),
    [customers]
  );
  const companies = useMemo(
    () => [...new Set(indebtedCustomers.map((customer) => normalized(customer.company)).filter(Boolean))]
      .sort((left, right) =>
        (preferredCompanyRanks.get(left) ?? Number.MAX_SAFE_INTEGER) -
          (preferredCompanyRanks.get(right) ?? Number.MAX_SAFE_INTEGER) ||
        compareText(left, right)
      ),
    [indebtedCustomers]
  );
  const companyOptions = useMemo(
    () => [
      { key: "none", label: "ខាងក្រៅ" },
      ...companies.map((company) => ({ key: `company:${company}`, label: company })),
    ],
    [companies]
  );
  const allCompaniesSelected = selectedCompanies === null ||
    (companyOptions.length > 0 && companyOptions.every(({ key }) => selectedCompanies.has(key)));
  const selectedCompanyCount = allCompaniesSelected
    ? companyOptions.length
    : companyOptions.filter(({ key }) => selectedCompanies.has(key)).length;

  const toggleCompany = (key, checked) => {
    setSelectedCompanies((current) => {
      const next = current === null
        ? new Set(companyOptions.map((option) => option.key))
        : new Set(current);
      if (checked) next.add(key);
      else next.delete(key);

      return companyOptions.every((option) => next.has(option.key)) ? null : next;
    });
  };

  const companyGroups = useMemo(() => {
    const filtered = indebtedCustomers.filter((customer) => {
      const company = normalized(customer.company);
      const companyKey = company ? `company:${company}` : "none";
      return selectedCompanies === null || selectedCompanies.has(companyKey);
    });
    const groups = new Map();

    filtered.forEach((customer) => {
      const companyName = normalized(customer.company) || "Unassigned company";
      if (!groups.has(companyName)) groups.set(companyName, []);
      groups.get(companyName).push(customer);
    });

    return [...groups.entries()]
      .sort(([left], [right]) => compareText(left, right))
      .map(([name, groupCustomers]) => ({
        name,
        customers: groupCustomers.sort((left, right) =>
          compareText(
            normalized(left.customerGroup) || "Unassigned group",
            normalized(right.customerGroup) || "Unassigned group"
          ) || compareText(left.name || "", right.name || "")
        ),
      }));
  }, [selectedCompanies, indebtedCustomers]);

  const companyCustomers = companyGroups.flatMap((group) => group.customers);
  const allCustomersSelected = companyCustomers.length > 0 &&
    companyCustomers.every((customer) =>
      selectedCustomerIds === null || selectedCustomerIds.has(customer.id)
    );
  const exportGroups = useMemo(
    () => companyGroups
      .map((group) => ({
        ...group,
        customers: group.customers.filter((customer) =>
          selectedCustomerIds === null || selectedCustomerIds.has(customer.id)
        ),
      }))
      .filter((group) => group.customers.length > 0),
    [companyGroups, selectedCustomerIds]
  );
  const exportCustomers = exportGroups.flatMap((group) => group.customers);

  const toggleCustomer = (customerId, checked) => {
    setSelectedCustomerIds((current) => {
      const next = current === null
        ? new Set(indebtedCustomers.map((customer) => customer.id))
        : new Set(current);
      if (checked) next.add(customerId);
      else next.delete(customerId);
      return indebtedCustomers.every((customer) => next.has(customer.id)) ? null : next;
    });
  };

  const toggleAllCompanyCustomers = (checked) => {
    setSelectedCustomerIds((current) => {
      const next = current === null
        ? new Set(indebtedCustomers.map((customer) => customer.id))
        : new Set(current);
      companyCustomers.forEach((customer) => {
        if (checked) next.add(customer.id);
        else next.delete(customer.id);
      });
      return indebtedCustomers.every((customer) => next.has(customer.id)) ? null : next;
    });
  };

  const exportExcel = () => {
    const baseName = getPrintExportBaseName();
    const workbook = createCustomerDebtWorkbook(exportCustomers);
    downloadFile(
      workbook,
      `${baseName}.xlsx`,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
  };

  const exportPdf = () => {
    setPdfExportError("");
    const reportTitle = getPrintExportBaseName();
    const { isMobile, isWebView } = getMobileShareContext();
    const previousTitle = document.title;

    const restoreTitle = () => {
      document.title = previousTitle;
    };

    let printWindow;
    try {
      document.title = reportTitle;
      printWindow = window.open("", "_blank");
      if (!printWindow) {
        throw new Error("The browser blocked the print window");
      }
      printWindow.document.open();
      printWindow.document.write(buildPrintableReport(exportGroups, reportTitle));
      printWindow.document.title = reportTitle;
      printWindow.document.close();

      printWindow.addEventListener(
        "afterprint",
        () => {
          restoreTitle();
          printWindow.close();
        },
        { once: true }
      );

      const printWhenReady = () => {
        printWindow.document.fonts.ready.then(() => {
          if (printWindow.closed) {
            restoreTitle();
            return;
          }
          printWindow.document.title = reportTitle;
          printWindow.focus();
          printWindow.print();
          window.setTimeout(restoreTitle, 1500);
        }).catch((error) => {
          restoreTitle();
          console.error("Could not load Khmer font for customer debt PDF", error);
          printWindow.close();
          setPdfExportError("Could not load the Khmer font. Please try again.");
        });
      };

      if (printWindow.document.readyState === "complete") {
        printWhenReady();
      } else {
        printWindow.addEventListener("load", printWhenReady, { once: true });
      }
    } catch (error) {
      restoreTitle();
      printWindow?.close();
      console.error("Could not open customer debt print view", error);
      setPdfExportError(
        isMobile || isWebView
          ? "Mobile browser/app blocked the print sheet. Allow pop-ups, open in Chrome/Safari, or use Excel export."
          : "Could not open the print view. Allow pop-ups and try again."
      );
    }
  };

  const totalDebt = exportCustomers.reduce(
    (total, customer) => total + Number(customer.totalDebt),
    0
  );

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div>
        {/* <h1 className="text-xl font-bold text-slate-900">បោះពុម្ព</h1> */}
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <fieldset className="min-w-0 text-sm text-slate-700">
          <legend className="mb-1.5 font-medium">ជ្រើសរើសរោងចក្រដើម្បីបោះពុម្ព</legend>
          <div className="flex w-full flex-nowrap items-center gap-4 overflow-x-auto overflow-y-hidden rounded-lg border border-slate-300 p-3">
            <label className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold">
              <input
                type="checkbox"
                checked={allCompaniesSelected}
                onChange={(event) => setSelectedCompanies(event.target.checked ? null : new Set())}
                className="w-4 accent-indigo-600"
              />
              គ្រប់ផ្នែក
            </label>
            {companyOptions.map(({ key, label }) => (
              <label key={key} className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={selectedCompanies === null || selectedCompanies.has(key)}
                  onChange={(event) => toggleCompany(key, event.target.checked)}
                  className="h-4 w-4 shrink-0 accent-indigo-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={allCustomersSelected}
            onChange={(event) => toggleAllCompanyCustomers(event.target.checked)}
            disabled={companyCustomers.length === 0}
            className="h-4 w-4 accent-indigo-600"
          />
          ជ្រើសរើសអតិថិជនទាំងអស់ ({companyCustomers.length})
        </label>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>
              បានជ្រើសរើស {selectedCompanyCount} / {companyOptions.length}
            </span>
            <span>
              អតិថិជនជ្រើសរើស {exportCustomers.length} / {companyCustomers.length}
            </span>
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-sm font-medium text-indigo-900">
              {exportCustomers.length}នាក់ សរុប: ${totalDebt.toFixed(2)}
            </span>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={exportPdf}
              disabled={exportCustomers.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiFileText aria-hidden="true" />
              ចម្លង PDF
            </button>
            <button
              type="button"
              onClick={exportExcel}
              disabled={exportCustomers.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiDownload aria-hidden="true" />
              ចម្លង Excel
            </button>
          </div>
        </div>

        {pdfExportError && (
          <p role="alert" className="text-sm text-red-700">
            {pdfExportError}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10 text-slate-600">
          <FiLoader className="mr-2 animate-spin" size={22} />
          កំពុងផ្ទុកទិន្នន័យអតិថិជន...
        </div>
      ) : isError ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <p>មិនអាចទាញយកទិន្នន័យបានទេ</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-semibold underline">
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : companyGroups.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          មិនមានទិន្នន័យអតិថិជនដែលមានបំណុលនៅឡើយទេ
        </p>
      ) : (
        companyGroups.map(({ name, customers: groupCustomers }) => (
          <div key={name} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <h2 className="bg-slate-100 px-4 py-3 font-semibold text-slate-800">
              {name}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    {columns.map((column) => (
                      <th key={column} className="px-4 py-2 font-medium">{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groupCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td className="px-4 py-2">{normalized(customer.company) || "Unassigned company"}</td>
                      <td className="px-4 py-2">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={
                              selectedCustomerIds === null ||
                              selectedCustomerIds.has(customer.id)
                            }
                            onChange={(event) =>
                              toggleCustomer(customer.id, event.target.checked)
                            }
                            aria-label={`Include ${customer.name} in export`}
                            className="h-4 w-4 shrink-0 accent-indigo-600"
                          />
                          <span>{customer.name}</span>
                        </label>
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">${Number(customer.totalDebt).toFixed(2)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {formatKHR(khrFromUsd(customer.totalDebt))}
                      </td>
                      <td className="px-4 py-2" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </section>
  );
}