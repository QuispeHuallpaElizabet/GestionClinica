import Button from '../Button';
import './Pagination.css';

function Pagination({
    currentPage,
    totalPages,
    onPageChange
}) {
    if (totalPages <= 1) return null;

    return (
        <div className="pagination">
            <Button
                variant="secondary"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
            >
                Anterior
            </Button>

            <span className="pagination__info">
                Página {currentPage} de {totalPages}
            </span>

            <Button
                variant="secondary"
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
            >
                Siguiente
            </Button>
        </div>
    );
}

export default Pagination;