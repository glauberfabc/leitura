import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import { DollarSign, Trophy, TrendingDown, Calendar, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts'
import { format } from 'date-fns'

const COLORS = ['#13ec5b', '#0fb847', '#326744', '#193322', '#0a160e', '#22c55e', '#16a34a', '#15803d'];

// Mock Data / Real Data Fetching logic
// For MVP, we calculate totals from 'readings' table locally or via simple aggregation query.
// Real app should use Edge Function or View for performance.

const fetchDashboardStats = async (role: string, adminId: string | null = null, userId: string = '') => {
    // If Super Admin: All readings
    // If Admin: Readings from machines in casinos owned by me
    // If Leiturista: No Dashboard access usually, or limited view.

    if (role === 'leiturista') return null

    // 1. Get Casinos for this admin
    let casinosQuery = supabase.from('casinos').select('id, name')
    if (role !== 'super_admin') {
        casinosQuery = casinosQuery.eq('admin_id', userId)
    }
    const { data: casinos } = await casinosQuery
    if (!casinos?.length) return { totalProfit: 0, topCasino: '-', topMachine: '-', lossMachine: '-' }

    const casinoIds = casinos.map(c => c.id)

    // 2. Get Machines in these casinos
    const { data: machines } = await supabase.from('machines').select('id, name, casino_id').in('casino_id', casinoIds)
    if (!machines?.length) return { totalProfit: 0, topCasino: '-', topMachine: '-', lossMachine: '-' }

    const machineIds = machines.map(m => m.id)

    // 3. Get Readings for these machines
    // WARN: Fetching all readings is heavy. Using limit 1000 for MVP demo.
    const { data: readings } = await supabase
        .from('readings')
        .select('profit_money, machine_id')
        .in('machine_id', machineIds)
        .not('profit_money', 'is', null)
        .limit(2000)

    if (!readings?.length) return { totalProfit: 0, topCasino: '-', topMachine: '-', lossMachine: '-' }

    // 4. Client-side Aggregation
    let totalProfit = 0
    const machineProfits: Record<string, number> = {}

    readings.forEach(r => {
        totalProfit += (r.profit_money || 0)
        machineProfits[r.machine_id] = (machineProfits[r.machine_id] || 0) + (r.profit_money || 0)
    })

    // Find Top Machine
    const sortedMachines = Object.entries(machineProfits).sort((a, b) => b[1] - a[1])
    const topMachineId = sortedMachines[0]?.[0]
    const topMachineVal = sortedMachines[0]?.[1]
    const topMachineName = machines.find(m => m.id === topMachineId)?.name || 'N/A'

    // Find Loss Machine (Smallest profit or negative)
    const lossMachineId = sortedMachines[sortedMachines.length - 1]?.[0]
    const lossMachineVal = sortedMachines[sortedMachines.length - 1]?.[1]
    const lossMachineName = machines.find(m => m.id === lossMachineId)?.name || 'N/A'

    // Find Top Casino (Group machine profits by casino)
    const casinoProfits: Record<string, number> = {}
    Object.entries(machineProfits).forEach(([mId, val]) => {
        const m = machines.find(mac => mac.id === mId)
        if (m) {
            casinoProfits[m.casino_id] = (casinoProfits[m.casino_id] || 0) + val
        }
    })

    const sortedCasinos = Object.entries(casinoProfits).sort((a, b) => b[1] - a[1])
    const topCasinoId = sortedCasinos[0]?.[0]
    const topCasinoName = casinos.find(c => c.id === topCasinoId)?.name || 'N/A'

    // 5. Get History for Chart (Last 15 Batches)
    let historyQuery = supabase
        .from('reading_batches')
        .select('created_at, net_profit_money, start_date, end_date')
        .order('created_at', { ascending: false })
        .limit(15)

    if (role !== 'super_admin') {
        historyQuery = historyQuery.in('casino_id', casinoIds)
    }

    const { data: historyData } = await historyQuery

    const chartData = (historyData || [])
        .map(h => ({
            name: h.start_date ? format(new Date(h.start_date + 'T00:00:00'), 'dd/MM') : format(new Date(h.created_at), 'dd/MM'),
            profit: Number(h.net_profit_money)
        }))
        .reverse()

    // 6. Distribution for Pie Chart (Profit per machine)
    const pieData = Object.entries(machineProfits)
        .map(([mId, val]) => ({
            name: machines.find(m => m.id === mId)?.name || 'N/A',
            value: Math.max(0, val) // Only positive for pie chart
        }))
        .filter(d => d.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 8) // Top 8 contributors

    return {
        totalProfit,
        topCasino: topCasinoName,
        topMachine: `${topMachineName} (R$ ${topMachineVal?.toFixed(2)})`,
        lossMachine: `${lossMachineName} (R$ ${lossMachineVal?.toFixed(2)})`,
        chartData,
        pieData
    }
}

export default function Dashboard() {
    const { user, role } = useAuthStore()

    const { data: stats, isLoading } = useQuery({
        queryKey: ['dashboard-stats'],
        queryFn: () => fetchDashboardStats(role || '', null, user?.id),
        enabled: !!role
    })

    if (role === 'leiturista') {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] text-center">
                <h2 className="text-2xl font-bold text-white mb-2">Bem-vindo, Leiturista</h2>
                <p className="text-gray-400 mb-6">Você não possui acesso ao painel financeiro.</p>
                <Link to="/readings/new" className="px-6 py-3 bg-primary text-[#0a160e] font-bold rounded-lg hover:bg-primary-hover">
                    Registrar Nova Leitura
                </Link>
            </div>
        )
    }

    if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-primary" /></div>

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-3xl font-bold text-white">Dashboard Financeiro</h1>

                <div className="flex items-center gap-2 bg-surface-dark px-3 py-1.5 rounded-lg border border-input-border text-sm text-gray-300">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>Visão Geral (Todo o Período)</span>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">

                {/* Total Profit */}
                <div className="bg-surface-dark border border-input-border rounded-xl p-6 relative overflow-hidden group hover:border-primary/50 transition-all">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <DollarSign className="w-24 h-24 text-primary" />
                    </div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Lucro Total</p>
                        <h3 className="text-3xl font-bold text-white">R$ {stats?.totalProfit?.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0,00'}</h3>
                        <div className="flex items-center mt-2 text-xs text-green-400">
                            <span className="bg-green-400/10 px-1.5 py-0.5 rounded mr-1">+0%</span>
                            <span>vs mês anterior</span>
                        </div>
                    </div>
                </div>

                {/* Top Casino */}
                <div className="bg-surface-dark border border-input-border rounded-xl p-6 relative overflow-hidden group hover:border-yellow-400/50 transition-all">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Trophy className="w-24 h-24 text-yellow-400" />
                    </div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Melhor Casino</p>
                        <h3 className="text-2xl font-bold text-white truncate">{stats?.topCasino || '-'}</h3>
                        <div className="mt-2 text-xs text-yellow-400 flex items-center">
                            <Trophy className="w-3 h-3 mr-1" /> Top Performance
                        </div>
                    </div>
                </div>

                {/* Top Machine */}
                <div className="bg-surface-dark border border-input-border rounded-xl p-6 relative overflow-hidden group hover:border-blue-400/50 transition-all">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <DollarSign className="w-24 h-24 text-blue-400" />
                    </div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Máquina $$$</p>
                        <h3 className="text-xl font-bold text-white truncate">{stats?.topMachine || '-'}</h3>
                        <p className="text-xs text-gray-500 mt-1">Maior retorno individual</p>
                    </div>
                </div>

                {/* Loss Machine */}
                <div className="bg-surface-dark border border-input-border rounded-xl p-6 relative overflow-hidden group hover:border-red-400/50 transition-all">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <TrendingDown className="w-24 h-24 text-red-400" />
                    </div>
                    <div className="relative z-10">
                        <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Menor Rendimento</p>
                        <h3 className="text-xl font-bold text-white truncate">{stats?.lossMachine || '-'}</h3>
                        <p className="text-xs text-red-400 mt-1">Atenção necessária</p>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* History Area Chart */}
                <div className="lg:col-span-2 bg-surface-dark border border-input-border rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-6">Histórico de Lucro Líquido</h3>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={stats?.chartData || []}
                                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#13ec5b" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#13ec5b" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#326744" opacity={0.2} />
                                <XAxis
                                    dataKey="name"
                                    stroke="#6b7280"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    dy={10}
                                />
                                <YAxis
                                    stroke="#6b7280"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `R$ ${value}`}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#162e20',
                                        border: '1px solid #326744',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        color: '#fff'
                                    }}
                                    itemStyle={{ color: '#13ec5b' }}
                                    cursor={{ stroke: '#13ec5b', strokeWidth: 1, strokeDasharray: '4 4' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="profit"
                                    stroke="#13ec5b"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorProfit)"
                                    animationDuration={1500}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Retention Pie Chart */}
                <div className="bg-surface-dark border border-input-border rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-6">Participação no Lucro</h3>
                    <div className="h-48 w-full relative mb-6">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stats?.pieData || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={40}
                                    outerRadius={60}
                                    paddingAngle={5}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {(stats?.pieData || []).map((_entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#162e20',
                                        border: '1px solid #326744',
                                        borderRadius: '12px',
                                        fontSize: '10px'
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="space-y-4 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                        <h4 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-2">Desempenho por Máquina</h4>
                        {stats?.pieData?.map((data: any, index: number) => {
                            const percentage = ((data.value / (stats.totalProfit || 1)) * 100).toFixed(1);
                            return (
                                <div key={data.name} className="group">
                                    <div className="flex justify-between text-xs mb-1">
                                        <span className="text-gray-300 group-hover:text-primary transition-colors">{data.name}</span>
                                        <span className="text-primary font-bold">{percentage}%</span>
                                    </div>
                                    <div className="w-full bg-background-dark h-1.5 rounded-full overflow-hidden border border-input-border/30">
                                        <div
                                            className="h-full bg-primary transition-all duration-1000"
                                            style={{
                                                width: `${percentage}%`,
                                                backgroundColor: COLORS[index % COLORS.length]
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    )
}
