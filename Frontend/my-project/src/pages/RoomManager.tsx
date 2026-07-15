import { useNavigate, Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import { userAuth } from "../context/AuthContext";

const host = 'http://localhost:5121'

interface Room {
  id: number;
  name: string;
  freeConsoles: number;
  freePCs: number;
  pricePerHour: number;
  availability: number;
}

const ROLE_COLORS: Record<string, string> = {
  Admin: 'bg-red-900/60 text-red-300  border-red-700',
  Worker: 'bg-yellow-900/60 text-yellow-300 border-yellow-700',
  Customer: 'bg-emerald-900/60 text-emerald-300 border-emerald-700'
}

const AVAILABLE_ROOM: Record<number, { label: string, colors: string }> = {
  7: { label: 'Available', colors: 'text-emerald-400' },
  8: { label: 'In Use', colors: 'text-yellow-400' },
  9: { label: 'Closed', colors: 'text-red-400' }
}

export default function RoomManager() {
  const navigate = useNavigate();
  const { user, logout, isAdmin, isWorker } = userAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRoomModal, setShowRoomModal] = useState(false);


  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("http://localhost:5121/Room/FetchAllRooms");
        if (!res.ok) throw new Error(`Failed to fetch rooms (${res.status})`);
        const raw: any[] = await res.json();

        const mapped: Room[] = raw.map((r) => ({
          id: r.ID ?? r.id,
          name: r.Name ?? r.name,
          freeConsoles: r.FreeConsoles ?? r.freeConsoles ?? 0,
          freePCs: r.FreePCs ?? r.freePCs ?? 0,
          pricePerHour: r.PricePerHour ?? r.pricePerHour ?? 0,
          availability: r.Availability ?? r.availability ?? 7,
        }));
        setRooms(mapped);
        if (mapped.length > 0) navigate(`/roommanager/${mapped[0].id}`, { replace: true });
      }
      catch (err: any) {
        setError(err.message ?? "Failed loading rooms");
      }
      finally {
        setLoading(false);
      }
    })();

  }, []);

  const goTo = (idx: number) => {
    if (rooms.length === 0) return;
    const wrapped = ((idx) % rooms.length + rooms.length) % rooms.length;
    setCurrentIndex(wrapped);
    navigate(`/roommanager/${rooms[wrapped].id}`);
  }

  const handleLogout = async () => {
    const isGuest = sessionStorage.getItem('eplay_guest') === 'true';
    if (isGuest && user) {
      sessionStorage.removeItem('eplay_guest');
      try {
        const res = await fetch(`${host}/User/RemoveUser/${user.id}`, { method: 'DELETE' });
        console.log('Delete status:', res.status);
      } catch (e) {
        console.error('Delete failed:', e);
      }
    }
    logout();
    navigate('/');
  };

  const room = rooms[currentIndex];
  const roleColor = ROLE_COLORS[user?.role ?? 'Customer'];
  const availableInfo = AVAILABLE_ROOM[room?.availability ?? 7];

  return (

    <div className="flex flex-col h-screen w-screen">
      {/* ── Top Navbar ── */}
      <nav className="flex items-center justify-between bg-gray-900/95 border-b border-cyan-900 px-5 py-3 sticky top-0 z-30">
        <button className="text-cyan-300 font-black text-xl tracking-tight hover:text-cyan-100">
          ePlay
        </button>
        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-sm hidden sm:inline">{user.name}</span>
              <span className={`text-xs font-semibold border px-2.5 py-0.5 rounded-full ${roleColor}`}>
                {user.role}
              </span>
            </div>
          )}

          {!(isAdmin() || isWorker()) && (() => {
            const isGuest = sessionStorage.getItem('eplay_guest') === 'true';
            return (
              <button
                onClick={() => navigate('/profile')}
                className="text-sm text-gray-400 hover:text-cyan-200 transition-colors"
              >
                {isGuest ? 'My Reservations' : 'Profile'}
              </button>
            );
          })()}
          {(isAdmin() || isWorker()) && (
            <button onClick={() => navigate('/workerpanel')} className="text-sm text-gray-400 hover:text-cyan-200 transition-colors">
              Control Panel
            </button>
          )}

          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-cyan-200 transition-colors ml-1"
          >
            Log out
          </button>
        </div>
      </nav>

      {/* ── Main content ── */}
      <div className="flex flex-col items-center flex-1 px-4 py-6 gap-4">
        {loading && (
          <div className="flex items-center gap-3 mt-16 text-cyan-400">
            <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            Loading rooms…
          </div>
        )}
        {error && <p className="text-red-400 mt-16 text-center">{error}</p>}
        {!loading && !error && rooms.length === 0 && (
          <p className="text-gray-500 mt-16">No rooms found in the database.</p>
        )}

        {!loading && rooms.length > 0 && (
          <>
            {/* ── Room Card ── */}
            <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-5 w-full max-w-2xl shadow-lg">
              <div className="flex items-start justify-between mb-1">
                <div>
                  <h2 className="text-2xl font-black text-cyan-200">{room.name}</h2>
                  <div className="flex items-center gap-3 mt-1 text-sm text-gray-400">
                    <span> {room.freePCs} PC{room.freePCs !== 1 ? 's' : ''} free</span>
                    <span>·</span>
                    <span> {room.freeConsoles} console{room.freeConsoles !== 1 ? 's' : ''} free</span>
                    <span>·</span>
                    <span className="text-cyan-400 font-semibold">{(room.pricePerHour).toFixed(2)} RSD/hr</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`text-sm font-semibold ${availableInfo.colors}`}>{availableInfo.label}</span>
                  {room.availability === 7 && (
                    sessionStorage.getItem('eplay_guest') ? (
                      <span className="text-xs text-yellow-400 border border-yellow-700 rounded-lg px-3 py-1 bg-yellow-900/20">
                        Log in to reserve a room
                      </span>
                    ) : user ? (
                      !(isAdmin() || isWorker()) &&
                      (<button
                        onClick={() => setShowRoomModal(true)}
                        className="text-xs px-3 py-1 rounded-lg border border-cyan-700 text-cyan-300 hover:bg-cyan-900 transition-colors">
                        Reserve Room
                      </button>)
                    ) : null
                  )}
                </div>
              </div>

              {/* Prev / Next */}
              <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-800">
                <button
                  onClick={() => goTo(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className=" w-30 text-center items-center gap-1.5 border border-cyan-700 rounded-xl px-4 py-2 text-cyan-200 font-semibold hover:bg-cyan-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  Previous
                </button>
                <span className="text-gray-600 text-xs tracking-widest uppercase">
                  {currentIndex + 1} / {rooms.length}
                </span>
                <button
                  onClick={() => goTo(currentIndex + 1)}
                  disabled={currentIndex === rooms.length - 1}
                  className=" w-30 text-center  items-center gap-1.5 border border-cyan-700 rounded-xl px-4 py-2 text-cyan-200 font-semibold hover:bg-cyan-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  Next
                </button>
              </div>
            </div>

            {/* ── Room quick-jump pills ── */}
            {rooms.length > 1 && (
              <div className="flex flex-wrap justify-center gap-2 max-w-2xl w-full">
                {rooms.map((r, i) => (
                  <button
                    key={r.id}
                    onClick={() => goTo(i)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${i === currentIndex
                      ? 'bg-cyan-700 border-cyan-500 text-white'
                      : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-cyan-600 hover:text-cyan-200'
                      }`}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Devices (nested route) ── */}
        {!loading && rooms.length > 0 && (
          <div className="w-full max-w-2xl">
            <Outlet />
          </div>
        )}
      </div>
      {showRoomModal && room && (
        <ReserveRoomModal
          room={room}
          userId={user?.id ?? 0}
          onClose={() => setShowRoomModal(false)}
          onReserve={() => setShowRoomModal(false)}
        />
      )}

    </div>
  );
}

function ReserveRoomModal({ room, userId, onClose, onReserve }: {
  room: Room;
  userId: number;
  onClose: () => void;
  onReserve: () => void;
}) {
  const defaultDateTime = () => {
    const date = new Date();
    date.setMinutes(0, 0, 0);
    date.setHours(date.getHours() + 1);
    return date.toISOString().slice(0, 16);
  };

  const [dateTime, setDateTime] = useState<string>(defaultDateTime());
  const [hours, setHours] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleReserve = async () => {
    if (!userId) { setError('User not logged in.'); return; }
    setLoading(true);
    setError(null);
    try {
      const isoDate = dateTime;
      const url = `${host}/Session/AddSessionForRoom/${userId}/${room.id}/${hours}/${isoDate}`;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-black text-cyan-200">Reserve Room</h3>
          <button onClick={onClose} className="text-gray-600 hover:text-white text-2xl leading-none transition-colors">&times;</button>
        </div>

        {done ? (
          <div className="text-center py-8">
            <p className="text-green-500 text-2xl font-bold">Reservation Successful!</p>
            <p className="text-gray-400 mt-2">Redirecting shortly...</p>
          </div>
        ) : (
          <>
            <div className="bg-gray-800 rounded-xl p-3 mb-4 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Room</span>
                <span className="text-cyan-200">{room.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Price per Hour</span>
                <span className="text-cyan-200">{room.pricePerHour.toFixed(2)} RSD</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 mb-5">
              <div className="flex flex-col gap-1">
                <label className="text-cyan-600 text-xs font-medium uppercase tracking-wide">Date &amp; Time</label>
                <input type="datetime-local" value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="bg-gray-800 border border-cyan-700 rounded-lg p-2 text-cyan-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-cyan-600 text-xs font-medium uppercase tracking-wide">Duration (hours)</label>
                <div className="flex items-center gap-2">
                  <button onClick={() => setHours(h => Math.max(1, h - 1))}
                    className="w-10 h-10 rounded-xl border border-cyan-800 text-cyan-300 hover:bg-cyan-900 text-xl font-bold transition-colors">-</button>
                  <input type="number" min={1} max={12} value={hours}
                    onChange={(e) => setHours(Math.max(1, Math.min(12, parseInt(e.target.value) || 1)))}
                    className="flex-1 bg-gray-800 border border-cyan-800 rounded-xl text-cyan-100 h-11 px-3 text-center focus:outline-none focus:border-cyan-400 text-sm"
                  />
                  <button onClick={() => setHours(h => Math.min(12, h + 1))}
                    className="w-10 h-11 rounded-xl border border-cyan-800 text-cyan-300 hover:bg-cyan-900 text-xl font-bold transition-colors">+</button>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center bg-gray-800/50 rounded-xl px-4 py-3 mb-4">
              <span className="text-gray-400 text-sm">Total Price</span>
              <span className="text-cyan-300 font-black text-xl">{(hours * room.pricePerHour).toFixed(2)} RSD</span>
            </div>

            {!userId && (
              <div className="text-yellow-400 text-xs text-center bg-yellow-900/20 border border-yellow-800 rounded-xl p-2 mb-3">
                Log in to make a reservation
              </div>
            )}
            {error && (
              <div className="text-red-400 text-xs bg-red-900/30 border border-red-800 rounded-xl p-2 mb-3">{error}</div>
            )}

            <button onClick={handleReserve} disabled={loading || !userId}
              className="w-full border-2 border-cyan-600 rounded-2xl bg-cyan-900 font-bold text-cyan-200 hover:bg-cyan-700 h-12 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-base">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-cyan-300 border-t-transparent rounded-full animate-spin" />
                  Reserving...
                </span>
              ) : 'Confirm Reservation'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}