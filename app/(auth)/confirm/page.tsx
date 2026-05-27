import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Handles the email confirmation redirect from Supabase Auth.
// Supabase appends ?code=... to the redirect URL — this page exchanges it
// for a session and sends the user to onboarding.
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; error?: string; error_description?: string }>;
}) {
  const params = await searchParams;

  if (params.error) {
    return (
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Confirmation failed</h2>
        <p className="text-sm text-red-600">{params.error_description ?? params.error}</p>
      </div>
    );
  }

  if (params.code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);

    if (!error) {
      redirect("/dashboard");
    }

    return (
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h2>
        <p className="text-sm text-red-600">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="text-center">
      <h2 className="text-xl font-semibold text-gray-900 mb-2">Invalid confirmation link</h2>
      <p className="text-sm text-gray-500">
        This link is missing a confirmation code. Please check your email for the correct link.
      </p>
    </div>
  );
}
