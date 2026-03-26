import { useState } from 'react';

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
