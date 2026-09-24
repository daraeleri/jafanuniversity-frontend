import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import LoadingScreen from "@/components/loading-screen";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div>
      <LoadingScreen />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
