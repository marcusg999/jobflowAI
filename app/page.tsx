import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white flex flex-col items-center justify-center px-4 text-center">
      <h1 className="text-5xl font-bold text-gray-900 tracking-tight">
        JobFlow <span className="text-blue-600">AI</span>
      </h1>
      <p className="mt-4 text-lg text-gray-500 max-w-md">
        Upload your resume. We find jobs, score them against your profile, and
        generate tailored applications — ready to send.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/signup"
          className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          Get started free
        </Link>
        <Link
          href="/login"
          className="bg-white text-gray-700 border border-gray-300 px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
