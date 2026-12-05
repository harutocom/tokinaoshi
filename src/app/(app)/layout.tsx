export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-[#F8FAFC]">
      {children}
    </div>
  );
}
