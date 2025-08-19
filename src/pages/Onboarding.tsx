import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { formatPhoneForWhatsApp, validatePhoneFormat } from "@/lib/phone";
import { User, Phone, Calendar, Ruler, Weight, UserCheck } from "lucide-react";

const Onboarding = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [nome, setNome] = useState("");
  const [codigoPais, setCodigoPais] = useState("+55");
  const [numeroTelefone, setNumeroTelefone] = useState("");
  const [idade, setIdade] = useState("");
  const [altura, setAltura] = useState("");
  const [peso, setPeso] = useState("");
  const [sexo, setSexo] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Only redirect if no user
    if (!user) {
      navigate("/auth");
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;

    // Validar nome (obrigatório)
    if (!nome.trim()) {
      toast({
        title: "Erro",
        description: "O nome é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    // Validar telefone (obrigatório)
    if (!numeroTelefone.trim()) {
      toast({
        title: "Erro",
        description: "O telefone é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    // Validar formato do número usando a função utilitária
    if (!validatePhoneFormat(numeroTelefone)) {
      toast({
        title: "Erro",
        description: "Formato do telefone inválido. Use: 69 99272-0603",
        variant: "destructive",
      });
      return;
    }

    // Formatar telefone para WhatsApp antes de enviar
    const telefoneFormatado = formatPhoneForWhatsApp(codigoPais, numeroTelefone);

    setLoading(true);

    try {
      // Preparar dados para o webhook
      const webhookData = {
        user_id: user.id,
        email: user.email,
        nome: nome.trim(),
        telefone: telefoneFormatado,
        ...(idade && { idade: parseInt(idade) }),
        ...(altura && { altura: parseFloat(altura) }),
        ...(peso && { peso: parseFloat(peso) }),
        ...(sexo && { sexo })
      };

      // Enviar dados para o webhook
      const response = await fetch('https://webhook.exodustech.com.br/webhook/cadastro', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookData),
      });

      if (!response.ok) {
        throw new Error(`Erro no webhook: ${response.status}`);
      }

      toast({
        title: "Cadastro enviado",
        description: "Seus dados foram enviados com sucesso!",
      });

      navigate("/");
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Ocorreu um erro ao enviar os dados.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  if (!user) return null;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full animate-fade-in">
        <Card className="border border-border bg-card">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-4 w-12 h-12 bg-primary rounded-full flex items-center justify-center">
              <UserCheck className="h-6 w-6 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Complete seu Perfil
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Vamos precisar de algumas informações para personalizar sua experiência
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nome (obrigatório) */}
              <div className="space-y-3">
                <Label htmlFor="nome" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Nome Completo *
                </Label>
                <Input
                  id="nome"
                  type="text"
                  placeholder="Digite seu nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              {/* Email (readonly) */}
              <div className="space-y-3">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={user.email || ""}
                  disabled
                  className="bg-muted"
                />
              </div>

              {/* Telefone (obrigatório) */}
              <div className="space-y-3">
                <Label htmlFor="telefone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Telefone *
                </Label>
                <div className="flex gap-2">
                  {/* Código do país com bandeira */}
                  <div className="flex items-center gap-2 px-3 py-2 border border-border rounded-md bg-muted min-w-20">
                    <span className="text-lg">🇧🇷</span>
                    <span className="text-sm font-medium text-foreground">+55</span>
                  </div>
                  {/* Número do telefone */}
                  <Input
                    id="telefone"
                    type="text"
                    placeholder="99999-9999"
                    value={numeroTelefone}
                    onChange={(e) => setNumeroTelefone(e.target.value)}
                    required
                    disabled={loading}
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Formato: DDD 99999-9999 (sem o código do país)
                </p>
              </div>

              <div className="border-t pt-6">
                <p className="text-sm text-muted-foreground mb-6">
                  Informações opcionais (podem ser preenchidas depois no perfil):
                </p>

                <div className="space-y-6">
                  {/* Idade */}
                  <div className="space-y-3">
                    <Label htmlFor="idade" className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Idade
                    </Label>
                    <Input
                      id="idade"
                      type="number"
                      placeholder="Ex: 25"
                      value={idade}
                      onChange={(e) => setIdade(e.target.value)}
                      min="10"
                      max="120"
                      disabled={loading}
                    />
                  </div>

                  {/* Altura */}
                  <div className="space-y-3">
                    <Label htmlFor="altura" className="flex items-center gap-2">
                      <Ruler className="h-4 w-4" />
                      Altura (cm)
                    </Label>
                    <Input
                      id="altura"
                      type="number"
                      placeholder="Ex: 175"
                      value={altura}
                      onChange={(e) => setAltura(e.target.value)}
                      min="100"
                      max="250"
                      disabled={loading}
                    />
                  </div>

                  {/* Peso */}
                  <div className="space-y-3">
                    <Label htmlFor="peso" className="flex items-center gap-2">
                      <Weight className="h-4 w-4" />
                      Peso (kg)
                    </Label>
                    <Input
                      id="peso"
                      type="number"
                      placeholder="Ex: 70"
                      value={peso}
                      onChange={(e) => setPeso(e.target.value)}
                      min="30"
                      max="300"
                      step="0.1"
                      disabled={loading}
                    />
                  </div>

                  {/* Sexo */}
                  <div className="space-y-3">
                    <Label htmlFor="sexo">Sexo</Label>
                    <Select value={sexo} onValueChange={setSexo} disabled={loading}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione seu sexo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="masculino">Masculino</SelectItem>
                        <SelectItem value="feminino">Feminino</SelectItem>
                        <SelectItem value="outro">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full"
              >
                {loading ? "Salvando..." : "Continuar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;