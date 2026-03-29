import React from 'react';
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { addCredits } from '../services/creditService';
import { auth } from '../firebase';

interface PayPalButtonProps {
  amount: number;
  credits: number;
  onSuccess: () => void;
}

export const PayPalButton: React.FC<PayPalButtonProps> = ({ amount, credits, onSuccess }) => {
  const paypalClientId = process.env.PAYPAL_CLIENT_ID || '';

  return (
    <PayPalScriptProvider options={{ clientId: paypalClientId, currency: "USD" }}>
      <PayPalButtons
        createOrder={(data, actions) => {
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
        }}
        onApprove={async (data, actions) => {
          if (actions.order) {
            const order = await actions.order.capture();
            if (order.status === 'COMPLETED' && auth.currentUser) {
              await addCredits(auth.currentUser.uid, credits);
              onSuccess();
            }
          }
        }}
      />
    </PayPalScriptProvider>
  );
};
