export const metadata = {
  title: 'Faetre Release Planner',
  description: 'Notion-style board, timeline, and calendar for releases.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="sticky top-0 z-40 border-b border-neutral-800 bg-black/30 backdrop-blur">
          <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 rounded-md bg-emerald-500/20 border border-emerald-400/40 grid place-items-center">
                <div className="h-3 w-3 rounded-sm bg-emerald-400" />
              </div>
              <span className="font-semibold tracking-wide">Faetre Release Planner</span>
            </div>
            <div className="text-xs text-neutral-400">Board • Timeline • Calendar</div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
