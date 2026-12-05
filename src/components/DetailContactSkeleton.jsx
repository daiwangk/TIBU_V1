import Skeleton from './ui/Skeleton';

export default function DetailContactSkeleton() {
  return (
    <div className="detail-contact marketplace-contact" aria-hidden="true">
      <div className="contact-heading section-heading">
        <Skeleton className="h-[1lh] max-w-28" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-11 rounded-full" />
        <Skeleton className="h-11 rounded-full" />
      </div>
      <Skeleton className="h-11 rounded-full" />
    </div>
  );
}
