import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { userAuth } from '../context/AuthContext';
//Komentar da bih ponovo komitovao
const host = 'http://localhost:5121';

// ── Types ─────────────────────────────────────────────────────────────────────
interface User {
    ID: number;
    Name: string;
    Role: number;
}

interface Room {
    ID: number;
    Name: string;
    FreeConsoles: number;
    FreePCs: number;
    PricePerHour: number;
    Availability: number;
}

interface Device {
    ID: number;
    TypeOfDevice: number;
    CPU: string;
    GPU: string | null;
    RAM: string;
    Storage: string;
    ConsoleName: string | null;
    PricePerHour: number;
    Availability: number;
    RoomID: number;
}

interface Session {
    ID: number;
    TimeReservation: string;
    TimeReserved: number;
    Price: number;
    DeviceReserved: { ID: number; TypeOfDevice: number; Room: { id: number; name: string } | null } | null;
    RoomReserved: { ID: number; Name: string } | null;
    UserReservedBy: { ID: number; Name: string };
}

const ROLE_LABELS: Record<number, string> = { 100: 'Admin', 101: 'Worker', 102: 'Customer' };
const ROLE_COLORS: Record<string, string> = {
    Admin: 'bg-red-900/60 text-red-300 border-red-700',
    Worker: 'bg-yellow-900/60 text-yellow-300 border-yellow-700',
    Customer: 'bg-emerald-900/60 text-emerald-300 border-emerald-700',
};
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

const ROOM_AVAILABLE: Record<number, { label: string; colors: string }> = {
    7: { label: 'Available', colors: 'text-emerald-400' },
    8: { label: 'In Use', colors: 'text-yellow-400' },
    9: { label: 'Closed', colors: 'text-red-400' },
};
const DEVICE_AVAILABLE: Record<number, { label: string; colors: string }> = {
    3: { label: 'Available', colors: 'text-emerald-400' },
    4: { label: 'In Use', colors: 'text-yellow-400' },
    6: { label: 'Maintenance', colors: 'text-red-400' },
};

