import { useParams } from "react-router-dom"
import { useEffect, useState } from "react";
import { userAuth } from "../context/AuthContext";

const host = 'http://localhost:5121'

interface Device {
    id: number;
    typeOfDevice: number;
    cpu: string;
    gpu: string | null;
    ram: string;
    storage: number;
    consoleName: string;
    pricePerHour: number;
    availability: number;
    roomId: number;
}

const DEVICE_TYPES: Record<number, string> = {
    2: 'PC',
    5: 'Console'
}

const AVAILABLE_DEVICE: Record<number, string> = {
    3: 'Available',
    4: 'In Use',
    6: 'Maintenance'
}

const AVAILABLE_COLORS: Record<number, string> = {
    3: 'bg-emerald-900/60 text-emerald-300 border-emerald-700',
    4: 'bg-yellow-900/60  text-yellow-300  border-yellow-700',
    6: 'bg-red-900/60  text-red-300  border-red-700'
}

export default function Room() {

    let { roomId } = useParams<{ roomId: string }>();
    const { user } = userAuth();
    const [devices, setDevices] = useState<Device[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);

    useEffect(() => {
        if (!roomId) return;
        setLoading(true);
        setError(null);
        setSelectedDevice(null);

        (async () => {
            try {
                const res = await fetch(`${host}/Device/FetchDevicesInRoom/${roomId}`);
                if (!res.ok) throw new Error(`Failed to fetch devices (${res.status})`);
                const raw = await res.json();
                const mapped: Device[] = raw.map((d: any) => ({
                    id: d.ID ?? d.id,
                    typeOfDevice: d.TypeOfDevice ?? d.typeOfDevice,
                    cpu: d.CPU ?? d.cpu ?? null,
                    gpu: d.GPU ?? d.gpu ?? null,
                    ram: d.RAM ?? d.ram ?? null,
                    storage: d.Storage ?? d.storage,
                    consoleName: d.ConsoleName ?? d.consoleName ?? null,
                    pricePerHour: d.PricePerHour ?? d.pricePerHour ?? 0,
                    availability: d.Availability ?? d.availability,
                    roomId: d.RoomID ?? d.roomId
                }));
                setDevices(mapped);
            }
            catch (e: any) {
                setError(e.message ?? 'Failed to load devices.');
            }
            finally {
                setLoading(false);
            }
        })();
    }, [roomId]);

    const ResereveDevice = async () => {
        if (!roomId) return;
        try {
            const res = await fetch(`${host}/Device/FetchDevicesInRoom/${roomId}`);
            if (!res.ok) return;
            const raw = await res.json();
            const mapped: Device[] = raw.map((d: any) => ({
                id: d.ID ?? d.id,
                typeOfDevice: d.TypeOfDevice ?? d.typeOfDevice,
                cpu: d.CPU ?? d.cpu ?? null,
                gpu: d.GPU ?? d.gpu ?? null,
                ram: d.RAM ?? d.ram ?? null,
                storage: d.Storage ?? d.storage,
                consoleName: d.ConsoleName ?? d.consoleName ?? null,
                pricePerHour: d.PricePerHour ?? d.pricePerHour ?? 0,
                availability: d.Availability ?? d.availability,
                roomId: d.RoomID ?? d.roomId
            }));
            setDevices(mapped);
        } catch { }
    };

    if (loading) return (
        <div>Loading...</div>
    )

    if (error) return (
        <div>Error: {error}</div>
    )

    if (devices.length === 0) return (
        <div className="text-gray-500 text-center py-10 italic">No devices found in this room.</div>
    )


    return (
        <>
            <h3 className=" text-cyan-600 font-semibold text-xs uppercase tracking-widest">
                Devices {devices.length > 0 ? `(${devices.length})` : '(No devices)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {devices.map((d) => (
                    <DeviceCard key={d.id} device={d} onSelect={() => setSelectedDevice(d)} />
                ))}
            </div>

            {selectedDevice && (
                <ReserveModal
                    device={selectedDevice}
                    userId={user?.id ?? 0}
                    onClose={() => setSelectedDevice(null)}
                    onReserve={() => {
                        ResereveDevice();
                        setSelectedDevice(null);
                    }}
                />
            )}
        </>
    )

}

