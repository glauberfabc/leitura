import { useState } from 'react'
import { api } from '../services/api'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    ClipboardList,
    Calendar,
    User,
    ChevronRight,
    Search,
    Pencil,
    Check,
    X,
    Loader2,
    TrendingUp,
    DollarSign,
    ArrowUpDown
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import clsx from 'clsx'

export default function Batches() {
    const queryClient = useQueryClient()
    const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [editingReadingId, setEditingReadingId] = useState<string | null>(null)
    const [editValues, setEditValues] = useState({ entry: '', exit: '' })
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

    const { data: batches, isLoading } = useQuery({
        queryKey: ['batches'],
        queryFn: api.batches.list
    })

    const { data: readings, isLoading: isLoadingReadings } = useQuery({
        queryKey: ['batch-readings', selectedBatchId],
        queryFn: () => api.reading_items.listByBatch(selectedBatchId!),
        enabled: !!selectedBatchId
    })

    const updateReadingMutation = useMutation({
        mutationFn: async ({ id, entry, exit }: any) => {
            // To be precise, let's just update the counters
            return api.reading_items.update(id, {
                entry_counter: entry,
                exit_counter: exit
            })
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['batch-readings', selectedBatchId] })
            queryClient.invalidateQueries({ queryKey: ['batches'] })
            setEditingReadingId(null)
            alert('Leitura atualizada! Totais do lote serão recalculados.')
        }
    })

    const filteredBatches = batches?.filter((b: any) =>
        b.casino?.name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const selectedBatch = batches?.find((b: any) => b.id === selectedBatchId)

    const sortedReadings = readings ? [...readings].sort((a, b) => {
        const numA = a.machine?.machine_number || 0
        const numB = b.machine?.machine_number || 0
        return sortDir === 'asc' ? numA - numB : numB - numA
    }) : []

    return (
        <div className="max-w-7xl mx-auto pb-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">Histórico de Fechamentos</h1>
                    <p className="text-gray-400 mt-1">Gerencie todos os caixas fechados pelos leituristas</p>
                </div>

                <div className="relative w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Filtrar por Casino..."
                        className="w-full bg-surface-dark border border-input-border rounded-lg pl-10 pr-4 py-2 text-white outline-none focus:ring-1 focus:ring-primary"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* List of Batches */}
                <div className="lg:col-span-1 space-y-4 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
                    {isLoading && <Loader2 className="animate-spin text-primary mx-auto" />}

                    {filteredBatches?.map((batch: any) => (
                        <button
                            key={batch.id}
                            onClick={() => setSelectedBatchId(batch.id)}
                            className={clsx(
                                "w-full text-left p-5 rounded-xl border transition-all relative overflow-hidden group",
                                selectedBatchId === batch.id
                                    ? "bg-primary/5 border-primary shadow-lg shadow-primary/5"
                                    : "bg-surface-dark border-input-border hover:border-primary/50"
                            )}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <h3 className="font-bold text-white text-lg">{batch.casino?.name}</h3>
                                <span className="text-[10px] bg-background-dark px-2 py-0.5 rounded text-gray-500 font-mono">
                                    ID: {batch.id.slice(0, 8)}
                                </span>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center text-xs text-gray-400">
                                    <Calendar className="w-3 h-3 mr-2 text-primary" />
                                    {batch.start_date && batch.end_date
                                        ? `${format(new Date(batch.start_date + 'T00:00:00'), "dd/MM")} - ${format(new Date(batch.end_date + 'T00:00:00'), "dd/MM")}`
                                        : format(new Date(batch.created_at), "dd 'de' MMMM", { locale: ptBR })
                                    }
                                </div>
                                <div className="flex items-center text-xs text-gray-400">
                                    <User className="w-3 h-3 mr-2 text-primary" />
                                    {batch.leiturista?.full_name || 'Leiturista'}
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-input-border flex justify-between items-center">
                                <div className="flex flex-col">
                                    <span className="text-[10px] uppercase text-gray-500">Líquido</span>
                                    <span className="font-bold text-primary">R$ {batch.net_profit_money.toFixed(2)}</span>
                                </div>
                                <ChevronRight className={clsx("w-5 h-5 transition-transform", selectedBatchId === batch.id ? "rotate-90 text-primary" : "text-gray-600 group-hover:text-primary")} />
                            </div>
                        </button>
                    ))}
                </div>

                {/* Batch Details & Editing */}
                <div className="lg:col-span-2">
                    {!selectedBatchId ? (
                        <div className="h-full min-h-[400px] border-2 border-dashed border-input-border rounded-2xl flex flex-col items-center justify-center text-center p-10 bg-surface-dark/20">
                            <ClipboardList className="w-16 h-16 text-gray-700 mb-4" />
                            <h3 className="text-xl font-bold text-gray-500">Selecione um fechamento</h3>
                            <p className="text-gray-600 max-w-xs mt-2">Clique em um item da lista para visualizar e editar os detalhes do caixa.</p>
                        </div>
                    ) : (
                        <div className="bg-surface-dark border border-input-border rounded-2xl p-8 shadow-2xl animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-input-border pb-6">
                                <div>
                                    <span className="text-primary text-[10px] font-bold uppercase tracking-widest bg-primary/10 px-2 py-1 rounded mb-2 inline-block">Detalhamento do Lote</span>
                                    <h2 className="text-3xl font-black text-white">{selectedBatch?.casino?.name}</h2>
                                    <p className="text-gray-400 flex items-center mt-1">
                                        <Calendar className="w-4 h-4 mr-2" />
                                        {selectedBatch?.start_date && selectedBatch?.end_date
                                            ? `Semana: ${format(new Date(selectedBatch.start_date + 'T00:00:00'), "dd/MM/yyyy")} até ${format(new Date(selectedBatch.end_date + 'T00:00:00'), "dd/MM/yyyy")}`
                                            : format(new Date(selectedBatch?.created_at), "PPP 'às' HH:mm", { locale: ptBR })
                                        }
                                    </p>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <div className="flex gap-2">
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-gray-500 uppercase">Início</span>
                                            <input
                                                type="date"
                                                className="bg-background-dark border border-input-border rounded px-2 py-1 text-xs text-white"
                                                value={selectedBatch?.start_date || ''}
                                                onChange={async (e) => {
                                                    await api.batches.update(selectedBatch.id, { start_date: e.target.value });
                                                    queryClient.invalidateQueries({ queryKey: ['batches'] });
                                                }}
                                            />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-gray-500 uppercase">Fim</span>
                                            <input
                                                type="date"
                                                className="bg-background-dark border border-input-border rounded px-2 py-1 text-xs text-white"
                                                value={selectedBatch?.end_date || ''}
                                                onChange={async (e) => {
                                                    await api.batches.update(selectedBatch.id, { end_date: e.target.value });
                                                    queryClient.invalidateQueries({ queryKey: ['batches'] });
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <div className="bg-background-dark p-3 rounded-xl border border-input-border flex flex-col items-end">
                                        <span className="text-[10px] text-gray-500 uppercase">Comissão Casino ({selectedBatch?.casino_commission_percentage}%)</span>
                                        <span className="text-lg font-bold text-red-400">R$ {selectedBatch?.casino_commission_value.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                <div className="p-4 bg-background-dark rounded-xl border border-input-border">
                                    <div className="flex items-center gap-3">
                                        <TrendingUp className="text-blue-400" />
                                        <div>
                                            <p className="text-[10px] text-gray-500 uppercase">Lucro Bruto (100%)</p>
                                            <p className="text-xl font-bold text-white">R$ {selectedBatch?.total_profit_money.toFixed(2)}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                                    <div className="flex items-center gap-3">
                                        <DollarSign className="text-primary" />
                                        <div>
                                            <p className="text-[10px] text-primary/70 uppercase">Lucro Líquido</p>
                                            <p className="text-xl font-bold text-primary">R$ {selectedBatch?.net_profit_money.toFixed(2)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <h3 className="font-bold text-gray-300 mb-4 px-1">Leituras Individuais</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="text-left text-[10px] text-gray-500 uppercase tracking-widest border-b border-input-border">
                                            <th
                                                className="pb-4 font-medium cursor-pointer hover:text-primary transition-colors flex items-center gap-1 group/header"
                                                onClick={() => setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')}
                                            >
                                                Máquina
                                                <ArrowUpDown className={clsx("w-3 h-3 transition-colors", sortDir === 'asc' ? "text-primary" : "text-gray-500 group-hover/header:text-primary")} />
                                            </th>
                                            <th className="pb-4 font-medium hidden md:table-cell">Contador IN</th>
                                            <th className="pb-4 font-medium hidden md:table-cell">Contador OUT</th>
                                            <th className="pb-4 font-medium">Lucro Bruto</th>
                                            <th className="pb-4 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-input-border/30">
                                        {isLoadingReadings ? (
                                            <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="animate-spin text-primary mx-auto" /></td></tr>
                                        ) : sortedReadings?.map((reading: any) => (
                                            <tr key={reading.id} className="group hover:bg-white/[0.02]">
                                                <td className="py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-white font-bold">{reading.machine?.name}</span>
                                                        <span className="text-[10px] text-gray-500">Nº {reading.machine?.machine_number}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 font-mono text-gray-300 hidden md:table-cell">
                                                    {editingReadingId === reading.id ? (
                                                        <input
                                                            type="number"
                                                            className="w-24 bg-input-bg border border-primary/50 rounded px-2 py-1 text-sm outline-none"
                                                            value={editValues.entry}
                                                            onChange={e => setEditValues({ ...editValues, entry: e.target.value })}
                                                        />
                                                    ) : reading.entry_counter}
                                                </td>
                                                <td className="py-4 font-mono text-gray-300 hidden md:table-cell">
                                                    {editingReadingId === reading.id ? (
                                                        <input
                                                            type="number"
                                                            className="w-24 bg-input-bg border border-primary/50 rounded px-2 py-1 text-sm outline-none"
                                                            value={editValues.exit}
                                                            onChange={e => setEditValues({ ...editValues, exit: e.target.value })}
                                                        />
                                                    ) : reading.exit_counter}
                                                </td>
                                                <td className="py-4">
                                                    <span className={clsx("font-bold", reading.profit_money >= 0 ? "text-primary" : "text-red-400")}>
                                                        R$ {reading.profit_money.toFixed(2)}
                                                    </span>
                                                </td>
                                                <td className="py-4 text-right">
                                                    {editingReadingId === reading.id ? (
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                onClick={() => updateReadingMutation.mutate({
                                                                    id: reading.id,
                                                                    entry: parseInt(editValues.entry),
                                                                    exit: parseInt(editValues.exit)
                                                                })}
                                                                disabled={updateReadingMutation.isPending}
                                                                className="p-1.5 bg-primary text-background-dark rounded hover:bg-primary-hover transition-colors"
                                                            >
                                                                {updateReadingMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                                            </button>
                                                            <button
                                                                onClick={() => setEditingReadingId(null)}
                                                                className="p-1.5 bg-red-500/20 text-red-500 rounded hover:bg-red-500/30 transition-colors"
                                                            >
                                                                <X className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => {
                                                                setEditingReadingId(reading.id)
                                                                setEditValues({ entry: reading.entry_counter.toString(), exit: reading.exit_counter.toString() })
                                                            }}
                                                            className="p-2 text-gray-500 hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
