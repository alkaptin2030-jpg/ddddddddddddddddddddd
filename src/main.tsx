import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// تم إزالة اختبار Firebase لتجنب أخطاء المصادقة

createRoot(document.getElementById("root")!).render(<App />);
