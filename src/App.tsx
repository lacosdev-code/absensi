import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import { supabase } from './lib/supabase';

import Dashboard from './pages/Dashboard';
import Absensi from './pages/Absensi';
import Login from './pages/Login';

function ProtectedRoute({ children, allowedRole }: { children: React.ReactNode, allowedRole?: 'admin' | 'technician' }) {
  const { user } = useAuthStore();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to="/" replace />; // Redirect to home if not authorized
  }

  return <>{children}</>;
}

function App() {
  const { user, setUser } = useAuthStore();

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Fetch profile
        supabase.from('profiles').select('*').eq('id', session.user.id).single()
          .then(({ data }) => {
            if (data) {
               setUser({
                 id: data.id,
                 email: session.user.email!,
                 role: data.role,
                 full_name: data.full_name,
                 team_name: data.team_name,
               });
            }
          });
      }
    })

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
         supabase.from('profiles').select('*').eq('id', session.user.id).single()
          .then(({ data }) => {
            if (data) {
               setUser({
                 id: data.id,
                 email: session.user.email!,
                 role: data.role,
                 full_name: data.full_name,
                 team_name: data.team_name,
               });
            }
          });
      } else {
        setUser(null);
      }
    })

    return () => subscription.unsubscribe()
  }, [setUser])

  return (
    <Router>
      <div className="min-h-screen bg-absensi-bg text-absensi-text">
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/absensi" element={
            <ProtectedRoute allowedRole="technician">
              <Absensi />
            </ProtectedRoute>
          } />
          
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRole="admin">
              <Dashboard />
            </ProtectedRoute>
          } />

          <Route path="/" element={
             user ? (
               user.role === 'admin' ? <Navigate to="/dashboard" replace /> : <Navigate to="/absensi" replace />
             ) : <Navigate to="/login" replace />
          } />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
