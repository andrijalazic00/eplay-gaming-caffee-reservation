import {createContext, useContext, useState} from 'react'
import type { ReactNode } from 'react'

export type RoleName = 'Admin' | 'Worker' | 'Customer'

export interface AuthUser
{
    id: number;
    name: string;
    role: RoleName;
    roleCode: number;
}

interface AuthContextType
{
    user: AuthUser | null;
    login: (user: AuthUser)=> void;
    logout: () => void;
    isAdmin: () => boolean;
    isWorker: () => boolean;
    isCustomer: () => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const ROLE_MAP: Record<number, RoleName> ={
    100: 'Admin',
    101: 'Worker',
    102: 'Customer',
};

export function resolveRole(code: number): RoleName{
    return ROLE_MAP[code] ?? 'Customer';
}

export default function AuthProvider({children}: {children: ReactNode}){
    const [user, setUser] = useState<AuthUser | null>(()=>{
        try{
            const stored = sessionStorage.getItem('eplay_user');
            return stored ? JSON.parse(stored) : null;
        }catch{
            return null;
        }
    });

    const login = (userData: AuthUser) =>{
        setUser(userData);
        sessionStorage.setItem('eplay_user', JSON.stringify(userData));
        //Temporarily store the status in sessionStorage
};

    const logout = () =>{
        setUser(null);
        sessionStorage.removeItem('eplay_user');
        // Remove the status in sessionStorage when the user logs out
    };


    return(
        <AuthContext.Provider
            value={
                {
                    user,
                    login,
                    logout,
                    isAdmin: () => user?.roleCode == 100,
                    isWorker: () => user?.roleCode == 101,
                    isCustomer: () => user?.roleCode == 102,
                }}
            >
                {children}
            </AuthContext.Provider>
    );
}

    export function userAuth()
    {
        const ctx = useContext(AuthContext);
        if(!ctx) throw new Error('useAuth must be used within AuthProvider');
        return ctx;
    }
