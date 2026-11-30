// Required by Next.js. The public pages are plain HTML in /public; this layout only wraps API-free React pages (none yet).
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
