import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ─────────────────────────────────────────────────────────────────
// Parser de texto extraído de PDF de DANFE / NF-e
// Usa heurísticas de expressões regulares sobre o texto bruto.
// ─────────────────────────────────────────────────────────────────

function extractField(text: string, patterns: RegExp[]): string {
  for (const p of patterns) {
    const m = text.match(p);
    if (m && m[1]) return m[1].trim();
  }
  return '';
}

interface ParsedItem {
  product_name: string;
  barcode: string;
  quantity: string;
  unit_cost: string;
  batch_number: string;
  expiry_date: string;
}

interface ParsedNFe {
  nfe_number: string;
  nfe_series: string;
  nfe_key: string;
  nfe_date: string;
  supplier_name: string;
  supplier_cnpj: string;
  freight: string;
  discount: string;
  total: string;
  items: ParsedItem[];
}

function parseNFeText(text: string): ParsedNFe {
  // Normaliza quebras de linha
  const t = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const nfe_number = extractField(t, [
    /N[ºo°]\s*(?:da?\s*)?NF[:-]?\s*(\d+)/i,
    /NÚMERO[:\s]+(\d+)/i,
    /NF[- ]?e?[:\s]+(\d{1,9})/i,
  ]);

  const nfe_series = extractField(t, [
    /S[ÉE]RIE[:\s]+(\d+)/i,
    /N[ºo°].*?[\/|](\d{1,3})\s/i,
  ]);

  // Chave de acesso: 44 dígitos numéricos
  const keyMatch = t.match(/(\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\s*\d{4})/);
  const nfe_key = keyMatch ? keyMatch[1].replace(/\s/g, '') : '';

  const nfe_date = extractField(t, [
    /DATA\s*(?:DE\s*)?EMISS[ÃA]O[:\s]+(\d{2}[\/.-]\d{2}[\/.-]\d{4})/i,
    /EMISS[ÃA]O[:\s]+(\d{2}[\/.-]\d{2}[\/.-]\d{4})/i,
  ]);

  // Formata data para ISO se dd/mm/yyyy
  let isoDate = '';
  if (nfe_date) {
    const parts = nfe_date.split(/[\/.-]/);
    if (parts.length === 3 && parts[0].length === 2) {
      isoDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    } else {
      isoDate = nfe_date;
    }
  }

  const supplier_name = extractField(t, [
    /EMITENTE[:\s\n]+([A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][^\n]{3,60})/i,
    /RAZ[ÃA]O\s*SOCIAL[:\s]+([^\n]{3,60})/i,
  ]);

  const supplier_cnpj = extractField(t, [
    /CNPJ[:\s\/]+(\d{2}[\.\s]?\d{3}[\.\s]?\d{3}[\/\s]?\d{4}[-\s]?\d{2})/i,
  ]);

  const freight = extractField(t, [
    /FRETE[:\s]+R?\$?\s*([\d.,]+)/i,
    /VALOR\s*DO\s*FRETE[:\s]+R?\$?\s*([\d.,]+)/i,
  ]).replace(',', '.');

  const discount = extractField(t, [
    /DESCONTO[:\s]+R?\$?\s*([\d.,]+)/i,
    /VALOR\s*DO\s*DESCONTO[:\s]+R?\$?\s*([\d.,]+)/i,
  ]).replace(',', '.');

  const total = extractField(t, [
    /VALOR\s*TOTAL\s*(?:DA\s*NOTA|NF)[:\s]+R?\$?\s*([\d.,]+)/i,
    /TOTAL\s*(?:GERAL)?[:\s]+R?\$?\s*([\d.,]+)/i,
    /VALOR\s*TOTAL[:\s]+R?\$?\s*([\d.,]+)/i,
  ]).replace(',', '.');

  // ── Extração de itens ──
  // Estratégia: procura padrões de tabela de produtos no DANFE
  const items: ParsedItem[] = [];

  // Padrão: linha com código EAN, descrição, quantidade e valor
  // Muitos DANFEs têm: CÓDIGO | DESCRIÇÃO | NCM | CFOP | UN | QUANT | V.UNIT | V.TOTAL
  const itemLineRe = /(\d{7,14})\s+([A-Za-zÀ-ÿ0-9][^\n]{4,60?})\s+[\d.]+\s+\w{2,3}\s+([\d.,]+)\s+([\d.,]+)/gm;
  let m;
  while ((m = itemLineRe.exec(t)) !== null) {
    const barcode = m[1];
    const product_name = m[2].trim().replace(/\s+/g, ' ');
    const quantity = m[3].replace(',', '.');
    const unit_cost = m[4].replace(',', '.');
    items.push({ product_name, barcode, quantity, unit_cost, batch_number: '', expiry_date: '' });
  }

  // Fallback: busca por padrão de código + produto mais simples
  if (items.length === 0) {
    const simpleRe = /\b(\d{7,14})\b\s+([A-Za-zÀ-ÿ][^\n]{5,50})\s+([\d]+[.,]\d{3})\s+([\d]+[.,]\d{2,4})/gm;
    while ((m = simpleRe.exec(t)) !== null) {
      items.push({
        product_name: m[2].trim(),
        barcode: m[1],
        quantity: m[3].replace(',', '.'),
        unit_cost: m[4].replace(',', '.'),
        batch_number: '',
        expiry_date: '',
      });
    }
  }

  return {
    nfe_number,
    nfe_series,
    nfe_key,
    nfe_date: isoDate,
    supplier_name,
    supplier_cnpj,
    freight: freight || '0',
    discount: discount || '0',
    total: total || '0',
    items,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return new Response(JSON.stringify({ error: "Arquivo PDF não enviado" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Lê os bytes do PDF
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Extrai texto do PDF usando método nativo de Deno (sem biblioteca externa)
    // Decodifica o stream de texto do PDF bruto com expressões regulares
    const decoder = new TextDecoder("latin1");
    const raw = decoder.decode(bytes);

    // Extrai strings entre parênteses dos streams BT/ET (texto visível do PDF)
    const textParts: string[] = [];

    // Método 1: strings BT...ET (blocos de texto PDF)
    const btEtRe = /BT[\s\S]*?ET/g;
    let block;
    while ((block = btEtRe.exec(raw)) !== null) {
      const strRe = /\(([^)]{1,200})\)\s*Tj/g;
      let sm;
      while ((sm = strRe.exec(block[0])) !== null) {
        const decoded = sm[1]
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\n')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')');
        textParts.push(decoded);
      }
    }

    // Método 2: TJ arrays (arrays de strings e offsets)
    const tjRe = /\[([^\]]{1,500})\]\s*TJ/g;
    while ((block = tjRe.exec(raw)) !== null) {
      const strRe = /\(([^)]{1,200})\)/g;
      let sm;
      while ((sm = strRe.exec(block[0])) !== null) {
        textParts.push(sm[1].replace(/\\n/g, '\n').replace(/\\r/g, '\n'));
      }
    }

    const fullText = textParts.join(' ');

    if (fullText.trim().length < 20) {
      return new Response(
        JSON.stringify({
          error: "Não foi possível extrair texto do PDF. Tente o arquivo XML da NF-e para melhores resultados.",
          raw_length: raw.length,
        }),
        { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const parsed = parseNFeText(fullText);

    return new Response(JSON.stringify({ success: true, data: parsed, text_length: fullText.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
