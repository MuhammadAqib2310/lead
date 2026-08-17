"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function LandingNav() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) setLoggedIn(true);
  }, []);

  return (
    <div className="flex gap-3">
      {loggedIn ? (
        <button
          onClick={() => router.push("/dashboard")}
          className="px-4 py-2 bg-blue-400 text-blue-950 rounded-lg font-semibold hover:bg-blue-300 transition-colors text-sm"
        >
          Go to Dashboard →
        </button>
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
