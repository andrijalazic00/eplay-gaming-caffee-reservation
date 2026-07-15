import { Navigate,Outlet } from 'react-router-dom'
import { userAuth } from '../context/AuthContext'


export default function ProtectedRoutes()
{

    const {user} = userAuth();
    return(
        user ? <Outlet /> : <Navigate to="/" />
    )
}