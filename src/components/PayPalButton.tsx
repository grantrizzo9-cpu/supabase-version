import React, { useState, useEffect } from 'react';
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { addCredits } from '../services/creditService';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

interface PayPalButtonProps {
  amount: number;
  credits: number;
  onSuccess: () => void;
}

export const PayPalButton: React.FC<PayPalButtonProps> = ({ amount, credits, onSuccess }) => {
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    const fetchClientId = async () => {
      const id = process.env.PAYPAL_CLIENT_ID || '';
      console.log('PayPalButton: Using platform Client ID', id ? 'exists' : 'empty');
      setClientId(id);
    };
    fetchClientId();
  }, []);

  if (clientId === null) return <div>Loading...</div>;
  if (!clientId) return <div>PayPal not configured. Please add your Client ID in Settings.</div>;

  return (
    <PayPalScriptProvider options={{ clientId: clientId, currency: "USD", components: "buttons" }}>
      <PayPalButtons
        createOrder={(data, actions) => {
          console.log('PayPalButton: Creating order');
          try {
            return actions.order.create({
              intent: "CAPTURE",
              purchase_units: [
                {
                  amount: {
                    currency_code: "USD",
                    value: amount.toString(),
                  },
                },
              ],
            });
          } catch (error) {
            console.error('PayPalButton: Create Order Error', error);
            throw error;
          }
        }}
        onApprove={async (data, actions) => {
          console.log('PayPalButton: Order approved');
          if (actions.order) {
            const order = await actions.order.capture();
            if (order.status === 'COMPLETED' && auth.currentUser) {
              await addCredits(auth.currentUser.uid, credits);
              onSuccess();
            }
          }
        }}
        onError={(err) => {
          console.error('PayPalButton: Error', err);
        }}
      />
    </PayPalScriptProvider>);
};
