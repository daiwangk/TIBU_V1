import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import '../../../index.css';
import ComponentReview from './ComponentReview';

createRoot(document.getElementById('root')).render(
  <MemoryRouter>
    <main>
      <ComponentReview />
      <Toaster position="top-center" />
    </main>
  </MemoryRouter>,
);
