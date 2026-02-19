import { supabase } from '../lib/supabase'

export interface Casino {
    id: string
    name: string
    admin_id: string
    commission_percentage: number
    created_at: string
}

export interface Machine {
    id: string
    name: string
    serial_number: string
    machine_number?: string
    currency_value: number
    casino_id: string
    casino?: Casino
}

export const api = {
    casinos: {
        list: async () => {
            const { data, error } = await supabase
                .from('casinos')
                .select('*')
                .order('created_at', { ascending: false })
            if (error) throw error
            return data as Casino[]
        },
        create: async (name: string, admin_id: string, commission_percentage: number = 0) => {
            const { data, error } = await supabase
                .from('casinos')
                .insert([{ name, admin_id, commission_percentage }])
                .select()
            if (error) throw error
            return (data ? data[0] : null) as Casino
        },
        update: async (id: string, updates: Partial<Casino>) => {
            const { data, error } = await supabase
                .from('casinos')
                .update(updates)
                .eq('id', id)
                .select()
            if (error) throw error
            return (data ? data[0] : null) as Casino
        },
        delete: async (id: string) => {
            const { error } = await supabase.from('casinos').delete().eq('id', id)
            if (error) throw error
        }
    },
    machines: {
        list: async () => {
            const { data, error } = await supabase
                .from('machines')
                .select('*, casino:casinos(name)')
                .order('created_at', { ascending: false })
            if (error) throw error
            return data as Machine[]
        },
        create: async (machine: Partial<Machine>) => {
            const { data, error } = await supabase.from('machines').insert([machine]).select()
            if (error) throw error
            return (data ? data[0] : null) as Machine
        },
        update: async (id: string, updates: Partial<Machine>) => {
            const { data, error } = await supabase
                .from('machines')
                .update(updates)
                .eq('id', id)
                .select()
            if (error) throw error
            return (data ? data[0] : null) as Machine
        },
        delete: async (id: string) => {
            const { error } = await supabase.from('machines').delete().eq('id', id)
            if (error) throw error
        }
    },
    readings: {
        createMany: async (readings: any[]) => {
            const { data, error } = await supabase.from('readings').insert(readings).select()
            if (error) throw error
            return data
        }
    },
    batches: {
        list: async () => {
            const { data, error } = await supabase
                .from('reading_batches')
                .select('*, casino:casinos(name), leiturista:profiles(full_name)')
                .order('created_at', { ascending: false })
            if (error) throw error
            return data
        },
        create: async (batch: {
            casino_id: string,
            leiturista_id: string,
            total_profit_money: number,
            total_entry_diff?: number,
            total_profit_credits?: number,
            casino_commission_percentage: number,
            casino_commission_value: number,
            net_profit_money: number,
            start_date?: string,
            end_date?: string
        }) => {
            const { data, error } = await supabase.from('reading_batches').insert([batch]).select()
            if (error) throw error
            return data ? data[0] : null
        },
        update: async (id: string, updates: {
            start_date?: string,
            end_date?: string
        }) => {
            const { data, error } = await supabase.from('reading_batches').update(updates).eq('id', id).select()
            if (error) throw error
            return data ? data[0] : null
        }
    },
    reading_items: {
        listByBatch: async (batchId: string) => {
            const { data, error } = await supabase
                .from('readings')
                .select('*, machine:machines(name, machine_number, currency_value)')
                .eq('batch_id', batchId)
            if (error) throw error
            return data
        },
        listByMachine: async (machineId: string) => {
            const { data, error } = await supabase
                .from('readings')
                .select('*')
                .eq('machine_id', machineId)
                .order('created_at', { ascending: false })
            if (error) throw error
            return data
        },
        update: async (id: string, updates: any) => {
            const { data, error } = await supabase.from('readings').update(updates).eq('id', id).select()
            if (error) throw error
            return data ? data[0] : null
        }
    }
}
