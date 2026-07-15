import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { userAuth, resolveRole } from '../context/AuthContext'

const host = 'http://localhost:5121'

export default function Login() {
    const navigate = useNavigate();
    const { login } = userAuth();
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formingData = new FormData(e.currentTarget);
        const username = (formingData.get('Username') as string).trim();
        const password = formingData.get('Password') as string;
        if (!username || !password) return;

        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${host}/User/Login/${encodeURIComponent(username)}/${encodeURIComponent(password)}`);
            if (!res.ok) throw new Error('Incorrect username or password');
            const data = await res.json();

            const roleCode: number = data.Role ?? data.role;
            const name: string = data.Name ?? data.name ?? username;

            const userId: number = data.ID ?? data.id ?? 0;

            login({ id: userId, name, role: resolveRole(roleCode), roleCode });
            navigate('/roommanager');
        }
        catch (e: any) {
            setError(e.message ?? 'Login failed.');
        }
        finally {
            setLoading(false);
        }
    }

    return (

        <>
            <form method="post" onSubmit={handleSubmit} className="flex flex-col justify-center align-middle items-center">
                <div className=" text-3xl text-cyan-200 self-center font-semibold">
                    Login
                </div>

                <div className=" text-cyan-500"> Username:</div>
                <input type="text" name="Username" className=" border-3 border-cyan-400  rounded-xl text-cyan-500 h-10 w-50" required />
                <div className=" text-cyan-500"> Password:</div>
                <input type="password" name="Password" className=" border-3 border-cyan-400  rounded-xl text-cyan-500 h-10 w-50" required />

                {error && <div className="text-red-400 text-center bg-red-900/30 border border-red-800 rounded-xl m-5">
                    {error}
                </div>}

                <button type="submit" disabled={loading} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200  hover:bg-blue-500 h-10 text-center"
                >{loading ? 'Logging in...' : 'Log in'}</button>
                <button onClick={() => navigate('/')} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200  hover:bg-blue-500 h-10 text-center">Cancel</button>
                <Link to='/register' className=" text-cyan-400 hover:text-cyan-950 text-center">Make a new Account</Link>
            </form>

        </>
    );
}