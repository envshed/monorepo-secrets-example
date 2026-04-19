export function readEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.length === 0) {
    throw new Error(
      `[@acme/auth] Missing required env var ${name}. See .env.example or run 'envshed pull'.`,
    );
  }
  return value;
}
