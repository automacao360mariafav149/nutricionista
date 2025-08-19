import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../integrations/supabase/client';

type AppUser = {
  id: string;
  email: string | null;
  telefone: string | null;
};

export function useAuth() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const hydrateUser = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await supabase.auth.getUser();
      const authUser = data.user;

      if (!authUser) {
        setUser(null);
        return;
      }

      let telefone: string | null = null;
      try {
        const { data: profile } = await supabase
          .from('usuarios')
          .select('telefone')
          .eq('id', authUser.id)
          .maybeSingle();
        telefone = profile?.telefone ?? null;
      } catch (_) {
        telefone = null;
      }

      setUser({ id: authUser.id, email: authUser.email ?? null, telefone });
    } catch (err: any) {
      setError(err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Estado inicial
    hydrateUser();

    // Assinar mudanças de autenticação
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        // Re-hidratar dados do usuário quando logar
        hydrateUser();
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription?.subscription?.unsubscribe();
    };
  }, [hydrateUser]);

  const signIn = useCallback(async (email: string): Promise<{ success: boolean; error?: string }> => {
    setError(null);
    try {
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/` : undefined,
        },
      });

      if (signInError) {
        return { success: false, error: signInError.message };
      }

      return { success: true };
    } catch (err: any) {
      setError(err);
      return { success: false, error: err?.message ?? 'Erro ao iniciar sessão' };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
    } catch (err: any) {
      setError(err);
    }
  }, []);

  return {
    user,
    loading,
    error,
    signIn,
    signOut,
  };
}