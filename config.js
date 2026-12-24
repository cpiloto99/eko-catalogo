// Pega aquí los datos de Supabase (Project Settings > API).
// Usa SOLO la clave pública (publishable o anon), nunca la service_role.
const SUPABASE_URL = 'https://fuzxdetvviugqbmqqwqw.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kN5hHR4h1XHlBfvmLoanRA_WOwUxjzk';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Muestra el logo elegido en el panel
db.from('ajustes').select('logo').single().then(({ data }) => {
  if (data && data.logo) document.querySelectorAll('.logo-img').forEach(i => i.src = data.logo);
});

// Número de WhatsApp de EKO, con código de país y solo cifras. Ejemplo: 5351234567
const WHATSAPP = '';
