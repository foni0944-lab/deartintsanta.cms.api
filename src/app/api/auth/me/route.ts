import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const mockEmail = process.env.MOCK_EMAIL ?? "";

export async function GET() {
  const cookieStore = await cookies();
  const isAuthenticated = cookieStore.get("mock-auth")?.value === "true";

  if (!isAuthenticated) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: "mock-user-id",
      email: mockEmail,
    },
    profile: {
      id: "mock-user-id",
      email: mockEmail,
      full_name: "Admin",
      avatar_url: null,
      role: "admin",
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
    },
  });
}
