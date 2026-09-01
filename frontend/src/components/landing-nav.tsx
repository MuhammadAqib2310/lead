"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function LandingNav() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const token = localStorage.getItem("access_token");
      if (token) setLoggedIn(true);
    } catch {
      // ignore
    }
  }, []);

  // Always show login/register until mounted on client
  if (!mounted) {
    return (
      <div className="flex gap-3">
        <Link href="/login" className="px-4 py-2 rounded-lg hover:bg-white/10 transition-colors text-sm">
          Login
        </Link>
        <Link href="/register" className="px-4 py-2 bg-blue-400 text-blue-950 rounded-lg font-semibold hover:bg-blue-300 transition-colors text-sm">
          Start Free →
        </Link>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      {loggedIn ? (
        <Link
          href="/dashboard"
          className="px-4 py-2 bg-blue-400 text-blue-950 rounded-lg font-semibold hover:bg-blue-300 transition-colors text-sm"
        >
          Go to Dashboard →
        </Link>
      ) : (
        <>
          <Link href="/login" className="px-4 py-2 rounded-lg hover:bg-white/10 transition-colors text-sm">
            Login
          </Link>
          <Link href="/register" className="px-4 py-2 bg-blue-400 text-blue-950 rounded-lg font-semibold hover:bg-blue-300 transition-colors text-sm">
            Start Free →
          </Link>
        </>
      )}
    </div>
  );
}
