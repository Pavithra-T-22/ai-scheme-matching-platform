import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import Logo from '../brand/Logo.jsx';
import {
  FOOTER_ACCOUNT_LINKS,
  FOOTER_EXPLORE_LINKS,
  FOOTER_STATUS_ITEMS,
} from '../../data/navigation.js';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo variant="light" />
            <p>
              Empowering Entrepreneurs Through Opportunities. Discover government
              scheme information, check eligibility, plan repayments and connect
              with support in one guided place.
            </p>
            <p className="footer__disclaimer">
              <Info size={15} aria-hidden="true" />
              <span>
                StartupGrowth is an independent information platform. It is not
                an official government website. Demo records are used until
                verified official data is loaded.
              </span>
            </p>
          </div>

          <div className="footer__col">
            <h2 className="footer__heading">Explore</h2>
            <ul className="footer__links">
              {FOOTER_EXPLORE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h2 className="footer__heading">Account</h2>
            <ul className="footer__links">
              {FOOTER_ACCOUNT_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col footer__col--status">
            <h2 className="footer__heading">Integration status</h2>
            <ul className="footer__status">
              {FOOTER_STATUS_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <p>© {year} StartupGrowth. All rights reserved.</p>
          <p>Empowering Entrepreneurs Through Opportunities.</p>
        </div>
      </div>
    </footer>
  );
}
