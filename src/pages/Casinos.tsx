import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Casino } from '../services/api'
import { useAuthStore } from '../lib/store'
import { Plus, Trash2, Building2, Loader2, Pencil } from 'lucide-react'

export default function Casinos() {
    const { user } = useAuthStore()
    const queryClient = useQueryClient()
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingCasino, setEditingCasino] = useState<Casino | null>(null)
    const [newCasinoName, setNewCasinoName] = useState('')
    const [commission, setCommission] = useState('30')

    const { data: casinos, isLoading } = useQuery({
        queryKey: ['casinos'],
        queryFn: api.casinos.list
    })

    const createMutation = useMutation({
        mutationFn: async ({ name, commission }: { name: string, commission: number }) => {
            if (!user) throw new Error('User not found')
            return api.casinos.create(name, user.id, commission)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['casinos'] })
            closeModal()
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, name, commission }: { id: string, name: string, commission: number }) => {
            return api.casinos.update(id, { name, commission_percentage: commission })
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['casinos'] })
            closeModal()
        }
    })

    const deleteMutation = useMutation({
        mutationFn: api.casinos.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['casinos'] })
        }
    })

    const closeModal = () => {
        setIsModalOpen(false)
        setEditingCasino(null)
        setNewCasinoName('')
        setCommission('30')
    }

    const openEditModal = (casino: Casino) => {
        setEditingCasino(casino)
        setNewCasinoName(casino.name)
        setCommission(casino.commission_percentage.toString())
        setIsModalOpen(true)
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (newCasinoName.trim()) {
            const data = {
                name: newCasinoName,
                commission: parseFloat(commission)
            }

            if (editingCasino) {
                updateMutation.mutate({ id: editingCasino.id, ...data })
            } else {
                createMutation.mutate(data)
            }
        }
    }

    if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-primary" /></div>

    return (
        <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Casinos</h1>
                    <p className="text-gray-400 mt-1">Gerencie seus estabelecimentos e comissões</p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center px-4 py-2 bg-primary text-[#0a160e] rounded-lg hover:bg-primary-hover font-semibold transition-colors"
                >
                    <Plus className="w-5 h-5 mr-1" />
                    Novo Casino
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {casinos?.map((casino) => (
                    <div key={casino.id} className="bg-surface-dark border border-input-border rounded-xl p-6 hover:border-primary/50 transition-colors group">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-background-dark rounded-lg border border-input-border text-primary group-hover:bg-primary/10 transition-colors">
                                    <Building2 />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-lg font-bold text-white truncate">{casino.name}</h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[10px] font-bold uppercase tracking-wider">
                                            {casino.commission_percentage}% Comis.
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => openEditModal(casino)}
                                    className="text-gray-500 hover:text-primary transition-colors p-1"
                                    title="Editar"
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => {
                                        if (confirm('Tem certeza que deseja excluir este casino?')) deleteMutation.mutate(casino.id)
                                    }}
                                    className="text-gray-500 hover:text-red-500 transition-colors p-1"
                                    title="Excluir"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}

                {casinos?.length === 0 && (
                    <div className="col-span-full py-12 text-center border border-dashed border-input-border rounded-xl bg-surface-dark/50">
                        <Building2 className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-white">Nenhum casino encontrado</h3>
                        <p className="text-gray-500">Comece criando seu primeiro estabelecimento.</p>
                    </div>
                )}
            </div>

            {/* Basic Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-surface-dark border border-input-border p-6 rounded-xl w-full max-w-md shadow-2xl">
                        <h2 className="text-xl font-bold text-white mb-4">
                            {editingCasino ? 'Editar Casino' : 'Novo Casino'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Nome do Estabelecimento</label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                    placeholder="Ex: Las Vegas Hall"
                                    value={newCasinoName}
                                    onChange={e => setNewCasinoName(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Minha Comissão (%)</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        max="100"
                                        step="0.1"
                                        className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none pr-10"
                                        placeholder="30"
                                        value={commission}
                                        onChange={e => setCommission(e.target.value)}
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-gray-500">
                                        %
                                    </div>
                                </div>
                                <p className="text-[10px] text-gray-500 mt-1">Porcentagem sobre o lucro bruto que você recebe.</p>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 text-gray-300 hover:bg-white/5 rounded-lg transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={createMutation.isPending || updateMutation.isPending}
                                    className="px-4 py-2 bg-primary text-[#0a160e] font-semibold rounded-lg hover:bg-primary-hover disabled:opacity-50 min-w-[80px]"
                                >
                                    {createMutation.isPending || updateMutation.isPending ? (
                                        <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                                    ) : (
                                        editingCasino ? 'Salvar' : 'Criar'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
