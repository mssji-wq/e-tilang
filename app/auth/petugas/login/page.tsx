"use client"

import type React from "react"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ShieldCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function PetugasLoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    console.log("[v0] Attempting petugas login for:", email) // <CHANGE> Added debug logging

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        console.error("[v0] Sign in error:", signInError) // <CHANGE> Added debug logging
        if (signInError.message === "Invalid login credentials") {
          throw new Error("Email atau password salah")
        }
        throw signInError
      }

      if (data.user) {
        console.log("[v0] User logged in:", data.user.id, "role:", data.user.user_metadata?.role) // <CHANGE> Added debug logging
        const roleFromMetadata = data.user.user_metadata?.role

        if (roleFromMetadata) {
          if (roleFromMetadata !== "petugas") {
            console.log("[v0] User has wrong role, signing out") // <CHANGE> Added debug logging
            await supabase.auth.signOut()
            setError("Akun ini bukan akun petugas. Silakan gunakan portal masyarakat.")
            return
          }
        } else {
          // <CHANGE> Improved fallback to profiles table with better error handling
          console.log("[v0] No role in metadata, checking profiles table") // <CHANGE> Added debug logging
          try {
            const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", data.user.id).single()

            if (profileError) {
              console.error("[v0] Profile check error:", profileError) // <CHANGE> Added debug logging
            }

            if (profile && profile.role !== "petugas") {
              console.log("[v0] Profile has wrong role, signing out") // <CHANGE> Added debug logging
              await supabase.auth.signOut()
              setError("Akun ini bukan akun petugas. Silakan gunakan portal masyarakat.")
              return
            }
          } catch (profileErr) {
            console.error("[v0] Profile check failed:", profileErr) // <CHANGE> Added debug logging
            // Continue login even if profile check fails
          }
        }
      }

      toast({
        title: "Login berhasil",
        description: "Selamat datang kembali!",
      })

      console.log("[v0] Redirecting to petugas dashboard") // <CHANGE> Added debug logging
      router.replace("/petugas/dashboard")
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Terjadi kesalahan saat login"
      console.error("[v0] Login error:", errorMessage) // <CHANGE> Added debug logging
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-slate-50 to-blue-100 p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-600">
            <ShieldCheck className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-blue-900">E-Tilang</h1>
          <p className="mt-2 text-gray-600">Portal Petugas</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Login Petugas</CardTitle>
            <CardDescription>Masuk ke sistem untuk mengelola tilang</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin}>
              <div className="flex flex-col gap-6">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="petugas@etilang.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Memproses..." : "Login"}
                </Button>
              </div>
              <div className="mt-4 text-center text-sm">
                <Link href="/auth/user/login" className="text-gray-600 underline-offset-4 hover:underline">
                  Login sebagai Masyarakat
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
