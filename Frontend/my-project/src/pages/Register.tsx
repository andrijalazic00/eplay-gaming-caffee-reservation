import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import type React from "react";


const host = 'http://localhost:5121'

export default function Register() {
    const navigate = useNavigate();
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const name = (formData.get('Username') as string).trim();
        const password = formData.get('Password') as string;
        const confirm = formData.get('Confirm') as string;

        if (password !== confirm) {
            setError('Passwords do not match');
            return;
        }

        if (!/^[a-zA-Z0-9._\-\s]+$/.test(name)) {
            setError('Username can only contain letters, numbers, spaces, dots, underscores and hyphens.');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${host}/User/AddUser`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Name: name, Password: password, Role: 102 }),
            });
            if (!res.ok) {
                const message = await res.text();
                throw new Error(message || `Registration failed (${res.status})`);
            }

            navigate('/login');
        }
        catch (e: any) {
            setError(e.message ?? 'Registration failed.');
        }
        finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex flex-col align-middle items-center justify-center">
            <div className=" text-3xl text-cyan-200 font-semibold">Register</div>
            <form onSubmit={handleSubmit} className="flex flex-col justify-center items-center">
                <div className=" text-cyan-500 items-center"> Username:</div>
                <input type="text" name="Username" className=" border-3 border-cyan-400  rounded-xl text-cyan-500 h-10 w-50" />
                <div className=" text-cyan-500"> Password:</div>
                <input type="password" name="Password" className=" border-3 border-cyan-400  rounded-xl text-cyan-500 h-10 w-50 justify-center" />
                <div className=" text-cyan-500"> Confirm Password:</div>
                <input type="password" name="Confirm" className=" border-3 border-cyan-400  rounded-xl text-cyan-500 h-10 w-50 justify-center" />
                <button type='submit' disabled={loading} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200  hover:bg-blue-500 h-10 text-center"
                >{loading ? 'Registering...' : 'Register'}</button>
                <button onClick={() => navigate('/')} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200  hover:bg-blue-500 h-10 text-center">Back to Main Menu</button>
                {error && <div className="text-red-400 text-center bg-red-900/30 border border-red-800 rounded-xl m-5">
                    {error}
                </div>}
                <Link to='/login' className=" text-cyan-400 hover:text-cyan-950 text-center">Already Registered?</Link>
            </form>
        </div>
    );
}