import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RefreshCw, Printer, X } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/* ── tipos ── */
interface DanfeSaleItem {
  id: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
  product?: { name: string; barcode?: string } | null;
}

interface DanfeData {
  /* NF-e */
  invoice_number: string;
  series: string;
  access_key: string;
  issued_at?: string;
  created_at: string;
  sefaz_code?: string;
  environment?: string;
  /* venda */
  sale_number: string;
  payment_method: string;
  subtotal: number;
  discount: number;
  total: number;
  /* cliente */
  client_name?: string;
  client_cpf?: string;
  /* emitente (via props) */
  emitter_name: string;
  emitter_cnpj: string;
  emitter_ie: string;
  emitter_uf: string;
  /* itens */
  items: DanfeSaleItem[];
}

interface Props {
  invoiceId: string;
  emitterName: string;
  emitterCnpj: string;
  emitterIe: string;
  emitterUf: string;
  open: boolean;
  onClose: () => void;
}

const PAY_LABEL: Record<string, string> = {
  dinheiro: 'Dinheiro',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  pix: 'PIX',
  crediario: 'Crediário',
  convenio: 'Convênio',
  cashback: 'Cashback',
  pontos: 'Pontos de Fidelidade',
};

/* formata chave de acesso em grupos de 4 */
function formatKey(key: string) {
  return key.replace(/(.{4})/g, '$1 ').trim();
}

/* barcode visual simplificado (alternating bars) */
function SimpleBarcode({ value }: { value: string }) {
  const bits = value.split('').map((c) => parseInt(c, 10) % 2);
  return (
    <div className="flex h-10 items-end gap-0" aria-label={`Código: ${value}`}>
      {bits.map((b, i) => (
        <div
          key={i}
          style={{ width: b === 0 ? '1px' : '2px', height: b === 0 ? '80%' : '100%' }}
          className="bg-foreground"
        />
      ))}
    </div>
  );
}

