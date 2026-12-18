import Icon from "@/components/ui/Icon";

function getPageNumbers(page, pages) {
  if (pages <= 5) {
    return Array.from({ length: pages }, (_, index) => index + 1);
  }

  const numbers = new Set([1, pages, page - 1, page, page + 1]);
  return [...numbers].filter((number) => number >= 1 && number <= pages).sort((a, b) => a - b);
}

export default function Pagination({ page = 1, pages = 1, onChange }) {
  if (pages <= 1) {
    return null;
  }

  const numbers = getPageNumbers(page, pages);

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="btn btn-ghost btn-sm"
        aria-label="Previous page"
      >
        <Icon name="chevronLeft" className="h-4 w-4" />
        Previous
      </button>

      {numbers.map((number, index) => {
        const previous = numbers[index - 1];
        const showGap = previous && number - previous > 1;

        return (
          <span key={number} className="flex items-center gap-1">
            {showGap ? <span className="px-1 text-base-content/40">...</span> : null}
            <button
              type="button"
              onClick={() => onChange(number)}
              aria-current={number === page ? "page" : undefined}
              className={`btn btn-sm ${
                number === page ? "btn-primary" : "btn-ghost"
              } font-medium`}
            >
              {number}
            </button>
          </span>
        );
      })}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="btn btn-ghost btn-sm"
        aria-label="Next page"
      >
        Next
        <Icon name="chevronRight" className="h-4 w-4" />
      </button>
    </nav>
  );
}
