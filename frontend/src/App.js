import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Toaster } from 'sonner';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetail from './pages/EventDetail';
import MyBookings from './pages/MyBookings';
import AdminPanel from './pages/AdminPanel';
import BookingConfirmation from './pages/BookingConfirmation';
import VolunteerForm from './pages/VolunteerForm';
import '@/App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#003fa3',
                color: '#ffffff',
                border: '1px solid #2DE0B0',
              },
              className: 'font-sans',
            }}
          />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/event/:eventId" element={<EventDetail />} />
            <Route path="/event/:eventId/volunteer" element={<VolunteerForm />} />
            <Route path="/booking/:bookingId" element={<BookingConfirmation />} />
            <Route
              path="/my-bookings"
              element={
                <ProtectedRoute>
                  <MyBookings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminPanel />
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
