/**
 * Formata um número de telefone para o formato WhatsApp
 * @param codigoPais - Código do país (ex: "+55")
 * @param numeroTelefone - Número do telefone (ex: "69 99272-0603")
 * @returns Número formatado para WhatsApp (ex: "5569992720603@s.whatsapp.net")
 */
export function formatPhoneForWhatsApp(codigoPais: string, numeroTelefone: string): string {
  // Remove todos os caracteres não numéricos do código do país
  const paisLimpo = codigoPais.replace(/\D/g, '');
  
  // Remove todos os caracteres não numéricos do número
  const numeroLimpo = numeroTelefone.replace(/\D/g, '');
  
  // Monta o número final no formato WhatsApp
  return `${paisLimpo}${numeroLimpo}@s.whatsapp.net`;
}

/**
 * Valida se um número de telefone está no formato correto
 * @param numeroTelefone - Número do telefone (ex: "69 99272-0603")
 * @returns true se o formato estiver correto
 */
export function validatePhoneFormat(numeroTelefone: string): boolean {
  // Remove espaços e traços para validação
  const numeroLimpo = numeroTelefone.replace(/[\s-]/g, '');
  
  // Validar formato: DDD (2 dígitos) + número (8 ou 9 dígitos)
  const phoneRegex = /^\d{2}\d{8,9}$/;
  
  return phoneRegex.test(numeroLimpo);
}