import ProductsList from '@/components/ProductsList';

export default function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Productos</h1>

      {/* ProductsList ahora hace fetch en el cliente e incluye token si existe */}
      <ProductsList />
    </div>
  );
}
