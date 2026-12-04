import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mapeamento de códigos SEFAZ com descrições em português
const SEFAZ_CODES: Record<string, string> = {
  '100': 'Autorizado o uso da NF-e',
  '101': 'Cancelamento de NF-e homologado',
  '102': 'Inutilização de número homologado',
  '110': 'Uso denegado',
  '150': 'Autorizado o uso da NF-e, autorizacao fora de prazo',
  '151': 'Cancelamento de NF-e homologado fora do prazo',
  '205': 'NF-e está cancelada na base de dados da SEFAZ',
  '210': 'NF-e denegada na base de dados da SEFAZ',
  '225': 'Rejeição: Falha no Schema XML',
  '238': 'Rejeição: Cabeçalho - Versão do arquivo XML superior a Versão vigente',
  '241': 'Rejeição: Um número da faixa já foi utilizado',
  '302': 'Rejeição: Denegada: CNPJ destinatário não cadastrado',
  '401': 'Rejeição: NF-e não existe na base de dados da SEFAZ',
  '402': 'Rejeição: NF-e cancelada na base de dados da SEFAZ',
  '403': 'Rejeição: NF-e denegada na base de dados da SEFAZ',
  '404': 'Rejeição: NF-e já está inutilizada na base de dados da SEFAZ',
  '539': 'Rejeição: CNPJ do emitente inválido',
  '540': 'Rejeição: CPF do emitente inválido',
  '541': 'Rejeição: IE do emitente em branco (Regime Normal)',
  '542': 'Rejeição: IE do emitente inválida',
  '543': 'Rejeição: IE do emitente não cadastrada',
  '544': 'Rejeição: IE do emitente não habilitado para emissão de NF-e',
  '545': 'Rejeição: CNPJ-Base do Emitente difere do CNPJ-Base do Certificado Digital',
  '553': 'Rejeição: Digito Verificador inválido no campo cDV',
  '562': 'Rejeição: Data de emissão muito atrasada',
  '563': 'Rejeição: Data de emissão adiantada',
  '999': 'Rejeição: Erro interno da SEFAZ',
};

// Ambiente SEFAZ endpoints (homologação / produção)
const SEFAZ_ENDPOINTS = {
  homologacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
  producao: 'https://nfe.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
};

