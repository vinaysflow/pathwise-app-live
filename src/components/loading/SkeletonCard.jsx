/**
 * SkeletonCard - Loading placeholder component
 * Pure presentational component for loading states
 * Uses existing Tailwind utility classes
 */

export const SkeletonCard = () => {
  return (
    <div className="glass rounded-xl p-6 animate-pulse">
      {/* Icon placeholder */}
      <div className="w-12 h-12 bg-white/20 rounded-lg mb-4"></div>

      {/* Title placeholder */}
      <div className="h-8 bg-white/20 rounded mb-2 w-3/4"></div>

      {/* Subtitle placeholder */}
      <div className="h-4 bg-white/10 rounded w-1/2"></div>
    </div>
  );
};

export const SkeletonList = ({ count = 3 }) => {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="glass rounded-xl p-4 animate-pulse">
          <div className="flex items-center gap-4">
            {/* Avatar placeholder */}
            <div className="w-16 h-16 bg-white/20 rounded-lg flex-shrink-0"></div>

            <div className="flex-1 space-y-2">
              {/* Title placeholder */}
              <div className="h-5 bg-white/20 rounded w-3/4"></div>

              {/* Subtitle placeholder */}
              <div className="h-4 bg-white/10 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const SkeletonGrid = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
};
