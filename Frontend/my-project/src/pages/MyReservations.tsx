import { useState, useEffect } from "react";
import { userAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const host = 'http://localhost:5121';

interface Session {
    id: number;
    timeReservation: string;
    timeReserved: number;
    price: number;
    deviceReserved: { id: number; typeOfDevice: number; room: { id: number; name: string } | null } | null;
    roomReserved: { id: number; name: string } | null;
}

const DEVICE_TYPES: Record<number, string> = { 2: 'PC', 5: 'Console' };

const formatDate = (iso: string) => {
    const d = new Date(iso);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(d.getDate()).padStart(2, '0');
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hour = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${day}-${month}-${year} ${hour}:${min}`;
};

export default function MyReservations() {
    const { user, login } = userAuth();
    const isGuest = sessionStorage.getItem('eplay_guest') === 'true';
    const navigate = useNavigate();

    // ── Reservations state ──
    const [sessions, setSessions] = useState<Session[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    // ── Edit profile state ──
    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [profileFeedback, setProfileFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
    const [savingUsername, setSavingUsername] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    useEffect(() => {
        fetchSessions();
    }, []);

    async function fetchSessions() {
        setLoading(true);
        try {
            const res = await fetch(`${host}/Session/FetchSessionsByUser/${user!.id}`);
            if (!res.ok) throw new Error(`Failed to fetch sessions (${res.status})`);
            const data = await res.json();
            setSessions(data.map((s: any) => ({
                id: s.ID ?? s.id,
                timeReservation: s.TimeReservation ?? s.timeReservation,
                timeReserved: s.TimeReserved ?? s.timeReserved,
                price: s.Price ?? s.price,
                deviceReserved: (() => {
                    const d = s.DeviceReserved ?? s.deviceReserved ?? null;
                    if (!d) return null;
                    return {
                        id: d.ID ?? d.id,
                        typeOfDevice: d.TypeOfDevice ?? d.typeOfDevice,
                        room: d.Room ?? d.room ?? d.inRoom ?? null,
                    };
                })(),
                roomReserved: s.RoomReserved ?? s.roomReserved ?? null,
            })));
        } catch (e: any) {
            setError(e.message ?? "Failed to load reservations");
        } finally {
            setLoading(false);
        }
    }

    async function cancelSession(sessionId: number) {
        try {
            const res = await fetch(`${host}/Session/DeleteSession/${sessionId}`, { method: 'DELETE' });
            if (!res.ok) throw new Error();
            setFeedback(`Reservation #${sessionId} cancelled`);
            setSessions(prev => prev.filter(s => s.id !== sessionId));
        } catch {
            setFeedback(`Failed to cancel reservation #${sessionId}`);
        }
    }

    async function handleSaveUsername() {
        if (!newUsername.trim()) {
            setProfileFeedback({ msg: 'Username cannot be empty.', ok: false });
            return;
        }

        if (!/^[a-zA-Z0-9._\-\s]+$/.test(newUsername.trim())) {
            setProfileFeedback({ msg: 'Username can only contain letters, numbers, spaces, dots, underscores and hyphens.', ok: false });
            return;
        }


        setSavingUsername(true);
        setProfileFeedback(null);
        try {
            const res = await fetch(`${host}/User/UpdateUser/${user!.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Name: newUsername.trim(), Role: user!.roleCode }),
            });
            if (!res.ok) throw new Error();
            const updatedUser = { ...user!, name: newUsername.trim() };
            login(updatedUser);
            setNewUsername('');
            setProfileFeedback({ msg: 'Username updated successfully!', ok: true });
        } catch {
            setProfileFeedback({ msg: 'Failed to update username.', ok: false });
        } finally {
            setSavingUsername(false);
        }
    }

    async function handleSavePassword() {
        if (!newPassword) {
            setProfileFeedback({ msg: 'Password cannot be empty.', ok: false });
            return;
        }
        if (newPassword !== confirmPassword) {
            setProfileFeedback({ msg: 'Passwords do not match.', ok: false });
            return;
        }
        setSavingPassword(true);
        setProfileFeedback(null);
        try {
            const res = await fetch(`${host}/User/UpdatePassword/${user!.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Password: newPassword }),
            });
            if (!res.ok) throw new Error();
            setNewPassword('');
            setConfirmPassword('');
            setProfileFeedback({ msg: 'Password updated successfully!', ok: true });
        } catch {
            setProfileFeedback({ msg: 'Failed to update password.', ok: false });
        } finally {
            setSavingPassword(false);
        }
    }

    if (loading) return <div className="text-cyan-400 text-center mt-16">Loading...</div>;
    if (error) return <div className="text-red-400 text-center mt-16">{error}</div>;

    return (
        <div className="flex flex-col gap-6 p-6 max-w-4xl mx-auto w-full">

            <h1 className="text-3xl font-black text-cyan-200">
                {isGuest ? 'My Reservations' : 'Profile'}
            </h1>

            <button
                onClick={() => navigate('/roommanager')}
                className="border-2 border-b-cyan-400 self-start w-42 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200 hover:bg-blue-500 h-10 px-4 text-center"
            >
                Back
            </button>

            <h2 className="text-xl font-bold text-cyan-300">My Reservations</h2>

            {feedback && (
                <div className="text-emerald-300 bg-emerald-900/30 border border-emerald-700 rounded-xl px-4 py-2 text-sm">
                    {feedback}
                </div>
            )}

            {sessions.length === 0 ? (
                <p className="text-gray-500 italic">You have no reservations.</p>
            ) : (
                <div className="flex flex-col gap-3">
                    {sessions.map(s => (
                        <div key={s.id} className="bg-gray-900 border border-cyan-900 rounded-xl p-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <span className="text-cyan-200 font-bold">Reservation #{s.id}</span>
                                    <div className="text-sm text-gray-400 mt-1 space-y-0.5">
                                        {s.deviceReserved && (
                                            <>
                                                <div>Device: <span className="text-gray-200">
                                                    {DEVICE_TYPES[s.deviceReserved.typeOfDevice] ?? 'Device'} #{s.deviceReserved.id}
                                                </span></div>
                                                <div>Room: <span className="text-gray-200">{s.deviceReserved.room?.name ?? 'N/A'}</span></div>
                                            </>

                                        )}
                                        {s.roomReserved && (
                                            <div>Room: <span className="text-gray-200">{s.roomReserved.name}</span></div>
                                        )}
                                        <div>Date: <span className="text-gray-200">
                                            {formatDate(s.timeReservation)}
                                        </span></div>
                                        <div>Duration: <span className="text-gray-200">{s.timeReserved}h</span></div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <span className="text-cyan-400 font-black text-lg">{s.price.toFixed(2)} RSD</span>
                                    <button
                                        onClick={() => cancelSession(s.id)}
                                        className="text-xs px-3 py-1 rounded-lg border border-red-700 text-red-300 hover:bg-red-900 transition-colors">
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {/* Guest Message that he needs to login in order to see his information */}
            {isGuest ? (
                <span className="text-center text-xs text-yellow-400 border border-yellow-700 rounded-lg px-3 py-1 bg-yellow-900/20">
                    Log in to edit your profile
                </span>
            ) : (
                <div className="flex flex-col gap-4 mt-2">
                    <h2 className="text-xl font-bold text-cyan-300">Edit Profile</h2>

                    {profileFeedback && (
                        <div className={`text-sm rounded-xl px-4 py-2 border ${profileFeedback.ok
                            ? 'text-emerald-300 bg-emerald-900/30 border-emerald-700'
                            : 'text-red-300 bg-red-900/30 border-red-700'}`}>
                            {profileFeedback.msg}
                        </div>
                    )}

                    <div className="bg-gray-900 border border-cyan-900 rounded-xl p-4 flex flex-col gap-3">
                        <h3 className="text-cyan-200 font-semibold text-sm uppercase tracking-wide">
                            Change Username
                        </h3>
                        <p className="text-gray-500 text-xs">Current: <span className="text-gray-300">{user?.name}</span></p>
                        <input
                            type="text"
                            placeholder="New username"
                            value={newUsername}
                            onChange={e => setNewUsername(e.target.value)}
                            className="bg-gray-800 border border-cyan-900 rounded-lg px-3 py-2 text-cyan-100 text-sm placeholder-gray-600 focus:outline-none focus:border-cyan-500"
                        />
                        <button
                            onClick={handleSaveUsername}
                            disabled={savingUsername}
                            className="self-start px-4 py-1.5 rounded-lg bg-cyan-800 hover:bg-cyan-700 text-cyan-100 text-sm font-semibold transition-colors disabled:opacity-50"
                        >
                            {savingUsername ? 'Saving…' : 'Save Username'}
                        </button>
                    </div>

                    <div className="bg-gray-900 border border-cyan-900 rounded-xl p-4 flex flex-col gap-3">
                        <h3 className="text-cyan-200 font-semibold text-sm uppercase tracking-wide">
                            Change Password
                        </h3>
                        <input
                            type="password"
                            placeholder="New password"
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            className="bg-gray-800 border border-cyan-900 rounded-lg px-3 py-2 text-cyan-100 text-sm placeholder-gray-600 focus:outline-none focus:border-cyan-500"
                        />
                        <input
                            type="password"
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            className="bg-gray-800 border border-cyan-900 rounded-lg px-3 py-2 text-cyan-100 text-sm placeholder-gray-600 focus:outline-none focus:border-cyan-500"
                        />
                        <button
                            onClick={handleSavePassword}
                            disabled={savingPassword}
                            className="self-start px-4 py-1.5 rounded-lg bg-cyan-800 hover:bg-cyan-700 text-cyan-100 text-sm font-semibold transition-colors disabled:opacity-50"
                        >
                            {savingPassword ? 'Saving…' : 'Save Password'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}