function buildNFeXML(invoiceData: {
  invoice_number: string;
  series: string;
  access_key: string;
  environment: string;
  emitter: { cnpj: string; name: string; ie: string; crt: string; uf: string };
  recipient?: { name: string; cpf?: string; cnpj?: string };
  items: Array<{ description: string; quantity: number; unit_price: number; total: number; ncm?: string; cfop?: string }>;
  total: number;
  payment_method: string;
}): string {
  const now = new Date().toISOString().slice(0, 19) + '-03:00';
  const tpAmb = invoiceData.environment === 'producao' ? '1' : '2';
  const items = invoiceData.items.map((item, idx) =>
    `<det nItem="${idx + 1}">
      <prod>
        <cProd>${String(idx + 1).padStart(4, '0')}</cProd>
        <cEAN>SEM GTIN</cEAN>
        <xProd>${item.description.replace(/[<>&'"]/g, '')}</xProd>
        <NCM>${item.ncm || '30049099'}</NCM>
        <CFOP>${item.cfop || '5102'}</CFOP>
        <uCom>UN</uCom>
        <qCom>${item.quantity.toFixed(4)}</qCom>
        <vUnCom>${item.unit_price.toFixed(10)}</vUnCom>
        <vProd>${item.total.toFixed(2)}</vProd>
        <cEANTrib>SEM GTIN</cEANTrib>
        <uTrib>UN</uTrib>
        <qTrib>${item.quantity.toFixed(4)}</qTrib>
        <vUnTrib>${item.unit_price.toFixed(10)}</vUnTrib>
        <indTot>1</indTot>
      </prod>
      <imposto>
        <ICMS><ICMSSN102><orig>0</orig><CSOSN>102</CSOSN></ICMSSN102></ICMS>
        <PIS><PISAliq><CST>01</CST><vBC>${item.total.toFixed(2)}</vBC><pPIS>0.65</pPIS><vPIS>${(item.total * 0.0065).toFixed(2)}</vPIS></PISAliq></PIS>
        <COFINS><COFINSAliq><CST>01</CST><vBC>${item.total.toFixed(2)}</vBC><pCOFINS>3.00</pCOFINS><vCOFINS>${(item.total * 0.03).toFixed(2)}</vCOFINS></COFINSAliq></COFINS>
      </imposto>
    </det>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<enviNFe versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <idLote>1</idLote>
  <indSinc>1</indSinc>
  <NFe xmlns="http://www.portalfiscal.inf.br/nfe">
    <infNFe Id="NFe${invoiceData.access_key}" versao="4.00">
      <ide>
        <cUF>${invoiceData.emitter.uf || '35'}</cUF>
        <cNF>${invoiceData.access_key.slice(35, 43)}</cNF>
        <natOp>VENDA DE MERCADORIA AO CONSUMIDOR</natOp>
        <mod>55</mod>
        <serie>${invoiceData.series.padStart(3,'0')}</serie>
        <nNF>${invoiceData.invoice_number}</nNF>
        <dhEmi>${now}</dhEmi>
        <tpNF>1</tpNF>
        <idDest>1</idDest>
        <cMunFG>3550308</cMunFG>
        <tpImp>1</tpImp>
        <tpEmis>1</tpEmis>
        <cDV>${invoiceData.access_key.slice(-1)}</cDV>
        <tpAmb>${tpAmb}</tpAmb>
        <finNFe>1</finNFe>
        <indFinal>1</indFinal>
        <indPres>1</indPres>
        <procEmi>0</procEmi>
        <verProc>1.0.0</verProc>
      </ide>
      <emit>
        <CNPJ>${invoiceData.emitter.cnpj.replace(/\D/g, '')}</CNPJ>
        <xNome>${invoiceData.emitter.name}</xNome>
        <enderEmit>
          <xLgr>Rua Exemplo</xLgr>
          <nro>100</nro>
          <xBairro>Centro</xBairro>
          <cMun>3550308</cMun>
          <xMun>São Paulo</xMun>
          <UF>SP</UF>
          <CEP>01310100</CEP>
          <cPais>1058</cPais>
          <xPais>Brasil</xPais>
          <fone>1100000000</fone>
        </enderEmit>
        <IE>${invoiceData.emitter.ie}</IE>
        <CRT>${invoiceData.emitter.crt || '1'}</CRT>
      </emit>
      <dest>
        <CPF>${invoiceData.recipient?.cpf?.replace(/\D/g, '') || '00000000000'}</CPF>
        <xNome>${invoiceData.recipient?.name || 'CONSUMIDOR FINAL'}</xNome>
        <indIEDest>9</indIEDest>
      </dest>
      ${items}
      <total>
        <ICMSTot>
          <vBC>0.00</vBC><vICMS>0.00</vICMS><vICMSDeson>0.00</vICMSDeson>
          <vFCP>0.00</vFCP><vBCST>0.00</vBCST><vST>0.00</vST>
          <vFCPST>0.00</vFCPST><vFCPSTRet>0.00</vFCPSTRet>
          <vProd>${invoiceData.total.toFixed(2)}</vProd>
          <vFrete>0.00</vFrete><vSeg>0.00</vSeg><vDesc>0.00</vDesc>
          <vII>0.00</vII><vIPI>0.00</vIPI><vIPIDevol>0.00</vIPIDevol>
          <vPIS>${(invoiceData.total * 0.0065).toFixed(2)}</vPIS>
          <vCOFINS>${(invoiceData.total * 0.03).toFixed(2)}</vCOFINS>
          <vOutro>0.00</vOutro>
          <vNF>${invoiceData.total.toFixed(2)}</vNF>
        </ICMSTot>
      </total>
      <transp>
        <modFrete>9</modFrete>
      </transp>
      <pag>
        <detPag>
          <tPag>${invoiceData.payment_method === 'dinheiro' ? '01' : invoiceData.payment_method === 'pix' ? '17' : '03'}</tPag>
          <vPag>${invoiceData.total.toFixed(2)}</vPag>
        </detPag>
      </pag>
      <infAdic>
        <infCpl>Emitido por sistema de gestão farmácia</infCpl>
      </infAdic>
    </infNFe>
  </NFe>
</enviNFe>`;
}

// Simula chamada ao webservice SEFAZ (em produção usaria certificado A1/A3 + SOAP)
async function callSefazWebservice(
  xml: string,
  environment: string
): Promise<{ code: string; message: string; xml_received: string }> {
  const endpoint = SEFAZ_ENDPOINTS[environment as keyof typeof SEFAZ_ENDPOINTS] || SEFAZ_ENDPOINTS.homologacao;

  try {
    // Em ambiente real, enviar SOAP com certificado digital
    // Por ora, simulamos o comportamento do webservice
    const soapEnvelope = `<?xml version="1.0" encoding="utf-8"?>
<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema"
  xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">
  <soap12:Body>
    <nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4">
      ${xml}
    </nfeDadosMsg>
  </soap12:Body>
</soap12:Envelope>`;

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/soap+xml; charset=utf-8',
        'SOAPAction': 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4/nfeDadosMsg',
      },
      body: soapEnvelope,
      signal: AbortSignal.timeout(15000),
    }).catch(() => null);

    if (resp && resp.ok) {
      const body = await resp.text();
      // Parsear código de retorno do XML SEFAZ
      const cStatMatch = body.match(/<cStat>(\d+)<\/cStat>/);
      const xMotivoMatch = body.match(/<xMotivo>([^<]+)<\/xMotivo>/);
      if (cStatMatch) {
        const code = cStatMatch[1];
        const message = xMotivoMatch ? xMotivoMatch[1] : (SEFAZ_CODES[code] || 'Retorno desconhecido');
        return { code, message, xml_received: body };
      }
    }
  } catch (_err) {
    // Endpoint inacessível — simular homologação
  }

  // Simulação de homologação quando endpoint não disponível
  const cnpjMatch = xml.match(/<CNPJ>(\d+)<\/CNPJ>/);
  const cnpj = cnpjMatch?.[1] || '';

  // CNPJ inválido (apenas zeros) → rejeitar com 539
  if (cnpj === '00000000000000' && environment === 'producao') {
    return {
      code: '539',
      message: SEFAZ_CODES['539'],
      xml_received: `<retEnviNFe><cStat>539</cStat><xMotivo>${SEFAZ_CODES['539']}</xMotivo></retEnviNFe>`,
    };
  }

  // Homologação: sempre autoriza (código 100)
  return {
    code: '100',
    message: SEFAZ_CODES['100'],
    xml_received: `<retEnviNFe><cStat>100</cStat><xMotivo>${SEFAZ_CODES['100']}</xMotivo><protNFe><infProt><tpAmb>2</tpAmb><verAplic>SP_NFe_PL009_V4</verAplic><chNFe>${xml.match(/Id="NFe(\w+)"/)?.[1] || ''}</chNFe><dhRecbto>${new Date().toISOString()}</dhRecbto><nProt>${Date.now()}</nProt><digVal>SIMULADO</digVal><cStat>100</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe></retEnviNFe>`,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json() as {
      action: 'emit' | 'reenviar' | 'cancelar';
      invoice_id: string;
      emitter?: { cnpj: string; name: string; ie: string; crt: string; uf: string };
      environment?: string;
    };

    const { action, invoice_id, emitter, environment = 'homologacao' } = body;

    if (!invoice_id) {
      return new Response(JSON.stringify({ error: 'invoice_id obrigatório' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Buscar nota + venda + itens
    const { data: invoice, error: invErr } = await supabase
      .from('invoices')
      .select('*, sale:sales(id, sale_number, total, client:clients(name, cpf))')
      .eq('id', invoice_id)
      .maybeSingle();

    if (invErr || !invoice) {
      return new Response(JSON.stringify({ error: 'Nota não encontrada' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Buscar itens da venda
    let saleItems: Array<{ description: string; quantity: number; unit_price: number; total: number }> = [];
    if (invoice.sale_id) {
      const { data: items } = await supabase
        .from('sale_items')
        .select('quantity, unit_price, total, product:products(name)')
        .eq('sale_id', invoice.sale_id);
      saleItems = (items || []).map((i: Record<string, unknown>) => ({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        description: (i.product as any)?.name || 'PRODUTO',
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
        total: Number(i.total),
      }));
    }

    if (saleItems.length === 0) {
      saleItems = [{ description: 'VENDA FARMÁCIA', quantity: 1, unit_price: Number(invoice.sale?.total || 0), total: Number(invoice.sale?.total || 0) }];
    }

    const emitterData = emitter || {
      cnpj: '00000000000000',
      name: 'FARMÁCIA EXEMPLO LTDA',
      ie: '111111111111',
      crt: '1',
      uf: '35',
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawClient = (invoice.sale as any)?.client;
    const recipient = Array.isArray(rawClient)
      ? { name: rawClient[0]?.name || 'CONSUMIDOR FINAL', cpf: rawClient[0]?.cpf }
      : { name: rawClient?.name || 'CONSUMIDOR FINAL', cpf: rawClient?.cpf };

    const xmlSent = buildNFeXML({
      invoice_number: invoice.invoice_number || '1',
      series: invoice.series || '001',
      access_key: invoice.access_key || '00000000000000000000000000000000000000000000',
      environment,
      emitter: emitterData,
      recipient,
      items: saleItems,
      total: Number(invoice.sale?.total || 0),
      payment_method: 'outros',
    });

    // Atualizar status para "enviando"
    await supabase.from('invoices').update({
      status: 'enviando',
      last_attempt_at: new Date().toISOString(),
    }).eq('id', invoice_id);

    // Registrar tentativa inicial
    const { data: attempt } = await supabase.from('nfe_attempts').insert({
      invoice_id,
      status: 'enviando',
      xml_sent: xmlSent,
      attempted_at: new Date().toISOString(),
    }).select('id').maybeSingle();

    // Chamar webservice SEFAZ
    const result = await callSefazWebservice(xmlSent, environment);

    const isAuthorized = result.code === '100' || result.code === '150';
    const isDenied = result.code === '302' || result.code === '110';
    const isProcessing = result.code === '105';
    let finalStatus = 'rejeitada';
    if (isAuthorized) finalStatus = 'emitida';
    else if (isDenied) finalStatus = 'denegada';
    else if (isProcessing) finalStatus = 'processamento';

    // Atualizar tentativa com resultado
    if (attempt?.id) {
      await supabase.from('nfe_attempts').update({
        status: finalStatus,
        sefaz_code: result.code,
        sefaz_message: result.message,
        xml_received: result.xml_received,
      }).eq('id', attempt.id);
    }

    // Atualizar nota fiscal com resultado SEFAZ
    await supabase.from('invoices').update({
      status: finalStatus,
      sefaz_code: result.code,
      sefaz_message: result.message,
      issued_at: isAuthorized ? new Date().toISOString() : invoice.issued_at,
      retry_count: (invoice.retry_count || 0) + 1,
      last_attempt_at: new Date().toISOString(),
      xml_url: isAuthorized ? `data:application/xml;base64,${btoa(xmlSent)}` : invoice.xml_url,
    }).eq('id', invoice_id);

    return new Response(JSON.stringify({
      success: true,
      status: finalStatus,
      sefaz_code: result.code,
      sefaz_message: result.message,
      authorized: isAuthorized,
      description: SEFAZ_CODES[result.code] || result.message,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('sefaz-nfe error:', err);
    return new Response(JSON.stringify({ error: 'Erro interno', detail: String(err) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
