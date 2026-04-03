import { CheckCircle2 } from 'lucide-react';

interface DNSInstructionsProps {
  registrar?: 'namecheap' | 'opensrs' | 'namesilo' | 'godaddy';
  instructions?: {
    aRecords?: string[];
    txtRecord?: string;
    cname?: string;
    acmeCname?: string;
    acmeTarget?: string;
  };
}

export default function DNSInstructions({ registrar, instructions }: DNSInstructionsProps) {
  const aRecords = instructions?.aRecords || ['216.239.32.21', '216.239.34.21'];
  const txtRecord = instructions?.txtRecord || 'fah-claim=401xrtletwx';
  const acmeCname = instructions?.acmeCname || '_acme-challenge_gmymgfc4s1t';
  const acmeTarget = instructions?.acmeTarget || 'fkyss90acmi.10.authorize.certificatemanager.goog.';
  const wwwCname = instructions?.cname || 'ghs.googlehosted.com';

  const getRegistrarInstructions = () => {
    switch (registrar) {
      case 'namecheap':
        return "Log into Namecheap, go to 'Domain List', click 'Manage' next to your domain, and select the 'Advanced DNS' tab to add these records.";
      case 'opensrs':
        return "Log into your OpenSRS control panel, find your domain, and look for 'DNS Zone' or 'Manage DNS' to add these records.";
      case 'namesilo':
        return "Log into NameSilo, go to 'Domain Manager', click on your domain, and click 'DNS' to add these records.";
      case 'godaddy':
        return "Log into GoDaddy, go to 'My Products', find your domain, click 'DNS' or 'Manage DNS'. Look for the 'Records' section and click 'Add' to create new records.";
      default:
        return (
          <>
            Log into your domain registrar account (e.g., GoDaddy, Namecheap, Bluehost). 
            Look for <strong>"DNS"</strong>, <strong>"Manage DNS"</strong>, or <strong>"Zone Editor"</strong> in your domain settings. 
            Once there, look for a button that says <strong>"Add Record"</strong>. 
            You will need to create the records listed in the table below.
          </>
        );
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-zinc-900">Required DNS Records</h3>
      <p className="text-zinc-600">
        {getRegistrarInstructions()} <strong>Note:</strong> You only need to add <strong>one</strong> A record, but adding two provides better reliability.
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
