import { useState } from 'react'
import { useAuthStore } from '../lib/store'
import { Plus, Users, Shield, Loader2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

// Fetch local implementation because users logic is messy with Auth
const fetchLeituristas = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    // Fetch profiles where parent_id is current user
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('parent_id', user.id)

    if (error) throw error
    return data
}

export default function Leituristas() {
    const { signOut } = useAuthStore()
    const queryClient = useQueryClient()
    const [isModalOpen, setIsModalOpen] = useState(false)

    // Form State
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [isCreating, setIsCreating] = useState(false)

    const { data: leituristas, isLoading } = useQuery({
        queryKey: ['leituristas'],
        queryFn: fetchLeituristas
    })

    const handleCreateLeiturista = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!email || !password || !fullName) return

        setIsCreating(true)
        try {
            const { data, error } = await supabase.functions.invoke('create-leiturista', {
                body: { email, password, full_name: fullName }
            })

            if (error) throw error

            if (data?.error) throw new Error(data.error)

            alert('Leiturista criado com sucesso!')
            queryClient.invalidateQueries({ queryKey: ['leituristas'] })
            setIsModalOpen(false)
            setEmail('')
            setPassword('')
            setFullName('')
        } catch (error: any) {
            alert('Erro ao criar leiturista: ' + error.message)
        } finally {
            setIsCreating(false)
        }
    }

    if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-primary" /></div>

    return (
        <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Leituristas</h1>
                    <p className="text-gray-400 mt-1">Gerencie sua equipe de campo</p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center px-4 py-2 bg-primary text-[#0a160e] rounded-lg hover:bg-primary-hover font-semibold transition-colors"
                >
                    <Plus className="w-5 h-5 mr-1" />
                    Novo Leiturista
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {leituristas?.map((person: any) => (
                    <div key={person.id} className="bg-surface-dark border border-input-border rounded-xl p-6">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-input-bg flex items-center justify-center border border-input-border">
                                <span className="text-lg font-bold text-gray-300">
                                    {person.full_name?.[0]?.toUpperCase() || 'U'}
                                </span>
                            </div>
                            <div>
                                <h3 className="text-white font-bold">{person.full_name || 'Usuário sem nome'}</h3>
                                <div className="flex items-center mt-1">
                                    <Shield className="w-3 h-3 text-primary mr-1" />
                                    <span className="text-xs text-primary uppercase tracking-wider">{person.role}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-input-border">
                            <p className="text-xs text-gray-500">ID do Sistema</p>
                            <p className="text-xs text-gray-400 font-mono mt-1">{person.id}</p>
                        </div>
                    </div>
                ))}

                {leituristas?.length === 0 && (
                    <div className="col-span-full py-12 text-center border border-dashed border-input-border rounded-xl bg-surface-dark/50">
                        <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-white">Nenhum leiturista encontrado</h3>
                        <p className="text-gray-500">Cadastre membros para realizar leituras.</p>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-surface-dark border border-input-border p-6 rounded-xl w-full max-w-md shadow-2xl">
                        <h2 className="text-xl font-bold text-white mb-4">Novo Leiturista</h2>

                        <form onSubmit={handleCreateLeiturista} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Nome Completo</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                    placeholder="Ex: João Silva"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">E-mail</label>
                                <input
                                    type="email"
                                    required
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    placeholder="leiturista@exemplo.com"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Senha Inicial</label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="Mínimo 6 caracteres"
                                />
                                <p className="text-[10px] text-gray-500 mt-1">O leiturista poderá logar imediatamente com esta senha.</p>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    disabled={isCreating}
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-gray-300 hover:bg-white/5 rounded-lg transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCreating}
                                    className="flex items-center px-4 py-2 bg-primary text-[#0a160e] font-semibold rounded-lg hover:bg-primary-hover disabled:opacity-50"
                                >
                                    {isCreating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                    {isCreating ? 'Criando...' : 'Criar Leiturista'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
