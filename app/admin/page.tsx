'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminIndex() {
  const router = useRouter();
  useEffect(() => {
    try {
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('kwf_admin='));
      if (cookie) router.replace('/admin/dashboard');
      else router.replace('/admin/login');
    } catch { router.replace('/admin/login'); }
  }, []);
  return (
    <div style={{ minHeight: '100vh', background: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: "'DM Sans', sans-serif" }}>
      Loading...
    </div>
  );
}
