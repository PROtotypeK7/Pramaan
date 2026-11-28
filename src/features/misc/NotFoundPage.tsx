import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../../components/ui/primitives';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="text-lg font-semibold text-navy">Page not found</h1>
      <p className="max-w-sm text-sm text-slate-500">The page you're looking for doesn't exist or may have moved.</p>
      <Link to="/dashboard">
        <Button size="sm">Return to dashboard</Button>
      </Link>
    </div>
  );
}
