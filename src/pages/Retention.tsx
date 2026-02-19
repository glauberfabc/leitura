import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import {
    Activity,
    Calendar,
    Filter,
    TrendingUp,
    Loader2,
    ChevronRight,
    Search,
    Percent
} from 'lucide-react'
import { format } from 'date-fns'
import clsx from 'clsx'

export default function Retention() {
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedCasino, setSelectedCasino] = useState('all')
    const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null)

    const { data: batches, isLoading: isLoadingBatches } = useQuery({
        queryKey: ['batches-retention'],
        queryFn: api.batches.list
    })

    const { data: casinos } = useQuery({
        queryKey: ['casinos'],
        queryFn: api.casinos.list
    })

    // Sub-component for expanded row details
    const BatchDetails = ({ batchId }: { batchId: string }) => {
        const [viewMode, setViewMode] = useState<'machine' | 'island'>('machine')
        const { data: items, isLoading } = useQuery({
            queryKey: ['batch-items-retention', batchId],
            queryFn: () => api.reading_items.listByBatch(batchId)
        })

        if (isLoading) return <div className="py-4 flex justify-center"><Loader2 className="animate-spin text-primary w-5 h-5" /></div>

        // Logic for grouping by Island (Machine Name)
        const islandData = items ? Object.values(items.reduce((acc: any, item: any) => {
            const name = item.machine?.name || 'Sem Nome'
            if (!acc[name]) {
                acc[name] = {
                    name,
                    entry: 0,
                    profit: 0,
                    machineCount: 0,
                    machines: []
                }
            }
            acc[name].entry += Number(item.entry_diff || 0)
            acc[name].profit += Number(item.profit_credits || 0)
            acc[name].machineCount += 1
            acc[name].machines.push(item.machine?.machine_number)
            return acc
        }, {})) : []

        return (
            <div className="bg-background-dark/80 p-6 rounded-xl border border-input-border/30 m-2 animate-in slide-in-from-top-2 duration-300">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                    <h4 className="text-[10px] text-gray-500 uppercase font-black tracking-widest flex items-center gap-2">
                        <TrendingUp className="w-3 h-3" />
                        Detalhamento por {viewMode === 'machine' ? 'Máquina' : 'Ilha'}
                    </h4>

                    <div className="flex bg-background-dark p-1 rounded-lg border border-input-border/30">
                        <button
                            onClick={() => setViewMode('machine')}
                            className={clsx(
                                "px-4 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all",
                                viewMode === 'machine' ? "bg-primary text-[#0a160e]" : "text-gray-500 hover:text-gray-300"
                            )}
                        >
                            Máquina
                        </button>
                        <button
                            onClick={() => setViewMode('island')}
                            className={clsx(
                                "px-4 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all",
                                viewMode === 'island' ? "bg-primary text-[#0a160e]" : "text-gray-500 hover:text-gray-300"
                            )}
                        >
                            Ilha
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {viewMode === 'machine' ? (
                        items?.map((item: any) => {
                            const entry = Number(item.entry_diff || 0)
                            const profit = Number(item.profit_credits || 0)
                            const hasData = entry > 0 || profit !== 0
                            const retention = entry > 0 ? ((profit * 100) / entry).toFixed(1) : '0.0'

                            return (
                                <div key={item.id} className="bg-surface-dark border border-input-border/50 p-4 rounded-xl flex flex-col gap-3 border-l-4 border-l-primary/30">
                                    <div className="flex items-center justify-between border-b border-input-border/30 pb-2">
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-white truncate">{item.machine?.name}</p>
                                            <p className="text-[10px] text-gray-500">Nº {item.machine?.machine_number}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className={clsx(
                                                "text-xl font-black",
                                                !hasData ? "text-gray-600" : Number(retention) > 15 ? "text-green-400" : "text-yellow-400"
                                            )}>{hasData ? `${retention}%` : '---'}</p>
                                            <p className="text-[9px] text-gray-500 uppercase font-bold tracking-tighter">Retenção</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 mt-auto">
                                        <div className="bg-background-dark/50 p-2 rounded-lg border border-input-border/20">
                                            <p className="text-[8px] text-gray-500 uppercase mb-0.5">Entrada</p>
                                            <p className="text-xs font-mono text-gray-300 font-bold">{entry}</p>
                                        </div>
                                        <div className="bg-background-dark/50 p-2 rounded-lg border border-input-border/20">
                                            <p className="text-[8px] text-gray-500 uppercase mb-0.5">Saldo</p>
                                            <p className="text-xs font-mono text-gray-300 font-bold">{profit}</p>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    ) : (
                        islandData.map((island: any) => {
                            const hasData = island.entry > 0 || island.profit !== 0
                            const retention = island.entry > 0 ? ((island.profit * 100) / island.entry).toFixed(1) : '0.0'

                            return (
                                <div key={island.name} className="bg-surface-dark border border-input-border/70 p-4 rounded-xl flex flex-col gap-3 border-l-4 border-l-blue-400/50 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-1 bg-blue-400/10 text-blue-400 text-[7px] font-bold px-2 rounded-bl">ILHA</div>
                                    <div className="flex items-center justify-between border-b border-input-border/30 pb-2">
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-white truncate">{island.name}</p>
                                            <p className="text-[10px] text-gray-500">{island.machineCount} máquinas</p>
                                        </div>
                                        <div className="text-right">
                                            <p className={clsx(
                                                "text-xl font-black",
                                                !hasData ? "text-gray-600" : Number(retention) > 15 ? "text-green-400" : "text-yellow-400"
                                            )}>{hasData ? `${retention}%` : '---'}</p>
                                            <p className="text-[9px] text-gray-500 uppercase font-bold tracking-tighter">Média</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 mt-auto">
                                        <div className="bg-background-dark/50 p-2 rounded-lg border border-input-border/20">
                                            <p className="text-[8px] text-gray-500 uppercase mb-0.5">Entrada Total</p>
                                            <p className="text-xs font-mono text-gray-300 font-bold">{island.entry}</p>
                                        </div>
                                        <div className="bg-background-dark/50 p-2 rounded-lg border border-input-border/20">
                                            <p className="text-[8px] text-gray-500 uppercase mb-0.5">Saldo Total</p>
                                            <p className="text-xs font-mono text-gray-300 font-bold">{island.profit}</p>
                                        </div>
                                    </div>
                                    <div className="text-[8px] text-gray-600 truncate mt-1">
                                        IDs: {island.machines.sort().join(', ')}
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        )
    }

    // Pre-calculate statistics for the BI style header
    const calculateStats = () => {
        if (!batches || batches.length === 0) return { avgRetention: '0.0', totalProfit: 0, bestWeek: '-' }

        const batchesWithData = batches.filter(b => Number(b.total_entry_diff) > 0)

        let avgRet = "0.0"
        if (batchesWithData.length > 0) {
            const totalC = batchesWithData.reduce((sum, b) => sum + Number(b.total_profit_credits || 0), 0)
            const totalE = batchesWithData.reduce((sum, b) => sum + Number(b.total_entry_diff || 0), 0)
            avgRet = totalE > 0 ? ((totalC * 100) / totalE).toFixed(1) : "0.0"
        }

        const totalProfitVal = batches.reduce((sum, b) => sum + Number(b.total_profit_money), 0)

        return {
            avgRetention: avgRet,
            totalProfit: totalProfitVal,
            bestWeek: batches[0]?.start_date ? format(new Date(batches[0].start_date + 'T00:00:00'), 'dd/MM') : '-'
        }
    }

    const stats = calculateStats()

    if (isLoadingBatches) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
            {/* Header / BI Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight">Análise de Retenção</h1>
                    <p className="text-gray-400 mt-1">Inteligência de máquinas e performance semanal</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Buscar casino..."
                            className="bg-surface-dark border border-input-border rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:ring-1 focus:ring-primary outline-none transition-all w-64"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* BI Scorecards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-surface-dark border border-input-border p-6 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <Percent className="w-16 h-16 text-primary" />
                    </div>
                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Média de Retenção Global</p>
                    <h3 className="text-3xl font-black text-white">{stats.avgRetention}%</h3>
                    <div className="flex items-center mt-2 text-green-400 text-xs font-bold">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        <span>Performance Estável</span>
                    </div>
                </div>

                <div className="bg-surface-dark border border-input-border p-6 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <Activity className="w-16 h-16 text-blue-400" />
                    </div>
                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Eficiência Operacional</p>
                    <h3 className="text-3xl font-black text-white">Alta</h3>
                    <p className="text-xs text-gray-400 mt-2">Monitoramento Ativo</p>
                </div>

                <div className="bg-surface-dark border border-input-border p-6 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <Calendar className="w-16 h-16 text-yellow-400" />
                    </div>
                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Melhor Ciclo</p>
                    <h3 className="text-3xl font-black text-white">{stats.bestWeek}</h3>
                    <p className="text-xs text-gray-400 mt-2">Recorde de faturamento</p>
                </div>
            </div>

            {/* Retention Table Style BI */}
            <div className="bg-surface-dark border border-input-border rounded-2xl overflow-hidden shadow-2xl">
                <div className="p-6 border-b border-input-border flex items-center justify-between bg-white/[0.02]">
                    <h3 className="font-bold text-white flex items-center gap-2">
                        <Filter className="w-4 h-4 text-primary" />
                        Histórico por Período
                    </h3>
                    <select
                        className="bg-background-dark border border-input-border rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-primary"
                        value={selectedCasino}
                        onChange={(e) => setSelectedCasino(e.target.value)}
                    >
                        <option value="all">Todos os Casinos</option>
                        {casinos?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-input-border bg-white/[0.01]">
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-10"></th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Semana / Casino</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right">Saldo Líquido</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center hidden md:table-cell">Retenção Médio %</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right hidden md:table-cell">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-input-border/50">
                            {batches?.filter(b => {
                                if (selectedCasino !== 'all' && b.casino_id !== selectedCasino) return false
                                if (searchTerm && !b.casino?.name?.toLowerCase().includes(searchTerm.toLowerCase())) return false
                                return true
                            }).map((batch) => {
                                const isExpanded = expandedBatchId === batch.id
                                const saldo = Number(batch.total_profit_money || 0)
                                const totalProfitCredits = Number(batch.total_profit_credits || 0)
                                const totalEntry = Number(batch.total_entry_diff)

                                // Retenção % = (Total Lucro Créditos * 100) / Total Entrada Créditos
                                const hasData = totalEntry > 0
                                const retention = hasData
                                    ? ((totalProfitCredits * 100) / totalEntry).toFixed(1)
                                    : "..."

                                return (
                                    <React.Fragment key={batch.id}>
                                        <tr
                                            onClick={() => setExpandedBatchId(isExpanded ? null : batch.id)}
                                            className={clsx(
                                                "hover:bg-white/[0.02] transition-colors group cursor-pointer",
                                                isExpanded && "bg-primary/5"
                                            )}
                                        >
                                            <td className="px-6 py-4">
                                                <ChevronRight className={clsx(
                                                    "w-4 h-4 text-gray-500 transition-transform",
                                                    isExpanded && "rotate-90 text-primary"
                                                )} />
                                            </td>
                                            <td className="px-6 py-4 text-sm group-hover:text-primary transition-colors">
                                                <div className="font-bold text-white">
                                                    {batch.start_date ? `${format(new Date(batch.start_date + 'T00:00:00'), 'dd/MM')} - ${format(new Date(batch.end_date + 'T00:00:00'), 'dd/MM')}` : format(new Date(batch.created_at), 'dd/MM/yyyy')}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-[10px] text-gray-500 uppercase">{batch.casino?.name}</span>
                                                    <span className={clsx(
                                                        "text-[10px] font-bold md:hidden",
                                                        hasData ? "text-primary" : "text-gray-600"
                                                    )}>
                                                        • {retention}{hasData && '%'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="font-black text-white whitespace-nowrap">R$ {saldo.toLocaleString()}</span>
                                            </td>
                                            <td className="px-6 py-4 hidden md:table-cell">
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <span className={clsx(
                                                        "text-sm font-black",
                                                        hasData ? "text-primary" : "text-gray-600"
                                                    )}>
                                                        {retention}{hasData && '%'}
                                                    </span>
                                                    {hasData && (
                                                        <div className="w-16 bg-background-dark h-1 rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-primary"
                                                                style={{ width: `${Math.min(100, Number(retention) * 3)}%` }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right hidden md:table-cell">
                                                <button className="text-[10px] font-bold text-primary group-hover:underline uppercase tracking-widest">
                                                    {isExpanded ? 'Recolher' : 'Ver Máquinas'}
                                                </button>
                                            </td>
                                        </tr>
                                        {isExpanded && (
                                            <tr>
                                                <td colSpan={5} className="bg-white/[0.01]">
                                                    <BatchDetails batchId={batch.id} />
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                )
                            })}
                        </tbody>
                    </table>
                </div>

                {(!batches || batches.length === 0) && (
                    <div className="p-20 text-center">
                        <div className="bg-background-dark w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-input-border">
                            <Activity className="text-gray-600 w-8 h-8" />
                        </div>
                        <h4 className="text-white font-bold">Nenhum dado encontrado</h4>
                        <p className="text-gray-500 text-sm mt-1">Realize fechamentos para ver a análise de BI.</p>
                    </div>
                )}
            </div>
        </div>
    )
}
