import { Rocket, Sparkles, Globe, Settings, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function GettingStarted() {
  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <section className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-zinc-900">Welcome to Rizzosai!</h1>
        <p className="text-xl text-zinc-500">
          Let's get your site up and running in just a few simple steps.
        </p>
      </section>

      <div className="space-y-6">
        {/* Step 1 */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600 font-bold text-xl flex-shrink-0">1</div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Upgrade Your Plan</h2>
            <p className="text-zinc-600 mt-1">
              To unlock all the powerful AI features and hosting, you need to upgrade your account.
            </p>
            <p className="text-zinc-800 font-medium mt-2">
              Go to your <Link to="/dashboard" className="text-red-600 font-bold">Dashboard</Link> to see available upgrade options.
            </p>
          </div>
        </div>

        {/* Step 2 */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xl flex-shrink-0">2</div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Build Your Website</h2>
            <p className="text-zinc-600 mt-1">
              Now that you've upgraded, let's build your first site!
            </p>
            <p className="text-zinc-800 font-medium mt-2">
              Go 5 steps down on the left side of the dashboard to <Link to="/dashboard/my-websites" className="text-blue-600 font-bold hover:underline">My Websites</Link>. Click it, then click the big "Build New Site" button.
            </p>
          </div>
        </div>

        {/* Step 3 */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold text-xl flex-shrink-0">3</div>
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Connect Your Domain</h2>
            <p className="text-zinc-600 mt-1">
              Finally, let's make your site live on your own domain.
            </p>
            <p className="text-zinc-800 font-medium mt-2">
              Go 7 steps down on the left side of the dashboard to <Link to="/dashboard/domains" className="text-green-600 font-bold hover:underline">Domains</Link>. Follow the instructions there to connect your domain where it says <Link to="/dashboard/my-websites" className="text-blue-600 font-bold hover:underline">My Websites</Link>.
            </p>
          </div>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link 
          to="/dashboard"
          className="inline-flex items-center gap-2 px-8 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
        >
          Go to Dashboard <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    </div>
  );
}
