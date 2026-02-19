import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../lib/store'
import { Loader2 } from 'lucide-react'

export default function PrivateRoute() {
    const { session, loading } = useAuthStore()

    if (loading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background-dark text-primary">
                <Loader2 className="h-10 w-10 animate-spin" />
            </div>
        )
    }

    return session ? <Outlet /> : <Navigate to="/login" replace />
}