function DeviceCard({ device, onSelect }: { device: Device; onSelect: () => void }) {


    const type = DEVICE_TYPES[device.typeOfDevice] ?? 'Device';
    const label = AVAILABLE_DEVICE[device.availability] ?? 'Unknown';
    const colors = AVAILABLE_COLORS[device.availability] ?? 'bg-gray-900/60 text-gray-300 border-gray-700';
    const available = device.availability === 3;
    const { isCustomer } = userAuth();


    const isPC = device.typeOfDevice === 2;

    return (
        <button onClick={(available && isCustomer()) ? onSelect : undefined} disabled={!available}
            className={`text-left bg-gray-900 border rounded-2xl p-4 transition-all group ${available
                ? 'border-cyan-800 hover:border-cyan-500 hover:bg-gray-800 cursor-pointer hover:shadow-lg hover:shadow-cyan-900/30' : 'border-gray-800 opacity-55 cursor-not-allowed'
                }`}>

            <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                    <span className="text-cyan-100 font-bold">{type} #{device.id}</span>
                    <span className={`text-xs font-semibold border px-2 py-0.5 rounded-full ${colors}`}>
                        {label}
                    </span>
                </div>
            </div>

            <div className="text-xs text-gray-400 space-y-0.5">

                {isPC ? (<>
                    <div>CPU: <span className="text-gray-200">{device.cpu}</span></div>
                    {device.gpu && <div>GPU: <span className="text-gray-200">{device.gpu}</span></div>}
                    <div>RAM: <span className="text-gray-200">{device.ram}</span></div>
                </>) : (
                    <div>Console: <span className="text-gray-200">{device.consoleName}</span></div>
                )
                }

                <div>Storage: <span className="text-gray-200">{device.storage}</span></div>
            </div>

            <div className="mt-3 flex items-center justify-between">
                <span className="text-cyan-400 font-semibold text-sm">{device.pricePerHour.toFixed(2)} RSD/hr</span>
                {available && (<span className={isCustomer() ?
                    "text-xs text-cyan-500 group-hover:text-cyan-200 transition-colors font-medium" :
                    "text-xs text-red-500 group-hover:text-red-200 transition-colors font-medium"}>
                </span>)}
            </div>
        </button>
    );
}

