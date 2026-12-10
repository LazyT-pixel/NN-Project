import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ScrollToTop from './components/ScrollToTop'
import PredictPage from './pages/PredictPage'
import ResultPage from './pages/ResultPage'
import AdminPage from './pages/AdminPage'
import ModelPage from './pages/ModelPage'

export default function App() {
  return (
    <div className="app">
      <ScrollToTop />
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<PredictPage />} />
          <Route path="/result" element={<ResultPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/model" element={<ModelPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">COMP 258 · Neural Networks Group Project · First-Year Persistence Predictor</footer>
    </div>
  )
}
