'use client';

import { useState, useEffect } from 'react';
import { Product, ApiResponse } from '@/types/product';
import { getAuthToken, getRole } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    precio: '',
    descripcion: '',
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);

  // categories management
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [role, setRole] = useState<string | null>(getRole());
  

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    const onAuth = (e: any) => {
      try {
        const r = (e?.detail?.role) ?? getRole();
        setRole(r);
      } catch (err) {
        setRole(getRole());
      }
    };
    window.addEventListener('auth-changed', onAuth as EventListener);
    return () => window.removeEventListener('auth-changed', onAuth as EventListener);
  }, []);

  const fetchProducts = async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/products`, { headers });
      if (res.status === 401) {
        console.error('401 Unauthorized fetching products');
        setProducts([]);
        setLoading(false);
        return;
      }

      const data: ApiResponse<Product[]> = await res.json();

      if (data.success) {
        console.log('fetchProducts: server products ->', data.data);
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error:', error);
    }
    setLoading(false);
  };

  const fetchCategories = async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/categories`, { headers });
      if (!res.ok) {
        console.error('Error fetching categories', res.status);
        return;
      }
      const data = await res.json();
      setCategories(data?.data || []);
    } catch (err) {
      console.error('Error fetching categories', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const url = editingId
      ? `${API_URL}/products/${editingId}`
      : `${API_URL}/products`;

    const method = editingId ? 'PUT' : 'POST';

    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const payload = {
        nombre: formData.nombre,
        precio: parseFloat(formData.precio),
        descripcion: formData.descripcion || undefined,
        // send both keys in case backend expects different casing
        CategoryId: categoryId ?? undefined,
        categoryId: categoryId ?? undefined,
      } as any;

      console.log('admin: product payload ->', payload);

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        console.error('401 Unauthorized on create/update');
        return;
      }

      if (res.status === 403) {
        const txt = await res.text();
        console.error('403 Forbidden on create/update', txt);
        return;
      }

      if (!res.ok) {
        const txt = await res.text();
        console.error('Error response on create/update', res.status, txt);
        return;
      }

      if (res.ok) {
        // try to parse response body to inspect created/updated product
        try {
          const resBody = await res.json();
          console.log('create/update product response ->', resBody);
        } catch (e) {
          console.log('create/update product response: no json body', e);
        }

        setFormData({ nombre: '', precio: '', descripcion: '' });
        setEditingId(null);
        fetchProducts();
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

    

  const handleEdit = (product: Product) => {
    setFormData({
      nombre: product.nombre,
      precio: product.precio.toString(),
      descripcion: product.descripcion || '',
    });
    setEditingId(product.id);
    setCategoryId(product.CategoryId ?? null);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro?')) return;

    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/products/${id}`, {
        method: 'DELETE',
        headers,
      });

      if (res.status === 401) {
        console.error('401 Unauthorized on delete');
        return;
      }

      if (res.ok) fetchProducts();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleCancel = () => {
    setFormData({ nombre: '', precio: '', descripcion: '' });
    setEditingId(null);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center text-sm text-gray-500">Cargando ...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Crear Categoría</h2>
            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                const token = getAuthToken();
                const headers: Record<string, string> = { 'Content-Type': 'application/json' };
                if (token) headers['Authorization'] = `Bearer ${token}`;
                const payload = { name: newCategoryName };
                const res = await fetch(`${API_URL}/categories`, {
                  method: 'POST',
                  headers,
                  body: JSON.stringify(payload),
                });
                if (!res.ok) {
                  const txt = await res.text();
                  console.error('Error creating category', res.status, txt);
                  return;
                }
                setNewCategoryName('');
                fetchCategories();
              } catch (err) {
                console.error('Error creating category', err);
              }
            }} className="space-y-3">
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Nombre</label>
                <input value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} className="w-full px-3 py-2 border rounded" />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded">Crear Categoría</button>
            </form>
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Categorías</h2>
            <div className="space-y-2">
              {categories.length === 0 ? (
                <div className="text-sm text-gray-500">No hay categorías</div>
              ) : (
                categories.map((c) => (
                  <div key={c.id} className="text-sm text-gray-700">{c.id} — {c.name}</div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      {role === 'admin' && (
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Administración de Productos</h1>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {editingId ? 'Editar Producto' : 'Crear Producto'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre
                </label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) =>
                    setFormData({ ...formData, nombre: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Precio
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.precio}
                  onChange={(e) =>
                    setFormData({ ...formData, precio: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  value={formData.descripcion}
                  onChange={(e) =>
                    setFormData({ ...formData, descripcion: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                <select value={categoryId ?? ''} onChange={(e) => setCategoryId(e.target.value ? parseInt(e.target.value, 10) : null)} className="w-full px-3 py-2 border border-gray-300 rounded-md">
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-gray-900 text-white py-2 rounded-md hover:bg-gray-800 transition-colors"
                >
                  {editingId ? 'Actualizar' : 'Crear'}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors text-gray-600"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* TABLE */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Nombre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Precio
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {product.nombre}
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-900">
                      S/ {product.precio}
                    </td>

                    <td className="px-6 py-4 text-sm text-right">
                      <button
                        onClick={() => handleEdit(product)}
                        className="text-gray-600 hover:text-gray-900 mr-4"
                      >
                        Editar
                      </button>

                      <button
                        onClick={() => handleDelete(product.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
