function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Environment variable "${name}" is required but not set`)
  return value
}

export const env = {
  DATABASE_URL: requireEnv("DATABASE_URL"),
  NODE_ENV: (process.env.NODE_ENV ?? "development") as "development" | "production" | "test",
} as const
