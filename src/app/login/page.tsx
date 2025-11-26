'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthCookies } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // show temporary loading/success states if desired

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      console.log('Login response:', data);
      if (!res.ok) {
        setError(data?.message || 'Error en login');
        return;
      }

      // backend should return token and user (with role)
      const token = data.token || data.data?.token || data.data?.token || null;
      let role = data.data?.user?.role || data.user?.role || data.role || null;
      let username = data.data?.user?.username || data.user?.username || data.username || null;

      if (token) {
        // if backend didn't include username or role separately, try decoding token
        let finalUsername = username;
        let finalRole = role;
        try {
          const { parseJwt } = await import('@/lib/auth');
          const p = parseJwt(token);
          if (p) {
            if (!finalUsername) finalUsername = p?.username || p?.user?.username || p?.usernname || finalUsername;
            if (!finalRole) finalRole = p?.role || p?.roles || p?.name || p?.rol || null;
            // if roles is array, pick admin if present
            if (Array.isArray(finalRole)) {
              finalRole = finalRole.find((x: any) => String(x).toLowerCase() === 'admin') || finalRole[0];
            }
          }
        } catch (e) {
          // ignore
        }

        // default to 'user' if still missing
        if (!finalRole) finalRole = 'user';

        setAuthCookies(token, finalRole, finalUsername || undefined);
        router.push('/');
      } else {
        // backend may return only user info without token
        const chosenUsername = username || data.data?.user?.username || data.user?.username || data.username || null;
        const chosenRole = role || 'user';
        if (chosenUsername) {
          setAuthCookies('', chosenRole, chosenUsername);
          router.push('/');
        } else {
          setError('No se recibió token ni username');
        }
      }
    } catch (err) {
      setError('Error al conectar al servidor');
      console.error(err);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12">
      <h1 className="text-2xl font-bold mb-4">Iniciar sesión</h1>

      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block text-sm">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border px-3 py-2 rounded" type="email" required />
        </div>

        <div>
          <label className="block text-sm">Contraseña</label>
          <input value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border px-3 py-2 rounded" type="password" required />
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}

        <button className="w-full bg-gray-900 text-white py-2 rounded">Entrar</button>
      </form>
    </div>
  );
}
