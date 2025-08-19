
import { useState, useEffect } from "react";
import { Camera, Calculator, User, Scale, Droplets, Activity, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { getCurrentDateInTimezone } from "@/lib/timezone";
import { toast } from "sonner";

interface BodyAnalysisData {
  imc: number;
  imcStatus: string;
  gorduraCorporal: number;
  gorduraStatus: string;
  massaMuscular: number;
  massaStatus: string;
}

interface UserMeasurements {
  peso: number;
  altura: number;
  idade: number;
  sexo: string;
  circuCintura: number;
  circuPescoco: number;
  circuQuadril?: number;
}

// Função para calcular IMC
const calculateBMI = (weight: number, height: number): number => {
  const heightInMeters = height / 100;
  return weight / (heightInMeters * heightInMeters);
};

// Função para classificar IMC
const getBMIClassification = (bmi: number): string => {
  if (bmi < 18.5) return "Baixo peso";
  if (bmi < 26.0) return "Peso normal";
  if (bmi < 30) return "Sobrepeso";
  if (bmi < 35) return "Obesidade grau I";
  if (bmi < 40) return "Obesidade grau II";
  return "Obesidade grau III";
};

// Função para calcular gordura corporal (Navy Method)
const calculateBodyFat = (measurements: UserMeasurements): number => {
  const { peso, altura, idade, sexo, circuCintura, circuPescoco, circuQuadril } = measurements;
  
  console.log('Calculando gordura corporal com:', measurements);
  
  if (sexo === 'masculino') {
    // Fórmula para homens
    const bodyFat = 495 / (1.0324 - 0.19077 * Math.log10(circuCintura - circuPescoco) + 0.15456 * Math.log10(altura)) - 450;
    return Math.max(0, bodyFat);
  } else {
    // Fórmula para mulheres (precisa circunferência do quadril)
    if (!circuQuadril) return 0;
    const bodyFat = 495 / (1.29579 - 0.35004 * Math.log10(circuCintura + circuQuadril - circuPescoco) + 0.22100 * Math.log10(altura)) - 450;
    return Math.max(0, bodyFat);
  }
};

// Função para classificar gordura corporal
const getBodyFatClassification = (bodyFat: number, sexo: string): string => {
  if (sexo === 'masculino') {
    if (bodyFat < 6) return "Essencial";
    if (bodyFat < 14) return "Atlético";
    if (bodyFat < 18) return "Fitness";
    if (bodyFat < 25) return "Aceitável";
    return "Obeso";
  } else {
    if (bodyFat < 14) return "Essencial";
    if (bodyFat < 21) return "Atlético";
    if (bodyFat < 25) return "Fitness";
    if (bodyFat < 32) return "Aceitável";
    return "Obeso";
  }
};

// Função para calcular massa muscular estimada
const calculateMuscleMass = (peso: number, bodyFat: number): number => {
  const fatMass = (peso * bodyFat) / 100;
  const leanMass = peso - fatMass;
  // Massa muscular é aproximadamente 40-50% da massa magra
  return leanMass * 0.45;
};

// Função para classificar massa muscular
const getMuscleMassClassification = (muscleMass: number, peso: number): string => {
  const ratio = (muscleMass / peso) * 100;
  if (ratio < 30) return "Baixa";
  if (ratio < 35) return "Adequada";
  if (ratio < 40) return "Boa";
  return "Excelente";
};

export function BodyAnalysis() {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [analysisData, setAnalysisData] = useState<BodyAnalysisData | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [formData, setFormData] = useState({
    circuCintura: '',
    circuPescoco: '',
    circuQuadril: ''
  });

  useEffect(() => {
    if (user) {
      fetchUserData();
      fetchLatestAnalysis();
    }
  }, [user]);

  const fetchLatestAnalysis = async () => {
    try {
      const { data, error } = await supabase
        .from('analise_corporal')
        .select('*')
        .eq('usuario_id', user?.id)
        .order('criado_em', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Erro ao buscar análise mais recente:', error);
        return;
      }

      if (data) {
        console.log('Análise mais recente encontrada:', data);
        setAnalysisData({
          imc: data.imc,
          imcStatus: getBMIClassification(data.imc),
          gorduraCorporal: data.gordura_percentual,
          gorduraStatus: getBodyFatClassification(data.gordura_percentual, userData?.sexo || 'masculino'),
          massaMuscular: data.massa_muscular,
          massaStatus: getMuscleMassClassification(data.massa_muscular, data.peso)
        });
      }
    } catch (error) {
      console.error('Erro ao buscar análise mais recente:', error);
    }
  };

  const fetchUserData = async () => {
    try {
      console.log('Buscando dados do usuário...');
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', user?.id)
        .maybeSingle();

      if (error) {
        console.error('Erro ao buscar dados do usuário:', error);
        return;
      }

      console.log('Dados do usuário encontrados:', data);
      setUserData(data);
    } catch (error) {
      console.error('Erro ao buscar dados do usuário:', error);
    }
  };

  const updateUserMeasurements = async () => {
    try {
      console.log('Atualizando medidas do usuário...');
      const { error } = await supabase
        .from('usuarios')
        .update({
          circu_cintura: formData.circuCintura,
          'circu_pescoço': formData.circuPescoco,
          circu_quadril: formData.circuQuadril || null
        } as any)
        .eq('id', user?.id);

      if (error) {
        console.error('Erro ao salvar medidas:', error);
        toast.error('Erro ao salvar medidas');
        return false;
      }

      console.log('Medidas salvas com sucesso');
      return true;
    } catch (error) {
      console.error('Erro ao salvar medidas:', error);
      toast.error('Erro ao salvar medidas');
      return false;
    }
  };

  const performAnalysis = async () => {
    if (!userData) {
      toast.error('Dados do usuário não encontrados');
      return;
    }

    console.log('Iniciando análise corporal...');
    console.log('Dados do usuário atual:', userData);

    // Verificar se temos todos os dados necessários
    const missingData = [];
    if (!userData.peso) missingData.push('peso');
    if (!userData.altura) missingData.push('altura');
    if (!userData.idade) missingData.push('idade');
    if (!userData.sexo) missingData.push('sexo');

    if (missingData.length > 0) {
      toast.error(`Complete seu perfil primeiro: ${missingData.join(', ')}`);
      return;
    }

    // Verificar se temos as circunferências  
    const circuCintura = formData.circuCintura || userData.circu_cintura;
    const circuPescoco = formData.circuPescoco || userData['circu_pescoço'];
    const circuQuadril = formData.circuQuadril || userData.circu_quadril;

    console.log('Circunferências obtidas:', { circuCintura, circuPescoco, circuQuadril });

    if (!circuCintura || !circuPescoco) {
      toast.error('Informe as circunferências da cintura e pescoço');
      return;
    }

    if (userData.sexo === 'feminino' && !circuQuadril) {
      toast.error('Para mulheres, a circunferência do quadril é obrigatória');
      return;
    }

    // Salvar as medidas se foram preenchidas no formulário
    if (formData.circuCintura || formData.circuPescoco || formData.circuQuadril) {
      const saved = await updateUserMeasurements();
      if (!saved) return;
      
      // Atualizar dados locais após salvar
      await fetchUserData();
    }

    // Realizar os cálculos
    const measurements: UserMeasurements = {
      peso: userData.peso,
      altura: userData.altura,
      idade: userData.idade,
      sexo: userData.sexo,
      circuCintura: parseFloat(circuCintura),
      circuPescoco: parseFloat(circuPescoco),
      circuQuadril: circuQuadril ? parseFloat(circuQuadril) : undefined
    };

    console.log('Medidas para cálculo:', measurements);

    const imc = calculateBMI(measurements.peso, measurements.altura);
    const imcStatus = getBMIClassification(imc);
    
    const gorduraCorporal = calculateBodyFat(measurements);
    const gorduraStatus = getBodyFatClassification(gorduraCorporal, measurements.sexo);
    
    const massaMuscular = calculateMuscleMass(measurements.peso, gorduraCorporal);
    const massaStatus = getMuscleMassClassification(massaMuscular, measurements.peso);

    console.log('Resultados calculados:', { imc, gorduraCorporal, massaMuscular });

    setAnalysisData({
      imc,
      imcStatus,
      gorduraCorporal,
      gorduraStatus,
      massaMuscular,
      massaStatus
    });

    // Salvar análise na tabela analise_corporal
    try {
      const { error } = await supabase
        .from('analise_corporal')
        .insert({
          usuario_id: user?.id,
          data: getCurrentDateInTimezone(),
          peso: measurements.peso,
          imc,
          gordura_percentual: gorduraCorporal,
          massa_muscular: massaMuscular,
          origem: 'Usuario'
        });

      if (error) {
        console.error('Erro ao salvar análise:', error);
      } else {
        console.log('Análise salva com sucesso na tabela analise_corporal');
      }
    } catch (error) {
      console.error('Erro ao salvar análise:', error);
    }

    setIsDialogOpen(false);
    toast.success('Análise corporal realizada com sucesso!');
  };

  const needsMeasurements = () => {
    if (!userData) return true;
    const hasBasicData = userData.peso && userData.altura && userData.idade && userData.sexo;
    const hasMeasurements = userData.circu_cintura && userData['circu_pescoço'];
    const hasQuadrilIfFemale = userData.sexo !== 'feminino' || userData.circu_quadril;
    
    return !hasBasicData || !hasMeasurements || !hasQuadrilIfFemale;
  };

  if (!analysisData) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Análise Corporal</h2>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Calculator className="h-4 w-4 mr-2" />
                Fazer Análise
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Medidas Corporais</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="circuCintura">Circunferência da Cintura (cm)</Label>
                  <Input
                    id="circuCintura"
                    type="number"
                    placeholder="Ex: 80"
                    value={formData.circuCintura}
                    onChange={(e) => setFormData(prev => ({ ...prev, circuCintura: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="circuPescoco">Circunferência do Pescoço (cm)</Label>
                  <Input
                    id="circuPescoco"
                    type="number"
                    placeholder="Ex: 35"
                    value={formData.circuPescoco}
                    onChange={(e) => setFormData(prev => ({ ...prev, circuPescoco: e.target.value }))}
                  />
                </div>
                {userData?.sexo === 'feminino' && (
                  <div className="space-y-2">
                    <Label htmlFor="circuQuadril">Circunferência do Quadril (cm)</Label>
                    <Input
                      id="circuQuadril"
                      type="number"
                      placeholder="Ex: 95"
                      value={formData.circuQuadril}
                      onChange={(e) => setFormData(prev => ({ ...prev, circuQuadril: e.target.value }))}
                    />
                  </div>
                )}
                <Button onClick={performAnalysis} className="w-full">
                  Calcular Análise
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Clique em "Fazer Análise" para calcular sua composição corporal</p>
              {needsMeasurements() && (
                <p className="text-sm mt-2">Complete seu perfil primeiro com peso, altura, idade e sexo</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const bodyData = [
    {
      id: 1,
      label: "IMC",
      value: analysisData.imc.toFixed(2),
      unit: "",
      status: analysisData.imcStatus,
      icon: Scale,
      color: "text-chart-1"
    },
    {
      id: 2,
      label: "Gordura Corporal",
      value: analysisData.gorduraCorporal.toFixed(1),
      unit: "%",
      status: analysisData.gorduraStatus,
      icon: Activity,
      color: "text-chart-2"
    },
    {
      id: 3,
      label: "Massa Muscular",
      value: analysisData.massaMuscular.toFixed(1),
      unit: "kg",
      status: analysisData.massaStatus,
      icon: TrendingUp,
      color: "text-chart-3"
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Análise Corporal</h2>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => setAnalysisData(null)}
        >
          <Calculator className="h-4 w-4 mr-2" />
          Nova Análise
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {bodyData.map((data) => {
          const IconComponent = data.icon;
          
          return (
            <div key={data.id} className="bg-card rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-center">
                <IconComponent className={`h-5 w-5 ${data.color}`} />
              </div>
              <div className="text-center space-y-1">
                <div className="text-lg font-bold text-foreground">
                  {data.value}
                  <span className="text-sm text-muted-foreground">{data.unit}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {data.label}
                </div>
                <div className={`text-xs font-medium ${data.color}`}>
                  {data.status}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
