export default function DashboardPreview() {
  return (
    <section className="py-24 px-8 max-w-7xl mx-auto">
      <div className="bg-zinc-900 p-8 md:p-16 rounded-[40px] text-zinc-300">
        <h2 className="text-4xl font-bold text-white mb-6">See Your Business Command Center</h2>
        <p className="mb-10 text-lg">
          This is exactly what your dashboard looks like the moment you log in.
          Track your Bitcoin earnings, manage your growth score, and control your AI tools all from one place.
        </p>
        <div className="rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
          <img
            src="https://raw.githubusercontent.com/rizzosai/assets/main/dashboard.png" 
            alt="Rizzos AI Business Dashboard"
            className="w-full h-auto"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    </section>
  );
}

