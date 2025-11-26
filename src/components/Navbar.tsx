"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getRoleFallback, getCookie, clearAuthCookies, getUsername, getAuthToken } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
import { useRouter, usePathname } from 'next/navigation';

export default function Navbar() {
  const [role, setRole] = useState<string | null>(getRoleFallback());
  const [username, setUsername] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const read = () => {
      setRole(getRoleFallback());
      const u = getCookie('username') || getUsername();
      setUsername(u as string | null);
    };

    read();

    // NOTE: removed server-side /auth/me call because it wasn't present in the backend
    // and produced 404 noise in the console. Role detection falls back to cookie/JWT.

    const onAuth = (e: any) => {
      // if event provides role use it, otherwise fallback
      const provided = e?.detail?.role;
      if (provided) setRole(provided);
      else read();
    };

    window.addEventListener('auth-changed', onAuth as EventListener);
    return () => window.removeEventListener('auth-changed', onAuth as EventListener);
    // also re-run when pathname changes so Navbar updates on navigation
  }, [pathname]);

  const handleLogout = () => {
    clearAuthCookies();
    setRole(null);
    setUsername(null);
    router.push('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex justify-between h-16 items-center">
          <Link href="/">
            <h1 className="text-xl font-semibold text-gray-900">ProductStore</h1>
          </Link>

          <div className="flex items-center gap-6">
            <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
              Productos
            </Link>
            {role === 'admin' && (
              <Link href="/admin" className="text-gray-600 hover:text-gray-900 transition-colors">
                Admin
              </Link>
            )}

            {username ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-700">Hola, {username}</span>
                <button onClick={handleLogout} className="text-sm text-red-600">Cerrar sesión</button>
              </div>
            ) : (
              <div className="flex gap-4">
                <Link href="/login" className="text-gray-600 hover:text-gray-900 transition-colors">Iniciar sesión</Link>
                <Link href="/register" className="text-gray-600 hover:text-gray-900 transition-colors">Registrarse</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