export default function DanfeViewer({ invoiceId, emitterName, emitterCnpj, emitterIe, emitterUf, open, onClose }: Props) {
  const [data, setData] = useState<DanfeData | null>(null);
  const [loading, setLoading] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && invoiceId) loadDanfe();
  }, [open, invoiceId]);

  const loadDanfe = async () => {
    setLoading(true);
    try {
      /* carrega nota + venda + cliente */
      const { data: inv } = await supabase
        .from('invoices')
        .select('*, sale:sales(sale_number, payment_method, subtotal, discount, total, client:clients(name, cpf))')
        .eq('id', invoiceId)
        .maybeSingle();

      if (!inv) return;

      /* carrega itens da venda */
      const { data: saleItems } = await supabase
        .from('sale_items')
        .select('*, product:products(name, barcode)')
        .eq('sale_id', inv.sale_id)
        .order('created_at');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sale = (inv as any).sale;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = Array.isArray(sale?.client) ? sale.client[0] : (sale?.client ?? null);

      setData({
        invoice_number: inv.invoice_number || '000000',
        series: inv.series || '001',
        access_key: inv.access_key || ''.padEnd(44, '0'),
        issued_at: inv.issued_at,
        created_at: inv.created_at,
        sefaz_code: inv.sefaz_code,
        environment: inv.environment,
        sale_number: sale?.sale_number || '—',
        payment_method: sale?.payment_method || '',
        subtotal: Number(sale?.subtotal || 0),
        discount: Number(sale?.discount || 0),
        total: Number(sale?.total || 0),
        client_name: client?.name,
        client_cpf: client?.cpf,
        emitter_name: emitterName,
        emitter_cnpj: emitterCnpj,
        emitter_ie: emitterIe,
        emitter_uf: emitterUf,
        items: (saleItems || []) as DanfeSaleItem[],
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>DANFE – NF-e ${data?.invoice_number}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: Arial, sans-serif; font-size: 9pt; }
          body { background: white; color: #000; padding: 12px; }
          .danfe { width: 100%; max-width: 780px; margin: 0 auto; border: 1px solid #000; }
          .danfe-header { display: flex; border-bottom: 1px solid #000; }
          .danfe-logo { flex: 1; padding: 8px; border-right: 1px solid #000; display: flex; flex-direction: column; justify-content: center; }
          .danfe-logo h2 { font-size: 11pt; font-weight: bold; margin-bottom: 4px; }
          .danfe-logo p { font-size: 8pt; color: #333; }
          .danfe-title { width: 140px; padding: 8px; border-right: 1px solid #000; text-align: center; }
          .danfe-title strong { font-size: 10pt; display: block; margin: 4px 0; }
          .danfe-title small { font-size: 7.5pt; display: block; }
          .danfe-nro { width: 160px; padding: 8px; text-align: center; }
          .danfe-nro span { display: block; font-size: 8pt; color: #555; }
          .danfe-nro strong { font-size: 12pt; display: block; }
          .section { border-bottom: 1px solid #000; }
          .section-title { background: #eee; padding: 2px 6px; font-weight: bold; font-size: 7.5pt; border-bottom: 1px solid #ccc; }
          .row { display: flex; }
          .field { flex: 1; padding: 4px 6px; border-right: 1px solid #ccc; }
          .field:last-child { border-right: none; }
          .field label { font-size: 7pt; color: #555; display: block; }
          .field span { font-size: 8.5pt; font-weight: 600; }
          .barcode-section { padding: 8px; text-align: center; border-bottom: 1px solid #000; }
          .barcode-section p { font-size: 7.5pt; letter-spacing: 2px; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; }
          table th { background: #eee; padding: 3px 6px; text-align: left; font-size: 7.5pt; border-bottom: 1px solid #ccc; }
          table td { padding: 3px 6px; font-size: 8pt; border-bottom: 1px solid #eee; }
          .text-right { text-align: right; }
          .totals { display: flex; justify-content: flex-end; padding: 6px 8px; gap: 24px; }
          .totals div { text-align: right; }
          .totals label { font-size: 7pt; color: #555; display: block; }
          .totals span { font-size: 9pt; font-weight: 700; }
          .footer { padding: 6px 8px; font-size: 7.5pt; color: #555; border-top: 1px solid #000; }
          .env-badge { display: inline-block; background: #f0ad4e; color: #333; padding: 1px 6px; border-radius: 3px; font-size: 7pt; font-weight: bold; margin-left: 4px; }
          @media print {
            body { padding: 0; }
            @page { margin: 10mm; }
          }
        </style>
      </head>
      <body>${printContent.innerHTML}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 400);
  };

  if (!data && !loading) return null;

  const emissionDate = data
    ? format(new Date(data.issued_at || data.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })
    : '—';
  const isHomologacao = data?.environment !== 'producao';

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-4xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm">
            DANFE – NF-e {data?.invoice_number || '…'}
            {isHomologacao && (
              <span className="text-xs bg-warning/20 text-warning border border-warning/40 rounded px-2 py-0.5">
                HOMOLOGAÇÃO – SEM VALOR FISCAL
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="py-12 text-center text-muted-foreground">
            <RefreshCw className="w-5 h-5 animate-spin inline mr-2" /> Carregando DANFE...
          </div>
        )}

        {data && !loading && (
          <>
            {/* ── Botões de ação ── */}
            <div className="flex gap-2 justify-end mb-3 flex-wrap">
              <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={onClose}>
                <X className="w-3 h-3" /> Fechar
              </Button>
              <Button size="sm" className="h-8 gap-1 text-xs" onClick={handlePrint}>
                <Printer className="w-3 h-3" /> Imprimir / Baixar PDF
              </Button>
            </div>

            {/* ── Documento DANFE (área impressa) ── */}
            <div ref={printRef}>
              <div className="danfe border border-border rounded text-xs font-mono" style={{ fontFamily: 'Arial, sans-serif' }}>

                {/* CABEÇALHO */}
                <div className="flex border-b border-border">
                  {/* Emitente */}
                  <div className="flex-1 p-3 border-r border-border">
                    <p className="font-bold text-sm leading-tight">{data.emitter_name}</p>
                    <p className="text-muted-foreground text-[10px] mt-0.5">
                      CNPJ: {data.emitter_cnpj} &nbsp;|&nbsp; IE: {data.emitter_ie} &nbsp;|&nbsp; UF: {data.emitter_uf}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      NATUREZA DA OPERAÇÃO: Venda de Mercadoria
                    </p>
                  </div>
                  {/* Título */}
                  <div className="w-36 p-3 border-r border-border text-center flex flex-col justify-center">
                    <p className="font-bold text-[11px]">DANFE</p>
                    <p className="text-[9px] text-muted-foreground leading-tight mt-1">
                      Documento Auxiliar da<br />Nota Fiscal Eletrônica
                    </p>
                    {isHomologacao && (
                      <p className="text-[8px] mt-1 font-bold text-warning">SEM VALOR FISCAL</p>
                    )}
                  </div>
                  {/* Número e Série */}
                  <div className="w-40 p-3 text-center flex flex-col justify-center">
                    <p className="text-[9px] text-muted-foreground">Nº NF-e</p>
                    <p className="font-bold text-base">{data.invoice_number}</p>
                    <p className="text-[9px] text-muted-foreground mt-1">Série: {data.series}</p>
                    <p className="text-[9px] text-muted-foreground mt-0.5">Venda: {data.sale_number}</p>
                  </div>
                </div>

                {/* CHAVE DE ACESSO + CÓDIGO DE BARRAS */}
                <div className="p-3 border-b border-border text-center space-y-1">
                  <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Chave de Acesso</p>
                  <p className="font-mono font-bold text-[10px] break-all leading-relaxed">
                    {formatKey(data.access_key)}
                  </p>
                  <div className="flex justify-center mt-2">
                    <SimpleBarcode value={data.access_key} />
                  </div>
                  {data.sefaz_code && (
                    <p className="text-[9px] text-muted-foreground">
                      Protocolo SEFAZ: <span className="font-semibold">{data.sefaz_code}</span>
                    </p>
                  )}
                </div>

                {/* DESTINATÁRIO */}
                <div className="border-b border-border">
                  <div className="bg-muted/50 px-3 py-1 text-[9px] font-bold uppercase tracking-wide">
                    Destinatário / Remetente
                  </div>
                  <div className="flex flex-wrap">
                    <div className="flex-1 min-w-[160px] p-2 border-r border-border">
                      <p className="text-[8px] text-muted-foreground">Nome / Razão Social</p>
                      <p className="font-semibold text-[10px]">{data.client_name || 'CONSUMIDOR FINAL'}</p>
                    </div>
                    <div className="w-40 p-2 border-r border-border">
                      <p className="text-[8px] text-muted-foreground">CPF</p>
                      <p className="font-semibold text-[10px]">{data.client_cpf || '—'}</p>
                    </div>
                    <div className="w-44 p-2">
                      <p className="text-[8px] text-muted-foreground">Data de Emissão</p>
                      <p className="font-semibold text-[10px]">{emissionDate}</p>
                    </div>
                  </div>
                </div>

                {/* PRODUTOS */}
                <div className="border-b border-border">
                  <div className="bg-muted/50 px-3 py-1 text-[9px] font-bold uppercase tracking-wide">
                    Dados dos Produtos / Serviços
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[9px]" style={{ borderCollapse: 'collapse' }}>
                      <thead>
                        <tr className="bg-muted/30 text-muted-foreground">
                          <th className="px-2 py-1 text-left whitespace-nowrap font-semibold">#</th>
                          <th className="px-2 py-1 text-left whitespace-nowrap font-semibold">Descrição do Produto</th>
                          <th className="px-2 py-1 text-center whitespace-nowrap font-semibold">Qtd.</th>
                          <th className="px-2 py-1 text-right whitespace-nowrap font-semibold">Vl. Unit. (R$)</th>
                          <th className="px-2 py-1 text-right whitespace-nowrap font-semibold">Desconto (R$)</th>
                          <th className="px-2 py-1 text-right whitespace-nowrap font-semibold">Vl. Total (R$)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.items.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-3 py-4 text-center text-muted-foreground">
                              Sem itens
                            </td>
                          </tr>
                        )}
                        {data.items.map((item, idx) => (
                          <tr key={item.id} className="border-t border-border">
                            <td className="px-2 py-1 text-muted-foreground">{idx + 1}</td>
                            <td className="px-2 py-1 font-medium">
                              {item.product?.name || '—'}
                              {item.product?.barcode && (
                                <span className="text-muted-foreground ml-1 text-[8px]">({item.product.barcode})</span>
                              )}
                            </td>
                            <td className="px-2 py-1 text-center tabular-nums">{item.quantity}</td>
                            <td className="px-2 py-1 text-right tabular-nums">{(Number(item.unit_price) || 0).toFixed(2)}</td>
                            <td className="px-2 py-1 text-right tabular-nums">
                              {Number(item.discount) > 0 ? (Number(item.discount) || 0).toFixed(2) : '—'}
                            </td>
                            <td className="px-2 py-1 text-right tabular-nums font-semibold">{(Number(item.total) || 0).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* TOTAIS + PAGAMENTO */}
                <div className="flex border-b border-border">
                  {/* Forma de pagamento */}
                  <div className="flex-1 p-3 border-r border-border">
                    <p className="text-[9px] text-muted-foreground uppercase tracking-wide font-bold mb-1">
                      Forma de Pagamento
                    </p>
                    <p className="font-semibold text-[10px]">
                      {PAY_LABEL[data.payment_method] || data.payment_method || '—'}
                    </p>
                  </div>
                  {/* Totais */}
                  <div className="w-64 p-3 space-y-1">
                    <div className="flex justify-between text-[9px]">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span className="tabular-nums">R$ {(Number(data.subtotal) || 0).toFixed(2)}</span>
                    </div>
                    {data.discount > 0 && (
                      <div className="flex justify-between text-[9px] text-success">
                        <span>Desconto:</span>
                        <span className="tabular-nums">- R$ {(Number(data.discount) || 0).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-[11px] border-t border-border pt-1 mt-1">
                      <span>TOTAL:</span>
                      <span className="tabular-nums">R$ {(Number(data.total) || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* RODAPÉ */}
                <div className="p-3 text-[8.5px] text-muted-foreground space-y-1">
                  <p>
                    <span className="font-semibold">Consulta de autenticidade:</span>{' '}
                    www.nfe.fazenda.gov.br/portal ou portal da SEFAZ estadual
                  </p>
                  {isHomologacao && (
                    <p className="font-bold text-warning">
                      ⚠ AMBIENTE DE HOMOLOGAÇÃO — ESTA NF-e NÃO TEM VALOR FISCAL
                    </p>
                  )}
                  <p className="text-[7.5px] text-muted-foreground/60">
                    Gerado em: {format(new Date(), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
                  </p>
                </div>

              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
