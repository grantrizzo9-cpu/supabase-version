import { CheckCircle2 } from 'lucide-react';

interface DNSInstructionsProps {
  instructions?: {
    aRecords?: string[];
    txtRecord?: string;
    cname?: string;
    acmeCname?: string;
    acmeTarget?: string;
  };
}

export default function DNSInstructions({ instructions }: DNSInstructionsProps) {
  const aRecords = instructions?.aRecords || ['216.239.32.21', '216.239.34.21', '216.239.36.21', '216.239.38.21'];
  const txtRecord = instructions?.txtRecord || 'fah-claim=023-02-44689643-9db8-4bbf-b6ed-c1f539c8972d';
  const acmeCname = instructions?.acmeCname || '_acme-challenge_67w7b3voeym4z3gv';
  const acmeTarget = instructions?.acmeTarget || '9ed19d2f-c9e5-4dbd-8a96-5e1ce1139fdd.10.authorize.certificatemanager.goog.';
  const wwwCname = instructions?.cname || 'ghs.googlehosted.com';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-zinc-900">Required DNS Records</h3>
      <p className="text-zinc-600">
        Add these exact records to your domain provider's DNS settings to point <strong>any</strong> domain connected to our platform to our hosting servers:
      </p>
      
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-100/50 border-b border-zinc-200">
            <tr>
              <th className="px-6 py-3 font-bold text-zinc-700">Type</th>
              <th className="px-6 py-3 font-bold text-zinc-700">Hostname / Name</th>
              <th className="px-6 py-3 font-bold text-zinc-700">Value / Target / IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 font-mono">
            {aRecords.map((ip, idx) => (
              <tr key={`a-${idx}`}>
                <td className="px-4 py-2 text-red-600 font-bold">A</td>
                <td className="px-4 py-2 text-zinc-900">@ <span className="text-xs text-zinc-400 font-sans ml-1">(or leave blank)</span></td>
                <td className="px-4 py-2 text-zinc-900 bg-white border border-zinc-200 rounded m-1 inline-block select-all break-all">{ip}</td>
              </tr>
            ))}
            <tr>
              <td className="px-4 py-2 text-red-600 font-bold">TXT</td>
              <td className="px-4 py-2 text-zinc-900">@</td>
              <td className="px-4 py-2 text-zinc-900 bg-white border border-zinc-200 rounded m-1 inline-block select-all break-all">{txtRecord}</td>
            </tr>
            <tr>
              <td className="px-4 py-2 text-red-600 font-bold">CNAME</td>
              <td className="px-4 py-2 text-zinc-900 break-all">{acmeCname}</td>
              <td className="px-4 py-2 text-zinc-900 bg-white border border-zinc-200 rounded m-1 inline-block select-all break-all">{acmeTarget}</td>
            </tr>
            <tr>
              <td className="px-4 py-2 text-red-600 font-bold">CNAME</td>
              <td className="px-4 py-2 text-zinc-900">www</td>
              <td className="px-4 py-2 text-zinc-900 bg-white border border-zinc-200 rounded m-1 inline-block select-all break-all">{wwwCname}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
