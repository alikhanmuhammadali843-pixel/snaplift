import { NextRequest, NextResponse } from "next/server";
import { createToken } from "@/lib/admin-auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

const ADMIN_EMAIL = () => process.env.ADMIN_EMAIL || "alikhanmuhammadali843@gmail.com";

let passwordHash: string | null = null;

function getHash(): string | null {
  if (passwordHash) return passwordHash;
  const raw = process.env.ADMIN_PASSWORD;
  if (!raw) return null;
  const maybeHashed = raw.includes(":");
  passwordHash = maybeHashed ? raw : hashPassword(raw);
  return passwordHash;
}

export async function POST(request: NextRequest) {
  try {
    const hash = getHash();
    if (!hash) {
      return NextResponse.json({ success: false, message: "Admin password not configured" }, { status: 500 });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = checkRateLimit(`login:${ip}`);
    if (!rl.allowed) {
      return NextResponse.json({ success: false, message: "Too many attempts. Try again later." }, { status: 429 });
    }

    const { email, password } = await request.json();
    const addr = ADMIN_EMAIL();

    if (!email || !password) {
      return NextResponse.json({ success: false, message: "Email and password are required" }, { status: 400 });
    }

    if ((email as string).trim().toLowerCase() !== addr || !verifyPassword(password, hash)) {
      return NextResponse.json({ success: false, message: "Invalid email or password" }, { status: 401 });
    }

    resetRateLimit(`login:${ip}`);

    const token = await createToken(addr);
    const response = NextResponse.json({ success: true, email: addr });
    response.cookies.set("admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });
    return response;
  } catch {
    return NextResponse.json({ success: false, message: "Login failed" }, { status: 500 });
  }
}
