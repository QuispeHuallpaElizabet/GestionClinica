import './EmptyState.css';

function EmptyState({
    title = 'No hay información',
    description = 'Todavía no hay registros para mostrar.',
    action
}) {
    return (
        <div className="empty-state">
            <span className="empty-state__icon" aria-hidden="true">
                ∅
            </span>

            <h3 className="empty-state__title">
                {title}
            </h3>

            <p className="empty-state__description">
                {description}
            </p>

            {action && (
                <div className="empty-state__action">
                    {action}
                </div>
            )}
        </div>
    );
}

export default EmptyState;