// ── Main AdminPanel ───────────────────────────────────────────────────────────
export default function AdminPanel() {
    const navigate = useNavigate();
    const { user, isAdmin, isWorker } = userAuth();
    const [tab, setTab] = useState<'rooms' | 'devices' | 'sessions' | 'users' | 'profile'>('rooms');
    const roleColor = ROLE_COLORS[user?.role ?? 'Customer'];

    if (!isAdmin() && !isWorker()) {
        navigate('/roommanager');
        return null;
    }

    const tabs = [
        { key: 'rooms', label: ' Rooms', show: true },
        { key: 'devices', label: ' Devices', show: true },
        { key: 'sessions', label: ' Reservations', show: true },
        { key: 'users', label: ' Users', show: true },
        { key: 'profile', label: ' Profile', show: true },
    ].filter(t => t.show);

    return (
        <div className="flex flex-col min-h-screen w-screen">
            {/* Navbar */}
            <nav className="flex items-center justify-between bg-gray-900/95 border-b border-cyan-900 px-5 py-3 sticky top-0 z-30">
                <button onClick={() => navigate('/roommanager')} className="border-2 border-b-cyan-400 self-start w-22 m-2 rounded-2xl bg-cyan-950 font-bold font text-cyan-200 hover:bg-blue-500 h-10 px-4 text-center">
                    Back
                </button>
                <span className="text-cyan-300 font-bold text-sm"> Control Panel</span>
                <div className="flex items-center gap-2">
                    <span className="text-gray-400 text-sm hidden sm:inline">{user?.name}</span>
                    <span className={`text-xs font-semibold border px-2.5 py-0.5 rounded-full ${roleColor}`}>
                        {user?.role}
                    </span>
                </div>
            </nav>

            <div className="flex flex-col items-center flex-1 px-4 py-6 gap-4 w-full max-w-4xl mx-auto">
                {/* Tab bar */}
                <div className="flex gap-2 w-full border-b border-gray-800 pb-3 justify-center">
                    {tabs.map(t => (
                        <button key={t.key} onClick={() => setTab(t.key as any)}
                            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${tab === t.key
                                ? 'bg-cyan-800 text-cyan-100 border border-cyan-600'
                                : 'text-gray-400 hover:text-cyan-200 hover:bg-gray-800'
                                }`}>
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* Tab content */}
                <div className="w-full">
                    {tab === 'rooms' && <RoomsTab />}
                    {tab === 'devices' && <DevicesTab />}
                    {tab === 'sessions' && <SessionsTab />}
                    {tab === 'users' && <UsersTab />}
                    {tab === 'profile' && <ProfileTab />}
                </div>
            </div>
        </div>
    );
}

// ── Rooms Tab ─────────────────────────────────────────────────────────────────
function RoomsTab() {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showAdd, setShowAdd] = useState(false);
    const [editing, setEdit] = useState<Room | null>(null);
    const { isAdmin } = userAuth();

    const fetchRooms = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${host}/Room/FetchAllRooms`);
            const raw: any[] = await res.json();
            setRooms(raw.map((r, i) => ({
                ID: r.ID ?? r.id ?? i + 1,
                Name: r.Name ?? r.name,
                FreeConsoles: r.FreeConsoles ?? r.freeConsoles ?? 0,
                FreePCs: r.FreePCs ?? r.freePCs ?? 0,
                PricePerHour: r.PricePerHour ?? r.pricePerHour ?? 0,
                Availability: r.Availability ?? r.availability ?? 7,
            })));
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchRooms(); }, []);

    const deleteRoom = async (id: number) => {
        if (!confirm('Delete this room?')) return;
        await fetch(`${host}/Room/DeleteRoom/${id}`, { method: 'DELETE' });
        fetchRooms();
    };

    if (loading) return <Spinner />;
    if (error) return <ErrorMsg msg={error} />;

    return (
        <>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-cyan-300 font-bold text-lg">Rooms ({rooms.length})</h2>
                <button onClick={() => setShowAdd(true)}
                    className="border border-cyan-700 rounded-xl px-4 py-2 text-cyan-300 text-sm font-semibold hover:bg-cyan-900 transition-colors">
                    + Add Room
                </button>
            </div>

            <div className="flex flex-col gap-2">
                {rooms.map(r => {
                    const avail = ROOM_AVAILABLE[r.Availability] ?? { label: 'Unknown', colors: 'text-gray-400' };
                    return (
                        <div key={r.ID} className="bg-gray-900 border border-gray-700 rounded-2xl p-4 flex items-center justify-between">
                            <div>
                                <p className="text-cyan-200 font-bold">{r.Name}</p>
                                <p className="text-gray-400 text-xs mt-0.5">
                                    {r.FreePCs} PCs ·  {r.FreeConsoles} Consoles · {(r.PricePerHour).toFixed(2)} RSD/hr ·{' '}
                                    <span className={avail.colors}>{avail.label}</span>
                                </p>
                            </div>
                            <div className='flex gap-2'>
                                <button onClick={() => setEdit(r)}
                                    className="text-cyan-400 hover:text-cyan-200 text-xs border border-cyan-800 rounded-lg px-3 py-1 hover:bg-cyan-900/30 transition-colors">
                                    Edit
                                </button>
                                {isAdmin() &&
                                    <button onClick={() => deleteRoom(r.ID)}
                                        className="text-red-500 hover:text-red-300 text-xs border border-red-800 rounded-lg px-3 py-1 hover:bg-red-900/30 transition-colors">
                                        Delete
                                    </button>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {showAdd && (
                <AddRoomModal onClose={() => setShowAdd(false)} onSuccess={() => { setShowAdd(false); fetchRooms(); }} />
            )}
            {editing && (
                <EditRoomModal room={editing} onClose={() => setEdit(null)} onSuccess={() => { setEdit(null); fetchRooms(); }} />
            )}
        </>
    );
}

// ── Devices Tab ───────────────────────────────────────────────────────────────
function DevicesTab() {
    const [devices, setDevices] = useState<Device[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showAdd, setShowAdd] = useState(false);
    const [editing, setEdit] = useState<Device | null>(null);
    const { isAdmin } = userAuth();

    const fetchDevices = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${host}/Device/FetchAllDevices`);
            const raw: any[] = await res.json();
            setDevices(raw.map((d, i) => ({
                ID: d.ID ?? d.id ?? i + 1,
                TypeOfDevice: d.TypeOfDevice ?? d.typeOfDevice,
                CPU: d.CPU ?? d.cpu ?? null,
                GPU: d.GPU ?? d.gpu ?? null,
                RAM: d.RAM ?? d.ram ?? null,
                Storage: d.Storage ?? d.storage,
                ConsoleName: d.ConsoleName ?? d.consoleName ?? null,
                PricePerHour: d.PricePerHour ?? d.pricePerHour ?? 0,
                Availability: d.Availability ?? d.availability,
                RoomID: d.RoomID ?? d.roomID ?? 0,
            })));
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchDevices(); }, []);

    const deleteDevice = async (id: number) => {
        if (!confirm('Delete this device?')) return;
        await fetch(`${host}/Device/DeleteDevice/${id}`, { method: 'DELETE' });
        fetchDevices();
    };

    if (loading) return <Spinner />;
    if (error) return <ErrorMsg msg={error} />;

    return (
        <>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-cyan-300 font-bold text-lg">Devices ({devices.length})</h2>
                <button onClick={() => setShowAdd(true)}
                    className="border border-cyan-700 rounded-xl px-4 py-2 text-cyan-300 text-sm font-semibold hover:bg-cyan-900 transition-colors">
                    + Add Device
                </button>
            </div>

            <div className="flex flex-col gap-2">
                {devices.map(d => {
                    const avail = DEVICE_AVAILABLE[d.Availability] ?? { label: 'Unknown', colors: 'text-gray-400' };
                    const type = DEVICE_TYPES[d.TypeOfDevice] ?? 'Device';
                    return (
                        <div key={d.ID} className="bg-gray-900 border border-gray-700 rounded-2xl p-4 flex items-center justify-between">
                            <div>
                                <p className="text-cyan-200 font-bold">{type} #{d.ID} <span className="text-gray-500 font-normal text-xs">Room: {d.RoomID}</span></p>
                                <p className="text-gray-400 text-xs mt-0.5">
                                    {d.TypeOfDevice == 5 ? (d.ConsoleName)
                                        : `CPU: ${d.CPU ?? '—'} · GPU: ${d.GPU ?? '—'} · RAM: ${d.RAM ?? '—'}`}
                                    · {d.Storage} · {(d.PricePerHour ?? 0).toFixed(2)} RSD/hr ·{' '}
                                    <span className={avail.colors}>{avail.label}</span>
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setEdit(d)}
                                    className="text-cyan-400 hover:text-cyan-200 text-xs border border-cyan-800 rounded-lg px-3 py-1 hover:bg-cyan-900/30 transition-colors">
                                    Edit
                                </button>
                                {isAdmin() &&
                                    <button onClick={() => deleteDevice(d.ID)}
                                        className="text-red-500 hover:text-red-300 text-xs border border-red-800 rounded-lg px-3 py-1 hover:bg-red-900/30 transition-colors">
                                        Delete
                                    </button>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {showAdd && (
                <AddDeviceModal onClose={() => setShowAdd(false)} onSuccess={() => { setShowAdd(false); fetchDevices(); }} />
            )}
            {editing && (
                <EditDeviceModal device={editing} onClose={() => setEdit(null)} onSuccess={() => { setEdit(null); fetchDevices(); }} />
            )}
        </>
    );
}

// ── Sessions Tab ──────────────────────────────────────────────────────────────
function SessionsTab() {
    const [sessions, setSession] = useState<Session[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchSessions = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${host}/Session/FetchAllSessions`);
            const raw: any[] = await res.json();
            setSession(raw.map((s, i) => ({
                ID: s.id ?? s.ID ?? i + 1,
                TimeReservation: s.timeReservation ?? s.TimeReservation,
                TimeReserved: s.timeReserved ?? s.TimeReserved,
                Price: s.price ?? s.Price,
                DeviceReserved: (() => {
                    const d = s.DeviceReserved ?? s.deviceReserved ?? null;
                    if (!d) return null;
                    return {
                        ID: d.ID ?? d.id,
                        TypeOfDevice: d.TypeOfDevice ?? d.typeOfDevice,
                        Room: d.Room ?? d.room ?? d.inRoom ?? null,
                    };
                })(),
                RoomReserved: s.roomReserved ? {
                    ID: s.roomReserved.id ?? s.roomReserved.ID,
                    Name: s.roomReserved.name ?? s.roomReserved.Name,
                } : null,
                UserReservedBy: {
                    ID: s.userReservedBy?.id ?? s.userReservedBy?.ID,
                    Name: s.userReservedBy?.name ?? s.userReservedBy?.Name,
                },
            })));
            console.log(raw);
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchSessions(); }, []);
    const deleteSession = async (id: number) => {
        if (!confirm('Delete this reservation?')) return;
        await fetch(`${host}/Session/DeleteSession/${id}`, { method: 'DELETE' });
        fetchSessions();
    };

    if (loading) return <Spinner />;
    if (error) return <ErrorMsg msg={error} />;

    return (
        <>
            <h2 className="text-cyan-300 font-bold text-lg mb-4">Reservations ({sessions.length})</h2>
            <div className="flex flex-col gap-2">
                {sessions.length === 0 && <p className="text-gray-500 italic text-center py-8">No reservations found.</p>}
                {sessions.map(s => (
                    <div key={s.ID} className="bg-gray-900 border border-cyan-900 rounded-xl p-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <span className="text-cyan-200 font-bold">
                                    Session #{s.ID} · <span className="text-gray-300 font-normal">{s.UserReservedBy.Name}</span>
                                </span>
                                <div className="text-sm text-gray-400 mt-1 space-y-0.5">
                                    {s.DeviceReserved ? (
                                        <>
                                            <div>Device: <span className="text-gray-200">
                                                {DEVICE_TYPES[s.DeviceReserved.TypeOfDevice] ?? 'Device'} #{s.DeviceReserved.ID}
                                            </span></div>
                                            <div>Room: <span className="text-gray-200">
                                                {s.DeviceReserved.Room?.name ?? 'N/A'}
                                            </span></div>
                                        </>

                                    ) : s.RoomReserved ? (
                                        <div>Room: <span className="text-gray-200">{s.RoomReserved.Name}</span></div>
                                    ) : null}
                                    <div>Date: <span className="text-gray-200">{formatDate(s.TimeReservation)}</span></div>
                                    <div>Duration: <span className="text-gray-200">{s.TimeReserved}h</span></div>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                                <span className="text-cyan-400 font-black text-lg">{s.Price.toFixed(2)} RSD</span>
                                <button onClick={() => deleteSession(s.ID)}
                                    className="text-red-500 hover:text-red-300 text-xs border border-red-800 rounded-lg px-3 py-1 hover:bg-red-900/30 transition-colors">
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}

// ── Users Tab ────────────────────────────────────────────────────
function UsersTab() {
    const [users, setUser] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEdit] = useState<User | null>(null);
    const [error, setError] = useState<string | null>(null);
    const { isAdmin } = userAuth();

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${host}/User/FetchAllUsers`);
            const raw: any[] = await res.json();
            setUser(raw.map((u, i) => ({
                ID: u.id ?? u.ID ?? i + 1,
                Name: u.Name ?? u.name,
                Role: u.Role ?? u.role
            })));

        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchUsers(); }, []);

    const deleteUser = async (id: number) => {
        if (!confirm('Delete this user? Their reservations will also be deleted.')) return;
        await fetch(`${host}/User/RemoveUser/${id}`, { method: 'DELETE' });
        fetchUsers();
    };

    if (loading) return <Spinner />;
    if (error) return <ErrorMsg msg={error} />;

    return (
        <>
            <h2 className="text-cyan-300 font-bold text-lg mb-4">Users ({users.length})</h2>
            <div className="flex flex-col gap-2">
                {users.map(u => (
                    <div key={u.ID} className="bg-gray-900 border border-gray-700 rounded-2xl p-4 flex items-center justify-between">
                        <div>
                            <p className="text-cyan-200 font-bold">{u.Name}</p>
                            <p className="text-gray-400 text-xs mt-0.5">
                                ID: {u.ID} · Role: <span className={
                                    u.Role === 100 ? 'text-red-400' :
                                        u.Role === 101 ? 'text-yellow-400' : 'text-emerald-400'
                                }>{ROLE_LABELS[u.Role] ?? 'Unknown'}</span>
                            </p>
                        </div >
                        {u.Role != 100 &&
                            <div className="flex gap-2">

                                {isAdmin() &&
                                    <button onClick={() => setEdit(u)}
                                        className="text-cyan-400 hover:text-cyan-200 text-xs border border-cyan-800 rounded-lg px-3 py-1 hover:bg-cyan-900/30 transition-colors">
                                        Edit
                                    </button>}

                                
                                    { (u.Role === 102 || isAdmin()) &&
                                        <button onClick={() => deleteUser(u.ID)}
                                    className="text-red-500 hover:text-red-300 text-xs border border-red-800 rounded-lg px-3 py-1 hover:bg-red-900/30 transition-colors">
                                    Delete
                                </button>}
                            </div>}
                    </div>
                ))}
            </div>

            {editing && (
                <EditUserModal user={editing} onClose={() => setEdit(null)} onSuccess={() => { setEdit(null); fetchUsers(); }} />
            )}
        </>
    );
}

// ── Add Room Modal ────────────────────────────────────────────────────────────
function AddRoomModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async () => {
        if (!name || !price) { setError('All fields required.'); return; }
        setLoading(true);
        try {
            const res = await fetch(`${host}/Room/AddRoom`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Name: name, PricePerHour: parseFloat(price), Availability: 7 }),
            });
            if (!res.ok) throw new Error(await res.text());
            onSuccess();
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    return (
        <Modal title="Add Room" onClose={onClose}>
            <Field label="Room Name">
                <Input value={name} onChange={setName} placeholder="e.g. Room A" />
            </Field>
            <Field label="Price Per Hour (RSD)">
                <Input type="number" value={price} onChange={setPrice} placeholder="e.g. 5.00" />
            </Field>
            {error && <ErrorMsg msg={error} />}
            <SubmitBtn onClick={handleSubmit} loading={loading} label="Add Room" />
        </Modal>
    );
}

// ── Add Device Modal ──────────────────────────────────────────────────────────
function AddDeviceModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
    const [type, setType] = useState('2');
    const [cpu, setCpu] = useState('');
    const [gpu, setGpu] = useState('');
    const [ram, setRam] = useState('');
    const [storage, setStorage] = useState('');
    const [consoleName, setConsoleName] = useState('');
    const [price, setPrice] = useState('');
    const [roomId, setRoomId] = useState('');
    const [rooms, setRooms] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isPC = type === '2';

    useEffect(() => {
        (async () => {
            try {
                const res = await fetch("http://localhost:5121/Room/FetchAllRooms");
                if (!res.ok) throw new Error(`Failed to fetch rooms (${res.status})`);
                const raw: any[] = await res.json();

                const mapped: any[] = raw.map((r) => ({
                    ID: r.ID ?? r.id,
                    Name: r.Name ?? r.name
                }));
                setRooms(mapped);
            }
            catch (err: any) {
                setError(err.message ?? "Failed loading rooms");
            }
            finally {
                setLoading(false);
            }
        })();

    }, []);

    const handleSubmit = async () => {

        if (!price || !roomId) { setError('Price and Room required.'); return; }
        if (!storage) { setError('Storage required for Device'); return; }
        if (isPC && (!cpu || !ram)) { setError('CPU, RAM are required for PC'); return; }
        if (!isPC && !consoleName) { setError('Console name is required'); return; }


        setLoading(true);
        try {
            const body: any = {
                TypeOfDevice: parseInt(type),
                Availability: 3,
                PricePerHour: parseFloat(price),
                RoomID: parseInt(roomId),
                Storage: storage
            };

            if (isPC) {
                body.CPU = cpu; body.GPU = gpu || null; body.RAM = ram;
            } else {
                body.ConsoleName = consoleName;
            }


            const res = await fetch(`${host}/Device/AddDevice`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            if (!res.ok) throw new Error(await res.text());
            onSuccess();
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    return (
        <Modal title="Add Device" onClose={onClose}>
            <Field label="Type">
                <select value={type} onChange={(e) => setType(e.target.value)}
                    className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 w-full focus:outline-none focus:border-cyan-400 text-sm">
                    <option value="2"> PC</option>
                    <option value="5"> Console</option>
                </select>
            </Field>
            <Field label="Room">
                <select value={roomId} onChange={(e) => setRoomId(e.target.value)}
                    className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 w-full focus:outline-none focus:border-cyan-400 text-sm">
                    <option value="">- Select Room -</option>
                    {rooms.length === 0
                        ? <option disabled>Loading rooms...</option>
                        :
                        rooms.map(r => (
                            <option key={r.ID} value={String(r.ID)}>
                                {r.Name}
                            </option>
                        ))
                    }
                </select>
            </Field>

            {isPC ? (
                <>
                    <Field label="CPU"><Input value={cpu} onChange={setCpu} placeholder="e.g. Intel i7-12700K" /></Field>
                    <Field label="GPU (optional)"><Input value={gpu} onChange={setGpu} placeholder="e.g. RTX 4070" /></Field>
                    <Field label="RAM"><Input value={ram} onChange={setRam} placeholder="e.g. 16GB DDR5" /></Field>
                </>
            ) : (
                <Field label="Console Name">
                    <select value={consoleName} onChange={((e) => setConsoleName(e.target.value))}
                        className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 w-full focus:outline-none focus:border-cyan-400 text-sm">
                        <option value=""> - Select Console - </option>
                        <option value="PlayStatation 4">PlayStatation 4</option>
                        <option value="PlayStatation 5">PlayStatation 5</option>
                        <option value="Xbox One">Xbox One</option>
                        <option value="Xbox Series S">Xbox Series S</option>
                        <option value="Xbox Series X">Xbox Series X</option>
                    </select>
                </Field>
            )}

            <Field label="Storage"><Input value={storage} onChange={setStorage} placeholder="e.g. 1TB NVMe" /></Field>
            <Field label="Price Per Hour (RSD)"><Input type="number" value={price} onChange={setPrice} placeholder="e.g. 3.50" /></Field>
            {error && <ErrorMsg msg={error} />}
            <SubmitBtn onClick={handleSubmit} loading={loading} label="Add Device" />
        </Modal>
    );
}
// ──Edit Room Modal ─────────────────────────────────────────────────────────
function EditRoomModal({ room, onClose, onSuccess }: { room: Room; onClose: () => void; onSuccess: () => void }) {
    const [name, setName] = useState(room.Name);
    const [pricePerHour, setPricePerHour] = useState(String(room.PricePerHour));
    const [avail, setAvail] = useState(String(room.Availability));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);


    const handleSubmit = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${host}/Room/UpdateRoom/${room.ID}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    Name: name,
                    PricePerHour: parseFloat(pricePerHour),
                    Availability: parseInt(avail)
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            onSuccess();
        }
        catch (e: any) {
            setError(e.message);
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <Modal title={`Edit Room#${room.ID}`} onClose={onClose}>
            <Field label='Name'><Input value={name} onChange={setName} /></Field>
            <Field label='Price per hour (RSD)'><Input value={pricePerHour} onChange={setPricePerHour} /></Field>
            <Field label='Availability'>
                <select value={avail} onChange={(e) => setAvail(e.target.value)}
                    className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 w-full focus:outline-none focus:border-cyan-400 text-sm">
                    <option value="7">Available</option>
                    <option value="8">In Use</option>
                    <option value="9">Closed</option>
                </select>
            </Field>
            {error && <ErrorMsg msg={error} />}
            <SubmitBtn onClick={handleSubmit} loading={loading} label="Save Changes" />
        </Modal>
    );

}
// ── Edit Device Modal ─────────────────────────────────────────────────────────
function EditDeviceModal({ device, onClose, onSuccess }: { device: Device; onClose: () => void; onSuccess: () => void }) {
    const [cpu, setCpu] = useState(device.CPU);
    const [gpu, setGpu] = useState(device.GPU ?? '');
    const [ram, setRam] = useState(device.RAM);
    const [storage, setStorage] = useState(device.Storage);
    const [price, setPrice] = useState(String(device.PricePerHour));
    const [avail, setAvail] = useState(String(device.Availability));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isPC = device.TypeOfDevice === 2;
    const ConsoleName = device.ConsoleName;

    const handleSubmit = async () => {

        if (!storage) { setError('Storage required for device'); return; }
        if (isPC && (!cpu || !ram)) { setError('CPU, RAM are required for PCs '); return; };
        if (!isPC && !ConsoleName) { setError('Console name is required'); return; }

        setLoading(true);
        try {

            const body: any = {
                Availability: parseInt(avail),
                PricePerHour: parseFloat(price),
                Storage: device.Storage
            }

            if (isPC) {
                body.CPU = cpu; body.GPU = gpu || null; body.RAM = ram;
            }


            const res = await fetch(`${host}/Device/UpdateDevice/${device.ID}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (!res.ok) throw new Error(await res.text());
            onSuccess();
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    return (
        <Modal title={`Edit Device #${device.ID}`} onClose={onClose}>
            {isPC && (
                <>
                    <Field label="CPU"><Input value={cpu} onChange={setCpu} /></Field>
                    <Field label="GPU (optional)"><Input value={gpu} onChange={setGpu} /></Field>
                    <Field label="RAM"><Input value={ram} onChange={setRam} /></Field>
                </>
            )}

            <Field label="Storage"><Input value={storage} onChange={setStorage} /></Field>
            <Field label="Price Per Hour (RSD)"><Input type="number" value={price} onChange={setPrice} /></Field>
            <Field label="Availability">
                <select value={avail} onChange={(e) => setAvail(e.target.value)}
                    className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 w-full focus:outline-none focus:border-cyan-400 text-sm">
                    <option value="3">Available</option>
                    <option value="4">In Use</option>
                    <option value="6">Maintenance</option>
                </select>
            </Field>
            {error && <ErrorMsg msg={error} />}
            <SubmitBtn onClick={handleSubmit} loading={loading} label="Save Changes" />
        </Modal>
    );
}
// ── Edit User Modal ───────────────────────────────────────────────────────────
function EditUserModal({ user, onClose, onSuccess }: { user: User; onClose: () => void; onSuccess: () => void }) {
    const [username, setUsername] = useState(user.Name);
    const [role, setRole] = useState(String(user.Role));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${host}/User/UpdateUser/${user.ID}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    Name: username,
                    Role: parseInt(role)
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            onSuccess();
        } catch (e: any) { setError(e.message); }
        finally { setLoading(false); }
    };

    return (
        <Modal title={`Edit User #${user.ID}`} onClose={onClose}>
            <Field label="Username "><Input value={username} onChange={setUsername}></Input></Field>
            <Field label="Role">
                <select value={role} onChange={(e) => setRole(e.target.value)}
                    className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 w-full focus:outline-none focus:border-cyan-400 text-sm">
                    <option value="100">Admin</option>
                    <option value="101">Worker</option>
                    <option value="102">User</option>
                </select>
            </Field>
            {error && <ErrorMsg msg={error} />}
            <SubmitBtn onClick={handleSubmit} loading={loading} label="Save Changes" />
        </Modal>
    );
}
// ── Reusable UI components ───────────────────────────────────────────────────────
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl overflow-y-auto max-h-[90vh]">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-xl font-black text-cyan-200">{title}</h3>
                    <button onClick={onClose} className="text-gray-600 hover:text-white text-2xl leading-none">&times;</button>
                </div>
                <div className="flex flex-col gap-3">{children}</div>
            </div>
        </div>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <label className="text-cyan-600 text-xs font-medium uppercase tracking-wide">{label}</label>
            {children}
        </div>
    );
}

function Input({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
    return (
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
            className="bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 focus:outline-none focus:border-cyan-400 text-sm w-full" />
    );
}

function SubmitBtn({ onClick, loading, label }: { onClick: () => void; loading: boolean; label: string }) {
    return (
        <button onClick={onClick} disabled={loading}
            className="w-full border-2 border-cyan-600 rounded-2xl bg-cyan-900 font-bold text-cyan-200 hover:bg-cyan-700 h-12 transition-colors disabled:opacity-40 mt-2">
            {loading ? 'Saving…' : label}
        </button>
    );
}

function Spinner() {
    return (
        <div className="flex items-center justify-center gap-3 py-12 text-cyan-400">
            <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            Loading…
        </div>
    );
}

function ErrorMsg({ msg }: { msg: string }) {
    return <p className="text-red-400 text-sm bg-red-900/30 border border-red-800 rounded-xl p-2">{msg}</p>;

}

function ProfileTab() {
    const { user, login } = userAuth();
    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [profileFeedback, setProfileFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
    const [savingUsername, setSavingUsername] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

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

    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-cyan-300 font-bold text-lg mb-2">Edit Profile</h2>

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
    );
}