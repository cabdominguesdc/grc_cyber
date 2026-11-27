"use server"

import { signIn } from "../../../auth"
import { AuthError } from "next-auth"

export async function loginAction(
  _prevState: { error: string } | null,
  formData: FormData
): Promise<{ error: string } | null> {
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  if (!email || !password) {
    return { error: "Email e password são obrigatórios." }
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/dashboard",
    })
  } catch (error) {
    // NEXT_REDIRECT is not an AuthError — must be rethrown so Next.js processes it
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Credenciais inválidas. Verifique o email e password." }
        default:
          return { error: `Erro de autenticação: ${error.type}` }
      }
    }
    throw error
  }

  return null
}
