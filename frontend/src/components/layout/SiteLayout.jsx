import { Outlet } from 'react-router-dom';
import AIChatWidget from '../ai/AIChatWidget.jsx';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';

export default function SiteLayout() {
  return (
    <div className="site-shell">
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <AIChatWidget />
    </div>
  );
}
