// Root layout: wraps every page
export const metadata = { title: 'Transcriber SaaS' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <h1>Transcriber SaaS</h1>
          <nav>
            <a href="/">Home</a> | <a href="/transcribe">Transcribe</a> | <a href="/pricing">Pricing</a> | <a href="/login">Login</a>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
};