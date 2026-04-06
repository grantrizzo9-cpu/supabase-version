import React, { useState } from 'react';
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";

interface PayPalPaymentProps {
  planId: string;
  amount: string;
  userUid: string;
  credits: number;
  onSuccess: (details: any) => void;
  onError: (error: any) => void;
}

export default function PayPalPayment({ planId, amount, userUid, credits, onSuccess, onError }: PayPalPaymentProps) {
  console.log('PayPalPayment mounted for plan:', planId);
  const [{ isPending }] = usePayPalScriptReducer();

  return (
    <div className="w-full min-h-[150px]">
      {isPending ? (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        </div>
      ) : null}
      <PayPalButtons
        style={{ layout: "vertical", shape: "rect", label: "pay" }}
        createOrder={async () => {
          console.log('Creating PayPal order for plan:', planId, 'amount:', amount, 'credits:', credits);
          try {
            const response = await fetch('/api/paypal/create-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                planId,
                amount,
                credits,
              }),
            });
            const order = await response.json();
            console.log('PayPal order created:', order);
            
            if (!response.ok) {
              throw new Error(order.error || 'Failed to create PayPal order');
            }
            
            return order.id;
          } catch (err) {
            console.error('Create Order Error:', err);
            throw err;
          }
        }}
        onApprove={async (data) => {
          console.log('PayPal order approved, capturing:', data.orderID);
          try {
            const response = await fetch('/api/paypal/capture-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                orderId: data.orderID,
                userUid,
                credits,
                planId,
              }),
            });
            const details = await response.json();
            console.log('PayPal capture response:', details);
            if (details.status === 'COMPLETED') {
              console.log('Payment completed successfully.');
              onSuccess(details);
            } else {
              console.error('Transaction not completed:', details);
              onError(new Error('Transaction not completed'));
            }
          } catch (err) {
            console.error('Capture Order Error:', err);
            onError(err);
          }
        }}
        onError={(err) => {
          console.error('PayPal Button Error:', err);
          onError(err);
        }}
      />
    </div>
  );
}
