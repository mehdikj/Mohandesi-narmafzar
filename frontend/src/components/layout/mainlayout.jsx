
import Header from "./header";
import Navbar from "./navbar";
import Footer from "./footer";

function MainLayout({ children }) {
  return (
    <div className="app-layout">
      <Header />
      <Navbar />

      <main className="main-content">
        {children}
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
