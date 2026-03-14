import Footer from '../components/Footer';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <div className="max-w-3xl mx-auto prose">
        <h1 className="text-4xl font-bold mb-8 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">Privacy Policy</h1>
        <p className="text-zinc-500">Last updated: March 13, 2026</p>
        
        <section className="mt-12 space-y-6">
          <h2 className="text-2xl font-bold text-zinc-900">1. Information We Collect</h2>
          <p className="text-zinc-500">We collect your email, username, and payment information to provide our services.</p>
          
          <h2 className="text-2xl font-bold text-zinc-900">2. How We Use Your Information</h2>
          <p className="text-zinc-500">We use your data to manage your account, process payments, and track affiliate referrals.</p>
          
          <h2 className="text-2xl font-bold text-zinc-900">3. Data Security</h2>
          <p className="text-zinc-500">We use Firebase for secure data storage and authentication. We do not sell your personal information to third parties.</p>
        </section>
      </div>
      <Footer />
    </div>
  );
}
