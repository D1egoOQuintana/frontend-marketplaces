"use client";

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import type { Product } from '@/types/product';
import { getAuthToken } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function ProductsList({ products }: { products?: Product[] }) {
  const [category, setCategory] = useState<string>('all');
  const [list, setList] = useState<Product[]>(products || []);
  const [loading, setLoading] = useState<boolean>(!products);
  const [error, setError] = useState<string | null>(null);
  const [categoriesMap, setCategoriesMap] = useState<Record<number,string>>({});

  useEffect(() => {
    // always fetch categories so we can show names in the filter
    (async () => {
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await fetch(`${API_URL}/categories`, { headers });
        if (res.ok) {
          const data = await res.json();
          // expect data.data to be array of { id, name }
          const map: Record<number,string> = {};
          (data?.data || []).forEach((c: any) => { if (c?.id != null) map[c.id] = c.name || c.nombre || String(c.id); });
          setCategoriesMap(map);
        }
      } catch (err) {
        console.error('Error fetching categories (client):', err);
      }
    })();

    if (!products) {
      // fetch products on client so we can include Authorization if token present
      (async () => {
        try {
          const token = getAuthToken();
          const headers: Record<string, string> = {};
          if (token) headers['Authorization'] = `Bearer ${token}`;

          const res = await fetch(`${API_URL}/products`, { headers });
          if (res.ok) {
            const data = await res.json();
            setList(data?.data || []);
          } else if (res.status === 401) {
            // unauthorized — show message to user
            setList([]);
            setError('No autorizado. Inicia sesión para ver productos protegidos.');
          } else {
            console.error('Error fetching products (client):', res.status);
            setList([]);
            setError('Error al obtener productos');
          }
        } catch (err) {
          console.error('Error fetching products (client):', err);
          setList([]);
          setError('Error al obtener productos');
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [products]);

  const productsToUse = list;

  const categories = useMemo(() => {
    const map = new Map<number, number>();
    productsToUse.forEach((p) => {
      if (p.CategoryId !== undefined && p.CategoryId !== null) {
        map.set(p.CategoryId, (map.get(p.CategoryId) || 0) + 1);
      }
    });
    return Array.from(map.keys()).sort((a, b) => a - b);
  }, [productsToUse]);

  // combine category ids found on products with ids coming from categoriesMap
  const categoryIds = useMemo(() => {
    const set = new Set<number>(categories);
    Object.keys(categoriesMap).forEach((k) => set.add(parseInt(k, 10)));
    return Array.from(set).sort((a, b) => a - b);
  }, [categories, categoriesMap]);

  const filtered = useMemo(() => {
    if (category === 'all') return productsToUse;
    const id = parseInt(category, 10);
    return productsToUse.filter((p) => p.CategoryId === id);
  }, [productsToUse, category]);

  if (loading) {
    return <div className="text-center py-12">Cargando productos...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
        <p className="text-red-600 mb-4">{error}</p>
        <div>
          <Link href="/login" className="text-blue-600 hover:underline mr-4">Iniciar sesión</Link>
          <Link href="/register" className="text-blue-600 hover:underline">Registrarse</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <label className="mr-2 text-sm text-gray-700">Filtrar por categoría:</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-1 border rounded"
          >
            <option value="all">Todas</option>
            {categoryIds.map((c) => (
              <option key={c} value={String(c)}>
                {categoriesMap[c] ? categoriesMap[c] : `Categoría ${c}`}
              </option>
            ))}
          </select>
        </div>

        <div>
          
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No hay productos disponibles</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <Link href={`/products/${product.id}`} key={product.id}>
              <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
                {product.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.imageUrl} alt={product.nombre} className="w-full h-40 object-cover rounded mb-4" />
                )}
                <h2 className="text-xl font-semibold text-gray-900 mb-2">{product.nombre}</h2>
                <p className="text-2xl font-bold text-gray-900 mb-3">S/ {product.precio}</p>
                {product.descripcion && (
                  <p className="text-gray-600 text-sm line-clamp-2">{product.descripcion}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
