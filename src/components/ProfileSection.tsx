import { useState, useEffect } from "react";
import { Camera, Edit3, Save, X, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  age: string;
  height: string;
  weight: string;
  gender: string;
  photo: string;
}

const initialProfile: UserProfile = {
  name: "",
  email: "",
  phone: "",
  age: "",
  height: "",
  weight: "",
  gender: "",
  photo: ""
};

// Função para calcular IMC
const calculateBMI = (weight: number, height: number): number => {
  const heightInMeters = height / 100;
  return weight / (heightInMeters * heightInMeters);
};

// Função para obter classificação do IMC (menos rigorosa)
const getBMIClassification = (bmi: number): string => {
  if (bmi < 18.5) return "Baixo peso";
  if (bmi < 26.0) return "Peso normal"; // Aumentado de 25 para 26
  if (bmi < 30) return "Sobrepeso";
  if (bmi < 35) return "Obesidade grau I";
  if (bmi < 40) return "Obesidade grau II";
  return "Obesidade grau III";
};

// Função para calcular TMB usando fórmula de Mifflin-St Jeor (mais precisa)
const calculateBMR = (weight: number, height: number, age: number, gender: string): number => {
  let bmr: number;
  
  if (gender === 'masculino') {
    // Homens: TMB = 10 × peso(kg) + 6.25 × altura(cm) - 5 × idade(anos) + 5
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else if (gender === 'feminino') {
    // Mulheres: TMB = 10 × peso(kg) + 6.25 × altura(cm) - 5 × idade(anos) - 161
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  } else {
    // Se sexo não definido, usar média entre masculino e feminino
    const bmrMale = 10 * weight + 6.25 * height - 5 * age + 5;
    const bmrFemale = 10 * weight + 6.25 * height - 5 * age - 161;
    bmr = (bmrMale + bmrFemale) / 2;
  }
  
  return bmr; // Removido o Math.round()
};

export function ProfileSection() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<UserProfile>(initialProfile);
  const [loading, setLoading] = useState(true);

  // Carregar dados do usuário do Supabase
  useEffect(() => {
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Erro ao carregar perfil:', error);
        toast.error('Erro ao carregar dados do perfil');
        return;
      }

      if (data) {
        const userProfile: UserProfile = {
          name: data.nome || "",
          email: data.email || user.email || "",
          phone: data.telefone || "",
          age: data.idade?.toString() || "",
          height: data.altura?.toString() || "",
          weight: data.peso?.toString() || "",
          gender: data.sexo || "",
          photo: data.foto_perfil || ""
        };
        setProfile(userProfile);
        setEditedProfile(userProfile);
      } else {
        // Criar perfil inicial se não existir
        const newProfile: UserProfile = {
          name: "",
          email: user.email || "",
          phone: "",
          age: "",
          height: "",
          weight: "",
          gender: "",
          photo: ""
        };
        setProfile(newProfile);
        setEditedProfile(newProfile);
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
      toast.error('Erro ao carregar dados do perfil');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      const userData = {
        id: user.id,
        nome: editedProfile.name,
        email: editedProfile.email,
        idade: editedProfile.age ? parseInt(editedProfile.age) : null,
        altura: editedProfile.height ? parseFloat(editedProfile.height) : null,
        peso: editedProfile.weight ? parseFloat(editedProfile.weight) : null,
        sexo: editedProfile.gender,
        foto_perfil: editedProfile.photo
      };

      const { error } = await supabase
        .from('usuarios')
        .upsert(userData);

      if (error) {
        console.error('Erro ao salvar perfil:', error);
        toast.error('Erro ao salvar dados do perfil');
        return;
      }

      setProfile(editedProfile);
      setIsEditing(false);
      toast.success('Perfil salvo com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      toast.error('Erro ao salvar dados do perfil');
    }
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      // Criar um nome único para o arquivo
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      // Deletar foto anterior se existir
      if (profile.photo) {
        await supabase.storage
          .from('avatars')
          .remove([`${user.id}/avatar.jpg`, `${user.id}/avatar.png`, `${user.id}/avatar.jpeg`, `${user.id}/avatar.webp`]);
      }

      // Upload da nova foto
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          upsert: true
        });

      if (uploadError) {
        console.error('Erro ao fazer upload da foto:', uploadError);
        toast.error('Erro ao fazer upload da foto');
        return;
      }

      // Obter URL pública da foto
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      // Atualizar estado local
      const updatedProfile = { ...profile, photo: publicUrl };
      setProfile(updatedProfile);
      setEditedProfile(updatedProfile);

      // Salvar URL no banco de dados
      const { error: updateError } = await supabase
        .from('usuarios')
        .update({ foto_perfil: publicUrl })
        .eq('id', user.id);

      if (updateError) {
        console.error('Erro ao salvar URL da foto:', updateError);
        toast.error('Erro ao salvar foto no perfil');
        return;
      }

      toast.success('Foto do perfil atualizada com sucesso!');
    } catch (error) {
      console.error('Erro ao processar foto:', error);
      toast.error('Erro ao processar foto');
    }
  };

  const handleCancel = () => {
    setEditedProfile(profile);
    setIsEditing(false);
  };

  const currentProfile = isEditing ? editedProfile : profile;

  // Calcular IMC e TMB
  const hasRequiredData = profile.weight && profile.height;
  const hasAllBMRData = profile.weight && profile.height && profile.age && profile.gender;
  
  const bmi = hasRequiredData 
    ? calculateBMI(parseFloat(profile.weight), parseFloat(profile.height))
    : null;
  
  const bmr = hasAllBMRData 
    ? calculateBMR(
        parseFloat(profile.weight), 
        parseFloat(profile.height), 
        parseInt(profile.age), 
        profile.gender
      )
    : null;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-8">
          <div className="text-muted-foreground">Carregando perfil...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Edit Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Meu Perfil</h2>
        
        {!isEditing ? (
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => setIsEditing(true)}
            className="h-8"
          >
            <Edit3 className="h-4 w-4 mr-1" />
            Editar
          </Button>
        ) : (
          <div className="flex space-x-2">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleCancel}
              className="h-8"
            >
              <X className="h-4 w-4 mr-1" />
              Cancelar
            </Button>
            <Button 
              size="sm" 
              onClick={handleSave}
              className="h-8"
            >
              <Save className="h-4 w-4 mr-1" />
              Salvar
            </Button>
          </div>
        )}
      </div>

      {/* Profile Photo Section */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="relative">
            <Avatar className="h-24 w-24">
              <AvatarImage src={currentProfile.photo} alt="Foto do perfil" />
              <AvatarFallback className="text-lg">
                {currentProfile.name ? currentProfile.name.split(' ').map(n => n[0]).join('') : user?.email?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            
            <label className="absolute -bottom-1 -right-1 bg-primary rounded-full p-2 cursor-pointer hover:bg-primary/90 transition-colors">
              <Camera className="h-4 w-4 text-primary-foreground" />
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          </div>
          
          <div className="text-center">
            <h3 className="text-lg font-semibold text-foreground">{currentProfile.name || 'Nome não informado'}</h3>
            <p className="text-sm text-muted-foreground">{currentProfile.email}</p>
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-foreground">Informações Pessoais</h3>
        
        <div className="grid grid-cols-1 gap-4">
          {/* Nome */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            {isEditing ? (
              <Input
                id="name"
                value={editedProfile.name}
                onChange={(e) => setEditedProfile(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Seu nome completo"
              />
            ) : (
              <div className="h-9 px-3 py-2 border border-border rounded-md bg-background text-foreground">
                {profile.name}
              </div>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            {isEditing ? (
              <Input
                id="email"
                type="email"
                value={editedProfile.email}
                onChange={(e) => setEditedProfile(prev => ({ ...prev, email: e.target.value }))}
                placeholder="seu@email.com"
              />
            ) : (
              <div className="h-9 px-3 py-2 border border-border rounded-md bg-background text-foreground">
                {profile.email}
              </div>
            )}
          </div>

          {/* Telefone */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="phone">Telefone</Label>
              {isEditing && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  <span>Não editável</span>
                </div>
              )}
            </div>
            <div className={`h-9 px-3 py-2 border border-border rounded-md text-foreground ${
              isEditing ? 'bg-muted/50' : 'bg-background'
            }`}>
              {profile.phone || 'Não informado'}
            </div>
          </div>

          {/* Idade */}
          <div className="space-y-2">
            <Label htmlFor="age">Idade</Label>
            {isEditing ? (
              <Input
                id="age"
                type="number"
                value={editedProfile.age}
                onChange={(e) => setEditedProfile(prev => ({ ...prev, age: e.target.value }))}
                placeholder="28"
              />
            ) : (
              <div className="h-9 px-3 py-2 border border-border rounded-md bg-background text-foreground">
                {profile.age} anos
              </div>
            )}
          </div>

          {/* Altura e Peso - Grid 2 colunas */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="height">Altura (cm)</Label>
              {isEditing ? (
                <Input
                  id="height"
                  type="number"
                  value={editedProfile.height}
                  onChange={(e) => setEditedProfile(prev => ({ ...prev, height: e.target.value }))}
                  placeholder="165"
                />
              ) : (
                <div className="h-9 px-3 py-2 border border-border rounded-md bg-background text-foreground">
                  {profile.height} cm
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="weight">Peso (kg)</Label>
              {isEditing ? (
                <Input
                  id="weight"
                  type="number"
                  value={editedProfile.weight}
                  onChange={(e) => setEditedProfile(prev => ({ ...prev, weight: e.target.value }))}
                  placeholder="68"
                />
              ) : (
                <div className="h-9 px-3 py-2 border border-border rounded-md bg-background text-foreground">
                  {profile.weight} kg
                </div>
              )}
            </div>
          </div>

          {/* Sexo */}
          <div className="space-y-2">
            <Label htmlFor="gender">Sexo</Label>
            {isEditing ? (
              <Select 
                value={editedProfile.gender} 
                onValueChange={(value) => setEditedProfile(prev => ({ ...prev, gender: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="masculino">Masculino</SelectItem>
                  <SelectItem value="feminino">Feminino</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                  <SelectItem value="prefiro-nao-informar">Prefiro não informar</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <div className="h-9 px-3 py-2 border border-border rounded-md bg-background text-foreground capitalize">
                {profile.gender}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Card */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-foreground">Estatísticas</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center space-y-1">
            <div className="text-2xl font-bold text-chart-1">
              {bmi ? bmi.toFixed(2) : '--'}
            </div>
            <div className="text-sm text-muted-foreground">IMC</div>
            {bmi && (
              <div className="text-xs text-muted-foreground">
                {getBMIClassification(bmi)}
              </div>
            )}
          </div>
          
          <div className="text-center space-y-1">
            <div className="text-2xl font-bold text-chart-2">
              {bmr ? bmr.toFixed(1) : '--'}
            </div>
            <div className="text-sm text-muted-foreground">TMB (kcal)</div>
            {!hasAllBMRData && (
              <div className="text-xs text-muted-foreground">
                Dados incompletos
              </div>
            )}
          </div>
        </div>
        
        {hasAllBMRData && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground text-center">
              TMB calculada usando fórmula de Mifflin-St Jeor. Representa as calorias que seu corpo queima em repouso.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
