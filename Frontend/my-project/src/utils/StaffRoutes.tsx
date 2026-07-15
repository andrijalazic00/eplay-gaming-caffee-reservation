import { Navigate, Outlet } from "react-router-dom";
import { userAuth } from "../context/AuthContext";

export default function staffRoutes()
{
    const {isAdmin, isWorker} = userAuth();
    return (isAdmin() || isWorker())
    ? <Outlet /> : <Navigate to="/roommanager" replace/>
}