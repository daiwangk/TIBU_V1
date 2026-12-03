import useRouteTitle from '../layouts/useRouteTitle';
import StateArt from '../components/decor/StateArt';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';

/** 404 page for any unknown route. */
export default function NotFoundPage() {
  useRouteTitle('Page not found');
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-6 py-12">
      <EmptyState heading="h1" className="py-0" title="Page not found"
        text="This page doesn’t exist, or it may have moved." illustration={<StateArt kind="missing" />} />
      <div className="flex gap-3 px-screen">
        <Button to="/">Go home</Button>
        <Button to="/search" variant="secondary">
          Search
        </Button>
      </div>
    </main>
  );
}
