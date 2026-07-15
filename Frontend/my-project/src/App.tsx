
import { StrictMode } from 'react'
import './App.css'
//React Router DOM that allows us to navigate between different pages in the application
import { BrowserRouter, Route, Routes } from 'react-router-dom' 
import MyReservations from "./pages/MyReservations";
import WorkerPanel from "./pages/WorkerPanel";
//Context
import AuthProvider from './context/AuthContext'
//Pages
import Homepage from './pages/Homepage'
import Login from './pages/Login'
import Register from "./pages/Register"
import RoomManager from "./pages/RoomManager"
import NoMatch from "./pages/NoMatch"
//Utils
import ProtectedRoutes from './utils/ProtectedRoutes'
import StaffRoutes from './utils/StaffRoutes';
//Components
import Room from './components/Room'
import GameBg from './assets/eplay_gaming_background.png'
function App() {
  return (
    <AuthProvider>
    <div className=' flex justify-center min-h-screen w-full'    style={{
    backgroundImage: `url(${GameBg})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  }} >
        <StrictMode>
          <BrowserRouter>
            <Routes>
              <Route element={<ProtectedRoutes />}>
                <Route element={<RoomManager />} path='roommanager'>
                  <Route element={<Room />} path=':roomId' />
                </Route>
                <Route element={<MyReservations />} path='myreservations' />
                <Route element={<MyReservations />} path='profile' />
                <Route element={<StaffRoutes />}>
                  <Route element={<WorkerPanel />} path='workerpanel' />
                </Route>
              </Route>

              <Route element={<Homepage />} path='/' />
              <Route element={<Login />} path='login' />
              <Route element={<Register />} path='register' />
              <Route element={<NoMatch />} path='*' />
            </Routes>
          </BrowserRouter>
        </StrictMode>
      </div>
    </AuthProvider>
  )
}

export default App
