'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function VerifyPage() {
  const params = useParams();
  const router = useRouter();

  useEffect(() => {
    // Redirect to scanner with token pre-loaded via query param
    const token = params.token as string;
    router.replace(`/scanner?token=${token}`);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
      Loading...
    </div>
  );
}
