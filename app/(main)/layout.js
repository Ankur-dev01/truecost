import Nav, { Footer } from "../../components/Nav";

export default function MainLayout({ children }) {
  return (
    <>
      <Nav />
      {children}
      <Footer />
    </>
  );
}
