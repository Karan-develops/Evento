"use client";

import { signOut } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        await signOut();
        router.push("/sign-in");
        router.refresh();
      }}
      className="rounded-xl cursor-pointer bg-red-900/50 border border-red-700 text-white px-5 py-2.5 hover:bg-red-700/50"
    >
      Sign out
    </button>
  );
}
