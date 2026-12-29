import StockPage from "@/components/stock/StockPage";

export default async function Page({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <StockPage symbol={decodeURIComponent(symbol).toUpperCase()} />;
}
