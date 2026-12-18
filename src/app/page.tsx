
import { Component } from "@/components/component";
import { PollProvider } from "@/context/PollContext";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";

export default async function Home({
  searchParams,
}: {
  searchParams?: { iss?: string };
}) {
  const { isAuthenticated } = getKindeServerSession();

  if (searchParams?.iss && (await isAuthenticated())) {
    redirect("/registrationCallback");
  }

  return (
    <PollProvider>
      <Component />
    </PollProvider>
  );
}

