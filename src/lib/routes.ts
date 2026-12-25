/**
 * Detail pages use a query string (?id=) instead of /[id] segments so the app can be
 * exported as a static site (GitHub Pages) while records live in the browser.
 */
export const routes = {
  application: (id: string) => `/admissions/applications/view?id=${encodeURIComponent(id)}`,
  editApplication: (id: string) => `/admissions/applications/edit?id=${encodeURIComponent(id)}`,
  child: (id: string) => `/children/view?id=${encodeURIComponent(id)}`,
  editChild: (id: string) => `/children/edit?id=${encodeURIComponent(id)}`,
  invoice: (id: string) => `/billing/invoice?id=${encodeURIComponent(id)}`,
  receipt: (invoiceId: string, paymentId: string) =>
    `/billing/receipt?invoice=${encodeURIComponent(invoiceId)}&payment=${encodeURIComponent(paymentId)}`,
  incident: (id: string) => `/incidents/view?id=${encodeURIComponent(id)}`,
  editStaff: (id: string) => `/staff/edit?id=${encodeURIComponent(id)}`,
};

/** Prefix for files in /public (plain <img> tags do not get the basePath automatically). */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
