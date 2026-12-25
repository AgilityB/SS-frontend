# Lazy UI chunks

Chart components are loaded by client-side boundaries at their actual feature entry points. Keep Recharts imports inside chart implementation modules, not in shared shells or barrel files. Wallet and payment QR codes reserve the exact SVG dimensions while the renderer loads. Printable invoices deliberately retain the synchronous rendering path: a print action must not omit a still-loading QR code.

The admin dashboard only mounts each tab's lazy panel after the role hint and the tab selection are present. This is an optimization, not an authorization boundary. Backend checks are unchanged. Independent admin routes are outside this dashboard-tab change.

If the upstream production build is green, compare client chunks using the exact same branch base, environment and Next build settings; confirm non-chart/QR routes do not request the corresponding chunks, and exercise tabs/QRs in a production browser with cache disabled. No production bundle size or layout-shift result is claimed without that run.
