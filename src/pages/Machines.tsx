import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Machine } from '../services/api'
import { Plus, Trash2, Gamepad2, Loader2, Pencil, BarChart3 } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Machines() {
    const queryClient = useQueryClient()
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingMachine, setEditingMachine] = useState<Machine | null>(null)

    // Form State
    const [name, setName] = useState('')
    const [serial, setSerial] = useState('')
    const [number, setNumber] = useState('')
    const [casinoId, setCasinoId] = useState('')
    const [coinValue, setCoinValue] = useState('0.25')

    const { data: machines, isLoading } = useQuery({
        queryKey: ['machines'],
        queryFn: api.machines.list
    })

    const { data: casinos } = useQuery({
        queryKey: ['casinos'],
        queryFn: api.casinos.list
    })

    const createMutation = useMutation({
        mutationFn: (data: any) => {
            console.log('Machines: Iniciando criação com dados:', data)
            return api.machines.create(data)
        },
        onSuccess: (data) => {
            console.log('Machines: Criação bem sucedida:', data)
            queryClient.invalidateQueries({ queryKey: ['machines'] })
            closeModal()
        },
        onError: (err: any) => {
            console.error('Machines: Erro na criação:', err)
            alert('Erro ao criar: ' + err.message)
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, updates }: { id: string, updates: Partial<Machine> }) => {
            console.log('Machines: Iniciando atualização:', { id, updates })
            return api.machines.update(id, updates)
        },
        onSuccess: (data) => {
            console.log('Machines: Atualização bem sucedida:', data)
            queryClient.invalidateQueries({ queryKey: ['machines'] })
            closeModal()
        },
        onError: (err: any) => {
            console.error('Machines: Erro na atualização:', err)
            alert('Erro ao atualizar: ' + err.message)
        }
    })

    const deleteMutation = useMutation({
        mutationFn: (id: string) => {
            console.log('Machines: Iniciando exclusão:', id)
            return api.machines.delete(id)
        },
        onSuccess: () => {
            console.log('Machines: Exclusão bem sucedida')
            queryClient.invalidateQueries({ queryKey: ['machines'] })
        },
        onError: (err: any) => {
            console.error('Machines: Erro na exclusão:', err)
            alert('Erro ao excluir: ' + err.message)
        }
    })

    const closeModal = () => {
        console.log('Machines: Fechando modal e resetando form')
        setIsModalOpen(false)
        setEditingMachine(null)
        resetForm()
    }

    const resetForm = () => {
        setName('')
        setSerial('')
        setNumber('')
        setCasinoId('')
        setCoinValue('0.25')
    }

    const openEditModal = (machine: Machine) => {
        console.log('Machines: Abrindo modal para edição:', machine)
        setEditingMachine(machine)
        setName(machine.name)
        setSerial(machine.serial_number || '')
        setNumber(machine.machine_number || '')
        setCasinoId(machine.casino_id)
        setCoinValue(machine.currency_value.toString())
        setIsModalOpen(true)
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        console.log('Machines: Submit disparado. Nome:', name, 'Casino:', casinoId)
        if (name && casinoId) {
            const data = {
                name,
                serial_number: serial,
                machine_number: number,
                casino_id: casinoId,
                currency_value: parseFloat(coinValue)
            }

            if (editingMachine) {
                updateMutation.mutate({ id: editingMachine.id, updates: data })
            } else {
                createMutation.mutate(data)
            }
        } else {
            console.warn('Machines: Submit ignorado. Nome ou Casino ausentes.')
        }
    }

    if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-primary" /></div>

    return (
        <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Máquinas</h1>
                    <p className="text-gray-400 mt-1">Inventário de slots e equipamentos</p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center px-4 py-2 bg-primary text-[#0a160e] rounded-lg hover:bg-primary-hover font-semibold transition-colors"
                >
                    <Plus className="w-5 h-5 mr-1" />
                    Nova Máquina
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {machines?.sort((a, b) => {
                    const numA = parseInt(a.machine_number || '0')
                    const numB = parseInt(b.machine_number || '0')
                    if (numA !== numB) return numA - numB
                    return a.name.localeCompare(b.name)
                }).map((machine) => (
                    <div key={machine.id} className="bg-surface-dark border border-input-border rounded-xl p-6 relative group hover:border-primary transition-all shadow-lg overflow-hidden">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-background-dark rounded-lg border border-input-border text-primary group-hover:bg-primary/10 transition-colors">
                                    <Gamepad2 />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                        Nº {machine.machine_number || 'N/A'}
                                    </span>
                                    <h3 className="text-lg font-bold text-white truncate mt-0.5">{machine.name}</h3>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-widest truncate">{machine.casino?.name || 'Sem Casino'}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Link
                                    to={`/machines/${machine.id}`}
                                    className="text-gray-500 hover:text-primary transition-colors p-1"
                                    title="Estatísticas"
                                >
                                    <BarChart3 className="w-4 h-4" />
                                </Link>
                                <button
                                    onClick={() => openEditModal(machine)}
                                    className="text-gray-500 hover:text-primary transition-colors p-1"
                                    title="Editar"
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => {
                                        if (confirm(`Deseja realmente excluir a máquina ${machine.name}?`)) {
                                            deleteMutation.mutate(machine.id)
                                        }
                                    }}
                                    className="text-gray-500 hover:text-red-500 transition-colors p-1"
                                    title="Excluir"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-input-border space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] text-gray-500 uppercase">Serial</span>
                                <span className="text-[11px] text-gray-400 font-mono">#{machine.serial_number || 'S/N'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-500">Valor do Crédito</span>
                                <span className="text-sm text-primary font-bold">R$ {machine.currency_value.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                ))}

                {machines?.length === 0 && (
                    <div className="col-span-full py-12 text-center border border-dashed border-input-border rounded-xl bg-surface-dark/50">
                        <Gamepad2 className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-white">Nenhuma máquina cadastrada</h3>
                    </div>
                )}
            </div>

            {/* Basic Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-surface-dark border border-input-border p-6 rounded-xl w-full max-w-md shadow-2xl">
                        <h2 className="text-xl font-bold text-white mb-4">
                            {editingMachine ? 'Editar Máquina' : 'Nova Máquina'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Casino</label>
                                <select
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                    value={casinoId}
                                    onChange={e => setCasinoId(e.target.value)}
                                    required
                                >
                                    <option value="">Selecione um Casino</option>
                                    {casinos?.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Nome / Modelo</label>
                                <input
                                    type="text"
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                    placeholder="Ex: Halloween 3"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Número da Máquina (ID Visível)</label>
                                <input
                                    type="text"
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                    placeholder="Ex: 01"
                                    value={number}
                                    onChange={e => setNumber(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Número Serial (Interno)</label>
                                <input
                                    type="text"
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                    placeholder="ABCD-1234"
                                    value={serial}
                                    onChange={e => setSerial(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Valor do Crédito</label>
                                <select
                                    className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                    value={coinValue}
                                    onChange={e => setCoinValue(e.target.value)}
                                >
                                    <option value="0.01">R$ 0,01</option>
                                    <option value="0.05">R$ 0,05</option>
                                    <option value="0.10">R$ 0,10</option>
                                    <option value="0.25">R$ 0,25</option>
                                    <option value="0.50">R$ 0,50</option>
                                    <option value="1.00">R$ 1,00</option>
                                </select>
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
                                        editingMachine ? 'Salvar' : 'Criar'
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
