import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import Auth from '@/pages/Auth';
import Onboarding from '@/pages/Onboarding';
import Dashboard from '@/pages/Dashboard';
import FoodLog from '@/pages/FoodLog';
import BodyData from '@/pages/BodyData';
import LabResults from '@/pages/LabResults';
import RiskIntelligence from '@/pages/RiskIntelligence';
import AISummary from '@/pages/AISummary';
import Profile from '@/pages/Profile';
import '@/App.css';

const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0A0F1E]">
        <div className="text-gray-400">Loading...</div>
      </div>
    );
  }

  return token ? children : <Navigate to="/" replace />;
};

const AppContent = () => {
  const { token } = useAuth();

  return (
    <>
      <Toaster position="top-right" theme="dark" richColors />
      <Routes>
        <Route path="/" element={token ? <Navigate to="/dashboard" replace /> : <Auth />} />
        <Route path="/onboarding" element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        } />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="food-log" element={<FoodLog />} />
          <Route path="body-data" element={<BodyData />} />
          <Route path="lab-results" element={<LabResults />} />
          <Route path="risk-intelligence" element={<RiskIntelligence />} />
          <Route path="ai-summary" element={<AISummary />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;