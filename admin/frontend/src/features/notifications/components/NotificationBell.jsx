import { Link } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import useNotifications from "../hooks/useNotifications";

export default function NotificationBell() {
  const { user } = useAuth();
  const { data } = useNotifications(user.id);
  const unread = (data || []).filter((n) => !n.lu).length;
  return (
    <Link to="/notifications" aria-label={unread ? `Notifications, ${unread} non lues` : "Notifications"} title="Notifications"
      className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" /></svg>
      {unread > 0 && <span aria-hidden="true" className="absolute -end-0.5 -top-0.5 min-w-[18px] rounded-full bg-rose-600 px-1 text-center text-[11px] font-bold leading-[18px]">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
