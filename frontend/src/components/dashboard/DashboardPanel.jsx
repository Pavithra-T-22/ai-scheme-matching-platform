export default function DashboardPanel({
  title,
  description,
  action,
  children,
  className = '',
  bodyClassName = '',
}) {
  return (
    <section className={`dash-panel ${className}`.trim()}>
      {title || action ? (
        <div className="dash-panel__header">
          <div>
            {title ? <h2 className="dash-panel__title">{title}</h2> : null}
            {description ? (
              <p className="dash-panel__desc">{description}</p>
            ) : null}
          </div>
          {action ? <div className="dash-panel__action">{action}</div> : null}
        </div>
      ) : null}
      <div className={`dash-panel__body ${bodyClassName}`.trim()}>
        {children}
      </div>
    </section>
  );
}
