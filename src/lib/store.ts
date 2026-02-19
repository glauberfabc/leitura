import { create } from 'zustand'
import { supabase } from './supabase'

interface AuthState {
    session: any | null
    user: any | null
    role: 'super_admin' | 'admin' | 'leiturista' | null
    loading: boolean
    signIn: (email: string, pass: string) => Promise<{ error: any }>
    signOut: () => Promise<void>
    initialize: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
    session: null,
    user: null,
    role: null,
    loading: true,
    initialize: async () => {
        // Evitar inicialização múltipla
        if ((useAuthStore.getState() as any).initialized) return;

        console.log('AuthStore: Inicializando...')
        const { data: { session } } = await supabase.auth.getSession()

        const updateState = async (session: any) => {
            if (session?.user) {
                console.log('AuthStore: Usuário logado:', session.user.email)
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', session.user.id)
                    .single()

                set({ session, user: session.user, role: profile?.role || null, loading: false })
            } else {
                console.log('AuthStore: Nenhum usuário na sessão')
                set({ session: null, user: null, role: null, loading: false })
            }
        }

        await updateState(session)
        set({ initialized: true } as any)

        supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('AuthStore: Evento de Auth:', event)
            await updateState(session)
        })
    },
    signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return { error }
    },
    signOut: async () => {
        console.log('AuthStore: Saindo...')
        try {
            await supabase.auth.signOut()
            console.log('AuthStore: SignOut realizado com sucesso')
        } catch (err) {
            console.error('AuthStore: Erro no SignOut:', err)
        } finally {
            set({ session: null, user: null, role: null, loading: false })
        }
    },
}))
