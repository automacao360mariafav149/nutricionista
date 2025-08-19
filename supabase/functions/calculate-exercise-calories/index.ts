
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Preços do gpt-4o-mini (por 1K tokens)
const GPT_4O_MINI_PRICES = {
  prompt: 0.00015, // $0.00015 per 1K prompt tokens
  completion: 0.0006, // $0.0006 per 1K completion tokens
};

async function saveTokenUsage(supabase: any, tokenData: any) {
  try {
    const { error } = await supabase
      .from('tokens')
      .insert([tokenData]);
    
    if (error) {
      console.error('Error saving token usage:', error);
    } else {
      console.log('Token usage saved successfully');
    }
  } catch (error) {
    console.error('Failed to save token usage:', error);
  }
}

function calculateCost(promptTokens: number, completionTokens: number): number {
  const promptCost = (promptTokens / 1000) * GPT_4O_MINI_PRICES.prompt;
  const completionCost = (completionTokens / 1000) * GPT_4O_MINI_PRICES.completion;
  return promptCost + completionCost;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { exercicio, duracaoMinutos, intensidade, userId } = await req.json();
    
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Initialize Supabase client
    const supabaseUrl = "https://ryosaylknsqlpawkexix.supabase.co";
    const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ5b3NheWxrbnNxbHBhd2tleGl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU1OTc4OTEsImV4cCI6MjA3MTE3Mzg5MX0.92jZ5qicOkN3TgFxKg3EIUtlfmz9hMKDojtfTU_Zop0";
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user data
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('peso, altura, idade, sexo')
      .eq('id', userId)
      .maybeSingle();

    if (userError) {
      console.error('Error fetching user data:', userError);
      throw new Error('Erro ao buscar dados do usuário');
    }

    // Usar valores padrão se o usuário não tiver dados completos
    const userInfo = {
      peso: userData?.peso || 70, // peso médio em kg
      altura: userData?.altura || 170, // altura média em cm
      idade: userData?.idade || 30, // idade média
      sexo: userData?.sexo || 'masculino' // sexo padrão
    };

    console.log('User data found:', userData);
    console.log('Using user info for calculation:', userInfo);

    // Prepare prompt for AI
    const prompt = `
Como especialista em fisiologia do exercício, calcule as calorias gastas baseado nos seguintes dados:

DADOS DO USUÁRIO:
- Peso: ${userInfo.peso} kg
- Altura: ${userInfo.altura} cm
- Idade: ${userInfo.idade} anos
- Sexo: ${userInfo.sexo}

DADOS DO EXERCÍCIO:
- Tipo de exercício: ${exercicio}
- Duração: ${duracaoMinutos} minutos
- Intensidade: ${intensidade || 'moderada'}

INSTRUÇÕES:
1. Use conhecimento científico sobre METs (Metabolic Equivalent of Task)
2. Considere o peso corporal, intensidade do exercício e duração
3. Se dados do usuário estiverem incompletos, use valores médios apropriados
4. Forneça apenas o número de calorias como resposta (sem texto adicional)
5. Arredonde para o número inteiro mais próximo

Responda APENAS com o número de calorias gastas:`;

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'Você é um especialista em fisiologia do exercício que calcula calorias gastas com precisão científica.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 50,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const caloriesText = data.choices[0].message.content.trim();
    
    // Extract number from response
    const calories = parseInt(caloriesText.replace(/\D/g, ''));
    
    if (isNaN(calories) || calories <= 0) {
      throw new Error('Não foi possível calcular as calorias');
    }

    console.log(`Calculated calories for ${exercicio} (${duracaoMinutos}min): ${calories}`);

    // Capturar dados de token usage da resposta
    const usage = data.usage;
    if (usage) {
      const promptTokens = usage.prompt_tokens || 0;
      const completionTokens = usage.completion_tokens || 0;
      const totalTokens = usage.total_tokens || 0;
      const cost = calculateCost(promptTokens, completionTokens);

      // Salvar dados na tabela tokens
      const tokenData = {
        workflow: 'calculo-calorias-exercicio',
        input: prompt,
        output: caloriesText,
        prompttokens: promptTokens.toString(),
        completiontokens: completionTokens.toString(),
        costusd: cost,
        timestamp: new Date().toISOString(),
      };

      console.log('Token usage:', {
        promptTokens,
        completionTokens,
        totalTokens,
        cost: `$${cost.toFixed(6)}`
      });

      // Salvar na tabela tokens (não deve impactar o funcionamento principal)
      await saveTokenUsage(supabase, tokenData);
    }

    return new Response(JSON.stringify({ 
      calorias: calories,
      exercicio,
      duracaoMinutos,
      intensidade: intensidade || 'moderada'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in calculate-exercise-calories:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Erro interno do servidor'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
