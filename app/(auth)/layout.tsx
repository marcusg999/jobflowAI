export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">JobFlow AI</h1>
          <p className="mt-1 text-sm text-gray-500">
            Your intelligent job application assistant
          </p>
        </div>
        <div className="bg-white shadow-sm rounded-xl border border-gray-200 p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
