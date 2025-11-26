import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Product, ApiResponse } from '@/types/product';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

async function getProduct(id: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API_URL}/products/${id}`, { cache: 'no-store' });

    if (!res.ok) {
      // log status and response body to help debugging on server
      let txt = '';
      try { txt = await res.text(); } catch (e) { /* ignore */ }
      console.error(`getProduct: fetch failed ${res.status} ${res.statusText} - ${txt}`);
      return null;
    }

    const data: ApiResponse<Product> = await res.json();
    if (!data) {
      console.error('getProduct: empty response body');
      return null;
    }
    return data.success ? data.data : null;
  } catch (error) {
    console.error('Error fetching product:', error);
    return null;
  }
}

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id);

  if (!product) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link href="/" className="inline-block mb-6 text-gray-600 hover:text-gray-900 transition-colors">
        ← Volver a productos
      </Link>

      <div className="bg-white border border-gray-200 rounded-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">{product.nombre}</h1>

        <div className="text-3xl font-bold text-gray-900 mb-6">S/ {product.precio}</div>

        {product.descripcion && (
          <p className="text-lg font-semibold text-gray-800 mb-2">Descripción</p>
        )}

        <p className="text-gray-600 leading-relaxed">{product.descripcion}</p>

        <div className="mt-6 text-sm text-gray-500">
          ID del producto: {product.id}
        </div>
      </div>
    </div>
  );
}
