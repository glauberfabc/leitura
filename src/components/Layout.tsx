import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../lib/store'
import {
    LayoutDashboard,
    Dices,
    Gamepad2,
    Users,
    ClipboardList,
    LogOut,
    Menu,
    X,
    Activity
} from 'lucide-react'
import { useState } from 'react'
import clsx from 'clsx'

export default function Layout() {
    const { role, signOut } = useAuthStore()
    const location = useLocation()
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    const navigation = [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard, roles: ['super_admin', 'admin'] },
        { name: 'Casinos', href: '/casinos', icon: Dices, roles: ['super_admin', 'admin'] },
        { name: 'Máquinas', href: '/machines', icon: Gamepad2, roles: ['super_admin', 'admin'] },
        { name: 'Leituristas', href: '/leituristas', icon: Users, roles: ['super_admin', 'admin'] },
        { name: 'Fechamentos', href: '/readings/history', icon: ClipboardList, roles: ['super_admin', 'admin'] },
        { name: 'Retenção', href: '/retention', icon: Activity, roles: ['super_admin', 'admin'] },
        { name: 'Registrar Leitura', href: '/readings/new', icon: ClipboardList, roles: ['leiturista'] },
        { name: 'Minhas Leituras', href: '/readings', icon: ClipboardList, roles: ['leiturista'] },
    ]

    const filteredNav = navigation.filter(item => role && item.roles.includes(role))

    return (
        <div className="min-h-screen bg-background-light dark:bg-background-dark flex font-display text-gray-100">
            {/* Mobile Menu Button */}
            <button
                className="lg:hidden fixed top-4 right-4 z-50 p-2 bg-surface-dark rounded-lg border border-input-border text-primary"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
                {mobileMenuOpen ? <X /> : <Menu />}
            </button>

            {/* Mobile Overlay */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-sm"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={clsx(
                "fixed inset-y-0 left-0 z-40 w-64 bg-surface-dark border-r border-input-border transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static",
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
            )}>
                <div className="flex h-16 items-center px-6 border-b border-input-border">
                    <Dices className="h-6 w-6 text-primary mr-2" />
                    <span className="text-xl font-bold tracking-tight text-white">CasinoControl</span>
                </div>

                <nav className="flex-1 px-4 py-6 space-y-1">
                    {filteredNav.map((item) => {
                        const Icon = item.icon
                        const isActive = location.pathname === item.href
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className={clsx(
                                    "flex items-center px-2 py-2 text-sm font-medium rounded-lg transition-colors group",
                                    isActive
                                        ? "bg-primary/10 text-primary"
                                        : "text-gray-400 hover:bg-white/5 hover:text-white"
                                )}
                            >
                                <Icon className={clsx("mr-3 h-5 w-5 flex-shrink-0 transition-colors", isActive ? "text-primary" : "text-gray-500 group-hover:text-gray-300")} />
                                {item.name}
                            </Link>
                        )
                    })}
                </nav>

                <div className="p-4 border-t border-input-border">
                    <button
                        onClick={() => signOut()}
                        className="flex w-full items-center px-2 py-2 text-sm font-medium text-red-400 rounded-lg hover:bg-red-500/10 hover:text-red-300 transition-colors"
                    >
                        <LogOut className="mr-3 h-5 w-5" />
                        Sair
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                <div className="lg:p-8 p-4 pt-16 lg:pt-8 min-h-screen">
                    <Outlet />
                </div>
            </main>
        </div>
    )
}
