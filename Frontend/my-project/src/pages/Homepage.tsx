import { useNavigate } from "react-router-dom";
import { userAuth } from "../context/AuthContext";

const host = 'http://localhost:5121';

export default function Homepage() {
    const navigate = useNavigate();
    const { login } = userAuth();

    const handleGuest = async () => {
        try {
            const guestName = `Guest_${Date.now()}`;
            // Add a new guest user to the backend to temporarily create a session for them.
            const res = await fetch(`${host}/User/AddUser`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Name: guestName, Password: 'guest', Role: 102 })
            });
            if (!res.ok) throw new Error('AddUser failed');

            const allRes = await fetch(`${host}/User/FetchAllUsers`);
            const allUsers: any[] = await allRes.json();
            const match = allUsers.find((u: any) => (u.Name ?? u.name) === guestName);
            // If the user was successfully added, guest is logged in and navigated to the room manager.
            if (!match) throw new Error('Match not found');
            login({ id: match.id, name: guestName, role: 'Customer', roleCode: 102 });

            sessionStorage.setItem('eplay_guest', 'true');
            navigate('roommanager');
        } catch (e: any) {
            console.error('Guest error:', e.message);
            alert('Failed to create guest session. Try again.');
        }
    };

    return (
        <div className="flex flex-col justify-center">
            <h1 className="self-center p-12 text-4xl font-bold font text-cyan-200 text-center">ePlay <br />Reserve your game</h1>
            <button onClick={handleGuest} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200 hover:bg-blue-500 h-10 text-center">Guest</button>
            <button onClick={() => navigate('login')} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200 hover:bg-blue-500 h-10 text-center">Login</button>
            <button onClick={() => navigate('register')} className="border-2 border-b-cyan-400 self-center w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200 hover:bg-blue-500 h-10 text-center">Register</button>
        </div>
    );
}