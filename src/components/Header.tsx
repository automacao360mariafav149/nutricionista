import { Moon, Sun, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function Header() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [userName, setUserName] = useState<string>("");
  const { signOut, user } = useAuth();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user) {
      loadUserName();
    }
  }, [user]);

  const loadUserName = async () => {
    if (!user) return;
    
    try {
      const { data } = await supabase
        .from('usuarios')
        .select('nome')
        .eq('id', user.id)
        .single();
      
      setUserName(data?.nome || 'Usuário');
    } catch (error) {
      console.error('Erro ao carregar nome do usuário:', error);
      setUserName('Usuário');
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-between p-6 pt-8">
        <h1 className="text-2xl font-bold text-foreground">Bem vindo!</h1>
        <div className="w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between p-6 pt-8">
      <h1 className="text-2xl font-bold text-foreground">
        Bem vindo, {userName || 'Usuário'}!
      </h1>
      <div className="flex items-center gap-2">
        <button 
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-card transition-colors"
        >
          {theme === "dark" ? (
            <Sun className="h-6 w-6 text-foreground" />
          ) : (
            <Moon className="h-6 w-6 text-foreground" />
          )}
        </button>
        <Button 
          variant="ghost" 
          size="icon"
          onClick={signOut}
          className="p-2 rounded-lg hover:bg-card transition-colors"
        >
          <LogOut className="h-6 w-6 text-foreground" />
        </Button>
      </div>
    </div>
  );
}