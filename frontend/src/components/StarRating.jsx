export default function StarRating({ value = 0, onChange, readOnly = false, size = "1.2rem" }) {
  return (
    <span className="stars" role={readOnly ? "img" : "group"} aria-label={`Note : ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        readOnly ? (
          <span key={n} className={n <= Math.round(value) ? "star on" : "star"} style={{ fontSize: size }}>
            ★
          </span>
        ) : (
          <button
            key={n}
            type="button"
            className={n <= value ? "star on" : "star"}
            style={{ fontSize: size }}
            aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
            // Re-cliquer sur la note actuelle la remet à zéro
            onClick={() => onChange?.(n === value ? 0 : n)}
          >
            ★
          </button>
        ),
      )}
    </span>
  );
}
