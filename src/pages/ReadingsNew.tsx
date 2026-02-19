import { useState } from 'react'
import { api } from '../services/api'
import type { Machine, Casino } from '../services/api'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { Calculator, Loader2, ChevronRight, CheckCircle2, History, Pencil } from 'lucide-react'
import { useAuthStore } from '../lib/store'
import { useNavigate } from 'react-router-dom'

interface ReadingInput {
    machineId: string
    machineName: string
    machineNumber: string
    currencyValue: number
    prevEntry: number
    prevExit: number
    currentEntry: string
    currentExit: string
}

export default function ReadingsNew() {
    const { user } = useAuthStore()
    const navigate = useNavigate()

    const [step, setStep] = useState(1) // 1: Casino, 2: Readings, 3: Review
    const [selectedCasinoId, setSelectedCasinoId] = useState<string>('')
    const [readingsData, setReadingsData] = useState<ReadingInput[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setDate(d.getDate() - 7)
        return d.toISOString().split('T')[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toLocaleDateString('en-CA')) // en-CA gives YYYY-MM-DD

    // Data Fetching
    const { data: casinos } = useQuery({ queryKey: ['casinos'], queryFn: api.casinos.list })
    const { data: machines } = useQuery({
        queryKey: ['machines'],
        queryFn: api.machines.list
    })

    const selectedCasino = casinos?.find(c => c.id === selectedCasinoId)

    // STEP 2: Initialize sequential readings for a casino
    const startReadings = async () => {
        if (!selectedCasinoId || !machines) return

        // Filter and order by machine_number (numeric sort)
        const casinoMachines = [...machines]
            .filter(m => m.casino_id === selectedCasinoId)
            .sort((a, b) => {
                const numA = parseInt(a.machine_number || '0')
                const numB = parseInt(b.machine_number || '0')
                if (numA !== numB) return numA - numB
                return a.name.localeCompare(b.name)
            })

        const initializedReadings: ReadingInput[] = []

        for (const machine of casinoMachines) {
            // Fetch latest reading for this machine to pre-fill
            const { data: lastReading } = await supabase
                .from('readings')
                .select('entry_counter, exit_counter')
                .eq('machine_id', machine.id)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle()

            initializedReadings.push({
                machineId: machine.id,
                machineName: machine.name,
                machineNumber: machine.machine_number || 'S/N',
                currencyValue: machine.currency_value,
                prevEntry: lastReading?.entry_counter || 0,
                prevExit: lastReading?.exit_counter || 0,
                currentEntry: '',
                currentExit: ''
            })
        }

        setReadingsData(initializedReadings)
        setStep(2)
    }

    const handleInputChange = (index: number, field: 'currentEntry' | 'currentExit', value: string) => {
        const newData = [...readingsData]
        newData[index][field] = value
        setReadingsData(newData)
    }

    // Calculations
    const calculateTotals = () => {
        let totalProfit = 0
        const details = readingsData.map(r => {
            const entry = parseInt(r.currentEntry) || 0
            const exit = parseInt(r.currentExit) || 0
            const entryDiff = entry - r.prevEntry
            const exitDiff = exit - r.prevExit
            const profitCredits = entryDiff - exitDiff
            const machineProfit = profitCredits * r.currencyValue
            totalProfit += machineProfit
            return { ...r, machineProfit }
        })

        const commissionRate = selectedCasino?.commission_percentage || 0
        const commissionValue = totalProfit * (commissionRate / 100)
        const netProfit = totalProfit - commissionValue

        return { totalProfit, commissionValue, netProfit, details, commissionRate }
    }

    const { totalProfit, commissionValue, netProfit, commissionRate } = calculateTotals()

    const handleSave = async () => {
        if (!user || !selectedCasinoId) return
        setIsSaving(true)

        try {
            // 1. Create Batch (The Session Closing)
            const readingsWithDiffs = readingsData.map(r => {
                const entry = parseInt(r.currentEntry) || 0
                const entryDiff = entry - r.prevEntry
                const exit = parseInt(r.currentExit) || 0
                const exitDiff = exit - r.prevExit
                return { ...r, entryDiff, exitDiff }
            })

            const totalEntryDiff = readingsWithDiffs.reduce((sum, r) => sum + r.entryDiff, 0)
            const totalProfitCredits = readingsWithDiffs.reduce((sum, r) => {
                const entry = parseInt(r.currentEntry) || 0
                const exit = parseInt(r.currentExit) || 0
                return sum + (entry - r.prevEntry - (exit - r.prevExit))
            }, 0)

            const batch = await api.batches.create({
                casino_id: selectedCasinoId,
                leiturista_id: user.id,
                total_profit_money: totalProfit,
                total_entry_diff: totalEntryDiff, // Adiciona o total de entrada da semana
                total_profit_credits: totalProfitCredits, // Adiciona o lucro em créditos
                casino_commission_percentage: commissionRate,
                casino_commission_value: commissionValue,
                net_profit_money: netProfit,
                start_date: startDate,
                end_date: endDate
            })

            if (!batch) throw new Error("Falha ao criar fechamento")

            // 2. Prepare and Save individual readings
            const readingsToInsert = readingsData.map(r => {
                const entry = parseInt(r.currentEntry) || 0
                const exit = parseInt(r.currentExit) || 0
                const entryDiff = entry - r.prevEntry
                const exitDiff = exit - r.prevExit
                const profitCredits = entryDiff - exitDiff
                const profitMoney = profitCredits * r.currencyValue

                return {
                    batch_id: batch.id,
                    machine_id: r.machineId,
                    leiturista_id: user.id,
                    entry_counter: entry,
                    exit_counter: exit,
                    entry_diff: entryDiff,
                    exit_diff: exitDiff,
                    balance_credits: entry - exit,
                    profit_credits: profitCredits,
                    profit_money: profitMoney,
                    commission_percentage: commissionRate,
                    net_profit_money: profitMoney * (commissionRate / 100)
                }
            })

            await api.readings.createMany(readingsToInsert)

            alert('Caixa Fechado com Sucesso! 🚀')
            navigate('/')
        } catch (error: any) {
            alert('Erro ao salvar: ' + error.message)
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="max-w-4xl mx-auto pb-20">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Leitura Sequencial</h1>
                    <p className="text-gray-400 mt-1">
                        {step === 1 && "Selecione o local para iniciar"}
                        {step === 2 && `Preenchendo máquinas em ${selectedCasino?.name}`}
                        {step === 3 && "Confira os totais antes de fechar o caixa"}
                    </p>
                </div>
                {step > 1 && (
                    <button
                        onClick={() => setStep(step - 1)}
                        className="text-sm text-gray-400 hover:text-white"
                    >
                        Voltar
                    </button>
                )}
            </div>

            {/* STEP 1: CASINO SELECTION */}
            {step === 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {casinos?.map(casino => (
                        <button
                            key={casino.id}
                            onClick={() => {
                                setSelectedCasinoId(casino.id)
                                startReadings()
                            }}
                            className={`p-6 bg-surface-dark border rounded-xl text-left hover:border-primary transition-all group ${selectedCasinoId === casino.id ? 'border-primary' : 'border-input-border'}`}
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-bold text-white mb-1">{casino.name}</h3>
                                    <p className="text-sm text-gray-500 uppercase tracking-widest">
                                        Comissão: {casino.commission_percentage}%
                                    </p>
                                </div>
                                <ChevronRight className="text-gray-600 group-hover:text-primary transition-colors" />
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {/* STEP 2: MACHINE LIST (SEQUENTIAL) */}
            {step === 2 && (
                <div className="space-y-6">
                    {readingsData.map((data, index) => (
                        <div key={data.machineId} className="bg-surface-dark border border-input-border rounded-xl p-6 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-primary/30" />

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                <div>
                                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded uppercase mb-2 inline-block">
                                        Nº {data.machineNumber}
                                    </span>
                                    <h3 className="text-xl font-bold text-white">{data.machineName}</h3>
                                </div>

                                <div className="flex gap-4 p-3 bg-background-dark rounded-lg border border-input-border">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-gray-500 uppercase flex items-center gap-1">
                                            <History className="w-3 h-3" /> Ant. In
                                        </span>
                                        <span className="font-mono text-gray-300">{data.prevEntry}</span>
                                    </div>
                                    <div className="w-[1px] bg-input-border" />
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-gray-500 uppercase flex items-center gap-1">
                                            <History className="w-3 h-3" /> Ant. Out
                                        </span>
                                        <span className="font-mono text-gray-300">{data.prevExit}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wide">Entrada Atual (In)</label>
                                    <input
                                        type="number"
                                        className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary outline-none font-mono text-xl"
                                        placeholder="0"
                                        value={data.currentEntry}
                                        onChange={e => handleInputChange(index, 'currentEntry', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2 uppercase tracking-wide">Saída Atual (Out)</label>
                                    <input
                                        type="number"
                                        className="w-full bg-input-bg border border-input-border rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary outline-none font-mono text-xl"
                                        placeholder="0"
                                        value={data.currentExit}
                                        onChange={e => handleInputChange(index, 'currentExit', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}

                    <div className="sticky bottom-4 left-0 right-0 p-4 bg-background-dark/80 backdrop-blur border border-input-border rounded-2xl shadow-2xl flex justify-between items-center z-10">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-gray-500 uppercase">Lucro Parcial Consolidado</span>
                            <span className="text-xl font-bold text-primary">R$ {totalProfit.toFixed(2)}</span>
                        </div>
                        <button
                            onClick={() => setStep(3)}
                            disabled={readingsData.some(r => !r.currentEntry || !r.currentExit)}
                            className="bg-primary text-[#0a160e] px-8 py-3 rounded-xl font-bold hover:bg-primary-hover disabled:opacity-30 transition-all flex items-center gap-2"
                        >
                            Revisar e Fechar <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 3: REVIEW AND TOTALS */}
            {step === 3 && (
                <div className="space-y-6">
                    <div className="bg-surface-dark border border-input-border rounded-xl p-8 text-center">
                        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Calculator className="w-10 h-10 text-primary" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">Resumo do Fechamento</h2>
                        <p className="text-gray-400 mb-6">{selectedCasino?.name}</p>

                        <div className="flex flex-col md:flex-row gap-4 mb-8 max-w-md mx-auto">
                            <div className="flex-1">
                                <label className="block text-[10px] text-gray-500 uppercase mb-1 text-left">Início da Semana</label>
                                <input
                                    type="date"
                                    className="w-full bg-background-dark border border-input-border rounded-lg px-3 py-2 text-white text-sm outline-none focus:ring-1 focus:ring-primary"
                                    value={startDate}
                                    onChange={e => setStartDate(e.target.value)}
                                />
                            </div>
                            <div className="flex-1">
                                <label className="block text-[10px] text-gray-500 uppercase mb-1 text-left">Fim da Semana</label>
                                <input
                                    type="date"
                                    className="w-full bg-background-dark border border-input-border rounded-lg px-3 py-2 text-white text-sm outline-none focus:ring-1 focus:ring-primary"
                                    value={endDate}
                                    onChange={e => setEndDate(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                            <div className="p-6 bg-background-dark rounded-xl border border-input-border">
                                <span className="block text-[10px] text-gray-500 uppercase mb-1">Lucro Bruto</span>
                                <span className="text-xl font-bold text-white">R$ {totalProfit.toFixed(2)}</span>
                            </div>
                            <div className="p-6 bg-background-dark rounded-xl border border-input-border relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-1 bg-red-500/10 text-red-500 text-[8px] font-bold px-2 rounded-bl">SAÍDA</div>
                                <span className="block text-[10px] text-gray-500 uppercase mb-1">Comissão ({commissionRate}%)</span>
                                <span className="text-xl font-bold text-red-400">R$ {commissionValue.toFixed(2)}</span>
                            </div>
                            <div className="p-6 bg-primary/10 rounded-xl border border-primary/30">
                                <span className="block text-[10px] text-primary/70 uppercase mb-1">Lucro Líquido</span>
                                <span className="text-2xl font-bold text-primary">R$ {netProfit.toFixed(2)}</span>
                            </div>
                        </div>

                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="w-full bg-primary text-[#0a160e] py-6 rounded-2xl font-black text-xl hover:bg-primary-hover disabled:opacity-50 transition-all flex items-center justify-center gap-3 shadow-lg shadow-primary/20"
                        >
                            {isSaving ? (
                                <Loader2 className="animate-spin w-8 h-8" />
                            ) : (
                                <>
                                    <CheckCircle2 className="w-8 h-8" />
                                    CONFIRMAR E FECHAR CAIXA
                                </>
                            )}
                        </button>
                    </div>

                    <div className="bg-surface-dark border border-input-border rounded-xl p-6">
                        <h3 className="font-bold text-gray-300 mb-4 flex items-center gap-2">
                            Detalhamento por Máquina
                        </h3>
                        <div className="space-y-3">
                            {readingsData.map(r => {
                                const entry = parseInt(r.currentEntry) || 0
                                const exit = parseInt(r.currentExit) || 0
                                const p = (entry - r.prevEntry - (exit - r.prevExit)) * r.currencyValue
                                return (
                                    <div key={r.machineId} className="flex items-center justify-between py-4 border-b border-input-border last:border-0 group/item">
                                        <div className="flex items-center gap-4">
                                            <button
                                                onClick={() => setStep(2)}
                                                className="p-2 bg-background-dark border border-input-border rounded-lg text-gray-500 hover:text-primary hover:border-primary transition-all opacity-0 group-hover/item:opacity-100"
                                                title="Editar esta máquina"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                            <div>
                                                <span className="text-[10px] text-gray-500 font-mono">Nº {r.machineNumber}</span>
                                                <p className="text-white font-medium">{r.machineName}</p>
                                            </div>
                                        </div>
                                        <span className={`font-bold ${p >= 0 ? 'text-primary' : 'text-red-400'}`}>
                                            {p >= 0 ? '+' : ''} R$ {p.toFixed(2)}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
