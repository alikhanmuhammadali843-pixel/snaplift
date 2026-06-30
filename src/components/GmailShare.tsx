"use client";

import { useState, useCallback } from "react";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import { GOOGLE_CLIENT_ID } from "@/lib/constants";

interface GmailShareInnerProps {
  text: string;
}

function GmailShareInner({ text }: GmailShareInnerProps) {
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);

  const handleSuccess = useCallback(async (tokenResponse: { access_token: string }) => {
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
      });
      const data = await res.json();
      if (data.email) {
        setUser({ email: data.email, name: data.given_name || data.name || "" });
      }
    } catch {
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&body=${encodeURIComponent(text)}`;
      window.open(gmailUrl, "_blank", "noopener,noreferrer");
    }
  }, [text]);

  const login = useGoogleLogin({
    onSuccess: handleSuccess,
    onError: () => {
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&body=${encodeURIComponent(text)}`;
      window.open(gmailUrl, "_blank", "noopener,noreferrer");
    },
    scope: "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile",
  });

  const handleClick = useCallback(() => {
    if (user) {
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&body=${encodeURIComponent(text)}`;
      window.open(gmailUrl, "_blank", "noopener,noreferrer");
    } else {
      login();
    }
  }, [user, text, login]);

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleClick}
        className="flex items-center gap-2 rounded-xl bg-[#EA4335] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shadow-sm"
        title={user ? `Connected as ${user.email}` : "Sign in with Google"}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 010 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.691 2.28 24 3.434 24 5.457z"/>
        </svg>
        Gmail
      </button>
      {user && (
        <span className="text-[11px] text-fg-muted flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          {user.email}
        </span>
      )}
    </div>
  );
}

export default function GmailShare(props: GmailShareInnerProps) {
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="flex flex-col gap-2">
        <a
          href={`https://mail.google.com/mail/?view=cm&fs=1&body=${encodeURIComponent(props.text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-xl bg-[#EA4335] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shadow-sm"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
            <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 010 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.691 2.28 24 3.434 24 5.457z"/>
          </svg>
          Gmail
        </a>
        <span className="text-[11px] text-fg-muted">Configure Google Client ID in .env.local to enable Sign in with Google</span>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <GmailShareInner text={props.text} />
    </GoogleOAuthProvider>
  );
}
