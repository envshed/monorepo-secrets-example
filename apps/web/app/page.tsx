export default async function Page() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    return (
      <main>
        <h1>monorepo-secrets-example</h1>
        <p style={{ color: "#b00020" }}>
          <strong>NEXT_PUBLIC_API_URL is not set.</strong> Copy{" "}
          <code>apps/web/.env.local.example</code> to{" "}
          <code>apps/web/.env.local</code> (or run <code>envshed pull</code> at the
          repo root).
        </p>
      </main>
    );
  }

  let health: unknown = null;
  let error: string | null = null;
  try {
    const res = await fetch(`${apiUrl}/health`, { cache: "no-store" });
    health = await res.json();
  } catch (err) {
    error = (err as Error).message;
  }

  return (
    <main>
      <h1>monorepo-secrets-example</h1>
      <p>
        Each package reads its own env. <code>apps/web</code> only knows{" "}
        <code>NEXT_PUBLIC_API_URL</code>; secrets like{" "}
        <code>DATABASE_URL</code> never enter this bundle.
      </p>

      <section>
        <h2>apps/web reads</h2>
        <pre style={{ background: "#f5f5f5", padding: "1rem", borderRadius: 6 }}>
          NEXT_PUBLIC_API_URL = {apiUrl}
        </pre>
      </section>

      <section>
        <h2>apps/api response (/health)</h2>
        {error ? (
          <p style={{ color: "#b00020" }}>
            Could not reach api at {apiUrl}: {error}. Start it with{" "}
            <code>pnpm dev</code> at the repo root.
          </p>
        ) : (
          <pre style={{ background: "#f5f5f5", padding: "1rem", borderRadius: 6 }}>
            {JSON.stringify(health, null, 2)}
          </pre>
        )}
      </section>

      <p style={{ marginTop: "2rem", color: "#555" }}>
        Full walkthrough:{" "}
        <a href="https://envshed.com/guides/monorepo-secrets">
          Monorepo env vars: the pattern that scales across pnpm, Turborepo, and Nx
        </a>
      </p>
    </main>
  );
}
