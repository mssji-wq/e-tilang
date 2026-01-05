import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

export async function POST() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!serviceRoleKey) {
      return NextResponse.json(
        { 
          error: "Server configuration error: Missing SUPABASE_SERVICE_ROLE_KEY. Please add this to your environment variables." 
        }, 
        { status: 500 }
      )
    }

    // Use service role key to create admin client
    const supabaseAdmin = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Create petugas user using admin API
    const { data: user, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: "petugas@etilang.com",
      password: "root", // updated password to 'root' as requested
      email_confirm: true,
      user_metadata: {
        role: "petugas",
        full_name: "Petugas Lapangan", // updated display name
        nip: "198501012010011001", // added sample NIP
      },
    })

    if (createError) {
      // If user already exists, try to update password
      if (createError.message.includes("already been registered")) {
        // Get user by email
        const { data: users } = await supabaseAdmin.auth.admin.listUsers()
        const existingUser = users?.users?.find((u) => u.email === "petugas@etilang.com")

        if (existingUser) {
          // Update password
          const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existingUser.id, {
            password: "root", // ensured password is 'root' for existing user
            email_confirm: true,
            user_metadata: {
              role: "petugas",
              full_name: "Petugas Lapangan",
              nip: "198501012010011001",
            },
          })

          if (updateError) {
            return NextResponse.json({ error: updateError.message }, { status: 400 })
          }

          // Update or create profile
          const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
            id: existingUser.id,
            nik: "198501012010011001", // using NIP as NIK for consistency in profiles
            full_name: "Petugas Lapangan",
            phone: "081234567890",
            role: "petugas",
            updated_at: new Date().toISOString(),
          })

          if (profileError) {
            console.error("Profile error:", profileError)
          }

          return NextResponse.json({
            success: true,
            message: "Petugas account updated",
            email: "petugas@etilang.com",
            password: "root", // updated response message
          })
        }
      }
      return NextResponse.json({ error: createError.message }, { status: 400 })
    }

    // Create profile for new user
    if (user?.user) {
      const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
        id: user.user.id,
        nik: "198501012010011001", // updated sample NIK
        full_name: "Petugas Lapangan",
        phone: "081234567890",
        role: "petugas",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (profileError) {
        console.error("Profile error:", profileError)
      }
    }

    return NextResponse.json({
      success: true,
      message: "Petugas account created",
      email: "petugas@etilang.com",
      password: "root", // updated response message
    })
  } catch (error) {
    console.error("Setup error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
