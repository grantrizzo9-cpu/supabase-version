import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { collection, addDoc, deleteDoc, doc, query, where, onSnapshot, serverTimestamp, Timestamp, orderBy } from 'firebase/firestore';
import { Clock, Plus, Trash2, Loader2, FileText } from 'lucide-react';
import { PLAN_QUOTAS, getBasePlan } from '../../constants';

export default function ScheduledPayments() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const qSchedules = query(collection(db, 'scheduledPayments'), where('userId', '==', auth.currentUser.uid));
    const unsubSchedules = onSnapshot(qSchedules, (snapshot) => {
      setSchedules(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qInvoices = query(collection(db, 'invoices'), where('userId', '==', auth.currentUser.uid), orderBy('createdAt', 'desc'));
    const unsubInvoices = onSnapshot(qInvoices, (snapshot) => {
      setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => {
      unsubSchedules();
      unsubInvoices();
    };
  }, []);

  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(doc(db, 'users', auth.currentUser.uid), (snapshot) => {
      setUserData(snapshot.data());
    });
    return unsub;
  }, []);

  const getDailyBtcAmount = async () => {
    if (!userData?.plan) return '0.0000';
    
    let btcAudRate = 100933; // Fallback rate
    try {
      const response = await fetch('/api/public/btc-price');
      const data = await response.json();
      if (data.price) {
        btcAudRate = data.price;
      }
    } catch (err) {
      console.error('Failed to fetch BTC price, using fallback:', err);
    }
    
    const plan = getBasePlan(userData.plan);
    // Use the price directly as the daily rate in AUD
    const dailyPriceAud = PLAN_QUOTAS[plan].price;
    return (dailyPriceAud / btcAudRate).toFixed(6);
  };

  useEffect(() => {
    const updateAmount = async () => {
      const amount = await getDailyBtcAmount();
      setAmount(amount);
    };
    updateAmount();
  }, [userData]);

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !amount || !nextPaymentDate) return;
    setAdding(true);
    try {
      await addDoc(collection(db, 'scheduledPayments'), {
        userId: auth.currentUser.uid,
        amount: parseFloat(amount),
        frequency,
        nextPaymentDate: Timestamp.fromDate(new Date(nextPaymentDate)),
        status: 'active',
        createdAt: serverTimestamp()
      });
      setAmount('');
      setFrequency('daily');
      setNextPaymentDate('');
    } catch (err) {
      console.error('Error adding schedule:', err);
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'scheduledPayments', id));
    } catch (err) {
      console.error('Error deleting schedule:', err);
    }
  };

  return (
    <div className="p-8 space-y-10">
      <div className="bg-zinc-900 text-white p-8 rounded-3xl space-y-4">
        <h2 className="text-3xl font-bold">Automated Wallet Payments</h2>
        <p className="text-zinc-300 max-w-2xl">
          We've upgraded our payment system to be fully automated! To keep your account active and your Rizzos AI tools running smoothly, please ensure you leave a daily payment amount in your Bitcoin wallet.
        </p>
        <p className="text-zinc-400 italic">
          Think of our payment bot as a very polite, digital butler. It stops by your wallet once every 24 hours to collect the daily fee. If the wallet is empty, the butler gets confused, the tools stop, and nobody wants that kind of awkwardness. Keep it stocked, and we'll keep the AI magic flowing!
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h3 className="text-lg font-bold">Active Schedules</h3>
          <form onSubmit={handleAddSchedule} className="bg-zinc-50 p-6 rounded-2xl border border-zinc-200 space-y-4">
            <h4 className="font-bold">Set New Payment Schedule</h4>
            <input 
              type="number" 
              placeholder="Amount (BTC)" 
              value={amount} 
              onChange={(e) => setAmount(e.target.value)}
              className="w-full p-3 rounded-xl border border-zinc-300"
              required
            />
            <select 
              value={frequency} 
              onChange={(e) => setFrequency(e.target.value)}
              className="w-full p-3 rounded-xl border border-zinc-300"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <input 
              type="date" 
              value={nextPaymentDate} 
              onChange={(e) => setNextPaymentDate(e.target.value)}
              className="w-full p-3 rounded-xl border border-zinc-300"
              required
            />
            <button 
              type="submit"
              disabled={adding}
              className="w-full bg-zinc-900 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2"
            >
              {adding ? <Loader2 className="animate-spin" /> : <Plus />}
              Save Schedule
            </button>
          </form>

          {schedules.map(s => (
            <div key={s.id} className="bg-white p-6 rounded-2xl border border-zinc-200 flex justify-between items-center">
              <div>
                <p className="font-bold">{s.amount} BTC ({s.frequency})</p>
                <p className="text-sm text-zinc-500">Next: {s.nextPaymentDate.toDate().toLocaleDateString()}</p>
              </div>
              <button onClick={() => handleDeleteSchedule(s.id)} className="text-red-500"><Trash2 /></button>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <h3 className="text-lg font-bold">Invoices</h3>
          {invoices.map(i => (
            <div key={i.id} className="bg-white p-6 rounded-2xl border border-zinc-200 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <FileText className="text-zinc-400" />
                <div>
                  <p className="font-bold">{i.amount} {i.currency}</p>
                  <p className="text-sm text-zinc-500">{i.createdAt?.toDate().toLocaleDateString()}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${i.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                {i.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
