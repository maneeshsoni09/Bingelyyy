"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { Sparkles, ArrowRight } from "lucide-react";

export default function Navbar() {
  const supabase = createClient();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getSession = async () => {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      setSession(currentSession);
      setLoading(false);
    };
    getSession();
  }, [supabase]);

  return (
    <header className="absolute top-0 left-0 right-0 z-50 bg-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 sm:h-24">
          {/* Logo Text */}
          <Link href="/" className="flex items-center group">
            <span className="font-storyline text-4xl sm:text-5xl font-normal tracking-wide text-white hover:text-[#00F5D4] transition-colors duration-200">
              Bingelyyy
            </span>
          </Link>

          {/* CTA */}
          <div className="flex items-center gap-4">
            {!loading && session ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full text-xs sm:text-sm font-black bg-gradient-to-r from-[#00BBF9] to-[#9B5DE5] text-white hover:shadow-[0_0_20px_rgba(0,187,249,0.4)] hover:scale-105 transition-all duration-200"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full text-xs sm:text-sm font-black bg-[#FEE440] text-gray-950 hover:bg-[#ffe75c] hover:shadow-[0_0_20px_rgba(254,228,64,0.3)] hover:scale-105 transition-all duration-200"
              >
                Continue with Google
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

