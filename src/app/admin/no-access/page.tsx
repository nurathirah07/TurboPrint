import { logout } from "../actions";

export default function NoAccessPage() {
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="max-w-sm rounded-2xl border border-line bg-panel p-8 text-center">
        <h1 className="font-display text-xl font-black tracking-wide uppercase">No admin access</h1>
        <p className="mt-3 text-sm text-muted">
          This account is signed in but isn&apos;t an admin. Ask the site owner to add it to the admins table.
        </p>
        <form action={logout}>
          <button type="submit" className="cut mt-6 bg-blue px-5 py-2.5 font-semibold text-white">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
