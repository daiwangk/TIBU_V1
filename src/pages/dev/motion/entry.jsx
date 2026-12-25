import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import '../../../index.css';
import './layout.css';
import './motion.css';
import MotionLabPage from './MotionLabPage';

if (import.meta.env.DEV || import.meta.env.MODE === 'lab-review') {
  createRoot(document.getElementById('lab')).render(<StrictMode><MotionLabPage /></StrictMode>);
}
