import { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp, Timestamp, orderBy } from 'firebase/firestore';
import { Clock, Plus, Trash2, Loader2, FileText } from 'lucide-react';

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

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setAdding(true);
    try {
      const now = new Date();
      const nextPayment = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now
      
      await addDoc(collection(db, 'scheduledPayments'), {
        userId: auth.currentUser.uid,
        frequency: 'daily',
        status: 'active',
        nextPaymentDate: Timestamp.fromDate(nextPayment),
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error('Error adding schedule:', err);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="p-8 space-y-10">
      <h2 className="text-2xl font-bold">Payment Schedules & Invoices</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h3 className="text-lg font-bold">Active Schedules</h3>
          <button 
            onClick={handleAddSchedule}
            disabled={adding || schedules.length > 0}
            className="bg-zinc-900 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2"
          >
            {adding ? <Loader2 className="animate-spin" /> : <Plus />}
            {schedules.length > 0 ? 'Schedule Active' : 'Set Daily Payment'}
          </button>

          {schedules.map(s => (
            <div key={s.id} className="bg-white p-6 rounded-2xl border border-zinc-200 flex justify-between items-center">
              <div>
                <p className="font-bold">Daily Payment</p>
                <p className="text-sm text-zinc-500">Next: {s.nextPaymentDate.toDate().toLocaleString()}</p>
              </div>
              <button className="text-red-500"><Trash2 /></button>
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
