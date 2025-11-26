'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthCookies } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, role }),
      });

      const data = await res.json();
      console.log('Register response:', data);
      if (!res.ok) {
        setError(data?.message || 'Error en registro');
        return;
      }

      // backend may return token or user
      const token = data.token || data.data?.token || null;
      const respRole = data.data?.user?.role || data.user?.role || data.role || 'user';
      const returnedUsername = data.data?.user?.username || data.user?.username || data.username || username || null;

      if (token) {
        let finalUsername = returnedUsername;
        if (!finalUsername) {
          try {
            const { parseJwt } = await import('@/lib/auth');
            const p = parseJwt(token);
            finalUsername = p?.username || p?.user?.username || p?.usernname || finalUsername;
          } catch (e) {
            // ignore
          }
        }
        setAuthCookies(token, respRole, finalUsername || undefined);
        router.push('/');
      } else {
        // if no token, set username cookie if available and redirect to login
        if (returnedUsername) setAuthCookies('', respRole, returnedUsername);
        router.push('/login');
      }
    } catch (err) {
      setError('Error al conectar al servidor');
      console.error(err);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12">
      <h1 className="text-2xl font-bold mb-4">Registro</h1>

      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow">
        <div>
          <label className="block text-sm">Usuario</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full border px-3 py-2 rounded" type="text" required />
        </div>

        <div>
          <label className="block text-sm">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border px-3 py-2 rounded" type="email" required />
        </div>

        <div>
          <label className="block text-sm">Contraseña</label>
          <input value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border px-3 py-2 rounded" type="password" required />
        </div>

        <div>
          <label className="block text-sm">Rol</label>
          <select value={role} onChange={(e) => setRole(e.target.value as 'user' | 'admin')} className="w-full border px-3 py-2 rounded">
            <option value="user">Usuario (user)</option>
            <option value="admin">Administrador (admin)</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">Nota: crear un admin puede requerir permisos en el backend.</p>
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}

        <button className="w-full bg-gray-900 text-white py-2 rounded">Registrar</button>
      </form>
    </div>
  );
}
