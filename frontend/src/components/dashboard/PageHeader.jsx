import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PageHeader({
  title,
  description,
  actions,
  backLink,
}) {
  return (
    <div className="dash-page-header">
      <div className="dash-page-header__copy">
        {backLink ? (
          <Link to={backLink.to} className="dash-page-header__back">
            <ArrowLeft size={15} aria-hidden="true" />
            {backLink.label}
          </Link>
        ) : null}
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="dash-page-header__actions">{actions}</div> : null}
    </div>
  );
}
