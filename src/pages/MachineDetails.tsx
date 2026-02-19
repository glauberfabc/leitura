import { useQuery } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import {
    ArrowLeft,
    Gamepad2,
    Loader2,
    TrendingUp,
    History
} from 'lucide-react'
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer
} from 'recharts'
import { format } from 'date-fns'

export default function MachineDetails() {
    const { id } = useParams()
    const navigate = useNavigate()

    const { data: machine, isLoading: isLoadingMachine } = useQuery({
        queryKey: ['machine', id],
        queryFn: () => api.machines.list().then(list => list.find(m => m.id === id)),
        enabled: !!id
    })

    const { data: readings, isLoading: isLoadingReadings } = useQuery({
        queryKey: ['machine-readings', id],
        queryFn: () => api.reading_items.listByMachine(id!),
        enabled: !!id
    })

    if (isLoadingMachine || isLoadingReadings) {
        return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>
    }

    if (!machine) {
        return (
            <div className="text-center p-20">
                <p className="text-gray-400">Máquina não encontrada.</p>
                <button onClick={() => navigate(-1)} className="mt-4 text-primary hover:underline">Voltar</button>
            </div>
        )
    }

    const chartData = (readings || [])
        .map((r: any) => ({
            date: format(new Date(r.created_at), 'dd/MM'),
            profit: Number(r.profit_money || 0),
            fullDate: format(new Date(r.created_at), 'dd/MM/yyyy HH:mm')
        }))
        .reverse()

    const totalProfit = readings?.reduce((sum: number, r: any) => sum + Number(r.profit_money || 0), 0) || 0
    const avgProfit = readings?.length ? totalProfit / readings.length : 0

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center text-gray-400 hover:text-white transition-colors group"
            >
                <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
                Voltar para Máquinas
            </button>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 bg-surface-dark border border-input-border p-8 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Gamepad2 className="w-32 h-32 text-primary" />
                </div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded uppercase tracking-widest">
                            Nº {machine.machine_number || 'S/N'}
                        </span>
                        <span className="text-gray-500 text-xs uppercase tracking-widest">
                            {machine.casino?.name}
                        </span>
                    </div>
                    <h1 className="text-4xl font-black text-white">{machine.name}</h1>
                    <p className="text-gray-400 mt-2 font-mono text-sm">Serial: {machine.serial_number || 'Não informado'}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 relative z-10">
                    <div className="bg-background-dark/50 border border-input-border/50 p-4 rounded-xl min-w-[150px]">
                        <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Lucro Total</p>
                        <p className="text-xl font-bold text-primary">R$ {totalProfit.toFixed(2)}</p>
                    </div>
                    <div className="bg-background-dark/50 border border-input-border/50 p-4 rounded-xl min-w-[150px]">
                        <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Média por Leitura</p>
                        <p className="text-xl font-bold text-white">R$ {avgProfit.toFixed(2)}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-surface-dark border border-input-border rounded-2xl p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-bold text-white">Análise de Lucratividade</h3>
                            <p className="text-sm text-gray-500">Distribuição de ganhos por período</p>
                        </div>
                        <TrendingUp className="w-6 h-6 text-primary" />
                    </div>

                    <div className="h-[400px] w-full flex items-center justify-center relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="45%"
                                    innerRadius={80}
                                    outerRadius={120}
                                    paddingAngle={5}
                                    dataKey="profit"
                                    stroke="none"
                                >
                                    {chartData.map((_entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={['#13ec5b', '#0fb847', '#326744', '#193322', '#22c55e'][index % 5]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#162e20',
                                        border: '1px solid #326744',
                                        borderRadius: '12px',
                                        fontSize: '11px'
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                            <p className="text-[10px] text-gray-500 uppercase font-bold">Total Lucrado</p>
                            <p className="text-2xl font-black text-white">R$ {totalProfit.toLocaleString()}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-surface-dark border border-input-border rounded-2xl p-8 flex flex-col">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-bold text-white">Últimas Leituras</h3>
                        <History className="w-6 h-6 text-gray-500" />
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                        {readings?.map((r: any) => (
                            <div key={r.id} className="bg-background-dark/30 border border-input-border/30 p-4 rounded-xl group hover:border-primary/30 transition-all">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                                        {format(new Date(r.created_at), 'dd MMM yyyy')}
                                    </span>
                                    <span className={`text-xs font-bold ${Number(r.profit_money) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        {Number(r.profit_money) >= 0 ? '+' : ''}R$ {Number(r.profit_money).toFixed(2)}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[10px]">
                                    <div className="flex flex-col">
                                        <span className="text-gray-600 uppercase">Input</span>
                                        <span className="text-gray-300 font-mono">{r.entry_counter}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-gray-600 uppercase">Output</span>
                                        <span className="text-gray-300 font-mono">{r.exit_counter}</span>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {readings?.length === 0 && (
                            <div className="text-center py-10">
                                <p className="text-gray-600 text-sm italic">Nenhuma leitura registrada.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
