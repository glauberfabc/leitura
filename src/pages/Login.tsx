import { useState } from 'react'
import { useAuthStore } from '../lib/store'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const { signIn } = useAuthStore()
    const navigate = useNavigate()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const { error } = await signIn(email, password)
            if (error) throw error
            navigate('/')
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen w-full flex-col lg:flex-row overflow-hidden font-display">
            {/* Left Panel: Visual & Branding (Desktop only) */}
            <div className="relative hidden lg:flex w-full lg:w-1/2 flex-col justify-between bg-surface-dark border-r border-input-border/30">
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                    <img
                        alt="Abstract dark casino table felt texture with dramatic lighting"
                        className="h-full w-full object-cover opacity-40 mix-blend-overlay"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAk2WIXf0o6FBYBAeH2-rmE7XJEXYWYFcCn_AeOCMpIBljkYZECADec4eWGAx0zP8WOP09D_vmkiqfI2Pol6zr_XKi67__CxpP_SjAQN397IIcb8E9FxGWby-8tWyNG_iU2JzlaktK4Xr2Lx6FXRwc1khiZ37Jbcc6NyCwjJTv-IU8fPFa2stL3nZaqIUEv0XyDvSew7BenDFlIudbQh3XnOiicjXlI1BpygGWviHsfd4aIiqH55ysdqxVZZvcAFHGx84llCQYRdE8"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background-dark via-background-dark/80 to-transparent"></div>
                </div>

                {/* Content Overlay */}
                <div className="relative z-10 flex h-full flex-col justify-between p-12 lg:p-16">
                    {/* Logo Area */}
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 backdrop-blur-sm border border-primary/40">
                            <span className="material-symbols-outlined text-primary" style={{ fontSize: '24px' }}>casino</span>
                        </div>
                        <span className="text-2xl font-bold tracking-tight text-white">CasinoControl</span>
                    </div>

                    {/* Feature Highlight */}
                    <div className="max-w-md">
                        <div className="mb-6 flex gap-2">
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20">
                                System v4.2
                            </span>
                            <span className="inline-flex items-center rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-gray-300 ring-1 ring-inset ring-white/10">
                                Secure Connection
                            </span>
                        </div>
                        <h2 className="text-3xl font-bold leading-tight text-white lg:text-4xl">
                            Precision Reading & <br />
                            <span className="text-primary">Real-time Financials</span>
                        </h2>
                        <p className="mt-4 text-lg text-gray-400">
                            Access the centralized dashboard for machine reading control, user hierarchy management, and profit analytics.
                        </p>
                    </div>

                    {/* Copyright */}
                    <div className="text-sm text-gray-500">
                        © 2024 CasinoControl SaaS. All rights reserved.
                    </div>
                </div>
            </div>

            {/* Right Panel: Login Form */}
            <div className="flex w-full flex-1 flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-20 xl:px-32 bg-background-light dark:bg-background-dark">
                {/* Mobile Header (Logo) */}
                <div className="mb-8 flex justify-center lg:hidden">
                    <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 border border-primary/30">
                            <span className="material-symbols-outlined text-primary">casino</span>
                        </div>
                        <span className="text-xl font-bold text-gray-900 dark:text-white">CasinoControl</span>
                    </div>
                </div>

                <div className="mx-auto w-full max-w-[440px]">
                    {/* Header Component */}
                    <div className="mb-10 text-center lg:text-left">
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Bem-vindo de volta</h1>
                        <p className="mt-2 text-base text-gray-600 dark:text-gray-400">
                            Por favor, insira suas credenciais para acessar o painel.
                        </p>
                    </div>

                    {/* Login Form */}
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="p-3 text-sm text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg">
                                {error}
                            </div>
                        )}

                        {/* Username Field */}
                        <div>
                            <label className="block text-sm font-medium leading-6 text-gray-900 dark:text-gray-200 mb-2" htmlFor="email">
                                Email
                            </label>
                            <div className="relative rounded-lg shadow-sm">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <span className="material-symbols-outlined text-gray-400/80" style={{ fontSize: '20px' }}>person</span>
                                </div>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="block w-full rounded-lg border-0 py-3.5 pl-10 pr-4 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-primary dark:bg-input-bg dark:ring-input-border dark:text-white dark:placeholder:text-gray-500 sm:text-sm sm:leading-6"
                                    placeholder="admin@casino.com"
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="block text-sm font-medium leading-6 text-gray-900 dark:text-gray-200" htmlFor="password">
                                    Senha
                                </label>
                            </div>
                            <div className="relative rounded-lg shadow-sm">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <span className="material-symbols-outlined text-gray-400/80" style={{ fontSize: '20px' }}>lock</span>
                                </div>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full rounded-lg border-0 py-3.5 pl-10 pr-10 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-primary dark:bg-input-bg dark:ring-input-border dark:text-white dark:placeholder:text-gray-500 sm:text-sm sm:leading-6"
                                    placeholder="••••••••"
                                />
                                <button className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 focus:outline-none" type="button">
                                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>visibility_off</span>
                                </button>
                            </div>
                        </div>

                        {/* Remember & Forgot */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <input id="remember-me" name="remember-me" type="checkbox" className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-input-bg dark:ring-offset-background-dark" />
                                <label className="ml-2 block text-sm text-gray-700 dark:text-gray-400" htmlFor="remember-me">Lembrar-me</label>
                            </div>
                            <div className="text-sm">
                                <a className="font-medium text-primary hover:text-primary/80 transition-colors" href="#">Esqueceu a senha?</a>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full justify-center rounded-lg bg-primary px-3 py-3.5 text-sm font-semibold leading-6 text-[#0a160e] shadow-sm hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-200 uppercase tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? <Loader2 className="animate-spin h-5 w-5" /> : 'ENTRAR'}
                            </button>
                        </div>
                    </form>

                    {/* Contact Support */}
                    <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-500">
                        Problemas para acessar o sistema?
                        <a className="font-medium text-primary hover:text-primary/80 transition-colors ml-1" href="#">Contatar Suporte</a>
                    </p>

                    {/* Role Info (Visual hint only) */}
                    <div className="mt-12 border-t border-gray-200 dark:border-gray-800 pt-6">
                        <div className="flex justify-center gap-6 opacity-60 grayscale transition-all hover:grayscale-0 hover:opacity-100">
                            <div className="flex flex-col items-center gap-1">
                                <span className="material-symbols-outlined text-gray-400" style={{ fontSize: '20px' }}>admin_panel_settings</span>
                                <span className="text-[10px] uppercase tracking-wider text-gray-500">Admin</span>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                                <span className="material-symbols-outlined text-gray-400" style={{ fontSize: '20px' }}>monitoring</span>
                                <span className="text-[10px] uppercase tracking-wider text-gray-500">Finance</span>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                                <span className="material-symbols-outlined text-gray-400" style={{ fontSize: '20px' }}>badge</span>
                                <span className="text-[10px] uppercase tracking-wider text-gray-500">Staff</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
