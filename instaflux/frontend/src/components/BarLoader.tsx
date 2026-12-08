export function BarLoader() {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4">
      <div className="flex items-center gap-1.5" aria-label="Loading media">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            style={{ animationDelay: `${i * 0.15}s` }}
            className="h-12 w-2 rounded-full bg-neutral-950 dark:bg-white animate-[bar-loader_1s_ease-in_infinite_alternate]"
          />
        ))}
      </div>
      <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
        Fetching media...
      </p>
    </div>
  );
}
