import ReportLoader from "../../../components/ReportLoader";

export default async function ReportPage({ searchParams }) {
  const p = await searchParams;
  const params = { id: p.id || "", q: p.q || "", title: p.title || "", price: p.price || "", url: p.url || "" };
  return (
    <main className="container">
      <ReportLoader params={params} />
    </main>
  );
}
