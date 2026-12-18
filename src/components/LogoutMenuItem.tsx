"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SaysoLoader } from "@/components/SaysoLoader";

const authApiPath =
  process.env.NEXT_PUBLIC_KINDE_AUTH_API_PATH?.replace(/\/$/, "") || "/api/auth";

export function LogoutMenuItem() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    window.location.assign(`${authApiPath}/logout`);
  };

  return (
    <>
      {isLoggingOut && <SaysoLoader message="Logging out…" fullScreen />}
      <DropdownMenuItem
        className="cursor-pointer text-red-600 focus:text-red-600"
        disabled={isLoggingOut}
        onSelect={(e) => {
          e.preventDefault();
          handleLogout();
        }}
      >
        {isLoggingOut ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Logging out…
          </>
        ) : (
          "Logout"
        )}
      </DropdownMenuItem>
    </>
  );
}