function ReserveModal({ device, userId, onClose, onReserve,
}: {
    device: Device;
    userId: number;
    onClose: () => void;
    onReserve: () => void
}) {
    const defaultDuration = () => {
        const date = new Date();
        date.setMinutes(0, 0, 0);
        date.setHours(date.getHours() + 1);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };

    const [dateTime, setDateTime] = useState<string>(defaultDuration());
    const [hours, setHours] = useState<number>(1);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<boolean>(false);

    const totalPrice = (device.pricePerHour * hours).toFixed(2);

    const handleReserve = async () => {
        if (!userId) {
            setError('User not logged in.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const isoDate = dateTime + ":00";
            const url = `${host}/Session/AddSessionForDevice/${userId}/${device.id}/${isoDate}/${hours}`;
            const res = await fetch(url, { method: 'POST' });
            if (!res.ok) {
                const message = await res.text();
                throw new Error(message || `Reservation failed (${res.status})`);
            }
            setDone(true);
            setTimeout(onReserve, 2000);
        } catch (e: any) {
            setError(e.message ?? 'Reservation failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
                {/* Modal Header */}
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-black text-cyan-200">Reserve Device</h3>
                    <button onClick={onClose} className=" text-gray-600 hover:text-white text-2xl leading-none transition-colors">
                        &times;
                    </button>
                </div>


                {done ? (
                    <div className="text-center py-8">
                        <p className="text-green-500 text-2xl font-bold">Reservation Successful!</p>
                        <p className="text-gray-400 mt-2">Redirecting shortly...</p>
                    </div>
                ) : (
                    <>
                        {/* Device Info*/}
                        <div className="bg-gray-800 rounded-xl p-3 mb-4 text-sm space-y-1">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Device</span>
                                <span className="text-cyan-200">
                                    {DEVICE_TYPES[device.typeOfDevice] ?? 'Device'} #{device.id}
                                </span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-gray-500">CPU</span>
                                <span className="text-cyan-200">{device.cpu}</span>
                            </div>

                            {device.gpu && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500">GPU</span>
                                    <span className="text-cyan-200">{device.gpu}</span>
                                </div>
                            )}

                            <div className="flex justify-between">
                                <span className="text-gray-500">RAM</span>
                                <span className="text-cyan-200">{device.ram}</span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-gray-500">Storage</span>
                                <span className="text-cyan-200">{device.storage}</span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-gray-500">Price per Hour</span>
                                <span className="text-cyan-200">{device.pricePerHour.toFixed(2)} RSD</span>
                            </div>
                        </div>
                        {/* Reservation Form */}
                        <div className="flex flex-col gap-3 mb-5">
                            <div className="flex flex-col gap-1">
                                <label className="text-cyan-600 text-xs font-medium uppercase tracking-wide">
                                    Date &amp; Time
                                </label>
                                <input type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)}
                                    className="bg-gray-800 border border-cyan-700 rounded-lg p-2 text-cyan-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-cyan-600 text-xs font-medium uppercase tracking-wide">
                                    Duration (hours)
                                </label>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setHours((h) => Math.max(1, h - 1))}
                                        className="w-10 h-10 rounded-xl border border-cyan-800 text-cyan-300 hover:bg-cyan-900 text-xl font-bold transition-colors"
                                    >
                                        -
                                    </button>
                                    <input type="number"
                                        min={1}
                                        max={12}
                                        value={hours}
                                        onChange={(e) => setHours(Math.max(1, Math.min(12, parseInt(e.target.value) || 1)))}
                                        className="flex-1 bg-gray-800 border border-cyan-800 rounder-xl text-cyan-100 h-11 px-3 text-center focus:outline-none focus:border-cyan-400 text-sm"
                                    />
                                    <button onClick={() => setHours((h) => Math.min(12, h + 1))}
                                        className="w-10 h-11 rounder-xl border border-cyan-800 text-cyan-300 hover:bg-cyan-900 text-xl font-bold transition-colors"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Total Price */}
                        <div className="flex justify-between items-center bg-gray-800/50 rounded-xl px-4 py-3 mb-4">
                            <span className="text-gray-400 text-sm">Total Price</span>
                            <span className="text-cyan-300 font-black text-xl">{totalPrice} RSD</span>
                        </div>

                        {!userId && (
                            <div className="text-yellow-400 text-xs text-center bg-yellow-900/20 border border-yellow-800 rounded-xl p-2 mb-3">
                                Log in to make a reservation
                            </div>
                        )}
                        {error && (
                            <div className="text-red-400 text-xs bg-red-900/30 border border-red-800 rounded-xl p-2 mb-3">
                                {error}
                            </div>
                        )}
                        <button onClick={handleReserve} disabled={loading || !userId}
                            className="w-full border-2 border-cyan-600 rounded-2xl bg-cyan-900 font-bold text-cyan-200 hover:bg-cyan-700 h-12 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-base"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="w-4 h-4 border-2 border-cyan-300 border-t-transparent rounded-full animate-spin" />
                                    Reserving...
                                </span>
                            ) : ('Confirm Reservation')}
                        </button>
                    </>
                )}
            </div>
        </div>
    );

}